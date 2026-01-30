import chalk from "chalk";
import { showWelcome } from "./output/welcome.js";
import { showMainMenu } from "./menu/main.menu.js";

/**
 * Start interactive CLI. Arrow keys to select; no typed commands.
 */
export async function startRepl(): Promise<void> {
  showWelcome();
  process.on("SIGINT", () => {
    console.log(chalk.gray("\nGoodbye! 👋\n"));
    process.exit(0);
  });
  await showMainMenu();
}
