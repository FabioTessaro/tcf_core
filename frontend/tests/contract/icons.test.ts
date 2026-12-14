// @vitest-environment node
// Contract test `icons` (guide 403): every name an app lists in its icons.json
// exists in Material Symbols (FE-ICON-002); the generated types, font and
// stylesheet match the union (FE-ICON-003, 004).
/* eslint-disable security/detect-non-literal-fs-filename -- test: paths come from the bench layout */
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

import { beforeAll, describe, expect, it } from "vitest";

import { coreFrontend, discoverApps, iconUnion } from "../../plugins/apps";
import {
  iconFontFile,
  iconGeneratedDir,
  iconNamesSource,
  iconStylesheet,
  iconStylesheetFile,
  readCodepoints,
  unknownIcons,
  writeIconAssets,
} from "../../plugins/emit-shared-assets";

const listed = [coreFrontend, ...discoverApps().map((app) => app.frontend)]
  .map((dir) => path.join(dir, "icons.json"))
  .filter((file) => existsSync(file))
  .map((file) => ({ file, names: JSON.parse(readFileSync(file, "utf8")) as unknown }));

beforeAll(() => writeIconAssets());

describe("icons", () => {
  it("every icons.json is a list of names (FE-ICON-002)", () => {
    for (const { names } of listed) {
      expect(Array.isArray(names)).toBe(true);
      for (const name of names as unknown[]) expect(name).toMatch(/^[a-z0-9_]+$/);
    }
  });

  it("every listed name exists in Material Symbols (FE-ICON-002)", () => {
    for (const { file, names } of listed) expect(unknownIcons(names as string[]), file).toEqual([]);
  });

  it("the generated types are the union (FE-ICON-004)", () => {
    const generated = readFileSync(path.join(coreFrontend, "src", "icon-names.d.ts"), "utf8");
    expect(generated).toBe(iconNamesSource(iconUnion()));
  });

  it("the subset font and its stylesheet cover the union (FE-ICON-003)", () => {
    const css = readFileSync(path.join(iconGeneratedDir, iconStylesheetFile), "utf8");
    expect(css).toBe(iconStylesheet(iconUnion(), readCodepoints()));
    for (const name of iconUnion()) expect(css).toContain(`.ms-${name}::before`);
    expect(existsSync(path.join(iconGeneratedDir, iconFontFile))).toBe(true);
  });
});
