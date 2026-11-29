// The plan as the instructor reads it, before anything is applied.
import { formatFreeze } from "../../catalog/deliverables.ts";
import { DELIVERABLE_SECTION } from "../../course/index.ts";

import type { Plan, PlanItem, PlanVerb } from "./plan-types.ts";

/** How many documents the run reports as `verb`. */
function count(plan: Plan, verb: PlanVerb): number {
  return plan.items.filter((item) => item.verb === verb).length;
}

/**
 * How many documents the run skips outright.
 *
 * An item that is only being re-hidden is not one of them: its line says
 * `hide`, and counting it in both totals would make the summary describe more
 * work than the plan lists.
 */
function skips(plan: Plan): number {
  return plan.items.filter((item) => item.verb === "skip" && !item.hide).length;
}

/** `1 PDF` / `2 PDFs`, so the summary reads as a sentence. */
function pdfs(count: number): string {
  return `${count} PDF${count === 1 ? "" : "s"}`;
}

function hides(plan: Plan): number {
  return plan.items.filter((item) => item.hide).length;
}

/**
 * The verb as the instructor reads it. A document that is only being re-hidden
 * says `hide`: that is the whole of what this run does to it. One being
 * replaced says `replace`, and its line says it will be re-hidden too.
 */
function verbOf(item: PlanItem): string {
  return item.hide && item.verb === "skip" ? "hide" : item.verb;
}

/**
 * What a line says about where a document goes and who can see it.
 *
 * Instructor lines say so twice over — the section and the hiddenness — because
 * this is the check the instructor makes before applying the riskiest thing
 * this tool does.
 */
function placementOf(item: PlanItem): string {
  const section = `section: ${item.document.section}`;
  if (item.document.visibility !== "enforced-hidden") {
    // A document that ships hidden says so on the line that creates it, along
    // with the day the instructor opens it. Afterwards it says nothing: its
    // visibility is the instructor's, this run does not know what they set,
    // and a plan that guessed would be describing a course it had not read.
    if (item.verb === "create" && item.document.revealedOn !== undefined) {
      return `${section} (created hidden, revealed by hand on ${item.document.revealedOn})`;
    }
    return section;
  }
  const state =
    item.verb === "create"
      ? "created hidden"
      : item.hide
        ? "visible, will be re-hidden"
        : "hidden";
  return `${section} (${state}, examiners only)`;
}

/**
 * The PDF a create or a replace would upload, by the name a Student's download
 * will have. A skip uploads nothing, and says nothing.
 */
function pdfOf(item: PlanItem): string {
  return item.verb === "skip" ? "" : `   pdf: ${item.fileName}`;
}

/**
 * The Deliverables, each with its Freeze stated in full.
 *
 * Every one of them, every run, whether or not the run has anything to do:
 * this block is the check an instructor makes against the timetable, and a
 * Deliverable left out of it because nothing about it changed is a date nobody
 * reads again until a student meets it.
 *
 * The verb leads, as it does on a document's line, and the title follows it
 * because the title is what students read; the id is between them because the
 * id is what the Devoir is recorded under.
 *
 * The section is stated once, in the heading, rather than repeated down a
 * column: every Devoir goes to the same one and no entry decides it, so a
 * column would only be the same constant printed twice. What is worth reading
 * against the timetable on this page is the Freeze.
 */
function formatDeliverables(plan: Plan): readonly string[] {
  if (plan.devoirs.length === 0) return [];
  return [
    "",
    `Deliverables, in section "${DELIVERABLE_SECTION}":`,
    ...plan.devoirs.flatMap(({ deliverable, verb }) => [
      `  ${verb.padEnd(8)} ${deliverable.id.padEnd(6)} ${deliverable.title}`,
      `              freeze: ${formatFreeze(deliverable.freeze)}`,
      `              competencies: ${deliverable.competencies.join(", ")}` +
        (deliverable.visible || verb !== "create" ? "" : "   (created hidden)"),
    ]),
  ];
}

/**
 * The title a replace renames the resource from, so a retitle is read before it
 * is applied. Anything else says nothing.
 */
function retitleOf(item: PlanItem): string {
  return item.verb === "replace" && item.retitledFrom !== undefined
    ? `   retitled from "${item.retitledFrom}"`
    : "";
}

/** The plan as the instructor reads it, one line per document and its PDF. */
export function formatPlan(plan: Plan): string {
  const heading = "Plan:";
  if (plan.items.length === 0) {
    return ["Plan: nothing to do.", ...formatDeliverables(plan)].join("\n");
  }
  const lines = plan.items.map(
    (item) =>
      `  ${verbOf(item).padEnd(11)} ${item.document.title}\n` +
      `              ${placementOf(item)}   source: ${item.document.source}` +
      pdfOf(item) +
      retitleOf(item)
  );
  return [
    heading,
    ...lines,
    "",
    `${pdfs(count(plan, "create"))} to create, ${count(plan, "replace")} to replace, ` +
      `${skips(plan)} to skip, ${hides(plan)} to hide.`,
    ...formatDeliverables(plan),
  ].join("\n");
}
