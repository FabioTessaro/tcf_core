// Status mapping (03.16): rules run top to bottom, the first match wins;
// "otherwise" is the fallback.
import type { StatusRule } from "./StatusIndicator.types";

export function matchStatus<R>(
  rules: readonly StatusRule<R>[],
  value: unknown,
  record?: R,
): StatusRule<R> | undefined {
  return rules.find(({ when }) => {
    if (when === "otherwise") return true;
    if (typeof when === "function") return when(value, record);
    if (Array.isArray(when)) return when.includes(value as never);
    return when === value;
  });
}
