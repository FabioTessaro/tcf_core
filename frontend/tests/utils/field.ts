// Mount a form control inside a FormField (05.01), which owns the label and
// shows the control's own errors and counter. VALUE is the v-model; ATTRS the
// control's other props, as template text, which may use the names in SCOPE.
import { nextTick, ref, type Component } from "vue";

import { FormField } from "@shared/components/forms/FormField";

import { renderTemplate } from "./render";

export function renderInField<T>(
  control: Component,
  value: T,
  attrs = "",
  label = "Field",
  scope: Record<string, unknown> = {},
) {
  const wrapper = renderTemplate(
    `<FormField :label="label"><Control v-model="value" ${attrs} /></FormField>`,
    { FormField, Control: control },
    () => ({ ...scope, value: ref(value), label }),
  );
  const model = () => wrapper.vm as unknown as { value: T };
  return Object.defineProperty(wrapper, "value", {
    get: () => model().value,
    set: (next: T) => (model().value = next),
  }) as typeof wrapper & { value: T };
}

/** Set an input's text and fire input, as typing does. */
export async function typeInto(
  input: HTMLInputElement | HTMLTextAreaElement,
  value: string,
  inputType = "insertText",
): Promise<void> {
  input.value = value;
  input.dispatchEvent(new InputEvent("input", { inputType }));
  await nextTick();
}
