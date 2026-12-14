// The wiring between a form field's frame (FormField: label, helper, error,
// counter) and its control (InputText, Select, …), and between fields and
// their form (Form: server errors by field name, FE-CLI-003). FormField
// provides a field context; a control injects it and takes its id, its
// state and the ids that describe it. A control without a FormField works on
// its own props.
//
// Also the fluid context (03.06): inside a Fluid container, or on a phone,
// fields fill the width of their column.
import {
  computed,
  inject,
  provide,
  useId,
  watch,
  type ComputedRef,
  type InjectionKey,
  type Ref,
} from "vue";

import { usePhone } from "./useDevice";

/** Where the name sits (05.01–05.03). */
export type LabelPosition = "top" | "side" | "hidden" | "float" | "ifta";

/** The float label's resting place (05.02.1): on the border, inside a tall box, or above. */
export type FloatPlacement = "border" | "inside" | "above";

/** Heights 28 · 36 (density) · 44; phones always 44. */
export type FieldSize = "s" | "m" | "l";

/** Boxed by default; subtle (a rule under the value) for tables and toolbars. */
export type FieldVariant = "boxed" | "subtle";

/** A character count: under the label (inputs) or under the box (text areas). */
export interface FieldCounter {
  text: string;
  /** At the limit: the count turns danger. */
  full: boolean;
  placement: "label" | "below";
}

export interface FieldContext {
  /** The control's id (the label's for). */
  id: string;
  labelId: string;
  /**
   * A fieldset of choices (checkboxes, radios, switches): the legend names
   * them and carries the messages; each choice keeps its own id and label.
   */
  group: boolean;
  label: Ref<string | undefined>;
  labelPosition: Ref<LabelPosition>;
  floatPlacement: Ref<FloatPlacement>;
  required: Ref<boolean>;
  disabled: Ref<boolean>;
  readonly: Ref<boolean>;
  invalid: Ref<boolean>;
  size: Ref<FieldSize | undefined>;
  variant: Ref<FieldVariant | undefined>;
  /** The ids of the helper, error and counter, for aria-describedby. */
  describedBy: Ref<string | undefined>;
  /** An error the control finds itself ("November has 30 days."). */
  setError: (message: string | undefined) => void;
  setCounter: (counter: FieldCounter | undefined) => void;
  /** A notice in place of the helper for MS ("Removed 2 characters…"). */
  notify: (message: string, ms: number) => void;
}

export const fieldKey: InjectionKey<FieldContext> = Symbol("field");

export function provideField(context: FieldContext): void {
  provide(fieldKey, context);
}

export function injectField(): FieldContext | undefined {
  return inject(fieldKey, undefined);
}

// --- Form ----------------------------------------------------------------------------

export interface FormFieldEntry {
  id: string;
  label: string;
}

export interface FormContext {
  /** Translated errors by field name (the server's `fields`, mapped by the feature). */
  errors: Ref<Readonly<Record<string, string>>>;
  register: (name: string, entry: FormFieldEntry) => void;
  unregister: (name: string) => void;
}

export const formKey: InjectionKey<FormContext> = Symbol("form");

export function provideForm(context: FormContext): void {
  provide(formKey, context);
}

export function injectForm(): FormContext | undefined {
  return inject(formKey, undefined);
}

// --- Fluid ---------------------------------------------------------------------------

export const fluidKey: InjectionKey<Ref<boolean>> = Symbol("fluid");

export function provideFluid(fluid: Ref<boolean>): void {
  provide(fluidKey, fluid);
}

/** Whether a field fills its column: its own choice, then the container's, then phones. */
export function useFluid(own: () => boolean | undefined): ComputedRef<boolean> {
  const container = inject(fluidKey, undefined);
  const phone = usePhone();
  return computed(() => own() ?? container?.value ?? phone.value);
}

// --- Input group ---------------------------------------------------------------------

/** An input group (05.06): add-ons joined to one control. */
export interface InputGroupContext {
  /** Text add-ons, part of the control's description (aria-describedby). */
  addonIds: Ref<readonly string[]>;
  addAddon: (id: string) => void;
  removeAddon: (id: string) => void;
  /** A checkbox add-on is off: the control is disabled. */
  off: Ref<boolean>;
  /** The control's id, for the checkbox add-on's aria-controls. */
  controlId: Ref<string | undefined>;
}

export const inputGroupKey: InjectionKey<InputGroupContext> = Symbol("input-group");

export function provideInputGroup(context: InputGroupContext): void {
  provide(inputGroupKey, context);
}

export function injectInputGroup(): InputGroupContext | undefined {
  return inject(inputGroupKey, undefined);
}

// --- Controls --------------------------------------------------------------------------

/** The props every control shares; each falls back to the field's. */
export interface FieldControlProps {
  id?: string;
  /** The name when there is no FormField (aria-label). */
  ariaLabel?: string;
  invalid?: boolean;
  disabled?: boolean;
  readonly?: boolean;
  required?: boolean;
  size?: FieldSize;
  variant?: FieldVariant;
  /** Fill the column (default: the Fluid container's, and always on phones). */
  fluid?: boolean;
}

let counter = 0;

/** A unique id for elements of a component (labels, descriptions), stable in SSR. */
export function useFieldId(prefix: string): string {
  counter += 1;
  return `${prefix}-${useId() ?? counter}`;
}

export function useFieldControl(props: FieldControlProps, prefix = "field") {
  const field = injectField();
  const group = injectInputGroup();
  const ownId = useFieldId(prefix);
  const id = computed(() => props.id ?? (field && !field.group ? field.id : ownId));
  if (group) watch(id, (value) => (group.controlId.value = value), { immediate: true });
  const describedBy = computed(() => {
    const ids = [
      field && !field.group ? field.describedBy.value : undefined,
      ...(group?.addonIds.value ?? []),
    ]
      .filter(Boolean)
      .join(" ");
    return ids || undefined;
  });
  const pick = <T>(own: T | undefined, fromField: Ref<T> | undefined, fallback: T) =>
    own ?? fromField?.value ?? fallback;
  return {
    field,
    id,
    invalid: computed(() => props.invalid || Boolean(field?.invalid.value)),
    disabled: computed(
      () => props.disabled || Boolean(field?.disabled.value) || Boolean(group?.off.value),
    ),
    readonly: computed(() => props.readonly || Boolean(field?.readonly.value)),
    required: computed(() => props.required || Boolean(field?.required.value)),
    size: computed<FieldSize>(() => pick(props.size, field?.size, "m") ?? "m"),
    variant: computed<FieldVariant>(() => pick(props.variant, field?.variant, "boxed") ?? "boxed"),
    describedBy,
    /** The label element's id (for controls that are not labelable elements). */
    labelledBy: computed(() => field?.labelId),
    /** The own name, without a FormField. */
    ariaLabel: computed(() => props.ariaLabel),
    label: computed(() => field?.label.value ?? props.ariaLabel ?? ""),
    labelPosition: computed<LabelPosition>(() => field?.labelPosition.value ?? "top"),
    floatPlacement: computed<FloatPlacement>(() => field?.floatPlacement.value ?? "border"),
    /** Inside an input group the control fills what the add-ons leave. */
    fluid: useFluid(() => props.fluid ?? (group ? true : undefined)),
    inGroup: Boolean(group),
    setError: (message: string | undefined) => field?.setError(message),
    setCounter: (value: FieldCounter | undefined) => field?.setCounter(value),
    notify: (message: string, ms: number) => field?.notify(message, ms),
  };
}

export type FieldControl = ReturnType<typeof useFieldControl>;
