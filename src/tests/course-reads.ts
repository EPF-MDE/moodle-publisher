// Test support: reading the fake driver's course back — its sections, its
// activities, its Devoirs and what Students handed in to them.
import type { Workspace } from "./workspace-shape.ts";

/** A course's sections as `[name, visible]`, whichever shape the file uses. */
export function sectionsOf(
  workspace: Workspace
): readonly (readonly [string, boolean])[] {
  return workspace
    .readCourse()
    .sections.map((section) =>
      typeof section === "string"
        ? ([section, true] as const)
        : ([section.name, section.visible ?? true] as const)
    );
}

/**
 * The activity published for a Deliverable's Devoir, and the settings it
 * collects under, found by the title the front matter gave it.
 *
 * Both halves together, because every question worth asking about a Devoir
 * spans them: "hidden, in a visible section, collecting online text and
 * closing at the Freeze" is one sentence about one thing, and the file keeps
 * it in two places only so that everything treating a Devoir as an ordinary
 * activity goes on working.
 */
export function devoirNamed(
  workspace: Workspace,
  title: string
):
  | {
      readonly item: ReturnType<Workspace["readCourse"]>["items"][number];
      readonly settings: NonNullable<
        ReturnType<Workspace["readCourse"]>["devoirs"]
      >[string];
    }
  | undefined {
  const course = workspace.readCourse();
  const item = course.items.find((candidate) => candidate.name === title);
  const settings =
    item === undefined ? undefined : course.devoirs?.[item.moduleId];
  if (item === undefined || settings === undefined) return undefined;
  return { item, settings };
}

/**
 * A Student's Submission on the Devoir called `title`, put there the only way
 * one ever appears: by a Student, in Moodle, with no tool in this repository
 * involved.
 *
 * It is what makes editing a Deliverable checkable at the thing that is
 * actually at stake. A Devoir deleted and made again keeps its title and its
 * dates and loses the work — so a test that only compared what students read
 * would pass on the one outcome this whole feature exists to prevent.
 */
export function handInTo(
  workspace: Workspace,
  title: string,
  submission: { readonly email: string; readonly url: string }
): void {
  const course = workspace.readCourse();
  const item = course.items.find((candidate) => candidate.name === title);
  if (item === undefined) throw new Error(`No activity called "${title}".`);
  workspace.writeCourse({
    ...course,
    submissions: {
      ...course.submissions,
      [item.moduleId]: [
        ...(course.submissions?.[item.moduleId] ?? []),
        submission,
      ],
    },
  });
}

/** What is still handed in on the Devoir called `title`, if it is still there. */
export function submissionsOn(
  workspace: Workspace,
  title: string
): readonly { email: string; url: string }[] {
  const course = workspace.readCourse();
  const item = course.items.find((candidate) => candidate.name === title);
  return item === undefined ? [] : (course.submissions?.[item.moduleId] ?? []);
}

/** One activity of the course, by the title it was published under. */
export function itemNamed(
  workspace: Workspace,
  title: string
): ReturnType<Workspace["readCourse"]>["items"][number] | undefined {
  return workspace.readCourse().items.find((item) => item.name === title);
}
