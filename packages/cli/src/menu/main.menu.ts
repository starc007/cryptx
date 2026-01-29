import { select } from "@inquirer/prompts";
import chalk from "chalk";
import { showWalletMenu } from "./wallet.menu.js";

export async function showMainMenu(): Promise<void> {
  const choice = await select({
    message: chalk.cyan.bold("🚀 CryptX Main Menu"),
    choices: [
      {
        name: chalk.white("💰 Wallet"),
        value: "wallet",
        description: chalk.gray("Manage your wallets"),
      },
      {
        name: chalk.white("🔧 Onboard"),
        value: "onboard",
        description: chalk.gray("Configure RPC endpoints"),
      },
      {
        name: chalk.white("📄 Transaction"),
        value: "tx",
        description: chalk.gray("Explain transactions"),
      },
      {
        name: chalk.white("🔄 Swap"),
        value: "swap",
        description: chalk.gray("Swap tokens"),
      },
      {
        name: chalk.white("📤 Transfer"),
        value: "transfer",
        description: chalk.gray("Transfer tokens"),
      },
      {
        name: chalk.white("❌ Exit"),
        value: "exit",
        description: chalk.gray("Exit CryptX CLI"),
      },
    ],
  });

  switch (choice) {
    case "wallet":
      await showWalletMenu();
      await showMainMenu(); // Return to main menu after wallet menu
      break;
    case "onboard":
      // Import and run onboard
      const { handleOnboard } = await import("../commands/onboard.handlers.js");
      await handleOnboard();
      console.log(); // Blank line
      await showMainMenu();
      break;
    case "tx":
      // Import and run tx
      const { handleTx } = await import("../commands/tx.handlers.js");
      await handleTx();
      console.log(); // Blank line
      await showMainMenu();
      break;
    case "swap":
      // Import and run swap
      const { handleSwap } = await import("../commands/swap.handlers.js");
      await handleSwap();
      console.log(); // Blank line
      await showMainMenu();
      break;
    case "transfer":
      // Import and run transfer
      const { handleTransfer } = await import(
        "../commands/transfer.handlers.js"
      );
      await handleTransfer();
      console.log(); // Blank line
      await showMainMenu();
      break;
    case "exit":
      console.log(chalk.gray("\nGoodbye! 👋\n"));
      process.exit(0);
      break;
  }
}
