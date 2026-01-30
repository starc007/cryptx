import { select } from "@inquirer/prompts";
import chalk from "chalk";
import {
  WalletService,
  SUPPORTED_CHAINS,
  CHAIN_DISPLAY_NAMES,
} from "@cryptx/core";
import { input, confirm, password as passwordPrompt } from "@inquirer/prompts";
import ora from "ora";
import { copyToClipboard } from "../output/clipboard.js";

const walletService = new WalletService();
const chainNames = CHAIN_DISPLAY_NAMES as Record<string, string>;

function printAddresses(addresses: Record<string, string>): void {
  console.log(chalk.cyan.bold("\n📍 Wallet Addresses\n"));
  for (const chain of SUPPORTED_CHAINS) {
    const address = addresses[chain] ?? "—";
    const label = chainNames[chain] || chain;
    console.log(chalk.gray(`${label.padEnd(18)}`) + " " + chalk.white(address));
  }
  console.log();
}

export async function showWalletDetailMenu(walletId: string): Promise<void> {
  try {
    const wallet = await walletService.getWallet(walletId);
    const activeWalletId = await walletService.getActiveWalletId();
    const isActive = wallet.id === activeWalletId;

    // Show cached addresses upfront (no password) when available
    const cachedAddresses =
      await walletService.getAddressesForDisplay(walletId);
    if (cachedAddresses) {
      printAddresses(cachedAddresses);
    }

    const choice = await select({
      message: chalk.cyan.bold(`🔍 Wallet: ${chalk.white.bold(wallet.name)}`),
      choices: [
        {
          name: `${chalk.cyan("●")} ${chalk.white.bold(
            "Show Address"
          )} ${chalk.gray("→ View address & copy to clipboard")}`,
          value: "address",
        },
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
      case "address": {
        let addresses: Record<string, string> | null =
          await walletService.getAddressesForDisplay(walletId);

        if (!addresses) {
          const spinner = ora("Deriving addresses...").start();
          try {
            addresses = await walletService.deriveAndCacheAddresses(walletId);
          } catch (err) {
            const msg = err instanceof Error ? err.message : String(err);
            if (msg.includes("password")) {
              spinner.stop();
              const password = await passwordPrompt({
                message: "Enter wallet password (encrypted wallet):",
                mask: true,
              });
              spinner.start();
              addresses = await walletService.deriveAndCacheAddresses(
                walletId,
                password
              );
            } else throw err;
          }
          spinner.succeed("Addresses derived and cached");
        }

        const addrs = addresses;
        if (!addrs) break;
        printAddresses(addrs);
        const addressList: { chain: string; address: string }[] = [];
        for (const chain of SUPPORTED_CHAINS) {
          addressList.push({ chain, address: addrs[chain] ?? "" });
        }
        const validAddresses = addressList.filter((a) => a.address);
        if (validAddresses.length > 0) {
          const copyChoices = [
            ...validAddresses.map((a) => ({
              name: `${chainNames[a.chain] || a.chain}: ${a.address.slice(0, 20)}...`,
              value: a.address,
            })),
            {
              name: chalk.gray("Skip — don't copy"),
              value: "__skip__",
            },
          ];
          const toCopy = await select({
            message: "Copy an address to clipboard?",
            choices: copyChoices,
          });
          if (toCopy && toCopy !== "__skip__") {
            const ok = copyToClipboard(toCopy);
            if (ok) {
              console.log(chalk.green("✓ Copied to clipboard"));
            } else {
              console.log(
                chalk.yellow("Copy failed. Copy manually: ") + chalk.white(toCopy)
              );
            }
          }
        }
        console.log();
        await showWalletDetailMenu(walletId);
        break;
      }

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

      case "delete": {
        const confirmed = await confirm({
          message: chalk.red.bold(
            `⚠️  Are you sure you want to delete "${wallet.name}"? This cannot be undone!`
          ),
          default: false,
        });

        if (confirmed) {
          const spinner = ora("Deleting wallet...").start();
          await walletService.deleteWallet(walletId);
          spinner.succeed("Wallet deleted");
          console.log(chalk.green(`✓ "${wallet.name}" has been permanently deleted.`));
          if (isActive) {
            console.log(chalk.gray("Active wallet was cleared. Set another with List Wallets > Make Active."));
          }
          console.log();
          return; // Go back to list; do not re-open detail menu
        } else {
          console.log(chalk.gray("Deletion cancelled"));
          console.log();
          await showWalletDetailMenu(walletId);
        }
        break;
      }
    }
  } catch (error) {
    console.error(
      chalk.red(
        `Error: ${error instanceof Error ? error.message : String(error)}`
      )
    );
  }
}
