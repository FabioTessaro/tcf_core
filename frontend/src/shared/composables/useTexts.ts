// Built-in texts of shared components (FE-I18N-005): the defaults come from
// the core common strings (`common.*`), and every shared component accepts
// replacements through its `texts` prop.
//
// useTexts returns vue-i18n's composer with a `t` that looks a `common.*`
// key up in the overrides first. Overrides apply to the component and to
// the shared components inside it (a data table's paginator, a drawer's
// sheet): each component merges its own `texts` over those of the shared
// component around it. Called without a source (a component's private
// parts), it only inherits.
//
// An override keeps the default's placeholders ({name}) and plural forms
// ("none | one | many"), chosen as vue-i18n chooses them.
import { computed, inject, provide, type ComputedRef, type InjectionKey } from "vue";
import { useI18n, type Composer } from "vue-i18n";

type Overrides = Readonly<Record<string, string | undefined>>;

const textsKey: InjectionKey<ComputedRef<Overrides>> = Symbol("texts");

const prefix = "common.";

/** vue-i18n's default plural choice for CHOICES forms. */
function pluralIndex(count: number, choices: number): number {
  const choice = Math.abs(count);
  if (choices === 2) return choice ? (choice > 1 ? 1 : 0) : 1;
  return choice ? Math.min(choice, 2) : 0;
}

/** Fill an override as vue-i18n fills a message: plural form, then {name}. */
export function formatText(
  message: string,
  named: Readonly<Record<string, unknown>> = {},
  count?: number,
): string {
  const forms = message.split(/\s*\|\s*/);
  const chosen =
    count === undefined || forms.length < 2
      ? (forms[0] ?? "")
      : (forms.at(pluralIndex(count, forms.length)) ?? "");
  const values = new Map<string, unknown>(Object.entries(named));
  if (count !== undefined) {
    if (!values.has("n")) values.set("n", count);
    if (!values.has("count")) values.set("count", count);
  }
  return chosen.replace(/\{\s*(\w+)\s*\}/g, (whole, name: string) =>
    values.has(name) ? String(values.get(name)) : whole,
  );
}

export function useTexts(source?: () => Overrides | undefined): Composer {
  const composer = useI18n() as unknown as Composer;
  const inherited = inject(textsKey, undefined);
  const overrides = computed<Overrides>(() => ({
    ...inherited?.value,
    ...source?.(),
  }));
  if (source) provide(textsKey, overrides);

  const translate = ((key: string, ...args: unknown[]) => {
    const override = key.startsWith(prefix) ? overrides.value[key.slice(prefix.length)] : undefined;
    if (override === undefined) {
      return (composer.t as (key: string, ...rest: unknown[]) => string)(key, ...args);
    }
    let named: Record<string, unknown> | undefined;
    let count: number | undefined;
    for (const arg of args) {
      if (typeof arg === "number") count = arg;
      else if (arg && typeof arg === "object") named = arg as Record<string, unknown>;
    }
    return formatText(override, named, count);
  }) as Composer["t"];

  return new Proxy(composer, {
    get: (target, property, receiver) =>
      property === "t" ? translate : Reflect.get(target, property, receiver),
  });
}
