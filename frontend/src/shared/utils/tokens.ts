// Read design tokens (custom properties on the root) from script, for motion
// and positioning done in code: durations in ms, lengths in px.

function raw(name: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

/** A duration token ("160ms", "1.2s") in ms; FALLBACK when unset. */
export function tokenMs(name: string, fallback = 0): number {
  const value = raw(name);
  const number = Number.parseFloat(value);
  if (Number.isNaN(number)) return fallback;
  return value.endsWith("ms") ? number : value.endsWith("s") ? number * 1000 : number;
}

/** A length token ("0.5rem", "8px") in px; FALLBACK when unset. */
export function tokenPx(name: string, fallback = 0): number {
  const value = raw(name);
  const number = Number.parseFloat(value);
  if (Number.isNaN(number)) return fallback;
  if (value.endsWith("rem")) {
    const root = Number.parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
    return number * root;
  }
  return number;
}
