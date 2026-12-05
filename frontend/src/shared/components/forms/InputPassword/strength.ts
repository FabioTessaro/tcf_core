import type { PasswordStrength } from "./InputPassword.types";

/**
 * A rough strength of VALUE (0–4 points: length 12 and 16, mixed case,
 * digits and symbols together), for the meter only: the rules decide.
 */
export function passwordStrength(value: string): { level: PasswordStrength; segments: number } {
  let points = 0;
  if (value.length >= 12) points += 1;
  if (value.length >= 16) points += 1;
  if (/[a-z]/.test(value) && /[A-Z]/.test(value)) points += 1;
  if (/\d/.test(value) && /[^\da-z]/i.test(value)) points += 1;
  if (value.length < 8) points = Math.min(points, 1);
  const segments = value ? Math.max(1, points) : 0;
  const levels: PasswordStrength[] = ["weak", "weak", "fair", "good", "strong"];
  return { level: levels.at(segments) ?? "weak", segments };
}
