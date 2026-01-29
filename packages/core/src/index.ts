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

export {
  WalletService,
  type WalletService as WalletServiceType,
} from "./wallet/wallet.service.js";

export {
  getWalletSummary,
  type WalletSummary,
} from "./wallet/wallet-summary.js";

// Registry
export {
  ChainRegistry,
  type ChainAdapter,
  type ChainCapability,
  type TransferParams,
} from "./registry/chain.registry.js";

export {
  FeatureRegistry,
  CombinedRegistry,
  type Feature,
  type Registry,
} from "./registry/feature.registry.js";

export {
  PluginLoader,
  type PluginModule,
  type PluginRegisterFunction,
} from "./registry/plugin.loader.js";

// Features
export type { FeatureContext, FeatureResult } from "./features/context.js";

// Intelligence
export {
  explainTransaction,
  type ExplainResult,
  type RiskAssessment as ExplainRiskAssessment,
} from "./intelligence/explain.js";

export {
  assessRisk,
  type RiskLevel,
  type RiskAssessment,
} from "./intelligence/risk.js";

// Core facade (placeholder - will be implemented in later phases)
// Note: ExplainResult is now exported from intelligence/explain.ts

export type SwapParams = {
  // placeholder for v1
};

export type SwapResult = {
  // placeholder for v1
};

// WalletSummary is now exported from wallet/wallet-summary.ts

/**
 * Core facade. The CLI should depend on this class only.
 * Features, chains, and intelligence remain behind this interface.
 */
export class CryptXCore {
  async explainTx(
    _hash: string
  ): Promise<import("./intelligence/explain.js").ExplainResult> {
    throw new Error("Not implemented");
  }

  async swap(_params: SwapParams): Promise<SwapResult> {
    throw new Error("Not implemented");
  }

  async getWalletSummary(): Promise<
    import("./wallet/wallet-summary.js").WalletSummary
  > {
    throw new Error("Not implemented");
  }
}
