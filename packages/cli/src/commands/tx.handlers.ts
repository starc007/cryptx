import chalk from "chalk";
import { input } from "@inquirer/prompts";

// Transaction explanation handler
export async function handleTx(hash?: string): Promise<void> {
  try {
    // If no hash provided, prompt for it
    const txHash =
      hash ||
      (await input({
        message: "Enter transaction hash:",
        validate: (value) =>
          value.length > 0 || "Transaction hash cannot be empty",
      }));

    // TODO: Implement transaction explanation
    console.log(
      chalk.yellow(`Transaction explanation for ${txHash} not yet implemented`)
    );
  } catch (error) {
    console.error(
      chalk.red(
        `Error: ${error instanceof Error ? error.message : String(error)}`
      )
    );
  }
}
