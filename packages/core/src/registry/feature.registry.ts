import type { ChainAdapter } from "./chain.registry.js";
import type { ChainRegistry } from "./chain.registry.js";
import type { FeatureContext, FeatureResult } from "../features/context.js";

/**
 * Feature interface.
 * Features are chain-agnostic operations that can work across multiple chains.
 */
export interface Feature {
  /** Unique feature identifier (e.g., "explain-tx", "swap") */
  id: string;
  /** Human-readable feature name */
  name: string;

  /**
   * Checks if this feature supports a chain.
   */
  supports(chainId: string): boolean;

  /**
   * Executes the feature.
   */
  execute(context: FeatureContext): Promise<FeatureResult>;
}

/**
 * Feature registry - stores and manages features.
 */
export class FeatureRegistry {
  private features: Map<string, Feature> = new Map();

  /**
   * Registers a feature.
   */
  register(feature: Feature): void {
    if (this.features.has(feature.id)) {
      throw new Error(`Feature with id "${feature.id}" already registered`);
    }
    this.features.set(feature.id, feature);
  }

  /**
   * Gets a feature by ID.
   */
  get(featureId: string): Feature | undefined {
    return this.features.get(featureId);
  }

  /**
   * Gets all registered features.
   */
  getAll(): Feature[] {
    return Array.from(this.features.values());
  }

  /**
   * Gets features that support a specific chain.
   */
  getForChain(chainId: string): Feature[] {
    return Array.from(this.features.values()).filter((feature) =>
      feature.supports(chainId)
    );
  }

  /**
   * Checks if a feature is registered.
   */
  has(featureId: string): boolean {
    return this.features.has(featureId);
  }
}

/**
 * Registry interface for plugin registration.
 */
export interface Registry {
  addChain(adapter: ChainAdapter): void;
  addFeature(feature: Feature): void;
}

/**
 * Combined registry implementation.
 */
export class CombinedRegistry implements Registry {
  constructor(
    private chainRegistry: ChainRegistry,
    private featureRegistry: FeatureRegistry
  ) {}

  addChain(adapter: ChainAdapter): void {
    this.chainRegistry.register(adapter);
  }

  addFeature(feature: Feature): void {
    this.featureRegistry.register(feature);
  }
}
