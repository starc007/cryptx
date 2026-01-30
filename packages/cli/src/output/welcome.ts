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

  const welcomeMessage = boxen(
    `${gradientLogo}\n\n${chalk.white.bold("Crypto CLI")}\n${chalk.gray(
      "Version 0.1.0"
    )}\n\n${chalk.cyan(
      "Use arrow keys to select, Enter to confirm."
    )}\n${chalk.gray("Wallet · Onboard · Tx · Swap · Transfer · Exit")}\n`,
    {
      padding: 1,
      margin: 1,
      backgroundColor: "#1a1a1a",
      borderStyle: "round",
      borderColor: "cyan",
      titleAlignment: "center",
    }
  );

  console.log(welcomeMessage);
}
