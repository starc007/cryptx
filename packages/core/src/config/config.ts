import { mkdir, readFile, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import {
  getConfigPath,
  getCryptXHome,
  getWalletsPath,
  getPluginsPath,
} from "./paths.js";

/**
 * Configuration schema version.
 * Increment when breaking changes are made.
 */
export const CONFIG_VERSION = 1;

/**
 * CryptX configuration structure.
 */
export interface CryptXConfig {
  /** Configuration version */
  configVersion: number;
  /** Active wallet ID (if set) */
  activeWalletId?: string;
  /** RPC endpoints per chain */
  rpc: Record<string, RpcConfig>;
}

/**
 * RPC endpoint configuration for a chain.
 */
export interface RpcConfig {
  /** RPC URL */
  url: string;
  /** Optional API key (for services like Infura, Alchemy) */
  apiKey?: string;
}

/**
 * Default configuration.
 */
const DEFAULT_CONFIG: CryptXConfig = {
  configVersion: CONFIG_VERSION,
  rpc: {},
};

/**
 * Ensures all CryptX directories exist.
 */
export async function ensureDirectories(): Promise<void> {
  const dirs = [getCryptXHome(), getWalletsPath(), getPluginsPath()];
  for (const dir of dirs) {
    if (!existsSync(dir)) {
      await mkdir(dir, { recursive: true });
    }
  }
}

/**
 * Loads configuration from disk.
 * Creates default config if it doesn't exist.
 */
export async function loadConfig(): Promise<CryptXConfig> {
  await ensureDirectories();
  const configPath = getConfigPath();

  if (!existsSync(configPath)) {
    const config = DEFAULT_CONFIG;
    await saveConfig(config);
    return config;
  }

  try {
    const content = await readFile(configPath, "utf-8");
    const config = JSON.parse(content) as CryptXConfig;

    // Migrate old configs if needed (future: version migration logic)
    if (config.configVersion !== CONFIG_VERSION) {
      // For now, just update version
      config.configVersion = CONFIG_VERSION;
      await saveConfig(config);
    }

    return config;
  } catch (error) {
    // If config is corrupted, return default
    console.warn("Failed to load config, using defaults:", error);
    return DEFAULT_CONFIG;
  }
}

/**
 * Saves configuration to disk.
 */
export async function saveConfig(config: CryptXConfig): Promise<void> {
  await ensureDirectories();
  const configPath = getConfigPath();
  await writeFile(configPath, JSON.stringify(config, null, 2) + "\n", "utf-8");
}

/**
 * Updates a specific RPC configuration.
 */
export async function updateRpcConfig(
  chainId: string,
  rpcConfig: RpcConfig
): Promise<void> {
  const config = await loadConfig();
  config.rpc[chainId] = rpcConfig;
  await saveConfig(config);
}

/**
 * Gets RPC configuration for a chain.
 */
export async function getRpcConfig(chainId: string): Promise<RpcConfig | null> {
  const config = await loadConfig();
  return config.rpc[chainId] || null;
}

/**
 * Sets the active wallet ID.
 */
export async function setActiveWallet(
  walletId: string | undefined
): Promise<void> {
  const config = await loadConfig();
  config.activeWalletId = walletId;
  await saveConfig(config);
}

/**
 * Gets the active wallet ID.
 */
export async function getActiveWalletId(): Promise<string | undefined> {
  const config = await loadConfig();
  return config.activeWalletId;
}
