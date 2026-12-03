// Deciding the plan: per document and per Devoir, what a run would do.
import { freezeAsRead } from "../../catalog/deliverables.ts";
import { renderAssessmentGrid, renderDocument } from "../../documents/index.ts";
import { devoirEntryFor, documentEntryFor } from "../../manifest/index.ts";
import { checkCrossReferences } from "./cross-references.ts";
import { DevoirBriefNotPublished, devoirContentHash } from "./devoirs.ts";
import { pdfFileName, hashPrinted } from "./print-ready.ts";
import {
  AlreadyInCourse,
  refuseRecordedPages,
  SectionMoved,
} from "./plan-refusals.ts";

import type { CourseItem, CourseSnapshot } from "../../course/index.ts";
import type { PublishedDocument } from "../../catalog/index.ts";
import type {
  CrossReference,
  GridFrameFacts,
  LinkTarget,
} from "../../documents/index.ts";
import type {
  DevoirPlanItem,
  Plan,
  PlanInput,
  PlanItem,
} from "./plan-types.ts";

/**
 * What the Grid Frame writes into itself: the course, the Grid Source's facts
 * and Competencies, and one Freeze per Deliverable, in the order they fall.
 */
function gridFrameFacts(input: PlanInput): GridFrameFacts {
  const { course, competencies, facts } = input.gridSource;
  return {
    course,
    ...facts,
    freezes: [...input.deliverables]
      .sort(
        (a, b) => a.freeze.instant.getTime() - b.freeze.instant.getTime()
      )
      .map((deliverable) => ({
        title: deliverable.title,
        at: freezeAsRead(deliverable.freeze),
      })),
    competencies,
  };
}

/**
 * Compares the tables against the manifest, the current content of each
 * document and the live course, to decide, per document, what a run would do.
 *
 * Every document the table names is planned: nothing is filtered out, so a
 * document missing from the plan is a document missing from the table.
 */
export function buildPlan(input: PlanInput): Plan {
  const { repoRoot, documents, manifest, snapshot } = input;
  refuseRecordedPages(manifest);

  const live = new Map(snapshot.items.map((item) => [item.moduleId, item]));
  // Where every document the table names is published — its title and its
  // Section — which is what a link to it is published *as*. The same reading
  // `checkCrossReferences` makes below, so a link cannot be labelled by one
  // table and checked against another.
  const targets = new Map(
    documents.map((document) => [
      document.source,
      { title: document.title, section: document.section },
    ])
  );
  const targetOf = (link: CrossReference): LinkTarget | undefined =>
    targets.get(link.target);
  const items = documents.map((document): PlanItem => {
    // The Assessment Grid a Student reads is the Grid Frame with the course's
    // Competency blocks written into it; every other document is its markdown.
    const rendered =
      document.source === input.gridSource.source
        ? renderAssessmentGrid(
            repoRoot,
            document.source,
            gridFrameFacts(input),
            targetOf
          )
        : renderDocument(repoRoot, document.source, targetOf);
    const fileName = pdfFileName(document.source);
    const printedHash = hashPrinted(rendered.html, rendered.contentHash);
    const published = documentEntryFor(manifest, document.source);
    // The activity the manifest points at, as the course holds it now. Absent
    // means the record outlived what it recorded: the activity was deleted in
    // Moodle, by hand or by a rebuild this publisher was not part of, and the
    // module id names nothing. There is nothing standing, so this is a create.
    const standing =
      published === undefined ? undefined : live.get(published.moduleId);
    if (published === undefined || standing === undefined) {
      assertNotAlreadyInCourse(document, snapshot);
      // Created hidden when the policy says so, so there is no moment between
      // being created and being hidden. Nothing to re-hide.
      return {
        document,
        rendered,
        printedHash,
        fileName,
        hide: false,
        verb: "create",
      };
    }
    // Only asked of an activity that is standing. A document whose activity
    // was deleted so it could be published elsewhere has already been created
    // above, in the section the table now names — which is what SectionMoved
    // tells the instructor to do.
    if (published.section !== document.section) {
      throw new SectionMoved(
        document.source,
        published.section,
        document.section
      );
    }
    const hide =
      document.visibility === "enforced-hidden" && standing.visible === true;
    // Changed is decided by the hash of the markdown, the pictures it shows
    // and the print layout, never by the render, or by the title. The title
    // comes from the table, so the hash cannot see it, and it is printed at
    // the top of the PDF, so a retitle needs a new file. The title compared is
    // the published one, `Instructor — ` prefix and all, because that is what
    // the manifest records. A changed PDF has its file replaced in the same
    // module, so its place in the Section, Moodle's logs and Students'
    // bookmarks survive.
    const retitled = published.title !== document.title;
    if (retitled || published.contentHash !== printedHash) {
      return {
        document,
        rendered,
        printedHash,
        fileName,
        hide,
        verb: "replace",
        published,
        ...(retitled ? { retitledFrom: published.title } : {}),
      };
    }
    return {
      document,
      rendered,
      printedHash,
      fileName,
      hide,
      verb: "skip",
      published,
    };
  });

  // After the items, so that a run refused over a link has already read every
  // document — one report naming the bad link, rather than one per run as each
  // is fixed. Before anything is applied, which is what matters: the plan is
  // built by the reporting path too, so `publish` without `--apply` is a link
  // check.
  //
  // Checked against every document the table names: a link whose target is
  // absent from it is published as its own text, and is nobody's refusal.
  checkCrossReferences(
    input,
    items.flatMap((item) =>
      item.rendered.links.map((link) => ({ document: item.document, link }))
    )
  );

  return {
    baseUrl: input.baseUrl,
    items,
    devoirs: planDevoirs(input, documents, createdSources(items), live),
  };
}

/**
 * What the run would do to each Devoir: create the ones the course does not
 * hold, rewrite the ones whose Deliverable has been edited, and leave the rest
 * alone.
 *
 * An edit is rewritten in place and never recreated. The module id is what
 * every Submission, every bookmark and every link to the activity hangs off,
 * and this course's Devoirs are the one place students' work exists at all.
 *
 * `skip` is decided by content, as it is for a document: what the Deliverable
 * would be published as now, against what the manifest says it was published
 * as. A record with no hash in it is one an earlier version of this program
 * wrote, before a Devoir could be edited; it cannot be called unchanged, so it
 * is rewritten once and the record is complete from then on.
 */
function planDevoirs(
  input: PlanInput,
  documents: readonly PublishedDocument[],
  /** The documents this run is about to make, by source: {@link createdSources}. */
  created: ReadonlySet<string>,
  /** The course as it stands, by module id: the same reading the documents got. */
  live: ReadonlyMap<string, CourseItem>
): readonly DevoirPlanItem[] {
  return input.deliverables.map((deliverable): DevoirPlanItem => {
    const brief = documents.find(
      (document) => document.source === deliverable.source
    );
    if (brief === undefined) {
      throw new DevoirBriefNotPublished(deliverable.id, deliverable.source);
    }
    const published = devoirEntryFor(input.manifest, deliverable.id);
    // Nothing recorded, or a record that outlived what it recorded: the Devoir
    // was deleted in Moodle, and the module id names nothing. There is nothing
    // to rewrite, so this is a create — the same reading a document whose
    // activity is gone gets, and the same one it has to get, because opening
    // an update form on a module id Moodle does not have is an error page.
    if (published === undefined || !live.has(published.moduleId)) {
      return { deliverable, brief, verb: "create" };
    }
    // The brief is being created in this run, so it is about to have a module
    // id it did not have before, and the link in the Devoir's description
    // points at the activity that is gone. The hash cannot see that — it is
    // taken over the repository and deliberately not over the state of the
    // course — so the run is what sees it, and the description is written
    // again with the id the brief is about to get.
    if (
      !created.has(brief.source) &&
      published.contentHash === devoirContentHash(deliverable, brief)
    ) {
      return { deliverable, brief, verb: "skip", published };
    }
    return { deliverable, brief, verb: "update", published };
  });
}

/**
 * The documents this run is about to create, by repository source.
 *
 * Read off the items where they are decided, rather than asked of them again
 * later: what a plan item means is the plan's business, and a Devoir asking
 * one whether it is a create would be reading a document's verb to answer a
 * question about itself.
 */
function createdSources(items: readonly PlanItem[]): ReadonlySet<string> {
  return new Set(
    items
      .filter((item) => item.verb === "create")
      .map((item) => item.document.source)
  );
}

/**
 * Checked for instructor material only.
 *
 * A duplicated student-facing page is a mess to tidy; a duplicated answer key
 * is a copy of the C3 solution that no run re-hides, which is the one thing
 * this section exists to prevent. The narrower rule is the one that can be
 * stated exactly, so it is the one enforced here.
 */
function assertNotAlreadyInCourse(
  document: PublishedDocument,
  snapshot: CourseSnapshot
): void {
  if (document.visibility !== "enforced-hidden") return;
  const standing = snapshot.items.find(
    (item) => item.section === document.section && item.name === document.title
  );
  if (standing === undefined) return;
  throw new AlreadyInCourse(document.source, document.title, document.section);
}
