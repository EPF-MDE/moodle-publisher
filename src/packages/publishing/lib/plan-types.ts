// The shapes of a plan: what a run would do to each document and each Devoir,
// and everything the plan is decided from.
import type { PublishedDocument } from "../../catalog/index.ts";
import type { Competency } from "../../catalog/competencies.ts";
import type { Deliverable } from "../../catalog/deliverables.ts";
import type { GridFacts } from "../../catalog/grid-facts.ts";
import type { CourseSnapshot } from "../../course/index.ts";
import type { RenderedDocument } from "../../documents/index.ts";
import type {
  DevoirEntry,
  FileResourceEntry,
  Manifest,
} from "../../manifest/index.ts";
import type { CrossReferenceInput } from "./cross-references.ts";

/**
 * What a run would do to one document: create its PDF, replace the file of the
 * one the manifest records because the document changed or was retitled, or
 * leave it alone.
 */
export type PlanVerb = "create" | "replace" | "skip";

interface PlannedDocument {
  readonly document: PublishedDocument;
  /**
   * What the plan read off disk and what it hashed to. Applying uses exactly
   * this, so what reaches the course is what the instructor was shown, and a
   * document is rendered once per run.
   */
  readonly rendered: RenderedDocument;
  /**
   * What the manifest records for the PDF: the rendered document's hash, with
   * the print layout folded in. Compared here and written by applying, so the
   * two cannot disagree about what "changed" means.
   */
  readonly printedHash: string;
  /** The name the PDF is stored under: the source's basename with `.pdf`. */
  readonly fileName: string;
  /**
   * The activity is `enforced-hidden`, and the course has it visible. It is
   * re-hidden, whatever else this run does to it.
   *
   * This is the only visibility the publisher writes outside a create, and it
   * only ever conceals: there is no flag here that reveals anything.
   */
  readonly hide: boolean;
}

/**
 * What a run would do to one document. The verb carries the manifest entry
 * with it, so the activity a skip leaves standing is on the item that says
 * `skip` and nowhere else.
 */
export type PlanItem =
  | (PlannedDocument & { readonly verb: "create" })
  | (PlannedDocument & {
      readonly verb: "replace";
      /** The file resource whose file is replaced, and the record of it. */
      readonly published: FileResourceEntry;
      /**
       * The title the resource was published under, when the table now
       * gives it another one. The replace renames it, and the plan says so
       * before anything is applied.
       */
      readonly retitledFrom?: string;
    })
  | (PlannedDocument & {
      readonly verb: "skip";
      readonly published: FileResourceEntry;
    });

export interface Plan {
  /**
   * The Moodle site, so that applying can turn the brief's course module id
   * into the URL a Devoir's description points at. Decided by the configuration
   * and carried here rather than read again lower down, so one run cannot write
   * links to a second site.
   */
  readonly baseUrl: string;
  readonly items: readonly PlanItem[];
  /**
   * What this run would do to the Devoirs, one entry per Deliverable, in the
   * order the front matter defines them.
   *
   * Every Deliverable is here whatever the verb, so that the block an
   * instructor reads before applying states every Freeze in full — including
   * the ones nothing is going to happen to. A Deliverable left out because it
   * was already published is a date nobody reads again until a student meets
   * it.
   */
  readonly devoirs: readonly DevoirPlanItem[];
}

/**
 * What a run would do to one Devoir.
 *
 * An `update` rewrites the activity that is already in the course, keeping
 * the module id every Submission hangs off.
 */
export type DevoirVerb = "create" | "update" | "skip";

interface PlannedDevoir {
  readonly deliverable: Deliverable;
  /**
   * The document whose front matter defines this Deliverable, and which its
   * description links to.
   *
   * There is no field naming a brief, and there should not be: the definition
   * and the prose that explains it are one screen apart in one file, which is
   * the whole reason the definitions live where they do. So the brief is that
   * file, and a Deliverable defined in a document nobody publishes aborts.
   */
  readonly brief: PublishedDocument;
}

/**
 * What a run would do to one Devoir. As {@link PlanItem}, the verb carries the
 * manifest entry with it, so what is already in the course is on the item that
 * says `skip` and nowhere else.
 */
export type DevoirPlanItem =
  | (PlannedDevoir & { readonly verb: "create" })
  | (PlannedDevoir & {
      readonly verb: "skip";
      readonly published: DevoirEntry;
    })
  | (PlannedDevoir & {
      readonly verb: "update";
      /** The Devoir already in the course, and the record of it. */
      readonly published: DevoirEntry;
    });

/**
 * Everything a plan is decided from: the repository, the tables, the course.
 *
 * Deciding a link takes only the table, so that part is declared once, where
 * the link rules live, and this widens it.
 */
export interface PlanInput extends CrossReferenceInput {
  readonly manifest: Manifest;
  /** The course as it stands. */
  readonly snapshot: CourseSnapshot;
  readonly repoRoot: string;
  /** The Moodle site a Devoir's description will point at. */
  readonly baseUrl: string;
  /**
   * The Deliverables, already read and already checked. Handed in rather than
   * read here, because every refusal they can produce has to happen before the
   * course is opened, and the plan is built with the course already open.
   */
  readonly deliverables: readonly Deliverable[];
  /**
   * The Grid Source `publisher.json` names: its path, the Competencies it
   * declares and the facts it states, already read and checked for the reason
   * the Deliverables are, and the course's name from `publisher.json`. The
   * document the table lists under this source is published assembled
   * (ADR-0014), with these and each Deliverable's Freeze written into it.
   */
  readonly gridSource: {
    readonly source: string;
    readonly course: string;
    readonly competencies: readonly Competency[];
    readonly facts: GridFacts;
  };
}
