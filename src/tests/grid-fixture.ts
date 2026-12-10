// Test support: the fixture repository's assessment grid, the Grid Source its
// Competencies and Deliverables are read from.
import type { Workspace } from "./workspace-shape.ts";

/**
 * The body of a Grid Source declaring `count` Competencies: one block per
 * Competency, headed by its id alone, each holding a Band table with the five
 * Bands as rows, in order. Nothing else: the rest of what a Student reads is
 * the Grid Frame's (ADR-0014).
 */
export function competencyBlocks(count: number): string {
  return Array.from(
    { length: count },
    (_, index) => `## C${index + 1}

Competency ${index + 1} is read in the work the Student hands in.

| Band | What it looks like |
| --- | --- |
| **Resit** | The work was not done. |
| **Needs Work** | The work exists, and the competency is not demonstrated. |
| **Basic** | The competency is demonstrated mechanically. |
| **Solid** | The junior engineer I would be OK to hire. |
| **Outstanding** | All of Solid, plus knowing where it stops holding. |
`
  ).join("\n");
}

/** Where the fixture repository keeps its assessment grid. */
export const GRID_SOURCE = "assessment-grid.md";

/** The Competencies of this course, as the real grid's front matter declares them. */
export const THREE_COMPETENCIES = `competencies:
  - Framing and decomposing work
  - Extending and constraining an agent
  - Recovering from failure`;

/** The body of the fixture grid: a block for each of its Competencies. */
export const GRID_MARKDOWN = competencyBlocks(
  declaredCompetencies(THREE_COMPETENCIES)
);

/** The two Deliverables of this course, as the real grid's front matter defines them. */
export const BOTH_DELIVERABLES = `deliverables:
  - id: c1-1
    title: Your repository — C1 and C2
    competencies: [C1, C2]
    due: 2026-09-10T20:00:00+02:00
  - id: c3-1
    title: Your C3 branch — recovering from failure
    competencies: [C3]
    due: 2026-09-11T09:30:00+02:00
    visible: false`;

/**
 * What a Grid Source's front matter states about the course besides its
 * Competencies and Deliverables: the programme, the term and the Oral.
 */
export const GRID_FACTS = `programme: Ingénieur 4A
term: Autumn 2026
oral:
  length: 20 minutes
  when: 14 and 15 September 2026`;

/** The front matter of the fixture grid: both Deliverables. */
export const GRID_FRONT_MATTER = BOTH_DELIVERABLES;

/** The title the fixture catalog publishes the grid under. */
export const GRID_TITLE = "Assessment Grid — how you are graded";

/**
 * Rewrites the grid, a Grid Source with `frontMatter` above `markdown`,
 * leaving the catalog alone.
 *
 * What editing a Deliverable is: the definitions live in the front matter of a
 * document that is already published, so a test that changes a title or a
 * Freeze changes this file and runs the publisher again — which is what the
 * instructor does. A test about the grid's prose keeps the front matter, as an
 * instructor editing the prose does.
 *
 * The course's {@link THREE_COMPETENCIES} are declared above whatever
 * `frontMatter` defines, unless it declares a `competencies:` block of its own:
 * every grid needs one, and most tests are about something else. So are the
 * {@link GRID_FACTS}, unless it states a `programme:` of its own. A test about a
 * grid declaring none writes the file itself.
 *
 * `markdown` defaults to one block per Competency the front matter declares.
 */
export function writeGrid(
  workspace: Workspace,
  frontMatter: string = GRID_FRONT_MATTER,
  markdown?: string
): void {
  const withCompetencies = /^competencies:/m.test(frontMatter)
    ? frontMatter
    : `${THREE_COMPETENCIES}\n${frontMatter}`;
  const declared = /^programme:/m.test(withCompetencies)
    ? withCompetencies
    : `${GRID_FACTS}\n${withCompetencies}`;
  const body = markdown ?? competencyBlocks(declaredCompetencies(declared));
  workspace.write(GRID_SOURCE, `---\n${declared}\n---\n\n${body}`);
}

/** How many titles the `competencies:` block of `frontMatter` lists. */
function declaredCompetencies(frontMatter: string): number {
  const block = frontMatter.split(/^competencies:\n/m)[1] ?? "";
  return block.match(/^(?:  - .*\n?)*/)?.[0].match(/^  - /gm)?.length ?? 0;
}
