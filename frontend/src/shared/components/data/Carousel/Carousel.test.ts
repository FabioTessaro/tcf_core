import { enableAutoUnmount } from "@vue/test-utils";
import { afterEach, describe, expect, it } from "vitest";
import { axe } from "vitest-axe";

import { render, renderTemplate } from "@tests/utils/render";
import { tk } from "@tests/utils/texts";

import Carousel from "./Carousel.vue";

enableAutoUnmount(afterEach);
afterEach(() => {
  document.body.innerHTML = "";
});

const photos = Array.from({ length: 6 }, (_, index) => ({
  src: `data:image/gif;base64,R0lGODlhAQABAAAAACw=#${index}`,
  alt: `Part photo ${index + 1}`,
  title: `Part ${index + 1}`,
  caption: "SLM AlSi10Mg",
}));

const slides = (wrapper: ReturnType<typeof render>) => wrapper.findAll(".carousel-slide");

describe("Carousel (11.01)", () => {
  it("a named carousel region; slides labelled 2 of 6, those out of view inert", async () => {
    const wrapper = render(Carousel, {
      props: { items: photos, label: "Part photos", position: true },
    });
    const root = wrapper.get("section");
    expect(root.attributes("aria-roledescription")).toBe(tk("common.carousel.name"));
    expect(root.attributes("aria-label")).toBe("Part photos");
    expect(slides(wrapper)[1]?.attributes("aria-label")).toBe(
      tk("common.carousel.slideOf", { index: 2, count: 6 }),
    );
    expect(slides(wrapper)[1]?.attributes("aria-roledescription")).toBe(
      tk("common.carousel.slide"),
    );
    expect(slides(wrapper)[0]?.attributes("inert")).toBeUndefined();
    expect(slides(wrapper)[1]?.attributes("inert")).toBeDefined();
    expect(wrapper.get(".carousel-caption-title").text()).toBe("Part 1");
    expect(wrapper.get(".carousel-position").text()).toBe(
      tk("common.carousel.position", { index: 1, count: 6 }),
    );
    expect(await axe(wrapper.element)).toHaveNoViolations();
  });

  it("without loop previous is disabled at the start; next moves one slide", async () => {
    const wrapper = render(Carousel, { props: { items: photos, label: "Part photos" } });
    const [previous, next] = wrapper.findAll(".carousel-arrow");
    // At an end the arrow that cannot move is hidden and out of the tab order.
    expect(previous?.attributes("data-hidden")).toBeDefined();
    expect(previous?.attributes("tabindex")).toBe("-1");
    await next?.trigger("click");
    expect(wrapper.emitted("update:modelValue")?.[0]).toEqual([1]);
    expect(wrapper.get(".carousel-indicator[aria-current='true']").attributes("aria-label")).toBe(
      tk("common.carousel.show", { index: 2 }),
    );
    expect(wrapper.get(".carousel-live").attributes("aria-live")).toBe("polite");
    expect(wrapper.get(".carousel-live").text()).toBe(
      tk("common.carousel.announce", { index: 2, count: 6, title: "Part 2" }),
    );
  });

  it("← → move a slide, Home End jump to the ends; loop wraps", async () => {
    const wrapper = render(Carousel, {
      props: { items: photos, label: "Part photos", loop: true },
    });
    const root = wrapper.get("section");
    await root.trigger("keydown", { key: "ArrowLeft" });
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([5]);
    await root.trigger("keydown", { key: "Home" });
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([0]);
    await root.trigger("keydown", { key: "End" });
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([5]);
    await root.trigger("keydown", { key: "ArrowRight" });
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([0]);
  });

  it("several in view step one item, with outlined arrows under the row", async () => {
    const wrapper = render(Carousel, { props: { items: photos, label: "Parts", perView: 3 } });
    expect(wrapper.findAll(".carousel-indicator")).toHaveLength(4);
    expect(wrapper.find(".carousel-arrow").exists()).toBe(false);
    expect(wrapper.findAll(".carousel-step .button")).toHaveLength(2);
    expect(wrapper.findAll(".carousel-slide-caption").map((caption) => caption.text())[0]).toBe(
      "Part 1",
    );
    expect(slides(wrapper)[2]?.attributes("inert")).toBeUndefined();
    expect(slides(wrapper)[3]?.attributes("inert")).toBeDefined();
  });

  it("images load as they come: the next one ahead, the rest when near", async () => {
    const wrapper = render(Carousel, { props: { items: photos, label: "Part photos" } });
    const images = () => slides(wrapper).map((slide) => slide.find("img").exists());
    expect(images()).toEqual([true, true, false, false, false, false]);
    expect(slides(wrapper)[0]?.find(".skeleton-shape, .carousel-skeleton").exists()).toBe(true);
    await slides(wrapper)[0]?.get("img").trigger("load");
    expect(slides(wrapper)[0]?.find(".carousel-skeleton").exists()).toBe(false);
    await wrapper.setProps({ modelValue: 2 });
    expect(images()).toEqual([true, true, true, true, false, false]);
  });

  it("thumbnails replace the indicators", async () => {
    const wrapper = render(Carousel, {
      props: { items: photos, label: "Part photos", thumbnails: true },
    });
    expect(wrapper.find(".carousel-indicator").exists()).toBe(false);
    await wrapper.findAll(".carousel-thumb")[3]?.trigger("click");
    expect(wrapper.emitted("update:modelValue")?.[0]).toEqual([3]);
    expect(wrapper.findAll(".carousel-thumb")[3]?.attributes("aria-current")).toBe("true");
  });

  it("autoplay moves on with the life bar, pauses on hover and stops after one round", async () => {
    const wrapper = render(Carousel, {
      props: { items: photos.slice(0, 3), label: "Featured", autoplay: 1000 },
    });
    await wrapper.vm.$nextTick();
    expect(wrapper.get(".carousel-live").attributes("aria-live")).toBe("off");
    await wrapper.get("section").trigger("pointerenter", { pointerType: "mouse" });
    expect(wrapper.get(".life-bar").attributes("data-paused")).toBeDefined();
    await wrapper.get("section").trigger("pointerleave");
    for (const expected of [1, 2, 0]) {
      await wrapper.get(".life-bar").trigger("animationend");
      expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([expected]);
    }
    expect(wrapper.find(".life-bar").exists()).toBe(false);
    expect(wrapper.find(".carousel-pause").exists()).toBe(false);
  });

  it("the pause button stops and resumes", async () => {
    const wrapper = render(Carousel, {
      props: { items: photos.slice(0, 3), label: "Featured", autoplay: 1000 },
    });
    await wrapper.vm.$nextTick();
    await wrapper.get(".carousel-pause").trigger("click");
    expect(wrapper.get(".life-bar").attributes("data-paused")).toBeDefined();
    expect(wrapper.get(".carousel-pause").attributes("aria-label")).toBe(
      tk("common.carousel.play"),
    );
    await wrapper.get(".carousel-pause").trigger("click");
    expect(wrapper.get(".life-bar").attributes("data-paused")).toBeUndefined();
  });

  it("cards as slides keep their own content; openable images emit open", async () => {
    const cards = renderTemplate(
      `<Carousel :items="items" label="Programmes" ratio="auto">
        <template #slide="{ item }"><article class="card-slide">{{ item.name }}</article></template>
      </Carousel>`,
      { Carousel },
      () => ({ items: [{ name: "Inlet" }, { name: "2027 Programme" }] }),
    );
    expect(cards.findAll(".card-slide").map((card) => card.text())).toEqual([
      "Inlet",
      "2027 Programme",
    ]);

    const wrapper = render(Carousel, {
      props: { items: photos, label: "Part photos", openable: true },
    });
    const media = wrapper.get("button.carousel-media");
    expect(media.attributes("aria-label")).toBe(tk("common.carousel.open", { title: "Part 1" }));
    await media.trigger("click");
    expect(wrapper.emitted("open")?.[0]?.[0]).toBe(0);
  });
});
