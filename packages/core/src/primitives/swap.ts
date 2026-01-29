import type { Token } from "./token.js";

/**
 * Swap route information.
 */
export interface SwapRoute {
  /** Route description (e.g., "ETH -> USDC via Uniswap V3") */
  description: string;
  /** Intermediate tokens (if any) */
  path?: string[];
}

/**
 * Chain-agnostic swap primitive.
 */
export interface Swap {
  /** Input token */
  input: Token;
  /** Output token */
  output: Token;
  /** Input amount */
  inputAmount: string;
  /** Expected output amount */
  outputAmount: string;
  /** Route information */
  route: SwapRoute;
  /** Slippage tolerance (percentage, e.g., "0.5" for 0.5%) */
  slippage: string;
  /** Quote expiry timestamp */
  expiry: number;
}
