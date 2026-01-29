import { randomBytes } from "node:crypto";
import { generateMnemonic, validateMnemonic, mnemonicToSeedSync } from "bip39";
import { HDKey } from "@scure/bip32";
import {
  saveWallet,
  loadWallet,
  listWalletIds,
  decryptMnemonic,
  encryptMnemonic,
  type EncryptedWallet,
} from "./keystore.js";
import { setActiveWallet, getActiveWalletId } from "../config/config.js";
import type { Wallet } from "../primitives/wallet.js";

/**
 * Standard derivation paths per chain.
 */
const DERIVATION_PATHS: Record<string, string> = {
  ethereum: "m/44'/60'/0'/0/0",
  base: "m/44'/60'/0'/0/0", // Same as Ethereum
  bsc: "m/44'/60'/0'/0/0", // Same as Ethereum
  arbitrum: "m/44'/60'/0'/0/0", // Same as Ethereum
  "arbitrum-sepolia": "m/44'/60'/0'/0/0", // Same as Ethereum
  solana: "m/44'/501'/0'/0'",
};

/**
 * Wallet service - chain-agnostic wallet management.
 * Does not derive chain-specific keys; that's delegated to chain adapters.
 */
export class WalletService {
  /**
   * Creates a new wallet with a generated mnemonic.
   */
  async createWallet(
    name: string,
    password: string
  ): Promise<{ walletId: string; mnemonic: string }> {
    // Generate mnemonic
    const mnemonic = generateMnemonic();

    // Create wallet ID
    const walletId = randomBytes(16).toString("hex");

    // Encrypt mnemonic
    const encryptedMnemonic = await encryptMnemonic(mnemonic, password);

    // Create accounts metadata with default derivation paths
    const accounts: Record<string, { path: string }> = {};
    for (const [chainId, path] of Object.entries(DERIVATION_PATHS)) {
      accounts[chainId] = { path };
    }

    // Save wallet
    const encryptedWallet: EncryptedWallet = {
      id: walletId,
      name,
      encryptedMnemonic,
      accounts,
      createdAt: Date.now(),
    };

    await saveWallet(encryptedWallet, password);

    return { walletId, mnemonic };
  }

  /**
   * Imports a wallet from a mnemonic.
   */
  async importWalletFromMnemonic(
    name: string,
    mnemonic: string,
    password: string
  ): Promise<string> {
    // Validate mnemonic
    if (!validateMnemonic(mnemonic)) {
      throw new Error("Invalid mnemonic phrase");
    }

    // Create wallet ID
    const walletId = randomBytes(16).toString("hex");

    // Encrypt mnemonic
    const encryptedMnemonic = await encryptMnemonic(mnemonic, password);

    // Create accounts metadata with default derivation paths
    const accounts: Record<string, { path: string }> = {};
    for (const [chainId, path] of Object.entries(DERIVATION_PATHS)) {
      accounts[chainId] = { path };
    }

    // Save wallet
    const encryptedWallet: EncryptedWallet = {
      id: walletId,
      name,
      encryptedMnemonic,
      accounts,
      createdAt: Date.now(),
    };

    await saveWallet(encryptedWallet, password);

    return walletId;
  }

  /**
   * Imports a wallet from a private key (EVM chains only).
   * Creates a single-account wallet for EVM chains.
   */
  async importWalletFromPrivateKey(
    name: string,
    privateKey: string,
    password: string
  ): Promise<string> {
    // Validate private key format (should be hex, 64 chars without 0x)
    const cleanKey = privateKey.startsWith("0x")
      ? privateKey.slice(2)
      : privateKey;
    if (cleanKey.length !== 64 || !/^[0-9a-fA-F]+$/.test(cleanKey)) {
      throw new Error("Invalid private key format");
    }

    // For private key import, we can't derive a mnemonic
    // Instead, we'll store the encrypted private key directly
    // This is a simplified approach - in production, you might want a different structure
    const walletId = randomBytes(16).toString("hex");
    const encryptedPrivateKey = await encryptMnemonic(privateKey, password);

    // Create accounts for EVM chains only
    const accounts: Record<string, { path: string }> = {};
    for (const chainId of [
      "ethereum",
      "base",
      "bsc",
      "arbitrum",
      "arbitrum-sepolia",
    ]) {
      accounts[chainId] = { path: "direct" }; // Special marker for direct private key
    }

    const encryptedWallet: EncryptedWallet = {
      id: walletId,
      name,
      encryptedMnemonic: encryptedPrivateKey, // Reusing field for private key
      accounts,
      createdAt: Date.now(),
    };

    await saveWallet(encryptedWallet, password);

    return walletId;
  }

  /**
   * Lists all wallets.
   */
  async listWallets(): Promise<
    Array<{ id: string; name: string; createdAt: number }>
  > {
    const walletIds = await listWalletIds();
    const wallets = [];

    for (const walletId of walletIds) {
      try {
        const wallet = await loadWallet(walletId);
        wallets.push({
          id: wallet.id,
          name: wallet.name,
          createdAt: wallet.createdAt,
        });
      } catch (error) {
        // Skip corrupted wallets
        console.warn(`Failed to load wallet ${walletId}:`, error);
      }
    }

    return wallets.sort((a, b) => a.createdAt - b.createdAt);
  }

  /**
   * Sets the active wallet.
   */
  async setActiveWallet(walletId: string | undefined): Promise<void> {
    if (walletId) {
      // Verify wallet exists
      await loadWallet(walletId);
    }
    await setActiveWallet(walletId);
  }

  /**
   * Gets the active wallet ID.
   */
  async getActiveWalletId(): Promise<string | undefined> {
    return getActiveWalletId();
  }

  /**
   * Gets the active wallet (decrypted mnemonic).
   * This is used by chain adapters to derive keys.
   * WARNING: Never log or persist the returned mnemonic.
   */
  async getActiveWalletMnemonic(password: string): Promise<string> {
    const walletId = await this.getActiveWalletId();
    if (!walletId) {
      throw new Error("No active wallet");
    }

    const wallet = await loadWallet(walletId);
    return decryptMnemonic(wallet, password);
  }

  /**
   * Gets wallet metadata (without decrypting).
   */
  async getWallet(walletId: string): Promise<EncryptedWallet> {
    return loadWallet(walletId);
  }

  /**
   * Gets derivation path for a chain.
   */
  async getDerivationPath(
    walletId: string,
    chainId: string
  ): Promise<string | null> {
    const wallet = await loadWallet(walletId);
    return wallet.accounts[chainId]?.path || null;
  }

  /**
   * Gets the seed from mnemonic (for chain adapters that need it).
   */
  getSeedFromMnemonic(mnemonic: string): Uint8Array {
    return mnemonicToSeedSync(mnemonic);
  }

  /**
   * Derives an HD key from mnemonic (for EVM chains).
   * This is a helper for chain adapters.
   */
  deriveHDKey(mnemonic: string, path: string): HDKey {
    const seed = this.getSeedFromMnemonic(mnemonic);
    const root = HDKey.fromMasterSeed(seed);
    return root.derive(path);
  }
}
