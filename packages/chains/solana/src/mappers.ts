import type { ParsedTransactionWithMeta } from "@solana/web3.js";
import type { Transaction, Token, Wallet } from "@cryptx/core";

export function mapTransaction(
  tx: ParsedTransactionWithMeta | null,
  chainId: string
): Transaction | null {
  if (!tx) {
    return null;
  }

  const status = tx.meta?.err ? "failed" : "confirmed";

  // Extract movements from transaction
  const movements: Transaction["movements"] = [];

  // TODO: Parse token transfers from transaction
  // For now, just map native SOL transfers if any

  return {
    hash: tx.transaction.signatures[0] || "",
    chainId,
    from: tx.transaction.message.accountKeys[0]?.pubkey.toString() || "",
    to: tx.transaction.message.accountKeys[1]?.pubkey.toString() || null,
    movements,
    fees: {
      amount: tx.meta?.fee?.toString() || "0",
      token: {
        symbol: "SOL",
        name: "Solana",
        decimals: 9,
        amount: "0",
        address: null,
        chainId,
      },
    },
    status,
    blockNumber: tx.slot,
    timestamp: tx.blockTime ? tx.blockTime * 1000 : undefined,
  };
}

export function mapWallet(
  address: string,
  balance: string,
  chainId: string
): Wallet {
  return {
    id: address,
    name: address.slice(0, 8) + "...",
    chainType: chainId,
    address,
  };
}

export function mapToken(
  address: string,
  symbol: string,
  name: string,
  decimals: number,
  amount: string,
  chainId: string
): Token {
  return {
    symbol,
    name,
    decimals,
    amount,
    address,
    chainId,
  };
}
