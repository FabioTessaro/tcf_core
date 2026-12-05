// Key filters (05.13): the characters a field accepts. Not validation: it
// drops single characters outside the set, as they are typed or pasted.

export type KeyFilterPreset = "integer" | "decimal" | "alpha" | "alphanumeric" | "hex";

/** A preset, or a custom pattern matching one allowed character ([A-Z0-9-]). */
export type KeyFilter = KeyFilterPreset | RegExp;

const presets = new Map<KeyFilterPreset, RegExp>([
  ["integer", /\d/],
  ["decimal", /[\d.,\-−]/],
  ["alpha", /[A-Za-z]/],
  ["alphanumeric", /[A-Za-z\d]/],
  ["hex", /[\dA-Fa-f]/],
]);

/** Whether FILTER allows CHAR. */
export function keyFilterTest(filter: KeyFilter, char: string): boolean {
  const pattern = typeof filter === "string" ? presets.get(filter) : filter;
  if (!pattern) return true;
  // A global or sticky pattern remembers where it stopped: start over.
  pattern.lastIndex = 0;
  return pattern.test(char);
}

/** TEXT without the characters FILTER does not allow, and how many were dropped. */
export function filterText(text: string, filter: KeyFilter): { text: string; removed: number } {
  let kept = "";
  let removed = 0;
  for (const char of text) {
    if (keyFilterTest(filter, char)) kept += char;
    else removed += 1;
  }
  return { text: kept, removed };
}

/** The keyboard phones should open for FILTER. */
export function keyFilterInputMode(filter: KeyFilter): "numeric" | "decimal" | "text" {
  if (filter === "integer") return "numeric";
  if (filter === "decimal") return "decimal";
  return "text";
}
