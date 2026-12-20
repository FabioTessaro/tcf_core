import { enableAutoUnmount } from "@vue/test-utils";
import { afterEach, describe, expect, it } from "vitest";
import { axe } from "vitest-axe";

import { render } from "@tests/utils/render";
import { tk } from "@tests/utils/texts";

import ChangeList from "./ChangeList.vue";
import type { FieldChange } from "./ChangeList.types";

enableAutoUnmount(afterEach);
afterEach(() => {
  document.body.innerHTML = "";
});

const changes: FieldChange[] = [
  { field: "status", label: "Status", before: "Draft", after: "Released" },
  { field: "weight", before: 2.4, after: 2.6 },
  { field: "notes", label: "Notes", before: null, after: "Checked" },
  { field: "api_secret", label: "API secret", before: "*****", after: "*****" },
  { field: "scopes", label: "Scopes", before: [], after: [{ scope: "parties:read" }] },
];

function texts(wrapper: ReturnType<typeof render>, side: "before" | "after"): string[] {
  return wrapper.findAll(`[data-side=${side}] .change-list-text`).map((node) => node.text());
}

describe("ChangeList (SEC-AUD-011)", () => {
  it("lists each field with its value before and after", () => {
    const wrapper = render(ChangeList, { props: { changes } });
    expect(wrapper.findAll("dt").map((node) => node.text())).toEqual([
      "Status",
      "weight",
      "Notes",
      "API secret",
      "Scopes",
    ]);
    expect(texts(wrapper, "before").slice(0, 2)).toEqual(["Draft", "2.4"]);
    expect(texts(wrapper, "after").slice(0, 2)).toEqual(["Released", "2.6"]);
  });

  it("writes empty values and hidden secrets as words", () => {
    const wrapper = render(ChangeList, { props: { changes, hiddenValue: "*****" } });
    const before = wrapper.findAll("[data-side=before]");
    expect(before.map((node) => node.attributes("data-kind"))).toEqual([
      "value",
      "value",
      "empty",
      "hidden",
      "empty",
    ]);
    expect(before.at(2)?.text()).toContain(tk("common.changeList.empty"));
    expect(before.at(3)?.text()).toContain(tk("common.changeList.hidden"));
  });

  it("writes lists and objects as JSON in mono", () => {
    const wrapper = render(ChangeList, { props: { changes } });
    const after = wrapper.findAll("[data-side=after]").at(4);
    expect(after?.attributes("data-kind")).toBe("code");
    expect(after?.text()).toContain('[{"scope":"parties:read"}]');
  });

  it("uses the caller's format for values", () => {
    const wrapper = render(ChangeList, {
      props: {
        changes: changes.slice(1, 2),
        format: (value: unknown) => `${String(value)} mm`,
      },
    });
    expect(texts(wrapper, "after")).toEqual(["2.6 mm"]);
  });

  it("names each value's side for screen readers", () => {
    const wrapper = render(ChangeList, { props: { changes: changes.slice(0, 1) } });
    expect(wrapper.get("[data-side=before] .change-list-side").text()).toBe(
      tk("common.changeList.before"),
    );
    expect(wrapper.get("dl").attributes("aria-label")).toBe(tk("common.changeList.label"));
    expect(wrapper.get(".change-list-head").attributes("aria-hidden")).toBe("true");
  });

  it("says so when no field changed", () => {
    const wrapper = render(ChangeList, { props: { changes: [] } });
    expect(wrapper.text()).toBe(tk("common.changeList.none"));
    expect(wrapper.find("dl").exists()).toBe(false);
  });

  it("takes text overrides (FE-I18N-005)", () => {
    const wrapper = render(ChangeList, {
      props: { changes: changes.slice(2, 3), texts: { "changeList.empty": "—" } },
    });
    expect(wrapper.get("[data-side=before] .change-list-text").text()).toBe("—");
  });

  it("has no accessibility violations", async () => {
    const wrapper = render(ChangeList, {
      props: { changes, hiddenValue: "*****" },
      attachTo: document.body,
    });
    expect(await axe(wrapper.element as HTMLElement)).toHaveNoViolations();
  });
});
