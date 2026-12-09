import { enableAutoUnmount } from "@vue/test-utils";
import { afterEach, describe, expect, it } from "vitest";
import { axe } from "vitest-axe";

import { render } from "@tests/utils/render";
import { tk } from "@tests/utils/texts";

import LoadMore from "./LoadMore.vue";

enableAutoUnmount(afterEach);
afterEach(() => {
  document.body.innerHTML = "";
});

describe("LoadMore (10.02.2)", () => {
  it("shows the count and emits load; gone once everything is shown", async () => {
    const wrapper = render(LoadMore, { props: { shown: 40, total: 240 } });
    expect(wrapper.text()).toContain(
      tk("common.paginator.loadMoreCount", { shown: 40, total: 240 }),
    );
    await wrapper.get("button").trigger("click");
    expect(wrapper.emitted("load")).toHaveLength(1);
    expect(await axe(wrapper.element)).toHaveNoViolations();
    await wrapper.setProps({ shown: 240 });
    expect(wrapper.find("button").exists()).toBe(false);
  });
});
