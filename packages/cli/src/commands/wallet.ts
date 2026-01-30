import { Command } from "commander";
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

        const spinner = ora("Creating wallet...").start();
        const { walletId, mnemonic } = await walletService.createWallet(name);
        spinner.succeed("Wallet created successfully!");

        console.log(chalk.green.bold("\n✓ Wallet created successfully!"));
        console.log(
          chalk.yellow.bold(
            "\n⚠️  IMPORTANT: Save your mnemonic phrase securely!"
          )
        );
        console.log(
          chalk.yellow("   You will need it to recover your wallet.\n")
        );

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

          const spinner = ora("Importing wallet...").start();
          walletId = await walletService.importWalletFromMnemonic(
            name,
            mnemonic.trim()
          );
          spinner.succeed("Wallet imported");
        } else {
          const privateKey = await passwordPrompt({
            message: "Enter private key:",
            mask: true,
          });

          const spinner = ora("Importing wallet...").start();
          walletId = await walletService.importWalletFromPrivateKey(
            name,
            privateKey.trim()
          );
          spinner.succeed("Wallet imported");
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

        const table = createTable(["Name", "ID", "Status", "Created"]);

        for (const wallet of wallets) {
          const isActive = wallet.id === activeWalletId;
          const status = isActive
            ? chalk.green.bold("● Active")
            : chalk.gray("○ Inactive");
          const date = new Date(wallet.createdAt).toLocaleDateString();
          const name = isActive
            ? chalk.white.bold(wallet.name)
            : chalk.white(wallet.name);

          table.push([
            name,
            chalk.gray(wallet.id.slice(0, 8) + "..."),
            status,
            chalk.gray(date),
          ]);
        }

        console.log(chalk.cyan.bold("\n📁 Your Wallets\n"));
        console.log(table.toString());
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
        const spinner = ora("Setting active wallet...").start();
        await walletService.setActiveWallet(walletId);
        const wallet = await walletService.getWallet(walletId);
        spinner.succeed(`Active wallet set to: ${wallet.name}`);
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

  // wallet address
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

        if (!chainId) {
          const { SUPPORTED_CHAINS } = await import("@cryptx/core");
          let password: string | undefined;
          console.log(chalk.cyan("\nWallet Addresses:\n"));
          for (const chain of SUPPORTED_CHAINS) {
            try {
              const address = await walletService.deriveAddress(
                activeWalletId,
                chain,
                password
              );
              console.log(chalk.white(`${chain.padEnd(20)} ${address ?? "—"}`));
            } catch (error) {
              const msg = error instanceof Error ? error.message : "Error";
              if (msg.includes("password") && !password) {
                try {
                  password = await passwordPrompt({ message: "Enter wallet password:", mask: true });
                  const address = await walletService.deriveAddress(activeWalletId, chain, password);
                  console.log(chalk.white(`${chain.padEnd(20)} ${address}`));
                } catch {
                  console.log(chalk.gray(`${chain.padEnd(20)} ${msg}`));
                }
              } else {
                console.log(chalk.gray(`${chain.padEnd(20)} ${msg}`));
              }
            }
          }
        } else {
          let address: string | undefined;
          try {
            address = await walletService.deriveAddress(activeWalletId, chainId);
          } catch (error) {
            const msg = error instanceof Error ? error.message : "";
            if (msg.includes("password")) {
              const password = await passwordPrompt({ message: "Enter wallet password:", mask: true });
              address = await walletService.deriveAddress(activeWalletId, chainId, password);
            } else throw error;
          }
          console.log(chalk.cyan(`\n${chainId} address:`));
          console.log(chalk.white(address ?? "—"));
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

  // wallet balances
  walletCmd
    .command("balances")
    .description("Show wallet balances across all chains")
    .action(async () => {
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

        let password: string | undefined;
        const {
          ChainRegistry,
          PluginLoader,
          CombinedRegistry,
          FeatureRegistry,
          getChainRpc,
          SUPPORTED_CHAINS,
        } = await import("@cryptx/core");

        // Initialize chain adapters
        const chainRegistry = new ChainRegistry();
        const featureRegistry = new FeatureRegistry();
        const registry = new CombinedRegistry(chainRegistry, featureRegistry);
        const pluginLoader = new PluginLoader();

        const chainPluginPaths = [
          "../../chains/ethereum/dist/index.js",
          "../../chains/base/dist/index.js",
          "../../chains/bsc/dist/index.js",
          "../../chains/arbitrum/dist/index.js",
          "../../chains/arbitrum-sepolia/dist/index.js",
          "../../chains/solana/dist/index.js",
        ];

        for (const path of chainPluginPaths) {
          try {
            await pluginLoader.loadPlugin(path, registry);
          } catch (error) {
            // Skip if not built
          }
        }

        for (const chainId of SUPPORTED_CHAINS) {
          const rpcConfig = await getChainRpc(chainId);
          if (rpcConfig) {
            const adapter = chainRegistry.get(chainId);
            if (adapter) {
              adapter.initialize(rpcConfig);
            }
          }
        }

        console.log(chalk.cyan("\nWallet Balances:\n"));

        for (const chainId of SUPPORTED_CHAINS) {
          try {
            const adapter = chainRegistry.get(chainId);
            if (!adapter) {
              continue;
            }

            let address: string;
            try {
              address = await walletService.deriveAddress(
                activeWalletId,
                chainId,
                password
              );
            } catch (error) {
              const msg = error instanceof Error ? error.message : "";
              if (msg.includes("password") && !password) {
                password = await passwordPrompt({ message: "Enter wallet password:", mask: true });
                address = await walletService.deriveAddress(activeWalletId, chainId, password);
              } else throw error;
            }

            const wallet = await adapter.getWallet(address);
            if (wallet) {
              console.log(chalk.white(`${chainId}:`));
              console.log(chalk.gray(`  Address: ${address}`));
              // TODO: Show actual balance once getWallet returns balance info
            }
          } catch (error) {
            console.log(
              chalk.gray(
                `${chainId}: ${
                  error instanceof Error ? error.message : "Error"
                }`
              )
            );
          }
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
