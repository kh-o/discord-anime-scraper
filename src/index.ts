import "dotenv/config";
import { Client, GatewayIntentBits, InteractionType } from "discord.js";
import { commands } from "./commands";
import { startScheduler } from "./jobs/scheduler";
import { getPrisma } from "./db/prisma";

function requiredEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing env var: ${name}`);
  return value;
}

async function main(): Promise<void> {
  requiredEnv("DISCORD_TOKEN");
  requiredEnv("DATABASE_URL");

  // Initialize Prisma early to fail fast on bad DATABASE_URL.
  const prisma = getPrisma();
  await prisma.$connect();

  const client = new Client({ intents: [GatewayIntentBits.Guilds] });

  client.on("ready", () => {
    startScheduler(client);
  });

  client.on("interactionCreate", async (interaction) => {
    if (interaction.type !== InteractionType.ApplicationCommand) return;
    if (!interaction.isChatInputCommand()) return;

    const command = commands.find((c) => c.data.name === interaction.commandName);
    if (!command) {
      await interaction.reply({ content: "Unknown command.", ephemeral: true }).catch(() => null);
      return;
    }

    try {
      await command.execute(interaction);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unknown error";
      if (interaction.deferred || interaction.replied) {
        await interaction.editReply({ content: `Error: ${message}` }).catch(() => null);
      } else {
        await interaction.reply({ content: `Error: ${message}`, ephemeral: true }).catch(() => null);
      }
    }
  });

  const token = requiredEnv("DISCORD_TOKEN");
  await client.login(token);

  const shutdown = async () => {
    await prisma.$disconnect().catch(() => null);
    client.destroy();
    process.exit(0);
  };
  process.on("SIGINT", () => void shutdown());
  process.on("SIGTERM", () => void shutdown());
}

void main().catch((err) => {
  console.error(err);
  process.exit(1);
});
