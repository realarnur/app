import { formatKzPhone, phoneDigits } from '@/domain/phone';

/** What the field shows after each key, the way a controlled input works. */
const type = (keys: string, start = '') => [...keys].reduce((shown, key) => formatKzPhone(shown + key), start);
const backspace = (shown: string) => formatKzPhone(shown.slice(0, -1));

describe('phone field while typing', () => {
  it.each([
    ['7071112233', '+7 (707) 111-22-33'],
    ['87071112233', '+7 (707) 111-22-33'],
    ['+77071112233', '+7 (707) 111-22-33'],
    ['77071112233', '+7 (707) 111-22-33'],
    ['7771234567', '+7 (777) 123-45-67'],
  ])('%s is shown as %s', (keys, shown) => {
    expect(type(keys)).toBe(shown);
  });

  it('ignores extra digits after a full number', () => {
    expect(type('9', '+7 (777) 123-45-67')).toBe('+7 (777) 123-45-67');
    expect(type('9', '+7 (707) 111-22-33')).toBe('+7 (707) 111-22-33');
  });

  it('can be cleared with Backspace', () => {
    let shown = '+7 (707) 111-22-33';
    let presses = 0;
    while (shown && presses < 30) {
      shown = backspace(shown);
      presses += 1;
    }
    expect(shown).toBe('');
  });

  it('reads pasted and stored numbers', () => {
    for (const text of ['+7 707 111 22 33', '8 (707) 111-22-33', '77071112233', '7071112233', '+7 (707) 111-22-33']) expect(phoneDigits(text)).toBe('7071112233');
  });
});
