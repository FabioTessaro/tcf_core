import { enableAutoUnmount, flushPromises } from "@vue/test-utils";
import { afterEach, describe, expect, it } from "vitest";
import { defineComponent, nextTick } from "vue";

import { openDialog, resetDialogs } from "@shared/composables";
import { render } from "@tests/utils/render";

import { Dialog } from "../Dialog";

import DialogHost from "./DialogHost.vue";

enableAutoUnmount(afterEach);
afterEach(() => {
  resetDialogs();
  document.body.innerHTML = "";
});

// A dynamic dialog: Dialog at its root, "close" with its result.
const PickPart = defineComponent({
  components: { PortalDialog: Dialog },
  props: { part: { type: String, required: true } },
  emits: ["close"],
  template: `
    <PortalDialog title="Select part" primary-label="Select" @primary="$emit('close', part)">
      <p>{{ part }}</p>
    </PortalDialog>`,
});

const settle = async () => {
  await flushPromises();
  await new Promise((resolve) => setTimeout(resolve, 20));
  await flushPromises();
};

describe("DialogHost (08.04.2)", () => {
  it("shows queued dialogs one at a time and hands each result back", async () => {
    render(DialogHost, { global: { stubs: { Transition: false } } });
    const opener = document.createElement("button");
    document.body.append(opener);
    opener.focus();
    const first = openDialog<string>(PickPart, { props: { part: "INL-0421" } });
    const second = openDialog<string>(PickPart, { props: { part: "INL-0422" } });
    await nextTick();
    await nextTick();
    expect(document.querySelectorAll(".dialog")).toHaveLength(1);
    expect(document.querySelector(".dialog-body")?.textContent).toBe("INL-0421");
    [...document.querySelectorAll<HTMLElement>(".dialog-actions button")]
      .find((button) => button.textContent === "Select")
      ?.click();
    await settle();
    await expect(first).resolves.toBe("INL-0421");
    await settle();
    expect(document.querySelector(".dialog-body")?.textContent).toBe("INL-0422");
    // Dismissed: no result.
    document.querySelector<HTMLElement>(".dialog-header [data-dismiss]")?.click();
    await settle();
    await expect(second).resolves.toBeUndefined();
    expect(document.querySelector(".dialog")).toBeNull();
    expect(document.activeElement).toBe(opener);
  });
});
