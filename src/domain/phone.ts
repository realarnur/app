/**
 * Kazakhstan phone numbers: +7 (7XX) XXX-XX-XX.
 * Mobile operator codes in Kazakhstan start with 7 (700–708, 747, 771, 775–778).
 */

const KZ_MOBILE_PREFIXES = ['700', '701', '702', '705', '706', '707', '708', '747', '771', '775', '776', '777', '778'];

/** Keep only the 10 national digits (without the leading +7 / 8). */
export function phoneDigits(input: string): string {
  const hasCode = /^\s*\+\s*7/.test(input);
  let d = input.replace(/\D/g, '');
  if (hasCode) d = d.slice(1);
  // National numbers never start with 8, so it is always the trunk prefix (8 707 …).
  if (d.startsWith('8')) d = d.slice(1);
  // «7 707 …» typed or pasted without the plus. Behind our own +7 it is a second country code
  // only when the first ten digits are not a real number already.
  if (d.length > 10 && d.startsWith('7') && (!hasCode || !KZ_MOBILE_PREFIXES.includes(d.slice(0, 3)))) d = d.slice(1);
  return d.slice(0, 10);
}

/** Progressive formatter used while typing: its own output is the next call's input. */
export function formatKzPhone(input: string): string {
  const d = phoneDigits(input);
  if (!d) {
    const t = input.trim();
    if (t === '+') return t;
    // The country code alone was typed; deleting past it («+7 ») clears the field.
    return t === '8' || /^\+7( \()?$/.test(input) ? '+7 (' : '';
  }
  let out = '+7 (' + d.slice(0, 3);
  // Punctuation appears only with the next digit, otherwise Backspace could not get past it.
  if (d.length > 3) out += ') ' + d.slice(3, 6);
  if (d.length > 6) out += '-' + d.slice(6, 8);
  if (d.length > 8) out += '-' + d.slice(8, 10);
  return out;
}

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
