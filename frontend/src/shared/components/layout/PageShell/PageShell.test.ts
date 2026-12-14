import { enableAutoUnmount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { nextTick, ref } from "vue";

import { dockQuery, phoneQuery, tabletQuery } from "@shared/constants";
import { fakeMatchMedia, renderTemplate } from "@tests/utils/render";
import { tk } from "@tests/utils/texts";

import PageShell from "./PageShell.vue";

enableAutoUnmount(afterEach);
afterEach(() => {
  vi.unstubAllGlobals();
  document.body.innerHTML = "";
});

const tick = async () => {
  for (let i = 0; i < 4; i += 1) await nextTick();
};

function mount(queries: string[] = []) {
  vi.stubGlobal("matchMedia", fakeMatchMedia(queries).matchMedia);
  const detail = ref(true);
  const wrapper = renderTemplate(
    `<PageShell v-model:detail="detail" main-label="Parts" detail-label="INL-0420">
      <template #header><div id="header">Header</div></template>
      <template #phone-header><div id="title-bar">Title</div></template>
      <template #nav="{ tablet }"><nav aria-label="App" :data-tablet="tablet || undefined">Nav</nav></template>
      <h1>Parts</h1>
      <template #detail="{ docked }"><p id="detail" :data-docked="docked">Detail</p></template>
      <template #bottom><div id="bottom">Bottom</div></template>
    </PageShell>`,
    { PageShell },
    () => ({ detail }),
  );
  return { wrapper, detail };
}

describe("PageShell (02.06)", () => {
  it("a skip link to main, the regions, and the detail docked from 1280", async () => {
    mount([dockQuery]);
    await tick();
    const skip = document.querySelector<HTMLAnchorElement>(".page-shell-skip");
    expect(skip?.textContent).toBe(tk("common.pageShell.skip"));
    expect(document.body.querySelector("a")).toBe(skip);
    skip?.click();
    expect(document.activeElement?.tagName).toBe("MAIN");
    expect(document.querySelector("main")?.getAttribute("aria-label")).toBe("Parts");
    expect(document.querySelector("aside")?.getAttribute("aria-label")).toBe("INL-0420");
    expect(document.getElementById("detail")?.dataset.docked).toBe("true");
    expect(document.querySelector('[role="dialog"]')).toBeNull();
    expect(document.getElementById("bottom")).toBeNull();
    expect(await axe(document.querySelector(".page-shell") as HTMLElement)).toHaveNoViolations();
  });

  it("below 1280 the detail is a drawer", async () => {
    const { detail } = mount();
    await tick();
    expect(document.querySelector("aside")).toBeNull();
    expect(document.querySelector('[role="dialog"]')?.textContent).toContain("Detail");
    detail.value = false;
    await tick();
    expect(document.querySelector('[role="dialog"]')).toBeNull();
  });

  it("tablets tell the nav to use its rail", async () => {
    mount([tabletQuery]);
    await tick();
    expect(document.querySelector('nav[aria-label="App"]')?.hasAttribute("data-tablet")).toBe(true);
  });

  it("phones: the title bar and the bottom navigation; the detail is its own screen", async () => {
    const { detail } = mount([phoneQuery, dockQuery]);
    await tick();
    expect(document.getElementById("title-bar")).not.toBeNull();
    expect(document.getElementById("header")).toBeNull();
    expect(document.querySelector('[role="dialog"]')).toBeNull();
    expect(document.querySelector("aside")?.hasAttribute("data-screen")).toBe(true);
    expect(document.querySelector("main")?.style.display).toBe("none");
    expect(document.getElementById("bottom")).toBeNull();
    detail.value = false;
    await tick();
    expect(document.querySelector("aside")).toBeNull();
    expect(document.getElementById("bottom")).not.toBeNull();
  });

  it("opening the docked panel moves focus to its title; closing returns it", async () => {
    vi.stubGlobal("matchMedia", fakeMatchMedia([dockQuery]).matchMedia);
    const detail = ref(false);
    renderTemplate(
      `<PageShell v-model:detail="detail">
        <button id="row" @click="detail = true">Row</button>
        <template #detail><h2>INL-0420</h2></template>
      </PageShell>`,
      { PageShell },
      () => ({ detail }),
    );
    const row = document.getElementById("row") as HTMLElement;
    row.focus();
    row.click();
    await tick();
    expect(document.activeElement?.textContent).toBe("INL-0420");
    detail.value = false;
    await tick();
    expect(document.activeElement).toBe(row);
  });
});
