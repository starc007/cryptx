import type { Wallet } from "../primitives/wallet.js";
import type { Transaction } from "../primitives/transaction.js";
import type { Token } from "../primitives/token.js";
import type { ChainRegistry } from "../registry/chain.registry.js";
import { WalletService } from "./wallet.service.js";
import { getActiveWalletId } from "../config/config.js";

/**
 * Wallet summary data.
 */
export interface WalletSummary {
  /** Wallet ID */
  walletId: string;
  /** Wallet name */
  walletName: string;
  /** Balances per chain */
  balances: Record<
    string,
    {
      address: string;
      nativeBalance: string;
      tokens: Token[];
    }
  >;
  /** Recent transactions */
  recentTransactions: Transaction[];
}

/**
 * Gets wallet summary for the active wallet.
 */
export async function getWalletSummary(
  chainRegistry: ChainRegistry
): Promise<WalletSummary | null> {
  const activeWalletId = await getActiveWalletId();
  if (!activeWalletId) {
    return null;
  }

  const walletService = new WalletService();
  const wallet = await walletService.getWallet(activeWalletId);

  const balances: WalletSummary["balances"] = {};
  const recentTransactions: Transaction[] = [];

  // Get balances for each chain
  for (const adapter of chainRegistry.getAll()) {
    try {
      // TODO: Derive address for this chain from wallet
      // For now, we can't get the address without the mnemonic
      // This is a placeholder structure
      balances[adapter.id] = {
        address: "", // Would be derived
        nativeBalance: "0",
        tokens: [],
      };
    } catch (error) {
      console.warn(`Failed to get balance for ${adapter.id}:`, error);
    }
  }

  return {
    walletId: wallet.id,
    walletName: wallet.name,
    balances,
    recentTransactions,
  };
}
