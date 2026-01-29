/**
 * Chain-agnostic token primitive.
 */
export interface Token {
  /** Token symbol (e.g., "ETH", "USDC") */
  symbol: string;
  /** Token name (e.g., "Ethereum", "USD Coin") */
  name: string;
  /** Number of decimals */
  decimals: number;
  /** Token amount (as string to avoid precision loss) */
  amount: string;
  /** Token contract address (null for native tokens) */
  address: string | null;
  /** Chain identifier */
  chainId: string;
}
