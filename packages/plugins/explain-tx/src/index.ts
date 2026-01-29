import { ExplainTxFeature } from "./explain.feature.js";
import type { Registry } from "@cryptx/core";

export function register(registry: Registry): void {
  registry.addFeature(new ExplainTxFeature());
}
