import { homedir } from "node:os";
import { join } from "node:path";

/**
 * Resolves the CryptX home directory.
 * Default: ~/.cryptx
 */
export function getCryptXHome(): string {
  return join(homedir(), ".cryptx");
}

/**
 * Resolves the config file path.
 */
export function getConfigPath(): string {
  return join(getCryptXHome(), "config.json");
}

/**
 * Resolves the wallets directory path.
 */
export function getWalletsPath(): string {
  return join(getCryptXHome(), "wallets");
}

/**
 * Resolves the plugins directory path.
 */
export function getPluginsPath(): string {
  return join(getCryptXHome(), "plugins");
}
