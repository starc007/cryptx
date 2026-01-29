// Primitives
export type { Wallet } from "./primitives/wallet.js";
export type { Transaction, TokenMovement } from "./primitives/transaction.js";
export type { Token } from "./primitives/token.js";
export type { Swap, SwapRoute } from "./primitives/swap.js";

// Config
export {
  loadConfig,
  saveConfig,
  setActiveWallet,
  getActiveWalletId,
  updateRpcConfig,
  getRpcConfig,
  ensureDirectories,
  type CryptXConfig,
  type RpcConfig,
} from "./config/config.js";

export {
  SUPPORTED_CHAINS,
  CHAIN_DISPLAY_NAMES,
  validateRpcUrl,
  getChainRpc,
  setChainRpc,
  hasAllRpcConfigs,
  getMissingRpcConfigs,
  type SupportedChain,
} from "./config/rpc.config.js";

export {
  getCryptXHome,
  getConfigPath,
  getWalletsPath,
  getPluginsPath,
} from "./config/paths.js";

// Wallet
export {
  saveWallet,
  loadWallet,
  listWalletIds,
  decryptMnemonic,
  encryptMnemonic,
  type EncryptedWallet,
} from "./wallet/keystore.js";

export { encrypt, decrypt } from "./wallet/encryption.js";

// Core facade (placeholder - will be implemented in later phases)
export type ExplainResult = {
  summary: string;
};

export type SwapParams = {
  // placeholder for v1
};

export type SwapResult = {
  // placeholder for v1
};

export type WalletSummary = {
  // placeholder for v1
};

/**
 * Core facade. The CLI should depend on this class only.
 * Features, chains, and intelligence remain behind this interface.
 */
export class CryptXCore {
  async explainTx(_hash: string): Promise<ExplainResult> {
    throw new Error("Not implemented");
  }

  async swap(_params: SwapParams): Promise<SwapResult> {
    throw new Error("Not implemented");
  }

  async getWalletSummary(): Promise<WalletSummary> {
    throw new Error("Not implemented");
  }
}
