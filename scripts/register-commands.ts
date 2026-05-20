import "dotenv/config";
import { REST, Routes } from "discord.js";
import { commands } from "../src/commands";

function requiredEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing env var: ${name}`);
  return value;
}

async function main(): Promise<void> {
  const token = requiredEnv("DISCORD_TOKEN");
  const clientId = requiredEnv("CLIENT_ID");
  const guildId = process.env["GUILD_ID"];

  const rest = new REST({ version: "10" }).setToken(token);
  const body = commands.map((c) => c.data.toJSON());

  if (guildId) {
    await rest.put(Routes.applicationGuildCommands(clientId, guildId), { body });
    console.log(`Registered ${body.length} commands for guild ${guildId}.`);
  } else {
    await rest.put(Routes.applicationCommands(clientId), { body });
    console.log(`Registered ${body.length} global commands.`);
  }
}

void main().catch((err) => {
  console.error(err);
  process.exit(1);
});
