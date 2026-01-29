import { select } from "@inquirer/prompts";
import chalk from "chalk";
import { WalletService } from "@cryptx/core";
import { input, confirm } from "@inquirer/prompts";
import ora from "ora";

const walletService = new WalletService();

export async function showWalletDetailMenu(walletId: string): Promise<void> {
  try {
    const wallet = await walletService.getWallet(walletId);
    const activeWalletId = await walletService.getActiveWalletId();
    const isActive = wallet.id === activeWalletId;

    const choice = await select({
      message: chalk.cyan.bold(`🔍 Wallet: ${chalk.white.bold(wallet.name)}`),
      choices: [
        {
          name: `${chalk.green("●")} ${chalk.white.bold(
            "Make Active"
          )} ${chalk.gray("→ Set as active wallet")}`,
          value: "activate",
          disabled: isActive ? "Already active" : false,
        },
        {
          name: `${chalk.yellow("●")} ${chalk.white.bold(
            "Update Name"
          )} ${chalk.gray("→ Change wallet name")}`,
          value: "rename",
        },
        {
          name: `${chalk.red("●")} ${chalk.white.bold(
            "Delete Wallet"
          )} ${chalk.gray("→ Permanently delete this wallet")}`,
          value: "delete",
        },
        {
          name: `${chalk.gray("◀")} ${chalk.gray("Back")} ${chalk.gray(
            "→ Return to wallet list"
          )}`,
          value: "back",
        },
      ],
    });

    if (choice === "back") {
      return;
    }

    switch (choice) {
      case "activate":
        const spinner1 = ora("Setting active wallet...").start();
        await walletService.setActiveWallet(walletId);
        spinner1.succeed(`Active wallet set to: ${wallet.name}`);
        console.log(chalk.gray(`Wallet ID: ${walletId}`));
        console.log(); // Blank line
        // Return to detail menu
        await showWalletDetailMenu(walletId);
        break;

      case "rename":
        const newName = await input({
          message: "Enter new wallet name:",
          default: wallet.name,
          validate: (value) => value.length > 0 || "Name cannot be empty",
        });

        // TODO: Implement wallet name update in WalletService
        console.log(
          chalk.yellow(
            `Wallet name update not yet implemented. Would update to: ${newName}`
          )
        );
        console.log(); // Blank line
        // Return to detail menu
        await showWalletDetailMenu(walletId);
        break;

      case "delete":
        const confirmed = await confirm({
          message: chalk.red.bold(
            `⚠️  Are you sure you want to delete "${wallet.name}"? This cannot be undone!`
          ),
          default: false,
        });

        if (confirmed) {
          // TODO: Implement wallet deletion in WalletService
          console.log(chalk.yellow(`Wallet deletion not yet implemented`));
        } else {
          console.log(chalk.gray("Deletion cancelled"));
        }
        console.log(); // Blank line
        // Return to detail menu
        await showWalletDetailMenu(walletId);
        break;
    }
  } catch (error) {
    console.error(
      chalk.red(
        `Error: ${error instanceof Error ? error.message : String(error)}`
      )
    );
  }
}
