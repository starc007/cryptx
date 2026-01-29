#!/usr/bin/env node

import { startRepl } from "./repl.js";

// Always start interactive REPL - no Commander for CLI mode
// The menu system handles all interactions
startRepl().catch((error) => {
  console.error("Failed to start REPL:", error);
  process.exit(1);
});
