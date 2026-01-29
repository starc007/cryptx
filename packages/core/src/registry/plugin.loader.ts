import { existsSync } from "node:fs";
import { join } from "node:path";
import type { Registry } from "./feature.registry.js";
import { getPluginsPath } from "../config/paths.js";

/**
 * Plugin registration function signature.
 */
export type PluginRegisterFunction = (
  registry: Registry
) => void | Promise<void>;

/**
 * Plugin module interface.
 */
export interface PluginModule {
  register: PluginRegisterFunction;
}

/**
 * Plugin loader - loads and registers plugins from various sources.
 */
export class PluginLoader {
  private loadedPaths: Set<string> = new Set();

  /**
   * Loads plugins from a directory.
   */
  async loadFromDirectory(
    directory: string,
    registry: Registry
  ): Promise<void> {
    if (!existsSync(directory)) {
      return;
    }

    // For now, we'll load from built packages
    // In the future, this could scan for plugin manifests
    // For built-in plugins, we'll load them explicitly
  }

  /**
   * Loads a plugin from a specific path.
   */
  async loadPlugin(pluginPath: string, registry: Registry): Promise<void> {
    // Avoid loading the same plugin twice
    if (this.loadedPaths.has(pluginPath)) {
      return;
    }

    try {
      // Dynamic import
      const module = (await import(pluginPath)) as PluginModule;

      if (typeof module.register !== "function") {
        throw new Error(
          `Plugin at ${pluginPath} does not export a register function`
        );
      }

      await module.register(registry);
      this.loadedPaths.add(pluginPath);
    } catch (error) {
      console.warn(`Failed to load plugin from ${pluginPath}:`, error);
      // Don't throw - allow other plugins to load
    }
  }

  /**
   * Loads plugins from user's plugin directory.
   */
  async loadUserPlugins(registry: Registry): Promise<void> {
    const pluginsPath = getPluginsPath();
    if (!existsSync(pluginsPath)) {
      return;
    }

    // TODO: Scan directory and load plugins
    // For now, this is a placeholder
  }

  /**
   * Loads built-in plugins from package paths.
   */
  async loadBuiltInPlugins(
    pluginPaths: string[],
    registry: Registry
  ): Promise<void> {
    for (const path of pluginPaths) {
      await this.loadPlugin(path, registry);
    }
  }
}
