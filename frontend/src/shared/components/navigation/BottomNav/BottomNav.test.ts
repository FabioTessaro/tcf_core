import { enableAutoUnmount } from "@vue/test-utils";
import { afterEach, describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { nextTick } from "vue";

import { render } from "@tests/utils/render";
import { tk } from "@tests/utils/texts";

import type { NavLink } from "../nav-link";

import BottomNav from "./BottomNav.vue";

enableAutoUnmount(afterEach);
afterEach(() => {
  document.body.innerHTML = "";
});

const tick = async () => {
  for (let i = 0; i < 4; i += 1) await nextTick();
};

const links: NavLink[] = [
  { label: "Home", icon: "home", href: "/" },
  { label: "Parts", icon: "inventory_2", href: "/parts", badge: 3 },
  { label: "Orders", icon: "list_alt", href: "/orders" },
  { label: "Plants", icon: "factory", href: "/plants" },
  { label: "Teams", icon: "group", href: "/teams" },
];

describe("BottomNav (07.07.6)", () => {
  it("up to four destinations; the current one has aria-current", async () => {
    const wrapper = render(BottomNav, {
      props: { items: links.slice(0, 4), label: "Main", current: "Parts" },
    });
    expect(wrapper.get("nav").attributes("aria-label")).toBe("Main");
    const items = wrapper.findAll(".bottom-nav-item");
    expect(items.map((item) => item.text())).toEqual(["Home", "3Parts", "Orders", "Plants"]);
    expect(items.at(1)?.attributes("aria-current")).toBe("page");
    expect(await axe(wrapper.element as HTMLElement)).toHaveNoViolations();
  });

  it("past four the fourth slot is More, lit when the current page is in it", async () => {
    const wrapper = render(BottomNav, { props: { items: links, label: "Main", current: "Teams" } });
    const items = wrapper.findAll(".bottom-nav-item");
    expect(items.map((item) => item.text())).toEqual([
      "Home",
      "3Parts",
      "Orders",
      tk("common.menu.more"),
    ]);
    const more = items.at(3);
    expect(more?.attributes("data-current")).toBeDefined();
    more?.element.dispatchEvent(new MouseEvent("click", { bubbles: true, detail: 1 }));
    await tick();
    const rows = [...document.querySelectorAll("[data-menu-entry]")].map((row) =>
      row.textContent?.trim(),
    );
    expect(rows).toEqual(["Plants", "Teams"]);
  });
});
