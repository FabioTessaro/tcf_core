import { enableAutoUnmount } from "@vue/test-utils";
import { afterEach, describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { nextTick, ref } from "vue";

import { renderTemplate } from "@tests/utils/render";
import { tk } from "@tests/utils/texts";

import FieldSet from "./FieldSet.vue";

enableAutoUnmount(afterEach);

const fields = `<label>Name <input /></label><label>Email <input type="email" /></label>`;

describe("FieldSet (06.04)", () => {
  it("is a fieldset named by its legend and described", async () => {
    const wrapper = renderTemplate(
      `<FieldSet legend="Contact" description="Who the supplier talks to.">${fields}</FieldSet>`,
      { FieldSet },
    );
    expect(wrapper.element.tagName).toBe("FIELDSET");
    expect(wrapper.get("legend").text()).toBe("Contact");
    const described = wrapper.attributes("aria-describedby");
    expect(document.getElementById(described ?? "")?.textContent?.trim()).toBe(
      "Who the supplier talks to.",
    );
    expect(await axe(wrapper.element as HTMLElement)).toHaveNoViolations();
  });

  it("collapsible: the legend row toggles and shows the field count; errors open it", async () => {
    const collapsed = ref(true);
    const error = ref<string | undefined>();
    const wrapper = renderTemplate(
      `<FieldSet v-model:collapsed="collapsed" legend="Contact" collapsible :error="error">${fields}</FieldSet>`,
      { FieldSet },
      () => ({ collapsed, error }),
    );
    await nextTick();
    const toggle = wrapper.get("legend button");
    expect(toggle.attributes("aria-expanded")).toBe("false");
    expect(toggle.text()).toContain(tk("common.fieldSet.fields", { count: 2 }, 2));
    await toggle.trigger("click");
    expect(collapsed.value).toBe(false);
    collapsed.value = true;
    await nextTick();
    error.value = "Add a contact.";
    await nextTick();
    expect(collapsed.value).toBe(false);
    expect(wrapper.attributes("aria-invalid")).toBe("true");
    expect(wrapper.text()).toContain("Add a contact.");
  });

  it("switch-enabled: off disables the fields, keeping their values", async () => {
    const enabled = ref(false);
    const wrapper = renderTemplate(
      `<FieldSet v-model:enabled="enabled" legend="Override lead time" switchable><input aria-label="Days" value="12" /></FieldSet>`,
      { FieldSet },
      () => ({ enabled }),
    );
    expect(wrapper.attributes("disabled")).toBeDefined();
    const toggle = wrapper.get('legend [role="switch"], legend input[type="checkbox"]');
    expect(toggle.attributes("aria-label")).toBe(
      tk("common.fieldSet.enable", { label: "Override lead time" }),
    );
    await toggle.trigger("click");
    await nextTick();
    expect(enabled.value).toBe(true);
    expect(wrapper.attributes("disabled")).toBeUndefined();
    expect((wrapper.get('input[aria-label="Days"]').element as HTMLInputElement).value).toBe("12");
    expect(await axe(wrapper.element as HTMLElement)).toHaveNoViolations();
  });
});
