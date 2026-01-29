#!/usr/bin/env node

import { Command } from "commander";
import { CryptXCore } from "@cryptx/core";

const program = new Command();
program
  .name("cryptx")
  .description("CryptX — plugin-driven crypto CLI")
  .version("0.1.0");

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

program.parse();
