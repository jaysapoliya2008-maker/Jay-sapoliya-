/**
 * Local-date-only helpers (YYYY-MM-DD and YYYY-MM).
 * Avoids toISOString() and UTC shift bugs completely.
 */

export interface LocalDateParts {
  y: number;
  m: number; // 1..12
  d: number; // 1..31
}

export function pad2(n: number): string {
  return n < 10 ? `0${n}` : String(n);
}

export function formatYMD(y: number, m: number, d: number): string {
  return `${String(y).padStart(4, '0')}-${pad2(m)}-${pad2(d)}`;
}

export function formatYM(y: number, m: number): string {
  return `${String(y).padStart(4, '0')}-${pad2(m)}`;
}

export function getSystemToday(): string {
  const now = new Date();
  return formatYMD(now.getFullYear(), now.getMonth() + 1, now.getDate());
}

export function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

export function daysInMonth(year: number, month: number): number {
  switch (month) {
    case 2:
      return isLeapYear(year) ? 29 : 28;
    case 4:
    case 6:
    case 9:
    case 11:
      return 30;
    default:
      return 31;
  }
}

export function isValidYMD(value: string): boolean {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (!match) return false;
  const y = Number(match[1]);
  const m = Number(match[2]);
  const d = Number(match[3]);
  if (y < 1900 || y > 2200) return false;
  if (m < 1 || m > 12) return false;
  const maxD = daysInMonth(y, m);
  return d >= 1 && d <= maxD;
}

export function parseLocalDate(ymd: string): LocalDateParts {
  const parts = ymd.split('-').map(Number);
  return {
    y: parts[0] || 2026,
    m: parts[1] || 1,
    d: parts[2] || 1,
  };
}

export function parseYM(ym: string): { y: number; m: number } {
  const parts = ym.split('-').map(Number);
  return { y: parts[0] || 2026, m: parts[1] || 1 };
}

export function monthKey(ymd: string): string {
  return ymd.slice(0, 7);
}

export function addDays(ymd: string, delta: number): string {
  const { y, m, d } = parseLocalDate(ymd);
  const dt = new Date(y, m - 1, d + delta);
  return formatYMD(dt.getFullYear(), dt.getMonth() + 1, dt.getDate());
}

/**
 * Adds months while preserving an optional anchor day so that
 * 31 Jan -> 28/29 Feb -> 31 Mar and 29 Feb -> 28 Feb -> 29 Feb (leap year).
 */
export function addMonthsClamped(
  ymd: string,
  monthsDelta: number,
  anchorDay?: number
): string {
  const { y, m, d } = parseLocalDate(ymd);
  const desiredDay = anchorDay ?? d;
  const totalMonths = y * 12 + (m - 1) + monthsDelta;
  const targetY = Math.floor(totalMonths / 12);
  const targetM = (totalMonths % 12 + 12) % 12 + 1;
  const maxD = daysInMonth(targetY, targetM);
  return formatYMD(targetY, targetM, Math.min(desiredDay, maxD));
}

export function addMonthsYM(ym: string, monthsDelta: number): string {
  const { y, m } = parseYM(ym);
  const totalMonths = y * 12 + (m - 1) + monthsDelta;
  const targetY = Math.floor(totalMonths / 12);
  const targetM = (totalMonths % 12 + 12) % 12 + 1;
  return formatYM(targetY, targetM);
}

export function enumerateMonths(startYM: string, endYM: string): string[] {
  if (startYM > endYM) return [endYM];
  const result: string[] = [];
  let cursor = startYM;
  let guard = 0;
  while (cursor <= endYM && guard < 240) {
    result.push(cursor);
    cursor = addMonthsYM(cursor, 1);
    guard += 1;
  }
  return result;
}

/**
 * Integer calendar day difference (to - from).
 * Uses Date.UTC purely for DST-free day arithmetic.
 */
export function diffDays(fromYMD: string, toYMD: string): number {
  const f = parseLocalDate(fromYMD);
  const t = parseLocalDate(toYMD);
  const fMs = Date.UTC(f.y, f.m - 1, f.d);
  const tMs = Date.UTC(t.y, t.m - 1, t.d);
  return Math.round((tMs - fMs) / 86400000);
}

export function getMonthStart(ym: string): string {
  return `${ym}-01`;
}

export function getMonthEnd(ym: string): string {
  const { y, m } = parseYM(ym);
  return formatYMD(y, m, daysInMonth(y, m));
}

export function effectiveDayInMonth(ym: string, anchorDay: number): string {
  const { y, m } = parseYM(ym);
  const day = Math.max(1, Math.min(anchorDay, daysInMonth(y, m)));
  return formatYMD(y, m, day);
}

export function formatMonthLabel(ym: string, short = false): string {
  const { y, m } = parseYM(ym);
  const months = short
    ? ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
    : [
        'January',
        'February',
        'March',
        'April',
        'May',
        'June',
        'July',
        'August',
        'September',
        'October',
        'November',
        'December',
      ];
  return `${months[m - 1]} ${y}`;
}

export function formatShortDate(ymd: string): string {
  if (!isValidYMD(ymd)) return ymd;
  const { y, m, d } = parseLocalDate(ymd);
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${d} ${months[m - 1]} ${y}`;
}

export function formatDayMonth(ymd: string): string {
  if (!isValidYMD(ymd)) return ymd;
  const { m, d } = parseLocalDate(ymd);
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${d} ${months[m - 1]}`;
}

export function getFirstWeekdayOfMonth(ym: string): number {
  const { y, m } = parseYM(ym);
  return new Date(y, m - 1, 1).getDay(); // 0=Sun..6=Sat
}

export function formatRelativeRenewal(today: string, renewalDate: string): string {
  const diff = diffDays(today, renewalDate);
  if (diff < 0) {
    const abs = Math.abs(diff);
    return abs === 1 ? 'Overdue by 1 day' : `Overdue by ${abs} days`;
  }
  if (diff === 0) return 'Due today';
  if (diff === 1) return 'Due tomorrow';
  return `In ${diff} days`;
}
