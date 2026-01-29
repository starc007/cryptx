import { EthereumChainAdapter } from "./ethereum.chain.js";
import type { Registry } from "@cryptx/core";

/**
 * Plugin registration function.
 */
export function register(registry: Registry): void {
  registry.addChain(new EthereumChainAdapter());
}
