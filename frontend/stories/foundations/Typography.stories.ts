// Foundations · type roles (01.02): every role through its type-<role>
// utility; sizes follow the viewport and the density (toolbar).
import type { Meta, StoryObj } from "@storybook/vue3-vite";

import { typeRoles } from "../../tailwind.preset";

const meta = { title: "Foundations/Typography" } satisfies Meta;
export default meta;

export const Roles: StoryObj = {
  render: () => ({
    setup: () => ({ roles: typeRoles }),
    template: `
      <div style="display: grid; grid-template-columns: max-content 1fr; gap: var(--space-4) var(--space-6); align-items: baseline">
        <template v-for="role in roles" :key="role">
          <span class="type-mono-s" style="color: var(--color-ink-muted)">type-{{ role }}</span>
          <span :class="'type-' + role">Plenum, upper · TCF-INL-0410 · 1,250.00</span>
        </template>
      </div>`,
  }),
};

// Chinese and Japanese, ahead of their scripts (ADR 0004): the bundled Noto
// Sans JP, SC or TC goes in front of a sans role's family, as
// _noto-sans-cjk.scss orders them (its Latin letters and figures then come
// from the CJK face), and after the face of a mono role, so identifiers and
// numbers stay mono. Latin script rules apply (line height, capitals): the
// CJK rules are not written yet.
const scripts = {
  latin: { lang: "en", family: "", sample: "Search parts and check stock" },
  japanese: { lang: "ja", family: "Noto Sans JP", sample: "部品を検索して在庫を確認する" },
  "chinese-simplified": {
    lang: "zh-Hans",
    family: "Noto Sans SC",
    sample: "搜索零件并查看库存",
  },
  "chinese-traditional": {
    lang: "zh-Hant",
    family: "Noto Sans TC",
    sample: "搜尋零件並查看庫存",
  },
} as const;

type ScriptKey = keyof typeof scripts;

export const Scripts: StoryObj<{ script: ScriptKey }> = {
  args: { script: "japanese" },
  argTypes: { script: { control: "inline-radio", options: Object.keys(scripts) } },
  render: (args) => ({
    setup: () => {
      const root = getComputedStyle(document.documentElement);
      const style = (role: string) => {
        const family = scripts[args.script].family;
        if (!family) return {};
        const stack = root
          .getPropertyValue(`--type-${role}-family`)
          .split(",")
          .map((name) => name.trim());
        const at = stack[0]?.includes("Mono") ? 1 : 0;
        stack.splice(at, 0, `"${family}"`);
        return { fontFamily: stack.join(", ") };
      };
      return { roles: typeRoles, args, scripts, style };
    },
    template: `
      <div
        :lang="scripts[args.script].lang"
        style="display: grid; grid-template-columns: max-content 1fr; gap: var(--space-4) var(--space-6); align-items: baseline"
      >
        <template v-for="role in roles" :key="role">
          <span class="type-mono-s" lang="en" style="color: var(--color-ink-muted)">type-{{ role }}</span>
          <span
            :class="'type-' + role"
            :style="style(role)"
          >{{ scripts[args.script].sample }} · TCF-INL-0410 · 1,250.00</span>
        </template>
      </div>`,
  }),
};
