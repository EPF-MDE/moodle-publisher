// Test support: what a temporary fixture repository exposes to a test, and
// what running the command line against it returns.
export interface CommandResult {
  readonly code: number;
  readonly stdout: string;
  readonly stderr: string;
}

export interface Workspace {
  readonly root: string;
  readonly manifestPath: string;
  readonly coursePath: string;
  readonly catalogPath: string;
  readonly envPath: string;
  write(relative: string, contents: string): void;
  remove(relative: string): void;
  writeCatalog(catalog: unknown): void;
  writeCourse(course: unknown): void;
  writeEnv(contents: string): void;
  readManifest(): {
    version: number;
    documents: Record<string, Record<string, string>>;
  };
  readCourse(): {
    courseId: string;
    /**
     * A fixture may write a section as a bare name, which reads as visible.
     * The publisher writes them out in full, so a test reading a course back
     * gets either shape and asks for what it needs through {@link sectionsOf}.
     */
    sections: (string | { name: string; visible?: boolean })[];
    items: {
      moduleId: string;
      name: string;
      section: string;
      visible: boolean;
      stealth?: boolean;
      body: string;
      /** The name of the file a file resource holds; absent on any other activity. */
      fileName?: string;
    }[];
    /**
     * The collection settings of the activities that are Devoirs, by module
     * id. Absent from a course that has none, which is most fixtures.
     */
    devoirs?: Record<
      string,
      {
        onlineText: boolean;
        fileUpload: boolean;
        due: string;
        cutOff: string;
      }
    >;
    /**
     * What Students have handed in, by the module id of the Devoir it was
     * handed into. Absent from every course no test has handed anything into,
     * which is most of them: nothing in this program ever writes one.
     */
    submissions?: Record<string, { email: string; url: string }[]>;
  };
  publisher(
    args: readonly string[],
    env?: Record<string, string | undefined>
  ): Promise<CommandResult>;
}
