/**
 * Time helpers. All scheduling in TARIH 360 uses Asia/Almaty.
 * Since 1 March 2024 all of Kazakhstan observes a single UTC+5 offset, so a fixed
 * offset is used instead of relying on the device tz database (older Android
 * devices may still ship tzdata with Almaty at UTC+6).
 */
import type { DayKey } from '@/types/models';

export const ALMATY_OFFSET_MIN = 5 * 60;
const OFFSET_MS = ALMATY_OFFSET_MIN * 60_000;
export const DAY_MS = 86_400_000;

export const MONTHS_KK = [
  'қаңтар',
  'ақпан',
  'наурыз',
  'сәуір',
  'мамыр',
  'маусым',
  'шілде',
  'тамыз',
  'қыркүйек',
  'қазан',
  'қараша',
  'желтоқсан',
];
export const MONTHS_SHORT_KK = ['қаң', 'ақп', 'нау', 'сәу', 'мам', 'мау', 'шіл', 'там', 'қыр', 'қаз', 'қар', 'жел'];
/** Monday-first. */
export const WEEKDAYS_KK = ['дүйсенбі', 'сейсенбі', 'сәрсенбі', 'бейсенбі', 'жұма', 'сенбі', 'жексенбі'];
export const WEEKDAYS_SHORT_KK = ['Дс', 'Сс', 'Ср', 'Бс', 'Жм', 'Сб', 'Жс'];

export interface AlmatyParts {
  year: number;
  month: number; // 0-11
  day: number;
  hour: number;
  minute: number;
  /** 0 = Monday … 6 = Sunday */
  weekday: number;
}

export function toAlmaty(input: Date | string | number): AlmatyParts {
  const t = new Date(input).getTime() + OFFSET_MS;
  const d = new Date(t);
  return {
    year: d.getUTCFullYear(),
    month: d.getUTCMonth(),
    day: d.getUTCDate(),
    hour: d.getUTCHours(),
    minute: d.getUTCMinutes(),
    weekday: (d.getUTCDay() + 6) % 7,
  };
}

/** Build a UTC Date from Almaty wall-clock components. */
export function fromAlmaty(year: number, month: number, day: number, hour = 0, minute = 0): Date {
  return new Date(Date.UTC(year, month, day, hour, minute) - OFFSET_MS);
}

const pad = (n: number) => String(n).padStart(2, '0');

export function dayKey(input: Date | string | number): DayKey {
  const p = toAlmaty(input);
  return `${p.year}-${pad(p.month + 1)}-${pad(p.day)}`;
}

export function dayKeyToDate(key: DayKey): Date {
  const [y, m, d] = key.split('-').map(Number);
  return fromAlmaty(y, m - 1, d, 12, 0);
}

export function addDays(key: DayKey, n: number): DayKey {
  return dayKey(dayKeyToDate(key).getTime() + n * DAY_MS);
}

export function diffDays(a: DayKey, b: DayKey): number {
  return Math.round((dayKeyToDate(a).getTime() - dayKeyToDate(b).getTime()) / DAY_MS);
}

export function formatTime(input: Date | string | number): string {
  const p = toAlmaty(input);
  return `${pad(p.hour)}:${pad(p.minute)}`;
}

export function formatDate(input: Date | string | number, withYear = false): string {
  const p = toAlmaty(input);
  return `${p.day} ${MONTHS_KK[p.month]}${withYear ? ` ${p.year} ж.` : ''}`;
}

export function formatDateTime(input: Date | string | number): string {
  return `${formatDate(input)}, ${formatTime(input)}`;
}

export function formatWeekday(input: Date | string | number): string {
  return WEEKDAYS_KK[toAlmaty(input).weekday];
}

/** «2 сағ 15 мин», «45 мин», «3 күн» … */
export function formatCountdown(ms: number): string {
  if (ms <= 0) return 'қазір';
  const totalMin = Math.floor(ms / 60_000);
  const days = Math.floor(totalMin / 1440);
  const hours = Math.floor((totalMin % 1440) / 60);
  const minutes = totalMin % 60;
  if (days > 0) return `${days} күн ${hours} сағ`;
  if (hours > 0) return `${hours} сағ ${minutes} мин`;
  return `${Math.max(1, minutes)} мин`;
}

export function formatClock(totalSec: number): string {
  const s = Math.max(0, Math.floor(totalSec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return h > 0 ? `${h}:${pad(m)}:${pad(sec)}` : `${pad(m)}:${pad(sec)}`;
}

export function formatDuration(totalSec: number): string {
  if (totalSec < 60) return `${Math.max(0, Math.round(totalSec))} с`;
  const min = Math.round(totalSec / 60);
  if (min < 60) return `${min} мин`;
  const h = Math.floor(min / 60);
  const m = min % 60;
  return m ? `${h} сағ ${m} мин` : `${h} сағ`;
}

/** Test time limit; 0 means no limit. */
export function formatTimeLimit(totalSec: number): string {
  return totalSec > 0 ? `${Math.max(1, Math.round(totalSec / 60))} мин` : 'уақыт шектеусіз';
}

export function relativeTime(input: string | number | Date, now: number): string {
  const diff = now - new Date(input).getTime();
  const min = Math.floor(diff / 60_000);
  if (min < 1) return 'жаңа ғана';
  if (min < 60) return `${min} мин бұрын`;
  const h = Math.floor(min / 60);
  if (h < 24) return `${h} сағ бұрын`;
  const d = Math.floor(h / 24);
  if (d < 7) return `${d} күн бұрын`;
  return formatDate(input);
}

/** Monday of the Almaty week containing `key`. */
export function startOfWeek(key: DayKey): DayKey {
  const wd = toAlmaty(dayKeyToDate(key)).weekday;
  return addDays(key, -wd);
}

export function lastNDays(today: DayKey, n: number): DayKey[] {
  return Array.from({ length: n }, (_, i) => addDays(today, i - (n - 1)));
}

export function greetingFor(input: Date | number): string {
  const h = toAlmaty(input).hour;
  if (h >= 5 && h < 12) return 'Қайырлы таң';
  if (h >= 12 && h < 18) return 'Қайырлы күн';
  if (h >= 18 && h < 23) return 'Қайырлы кеш';
  return 'Қайырлы түн';
}
