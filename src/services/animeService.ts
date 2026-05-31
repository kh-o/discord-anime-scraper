import { AniListMedia, fetchRecentlyFinishedAnime, searchAnimeByTitle } from "./anilist";
import { AniListFuzzyDate, fuzzyDateToUtcMs, isWithinCompletionWindow, nowUtcMs } from "../utils/time";
import type { CountryCode } from "../utils/constants";

function dateToFuzzyIntUtc(date: Date): number {
  const year = date.getUTCFullYear();
  const month = date.getUTCMonth() + 1;
  const day = date.getUTCDate();
  return year * 10000 + month * 100 + day;
}

function subtractDaysUtc(date: Date, days: number): Date {
  return new Date(date.getTime() - days * 24 * 60 * 60 * 1000);
}

export type GenreMode = "OR" | "AND";

export async function getAnimeByTitle(title: string): Promise<AniListMedia | null> {
  return searchAnimeByTitle(title);
}

export async function listCompletedAnimeWithinDays(options: {
  days: number;
  genres?: string[];
  formats?: string[];
  countries?: CountryCode[];
  mode?: GenreMode;
  limit?: number;
}): Promise<AniListMedia[]> {
  const now = new Date(nowUtcMs());
  const endDateGreater = dateToFuzzyIntUtc(subtractDaysUtc(now, Math.max(1, options.days)));
  const limit = options.limit ?? 15;
  const mode = options.mode ?? "OR";
  const wantedGenres = (options.genres ?? []).map((g) => g.trim()).filter(Boolean);
  const wantedFormats = (options.formats ?? []).map((f) => f.trim().toUpperCase()).filter(Boolean);
  const wantedCountries = options.countries ?? [];

  const collected: AniListMedia[] = [];
  let page = 1;
  let hasNextPage = true;

  while (hasNextPage && collected.length < limit && page <= 5) {
    const res = await fetchRecentlyFinishedAnime({ endDateGreater, page, perPage: 25 });
    hasNextPage = res.hasNextPage;
    page += 1;

    for (const media of res.media) {
      // Filter by country if specified
      if (wantedCountries.length && !wantedCountries.includes(media.countryOfOrigin as CountryCode)) {
        continue;
      }

      // Filter by format if specified
      if (wantedFormats.length && !(media.format && wantedFormats.includes(media.format.toUpperCase()))) {
        continue;
      }

      if (!wantedGenres.length) {
        collected.push(media);
        if (collected.length >= limit) break;
        continue;
      }

      const mediaGenres = media.genres ?? [];
      const matches =
        mode === "AND"
          ? wantedGenres.every((g) => mediaGenres.includes(g))
          : wantedGenres.some((g) => mediaGenres.includes(g));

      if (matches) {
        collected.push(media);
        if (collected.length >= limit) break;
      }
    }
  }

  // Sort by averageScore descending (nulls treated as -1 to place at the end)
  collected.sort((a, b) => (b.averageScore ?? -1) - (a.averageScore ?? -1));
  return collected.slice(0, limit);
}

export function isRecentlyCompletedForNotification(media: {
  status?: string | null;
  format?: string | null;
  endDate?: AniListFuzzyDate | null;
}): boolean {
  if (media.status !== "FINISHED") return false;
  if (!media.format || !["TV", "ONA", "OVA"].includes(media.format)) return false;
  const endDateUtcMs = fuzzyDateToUtcMs(media.endDate);
  if (!endDateUtcMs) return false;
  return isWithinCompletionWindow(endDateUtcMs, nowUtcMs());
}

export async function fetchAnimeInNotificationWindow(): Promise<AniListMedia[]> {
  // Grab a small recent slice; the completion window is within ~1.5 days of endDate.
  const now = new Date(nowUtcMs());
  const endDateGreater = dateToFuzzyIntUtc(subtractDaysUtc(now, 4));

  const results: AniListMedia[] = [];
  let page = 1;
  let hasNextPage = true;

  while (hasNextPage && page <= 4 && results.length < 50) {
    const res = await fetchRecentlyFinishedAnime({ endDateGreater, page, perPage: 50 });
    hasNextPage = res.hasNextPage;
    page += 1;
    for (const media of res.media) {
      if (isRecentlyCompletedForNotification(media)) results.push(media);
    }
  }

  return results;
}
