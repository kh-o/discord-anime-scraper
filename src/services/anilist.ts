import { AniListFuzzyDate } from "../utils/time";

const ANILIST_ENDPOINT = "https://graphql.anilist.co";

export type AniListMediaFormat = "TV" | "ONA" | "OVA";
export type AniListMediaStatus = "FINISHED" | string;

export type AniListMedia = {
  id: number;
  title: { romaji?: string | null; english?: string | null };
  description?: string | null;
  genres: string[];
  status?: AniListMediaStatus | null;
  episodes?: number | null;
  averageScore?: number | null;
  format?: AniListMediaFormat | null;
  endDate?: AniListFuzzyDate | null;
  coverImage?: { large?: string | null } | null;
  siteUrl?: string | null;
};

type GraphQlResponse<T> = { data?: T; errors?: Array<{ message: string }> };

async function anilistRequest<TData, TVars extends Record<string, unknown>>(
  query: string,
  variables: TVars,
): Promise<TData> {
  const res = await fetch(ANILIST_ENDPOINT, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      accept: "application/json",
    },
    body: JSON.stringify({ query, variables }),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`AniList HTTP ${res.status}: ${text.slice(0, 200)}`);
  }

  const json = (await res.json()) as GraphQlResponse<TData>;
  if (json.errors?.length) throw new Error(`AniList GraphQL error: ${json.errors[0]?.message ?? "unknown"}`);
  if (!json.data) throw new Error("AniList GraphQL: missing data");
  return json.data;
}

const MEDIA_FIELDS = `
  id
  title { romaji english }
  description(asHtml: true)
  genres
  status
  episodes
  averageScore
  format
  endDate { year month day }
  coverImage { large }
  siteUrl
`;

export async function searchAnimeByTitle(title: string): Promise<AniListMedia | null> {
  const query = `
    query ($search: String!) {
      Page(perPage: 1) {
        media(search: $search, type: ANIME, format_in: [TV, ONA, OVA]) {
          ${MEDIA_FIELDS}
        }
      }
    }
  `;

  const data = await anilistRequest<{ Page: { media: AniListMedia[] } }, { search: string }>(query, {
    search: title,
  });
  return data.Page.media[0] ?? null;
}

export async function fetchRecentlyFinishedAnime(options: {
  endDateGreater?: number;
  endDateLesser?: number;
  page?: number;
  perPage?: number;
}): Promise<{ media: AniListMedia[]; hasNextPage: boolean }> {
  const query = `
    query ($page: Int!, $perPage: Int!, $endDateGreater: FuzzyDateInt, $endDateLesser: FuzzyDateInt) {
      Page(page: $page, perPage: $perPage) {
        pageInfo { hasNextPage }
        media(
          type: ANIME,
          status: FINISHED,
          format_in: [TV, ONA, OVA],
          endDate_greater: $endDateGreater,
          endDate_lesser: $endDateLesser,
          sort: END_DATE_DESC
        ) {
          ${MEDIA_FIELDS}
        }
      }
    }
  `;

  const data = await anilistRequest<
    { Page: { pageInfo: { hasNextPage: boolean }; media: AniListMedia[] } },
    { page: number; perPage: number; endDateGreater?: number; endDateLesser?: number }
  >(query, {
    page: options.page ?? 1,
    perPage: options.perPage ?? 25,
    endDateGreater: options.endDateGreater,
    endDateLesser: options.endDateLesser,
  });

  return { media: data.Page.media, hasNextPage: data.Page.pageInfo.hasNextPage };
}

