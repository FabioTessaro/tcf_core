// Files for the upload field (05.27): sizes as people read them, and whether
// a file matches the field's accepted types.

const units = ["B", "kB", "MB", "GB"] as const;

/** "2.4 MB" in the locale's number format. */
export function formatBytes(bytes: number, locale: string): string {
  let value = bytes;
  let unit = 0;
  while (value >= 1000 && unit < units.length - 1) {
    value /= 1000;
    unit += 1;
  }
  const digits = unit === 0 || value >= 100 ? 0 : 1;
  const number = new Intl.NumberFormat(locale, { maximumFractionDigits: digits }).format(value);
  return `${number} ${units.at(unit) ?? "B"}`;
}

/**
 * Whether FILE matches ACCEPT, the input's accept list: extensions (".pdf"),
 * MIME types ("application/pdf") and wildcards ("image/*"). No list: any file.
 */
export function acceptsFile(file: { name: string; type: string }, accept?: string): boolean {
  const rules = (accept ?? "")
    .split(",")
    .map((rule) => rule.trim().toLowerCase())
    .filter(Boolean);
  if (!rules.length) return true;
  const name = file.name.toLowerCase();
  const type = file.type.toLowerCase();
  return rules.some((rule) => {
    if (rule.startsWith(".")) return name.endsWith(rule);
    if (rule.endsWith("/*")) return type.startsWith(rule.slice(0, -1));
    return type === rule;
  });
}

/** Whether FILE is an image a browser can preview. */
export function isPreviewableImage(file: { type: string }): boolean {
  return /^image\/(png|jpe?g|gif|webp|avif|svg\+xml)$/.test(file.type);
}
