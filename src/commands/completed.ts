import { SlashCommandBuilder } from "discord.js";
import type { Command } from "./command";
import { listCompletedAnimeWithinDays, type GenreMode } from "../services/animeService";
import { formatUtcDate } from "../utils/time";
import { COUNTRY_MAP, COUNTRY_OPTIONS, MEDIA_FORMAT_OPTIONS, type CountryCode } from "../utils/constants";

export const completedCommand: Command = {
  data: new SlashCommandBuilder()
    .setName("completed")
    .setDescription("List anime completed within the last X days (TV/ONA/OVA).")
    .addIntegerOption((opt) =>
      opt.setName("days").setDescription("Lookback window in days").setRequired(true).setMinValue(1).setMaxValue(365),
    )
    .addStringOption((opt) =>
      opt
        .setName("genres")
        .setDescription("Comma-separated genres (optional)")
        .setRequired(false),
    )
    .addStringOption((opt) =>
      opt
        .setName("country")
        .setDescription("Filter by country of origin")
        .setRequired(false)
        .addChoices(...COUNTRY_OPTIONS),
    )
    .addStringOption((opt) =>
      opt
        .setName("mode")
        .setDescription("Genre filter mode")
        .setRequired(false)
        .addChoices({ name: "OR", value: "OR" }, { name: "AND", value: "AND" }),
    )
    .addStringOption((opt) =>
      opt
        .setName("format")
        .setDescription("Filter by media format")
        .setRequired(false)
        .addChoices(...MEDIA_FORMAT_OPTIONS),
    ),

  async execute(interaction) {
    const days = interaction.options.getInteger("days", true);
    const genresRaw = interaction.options.getString("genres")?.trim() ?? "";
    const countryRaw = interaction.options.getString("country")?.trim() ?? "";
    const mode = (interaction.options.getString("mode")?.toUpperCase() as GenreMode | undefined) ?? "OR";
    const formatRaw = interaction.options.getString("format")?.trim() ?? "";
    
    const genres = genresRaw
      ? genresRaw
          .split(",")
          .map((g) => g.trim())
          .filter(Boolean)
      : undefined;

    const formats = formatRaw
      ? formatRaw
          .split(",")
          .map((f) => f.trim().toUpperCase())
          .filter(Boolean)
      : undefined;

    const countries: CountryCode[] = countryRaw ? ([countryRaw] as CountryCode[]) : [];

    await interaction.deferReply();
    const media = await listCompletedAnimeWithinDays({
      days,
      genres,
      formats,
      countries: countries.length ? countries : undefined,
      mode,
      limit: 15,
    }).catch(() => []);

    if (!media.length) {
      await interaction.editReply({ content: "No completed anime found for that window." });
      return;
    }

      const lines = media.slice(0, 15).map((m, idx) => {
        const title = m.title.english ?? m.title.romaji ?? `AniList #${m.id}`;
        const url = m.siteUrl ?? `https://anilist.co/anime/${m.id}`;
        const score = m.averageScore ?? "N/A";
        const genres = m.genres?.join(", ") ?? "Unknown genres";
        return `${idx + 1}. [${title}](${url}) | Genre: ${genres} | Score: ${score}`;
      });

    let heading = "";
    if (genres?.length || countries.length || formats?.length) {
      const parts: string[] = [];
      if (genres?.length) parts.push(`Genres (${mode}): ${genres.join(", ")}`);
      if (formats?.length) parts.push(`Format: ${formats.join(", ")}`);
      if (countries.length) {
        const countryNames = countries.map((c) => COUNTRY_MAP[c]).join(", ");
        parts.push(`Country: ${countryNames}`);
      }
      heading = parts.join(" | ");
    } else {
      heading = "No filters applied";
    }

    await interaction.editReply({
      embeds: [
        {
          title: `Recently completed anime (last ${days} days)`,
          description: `${heading}\n\n${lines.join("\n")}`,
        },
      ],
    });
  },
};
