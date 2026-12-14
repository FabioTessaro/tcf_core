// Contract test `tokens` (guide 403): every token the Tailwind preset uses
// exists; every theme defines every token (FE-STY-006); apps override only
// app-themable tokens (FE-STY-005); the preset's breakpoints are the tokens'.
/* eslint-disable security/detect-non-literal-fs-filename -- test: paths come from the bench layout */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { discoverApps } from "../../plugins/apps";
import preset, { breakpoints } from "../../tailwind.preset";
import { compileStyles, customProperties, referencedTokens } from "../utils/styles";

const themes = compileStyles('@use "themes/scales"; @use "themes/light"; @use "themes/dark";');
const typography = compileStyles('@use "typography";');
const light = customProperties(themes, ':root[data-theme="light"]');
const dark = customProperties(themes, ':root[data-theme="dark"]');
const scales = customProperties(themes, ":root");
const roles = customProperties(typography, ":root");

function appThemable(): string[] {
  const css = compileStyles(
    '@use "themes/app-themable" as t; :root { --list: #{t.$app-themable}; }',
  );
  return (customProperties(css, ":root").get("--list") ?? "").split(/,\s*/);
}

describe("tokens", () => {
  it("every theme defines every token (FE-STY-006)", () => {
    expect(light.size).toBeGreaterThan(0);
    expect([...dark.keys()].sort()).toEqual([...light.keys()].sort());
  });

  it("every token the Tailwind preset uses exists (FE-STY-001)", () => {
    const defined = new Set([...light.keys(), ...scales.keys(), ...roles.keys()]);
    const used = referencedTokens(JSON.stringify(preset.theme));
    expect(used.length).toBeGreaterThan(0);
    expect(used.filter((name) => !defined.has(name))).toEqual([]);
  });

  it("the type utilities read tokens the resolver defines (FE-TYP-001)", () => {
    for (const name of [...roles.keys()].filter((n) => n.startsWith("--type-")))
      expect(roles.get(name)).not.toBe("");
  });

  it("the preset's breakpoints are the tokens' breakpoints", () => {
    const css = compileStyles(
      '@use "themes/tokens" as t; :root { @each $k, $v in t.$breakpoint { --bp-#{$k}: #{$v}; } }',
    );
    const tokens = customProperties(css, ":root");
    expect(Object.fromEntries([...tokens].map(([k, v]) => [k.replace("--bp-", ""), v]))).toEqual(
      breakpoints,
    );
  });

  it("app-themable tokens are theme tokens", () => {
    for (const name of appThemable()) expect(light.has(name)).toBe(true);
  });

  it("apps override only app-themable tokens (FE-STY-005)", () => {
    const allowed = new Set(appThemable());
    const known = new Set([...light.keys(), ...scales.keys(), ...roles.keys()]);
    for (const app of discoverApps()) {
      const dir = path.join(app.real, "styles");
      if (!existsSync(dir)) continue;
      for (const file of readdirSync(dir).filter((f) => f.endsWith(".scss"))) {
        const text = readFileSync(path.join(dir, file), "utf8");
        const set = [...text.matchAll(/(--[a-z0-9-]+)\s*:/g)].map((m) => m[1] as string);
        expect(
          set.filter((name) => known.has(name) && !allowed.has(name)),
          `${app.name}/frontend/styles/${file}`,
        ).toEqual([]);
      }
    }
  });
});
