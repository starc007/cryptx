/**
 * Chain-agnostic wallet primitive.
 * Represents a wallet across all supported chains.
 */
export interface Wallet {
  /** Unique wallet identifier */
  id: string;
  /** Human-readable wallet name */
  name: string;
  /** Chain identifier (e.g., "ethereum", "solana") */
  chainType: string;
  /** Wallet address on the chain */
  address: string;
  /** Reference to encrypted keystore (internal use) */
  encryptedRef?: string;
}
