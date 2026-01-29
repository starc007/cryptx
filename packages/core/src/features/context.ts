import type { ChainAdapter } from "../registry/chain.registry.js";

/**
 * Feature execution context.
 */
export interface FeatureContext {
  /** Chain adapter for the target chain */
  chain: ChainAdapter;
  /** Chain ID */
  chainId: string;
  /** Parsed arguments (feature-specific) */
  args: Record<string, unknown>;
  /** Active wallet address (if needed) */
  activeWalletAddress?: string;
}

/**
 * Feature execution result.
 */
export interface FeatureResult {
  /** Whether the execution was successful */
  success: boolean;
  /** Result data (feature-specific) */
  data: unknown;
  /** Error message (if failed) */
  error?: string;
}
