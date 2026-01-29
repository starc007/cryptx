import * as readline from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";
import chalk from "chalk";
import { showWelcome } from "./output/welcome.js";

/**
 * Interactive REPL for CryptX CLI
 */
export async function startRepl(): Promise<void> {
  // Show welcome screen
  showWelcome();

  // Create readline interface
  const rl = readline.createInterface({
    input,
    output,
  });

  // Handle Ctrl+C
  rl.on("SIGINT", () => {
    console.log(chalk.gray("\n\nGoodbye! 👋\n"));
    rl.close();
    process.exit(0);
  });

  // Main command loop
  const promptUser = async (): Promise<void> => {
    try {
      const userInput = await rl.question(chalk.cyan("cryptx> "));
      const trimmed = userInput.trim();

      // Skip empty input
      if (!trimmed) {
        return promptUser();
      }

      // Handle commands that start with /
      let command = trimmed;
      if (trimmed.startsWith("/")) {
        command = trimmed.slice(1); // Remove leading /
      }

      // Parse command
      const [cmd, ...args] = command.split(/\s+/);

      // Route commands
      switch (cmd.toLowerCase()) {
        case "wallet":
          // Show wallet menu
          const { showWalletMenu } = await import("./menu/wallet.menu.js");
          await showWalletMenu();
          break;

        case "onboard":
          // Run onboard
          const { handleOnboard } = await import(
            "./commands/onboard.handlers.js"
          );
          await handleOnboard();
          break;

        case "tx":
          // Run tx (with hash argument)
          const { handleTx } = await import("./commands/tx.handlers.js");
          await handleTx(args[0]);
          break;

        case "swap":
          // Run swap
          const { handleSwap } = await import("./commands/swap.handlers.js");
          await handleSwap();
          break;

        case "transfer":
          // Run transfer
          const { handleTransfer } = await import(
            "./commands/transfer.handlers.js"
          );
          await handleTransfer();
          break;

        case "exit":
        case "quit":
          console.log(chalk.gray("\nGoodbye! 👋\n"));
          rl.close();
          process.exit(0);
          return;

        case "help":
          console.log(chalk.cyan("\nAvailable commands:"));
          console.log(
            chalk.white("  /wallet     - Manage wallets (interactive menu)")
          );
          console.log(chalk.white("  /onboard    - Configure RPC endpoints"));
          console.log(chalk.white("  /tx <hash>  - Explain a transaction"));
          console.log(chalk.white("  /swap       - Swap tokens"));
          console.log(chalk.white("  /transfer   - Transfer tokens"));
          console.log(chalk.white("  /exit       - Exit the CLI"));
          console.log(chalk.white("  /help       - Show this help\n"));
          break;

        default:
          console.error(chalk.red(`\n✗ Unknown command: ${cmd}`));
          console.log(chalk.gray("Type '/help' to see available commands.\n"));
      }

      // Continue prompting
      return promptUser();
    } catch (error) {
      if (error instanceof Error) {
        console.error(chalk.red(`\n✗ Error: ${error.message}\n`));
      } else {
        console.error(chalk.red(`\n✗ Unexpected error: ${String(error)}\n`));
      }
      return promptUser();
    }
  };

  // Start the prompt loop
  await promptUser();
}
