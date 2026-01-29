import {
  Connection,
  PublicKey,
  type Transaction as SolanaTransaction,
} from "@solana/web3.js";
import type {
  ChainAdapter,
  ChainCapability,
  TransferParams,
} from "@cryptx/core";
import type { Transaction, Token, Wallet } from "@cryptx/core";
import type { RpcConfig } from "@cryptx/core";
import { mapTransaction, mapToken, mapWallet } from "./mappers.js";

/**
 * Solana chain adapter.
 */
export class SolanaChainAdapter implements ChainAdapter {
  id = "solana";
  name = "Solana";
  private connection: Connection | null = null;
  private rpcConfig: RpcConfig | null = null;

  initialize(rpcConfig: RpcConfig): void {
    this.rpcConfig = rpcConfig;
    const rpcUrl = rpcConfig.apiKey
      ? `${rpcConfig.url}?apiKey=${rpcConfig.apiKey}`
      : rpcConfig.url;

    this.connection = new Connection(rpcUrl, "confirmed");
  }

  detect(input: string): boolean {
    // Solana addresses are base58 encoded, typically 32-44 chars
    // Transaction signatures are also base58, 88 chars
    try {
      new PublicKey(input);
      return true;
    } catch {
      // Not a valid Solana public key
      // Check if it might be a transaction signature (88 chars base58)
      if (input.length === 88 && /^[1-9A-HJ-NP-Za-km-z]+$/.test(input)) {
        return true;
      }
      return false;
    }
  }

  async getWallet(address: string): Promise<Wallet | null> {
    if (!this.connection) {
      throw new Error("Adapter not initialized. Call initialize() first.");
    }

    try {
      const publicKey = new PublicKey(address);
      const balance = await this.connection.getBalance(publicKey);

      return mapWallet(address, balance.toString(), "solana");
    } catch (error) {
      console.warn(`Failed to get wallet ${address}:`, error);
      return null;
    }
  }

  async getTransaction(hash: string): Promise<Transaction | null> {
    if (!this.connection) {
      throw new Error("Adapter not initialized. Call initialize() first.");
    }

    try {
      const signature = hash;
      const tx = await this.connection.getParsedTransaction(signature, {
        maxSupportedTransactionVersion: 0,
      });

      if (!tx) {
        return null;
      }

      return mapTransaction(tx, "solana");
    } catch (error) {
      console.warn(`Failed to get transaction ${hash}:`, error);
      return null;
    }
  }

  async getToken(tokenId: string): Promise<Token | null> {
    // TODO: Implement SPL token fetching
    return null;
  }

  supports(capability: ChainCapability): boolean {
    switch (capability) {
      case "swap":
        return true; // Jupiter
      case "sign":
        return true;
      case "transfer":
        return true;
      default:
        return false;
    }
  }

  async transfer(params: TransferParams): Promise<string> {
    if (!this.connection || !this.rpcConfig) {
      throw new Error("Adapter not initialized. Call initialize() first.");
    }

    throw new Error("Transfer not yet implemented");
  }
}
