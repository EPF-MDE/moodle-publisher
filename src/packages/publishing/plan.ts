// An entry point: what a run would do, decided before anything is applied.
//
// Reporting the plan is the default; applying is opt-in, so this is what most
// invocations produce and nothing else happens.
//
// Every Published Document is published as a PDF. The plan is decided against
// a reading of the live course as well as the manifest, because one of the
// things it decides is whether Instructor Material somebody revealed has to be
// re-hidden — and no record on disk can answer that.
import { DELIVERABLE_SECTION, SECTION_ORDER } from "../course/index.ts";

import type { SectionName } from "../course/index.ts";
import type { Plan } from "./lib/plan-types.ts";

export { DevoirBriefNotPublished } from "./lib/devoirs.ts";
export { LinkToInstructorOnly } from "./lib/cross-references.ts";
export type {
  DevoirPlanItem,
  DevoirVerb,
  Plan,
  PlanInput,
  PlanItem,
  PlanVerb,
} from "./lib/plan-types.ts";
export {
  AlreadyInCourse,
  PagesStillRecorded,
  refuseRecordedPages,
  SectionMoved,
} from "./lib/plan-refusals.ts";
export { buildPlan } from "./lib/build-plan.ts";
export { formatPlan } from "./lib/format-plan.ts";

/**
 * The sections this plan needs made, in the order students read the page in
 * rather than the order the table happens to list its documents in.
 *
 * Only what a `create` needs: a replace works in the Section its PDF is
 * already in, and a skip does nothing at all.
 */
export function sectionsToCreate(plan: Plan): readonly SectionName[] {
  return SECTION_ORDER.filter((name: SectionName) => {
    // The Deliverables section is asked for by the Devoirs and by nothing
    // else, because no document may name it. A run with no Devoir to make
    // therefore does not make it: an empty section on the course page is a
    // place students would look for a hand-in box that is not there.
    if (name === DELIVERABLE_SECTION) {
      return plan.devoirs.some((devoir) => devoir.verb === "create");
    }
    return plan.items.some(
      (item) => item.verb === "create" && item.document.section === name
    );
  });
}
