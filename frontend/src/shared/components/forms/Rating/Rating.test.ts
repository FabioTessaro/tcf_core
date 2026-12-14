import { enableAutoUnmount } from "@vue/test-utils";
import { afterEach, describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { nextTick } from "vue";

import { render } from "@tests/utils/render";
import { tk } from "@tests/utils/texts";

import Rating from "./Rating.vue";

enableAutoUnmount(afterEach);
afterEach(() => {
  document.body.innerHTML = "";
});

describe("Rating (05.26)", () => {
  it("is a radiogroup of five native radios", async () => {
    const wrapper = render(Rating, {
      props: { ariaLabel: "Service", modelValue: null, words: true },
    });
    expect(wrapper.find("[role=radiogroup]").exists()).toBe(true);
    const radios = wrapper.findAll("input[type=radio]");
    expect(radios).toHaveLength(5);
    expect(radios.at(3)?.attributes("aria-label")).toBe(
      tk("common.form.rating.star", { count: 4 }, 4),
    );
    await radios.at(3)?.setValue(true);
    expect(wrapper.emitted("update:modelValue")).toEqual([[4]]);
    await wrapper.setProps({ modelValue: 4 });
    expect(wrapper.get(".rating-word").text()).toBe(tk("common.form.rating.words.4"));
    expect(await axe(wrapper.element)).toHaveNoViolations();
  });

  it("clicking the chosen star clears; so does the clear button", async () => {
    const wrapper = render(Rating, {
      props: { ariaLabel: "Service", modelValue: 3, clearable: true },
    });
    await wrapper.findAll("input").at(2)?.trigger("click");
    expect(wrapper.emitted("update:modelValue")).toEqual([[null]]);
    await wrapper.get(".rating-clear").trigger("click");
    expect(wrapper.emitted("update:modelValue")).toHaveLength(2);
  });

  it("hovering previews; read-only is an image with the average", async () => {
    const wrapper = render(Rating, { props: { ariaLabel: "Service", modelValue: 1 } });
    wrapper
      .findAll(".rating-input")
      .at(4)
      ?.element.dispatchEvent(new PointerEvent("pointerenter", { pointerType: "mouse" }));
    await nextTick();
    expect(wrapper.findAll(".rating-star[data-fill='full']")).toHaveLength(5);
    await wrapper.get(".rating").trigger("pointerleave");
    expect(wrapper.findAll(".rating-star[data-fill='full']")).toHaveLength(1);
    await wrapper.setProps({ readonly: true, modelValue: 3.5, count: 12 });
    const image = wrapper.get("[role=img]");
    expect(image.attributes("aria-label")).toBe(
      tk("common.form.rating.average", { value: "3.5", count: 12 }, 12),
    );
    expect(wrapper.findAll(".rating-star[data-fill='half']")).toHaveLength(1);
    expect(await axe(wrapper.element)).toHaveNoViolations();
  });
});
