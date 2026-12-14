// Contract test `typography` (guide 403, FE-TYP-003): every registered
// language maps to a script with typeface profiles for every device; every
// role resolves for every script, device and density; sizes respect the
// device minimum; every referenced font file exists.
/* eslint-disable security/detect-non-literal-fs-filename -- test: paths come from the source tree */
import { existsSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { coreFrontend } from "../../plugins/apps";
import { languages } from "../../src/shared/i18n/languages";
import { typeRoles } from "../../tailwind.preset";
import { compileStyles, customProperties } from "../utils/styles";

const css = compileStyles('@use "typography";');
const parts = ["family", "size", "line", "weight", "stretch", "tracking", "transform", "numeric"];
const tablet = "40.0625em";
const media = { desktop: "", compact: `(width >= ${tablet})`, mobile: `(width < ${tablet})` };

const scripts = [...new Set(languages.map((l) => l.script))];

function selector(script: string, density = ""): string {
  return `:root[data-script="${script}"]${density ? `[data-density="${density}"]` : ""}`;
}

/** Sass probe: emits "name: value" custom properties from the typography maps. */
function probe(body: string): Map<string, string> {
  return customProperties(
    compileStyles(
      `@use "sass:map"; @use "sass:list"; @use "typography/typefaces/registry" as tf; @use "typography/scripts/registry" as sc; @use "typography/devices/desktop"; @use "typography/devices/mobile"; :root { ${body} }`,
    ),
    ":root",
  );
}

describe("typography", () => {
  it("the roles of the resolver are the roles of the Tailwind preset", () => {
    const resolved = new Set(
      [...customProperties(css, selector(scripts[0] as string)).keys()]
        .filter((n) => n.endsWith("-size"))
        .map((n) => n.replace(/^--type-/, "").replace(/-size$/, "")),
    );
    expect([...resolved].sort()).toEqual([...typeRoles].sort());
  });

  for (const script of scripts) {
    it(`every role resolves for ${script} on every device and density (FE-TYP-003)`, () => {
      const cases = [
        customProperties(css, selector(script), media.desktop),
        customProperties(css, selector(script, "compact"), media.compact),
        customProperties(css, selector(script), media.mobile),
      ];
      for (const vars of cases)
        for (const role of typeRoles)
          for (const part of parts)
            expect(vars.get(`--type-${role}-${part}`), `${role} ${part}`).toBeTruthy();
    });

    it(`${script} has rules, and every typeface a family and profiles, for every device (FE-TYP-003)`, () => {
      const found = probe(`
        --rules: #{map.has-key(sc.$scripts, "${script}", "desktop") and map.has-key(sc.$scripts, "${script}", "mobile")};
        @each $key, $t in tf.$typefaces {
          --#{$key}-family: #{map.has-key($t, "families", "${script}")};
          --#{$key}-profiles: #{map.has-key($t, "profiles", "desktop") and map.has-key($t, "profiles", "mobile")};
        }`);
      for (const [name, value] of found) expect(value, name).toBe("true");
    });
  }

  it("every size respects its device's minimum", () => {
    const found = probe(`
      @each $device in (desktop, mobile) {
        $module: if(sass($device == desktop): desktop.$sizes; else: mobile.$sizes);
        $min: if(sass($device == desktop): desktop.$min-size; else: mobile.$min-size);
        @each $density, $sizes in $module {
          @each $role, $pair in $sizes {
            --#{$device}-#{$density}-#{$role}: #{list.nth($pair, 1) >= $min};
          }
        }
      }`);
    expect(found.size).toBeGreaterThan(0);
    for (const [name, value] of found) expect(value, name).toBe("true");
  });

  it("every referenced font file exists (FE-FONT-002)", () => {
    const files = [...css.matchAll(/url\("@\/([^"]+)"\)/g)].map((m) => m[1] as string);
    expect(files.length).toBeGreaterThan(0);
    for (const file of files)
      expect(existsSync(path.join(coreFrontend, "src", file)), file).toBe(true);
  });
});
