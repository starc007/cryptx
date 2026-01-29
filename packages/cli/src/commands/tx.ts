import { Command } from "commander";
import {
  CryptXCore,
  ChainRegistry,
  FeatureRegistry,
  CombinedRegistry,
  PluginLoader,
  getChainRpc,
  SUPPORTED_CHAINS,
} from "@cryptx/core";
import chalk from "chalk";
import ora from "ora";
import boxen from "boxen";

// Initialize core with registries
const chainRegistry = new ChainRegistry();
const featureRegistry = new FeatureRegistry();
const registry = new CombinedRegistry(chainRegistry, featureRegistry);
const pluginLoader = new PluginLoader();

// Load built-in plugins (in production, this would be done at startup)
async function initializeCore() {
  // Load chain adapters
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
      // Skip if not built yet
    }
  }

  // Load explain-tx feature
  try {
    await pluginLoader.loadPlugin(
      "../../plugins/explain-tx/dist/index.js",
      registry
    );
  } catch (error) {
    // Skip if not built yet
  }

  // Initialize chain adapters with RPC configs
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

export function registerTxCommands(program: Command) {
  const txCmd = program.command("tx").description("Explain transactions");

  txCmd
    .argument("<hash>", "Transaction hash")
    .option("--raw", "Output raw JSON")
    .action(async (hash: string, options: { raw?: boolean }) => {
      try {
        await initializeCore();

        // Detect chain
        const adapter = chainRegistry.detect(hash);
        if (!adapter) {
          console.error(
            chalk.red(`Could not detect chain for transaction: ${hash}`)
          );
          process.exit(1);
        }

        // Get explain-tx feature
        const feature = featureRegistry.get("explain-tx");
        if (!feature) {
          console.error(chalk.red("Explain-tx feature not available"));
          process.exit(1);
        }

        // Execute feature
        const result = await feature.execute({
          chain: adapter,
          chainId: adapter.id,
          args: { hash },
        });

        if (!result.success) {
          console.error(chalk.red(`Error: ${result.error}`));
          process.exit(1);
        }

        if (options.raw) {
          console.log(JSON.stringify(result.data, null, 2));
        } else {
          const data = result.data as {
            transaction: unknown;
            explanation: {
              summary: string;
              risk: { level: string; flags: string[] };
              actions: string[];
            };
          };

          console.log(chalk.cyan("\nTransaction Explanation\n"));
          console.log(chalk.white(data.explanation.summary));
          console.log(
            chalk.yellow(
              `\nRisk Level: ${data.explanation.risk.level.toUpperCase()}`
            )
          );
          if (data.explanation.risk.flags.length > 0) {
            console.log(chalk.yellow("Risk Flags:"));
            for (const flag of data.explanation.risk.flags) {
              console.log(chalk.yellow(`  - ${flag}`));
            }
          }
          if (data.explanation.actions.length > 0) {
            console.log(chalk.cyan("\nActions:"));
            for (const action of data.explanation.actions) {
              console.log(chalk.white(`  • ${action}`));
            }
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
}
