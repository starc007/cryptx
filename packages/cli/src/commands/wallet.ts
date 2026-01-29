import { Command } from "commander";
import { WalletService } from "@cryptx/core";
import {
  input,
  select,
  password as passwordPrompt,
  confirm,
} from "@inquirer/prompts";
import chalk from "chalk";

const walletService = new WalletService();

export function registerWalletCommands(program: Command) {
  const walletCmd = program.command("wallet").description("Manage wallets");

  // wallet create
  walletCmd
    .command("create")
    .description("Create a new wallet")
    .option("-n, --name <name>", "Wallet name")
    .option("--no-prompt", "Skip interactive prompts")
    .action(async (options) => {
      try {
        const name =
          options.name ||
          (await input({
            message: "Enter wallet name:",
            validate: (value) => value.length > 0 || "Name cannot be empty",
          }));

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
          process.exit(1);
        }

        console.log(chalk.blue("Creating wallet..."));
        const { walletId, mnemonic } = await walletService.createWallet(
          name,
          walletPassword
        );

        console.log(chalk.green("\n✓ Wallet created successfully!"));
        console.log(
          chalk.yellow("\n⚠️  IMPORTANT: Save your mnemonic phrase securely!")
        );
        console.log(
          chalk.yellow("   You will need it to recover your wallet.\n")
        );
        console.log(chalk.cyan("Mnemonic phrase:"));
        console.log(chalk.white(mnemonic));
        console.log(chalk.gray(`\nWallet ID: ${walletId}`));
      } catch (error) {
        console.error(
          chalk.red(
            `Error: ${error instanceof Error ? error.message : String(error)}`
          )
        );
        process.exit(1);
      }
    });

  // wallet import
  walletCmd
    .command("import")
    .description("Import a wallet from mnemonic or private key")
    .option("-n, --name <name>", "Wallet name")
    .option(
      "-t, --type <type>",
      "Import type: mnemonic or private-key",
      "mnemonic"
    )
    .action(async (options) => {
      try {
        const name =
          options.name ||
          (await input({
            message: "Enter wallet name:",
            validate: (value) => value.length > 0 || "Name cannot be empty",
          }));

        const importType =
          options.type ||
          (await select({
            message: "Import from:",
            choices: [
              { name: "Mnemonic phrase", value: "mnemonic" },
              { name: "Private key", value: "private-key" },
            ],
          }));

        const walletPassword = await passwordPrompt({
          message: "Enter password to encrypt wallet:",
          mask: true,
          validate: (value) =>
            value.length >= 8 || "Password must be at least 8 characters",
        });

        let walletId: string;

        if (importType === "mnemonic") {
          const mnemonic = await input({
            message: "Enter mnemonic phrase:",
            validate: (value) =>
              value.trim().split(/\s+/).length >= 12 ||
              "Invalid mnemonic phrase",
          });

          console.log(chalk.blue("Importing wallet..."));
          walletId = await walletService.importWalletFromMnemonic(
            name,
            mnemonic.trim(),
            walletPassword
          );
        } else {
          const privateKey = await passwordPrompt({
            message: "Enter private key:",
            mask: true,
          });

          console.log(chalk.blue("Importing wallet..."));
          walletId = await walletService.importWalletFromPrivateKey(
            name,
            privateKey.trim(),
            walletPassword
          );
        }

        console.log(chalk.green("\n✓ Wallet imported successfully!"));
        console.log(chalk.gray(`Wallet ID: ${walletId}`));

        const setActive = await confirm({
          message: "Set this wallet as active?",
          default: true,
        });

        if (setActive) {
          await walletService.setActiveWallet(walletId);
          console.log(chalk.green("✓ Wallet set as active"));
        }
      } catch (error) {
        console.error(
          chalk.red(
            `Error: ${error instanceof Error ? error.message : String(error)}`
          )
        );
        process.exit(1);
      }
    });

  // wallet list
  walletCmd
    .command("list")
    .description("List all wallets")
    .action(async () => {
      try {
        const wallets = await walletService.listWallets();
        const activeWalletId = await walletService.getActiveWalletId();

        if (wallets.length === 0) {
          console.log(
            chalk.yellow(
              "No wallets found. Create one with: cryptx wallet create"
            )
          );
          return;
        }

        console.log(chalk.cyan("\nWallets:\n"));
        for (const wallet of wallets) {
          const isActive = wallet.id === activeWalletId;
          const activeMarker = isActive ? chalk.green(" (active)") : "";
          const date = new Date(wallet.createdAt).toLocaleDateString();
          console.log(`  ${chalk.white(wallet.name)}${activeMarker}`);
          console.log(`    ID: ${chalk.gray(wallet.id)}`);
          console.log(`    Created: ${chalk.gray(date)}\n`);
        }
      } catch (error) {
        console.error(
          chalk.red(
            `Error: ${error instanceof Error ? error.message : String(error)}`
          )
        );
        process.exit(1);
      }
    });

  // wallet use
  walletCmd
    .command("use")
    .description("Set active wallet")
    .argument("<wallet-id>", "Wallet ID to activate")
    .action(async (walletId: string) => {
      try {
        await walletService.setActiveWallet(walletId);
        const wallet = await walletService.getWallet(walletId);
        console.log(chalk.green(`✓ Active wallet set to: ${wallet.name}`));
        console.log(chalk.gray(`Wallet ID: ${walletId}`));
      } catch (error) {
        console.error(
          chalk.red(
            `Error: ${error instanceof Error ? error.message : String(error)}`
          )
        );
        process.exit(1);
      }
    });

  // wallet address (placeholder - will need chain adapters to resolve addresses)
  walletCmd
    .command("address")
    .description("Get wallet address for a chain")
    .argument("[chain-id]", "Chain ID (e.g., ethereum, solana)")
    .action(async (chainId?: string) => {
      try {
        const activeWalletId = await walletService.getActiveWalletId();
        if (!activeWalletId) {
          console.error(
            chalk.red(
              "No active wallet. Set one with: cryptx wallet use <wallet-id>"
            )
          );
          process.exit(1);
        }

        console.log(
          chalk.yellow("Address derivation not yet fully implemented.")
        );
        console.log(
          chalk.gray(
            "This requires wallet key derivation which will be implemented with full wallet integration."
          )
        );
      } catch (error) {
        console.error(
          chalk.red(
            `Error: ${error instanceof Error ? error.message : String(error)}`
          )
        );
        process.exit(1);
      }
    });

  // wallet balances
  walletCmd
    .command("balances")
    .description("Show wallet balances across all chains")
    .action(async () => {
      try {
        console.log(
          chalk.yellow(
            "Wallet balances feature requires full chain adapter integration."
          )
        );
        console.log(
          chalk.gray(
            "This will show balances once wallet address derivation is implemented."
          )
        );
      } catch (error) {
        console.error(
          chalk.red(
            `Error: ${error instanceof Error ? error.message : String(error)}`
          )
        );
        process.exit(1);
      }
    });

  // wallet activity
  walletCmd
    .command("activity")
    .description("Show recent wallet activity")
    .action(async () => {
      try {
        console.log(
          chalk.yellow(
            "Wallet activity feature requires full chain adapter integration."
          )
        );
        console.log(
          chalk.gray(
            "This will show recent transactions once wallet address derivation is implemented."
          )
        );
      } catch (error) {
        console.error(
          chalk.red(
            `Error: ${error instanceof Error ? error.message : String(error)}`
          )
        );
        process.exit(1);
      }
    });
}
