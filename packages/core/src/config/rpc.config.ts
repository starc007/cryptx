import { getRpcConfig, updateRpcConfig, type RpcConfig } from "./config.js";

/**
 * Supported chain identifiers.
 */
export const SUPPORTED_CHAINS = [
  "ethereum",
  "base",
  "bsc",
  "solana",
  "arbitrum",
  "arbitrum-sepolia",
] as const;

export type SupportedChain = (typeof SUPPORTED_CHAINS)[number];

/**
 * Chain display names.
 */
export const CHAIN_DISPLAY_NAMES: Record<SupportedChain, string> = {
  ethereum: "Ethereum",
  base: "Base",
  bsc: "BNB Smart Chain",
  solana: "Solana",
  arbitrum: "Arbitrum",
  "arbitrum-sepolia": "Arbitrum Sepolia",
};

/**
 * Validates an RPC URL.
 */
export function validateRpcUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

/**
 * Gets RPC configuration for a supported chain.
 */
export async function getChainRpc(
  chainId: SupportedChain
): Promise<RpcConfig | null> {
  return getRpcConfig(chainId);
}

/**
 * Sets RPC configuration for a supported chain.
 */
export async function setChainRpc(
  chainId: SupportedChain,
  rpcConfig: RpcConfig
): Promise<void> {
  if (!validateRpcUrl(rpcConfig.url)) {
    throw new Error(`Invalid RPC URL: ${rpcConfig.url}`);
  }
  await updateRpcConfig(chainId, rpcConfig);
}

/**
 * Checks if all required chains have RPC configuration.
 */
export async function hasAllRpcConfigs(): Promise<boolean> {
  for (const chainId of SUPPORTED_CHAINS) {
    const rpc = await getChainRpc(chainId);
    if (!rpc) {
      return false;
    }
  }
  return true;
}

/**
 * Gets missing RPC configurations.
 */
export async function getMissingRpcConfigs(): Promise<SupportedChain[]> {
  const missing: SupportedChain[] = [];
  for (const chainId of SUPPORTED_CHAINS) {
    const rpc = await getChainRpc(chainId);
    if (!rpc) {
      missing.push(chainId);
    }
  }
  return missing;
}
