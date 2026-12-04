// Test support: the documents of the fixture repository besides its grid — the
// day-one set and the instructor material — and the catalogs naming them.
import type { PublishedEntry } from "../packages/catalog/index.ts";
import type { Workspace } from "./workspace-shape.ts";

export const INTERVIEW_MARKDOWN = `# Oral interview script

Ask the student to walk through the commit that introduced the seeded fixture bug.

The trap is the silent currency rounding in the pipeline stage nobody reads twice.
`;

export const LECTURE_MARKDOWN = `# Lecture 1 — Framing and decomposing

Framing is saying what "done" means before an agent starts.

- A brief an agent can act on names the file, the seam and the check.
`;

export const LAB_MARKDOWN = `# Lab 1 — Frame and decompose your own work

You take one piece of your own backlog and cut it into agent-sized briefs.
`;

/**
 * The day-one set, as the fixture repository holds it. Typed as the real
 * table's entries are, so a fixture cannot name a section the course page does
 * not have and then fail at run time as if the program were at fault.
 */
export const DAY_ONE_ENTRIES: readonly PublishedEntry[] = [
  {
    source: "assessment-grid.md",
    title: "Assessment Grid — how you are graded",
    section: "Assessment",
  },
  {
    source: "lectures/lecture-1.md",
    title: "Lecture 1 — Framing and decomposing",
    section: "Lectures",
  },
  {
    source: "labs/lab-1.md",
    title: "Lab 1 — Frame and decompose your own work",
    section: "Labs",
  },
];

/**
 * Writes the day-one documents and a catalog naming them. One document cannot
 * show a section order or a verb that differs per document, so most of these
 * tests start from three.
 */
export function writeDayOneSet(
  workspace: Workspace,
  entries: readonly PublishedEntry[] = DAY_ONE_ENTRIES
): void {
  workspace.write("lectures/lecture-1.md", LECTURE_MARKDOWN);
  workspace.write("labs/lab-1.md", LAB_MARKDOWN);
  workspace.writeCatalog({ published: entries });
}

/**
 * The banding anchors, as the fixture repository holds them: examiner-only
 * material, a few paragraphs of prose.
 */
export const ANCHORS_MARKDOWN = `# C1 banding anchors

A Solid answer names the seam before it names the file, and says what it would check afterwards.

An Advanced answer says what it would do differently if the brief had been wrong about the seam.
`;

/** Filenames carrying the `--instructor` suffix, which is what says who they are for. */
export const ORAL_SCRIPT_SOURCE = "labs/lab-3-oral--instructor.md";
export const ANCHORS_SOURCE = "c1-assessment-examples--instructor.md";

/**
 * The instructor material of the fixture repository: the oral protocol and one
 * set of banding anchors, each beside the student document it pairs with.
 *
 * Titles are plain, like the real table's. The `Instructor — ` prefix an
 * examiner reads is derived from the `--instructor` suffix at publish time, and
 * a fixture that typed it here would be testing the string rather than the
 * derivation.
 */
export const INSTRUCTOR_ENTRIES: readonly PublishedEntry[] = [
  {
    source: ORAL_SCRIPT_SOURCE,
    title: "Oral interview script",
    section: "Labs",
  },
  {
    source: ANCHORS_SOURCE,
    title: "C1 banding anchors",
    section: "Assessment",
  },
];

/**
 * The day-one set plus the instructor material, in one catalog.
 *
 * Most of what is worth asserting about instructor material is a difference
 * from student-facing material — hidden where the other is visible, re-hidden
 * where the other is left alone — so these tests start from a course that has
 * both, in the same sections.
 */
export function writeInstructorSet(
  workspace: Workspace,
  instructor: readonly PublishedEntry[] = INSTRUCTOR_ENTRIES
): void {
  writeDayOneSet(workspace);
  workspace.write(ANCHORS_SOURCE, ANCHORS_MARKDOWN);
  workspace.writeCatalog({ published: [...DAY_ONE_ENTRIES, ...instructor] });
}
