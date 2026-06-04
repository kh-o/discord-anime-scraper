import {
  Client,
  EmbedBuilder,
  ChannelType,
  type APIEmbedField,
  type GuildTextBasedChannel,
} from "discord.js";
import { AniListMedia } from "./anilist";
import { stripHtmlToText, truncateText } from "../utils/text";
import { formatUtcDate } from "../utils/time";
import { getPrisma } from "../db/prisma";

function pickTitle(media: AniListMedia): string {
  const romaji = media.title?.romaji?.trim();
  const english = media.title?.english?.trim();
  if (romaji && english && romaji.toLowerCase() !== english.toLowerCase()) return `${romaji} / ${english}`;
  return romaji ?? english ?? `AniList #${media.id}`;
}

function animeUrl(media: AniListMedia): string {
  return media.siteUrl ?? `https://anilist.co/anime/${media.id}`;
}

function toEmbedFieldsForMedia(media: AniListMedia): APIEmbedField[] {
  const genres = media.genres?.length ? media.genres.join(", ") : "Unknown";
  const episodes = media.episodes ?? "Unknown";
  const score = media.averageScore ?? "Unknown";
  const endDate = formatUtcDate(media.endDate);
  return [
    { name: "Genres", value: genres, inline: false },
    { name: "Episodes", value: String(episodes), inline: true },
    { name: "Score", value: String(score), inline: true },
    { name: "End Date", value: endDate, inline: true },
  ];
}

export function buildAnimeDetailEmbed(media: AniListMedia): EmbedBuilder {
  const title = pickTitle(media);
  const description = truncateText(stripHtmlToText(media.description), 400);
  const embed = new EmbedBuilder()
    .setTitle(title)
    .setURL(animeUrl(media))
    .setDescription(description || "No description available.")
    .addFields(
      { name: "Genres", value: media.genres?.length ? media.genres.join(", ") : "Unknown", inline: false },
      { name: "Format", value: media.format ?? "Unknown", inline: true },
      { name: "Status", value: media.status ?? "Unknown", inline: true },
      { name: "Episodes", value: String(media.episodes ?? "Unknown"), inline: true },
      { name: "Average Score", value: String(media.averageScore ?? "Unknown"), inline: true },
      { name: "Popularity", value: media.popularity ? media.popularity.toLocaleString() : "Unknown", inline: true },
    );
  const cover = media.coverImage?.large ?? null;
  if (cover) embed.setThumbnail(cover);
  embed.setFooter({ text: `AniList • ${animeUrl(media)}` });
  return embed;
}

export function buildCompletionNotificationEmbed(media: AniListMedia): EmbedBuilder {
  const title = pickTitle(media);
  const description = truncateText(stripHtmlToText(media.description), 350);
  const embed = new EmbedBuilder()
    .setTitle(`🎉 ${title} has finished airing!`)
    .setURL(animeUrl(media))
    .setDescription(description || "No synopsis available.")
    .addFields(...toEmbedFieldsForMedia(media))
    .setFooter({ text: `AniList • ${animeUrl(media)}` });
  const cover = media.coverImage?.large ?? null;
  if (cover) embed.setImage(cover);
  return embed;
}

async function fetchSendableChannel(client: Client, channelId: string): Promise<GuildTextBasedChannel | null> {
  const channel = await client.channels.fetch(channelId).catch(() => null);
  if (!channel) return null;
  if (channel.type === ChannelType.DM) return null;
  if (!channel.isTextBased()) return null;
  if (!("isSendable" in channel) || !channel.isSendable()) return null;
  return channel as GuildTextBasedChannel;
}

export async function sendCompletionToAllGuilds(client: Client, media: AniListMedia): Promise<number> {
  const prisma = getPrisma();
  const configs = await prisma.guildConfig.findMany();
  if (!configs.length) return 0;

  const embed = buildCompletionNotificationEmbed(media);
  let sent = 0;

  for (const cfg of configs) {
    const channel = await fetchSendableChannel(client, cfg.channelId);
    if (!channel) continue;
    await channel.send({ embeds: [embed] }).catch(() => null);
    sent += 1;
  }

  return sent;
}
