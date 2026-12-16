// The portal's Tailwind preset (FE-COMP-005): every scale the utilities use is
// replaced by the design tokens of src/styles/themes/ (CSS custom properties),
// so utilities never carry raw values (FE-STY-001). Tailwind's own font sizes,
// weights, line heights and letter spacing are removed: text is set only with
// the type-<role> utilities, which read the typography resolver (FE-TYP-001).
// The tokens contract test checks every token named here exists.
import type { Config } from "tailwindcss";
import plugin from "tailwindcss/plugin";

import { breakpoints } from "./src/shared/constants/breakpoints";

/** The type roles of src/styles/typography/_roles.scss. */
export const typeRoles = [
  "display",
  "hero",
  "kpi",
  "page-title",
  "section-title",
  "panel-title",
  "subsection",
  "overline",
  "bar-title",
  "body-l",
  "body",
  "body-strong",
  "body-s",
  "body-s-strong",
  "caption",
  "button",
  "button-s",
  "button-l",
  "field-label",
  "input",
  "input-s",
  "input-l",
  "input-mono-s",
  "input-mono",
  "input-mono-l",
  "field-label-s",
  "otp",
  "help",
  "navigation",
  "menu-item",
  "tag",
  "tooltip",
  "chip",
  "label-s",
  "badge",
  "avatar-s",
  "avatar-m",
  "avatar-l",
  "avatar-xl",
  "table-header",
  "cell",
  "numeric",
  "identifier",
  "mono-s",
] as const;

/** The colour roles of the themes (--color-<role>). */
export const colorRoles = [
  "bg",
  "surface",
  "surface-2",
  "surface-3",
  "surface-raised",
  "ink-strong",
  "ink",
  "ink-muted",
  "ink-disabled",
  "line",
  "line-strong",
  "accent",
  "accent-hover",
  "accent-pressed",
  "accent-subtle",
  "on-accent",
  "success",
  "success-bg",
  "warning",
  "warning-bg",
  "danger",
  "danger-hover",
  "danger-pressed",
  "danger-bg",
  "on-danger",
  "info",
  "info-bg",
  "scrim",
  "ripple",
  "ripple-on-fill",
  "contrast",
  "on-contrast",
  "on-custom",
  "skeleton",
  "skeleton-shimmer",
  "skeleton-on-dark",
  "skeleton-on-dark-shimmer",
  "wash",
  "key-line",
  "key-ink",
  "warning-fill",
  "on-warning",
  "on-success",
] as const;

export { breakpoints };

const token = (name: string) => `var(--${name})`;
const scale = <K extends string>(keys: readonly K[], prefix: string) =>
  Object.fromEntries(keys.map((key) => [key, token(`${prefix}-${key}`)])) as Record<K, string>;

const space = { "0": "0", ...scale(["1", "2", "3", "4", "5", "6", "7", "8"], "space") };

// Heights and widths a component sizes itself to: control heights, density
// (control, row, item), icon boxes and hit areas.
const sizes = {
  ...Object.fromEntries(
    ["xs", "s", "m", "l", "xl"].map((k) => [`control-${k}`, token(`size-control-${k}`)]),
  ),
  ...Object.fromEntries(
    ["xs", "s", "m", "l", "xl", "2xl", "3xl"].map((k) => [`icon-${k}`, token(`size-icon-${k}`)]),
  ),
  "target-touch": token("size-target-touch"),
  "target-pointer": token("size-target-pointer"),
  control: token("density-control-height"),
  row: token("density-row-height"),
  item: token("density-item-height"),
};

const widths = scale(
  [
    "menu-min",
    "menu-max",
    "popover-min",
    "popover-max",
    "dialog-s",
    "dialog-m",
    "dialog-l",
    "dialog-xl",
    "drawer-s",
    "drawer-m",
    "drawer-l",
    "toast",
    "toast-min",
    "toast-max",
    "tooltip-max",
    "tooltip-max-phone",
    "confirm-min",
    "confirm-max",
    "confirm-dialog-min",
    "confirm-dialog-max",
    "select-max",
    "sidebar",
    "rail",
    "field-min",
    "content-max",
    "container-s",
    "container-m",
    "measure-text",
    "measure-form",
    "pane-s",
    "pane-m",
    "pane-l",
  ],
  "width",
);

const typeUtilities = plugin(({ addUtilities }) => {
  addUtilities(
    Object.fromEntries(
      typeRoles.map((role) => [
        `.type-${role}`,
        {
          fontFamily: token(`type-${role}-family`),
          fontSize: token(`type-${role}-size`),
          fontStretch: token(`type-${role}-stretch`),
          fontVariantNumeric: token(`type-${role}-numeric`),
          fontOpticalSizing: token(`type-${role}-optical-sizing`),
          fontWeight: token(`type-${role}-weight`),
          lineHeight: token(`type-${role}-line`),
          letterSpacing: token(`type-${role}-tracking`),
          textTransform: token(`type-${role}-transform`),
        },
      ]),
    ),
  );
});

const preset: Partial<Config> = {
  // Page widths and margins come from the Container component (02.03), not
  // Tailwind's .container, whose breakpoint widths the design does not use.
  corePlugins: { container: false },
  // The type utilities are the typography API: always generated, so a role
  // chosen at runtime (`type-${role}`) works too.
  safelist: typeRoles.map((role) => `type-${role}`),
  theme: {
    screens: breakpoints,
    colors: {
      transparent: "transparent",
      current: "currentColor",
      inherit: "inherit",
      ...scale(colorRoles, "color"),
    },
    spacing: space,
    borderRadius: { none: token("radius") },
    borderWidth: {
      DEFAULT: token("line-hair"),
      "0": "0",
      ...scale(["hair", "mark", "select", "severity", "track"], "line"),
    },
    boxShadow: { none: "none", ...scale(["1", "2"], "shadow") },
    zIndex: {
      "0": "0",
      auto: "auto",
      ...scale(["sticky", "menu", "drawer", "dialog", "toast", "tooltip"], "layer"),
    },
    transitionDuration: scale(
      ["instant", "quick", "fast", "base", "moderate", "slow", "long"],
      "dur",
    ),
    transitionTimingFunction: scale(["standard", "enter", "exit"], "ease"),
    transitionDelay: { "0": "0ms" },
    // Typography only through the type-<role> utilities (FE-TYP-001).
    fontFamily: {},
    fontSize: {},
    fontWeight: {},
    lineHeight: {},
    letterSpacing: {},
    // The focus ring comes from the focus-ring mixin, never from utilities.
    ringWidth: {},
    ringOffsetWidth: {},
    outlineWidth: {},
    outlineOffset: {},
    extend: {
      height: sizes,
      minHeight: sizes,
      width: { ...sizes, ...widths },
      minWidth: { ...sizes, ...widths },
      maxWidth: widths,
    },
  },
  plugins: [typeUtilities],
};

export default preset;
