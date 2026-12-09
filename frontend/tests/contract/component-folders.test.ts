// @vitest-environment node
// Contract test `component-folders` (FE-STR-003, FE-STR-005): components,
// views and layouts are folders following the component pattern (guide
// 101): <Name>.vue, <Name>.test.ts and index.ts; <Name>.scss when it has
// styles, <Name>.types.ts unless trivial, <Name>.stories.ts optional. Other
// .vue files in a folder are that component's private parts (ADR 0003);
// App.vue is the shell's root.
/* eslint-disable security/detect-non-literal-fs-filename -- test: paths come from the repository */
import { existsSync, readdirSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

const src = path.resolve(__dirname, "../../src");

function vueFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return vueFiles(full);
    return entry.name.endsWith(".vue") ? [full] : [];
  });
}

const files = vueFiles(src);
const folders = [...new Set(files.map((file) => path.dirname(file)))];

describe("component folders", () => {
  it("every .vue file is in a component folder: its own or its component's (FE-STR-003)", () => {
    const stray = files.filter((file) => {
      if (path.relative(src, file) === path.join("app", "App.vue")) return false;
      const folder = path.dirname(file);
      return !existsSync(path.join(folder, `${path.basename(folder)}.vue`));
    });
    expect(stray.map((file) => path.relative(src, file))).toEqual([]);
  });

  it("every component folder has its test and index.ts (FE-STR-003, FE-STR-005)", () => {
    const missing = folders
      .filter((folder) => existsSync(path.join(folder, `${path.basename(folder)}.vue`)))
      .flatMap((folder) => {
        const name = path.basename(folder);
        return [`${name}.test.ts`, "index.ts"]
          .filter((file) => !existsSync(path.join(folder, file)))
          .map((file) => path.relative(src, path.join(folder, file)));
      });
    expect(missing).toEqual([]);
  });
});
