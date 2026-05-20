import { SlashCommandBuilder } from "discord.js";
import type { Command } from "./command";
import { listCompletedAnimeWithinDays, type GenreMode } from "../services/animeService";
import { formatUtcDate } from "../utils/time";

export const completedCommand: Command = {
  data: new SlashCommandBuilder()
    .setName("completed")
    .setDescription("List anime completed within the last X days (TV/ONA/OVA).")
    .addIntegerOption((opt) =>
      opt.setName("days").setDescription("Lookback window in days").setRequired(true).setMinValue(1).setMaxValue(365),
    )
    .addStringOption((opt) =>
      opt.setName("genres").setDescription("Comma-separated genres (optional)").setRequired(false),
    )
    .addStringOption((opt) =>
      opt
        .setName("mode")
        .setDescription("Genre filter mode")
        .setRequired(false)
        .addChoices({ name: "OR", value: "OR" }, { name: "AND", value: "AND" }),
    ),
  async execute(interaction) {
    const days = interaction.options.getInteger("days", true);
    const genresRaw = interaction.options.getString("genres")?.trim() ?? "";
    const mode = (interaction.options.getString("mode")?.toUpperCase() as GenreMode | undefined) ?? "OR";
    const genres = genresRaw
      ? genresRaw
          .split(",")
          .map((g) => g.trim())
          .filter(Boolean)
      : undefined;

    await interaction.deferReply();
    const media = await listCompletedAnimeWithinDays({ days, genres, mode, limit: 15 }).catch(() => []);
    if (!media.length) {
      await interaction.editReply({ content: "No completed anime found for that window." });
      return;
    }

    const lines = media.slice(0, 15).map((m, idx) => {
      const title = m.title.romaji ?? m.title.english ?? `AniList #${m.id}`;
      const url = m.siteUrl ?? `https://anilist.co/anime/${m.id}`;
      const endDate = formatUtcDate(m.endDate);
      return `${idx + 1}. [${title}](${url}) — ${endDate}`;
    });

    const heading = genres?.length ? `Genres (${mode}): ${genres.join(", ")}` : "No genre filter";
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

