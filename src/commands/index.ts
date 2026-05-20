import type { Command } from "./command";
import { setupCommand } from "./setup";
import { animeCommand } from "./anime";
import { completedCommand } from "./completed";

export const commands: Command[] = [setupCommand, animeCommand, completedCommand];

