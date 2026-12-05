import { enableAutoUnmount, flushPromises } from "@vue/test-utils";
import { afterEach, describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { nextTick } from "vue";

import { renderInField } from "@tests/utils/field";
import { render } from "@tests/utils/render";

import ToggleSwitch from "./ToggleSwitch.vue";

enableAutoUnmount(afterEach);
afterEach(() => {
  document.body.innerHTML = "";
});

describe("ToggleSwitch (05.16)", () => {
  it("is a switch button that flips on click", async () => {
    const wrapper = render(ToggleSwitch, {
      props: { label: "Notifications", description: "By e-mail", modelValue: false },
    });
    const track = wrapper.get("[role=switch]");
    expect(track.attributes("aria-checked")).toBe("false");
    await track.trigger("click");
    expect(wrapper.emitted("update:modelValue")).toEqual([[true]]);
    await wrapper.setProps({ modelValue: true });
    expect(track.attributes("aria-checked")).toBe("true");
    expect(await axe(wrapper.element)).toHaveNoViolations();
  });

  it("save flips at once, then commits", async () => {
    let resolve: () => void = () => undefined;
    const save = () => new Promise<void>((done) => (resolve = done));
    const wrapper = render(ToggleSwitch, { props: { label: "Sync", modelValue: false, save } });
    const track = wrapper.get("[role=switch]");
    await track.trigger("click");
    expect(track.attributes("aria-checked")).toBe("true");
    expect(wrapper.find(".toggle-switch-saving").exists()).toBe(true);
    await track.trigger("click");
    resolve();
    await flushPromises();
    expect(wrapper.emitted("update:modelValue")).toEqual([[true]]);
  });

  it("a failed save reverts and says why", async () => {
    const save = () => Promise.reject(new Error("Offline."));
    const wrapper = renderInField(ToggleSwitch, false, ':save="save"', "Sync", { save });
    await wrapper.get("[role=switch]").trigger("click");
    await flushPromises();
    await nextTick();
    expect(wrapper.get("[role=switch]").attributes("aria-checked")).toBe("false");
    expect(wrapper.get(".form-field-error").text()).toContain("Offline.");
  });

  it("disabled and pending do nothing", async () => {
    const wrapper = render(ToggleSwitch, {
      props: { label: "Sync", modelValue: false, pending: true },
    });
    await wrapper.get("[role=switch]").trigger("click");
    await wrapper.setProps({ pending: false, disabled: true });
    await wrapper.get("[role=switch]").trigger("click");
    expect(wrapper.emitted("update:modelValue")).toBeUndefined();
  });
});
