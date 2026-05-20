import { SlashCommandBuilder } from "discord.js";
import type { Command } from "./command";
import { getAnimeByTitle } from "../services/animeService";
import { buildAnimeDetailEmbed } from "../services/discordService";

export const animeCommand: Command = {
  data: new SlashCommandBuilder()
    .setName("anime")
    .setDescription("Search AniList for an anime by title.")
    .addStringOption((opt) => opt.setName("title").setDescription("Anime title").setRequired(true)),
  async execute(interaction) {
    const title = interaction.options.getString("title", true).trim();
    if (!title) {
      await interaction.reply({ content: "Please provide a title.", ephemeral: true });
      return;
    }

    await interaction.deferReply();
    const media = await getAnimeByTitle(title).catch(() => null);
    if (!media) {
      await interaction.editReply({ content: "No results found on AniList (TV/ONA/OVA only)." });
      return;
    }

    const embed = buildAnimeDetailEmbed(media);
    await interaction.editReply({ embeds: [embed] });
  },
};

