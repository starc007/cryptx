import { SolanaChainAdapter } from "./solana.chain.js";
import type { Registry } from "@cryptx/core";

export function register(registry: Registry): void {
  registry.addChain(new SolanaChainAdapter());
}
