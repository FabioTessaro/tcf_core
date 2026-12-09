import { enableAutoUnmount } from "@vue/test-utils";
import { afterEach, describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { nextTick } from "vue";

import { renderInField, typeInto } from "@tests/utils/field";
import { render } from "@tests/utils/render";
import { tk } from "@tests/utils/texts";

import TextArea from "./TextArea.vue";

enableAutoUnmount(afterEach);
afterEach(() => {
  document.body.innerHTML = "";
});

describe("TextArea (05.07)", () => {
  it("emits typing and one change on blur", async () => {
    const wrapper = render(TextArea, { props: { ariaLabel: "Notes", modelValue: "" } });
    const area = wrapper.get("textarea");
    await typeInto(area.element, "Leak at inlet");
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual(["Leak at inlet"]);
    await wrapper.setProps({ modelValue: "Leak at inlet" });
    await area.trigger("blur");
    await area.trigger("blur");
    expect(wrapper.emitted("change")).toEqual([["Leak at inlet"]]);
    expect(await axe(wrapper.element)).toHaveNoViolations();
  });

  it("Ctrl + Enter submits when asked; plain Enter does not", async () => {
    const wrapper = render(TextArea, {
      props: { ariaLabel: "Notes", modelValue: "x", submitOnModEnter: true },
    });
    const area = wrapper.get("textarea");
    await area.trigger("keydown", { key: "Enter" });
    expect(wrapper.emitted("submit")).toBeUndefined();
    await area.trigger("keydown", { key: "Enter", ctrlKey: true, metaKey: true });
    expect(wrapper.emitted("submit")).toHaveLength(1);
    expect(area.attributes("aria-keyshortcuts")).toBeDefined();
  });

  it("the counter shows from 80 % of the limit", async () => {
    const wrapper = renderInField(TextArea, "abc", ':maxlength="10"');
    expect(wrapper.text()).not.toContain("/ 10");
    wrapper.value = "abcdefgh";
    await nextTick();
    await nextTick();
    expect(wrapper.text()).toContain(tk("common.form.counter", { count: 8, max: 10 }));
    wrapper.value = "abcdefghij";
    await nextTick();
    await nextTick();
    expect(wrapper.text()).toContain(tk("common.form.counter", { count: 10, max: 10 }));
  });
});
