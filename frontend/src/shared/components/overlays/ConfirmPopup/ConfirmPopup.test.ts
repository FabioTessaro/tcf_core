import { enableAutoUnmount } from "@vue/test-utils";
import { afterEach, describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { defineComponent, nextTick, ref } from "vue";

import { render } from "@tests/utils/render";
import { tk } from "@tests/utils/texts";

import ConfirmPopup from "./ConfirmPopup.vue";

enableAutoUnmount(afterEach);
afterEach(() => {
  document.body.innerHTML = "";
});

const Harness = defineComponent({
  components: { ConfirmPopup },
  emits: ["confirm", "cancel"],
  setup: () => ({ open: ref(false) }),
  template: `
    <ConfirmPopup
      v-model:open="open"
      message="Delete TCF-INL-0425 from this list?"
      confirm-label="Delete"
      tone="danger"
      @confirm="$emit('confirm')"
      @cancel="$emit('cancel')"
    >
      <template #trigger="{ props }"><button v-bind="props" aria-label="Delete row">×</button></template>
    </ConfirmPopup>`,
});

const tick = async () => {
  await nextTick();
  await nextTick();
};

describe("ConfirmPopup (08.03)", () => {
  it("an alertdialog named by its question; focus on Cancel", async () => {
    const wrapper = render(Harness);
    await wrapper.get("button").trigger("click");
    await tick();
    const panel = document.querySelector<HTMLElement>(".popover");
    expect(panel?.getAttribute("role")).toBe("alertdialog");
    expect(panel?.getAttribute("aria-label")).toBe("Delete TCF-INL-0425 from this list?");
    expect(document.activeElement?.textContent).toBe(tk("common.cancel"));
    expect(panel?.querySelector(".ms-warning")).not.toBeNull();
    expect(await axe(document.body)).toHaveNoViolations();
  });

  it("the verb confirms, Cancel and Escape cancel; it closes either way", async () => {
    const wrapper = render(Harness);
    const trigger = wrapper.get("button");
    await trigger.trigger("click");
    await tick();
    const buttons = document.querySelectorAll<HTMLElement>(".confirm-popup-actions button");
    buttons[1]?.click();
    await tick();
    expect(wrapper.emitted("confirm")).toHaveLength(1);
    expect(document.querySelector(".popover")).toBeNull();
    await trigger.trigger("click");
    await tick();
    document.querySelectorAll<HTMLElement>(".confirm-popup-actions button")[0]?.click();
    await tick();
    expect(wrapper.emitted("cancel")).toHaveLength(1);
    await trigger.trigger("click");
    await tick();
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", cancelable: true }));
    await tick();
    expect(wrapper.emitted("cancel")).toHaveLength(2);
    expect(document.activeElement).toBe(trigger.element);
  });

  it("the icon follows the tone, or none", () => {
    const help = render(ConfirmPopup, {
      props: { open: true, message: "Reset all filters?", confirmLabel: "Reset" },
    });
    expect(document.querySelector(".ms-help")).not.toBeNull();
    help.unmount();
    render(ConfirmPopup, {
      props: { open: true, message: "Mark all as read?", confirmLabel: "Mark read", icon: false },
    });
    expect(document.querySelector(".confirm-popup .icon")).toBeNull();
  });
});
