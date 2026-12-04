// Helpers of the style contract tests (guide 403): compile the global styles
// with Sass and read the custom properties they define, per selector and
// media query.
import path from "node:path";

import postcss, { type AtRule, type Rule } from "postcss";
import { compileString } from "sass-embedded";

import { coreFrontend } from "../../plugins/apps";

export const stylesDir = path.join(coreFrontend, "src", "styles");

/** Compile SOURCE (Sass) with src/styles as the load path. */
export function compileStyles(source: string): string {
  return compileString(source, { loadPaths: [stylesDir] }).css;
}

export interface Declarations {
  /** The rule's selectors, one per line, attribute values unquoted (as Sass writes them). */
  selector: string;
  /** The enclosing @media query, or "" at the top level. */
  media: string;
  /** Property → value, custom properties included. */
  values: Map<string, string>;
}

/** SELECTOR with its attribute values unquoted: [a="b"] → [a=b]. */
function unquote(selector: string): string {
  return selector.replace(/="([^"]*)"\]/g, "=$1]");
}

/** Every rule of CSS with its declarations. */
export function rules(css: string): Declarations[] {
  const found: Declarations[] = [];
  postcss.parse(css).walkRules((rule: Rule) => {
    const parent = rule.parent;
    const media =
      parent?.type === "atrule" && (parent as AtRule).name === "media"
        ? (parent as AtRule).params
        : "";
    const values = new Map<string, string>();
    rule.walkDecls((decl) => {
      values.set(decl.prop, decl.value);
    });
    found.push({ selector: rule.selectors.map(unquote).join("\n"), media, values });
  });
  return found;
}

/** Custom properties set by rules whose selector list includes SELECTOR, at top level or in MEDIA. */
export function customProperties(css: string, selector: string, media = ""): Map<string, string> {
  const result = new Map<string, string>();
  for (const rule of rules(css)) {
    if (rule.media !== media || !rule.selector.split("\n").includes(unquote(selector))) continue;
    for (const [prop, value] of rule.values) if (prop.startsWith("--")) result.set(prop, value);
  }
  return result;
}

/** The names of every var(--…) referenced in TEXT. */
export function referencedTokens(text: string): string[] {
  return [...new Set([...text.matchAll(/var\((--[a-z0-9-]+)\)/g)].map((m) => m[1] as string))];
}
