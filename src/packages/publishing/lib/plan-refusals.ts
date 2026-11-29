// The refusals a plan makes before it decides anything it could get wrong.
import { pageSources } from "../../manifest/index.ts";

import type { Manifest } from "../../manifest/index.ts";

/**
 * The table has moved a published document to a different section.
 *
 * The publisher never moves an activity, so there is no verb that would make
 * this true, and reporting `skip` would state a verdict that is not
 * true of the document: the plan would claim there was no work to do while the
 * grid sat in the section the table no longer names.
 */
export class SectionMoved extends Error {
  constructor(source: string, from: string, to: string) {
    super(
      `Aborting: "${source}" is published in section ${from}, but the table now says ${to}. ` +
        `The publisher does not move activities. ` +
        `Delete it in Moodle and run again to have it created in ${to}.`
    );
    this.name = "SectionMoved";
  }
}

/**
 * The manifest still records pages, which an earlier publisher made.
 *
 * Pages are not migrated. Planning past one would read its document as never
 * published and put a PDF beside the page, so the run stops before planning
 * and names both ways out. The first is the one for a course whose Devoirs
 * hold Submissions, which the Wipe refuses to delete.
 */
export class PagesStillRecorded extends Error {
  constructor(sources: readonly string[]) {
    const documents = `${sources.length} document${sources.length === 1 ? "" : "s"}`;
    super(
      `Aborting: the manifest records ${documents} as Moodle pages, ` +
        `and this publisher does not publish from pages:\n` +
        sources.map((source) => `  "${source}"\n`).join("") +
        `Nothing has been touched. Clean up in one of two ways, then run again:\n` +
        `  - delete those pages in Moodle and their entries in the manifest, and keep ` +
        `the Devoir entries ("deliverable:…"), so the Devoirs and their Submissions stay; or\n` +
        `  - for a course without Submissions, run the Wipe: moodle-publisher wipe --course <id> --apply`
    );
    this.name = "PagesStillRecorded";
  }
}

/**
 * Refuses a manifest that still records pages: {@link PagesStillRecorded}.
 *
 * The command line asks before it opens the course, and {@link buildPlan}
 * asks again, because the plan is the reading of the manifest that would
 * otherwise take a page for a document never published.
 */
export function refuseRecordedPages(manifest: Manifest): void {
  const sources = pageSources(manifest);
  if (sources.length > 0) throw new PagesStillRecorded(sources);
}

/**
 * The course already holds an instructor activity the manifest has no record
 * of — a lost or stale manifest, or a copy made by hand.
 *
 * Planning a `create` here would publish a second copy of the answer key, and
 * the copy the manifest does not know about is the one no later run would
 * re-hide: it would sit in the course, unmanaged, until a human noticed it.
 * So this aborts and asks for the ambiguity to be settled in Moodle, where
 * both copies can be seen, rather than guessing which one is canonical.
 */
export class AlreadyInCourse extends Error {
  constructor(source: string, title: string, section: string) {
    super(
      `Aborting: the manifest has no record of "${source}", so this run would create it, ` +
        `but section ${section} already holds an activity called "${title}". ` +
        `Publishing would put a second copy of examiner-only material in the course, ` +
        `and nothing would re-hide the copy this run does not record. ` +
        `Delete the activity in Moodle, or restore the manifest that recorded it, then run again.`
    );
    this.name = "AlreadyInCourse";
  }
}
