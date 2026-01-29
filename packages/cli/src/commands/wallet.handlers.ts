import { WalletService } from "@cryptx/core";
import {
  input,
  select,
  password as passwordPrompt,
  confirm,
} from "@inquirer/prompts";
import chalk from "chalk";
import { createTable } from "../output/table.js";
import ora from "ora";
import { SUPPORTED_CHAINS, CHAIN_DISPLAY_NAMES } from "@cryptx/core";

const walletService = new WalletService();

export async function handleCreateWallet(): Promise<void> {
  try {
    const name = await input({
      message: "Enter wallet name:",
      validate: (value) => value.length > 0 || "Name cannot be empty",
    });

    const walletPassword = await passwordPrompt({
      message: "Enter password to encrypt wallet:",
      mask: true,
      validate: (value) =>
        value.length >= 8 || "Password must be at least 8 characters",
    });

    const confirmPassword = await passwordPrompt({
      message: "Confirm password:",
      mask: true,
    });

    if (walletPassword !== confirmPassword) {
      console.error(chalk.red("Passwords do not match"));
      return;
    }

    const spinner = ora("Creating wallet...").start();
    const { walletId, mnemonic } = await walletService.createWallet(
      name,
      walletPassword
    );
    spinner.succeed("Wallet created successfully!");

    console.log(chalk.green.bold("\n✓ Wallet created successfully!"));
    console.log(
      chalk.yellow.bold("\n⚠️  IMPORTANT: Save your mnemonic phrase securely!")
    );
    console.log(chalk.yellow("   You will need it to recover your wallet.\n"));

    const mnemonicBox = chalk.bgBlack.cyan.bold(
      mnemonic
        .split(" ")
        .map((word, i) => `${(i + 1).toString().padStart(2, "0")}. ${word}`)
        .join("  ")
    );
    console.log(chalk.cyan.bold("Mnemonic phrase:"));
    console.log(mnemonicBox);
    console.log(chalk.gray(`\nWallet ID: ${walletId}`));
  } catch (error) {
    console.error(
      chalk.red(
        `Error: ${error instanceof Error ? error.message : String(error)}`
      )
    );
  }
}

export async function handleImportWallet(): Promise<void> {
  try {
    const name = await input({
      message: "Enter wallet name:",
      validate: (value) => value.length > 0 || "Name cannot be empty",
    });

    const importType = await select({
      message: "Import type:",
      choices: [
        { name: "Mnemonic phrase", value: "mnemonic" },
        { name: "Private key", value: "private-key" },
      ],
    });

    let walletId: string;

    if (importType === "mnemonic") {
      const mnemonic = await input({
        message: "Enter mnemonic phrase (12 or 24 words):",
        validate: (value) => {
          const words = value.trim().split(/\s+/);
          return (
            words.length === 12 ||
            words.length === 24 ||
            "Mnemonic must be 12 or 24 words"
          );
        },
      });

      const walletPassword = await passwordPrompt({
        message: "Enter password to encrypt wallet:",
        mask: true,
        validate: (value) =>
          value.length >= 8 || "Password must be at least 8 characters",
      });

      const spinner = ora("Importing wallet...").start();
      walletId = await walletService.importWalletFromMnemonic(
        name,
        mnemonic.trim(),
        walletPassword
      );
      spinner.succeed("Wallet imported");
    } else {
      const privateKey = await input({
        message: "Enter private key (without 0x prefix):",
        validate: (value) => {
          const key = value.trim().replace(/^0x/, "");
          return (
            /^[0-9a-fA-F]{64}$/.test(key) ||
            "Private key must be 64 hex characters"
          );
        },
      });

      const walletPassword = await passwordPrompt({
        message: "Enter password to encrypt wallet:",
        mask: true,
        validate: (value) =>
          value.length >= 8 || "Password must be at least 8 characters",
      });

      const spinner = ora("Importing wallet...").start();
      walletId = await walletService.importWalletFromPrivateKey(
        name,
        privateKey.trim(),
        walletPassword
      );
      spinner.succeed("Wallet imported");
    }

    console.log(chalk.green(`\n✓ Wallet imported successfully!`));
    console.log(chalk.gray(`Wallet ID: ${walletId}`));
  } catch (error) {
    console.error(
      chalk.red(
        `Error: ${error instanceof Error ? error.message : String(error)}`
      )
    );
  }
}

export async function handleListWallets(): Promise<void> {
  try {
    const wallets = await walletService.listWallets();
    const activeWalletId = await walletService.getActiveWalletId();

    if (!wallets || !Array.isArray(wallets) || wallets.length === 0) {
      console.log(
        chalk.yellow(
          "\nNo wallets found. Create one with: /wallet > Create Wallet\n"
        )
      );
      return;
    }

    // Filter and validate wallets
    const validWallets = wallets.filter(
      (w) =>
        w &&
        typeof w === "object" &&
        w.id &&
        typeof w.id === "string" &&
        w.name &&
        typeof w.name === "string"
    );

    if (validWallets.length === 0) {
      console.log(
        chalk.yellow(
          "\nNo valid wallets found. Create one with: /wallet > Create Wallet\n"
        )
      );
      return;
    }

    // Show interactive selection menu directly
    const { select } = await import("@inquirer/prompts");
    const walletChoices = validWallets.map((wallet) => {
      const isActive = wallet.id === activeWalletId;
      let date = "Unknown";
      if (wallet.createdAt && typeof wallet.createdAt === "number") {
        try {
          date = new Date(wallet.createdAt).toLocaleDateString();
        } catch {
          date = "Invalid Date";
        }
      }
      const walletIdStr = String(wallet.id);
      const walletId =
        walletIdStr.length >= 8 ? walletIdStr.slice(0, 8) + "..." : walletIdStr;

      return {
        name: `${
          isActive ? chalk.green("●") : chalk.gray("○")
        } ${chalk.white.bold(wallet.name)} ${
          isActive ? chalk.green("(Active)") : ""
        } ${chalk.gray(`- ${walletId}`)} ${chalk.gray(`(${date})`)}`,
        value: wallet.id,
      };
    });

    walletChoices.push({
      name: `${chalk.gray("◀")} ${chalk.gray("Back")} ${chalk.gray(
        "→ Return to wallet menu"
      )}`,
      value: "back",
    });

    const selectedWalletId = await select({
      message: chalk.cyan.bold("📁 Your Wallets"),
      choices: walletChoices,
    });

    if (selectedWalletId !== "back") {
      const { showWalletDetailMenu } = await import(
        "../menu/wallet-detail.menu.js"
      );
      await showWalletDetailMenu(selectedWalletId);
      // After detail menu, show wallet list again (user can navigate back)
      await handleListWallets();
    }
  } catch (error) {
    console.error(
      chalk.red(
        `Error: ${error instanceof Error ? error.message : String(error)}`
      )
    );
  }
}

export async function handleShowAddresses(): Promise<void> {
  try {
    const activeWalletId = await walletService.getActiveWalletId();
    if (!activeWalletId) {
      console.error(
        chalk.red("No active wallet. Set one with: Wallet > Set Active Wallet")
      );
      return;
    }

    const password = await passwordPrompt({
      message: "Enter wallet password:",
      mask: true,
    });

    const spinner = ora("Deriving addresses...").start();
    const table = createTable(["Chain", "Address"]);
    let addressCount = 0;

    for (const chain of SUPPORTED_CHAINS) {
      try {
        const address = await walletService.deriveAddress(
          activeWalletId,
          chain,
          password
        );

        // Convert to plain strings for table compatibility
        const chainName = CHAIN_DISPLAY_NAMES[chain] || chain;
        table.push([String(chainName), String(address || "N/A")]);
        addressCount++;
      } catch (error) {
        const chainName = CHAIN_DISPLAY_NAMES[chain] || chain;
        const errorMsg = error instanceof Error ? error.message : "Error";
        table.push([String(chainName), String(errorMsg)]);
      }
    }

    spinner.succeed("Addresses derived");

    if (addressCount > 0) {
      console.log(chalk.cyan.bold("\n📍 Wallet Addresses\n"));
      try {
        const tableOutput = table.toString();
        if (tableOutput && tableOutput.trim().length > 0) {
          console.log(tableOutput);
        }
      } catch (err) {
        console.error(
          chalk.red(
            `Error displaying table: ${
              err instanceof Error ? err.message : String(err)
            }`
          )
        );
        // Fallback: simple list
        for (const chain of SUPPORTED_CHAINS) {
          try {
            const address = await walletService.deriveAddress(
              activeWalletId,
              chain,
              password
            );
            console.log(
              `${chalk.cyan(
                CHAIN_DISPLAY_NAMES[chain] || chain
              )}: ${chalk.white(address)}`
            );
          } catch (error) {
            console.log(
              `${chalk.cyan(CHAIN_DISPLAY_NAMES[chain] || chain)}: ${chalk.red(
                error instanceof Error ? error.message : "Error"
              )}`
            );
          }
        }
      }
      console.log(); // Blank line
    } else {
      console.log(chalk.yellow("\nNo addresses could be derived\n"));
    }
  } catch (error) {
    console.error(
      chalk.red(
        `Error: ${error instanceof Error ? error.message : String(error)}`
      )
    );
  }
}

export async function handleShowBalances(): Promise<void> {
  // TODO: Implement balance fetching
  console.log(chalk.yellow("Balance fetching not yet implemented"));
}

export async function handleSetActiveWallet(): Promise<void> {
  try {
    const wallets = await walletService.listWallets();
    if (wallets.length === 0) {
      console.error(chalk.red("No wallets found"));
      return;
    }

    const walletChoice = await select({
      message: "Select wallet to activate:",
      choices: wallets.map((wallet) => ({
        name: wallet.name,
        value: wallet.id,
      })),
    });

    const spinner = ora("Setting active wallet...").start();
    await walletService.setActiveWallet(walletChoice);
    const wallet = await walletService.getWallet(walletChoice);
    spinner.succeed(`Active wallet set to: ${wallet.name}`);
    console.log(chalk.gray(`Wallet ID: ${walletChoice}`));
  } catch (error) {
    console.error(
      chalk.red(
        `Error: ${error instanceof Error ? error.message : String(error)}`
      )
    );
  }
}
