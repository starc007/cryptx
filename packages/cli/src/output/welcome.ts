import figlet from "figlet";
import gradient from "gradient-string";
import boxen from "boxen";
import chalk from "chalk";

/**
 * Displays the CryptX welcome screen.
 */
export function showWelcome(): void {
  // ASCII art logo
  const logo = figlet.textSync("CryptX", {
    font: "ANSI Shadow",
    horizontalLayout: "default",
    verticalLayout: "default",
  });

  // Create gradient text
  const gradientLogo = gradient(["#00d4ff", "#5b9bd5", "#00d4ff"])(logo);

  // Welcome message
  const welcomeMessage = boxen(
    `${gradientLogo}\n\n${chalk.white.bold(
      "Plugin-driven crypto CLI"
    )}\n${chalk.gray("Version 0.1.0")}\n\n${chalk.cyan(
      "Quick Start:"
    )}\n  ${chalk.white("•")} ${chalk.yellow(
      "cryptx onboard"
    )} - Configure RPC endpoints\n  ${chalk.white("•")} ${chalk.yellow(
      "cryptx wallet create"
    )} - Create a new wallet\n  ${chalk.white("•")} ${chalk.yellow(
      "cryptx wallet list"
    )} - List your wallets\n  ${chalk.white("•")} ${chalk.yellow(
      "cryptx tx <hash>"
    )} - Explain a transaction\n  ${chalk.white("•")} ${chalk.yellow(
      "cryptx --help"
    )} - Show all commands\n`,
    {
      padding: 1,
      margin: 1,
      borderStyle: "round",
      borderColor: "cyan",
      backgroundColor: "#1a1a1a",
    }
  );

  console.log(welcomeMessage);
}
