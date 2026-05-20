export type AniListFuzzyDate = {
  year?: number | null;
  month?: number | null;
  day?: number | null;
};

export function nowUtcMs(): number {
  return Date.now();
}

export function fuzzyDateToUtcMs(date: AniListFuzzyDate | null | undefined): number | null {
  if (!date?.year || !date.month || !date.day) return null;
  // AniList endDate is a date (no time). Treat it as 00:00:00 UTC of that date.
  return Date.UTC(date.year, date.month - 1, date.day, 0, 0, 0, 0);
}

export function isWithinCompletionWindow(endDateUtcMs: number, nowMs: number): boolean {
  const start = endDateUtcMs + 24 * 60 * 60 * 1000;
  const end = endDateUtcMs + 36 * 60 * 60 * 1000;
  return nowMs >= start && nowMs <= end;
}

export function formatUtcDate(date: AniListFuzzyDate | null | undefined): string {
  if (!date?.year || !date.month || !date.day) return "Unknown";
  const mm = String(date.month).padStart(2, "0");
  const dd = String(date.day).padStart(2, "0");
  return `${date.year}-${mm}-${dd} (UTC)`;
}

