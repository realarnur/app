/**
 * Kazakhstan phone numbers: +7 (7XX) XXX-XX-XX.
 * Mobile operator codes in Kazakhstan start with 7 (700–708, 747, 771, 775–778).
 */

/** Keep only the 10 national digits (without the leading +7 / 8). */
export function phoneDigits(input: string): string {
  let d = input.replace(/\D/g, '');
  if (d.length > 10 && (d.startsWith('7') || d.startsWith('8'))) d = d.slice(1);
  return d.slice(0, 10);
}

/** Progressive formatter used while typing. */
export function formatKzPhone(input: string): string {
  const d = phoneDigits(input);
  if (!d) return '';
  let out = '+7 (' + d.slice(0, 3);
  if (d.length >= 3) out += ')';
  if (d.length > 3) out += ' ' + d.slice(3, 6);
  if (d.length > 6) out += '-' + d.slice(6, 8);
  if (d.length > 8) out += '-' + d.slice(8, 10);
  return out;
}

const KZ_MOBILE_PREFIXES = ['700', '701', '702', '705', '706', '707', '708', '747', '771', '775', '776', '777', '778'];

export function isValidKzMobile(input: string): boolean {
  const d = phoneDigits(input);
  return d.length === 10 && KZ_MOBILE_PREFIXES.includes(d.slice(0, 3));
}

/** E.164 representation, e.g. +77011234567 */
export function toE164(input: string): string {
  return '+7' + phoneDigits(input);
}

/** Mask for display in lists: +7 (701) ***-**-67 */
export function maskPhone(input: string): string {
  const d = phoneDigits(input);
  if (d.length !== 10) return formatKzPhone(input);
  return `+7 (${d.slice(0, 3)}) ***-**-${d.slice(8)}`;
}
