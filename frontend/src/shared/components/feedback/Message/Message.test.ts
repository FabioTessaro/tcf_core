import { enableAutoUnmount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";

import { render } from "@tests/utils/render";
import { tk } from "@tests/utils/texts";

import Message from "./Message.vue";

enableAutoUnmount(afterEach);
afterEach(() => {
  document.body.innerHTML = "";
});

// The real transition: close is emitted after it leaves.
const real = { stubs: { Transition: false } };
const leave = () => new Promise((resolve) => setTimeout(resolve, 50));

describe("Message (09.01)", () => {
  it("errors and warnings are alerts, the rest status; severity is in words too", async () => {
    const error = render(Message, { props: { severity: "danger", text: "Upload failed." } });
    expect(error.get(".message").attributes("role")).toBe("alert");
    expect(error.get(".message-severity").text()).toBe(tk("common.severity.danger"));
    expect(error.find(".ms-error").exists()).toBe(true);
    expect(await axe(error.element)).toHaveNoViolations();
    const info = render(Message, { props: { text: "Drawings sync every night." } });
    expect(info.get(".message").attributes("role")).toBe("status");
    expect(info.find(".ms-info").exists()).toBe(true);
  });

  it("a title, an action link and buttons; contrast takes the bell; no icon on request", async () => {
    const run = vi.fn();
    const wrapper = render(Message, {
      props: {
        severity: "warning",
        title: "Release blocked",
        text: "Revision C is waiting for 2 sign-offs.",
        action: { label: "View sign-offs", run },
      },
      slots: { actions: "<button>Remind</button>" },
    });
    expect(wrapper.get(".message-title").text()).toContain("Release blocked");
    await wrapper.get(".message-link").trigger("click");
    expect(run).toHaveBeenCalled();
    expect(wrapper.find(".message-actions button").exists()).toBe(true);
    expect(await axe(wrapper.element)).toHaveNoViolations();
    const contrast = render(Message, { props: { variant: "contrast", text: "Archive." } });
    expect(contrast.find(".ms-notifications").exists()).toBe(true);
    const plain = render(Message, { props: { icon: false, text: "Prices exclude VAT." } });
    expect(plain.find(".icon").exists()).toBe(false);
  });

  it("only informational messages close; then it emits close", async () => {
    const wrapper = render(Message, {
      props: { severity: "success", text: "Released.", closable: true },
      global: real,
    });
    await wrapper.get(".message-close").trigger("click");
    await leave();
    expect(wrapper.emitted("close")).toHaveLength(1);
    const error = render(Message, {
      props: { severity: "danger", text: "Failed.", closable: true },
    });
    expect(error.find(".message-close").exists()).toBe(false);
  });

  it("a life closes it, paused on hover; never for warnings", async () => {
    const wrapper = render(Message, {
      props: { severity: "success", text: "Saved.", life: 5000 },
      global: real,
    });
    const life = wrapper.get(".life-bar");
    await wrapper.get(".message").trigger("pointerenter");
    expect(life.attributes("data-paused")).toBeDefined();
    await wrapper.get(".message").trigger("pointerleave");
    await life.trigger("animationend");
    await leave();
    expect(wrapper.emitted("close")).toHaveLength(1);
    const warning = render(Message, { props: { severity: "warning", text: "Soon.", life: 5000 } });
    expect(warning.find(".life-bar").exists()).toBe(false);
  });

  it("a form summary takes focus and links move focus to each field", async () => {
    const field = document.createElement("input");
    field.id = "part-number";
    document.body.append(field);
    const wrapper = render(Message, {
      props: {
        severity: "danger",
        title: "Not saved",
        text: "Fix 2 fields before saving:",
        fields: [
          { label: "Part number", id: "part-number" },
          { label: "Material", id: "material" },
        ],
        focus: true,
      },
    });
    expect(document.activeElement).toBe(wrapper.get(".message").element);
    const links = wrapper.findAll(".message-link");
    expect(links.map((link) => link.text())).toEqual(["Part number", "Material"]);
    // Joined as the locale joins a list, the full stop from the strings.
    expect(wrapper.get(".message-text").text()).toContain("Part number and Material.");
    await links[0]?.trigger("click");
    expect(document.activeElement).toBe(field);
    expect(await axe(wrapper.element)).toHaveNoViolations();
  });
});
