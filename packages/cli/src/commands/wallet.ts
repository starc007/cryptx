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
          // Show addresses for all chains
          const { SUPPORTED_CHAINS } = await import("@cryptx/core");
          const password = await passwordPrompt({
            message: "Enter wallet password:",
            mask: true,
          });

          console.log(chalk.cyan("\nWallet Addresses:\n"));
          for (const chain of SUPPORTED_CHAINS) {
            try {
              const address = await walletService.deriveAddress(
                activeWalletId,
                chain,
                password
              );
              console.log(chalk.white(`${chain.padEnd(20)} ${address}`));
            } catch (error) {
              console.log(
                chalk.gray(
                  `${chain.padEnd(20)} ${
                    error instanceof Error ? error.message : "Error"
                  }`
                )
              );
            }
          }
        } else {
          const password = await passwordPrompt({
            message: "Enter wallet password:",
            mask: true,
          });

          const address = await walletService.deriveAddress(
            activeWalletId,
            chainId,
            password
          );
          console.log(chalk.cyan(`\n${chainId} address:`));
          console.log(chalk.white(address));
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

        const password = await passwordPrompt({
          message: "Enter wallet password:",
          mask: true,
        });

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

            const address = await walletService.deriveAddress(
              activeWalletId,
              chainId,
              password
            );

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
