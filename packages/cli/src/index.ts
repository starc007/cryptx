#!/usr/bin/env node

import chalk from "chalk";
import { startRepl } from "./repl.js";

startRepl().catch((error) => {
  const name = error?.name ?? error?.constructor?.name ?? "";
  if (name === "ExitPromptError" || String(error).includes("SIGINT")) {
    console.log(chalk.gray("\nGoodbye! 👋\n"));
    process.exit(0);
  }
  console.error("Failed to start REPL:", error);
  process.exit(1);
});
