// Test support: the packaged publisher, installed into a course repository as
// `npm install` and `install-skills` leave it.
import { mkdirSync, symlinkSync } from "node:fs";
import { dirname, join } from "node:path";

import { SKILLS } from "../packages/skills/installed.ts";
import type { Workspace } from "./workspace-shape.ts";

export { SKILLS } from "../packages/skills/installed.ts";

/**
 * The command line as a course repository installs it: the package `npm pack`
 * makes, installed by the suite's global setup (`packaged.ts`) and started
 * through its binary, never from this checkout's sources.
 */
export function packagedCli(): string {
  const bin = process.env["PUBLISHER_PACKAGED_BIN"];
  if (bin === undefined)
    throw new Error(
      "PUBLISHER_PACKAGED_BIN is not set. Run the suite through `npm test`, " +
        "whose global setup packs and installs the publisher."
    );
  return bin;
}

/** The package name a course repository installs the publisher under. */
export const PUBLISHER_PACKAGE = "@epf-mde/moodle-publisher";

/**
 * Where the suite's global setup installed the packed publisher: what a course
 * repository finds under its own `node_modules`, glossary and ADRs included.
 */
export function installedPublisher(): string {
  // The binary is linked from node_modules/.bin, beside the package it runs.
  return join(dirname(dirname(packagedCli())), PUBLISHER_PACKAGE);
}

/** Where a course repository's `node_modules` holds the publisher. */
export const INSTALLED_PUBLISHER = `node_modules/${PUBLISHER_PACKAGE}`;

/** The publisher installed into the course repository, as `npm install` leaves it. */
export function installPublisher(workspace: Workspace): void {
  const target = join(workspace.root, INSTALLED_PUBLISHER);
  mkdirSync(dirname(target), { recursive: true });
  symlinkSync(installedPublisher(), target, "dir");
}

/** The `GLOSSARY-MAP.md` the README shows: the course's context beside the publisher's. */
export const CONTEXT_MAP_MARKDOWN = `# Glossary map

- [Course](./GLOSSARY.md) and its [ADRs](./docs/adr/): this course.
- [Publisher](./${INSTALLED_PUBLISHER}/GLOSSARY.md) and its
  [ADRs](./${INSTALLED_PUBLISHER}/docs/adr/): publishing and grading.
`;

/**
 * Where a course repository links one of the publisher's skills. Written out
 * here rather than taken from the skills package, whose layout is private and
 * is what the tests hold it to.
 */
export function skillLink(name: string): string {
  return `.claude/skills/${name}`;
}

/**
 * The publisher's skills linked into the course repository as `install-skills`
 * links them: a relative symlink into the installed publisher.
 */
export function linkSkills(workspace: Workspace): void {
  for (const name of SKILLS) {
    const link = join(workspace.root, skillLink(name));
    mkdirSync(dirname(link), { recursive: true });
    symlinkSync(`../../${INSTALLED_PUBLISHER}/skills/${name}`, link, "dir");
  }
}

/**
 * The publisher installed, the course repository's context pointer into it and
 * its skills linked: what `check` requires of every course repository before it
 * passes.
 */
export function pointContextAtPublisher(workspace: Workspace): void {
  installPublisher(workspace);
  workspace.write("GLOSSARY-MAP.md", CONTEXT_MAP_MARKDOWN);
  linkSkills(workspace);
}
