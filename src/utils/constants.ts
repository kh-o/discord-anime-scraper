export type CountryCode = "JP" | "KR" | "CN" | "US";

export const COUNTRY_MAP: Record<CountryCode, string> = {
  JP: "Japan",
  KR: "South Korea",
  CN: "China",
  US: "USA",
};

export const COUNTRY_OPTIONS = Object.entries(COUNTRY_MAP).map(([code, name]) => ({
  name,
  value: code as CountryCode,
}));

export type MediaFormat = "TV" | "MOVIE" | "SPECIAL" | "OVA" | "ONA" | "MUSIC";

export const MEDIA_FORMATS: MediaFormat[] = ["TV", "MOVIE", "SPECIAL", "OVA", "ONA", "MUSIC"];

export const MEDIA_FORMAT_OPTIONS = MEDIA_FORMATS.map((format) => ({
  name: format,
  value: format,
}));

export const ANILIST_ENDPOINT = "https://graphql.anilist.co";

export const MEDIA_FIELDS = `
  id
  title { romaji english }
  description(asHtml: true)
  genres
  countryOfOrigin
  status
  episodes
  averageScore
  popularity
  format
  endDate { year month day }
  coverImage { large }
  siteUrl
`;
