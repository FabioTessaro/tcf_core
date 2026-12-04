// The icon of a tag (03.17): none, a name, the severity's own ("auto"), or
// the first matching rule.
import type { IconName } from "@/icon-names";

import type { TagFill, TagIconRule } from "./Tag.types";

const severityIcons: Partial<Record<TagFill, IconName>> = {
  accent: "info",
  success: "check_circle",
  warning: "warning",
  danger: "error",
};

function matches(rule: TagIconRule, label: string): boolean {
  const { match } = rule;
  if (typeof match === "string") return match === label;
  if (match instanceof RegExp) return match.test(label);
  if (typeof match === "function") return match(label);
  return match.includes(label);
}

export function tagIcon(options: {
  label: string;
  fill: TagFill;
  cut: boolean;
  icon?: IconName | "auto";
  rules?: readonly TagIconRule[];
}): IconName | null {
  if (options.cut) return null;
  if (options.icon === "auto") return severityIcons[options.fill] ?? null;
  if (options.icon) return options.icon;
  const rule = options.rules?.find((r) => matches(r, options.label));
  return rule?.icon ?? null;
}
