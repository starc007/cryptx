#!/usr/bin/env node

import { Command } from "commander";
import { CryptXCore } from "@cryptx/core";
import { registerWalletCommands } from "./commands/wallet.js";
import { registerTxCommands } from "./commands/tx.js";
import { registerOnboardCommands } from "./commands/onboard.js";
import { registerSwapCommands } from "./commands/swap.js";
import { registerTransferCommands } from "./commands/transfer.js";
import { showWelcome } from "./output/welcome.js";

const program = new Command();
program
  .name("cryptx")
  .description("CryptX — plugin-driven crypto CLI")
  .version("0.1.0")
  .configureHelp({
    helpWidth: 100,
  });

// Show welcome screen when no command is provided
if (process.argv.length === 2) {
  showWelcome();
  process.exit(0);
}

program
  .command("version")
  .description("Print CLI version")
  .action(() => {
    console.log(program.version());
  });

program
  .command("doctor")
  .description("Quick environment sanity checks")
  .action(() => {
    // Minimal v1 bootstrap: prove CLI can instantiate core.
    // Future: check ~/.cryptx access, plugin dir, RPC config, etc.
    void new CryptXCore();
    console.log("ok");
  });

// Register wallet commands
registerWalletCommands(program);

// Register tx commands
registerTxCommands(program);

// Register onboard commands
registerOnboardCommands(program);

// Register swap commands
registerSwapCommands(program);

// Register transfer commands
registerTransferCommands(program);

program.parse();
