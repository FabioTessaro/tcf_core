import { enableAutoUnmount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { nextTick, ref } from "vue";

import { phoneQuery } from "@shared/constants";
import { resetAnnouncer } from "@shared/composables";
import { fakeMatchMedia, renderTemplate } from "@tests/utils/render";
import { tk } from "@tests/utils/texts";

import type { StepItem } from "./Stepper.types";
import Stepper from "./Stepper.vue";

enableAutoUnmount(afterEach);
afterEach(() => {
  vi.unstubAllGlobals();
  resetAnnouncer();
  document.body.innerHTML = "";
});

const steps: StepItem[] = [
  { value: "supplier", label: "Supplier", summary: "Acme SpA" },
  { value: "contacts", label: "Contacts", errors: 1 },
  { value: "quality", label: "Quality", optional: true },
  { value: "review", label: "Review" },
];

function mount(extra = "", validate?: (value: unknown) => boolean) {
  const step = ref<string | number>("supplier");
  const onFinish = vi.fn();
  const wrapper = renderTemplate(
    `<Stepper v-model="step" label="New supplier" :steps="steps" :validate="validate" ${extra} @finish="onFinish">
      <template #step="{ step }"><label>{{ step.label }} name <input /></label></template>
    </Stepper>`,
    { Stepper },
    () => ({ step, steps, validate, onFinish }),
  );
  return { wrapper, step, onFinish };
}

const tick = async () => {
  for (let i = 0; i < 3; i += 1) await nextTick();
};

describe("Stepper (06.08)", () => {
  it("an ordered list with the current step and hidden states", async () => {
    const { wrapper } = mount();
    const list = wrapper.get("ol");
    expect(list.attributes("aria-label")).toBe("New supplier");
    const items = wrapper.findAll("li");
    expect(items[0]?.attributes("aria-current")).toBe("step");
    expect(items[1]?.text()).toContain(tk("common.stepper.errors", { count: 1 }, 1));
    expect(items[2]?.text()).toContain(tk("common.stepper.optional"));
    expect(await axe(wrapper.element as HTMLElement)).toHaveNoViolations();
  });

  it("linear: Next moves on (after validate); only reached steps open", async () => {
    let ok = false;
    const { wrapper, step } = mount("", () => ok);
    const nextButton = () =>
      wrapper.findAll("button").find((b) => b.text() === tk("common.stepper.next"));
    await nextButton()?.trigger("click");
    await tick();
    expect(step.value).toBe("supplier");
    ok = true;
    await nextButton()?.trigger("click");
    await tick();
    expect(step.value).toBe("contacts");
    expect(document.activeElement?.tagName).toBe("INPUT");
    // Review is not reached: not a button.
    expect(wrapper.findAll("li")[3]?.find("button").exists()).toBe(false);
    // Supplier is done and reachable.
    const supplier = wrapper.findAll("li")[0];
    expect(supplier?.attributes("data-state")).toBe("done");
    await supplier?.get("button").trigger("click");
    expect(step.value).toBe("supplier");
  });

  it("non-linear: every step opens", () => {
    const { wrapper } = mount(':linear="false"');
    expect(wrapper.findAll("li button")).toHaveLength(3);
  });

  it("Next on the last step finishes", async () => {
    const { wrapper, step, onFinish } = mount('finish-label="Create supplier"');
    step.value = "review";
    await tick();
    await wrapper
      .findAll("button")
      .find((b) => b.text() === "Create supplier")
      ?.trigger("click");
    await tick();
    expect(onFinish).toHaveBeenCalled();
  });

  it("phones: a counter, segments and a bottom bar; back goes to the previous step", async () => {
    vi.stubGlobal("matchMedia", fakeMatchMedia([phoneQuery]).matchMedia);
    const back = vi
      .spyOn(history, "back")
      .mockImplementation(() => window.dispatchEvent(new PopStateEvent("popstate")));
    const { wrapper, step } = mount();
    expect(wrapper.text()).toContain(tk("common.stepper.counter", { n: 1, total: 4 }));
    await wrapper
      .findAll("button")
      .find((b) => b.text() === tk("common.stepper.next"))
      ?.trigger("click");
    await tick();
    expect(step.value).toBe("contacts");
    expect(wrapper.text()).toContain(
      `${tk("common.stepper.counter", { n: 2, total: 4 })} · Contacts`,
    );
    await wrapper
      .findAll("button")
      .find((b) => b.text() === tk("common.stepper.back"))
      ?.trigger("click");
    await tick();
    expect(back).toHaveBeenCalled();
    expect(step.value).toBe("supplier");
    back.mockRestore();
  });
});
