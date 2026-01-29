import { Command } from "commander";
import {
  SUPPORTED_CHAINS,
  CHAIN_DISPLAY_NAMES,
  setChainRpc,
  validateRpcUrl,
  getChainRpc,
} from "@cryptx/core";
import { input, confirm } from "@inquirer/prompts";
import chalk from "chalk";

export function registerOnboardCommands(program: Command) {
  program
    .command("onboard")
    .description("Set up RPC endpoints for supported chains")
    .option("--skip-existing", "Skip chains that already have RPC configured")
    .action(async (options: { skipExisting?: boolean }) => {
      try {
        console.log(chalk.cyan("\n🔧 CryptX RPC Configuration\n"));
        console.log(
          chalk.gray(
            "You'll need RPC endpoints for each chain. You can use public RPCs or your own (Infura, Alchemy, etc.)\n"
          )
        );

        let configured = 0;
        let skipped = 0;

        for (const chainId of SUPPORTED_CHAINS) {
          const chainName = CHAIN_DISPLAY_NAMES[chainId];
          const existing = await getChainRpc(chainId);

          if (existing && options.skipExisting) {
            console.log(
              chalk.gray(`✓ ${chainName} already configured (skipped)`)
            );
            skipped++;
            continue;
          }

          if (existing) {
            const update = await confirm({
              message: `${chainName} already has an RPC configured. Update it?`,
              default: false,
            });

            if (!update) {
              skipped++;
              continue;
            }
          }

          console.log(chalk.cyan(`\n${chainName} (${chainId})`));

          let rpcUrl = await input({
            message: "Enter RPC URL:",
            validate: (value) => {
              if (!value.trim()) {
                return "RPC URL is required";
              }
              if (!validateRpcUrl(value.trim())) {
                return "Invalid URL format (must start with http:// or https://)";
              }
              return true;
            },
          });

          rpcUrl = rpcUrl.trim();

          // Ask for API key if it looks like a service URL
          let apiKey: string | undefined;
          if (
            rpcUrl.includes("infura.io") ||
            rpcUrl.includes("alchemy.com") ||
            rpcUrl.includes("quicknode.com")
          ) {
            const hasApiKey = await confirm({
              message: "Do you have an API key for this RPC?",
              default: false,
            });

            if (hasApiKey) {
              apiKey = await input({
                message: "Enter API key:",
                validate: (value) =>
                  value.length > 0 || "API key cannot be empty",
              });
            }
          }

          try {
            await setChainRpc(chainId, { url: rpcUrl, apiKey });
            console.log(chalk.green(`✓ ${chainName} configured successfully`));
            configured++;
          } catch (error) {
            console.error(
              chalk.red(
                `✗ Failed to configure ${chainName}: ${
                  error instanceof Error ? error.message : String(error)
                }`
              )
            );
          }
        }

        console.log(chalk.cyan(`\n\nConfiguration complete!`));
        console.log(
          chalk.gray(`Configured: ${configured}, Skipped: ${skipped}`)
        );
        console.log(
          chalk.yellow(
            "\nYou can update RPCs anytime by running: cryptx onboard"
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
