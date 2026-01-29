import { createPublicClient, http, type PublicClient, defineChain } from "viem";
import type {
  ChainAdapter,
  ChainCapability,
  TransferParams,
} from "@cryptx/core";
import type { Transaction, Token, Wallet } from "@cryptx/core";
import type { RpcConfig } from "@cryptx/core";
import { mapTransaction, mapToken, mapWallet } from "./mappers.js";

// Base mainnet chain definition
const baseChain = defineChain({
  id: 8453,
  name: "Base",
  network: "base",
  nativeCurrency: {
    decimals: 18,
    name: "Ether",
    symbol: "ETH",
  },
  rpcUrls: {
    default: {
      http: ["https://mainnet.base.org"],
    },
    public: {
      http: ["https://mainnet.base.org"],
    },
  },
  blockExplorers: {
    default: {
      name: "BaseScan",
      url: "https://basescan.org",
    },
  },
});

/**
 * Base chain adapter.
 */
export class BaseChainAdapter implements ChainAdapter {
  id = "base";
  name = "Base";
  private publicClient: PublicClient | null = null;
  private rpcConfig: RpcConfig | null = null;

  initialize(rpcConfig: RpcConfig): void {
    this.rpcConfig = rpcConfig;
    const rpcUrl = rpcConfig.apiKey
      ? `${rpcConfig.url}/${rpcConfig.apiKey}`
      : rpcConfig.url;

    this.publicClient = createPublicClient({
      chain: baseChain,
      transport: http(rpcUrl),
    });
  }

  detect(input: string): boolean {
    // Base uses same address format as Ethereum
    if (input.startsWith("0x") && input.length === 42) {
      return true;
    }
    if (input.startsWith("0x") && input.length === 66) {
      return true;
    }
    return false;
  }

  async getWallet(address: string): Promise<Wallet | null> {
    if (!this.publicClient) {
      throw new Error("Adapter not initialized. Call initialize() first.");
    }

    try {
      const balance = await this.publicClient.getBalance({
        address: address as `0x${string}`,
      });

      return mapWallet(address, balance.toString(), "base");
    } catch (error) {
      console.warn(`Failed to get wallet ${address}:`, error);
      return null;
    }
  }

  async getTransaction(hash: string): Promise<Transaction | null> {
    if (!this.publicClient) {
      throw new Error("Adapter not initialized. Call initialize() first.");
    }

    try {
      const tx = await this.publicClient.getTransaction({
        hash: hash as `0x${string}`,
      });

      const receipt = await this.publicClient.getTransactionReceipt({
        hash: hash as `0x${string}`,
      });

      return mapTransaction(tx, receipt, "base");
    } catch (error) {
      console.warn(`Failed to get transaction ${hash}:`, error);
      return null;
    }
  }

  async getToken(tokenId: string): Promise<Token | null> {
    return null;
  }

  supports(capability: ChainCapability): boolean {
    switch (capability) {
      case "swap":
        return true;
      case "sign":
        return true;
      case "transfer":
        return true;
      default:
        return false;
    }
  }

  async transfer(params: TransferParams): Promise<string> {
    if (!this.publicClient || !this.rpcConfig) {
      throw new Error("Adapter not initialized. Call initialize() first.");
    }

    throw new Error("Transfer not yet implemented");
  }
}
