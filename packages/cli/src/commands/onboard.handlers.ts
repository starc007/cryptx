import {
  SUPPORTED_CHAINS,
  CHAIN_DISPLAY_NAMES,
  setChainRpc,
  validateRpcUrl,
  getChainRpc,
} from "@cryptx/core";
import { input, confirm } from "@inquirer/prompts";
import chalk from "chalk";
import ora from "ora";
import boxen from "boxen";

export async function handleOnboard(): Promise<void> {
  try {
    const welcomeBox = boxen(
      `${chalk.cyan.bold("🔧 CryptX RPC Configuration")}\n\n${chalk.white(
        "You'll need RPC endpoints for each chain."
      )}\n${chalk.gray(
        "You can use public RPCs or your own (Infura, Alchemy, etc.)"
      )}`,
      {
        padding: 1,
        margin: 1,
        borderStyle: "round",
        borderColor: "cyan",
        titleAlignment: "center",
      }
    );
    console.log(welcomeBox);

    let configured = 0;
    let skipped = 0;

    for (const chainId of SUPPORTED_CHAINS) {
      const chainName = CHAIN_DISPLAY_NAMES[chainId];
      const existingRpc = await getChainRpc(chainId);

      if (existingRpc) {
        const skip = await confirm({
          message: `${chainName} already configured. Update?`,
          default: false,
        });
        if (!skip) {
          skipped++;
          continue;
        }
      }

      const rpcUrl = await input({
        message: `Enter RPC URL for ${chainName}:`,
        validate: (value) => {
          if (!value.trim()) return "RPC URL cannot be empty";
          if (!validateRpcUrl(value.trim())) {
            return "Invalid RPC URL format";
          }
          return true;
        },
      });

      const needsApiKey = await confirm({
        message: "Does this RPC require an API key?",
        default: false,
      });

      let apiKey: string | undefined;
      if (needsApiKey) {
        apiKey = await input({
          message: "Enter API key:",
        });
      }

      const spinner = ora(`Configuring ${chainName}...`).start();
      try {
        await setChainRpc(chainId, { url: rpcUrl, apiKey });
        spinner.succeed(`${chainName} configured`);
        configured++;
      } catch (error) {
        spinner.fail(`Failed to configure ${chainName}`);
        console.error(
          chalk.red(
            `  ${error instanceof Error ? error.message : String(error)}`
          )
        );
      }
    }

    const summaryBox = boxen(
      `${chalk.green.bold("✓ Configuration Complete!")}\n\n${chalk.white(
        `Configured: ${chalk.green.bold(configured)}`
      )}\n${chalk.white(`Skipped: ${chalk.gray(skipped)}`)}\n\n${chalk.gray(
        "You can update RPCs anytime from the main menu."
      )}`,
      {
        padding: 1,
        margin: 1,
        borderStyle: "round",
        borderColor: "green",
      }
    );
    console.log(summaryBox);
  } catch (error) {
    console.error(
      chalk.red(
        `Error: ${error instanceof Error ? error.message : String(error)}`
      )
    );
  }
}
