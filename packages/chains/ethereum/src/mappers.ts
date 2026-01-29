import type { Transaction as ViemTransaction, TransactionReceipt } from "viem";
import type { Transaction, Token, Wallet } from "@cryptx/core";

/**
 * Maps viem transaction to shared Transaction primitive.
 */
export function mapTransaction(
  tx: ViemTransaction,
  receipt: TransactionReceipt | null,
  chainId: string
): Transaction {
  const status =
    receipt?.status === "success"
      ? "confirmed"
      : receipt?.status === "reverted"
      ? "failed"
      : "pending";

  // Native token movement
  const movements = [];
  if (tx.value && tx.value > 0n) {
    movements.push({
      token: {
        symbol: "ETH",
        name: "Ethereum",
        decimals: 18,
        amount: tx.value.toString(),
        address: null,
        chainId,
      },
      from: tx.from,
      to: tx.to || "",
      amount: tx.value.toString(),
    });
  }

  return {
    hash: tx.hash,
    chainId,
    from: tx.from,
    to: tx.to,
    movements,
    fees: {
      amount: receipt?.gasUsed
        ? (receipt.gasUsed * (tx.gasPrice || 0n)).toString()
        : "0",
      token: {
        symbol: "ETH",
        name: "Ethereum",
        decimals: 18,
        amount: "0",
        address: null,
        chainId,
      },
    },
    status,
    blockNumber: receipt?.blockNumber ? Number(receipt.blockNumber) : undefined,
    timestamp: undefined, // Would need to fetch block for timestamp
  };
}

/**
 * Maps balance to Wallet primitive.
 */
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

/**
 * Maps token data to Token primitive.
 */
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
