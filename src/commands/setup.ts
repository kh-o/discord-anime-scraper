import { SlashCommandBuilder, PermissionFlagsBits, ChannelType } from "discord.js";
import type { Command } from "./command";
import { getPrisma } from "../db/prisma";

export const setupCommand: Command = {
  data: new SlashCommandBuilder()
    .setName("setup")
    .setDescription("Configure the channel where anime completion notifications will be sent.")
    .addChannelOption((opt) =>
      opt
        .setName("channel")
        .setDescription("Target channel for notifications")
        .setRequired(true)
        .addChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement),
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),
  async execute(interaction) {
    if (!interaction.inGuild() || !interaction.guildId) {
      await interaction.reply({ content: "This command can only be used in a server.", ephemeral: true });
      return;
    }
    if (!interaction.memberPermissions?.has(PermissionFlagsBits.Administrator)) {
      await interaction.reply({ content: "Administrator permission required.", ephemeral: true });
      return;
    }

    const channel = interaction.options.getChannel("channel", true);
    if (!channel || !("id" in channel)) {
      await interaction.reply({ content: "Invalid channel.", ephemeral: true });
      return;
    }

    const prisma = getPrisma();
    await prisma.guildConfig.upsert({
      where: { guildId: interaction.guildId },
      update: { channelId: channel.id },
      create: { guildId: interaction.guildId, channelId: channel.id },
    });

    await interaction.reply({ content: `Saved notification channel: <#${channel.id}>`, ephemeral: true });
  },
};

