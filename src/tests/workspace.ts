// Test support: a temporary repository of fixture documents, and a way to run
// the command line against it with the fake driver.
import { execFile } from "node:child_process";
import {
  mkdtempSync,
  mkdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
  existsSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { promisify } from "node:util";

import { INTERVIEW_MARKDOWN, ORAL_SCRIPT_SOURCE } from "./course-fixtures.ts";
import { GRID_SOURCE, GRID_TITLE, writeGrid } from "./grid-fixture.ts";
import { packagedCli } from "./installed-publisher.ts";
import type { Workspace } from "./workspace-shape.ts";

const run = promisify(execFile);

/** The course every run in this suite is pointed at. */
export const COURSE_ID = "4242";

/** What the fixture repository's `publisher.json` calls its Course. */
export const COURSE_NAME = "Coding Agents Management 2026";

export function makeWorkspace(): Workspace {
  const root = mkdtempSync(join(tmpdir(), "publisher-test-"));
  const manifestPath = join(root, "moodle-manifest.json");
  const coursePath = join(root, ".course.json");
  // What the course publishes, at the root of the repository, where every run
  // reads it.
  const catalogPath = join(root, "publisher.json");
  // The .env at the root every run starts in, empty unless a test writes it:
  // the suite must never read — or be changed by — the .env the developer
  // keeps in their own course repository.
  const envPath = join(root, ".env");

  const workspace: Workspace = {
    root,
    manifestPath,
    coursePath,
    catalogPath,
    envPath,

    write(relative, contents) {
      const path = join(root, relative);
      mkdirSync(dirname(path), { recursive: true });
      writeFileSync(path, contents, "utf8");
    },

    remove(relative) {
      rmSync(join(root, relative), { force: true });
    },

    writeCatalog(catalog) {
      // The grid and the Course name are the fixture's own unless a test
      // names others: every repository has both, and a catalog is about what
      // it publishes.
      const withGrid = {
        course: COURSE_NAME,
        grid: GRID_SOURCE,
        ...(catalog as object),
      };
      writeFileSync(catalogPath, JSON.stringify(withGrid, null, 2), "utf8");
    },

    writeCourse(course) {
      writeFileSync(coursePath, JSON.stringify(course, null, 2), "utf8");
    },

    writeEnv(contents) {
      writeFileSync(envPath, contents, "utf8");
    },

    readManifest() {
      if (!existsSync(manifestPath)) return { version: 1, documents: {} };
      return JSON.parse(readFileSync(manifestPath, "utf8"));
    },

    readCourse() {
      if (!existsSync(coursePath))
        return { courseId: "", sections: [], items: [] };
      return JSON.parse(readFileSync(coursePath, "utf8"));
    },

    async publisher(args, env = {}) {
      const overrides: Record<string, string | undefined> = {
        MOODLE_BASE_URL: "https://moodle.example.test",
        MOODLE_COURSE_ID: COURSE_ID,
        PUBLISHER_DRIVER: "fake",
        PUBLISHER_FAKE_COURSE: coursePath,
        // The run's state follows the directory it is started in, so none of
        // its paths is set — and none a developer's shell exports leaks in.
        PUBLISHER_REPO_ROOT: undefined,
        PUBLISHER_MANIFEST: undefined,
        PUBLISHER_ENV_FILE: undefined,
        MOODLE_RUN_DIR: undefined,
        ...env,
      };
      const environment: NodeJS.ProcessEnv = { ...process.env, ...overrides };
      for (const [key, value] of Object.entries(overrides)) {
        if (value === undefined) delete environment[key];
      }
      try {
        // Started from the workspace, as an instructor starts it from the
        // course repository.
        const { stdout, stderr } = await run(process.execPath, [packagedCli(), ...args], {
          cwd: root,
          env: environment,
        });
        return { code: 0, stdout, stderr };
      } catch (error) {
        const failure = error as {
          code?: number;
          stdout?: string;
          stderr?: string;
        };
        return {
          code: failure.code ?? 1,
          stdout: failure.stdout ?? "",
          stderr: failure.stderr ?? "",
        };
      }
    },
  };

  // The document under test, plus the instructor material it must not be
  // confused with. Both exist in every fixture repository, as they do in the
  // real one; only the first is in the catalog until a test says otherwise.
  //
  // The grid defines the Deliverables, as the real one does: it is where every
  // run reads them from, and a grid defining none aborts.
  workspace.writeEnv("");
  writeGrid(workspace);
  workspace.write(ORAL_SCRIPT_SOURCE, INTERVIEW_MARKDOWN);
  workspace.writeCatalog({
    published: [
      {
        source: GRID_SOURCE,
        title: "Assessment Grid — how you are graded",
        section: "Assessment",
      },
    ],
  });

  return workspace;
}

/**
 * A fixture repository whose grid carries `frontMatter`, and a catalog that
 * names it as the grid and publishes it.
 *
 * The catalog's `grid` is what makes it read at all: nothing is discovered by
 * noticing that a document happens to carry front matter.
 */
export function gridDefining(frontMatter: string): Workspace {
  const workspace = makeWorkspace();
  writeGrid(workspace, frontMatter);
  workspace.writeCatalog({
    grid: GRID_SOURCE,
    published: [
      {
        source: GRID_SOURCE,
        title: GRID_TITLE,
        section: "Assessment",
      },
    ],
  });
  return workspace;
}
