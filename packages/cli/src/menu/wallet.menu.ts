import { select } from "@inquirer/prompts";
import chalk from "chalk";

export async function showWalletMenu(): Promise<void> {
  const choice = await select({
    message: chalk.cyan.bold("💰 Wallet Management"),
    choices: [
      {
        name: `${chalk.green("●")} ${chalk.white.bold(
          "Create Wallet"
        )} ${chalk.gray("→ Generate new wallet with mnemonic")}`,
        value: "create",
      },
      {
        name: `${chalk.blue("●")} ${chalk.white.bold(
          "Import Wallet"
        )} ${chalk.gray("→ From mnemonic or private key")}`,
        value: "import",
      },
      {
        name: `${chalk.yellow("●")} ${chalk.white.bold(
          "List Wallets"
        )} ${chalk.gray("→ View all your wallets")}`,
        value: "list",
      },
      {
        name: `${chalk.magenta("●")} ${chalk.white.bold(
          "Show Addresses"
        )} ${chalk.gray("→ Display addresses for all chains")}`,
        value: "address",
      },
      {
        name: `${chalk.cyan("●")} ${chalk.white.bold(
          "Show Balances"
        )} ${chalk.gray("→ View balances across chains")}`,
        value: "balances",
      },
      {
        name: `${chalk.green("●")} ${chalk.white.bold(
          "Set Active Wallet"
        )} ${chalk.gray("→ Change active wallet")}`,
        value: "use",
      },
      {
        name: `${chalk.gray("◀")} ${chalk.gray("Back")} ${chalk.gray(
          "→ Return to main menu"
        )}`,
        value: "back",
      },
    ],
  });

  if (choice === "back") return;

  const {
    handleCreateWallet,
    handleImportWallet,
    handleListWallets,
    handleShowAddresses,
    handleShowBalances,
    handleSetActiveWallet,
  } = await import("../commands/wallet.handlers.js");

  switch (choice) {
    case "create":
      await handleCreateWallet();
      break;
    case "import":
      await handleImportWallet();
      break;
    case "list":
      await handleListWallets();
      // After listing, return to wallet menu (handleListWallets returns when user selects back)
      break;
    case "address":
      await handleShowAddresses();
      break;
    case "balances":
      await handleShowBalances();
      break;
    case "use":
      await handleSetActiveWallet();
      break;
  }

  // Return to menu after action (unless user chose back)
  console.log(); // Blank line
  await showWalletMenu();
}
