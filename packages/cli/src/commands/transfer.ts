import { Command } from "commander";
import {
  ChainRegistry,
  PluginLoader,
  CombinedRegistry,
  FeatureRegistry,
  getChainRpc,
  SUPPORTED_CHAINS,
  WalletService,
  getActiveWalletId,
} from "@cryptx/core";
import {
  select,
  input,
  password as passwordPrompt,
  confirm,
} from "@inquirer/prompts";
import chalk from "chalk";
import ora from "ora";
import boxen from "boxen";

const chainRegistry = new ChainRegistry();
const featureRegistry = new FeatureRegistry();
const registry = new CombinedRegistry(chainRegistry, featureRegistry);
const pluginLoader = new PluginLoader();

async function initializeCore() {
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
}

export function registerTransferCommands(program: Command) {
  program
    .command("transfer")
    .description("Transfer tokens")
    .argument("<to>", "Recipient address")
    .argument("<amount>", "Amount to transfer")
    .option("--token <token>", "Token address (default: native token)")
    .option("--chain <chainId>", "Chain ID")
    .action(
      async (
        to: string,
        amount: string,
        options: { token?: string; chain?: string }
      ) => {
        try {
          await initializeCore();

          // Check active wallet
          const activeWalletId = await getActiveWalletId();
          if (!activeWalletId) {
            console.error(
              chalk.red(
                "No active wallet. Set one with: cryptx wallet use <wallet-id>"
              )
            );
            process.exit(1);
          }

          const walletService = new WalletService();
          const wallet = await walletService.getWallet(activeWalletId);

          // Select chain if not provided
          let chainId = options.chain;
          if (!chainId) {
            chainId = await select({
              message: "Select chain:",
              choices: SUPPORTED_CHAINS.map((id) => ({
                name: id,
                value: id,
              })),
            });
          }

          const adapter = chainRegistry.get(chainId);
          if (!adapter) {
            console.error(chalk.red(`Chain ${chainId} not found`));
            process.exit(1);
          }

          if (!adapter.supports("transfer")) {
            console.error(
              chalk.red(`Chain ${chainId} does not support transfers`)
            );
            process.exit(1);
          }

          // Get password for signing (needed for address derivation)
          const walletPassword = await passwordPrompt({
            message: "Enter wallet password:",
            mask: true,
          });

          // Get wallet address for chain
          const fromAddress = await walletService.deriveAddress(
            activeWalletId,
            chainId,
            walletPassword
          );

          // Show preview in a box
          const previewBox = boxen(
            `${chalk.cyan.bold("Transfer Preview")}\n\n${chalk.white(
              "From:"
            )} ${chalk.gray(fromAddress)}\n${chalk.white("To:")} ${chalk.yellow(
              to
            )}\n${chalk.white("Amount:")} ${chalk.yellow.bold(
              amount
            )}\n${chalk.white("Token:")} ${chalk.white(
              options.token || "Native"
            )}\n${chalk.white("Chain:")} ${chalk.cyan(chainId)}`,
            {
              padding: 1,
              margin: 1,
              borderStyle: "round",
              borderColor: "yellow",
              titleAlignment: "center",
            }
          );
          console.log(previewBox);

          // Confirm
          const proceed = await confirm({
            message: "Proceed with transfer?",
            default: false,
          });

          if (!proceed) {
            console.log(chalk.yellow("Transfer cancelled"));
            return;
          }

          // TODO: Execute transfer (requires wallet derivation and signing)
          console.log(
            chalk.yellow("\nTransfer execution not yet fully implemented")
          );
          console.log(
            chalk.gray(
              "This will require wallet key derivation and transaction signing"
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
      }
    );
}
