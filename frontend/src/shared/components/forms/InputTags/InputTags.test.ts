import { enableAutoUnmount } from "@vue/test-utils";
import { afterEach, describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { nextTick } from "vue";

import { renderInField, typeInto } from "@tests/utils/field";
import { render } from "@tests/utils/render";

import InputTags from "./InputTags.vue";

enableAutoUnmount(afterEach);
afterEach(() => {
  document.body.innerHTML = "";
});

describe("InputTags (05.11)", () => {
  it("Enter, comma and Tab add a chip; duplicates are refused", async () => {
    const wrapper = render(InputTags, { props: { ariaLabel: "Tags", modelValue: ["inlet"] } });
    const input = wrapper.get("input");
    await typeInto(input.element, " outlet ");
    await input.trigger("keydown", { key: "Enter" });
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([["inlet", "outlet"]]);
    expect(wrapper.emitted("add")).toEqual([["outlet"]]);
    await typeInto(input.element, "inlet");
    await input.trigger("keydown", { key: "," });
    expect(wrapper.emitted("update:modelValue")).toHaveLength(1);
    await typeInto(input.element, "damper");
    await input.trigger("keydown", { key: "Tab" });
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([["inlet", "damper"]]);
    expect(await axe(wrapper.element)).toHaveNoViolations();
  });

  it("a pasted list splits into chips, keeping the tail as text", async () => {
    const wrapper = render(InputTags, { props: { ariaLabel: "Tags", modelValue: [] } });
    const input = wrapper.get("input").element;
    const paste = new Event("paste", { cancelable: true }) as ClipboardEvent;
    Object.defineProperty(paste, "clipboardData", { value: { getData: () => "a, b;c\nd" } });
    input.dispatchEvent(paste);
    await nextTick();
    expect(paste.defaultPrevented).toBe(true);
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([["a", "b", "c"]]);
    expect(input.value).toBe("d");
  });

  it("Backspace moves to the chips; arrows rove; Delete removes", async () => {
    const wrapper = render(InputTags, {
      props: { ariaLabel: "Tags", modelValue: ["a", "b", "c"] },
    });
    const input = wrapper.get("input");
    input.element.focus();
    await input.trigger("keydown", { key: "Backspace" });
    await nextTick();
    const removes = () => wrapper.findAll(".input-tags-remove");
    expect(document.activeElement).toBe(removes().at(2)?.element);
    await removes().at(2)?.trigger("keydown", { key: "ArrowLeft" });
    await nextTick();
    expect(document.activeElement).toBe(removes().at(1)?.element);
    await removes().at(1)?.trigger("keydown", { key: "Home" });
    await removes().at(0)?.trigger("keydown", { key: "End" });
    expect(document.activeElement).toBe(input.element);
    await removes().at(1)?.trigger("keydown", { key: "Delete" });
    expect(wrapper.emitted("remove")).toEqual([["b"]]);
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([["a", "c"]]);
  });

  it("validates each chip; the first error shows on the field", async () => {
    const wrapper = renderInField(
      InputTags,
      ["ok", "bad"],
      ":validate=\"(value) => value === 'bad' ? 'Not a code.' : undefined\"",
    );
    await nextTick();
    expect(wrapper.get(".form-field-error").text()).toContain("Not a code.");
    expect(wrapper.findAll(".input-tags-error")).toHaveLength(1);
    await wrapper.findAll(".input-tags-label").at(1)?.trigger("click");
    expect(wrapper.value).toEqual(["ok"]);
    expect(wrapper.get("input").element.value).toBe("bad");
  });

  it("collapses past the limit until focused; suggestions filter as you type", async () => {
    const wrapper = render(InputTags, {
      props: {
        ariaLabel: "Tags",
        modelValue: ["a", "b", "c", "d"],
        collapseAfter: 2,
        suggestions: ["damper", "diffuser", "a"],
      },
    });
    expect(wrapper.get(".input-tags-more").text()).toBe("+2");
    const input = wrapper.get("input");
    await input.trigger("focusin");
    expect(wrapper.find(".input-tags-more").exists()).toBe(false);
    await typeInto(input.element, "d");
    await nextTick();
    const options = document.querySelectorAll("[role=option]");
    expect([...options].map((option) => option.textContent?.trim())).toEqual([
      "damper",
      "diffuser",
    ]);
    await input.trigger("keydown", { key: "ArrowDown" });
    await input.trigger("keydown", { key: "Enter" });
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([["a", "b", "c", "d", "damper"]]);
  });
});
