import { inject, provide, type InjectionKey, type Ref } from "vue";

import type { OptionValue } from "../OptionList";

/** What a radio group shares with its buttons. */
export interface RadioGroupContext {
  name: Ref<string>;
  value: Ref<OptionValue | null>;
  select: (value: OptionValue) => void;
  disabled: Ref<boolean>;
  readonly: Ref<boolean>;
  invalid: Ref<boolean>;
  required: Ref<boolean>;
  cards: Ref<boolean>;
  describedBy: Ref<string | undefined>;
}

export const radioGroupKey: InjectionKey<RadioGroupContext> = Symbol("radio-group");

export function provideRadioGroup(context: RadioGroupContext): void {
  provide(radioGroupKey, context);
}

export function injectRadioGroup(): RadioGroupContext | undefined {
  return inject(radioGroupKey, undefined);
}
