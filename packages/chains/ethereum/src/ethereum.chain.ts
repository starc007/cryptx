import { createPublicClient, http, type PublicClient, defineChain } from "viem";
import type {
  ChainAdapter,
  ChainCapability,
  TransferParams,
} from "@cryptx/core";
import type { Transaction, Token, Wallet } from "@cryptx/core";
import type { RpcConfig } from "@cryptx/core";
import { mapTransaction, mapToken, mapWallet } from "./mappers.js";

/**
 * Ethereum chain adapter.
 */
export class EthereumChainAdapter implements ChainAdapter {
  id = "ethereum";
  name = "Ethereum";
  private publicClient: PublicClient | null = null;
  private rpcConfig: RpcConfig | null = null;

  initialize(rpcConfig: RpcConfig): void {
    this.rpcConfig = rpcConfig;
    const rpcUrl = rpcConfig.apiKey
      ? `${rpcConfig.url}/${rpcConfig.apiKey}`
      : rpcConfig.url;

    const ethereumChain = defineChain({
      id: 1,
      name: "Ethereum",
      network: "homestead",
      nativeCurrency: {
        decimals: 18,
        name: "Ether",
        symbol: "ETH",
      },
      rpcUrls: {
        default: {
          http: [rpcUrl],
        },
        public: {
          http: [rpcUrl],
        },
      },
    });

    this.publicClient = createPublicClient({
      chain: ethereumChain,
      transport: http(rpcUrl),
    });
  }

  detect(input: string): boolean {
    // Ethereum addresses start with 0x and are 42 chars
    if (input.startsWith("0x") && input.length === 42) {
      return true;
    }
    // Ethereum tx hashes start with 0x and are 66 chars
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

      return mapWallet(address, balance.toString(), "ethereum");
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

      return mapTransaction(tx, receipt, "ethereum");
    } catch (error) {
      console.warn(`Failed to get transaction ${hash}:`, error);
      return null;
    }
  }

  async getToken(tokenId: string): Promise<Token | null> {
    // TODO: Implement ERC20 token fetching
    // For now, return null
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

    // TODO: Implement transfer logic
    // This will need wallet client and signing
    throw new Error("Transfer not yet implemented");
  }
}
