/**
 * Every date and time the UI shows goes through here, in the organization's time zone.
 * The locale is fixed (en-GB with a 12-hour clock: "12 Nov 2026", "6:56 pm") so the same
 * instant reads the same on every browser and the server render matches the client.
 */
const LOCALE = 'en-GB';

type Input = string | number | Date;
const toDate = (v: Input) => (v instanceof Date ? v : new Date(v));

const cache = new Map<string, Intl.DateTimeFormat>();
function fmt(timeZone: string, opts: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
  const key = `${timeZone}|${JSON.stringify(opts)}`;
  let f = cache.get(key);
  if (!f) {
    try {
      f = new Intl.DateTimeFormat(LOCALE, { timeZone, ...opts });
    } catch {
      // An unknown zone name must not break a page.
      f = new Intl.DateTimeFormat(LOCALE, { timeZone: 'UTC', ...opts });
    }
    cache.set(key, f);
  }
  return f;
}

export const formatDate = (v: Input, tz: string) =>
  fmt(tz, { day: 'numeric', month: 'short', year: 'numeric' }).format(toDate(v));

export const formatDateShort = (v: Input, tz: string) =>
  fmt(tz, { day: 'numeric', month: 'short' }).format(toDate(v));

export const formatTime = (v: Input, tz: string) =>
  fmt(tz, { hour: 'numeric', minute: '2-digit', hour12: true }).format(toDate(v));

export const formatDateTime = (v: Input, tz: string) =>
  `${formatDateShort(v, tz)}, ${formatTime(v, tz)}`;

/** Calendar day (YYYY-MM-DD) of an instant in the given zone. */
export function localDay(v: Input, tz: string): string {
  const parts = fmt(tz, { year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(
    toDate(v),
  );
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? '';
  return `${get('year')}-${get('month')}-${get('day')}`;
}

/** Whole calendar days from `v` to `now` in the zone (0 = today, 1 = yesterday). */
export function daysAgo(v: Input, tz: string, now: Input = new Date()): number {
  const a = Date.parse(`${localDay(v, tz)}T00:00:00Z`);
  const b = Date.parse(`${localDay(now, tz)}T00:00:00Z`);
  return Math.round((b - a) / 86_400_000);
}

/** "Today", "Yesterday" or a date: for day dividers in a conversation. */
export function dayLabel(v: Input, tz: string, now: Input = new Date()): string {
  const d = daysAgo(v, tz, now);
  if (d === 0) return 'Today';
  if (d === 1) return 'Yesterday';
  return formatDate(v, tz);
}

/** "just now", "5 min ago", "3 h ago", "Yesterday", "12 Nov", or "12 Nov 2025" for a past year. */
export function relativeTime(v: Input, tz: string, now: Input = new Date()): string {
  const then = toDate(v).getTime();
  const diff = toDate(now).getTime() - then;
  if (diff < 0) return formatDateTime(v, tz);
  if (diff < 60_000) return 'just now';
  if (diff < 3_600_000) return `${Math.floor(diff / 60_000)} min ago`;
  const days = daysAgo(v, tz, now);
  if (days === 0) return `${Math.floor(diff / 3_600_000)} h ago`;
  if (days === 1) return 'Yesterday';
  const sameYear = localDay(v, tz).slice(0, 4) === localDay(now, tz).slice(0, 4);
  return sameYear ? formatDateShort(v, tz) : formatDate(v, tz);
}

/** "2 h 15 min", "45 s": durations such as response time, from seconds. */
export function formatDuration(seconds: number): string {
  const s = Math.max(0, Math.round(seconds));
  if (s < 60) return `${s} s`;
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  const rest = m % 60;
  if (h < 48) return rest ? `${h} h ${rest} min` : `${h} h`;
  return `${Math.round(h / 24)} d`;
}

/** Counts and plain numbers, grouped by the same fixed locale. */
export const formatNumber = (n: number) => new Intl.NumberFormat(LOCALE).format(n);

export const formatPercent = (ratio: number, digits = 0) => `${(ratio * 100).toFixed(digits)}%`;
