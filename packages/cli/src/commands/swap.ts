import { Command } from "commander";
import {
  ChainRegistry,
  FeatureRegistry,
  CombinedRegistry,
  PluginLoader,
  getChainRpc,
  SUPPORTED_CHAINS,
  WalletService,
} from "@cryptx/core";
import { confirm, select } from "@inquirer/prompts";
import chalk from "chalk";
import ora from "ora";
import boxen from "boxen";

// Initialize registries (same pattern as tx command)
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
    "../../chains/solana/dist/index.js",
  ];

  for (const path of chainPluginPaths) {
    try {
      await pluginLoader.loadPlugin(path, registry);
    } catch (error) {
      // Skip if not built
    }
  }

  try {
    await pluginLoader.loadPlugin("../../plugins/swap/dist/index.js", registry);
  } catch (error) {
    // Skip if not built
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

export function registerSwapCommands(program: Command) {
  program
    .command("swap")
    .description("Swap tokens")
    .argument("<from>", "Token symbol to swap from (e.g., ETH)")
    .argument("<to>", "Token symbol to swap to (e.g., USDC)")
    .requiredOption("--amount <amount>", "Amount to swap")
    .option("--chain <chainId>", "Chain ID (default: auto-detect)")
    .action(
      async (
        from: string,
        to: string,
        options: { amount: string; chain?: string }
      ) => {
        try {
          await initializeCore();

          // Select chain if not provided
          let chainId = options.chain;
          if (!chainId) {
            const chains = SUPPORTED_CHAINS.filter((id) => {
              const adapter = chainRegistry.get(id);
              return adapter?.supports("swap");
            });

            if (chains.length === 0) {
              console.error(chalk.red("No chains with swap support available"));
              process.exit(1);
            }

            if (chains.length === 1) {
              chainId = chains[0];
            } else {
              chainId = await select({
                message: "Select chain:",
                choices: chains.map((id) => ({
                  name: id,
                  value: id,
                })),
              });
            }
          }

          const adapter = chainRegistry.get(chainId);
          if (!adapter) {
            console.error(chalk.red(`Chain ${chainId} not found`));
            process.exit(1);
          }

          const feature = featureRegistry.get("swap");
          if (!feature) {
            console.error(chalk.red("Swap feature not available"));
            process.exit(1);
          }

          // Get quote
          const spinner = ora(
            `Getting quote for ${options.amount} ${from} -> ${to}...`
          ).start();
          const result = await feature.execute({
            chain: adapter,
            chainId,
            args: {
              fromSymbol: from,
              toSymbol: to,
              amount: options.amount,
            },
          });

          if (!result.success) {
            spinner.fail("Failed to get quote");
            console.error(chalk.red(`Error: ${result.error}`));
            process.exit(1);
          }

          const data = result.data as { swap: unknown; quoteOnly: boolean };
          const swap = data.swap as {
            input: { symbol: string; amount: string };
            output: { symbol: string; amount: string };
            route: { description: string };
            slippage: string;
          };

          spinner.succeed("Quote received");

          // Show quote in a box
          const quoteBox = boxen(
            `${chalk.cyan.bold("Swap Quote")}\n\n${chalk.white(
              "From:"
            )} ${chalk.yellow.bold(
              `${swap.input.amount} ${swap.input.symbol}`
            )}\n${chalk.white("To:")} ${chalk.yellow.bold(
              `${swap.output.amount} ${swap.output.symbol}`
            )}\n${chalk.white("Route:")} ${chalk.gray(
              swap.route.description
            )}\n${chalk.white("Slippage:")} ${chalk.yellow(
              `${swap.slippage}%`
            )}`,
            {
              padding: 1,
              margin: 1,
              borderStyle: "round",
              borderColor: "cyan",
              titleAlignment: "center",
            }
          );
          console.log(quoteBox);

          // Confirm
          const proceed = await confirm({
            message: "Proceed with swap?",
            default: false,
          });

          if (!proceed) {
            console.log(chalk.yellow("Swap cancelled"));
            return;
          }

          // TODO: Execute swap (requires wallet service and signing)
          console.log(chalk.yellow("\nSwap execution not yet implemented"));
          console.log(
            chalk.gray("This will require wallet signing and DEX interaction")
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
