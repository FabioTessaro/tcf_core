import { mount } from "@vue/test-utils";
import { afterEach, describe, expect, it } from "vitest";
import { computed, defineComponent, h, ref } from "vue";

import { phoneQuery } from "@shared/constants";
import { fakeMatchMedia } from "@tests/utils/render";

import {
  fieldKey,
  fluidKey,
  formKey,
  inputGroupKey,
  useFieldControl,
  injectForm,
  type FieldContext,
  type FieldControl,
} from "./useFormField";

const original = window.matchMedia;
afterEach(() => {
  window.matchMedia = original;
});

function fieldContext(overrides: Partial<FieldContext> = {}): FieldContext {
  return {
    id: "field-1",
    labelId: "field-1-label",
    group: false,
    label: ref("Mass"),
    labelPosition: ref("float"),
    floatPlacement: ref("inside"),
    required: ref(true),
    disabled: ref(false),
    readonly: ref(false),
    invalid: ref(true),
    size: ref("l"),
    variant: ref("subtle"),
    describedBy: ref("field-1-error"),
    setError: () => undefined,
    setCounter: () => undefined,
    notify: () => undefined,
    ...overrides,
  };
}

/** Run USE in a component given PROVIDES (what its parents would provide). */
function inComponent<T>(use: () => T, provides: Record<symbol, unknown> = {}): T {
  let result: T | undefined;
  const Probe = defineComponent({
    setup() {
      result = use();
      return () => h("i");
    },
  });
  mount(Probe, { global: { provide: provides } });
  return result as T;
}

const probe = (props: Record<string, unknown>, provides: Record<symbol, unknown> = {}) =>
  inComponent<FieldControl>(() => useFieldControl(props, "probe"), provides);

describe("useFieldControl (FE-CLI-003)", () => {
  it("takes the field's id, state and description", () => {
    window.matchMedia = fakeMatchMedia().matchMedia;
    const control = probe({}, { [fieldKey]: fieldContext() });
    expect(control.id.value).toBe("field-1");
    expect(control.invalid.value).toBe(true);
    expect(control.required.value).toBe(true);
    expect(control.size.value).toBe("l");
    expect(control.variant.value).toBe("subtle");
    expect(control.describedBy.value).toBe("field-1-error");
    expect(control.labelledBy.value).toBe("field-1-label");
    expect(control.label.value).toBe("Mass");
    expect(control.labelPosition.value).toBe("float");
    expect(control.floatPlacement.value).toBe("inside");
  });

  it("its own props win; alone it has defaults and its own id", () => {
    window.matchMedia = fakeMatchMedia().matchMedia;
    const control = probe({ id: "mine", size: "s", ariaLabel: "Search" });
    expect(control.id.value).toBe("mine");
    expect(control.size.value).toBe("s");
    expect(control.variant.value).toBe("boxed");
    expect(control.label.value).toBe("Search");
    expect(control.labelPosition.value).toBe("top");
    expect(control.describedBy.value).toBeUndefined();
    expect(control.fluid.value).toBe(false);
    control.setError("x");
    control.setCounter(undefined);
    control.notify("x", 1);
    const alone = probe({});
    expect(alone.id.value).toMatch(/^probe-/);
  });

  it("a choice in a group field keeps its own id; the fieldset carries the messages", () => {
    window.matchMedia = fakeMatchMedia().matchMedia;
    const control = probe({}, { [fieldKey]: fieldContext({ group: true }) });
    expect(control.id.value).not.toBe("field-1");
    expect(control.describedBy.value).toBeUndefined();
  });

  it("in an input group: text add-ons describe it, a checkbox add-on disables it", () => {
    window.matchMedia = fakeMatchMedia().matchMedia;
    const off = ref(true);
    const controlId = ref<string>();
    const control = probe(
      {},
      {
        [fieldKey]: fieldContext(),
        [inputGroupKey]: {
          addonIds: ref(["unit"]),
          addAddon: () => undefined,
          removeAddon: () => undefined,
          off,
          controlId,
        },
      },
    );
    expect(control.describedBy.value).toBe("field-1-error unit");
    expect(control.disabled.value).toBe(true);
    expect(control.fluid.value).toBe(true);
    expect(control.inGroup).toBe(true);
    expect(controlId.value).toBe("field-1");
  });

  it("fluid comes from the container, then phones", () => {
    window.matchMedia = fakeMatchMedia([phoneQuery]).matchMedia;
    const contained = probe({}, { [fluidKey]: computed(() => true) });
    expect(contained.fluid.value).toBe(true);
    const optedOut = probe({ fluid: false }, { [fluidKey]: computed(() => true) });
    expect(optedOut.fluid.value).toBe(false);
    const phone = probe({});
    expect(phone.fluid.value).toBe(true);
  });

  it("a form shares its errors", () => {
    const form = {
      errors: ref({ mass: "Too heavy" }),
      register: () => undefined,
      unregister: () => undefined,
    };
    const errors = inComponent(() => injectForm()?.errors.value, { [formKey]: form });
    expect(errors).toEqual({ mass: "Too heavy" });
  });
});
