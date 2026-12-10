// Test support: a temporary repository of fixture documents, and a way to run
// the command line against it with the fake driver.
//
// Everything the tests know about this program is what these two things
// expose — a command, an environment, and the files left behind.
//
// The pieces live beside this file; this module gathers them under the one
// path every test imports.
export type { PublishedEntry } from "../packages/catalog/index.ts";
export type { CommandResult, Workspace } from "./workspace-shape.ts";
export {
  PUBLISHER_PACKAGE,
  installedPublisher,
  INSTALLED_PUBLISHER,
  installPublisher,
  CONTEXT_MAP_MARKDOWN,
  skillLink,
  linkSkills,
  pointContextAtPublisher,
  SKILLS,
} from "./installed-publisher.ts";
export {
  COURSE_ID,
  COURSE_NAME,
  makeWorkspace,
  gridDefining,
} from "./workspace.ts";
export {
  competencyBlocks,
  GRID_SOURCE,
  THREE_COMPETENCIES,
  GRID_MARKDOWN,
  BOTH_DELIVERABLES,
  GRID_FACTS,
  GRID_FRONT_MATTER,
  GRID_TITLE,
  writeGrid,
} from "./grid-fixture.ts";
export {
  INTERVIEW_MARKDOWN,
  LECTURE_MARKDOWN,
  LAB_MARKDOWN,
  DAY_ONE_ENTRIES,
  writeDayOneSet,
  ANCHORS_MARKDOWN,
  ORAL_SCRIPT_SOURCE,
  ANCHORS_SOURCE,
  INSTRUCTOR_ENTRIES,
  writeInstructorSet,
} from "./course-fixtures.ts";
export {
  sectionsOf,
  devoirNamed,
  handInTo,
  submissionsOn,
  itemNamed,
} from "./course-reads.ts";
