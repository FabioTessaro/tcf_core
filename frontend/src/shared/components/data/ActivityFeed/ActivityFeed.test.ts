import { enableAutoUnmount } from "@vue/test-utils";
import { afterEach, describe, expect, it } from "vitest";
import { axe } from "vitest-axe";

import { resetAnnouncer } from "@shared/composables";
import { render } from "@tests/utils/render";
import { tk } from "@tests/utils/texts";

import ActivityFeed from "./ActivityFeed.vue";
import type { FeedEntry } from "./ActivityFeed.types";

enableAutoUnmount(afterEach);
afterEach(() => {
  resetAnnouncer();
  document.body.innerHTML = "";
});

const entries: FeedEntry[] = [
  {
    key: 3,
    actor: { name: "M. Rossi" },
    action: "released",
    object: "Rev C",
    time: "10:42",
    day: "Today",
  },
  {
    key: 2,
    actor: { name: "L. Bianchi" },
    action: "commented",
    time: "09:15",
    day: "Today",
    comment: "Wall at the runner is now 2.4 mm.",
  },
  {
    key: 1,
    action: "attached",
    object: "INL-0420_C.step",
    icon: "attach_file",
    time: "08:03",
    day: "Yesterday",
  },
];

describe("ActivityFeed (10.07.2)", () => {
  it("a feed of articles grouped by day", async () => {
    const wrapper = render(ActivityFeed, { props: { entries, ariaLabel: "Activity" } });
    const feed = wrapper.get("[role=feed]");
    expect(feed.findAll("article")).toHaveLength(3);
    expect(wrapper.findAll(".activity-feed-day").map((day) => day.text())).toEqual([
      "Today",
      "Yesterday",
    ]);
    const first = feed.findAll("article").at(0);
    expect(first?.attributes("aria-posinset")).toBe("1");
    expect(first?.attributes("aria-setsize")).toBe("3");
    expect(wrapper.text()).toContain("System attached INL-0420_C.step");
    expect(wrapper.get("blockquote").text()).toContain("2.4 mm");
    expect(await axe(wrapper.element)).toHaveNoViolations();
  });

  it("new entries on top are announced", async () => {
    const wrapper = render(ActivityFeed, { props: { entries, ariaLabel: "Activity" } });
    await wrapper.setProps({
      entries: [
        {
          key: 4,
          actor: { name: "G. Verdi" },
          action: "approved",
          object: "Rev C",
          time: "11:00",
          day: "Today",
        },
        ...entries,
      ],
    });
    await new Promise((resolve) => requestAnimationFrame(resolve));
    expect(document.querySelector("[data-announcer=polite]")?.textContent).toBe(
      tk("common.feed.new", { entry: "G. Verdi approved Rev C" }),
    );
    expect(wrapper.find("[data-fresh]").exists()).toBe(true);
  });

  it("Earlier, Refresh and the comment box", async () => {
    const wrapper = render(ActivityFeed, {
      props: {
        entries,
        ariaLabel: "Activity",
        hasEarlier: true,
        refreshable: true,
        commentable: true,
        user: { name: "A. Conti" },
      },
    });
    expect(wrapper.findAll("article").at(0)?.attributes("aria-setsize")).toBe("-1");
    await wrapper.get(".activity-feed-earlier button").trigger("click");
    expect(wrapper.emitted("earlier")).toHaveLength(1);
    await wrapper.get("[aria-label=Refresh]").trigger("click");
    expect(wrapper.emitted("refresh")).toHaveLength(1);
    const input = wrapper.get("input");
    await input.setValue("Looks good");
    await wrapper.get("form").trigger("submit");
    expect(wrapper.emitted("comment")).toEqual([["Looks good"]]);
    expect(await axe(wrapper.element)).toHaveNoViolations();
  });
});
