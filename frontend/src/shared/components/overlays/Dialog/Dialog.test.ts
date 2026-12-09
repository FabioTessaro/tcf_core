import { enableAutoUnmount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { nextTick } from "vue";

import { fakeMatchMedia, render } from "@tests/utils/render";
import { tk } from "@tests/utils/texts";

import Dialog from "./Dialog.vue";

enableAutoUnmount(afterEach);
afterEach(() => {
  vi.unstubAllGlobals();
  document.body.innerHTML = "";
});

const tick = async () => {
  await nextTick();
  await nextTick();
};

const escape = () =>
  document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", cancelable: true }));

function open(props: Record<string, unknown> = {}, body = "<label>Part <input /></label>") {
  return render(Dialog, {
    props: {
      open: true,
      title: "New revision",
      primaryLabel: "Create",
      cancelLabel: "Cancel",
      ...props,
    },
    slots: { default: body },
  });
}

describe("Dialog (08.04)", () => {
  it("a modal dialog labelled by its title; focus on the first field; the page still", async () => {
    const trigger = document.createElement("button");
    document.body.append(trigger);
    trigger.focus();
    const wrapper = open({ subtitle: "TCF-INL-0420" });
    await tick();
    const panel = document.querySelector<HTMLElement>(".dialog");
    expect(panel?.getAttribute("role")).toBe("dialog");
    expect(panel?.getAttribute("aria-modal")).toBe("true");
    expect(document.getElementById(panel?.getAttribute("aria-labelledby") ?? "")?.textContent).toBe(
      "New revision",
    );
    expect(document.activeElement?.tagName).toBe("INPUT");
    expect(document.documentElement.hasAttribute("data-scroll-locked")).toBe(true);
    expect(await axe(panel as HTMLElement)).toHaveNoViolations();
    await wrapper.setProps({ open: false });
    await tick();
    expect(document.activeElement).toBe(trigger);
    expect(document.documentElement.hasAttribute("data-scroll-locked")).toBe(false);
  });

  it("without fields focus goes to the primary; it runs the primary", async () => {
    const wrapper = open({}, "<p>Release revision C?</p>");
    await tick();
    expect(document.activeElement?.textContent).toBe("Create");
    (document.activeElement as HTMLElement).click();
    expect(wrapper.emitted("primary")).toHaveLength(1);
  });

  it("×, Escape, Cancel and the scrim close it", async () => {
    const wrapper = open();
    await tick();
    document.querySelector<HTMLElement>(".dialog-header [data-dismiss]")?.click();
    escape();
    document.querySelector<HTMLElement>(".dialog-scrim")?.click();
    [...document.querySelectorAll<HTMLElement>(".dialog-actions button")]
      .find((button) => button.textContent === "Cancel")
      ?.click();
    expect(wrapper.emitted("update:open")).toHaveLength(4);
  });

  it("with unsaved changes dismissing asks in the footer: keep editing, or discard", async () => {
    const wrapper = open({ dirty: true });
    await tick();
    document.querySelector<HTMLElement>(".dialog-scrim")?.click();
    await tick();
    expect(document.querySelector(".dialog-discard")).toBeNull();
    escape();
    await tick();
    const discard = document.querySelector<HTMLElement>(".dialog-discard .message");
    expect(discard?.getAttribute("role")).toBe("alert");
    expect(discard?.textContent).toContain(tk("common.dialog.discard.title"));
    expect(document.activeElement?.textContent).toBe(tk("common.dialog.discard.keep"));
    (document.activeElement as HTMLElement).click();
    await tick();
    expect(document.querySelector(".dialog-discard")).toBeNull();
    expect(wrapper.emitted("update:open")).toBeUndefined();
    escape();
    await tick();
    [...document.querySelectorAll<HTMLElement>(".dialog-discard button")]
      .find((button) => button.textContent === tk("common.dialog.discard.confirm"))
      ?.click();
    expect(wrapper.emitted("update:open")).toEqual([[false]]);
  });

  it("maximisable: a pressed Maximise / Restore button", async () => {
    open({ maximizable: true });
    await tick();
    const button = document.querySelector<HTMLElement>(
      `[aria-label='${tk("common.dialog.maximise")}']`,
    );
    expect(button?.getAttribute("aria-pressed")).toBe("false");
    button?.click();
    await tick();
    expect(document.querySelector(".dialog")?.hasAttribute("data-maximised")).toBe(true);
    expect(
      document
        .querySelector(`[aria-label='${tk("common.dialog.restore")}']`)
        ?.getAttribute("aria-pressed"),
    ).toBe("true");
  });

  it("draggable: by the header with the pointer and the keyboard, never off screen", async () => {
    open({ draggable: true });
    await tick();
    const panel = document.querySelector<HTMLElement>(".dialog");
    const header = document.querySelector<HTMLElement>(".dialog-header");
    if (!panel || !header) throw new Error("no dialog");
    // Where it is drawn: at 400, 200 plus its offset.
    panel.getBoundingClientRect = () => {
      const [x = 0, y = 0] = (panel.style.translate || "0px 0px").split(" ").map(parseFloat);
      return new DOMRect(400 + x, 200 + y, 560, 300);
    };
    Object.defineProperty(window, "innerWidth", { value: 1280, configurable: true });
    Object.defineProperty(window, "innerHeight", { value: 800, configurable: true });
    expect(header.getAttribute("tabindex")).toBe("0");
    const pointer = (type: string, x: number, y: number) => {
      const event = new Event(type, { bubbles: true }) as PointerEvent;
      Object.defineProperties(event, {
        clientX: { value: x },
        clientY: { value: y },
        button: { value: 0 },
        pointerId: { value: 1 },
      });
      header.dispatchEvent(event);
    };
    pointer("pointerdown", 500, 220);
    pointer("pointermove", 450, 240);
    pointer("pointerup", 450, 240);
    await tick();
    expect(panel.style.translate).toBe("-50px 20px");
    pointer("pointerdown", 500, 220);
    pointer("pointermove", -2000, 220);
    pointer("pointerup", -2000, 220);
    await tick();
    expect(panel.style.translate).toBe("-400px 20px");
    header.focus();
    header.dispatchEvent(new KeyboardEvent("keydown", { key: "Home", bubbles: true }));
    await tick();
    expect(panel.style.translate).toBe("");
    header.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
    header.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
    await tick();
    expect(panel.style.translate).toMatch(/px \d+px$/);
  });

  it("non-modal: no scrim, no trap; F6 moves between the page and the dialog", async () => {
    const page = document.createElement("button");
    page.textContent = "Page";
    document.body.append(page);
    page.focus();
    open({ modal: false, position: "top-right" });
    await tick();
    const panel = document.querySelector<HTMLElement>(".dialog");
    expect(panel?.hasAttribute("aria-modal")).toBe(false);
    expect(document.querySelector(".dialog-scrim")).toBeNull();
    expect(panel?.contains(document.activeElement)).toBe(true);
    const f6 = () =>
      document.dispatchEvent(new KeyboardEvent("keydown", { key: "F6", cancelable: true }));
    f6();
    expect(document.activeElement).toBe(page);
    f6();
    expect(panel?.contains(document.activeElement)).toBe(true);
  });

  it("on phones: full screen, × on the left, the primary in the app bar, no footer", async () => {
    vi.stubGlobal("matchMedia", fakeMatchMedia(["(width < 40.0625em)"]).matchMedia);
    const wrapper = open({ draggable: true, maximizable: true, modal: false });
    await tick();
    expect(document.querySelector(".dialog-layer")?.hasAttribute("data-full-screen")).toBe(true);
    expect(document.querySelector(".dialog")?.getAttribute("aria-modal")).toBe("true");
    const header = document.querySelector(".dialog-header");
    expect(header?.firstElementChild?.getAttribute("aria-label")).toBe(tk("common.close"));
    expect(header?.querySelector(`[aria-label='${tk("common.dialog.maximise")}']`)).toBeNull();
    expect(header?.hasAttribute("tabindex")).toBe(false);
    expect(document.querySelector(".dialog-footer")).toBeNull();
    [...(header?.querySelectorAll<HTMLElement>("button") ?? [])]
      .find((button) => button.textContent === "Create")
      ?.click();
    expect(wrapper.emitted("primary")).toHaveLength(1);
  });

  it("shows rules once the body scrolls", async () => {
    open();
    await tick();
    const body = document.querySelector<HTMLElement>(".dialog-body");
    if (!body) throw new Error("no body");
    Object.defineProperties(body, {
      scrollTop: { value: 40, configurable: true },
      clientHeight: { value: 200, configurable: true },
      scrollHeight: { value: 600, configurable: true },
    });
    body.dispatchEvent(new Event("scroll"));
    await tick();
    expect(document.querySelector(".dialog-header")?.hasAttribute("data-rule")).toBe(true);
    expect(document.querySelector(".dialog-footer")?.hasAttribute("data-rule")).toBe(true);
  });
});
