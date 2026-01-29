import type { Token } from "./token.js";

/**
 * Token movement in a transaction.
 */
export interface TokenMovement {
  token: Token;
  from: string;
  to: string;
  amount: string;
}

/**
 * Chain-agnostic transaction primitive.
 */
export interface Transaction {
  /** Transaction hash */
  hash: string;
  /** Chain identifier */
  chainId: string;
  /** Sender address */
  from: string;
  /** Recipient address (if applicable) */
  to: string | null;
  /** Token movements in this transaction */
  movements: TokenMovement[];
  /** Transaction fees (native token) */
  fees: {
    amount: string;
    token: Token;
  };
  /** Transaction status */
  status: "pending" | "confirmed" | "failed";
  /** Block number (if confirmed) */
  blockNumber?: number;
  /** Timestamp (if available) */
  timestamp?: number;
}
