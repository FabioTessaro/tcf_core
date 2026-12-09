import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { createMemoryHistory, createRouter } from "vue-router";

import { render } from "@tests/utils/render";
import { tk } from "@tests/utils/texts";

import Button from "./Button.vue";

afterEach(() => {
  vi.useRealTimers();
  document.body.innerHTML = "";
});

describe("Button (04.01)", () => {
  it("is a button that runs its action, secondary outlined by default", async () => {
    const wrapper = render(Button, { props: { label: "Export", icon: "download" } });
    const button = wrapper.get("button");
    expect(button.attributes("type")).toBe("button");
    expect(button.attributes("data-severity")).toBe("secondary");
    expect(button.attributes("data-fill")).toBe("outlined");
    expect(button.text()).toBe("Export");
    expect(wrapper.find(".ms-download").exists()).toBe(true);
    await button.trigger("click");
    expect(wrapper.emitted("click")).toHaveLength(1);
    expect(await axe(wrapper.element)).toHaveNoViolations();
  });

  it("takes the cut only as primary solid or outlined, square and labelled", () => {
    const cut = (props: Record<string, unknown>) =>
      render(Button, { props: { label: "Release", ...props } })
        .get("button")
        .attributes("data-cut");
    expect(cut({ severity: "primary", fill: "solid" })).toBeDefined();
    expect(cut({ severity: "primary", fill: "outlined" })).toBeDefined();
    expect(cut({ severity: "primary", fill: "text" })).toBeUndefined();
    expect(cut({ severity: "danger", fill: "solid" })).toBeUndefined();
    expect(cut({ severity: "primary", fill: "solid", shape: "slanted" })).toBeUndefined();
    expect(
      cut({ severity: "primary", fill: "solid", iconOnly: true, icon: "add" }),
    ).toBeUndefined();
  });

  it("icon-only: named by its label, as aria-label and tooltip", async () => {
    const wrapper = render(Button, {
      props: { label: "More actions", icon: "more_vert", iconOnly: true },
    });
    const button = wrapper.get("button");
    expect(button.attributes("aria-label")).toBe("More actions");
    expect(button.find(".button-label").exists()).toBe(false);
    expect(await axe(wrapper.element)).toHaveNoViolations();
  });

  it("disabled with a reason stays focusable, says why and ignores clicks", async () => {
    const wrapper = render(Button, {
      props: { label: "Export", disabled: true, disabledReason: "Select parts to export" },
    });
    const button = wrapper.get("button");
    expect(button.attributes("disabled")).toBeUndefined();
    expect(button.attributes("aria-disabled")).toBe("true");
    const description = document.getElementById(button.attributes("aria-describedby") ?? "");
    expect(description?.textContent).toBe("Select parts to export");
    await button.trigger("click");
    expect(wrapper.emitted("click")).toBeUndefined();
    const plain = render(Button, { props: { label: "Save", disabled: true } });
    expect(plain.get("button").attributes("disabled")).toBeDefined();
  });

  it("loading: the -ing label, a spinner, aria-busy, the width locked, clicks ignored", async () => {
    const wrapper = render(Button, {
      props: { label: "Release", loadingLabel: "Releasing…", icon: "send" },
    });
    await wrapper.setProps({ loading: true });
    const button = wrapper.get("button");
    expect(button.text()).toBe("Releasing…");
    expect(button.attributes("aria-busy")).toBe("true");
    expect(wrapper.find(".spinner").exists()).toBe(true);
    expect(wrapper.find(".ms-send").exists()).toBe(false);
    await button.trigger("click");
    expect(wrapper.emitted("click")).toBeUndefined();
    await wrapper.setProps({ loading: false });
    expect(button.attributes("style")).toBeUndefined();
  });

  it("success shows a check and its label for 1.2 s, then hands back; never for danger", async () => {
    vi.useFakeTimers();
    const wrapper = render(Button, {
      props: { label: "Release", successLabel: "Released", severity: "primary", fill: "solid" },
    });
    await wrapper.setProps({ success: true });
    expect(wrapper.text()).toBe("Released");
    expect(wrapper.find(".ms-check").exists()).toBe(true);
    expect(wrapper.get("button").attributes("data-success")).toBeDefined();
    vi.advanceTimersByTime(1200);
    await wrapper.vm.$nextTick();
    expect(wrapper.emitted("update:success")).toEqual([[false]]);
    expect(wrapper.text()).toBe("Release");
    const danger = render(Button, {
      props: { label: "Delete", severity: "danger", success: true, successLabel: "Deleted" },
    });
    expect(danger.text()).toBe("Delete");
  });

  it("a badge is part of the name; 0 hides it; true is a dot", () => {
    const counted = render(Button, {
      props: { label: "Reviews", badge: 3, badgeLabel: "3 pending" },
    });
    // Named by its content: the visible label first, then the badge's hidden text.
    expect(counted.get("button").attributes("aria-label")).toBeUndefined();
    expect(counted.get(".badge-label").text()).toBe("3 pending");
    expect(counted.get(".badge-mark").attributes("aria-hidden")).toBe("true");
    expect(
      render(Button, { props: { label: "Inbox", badge: 0 } })
        .find(".badge")
        .exists(),
    ).toBe(false);
    const dot = render(Button, {
      props: { label: "Alerts", badge: true, icon: "notifications", iconOnly: true },
    });
    expect(dot.find("[data-kind='dot']").exists()).toBe(true);
    const icon = render(Button, {
      props: { label: "Inbox", badge: 4, icon: "inbox", iconOnly: true },
    });
    expect(icon.get("button").attributes("aria-label")).toBe(
      tk("common.button.badge", { label: "Inbox", badge: 4 }),
    );
    expect(icon.get(".button-badge").attributes("aria-hidden")).toBe("true");
  });

  it("navigates as a link: href, or a router link", async () => {
    const link = render(Button, { props: { label: "Open drawing", href: "/d/1", fill: "link" } });
    expect(link.get("a").attributes("href")).toBe("/d/1");
    const disabled = render(Button, { props: { label: "Open", href: "/d/1", disabled: true } });
    expect(disabled.get("a").attributes("href")).toBeUndefined();
    expect(disabled.get("a").attributes("aria-disabled")).toBe("true");
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [{ path: "/:any(.*)*", component: { render: () => null } }],
    });
    const routed = render(Button, {
      props: { label: "Parts", to: "/parts" },
      global: { plugins: [router] },
    });
    await router.isReady();
    expect(routed.get("a").attributes("href")).toBe("/parts");
  });

  it("icon positions: end and top", () => {
    const end = render(Button, {
      props: { label: "Next", icon: "arrow_forward", iconPosition: "end" },
    });
    const children = [...end.get("button").element.children].map((node) => node.className);
    expect(children[0]).toContain("button-label");
    const top = render(Button, { props: { label: "Scan", icon: "search", iconPosition: "top" } });
    expect(top.get("button").attributes("data-icon-position")).toBe("top");
  });
});
