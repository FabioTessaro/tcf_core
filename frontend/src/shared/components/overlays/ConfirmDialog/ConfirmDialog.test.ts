import { enableAutoUnmount, flushPromises } from "@vue/test-utils";
import { afterEach, describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { nextTick } from "vue";

import { resetDialogs } from "@shared/composables";
import { typeInto } from "@tests/utils/field";
import { render } from "@tests/utils/render";

import { DialogHost } from "../DialogHost";

import { askConfirm, forgetConfirms } from "./askConfirm";
import ConfirmDialog from "./ConfirmDialog.vue";

enableAutoUnmount(afterEach);
afterEach(() => {
  resetDialogs();
  forgetConfirms();
  document.body.innerHTML = "";
});

const base = {
  title: "Delete the part?",
  message: "This can't be undone.",
  confirmLabel: "Delete",
};
const buttons = () => [...document.querySelectorAll<HTMLElement>(".confirm-dialog-actions button")];
const settle = async () => {
  await flushPromises();
  await new Promise((resolve) => setTimeout(resolve, 20));
  await flushPromises();
};

describe("ConfirmDialog (08.02)", () => {
  it("is a labelled alertdialog; danger focuses Cancel; Escape cancels", async () => {
    const wrapper = render(ConfirmDialog, { props: { ...base, tone: "danger", open: false } });
    await wrapper.setProps({ open: true });
    await nextTick();
    const dialog = document.querySelector<HTMLElement>("[role=alertdialog]");
    expect(dialog?.getAttribute("aria-modal")).toBe("true");
    expect(
      document.getElementById(dialog?.getAttribute("aria-labelledby") ?? "")?.textContent,
    ).toBe(base.title);
    expect(document.activeElement).toBe(buttons().at(0));
    expect(await axe(document.body)).toHaveNoViolations();
    document.activeElement?.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Escape", bubbles: true }),
    );
    await nextTick();
    expect(wrapper.emitted("cancel")).toHaveLength(1);
    expect(wrapper.emitted("update:open")).toEqual([[false]]);
  });

  it("type to confirm unlocks the action only on an exact match", async () => {
    const wrapper = render(ConfirmDialog, {
      props: { ...base, typeToConfirm: "INL-0421", open: false },
    });
    await wrapper.setProps({ open: true });
    await nextTick();
    const input = document.querySelector<HTMLInputElement>(".confirm-dialog input");
    expect(document.activeElement).toBe(input);
    const confirm = () => buttons().at(1) as HTMLButtonElement;
    expect(confirm().disabled).toBe(true);
    if (!input) return;
    await typeInto(input, "INL-042");
    input.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    expect(wrapper.emitted("confirm")).toBeUndefined();
    await typeInto(input, "INL-0421");
    expect(confirm().disabled).toBe(false);
    confirm().click();
    expect(wrapper.emitted("confirm")).toEqual([[{ confirmed: true, dontAsk: false }]]);
  });

  it("askConfirm resolves with the answer and remembers 'don't ask again'", async () => {
    render(DialogHost, { global: { stubs: { Transition: false } } });
    const first = askConfirm({ ...base, rememberKey: "delete-part" });
    await settle();
    const skip = document.querySelector<HTMLInputElement>(".confirm-dialog input[type=checkbox]");
    expect(skip).not.toBeNull();
    skip?.click();
    await nextTick();
    buttons().at(1)?.click();
    await settle();
    await expect(first).resolves.toEqual({ confirmed: true, dontAsk: true });
    await expect(askConfirm({ ...base, rememberKey: "delete-part" })).resolves.toEqual({
      confirmed: true,
      dontAsk: true,
    });
    const third = askConfirm(base);
    await settle();
    expect(document.querySelector(".confirm-dialog input[type=checkbox]")).toBeNull();
    buttons().at(0)?.click();
    await settle();
    await expect(third).resolves.toBeUndefined();
  });
});
