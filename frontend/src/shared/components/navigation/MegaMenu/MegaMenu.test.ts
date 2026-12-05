import { enableAutoUnmount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { nextTick } from "vue";

import { phoneQuery } from "@shared/constants";
import { fakeMatchMedia, renderTemplate } from "@tests/utils/render";

import type { MegaMenuSection } from "./MegaMenu.types";
import MegaMenu from "./MegaMenu.vue";

enableAutoUnmount(afterEach);
afterEach(() => {
  vi.unstubAllGlobals();
  document.body.innerHTML = "";
});

const tick = async () => {
  for (let i = 0; i < 4; i += 1) await nextTick();
};

const key = (name: string, target: Element | null = document.activeElement) =>
  target?.dispatchEvent(
    new KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true }),
  );

const sections: MegaMenuSection[] = [
  {
    label: "Products",
    columns: [
      {
        heading: "Engines",
        links: [
          { label: "Turbines", href: "/turbines" },
          { label: "Pumps", href: "/pumps" },
        ],
      },
      {
        heading: "Parts",
        links: [{ label: "Plenums", href: "/plenums", description: "Inlet parts" }],
      },
    ],
  },
  {
    label: "Services",
    columns: [{ heading: "Support", links: [{ label: "Repairs", href: "/repairs" }] }],
  },
];

function mount(extra = "") {
  return renderTemplate(
    `<div><MegaMenu :sections="sections" label="Main" ${extra} /><button id="out">Out</button></div>`,
    { MegaMenu },
    () => ({ sections }),
  );
}

const triggers = () => [...document.querySelectorAll<HTMLElement>(".mega-trigger")];
const links = () =>
  [...document.querySelectorAll(".mega-link")].map((link) => link.textContent?.trim());

describe("MegaMenu (07.04)", () => {
  it("is a disclosure: buttons with aria-expanded open a panel of link lists", async () => {
    mount();
    const [products] = triggers();
    expect(products?.getAttribute("aria-expanded")).toBe("false");
    expect(products?.getAttribute("role")).toBeNull();
    products?.click();
    await tick();
    expect(products?.getAttribute("aria-expanded")).toBe("true");
    expect(document.getElementById(products?.getAttribute("aria-controls") ?? "")).not.toBeNull();
    expect(document.querySelectorAll(".mega-link")).toHaveLength(3);
    expect(document.querySelector(".mega-link-description")?.textContent).toBe("Inlet parts");
    expect(document.querySelectorAll(".mega-column")).toHaveLength(2);
    expect(await axe(document.querySelector(".mega") as HTMLElement)).toHaveNoViolations();
  });

  it("one panel at a time; Escape closes and returns focus", async () => {
    mount();
    const [products, services] = triggers();
    products?.click();
    await tick();
    services?.click();
    await tick();
    expect(products?.getAttribute("aria-expanded")).toBe("false");
    expect(links()).toEqual(["Repairs"]);
    document.querySelector<HTMLElement>(".mega-link")?.focus();
    key("Escape");
    await tick();
    expect(services?.getAttribute("aria-expanded")).toBe("false");
    expect(document.activeElement).toBe(services);
  });

  it("a press outside closes it", async () => {
    mount();
    triggers()[0]?.click();
    await tick();
    document.getElementById("out")?.dispatchEvent(new Event("pointerdown", { bubbles: true }));
    await tick();
    expect(document.querySelector(".mega-panel")).toBeNull();
  });

  it("vertical: → opens the category's panel on its first link, ← goes back", async () => {
    mount('orientation="vertical"');
    const [products] = triggers();
    products?.focus();
    key("ArrowRight");
    await tick();
    expect(document.activeElement?.textContent?.trim()).toBe("Turbines");
    key("ArrowLeft");
    expect(document.activeElement).toBe(products);
  });

  it("on phones the sections are an accordion in the drawer", async () => {
    vi.stubGlobal("matchMedia", fakeMatchMedia([phoneQuery]).matchMedia);
    mount();
    await tick();
    document.querySelector<HTMLElement>('[aria-haspopup="dialog"]')?.click();
    await tick();
    const dialog = document.querySelector('[role="dialog"]');
    expect(dialog?.getAttribute("aria-label")).toBe("Main");
    expect(dialog?.textContent).toContain("Products");
    expect(dialog?.textContent).toContain("Services");
  });

  it("on phones drill mode shows a back row", async () => {
    vi.stubGlobal("matchMedia", fakeMatchMedia([phoneQuery]).matchMedia);
    mount('mobile="drill"');
    await tick();
    document.querySelector<HTMLElement>('[aria-haspopup="dialog"]')?.click();
    await tick();
    document.querySelector<HTMLElement>(".mega-drill-row")?.click();
    await tick();
    expect(document.querySelector("[data-back]")).not.toBeNull();
    expect(links()).toEqual(["Turbines", "Pumps", "Plenums"]);
  });
});
