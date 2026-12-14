import { enableAutoUnmount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";

import { resetAnnouncer } from "@shared/composables";
import { render } from "@tests/utils/render";
import { tk } from "@tests/utils/texts";

import Gallery from "./Gallery.vue";

enableAutoUnmount(afterEach);
afterEach(() => {
  document.body.innerHTML = "";
  resetAnnouncer();
});

const photos = [
  {
    key: "a",
    src: "data:image/gif;base64,R0lGODlhAQABAAAAACw=#a",
    alt: "Plenum, upper",
    title: "Plenum",
    caption: "Rev C",
  },
  {
    key: "b",
    src: "data:image/gif;base64,R0lGODlhAQABAAAAACw=#b",
    alt: "Runner, left",
    title: "Runner",
    caption: "Rev A",
  },
  { key: "c", src: "data:image/gif;base64,R0lGODlhAQABAAAAACw=#c", alt: "Flange" },
];

describe("Gallery (11.03.1)", () => {
  it("a list of tiles, each a button named by its title or alt text", async () => {
    const wrapper = render(Gallery, {
      props: { items: photos, label: "Part photos", captions: true },
    });
    const list = wrapper.get("ul");
    expect(list.attributes("role")).toBe("list");
    expect(list.attributes("aria-label")).toBe("Part photos");
    expect(
      wrapper.findAll(".gallery-tile-open").map((tile) => tile.attributes("aria-label")),
    ).toEqual(["Plenum", "Runner", "Flange"]);
    expect(wrapper.get(".gallery-tile-caption").text()).toContain("Rev C");
    expect(await axe(wrapper.element)).toHaveNoViolations();
  });

  it("tiles fade in as they load", async () => {
    const wrapper = render(Gallery, { props: { items: photos, label: "Part photos" } });
    const tile = wrapper.get(".gallery-tile");
    expect(tile.attributes("data-loaded")).toBeUndefined();
    await tile.get("img").trigger("load");
    expect(tile.attributes("data-loaded")).toBeDefined();
  });

  it("a click opens the viewer at that image", async () => {
    const wrapper = render(Gallery, { props: { items: photos, label: "Part photos" } });
    await wrapper.findAll(".gallery-tile-open")[1]?.trigger("click");
    expect(wrapper.emitted("open")?.[0]?.[0]).toBe(1);
    const dialog = document.querySelector("[role='dialog']");
    expect(dialog?.getAttribute("aria-label")).toBe("Runner");
    expect(dialog?.querySelector(".gallery-viewer-count")?.textContent?.trim()).toBe(
      tk("common.viewer.count", { index: 2, count: 3 }),
    );
  });

  it("selection: the checkbox selects, the click still opens; the count is shown", async () => {
    const wrapper = render(Gallery, {
      props: {
        items: photos,
        label: "Part photos",
        selectable: true,
        selection: [],
        "onUpdate:selection": (keys: (string | number)[]) => wrapper.setProps({ selection: keys }),
      },
    });
    const check = wrapper.findAll(".gallery-tile-check input")[0];
    expect(check?.attributes("aria-label")).toBe(tk("common.gallery.select", { title: "Plenum" }));
    await check?.setValue(true);
    expect(wrapper.emitted("update:selection")?.at(-1)).toEqual([["a"]]);
    expect(wrapper.get(".gallery-count").text()).toBe(tk("common.gallery.selected", { count: 1 }));
    expect(wrapper.get(".gallery-tile").attributes("data-selected")).toBeDefined();
    await wrapper.findAll(".gallery-tile-open")[1]?.trigger("click");
    expect(wrapper.emitted("open")?.[0]?.[0]).toBe(1);
  });

  it("selection mode: a click toggles the tile, the zoom icon opens it", async () => {
    const wrapper = render(Gallery, {
      props: {
        items: photos,
        label: "Part photos",
        selectable: true,
        selecting: true,
        selection: ["a"],
      },
      slots: { actions: "<button type='button' class='bulk'>Download</button>" },
    });
    expect(wrapper.find(".bulk").exists()).toBe(true);
    await wrapper.findAll(".gallery-tile-open")[1]?.trigger("click");
    expect(wrapper.emitted("update:selection")?.at(-1)).toEqual([["a", "b"]]);
    await wrapper.findAll(".gallery-tile-open")[0]?.trigger("click");
    expect(wrapper.emitted("update:selection")?.at(-1)).toEqual([[]]);
    expect(wrapper.emitted("open")).toBeUndefined();
    const zoom = wrapper.findAll("button.gallery-tile-zoom")[2];
    expect(zoom?.attributes("aria-label")).toBe(tk("common.gallery.open", { title: "Flange" }));
    await zoom?.trigger("click");
    expect(wrapper.emitted("open")?.[0]?.[0]).toBe(2);
    await wrapper.get(".gallery-bar .button").trigger("click");
    expect(wrapper.emitted("update:selecting")?.at(-1)).toEqual([false]);
  });

  it("a long-press on touch starts selection with that tile", async () => {
    vi.useFakeTimers();
    const wrapper = render(Gallery, {
      props: { items: photos, label: "Part photos", selectable: true },
    });
    const tile = wrapper.findAll(".gallery-tile-open")[2];
    tile?.element.dispatchEvent(
      new PointerEvent("pointerdown", {
        pointerType: "touch",
        clientX: 5,
        clientY: 5,
        bubbles: true,
      }),
    );
    vi.advanceTimersByTime(600);
    expect(wrapper.emitted("update:selecting")?.at(-1)).toEqual([true]);
    expect(wrapper.emitted("update:selection")?.at(-1)).toEqual([["c"]]);
    vi.useRealTimers();
  });

  it("mixed ratios: tiles take each image's width at one row height", async () => {
    const wide = photos.map((photo, index) => ({
      ...photo,
      width: 300 + index * 100,
      height: 200,
    }));
    const wrapper = render(Gallery, {
      props: { items: wide, label: "Part photos", ratio: "mixed" },
    });
    expect(wrapper.get(".gallery").attributes("data-ratio")).toBe("mixed");
    expect(wrapper.get(".gallery-tile").attributes("style")).toContain("--gallery-tile-ratio: 1.5");
  });
});
