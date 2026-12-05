// Input masks (05.12): a pattern of slots and fixed characters. Slots:
//   9  a digit
//   a  a letter, as typed
//   A  a letter, upper-cased
//   *  a letter or digit, as typed
//   #  a letter or digit, upper-cased
// Anything else is fixed and typed for the user ("TCF-AAA-9999",
// "99/99/9999", "+39 999 999 9999"); a backslash makes a slot character
// fixed ("\\A" is a literal A).

export type MaskSlot =
  { kind: "literal"; char: string } | { kind: "digit" | "letter" | "alnum"; upper: boolean };

export function parseMask(pattern: string): MaskSlot[] {
  const slots: MaskSlot[] = [];
  for (let index = 0; index < pattern.length; index += 1) {
    const char = pattern.charAt(index);
    if (char === "\\" && index + 1 < pattern.length) {
      index += 1;
      slots.push({ kind: "literal", char: pattern.charAt(index) });
    } else if (char === "9") slots.push({ kind: "digit", upper: false });
    else if (char === "a" || char === "A") slots.push({ kind: "letter", upper: char === "A" });
    else if (char === "*" || char === "#") slots.push({ kind: "alnum", upper: char === "#" });
    else slots.push({ kind: "literal", char });
  }
  return slots;
}

function fits(char: string, slot: MaskSlot): boolean {
  if (slot.kind === "digit") return /\d/.test(char);
  if (slot.kind === "letter") return /\p{L}/u.test(char);
  if (slot.kind === "alnum") return /[\p{L}\d]/u.test(char);
  return false;
}

export interface MaskResult {
  /** The text with its fixed characters, up to the last filled slot. */
  masked: string;
  /** The slot characters only. */
  raw: string;
  /** Every slot is filled. */
  complete: boolean;
}

/**
 * Fit TEXT (typed, pasted or stored, with or without the fixed characters)
 * into the mask. Characters that fit no slot are dropped. Fixed characters
 * after the last filled slot are added when TRAILING (typing forward: the
 * caret jumps over separators), left out otherwise (deleting).
 */
export function applyMask(text: string, slots: MaskSlot[], trailing = false): MaskResult {
  let masked = "";
  let raw = "";
  let position = 0;
  let pendingLiterals = "";
  let filled = 0;
  const total = slots.filter((slot) => slot.kind !== "literal").length;
  for (const slot of slots) {
    if (slot.kind === "literal") {
      pendingLiterals += slot.char;
      if (text.charAt(position) === slot.char) position += 1;
      continue;
    }
    while (position < text.length && !fits(text.charAt(position), slot)) position += 1;
    if (position >= text.length) break;
    const char = text.charAt(position);
    masked += pendingLiterals + (slot.upper ? char.toUpperCase() : char);
    raw += slot.upper ? char.toUpperCase() : char;
    pendingLiterals = "";
    position += 1;
    filled += 1;
  }
  // Leading fixed characters show as soon as anything is typed; trailing ones
  // only while typing forward, or once complete.
  if ((trailing && filled > 0) || (filled === total && total > 0)) masked += pendingLiterals;
  return { masked, raw, complete: filled === total && total > 0 };
}

/** The placeholder of the empty slots after MASKED: fixed characters and "_". */
export function maskRemainder(masked: string, slots: MaskSlot[]): string {
  return slots
    .map((slot) => (slot.kind === "literal" ? slot.char : "_"))
    .join("")
    .slice(masked.length);
}

/** Position in MASKED after the RAWCOUNT-th slot character. */
export function caretAfter(rawCount: number, masked: string, slots: MaskSlot[]): number {
  if (rawCount <= 0) {
    let lead = 0;
    while (slots.at(lead)?.kind === "literal" && lead < masked.length) lead += 1;
    return lead;
  }
  let seen = 0;
  for (let index = 0; index < masked.length; index += 1) {
    if (slots.at(index)?.kind !== "literal") seen += 1;
    if (seen === rawCount) {
      let next = index + 1;
      while (slots.at(next)?.kind === "literal" && next < masked.length) next += 1;
      return next;
    }
  }
  return masked.length;
}

/** How many slot characters of TEXT come before POSITION. */
export function slotCharsBefore(text: string, position: number, slots: MaskSlot[]): number {
  return applyMask(text.slice(0, position), slots).raw.length;
}

/** Only digits fit the slots: phones open the numeric keypad. */
export function isDigitMask(slots: MaskSlot[]): boolean {
  return slots.every((slot) => slot.kind === "literal" || slot.kind === "digit");
}
