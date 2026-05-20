import cron from "node-cron";
import type { Client } from "discord.js";
import { fetchAnimeInNotificationWindow } from "../services/animeService";
import { getPrisma } from "../db/prisma";
import { sendCompletionToAllGuilds } from "../services/discordService";

async function runCompletionScan(client: Client): Promise<void> {
  const prisma = getPrisma();
  const candidates = await fetchAnimeInNotificationWindow();
  if (!candidates.length) return;

  for (const media of candidates) {
    try {
      await prisma.announcedAnime.create({ data: { anilistId: media.id } });
    } catch {
      continue; // already announced
    }
    await sendCompletionToAllGuilds(client, media);
  }
}

export function startScheduler(client: Client): void {
  // Every 12 hours, in UTC.
  cron.schedule(
    "0 */12 * * *",
    () => {
      void runCompletionScan(client);
    },
    { timezone: "UTC" },
  );

  // Also run once on startup (non-blocking) after the client is ready.
  setTimeout(() => void runCompletionScan(client), 5_000);
}

