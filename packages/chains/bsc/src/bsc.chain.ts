import { createPublicClient, http, type PublicClient, defineChain } from "viem";
import type {
  ChainAdapter,
  ChainCapability,
  TransferParams,
} from "@cryptx/core";
import type { Transaction, Token, Wallet } from "@cryptx/core";
import type { RpcConfig } from "@cryptx/core";
import { mapTransaction, mapToken, mapWallet } from "./mappers.js";

const bscChain = defineChain({
  id: 56,
  name: "BNB Smart Chain",
  network: "bsc",
  nativeCurrency: {
    decimals: 18,
    name: "BNB",
    symbol: "BNB",
  },
  rpcUrls: {
    default: {
      http: ["https://bsc-dataseed.binance.org"],
    },
    public: {
      http: ["https://bsc-dataseed.binance.org"],
    },
  },
  blockExplorers: {
    default: {
      name: "BscScan",
      url: "https://bscscan.com",
    },
  },
});

export class BscChainAdapter implements ChainAdapter {
  id = "bsc";
  name = "BNB Smart Chain";
  private publicClient: PublicClient | null = null;
  private rpcConfig: RpcConfig | null = null;

  initialize(rpcConfig: RpcConfig): void {
    this.rpcConfig = rpcConfig;
    const rpcUrl = rpcConfig.apiKey
      ? `${rpcConfig.url}/${rpcConfig.apiKey}`
      : rpcConfig.url;

    this.publicClient = createPublicClient({
      chain: bscChain,
      transport: http(rpcUrl),
    });
  }

  detect(input: string): boolean {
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

      return mapWallet(address, balance.toString(), "bsc");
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

      return mapTransaction(tx, receipt, "bsc");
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
