import { enableAutoUnmount, flushPromises } from "@vue/test-utils";
import { afterEach, describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { nextTick, ref } from "vue";

import { renderTemplate } from "@tests/utils/render";
import { tk } from "@tests/utils/texts";

import { InputText } from "../InputText";

import Inplace from "./Inplace.vue";

enableAutoUnmount(afterEach);
afterEach(() => {
  document.body.innerHTML = "";
});

const mountInplace = (save?: (value: unknown) => Promise<unknown>) =>
  renderTemplate(
    `
        <div>
          <Inplace v-model="name" label="Name" :save="save">
            <template #default="{ draft }"><InputText v-model="draft.value" aria-label="Name" /></template>
          </Inplace>
          <Inplace v-model="other" label="Other">
            <template #default="{ draft }"><InputText v-model="draft.value" aria-label="Other" /></template>
          </Inplace>
        </div>`,
    { Inplace, InputText },
    () => ({ name: ref("Inlet"), other: ref("B"), save }),
  );

const typeInto = async (input: HTMLInputElement, value: string) => {
  input.value = value;
  input.dispatchEvent(new InputEvent("input"));
  await nextTick();
};

describe("Inplace (03.09)", () => {
  it("opens on its value, edits a copy, saves with Enter", async () => {
    const wrapper = mountInplace();
    const display = wrapper.get(".inplace-display");
    expect(display.attributes("aria-label")).toContain(
      tk("common.form.inplace.edit", { label: "Name", value: "Inlet" }),
    );
    await display.trigger("click");
    await nextTick();
    const input = wrapper.get(".inplace-editor input").element as HTMLInputElement;
    expect(document.activeElement).toBe(input);
    await typeInto(input, "Outlet");
    expect((wrapper.vm as unknown as { name: string }).name).toBe("Inlet");
    input.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }),
    );
    await flushPromises();
    expect((wrapper.vm as unknown as { name: string }).name).toBe("Outlet");
    expect(wrapper.find(".inplace-editor").exists()).toBe(false);
    expect(await axe(wrapper.element)).toHaveNoViolations();
  });

  it("Escape cancels; opening another saves the first", async () => {
    const wrapper = mountInplace();
    const [first, second] = wrapper.findAll(".inplace-display");
    await first?.trigger("click");
    await nextTick();
    const input = wrapper.get(".inplace-editor input").element as HTMLInputElement;
    await typeInto(input, "Damper");
    input.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }),
    );
    await flushPromises();
    expect((wrapper.vm as unknown as { name: string }).name).toBe("Inlet");
    await first?.trigger("click");
    await nextTick();
    await typeInto(wrapper.get(".inplace-editor input").element as HTMLInputElement, "Damper");
    await second?.trigger("click");
    await flushPromises();
    expect((wrapper.vm as unknown as { name: string }).name).toBe("Damper");
    expect(wrapper.findAll(".inplace-editor")).toHaveLength(1);
  });

  it("a failed save keeps the editor open", async () => {
    const wrapper = mountInplace(() => Promise.reject(new Error("Offline.")));
    await wrapper.get(".inplace-display").trigger("click");
    await nextTick();
    await wrapper.findAll(".inplace-actions button").at(0)?.trigger("click");
    await flushPromises();
    expect(wrapper.find(".inplace-editor").exists()).toBe(true);
    await wrapper.findAll(".inplace-actions button").at(1)?.trigger("click");
    expect(wrapper.find(".inplace-editor").exists()).toBe(false);
  });
});
