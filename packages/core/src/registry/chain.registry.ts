import type { Transaction } from "../primitives/transaction.js";
import type { Token } from "../primitives/token.js";
import type { Wallet } from "../primitives/wallet.js";
import type { RpcConfig } from "../config/config.js";

/**
 * Chain adapter capabilities.
 */
export type ChainCapability = "swap" | "sign" | "transfer";

/**
 * Chain adapter interface.
 * All chain adapters must implement this interface.
 */
export interface ChainAdapter {
  /** Unique chain identifier (e.g., "ethereum", "solana") */
  id: string;
  /** Human-readable chain name */
  name: string;

  /**
   * Detects if an input belongs to this chain.
   * @param input - Transaction hash, address, or other chain-specific identifier
   * @returns true if this chain can handle the input
   */
  detect(input: string): boolean;

  /**
   * Gets wallet information for an address.
   * @param address - Wallet address
   * @returns Wallet with balances and tokens, or null if not found
   */
  getWallet(address: string): Promise<Wallet | null>;

  /**
   * Gets transaction information.
   * @param hash - Transaction hash
   * @returns Transaction details, or null if not found
   */
  getTransaction(hash: string): Promise<Transaction | null>;

  /**
   * Gets token information.
   * @param tokenId - Token identifier (address for EVM, mint for Solana)
   * @returns Token details, or null if not found
   */
  getToken(tokenId: string): Promise<Token | null>;

  /**
   * Checks if the chain supports a capability.
   */
  supports(capability: ChainCapability): boolean;

  /**
   * Transfers tokens (if supported).
   * @param params - Transfer parameters
   * @returns Transaction hash
   */
  transfer?(params: TransferParams): Promise<string>;

  /**
   * Initializes the adapter with RPC configuration.
   */
  initialize(rpcConfig: RpcConfig): void;
}

/**
 * Transfer parameters.
 */
export interface TransferParams {
  /** From address (active wallet) */
  from: string;
  /** To address */
  to: string;
  /** Token address (null for native token) */
  tokenAddress: string | null;
  /** Amount to transfer */
  amount: string;
  /** Private key or mnemonic for signing (provided by wallet service) */
  privateKey?: string;
  /** Mnemonic for derivation (provided by wallet service) */
  mnemonic?: string;
  /** Derivation path */
  derivationPath?: string;
}

/**
 * Chain registry - stores and manages chain adapters.
 */
export class ChainRegistry {
  private adapters: Map<string, ChainAdapter> = new Map();

  /**
   * Registers a chain adapter.
   */
  register(adapter: ChainAdapter): void {
    if (this.adapters.has(adapter.id)) {
      throw new Error(
        `Chain adapter with id "${adapter.id}" already registered`
      );
    }
    this.adapters.set(adapter.id, adapter);
  }

  /**
   * Gets a chain adapter by ID.
   */
  get(chainId: string): ChainAdapter | undefined {
    return this.adapters.get(chainId);
  }

  /**
   * Gets all registered chain adapters.
   */
  getAll(): ChainAdapter[] {
    return Array.from(this.adapters.values());
  }

  /**
   * Detects which chain an input belongs to.
   * Returns the first adapter that can handle the input.
   */
  detect(input: string): ChainAdapter | null {
    for (const adapter of this.adapters.values()) {
      if (adapter.detect(input)) {
        return adapter;
      }
    }
    return null;
  }

  /**
   * Checks if a chain is registered.
   */
  has(chainId: string): boolean {
    return this.adapters.has(chainId);
  }
}
