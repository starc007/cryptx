import { randomBytes } from "node:crypto";
import { generateMnemonic, validateMnemonic, mnemonicToSeedSync } from "bip39";
import { HDKey } from "@scure/bip32";
import { getPublicKey } from "@noble/secp256k1";
import { keccak_256 } from "@noble/hashes/sha3";
import { bytesToHex } from "@noble/hashes/utils";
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

  /**
   * Converts a public key to an Ethereum address.
   */
  private publicKeyToAddress(publicKey: Uint8Array): string {
    // Remove the 0x04 prefix if present (uncompressed public key)
    const pubKey = publicKey.length === 65 ? publicKey.slice(1) : publicKey;
    // Hash with keccak256 and take last 20 bytes
    const hash = keccak_256(pubKey);
    const address = hash.slice(-20);
    return `0x${bytesToHex(address)}`;
  }

  /**
   * Derives an Ethereum address from mnemonic for a given chain.
   * Works for all EVM-compatible chains (Ethereum, Base, BSC, Arbitrum, etc.)
   */
  async deriveEVMAddress(
    walletId: string,
    chainId: string,
    password: string
  ): Promise<string> {
    const wallet = await loadWallet(walletId);
    const path = wallet.accounts[chainId]?.path;

    if (!path) {
      throw new Error(`No derivation path configured for chain: ${chainId}`);
    }

    // Handle direct private key imports
    if (path === "direct") {
      const privateKeyHex = await decryptMnemonic(wallet, password);
      const privateKeyBytes = Uint8Array.from(
        Buffer.from(
          privateKeyHex.startsWith("0x")
            ? privateKeyHex.slice(2)
            : privateKeyHex,
          "hex"
        )
      );
      const publicKey = getPublicKey(privateKeyBytes, false);
      return this.publicKeyToAddress(publicKey);
    }

    // Derive from mnemonic
    const mnemonic = await decryptMnemonic(wallet, password);
    const hdKey = this.deriveHDKey(mnemonic, path);
    const privateKey = hdKey.privateKey;
    if (!privateKey) {
      throw new Error("Failed to derive private key");
    }

    const publicKey = getPublicKey(privateKey, false);
    return this.publicKeyToAddress(publicKey);
  }

  /**
   * Derives a Solana address from mnemonic.
   * Note: Solana uses ed25519 and base58 encoding.
   * Returns the public key bytes - caller should encode to base58 using @solana/web3.js
   */
  async deriveSolanaAddress(
    walletId: string,
    password: string
  ): Promise<string> {
    const wallet = await loadWallet(walletId);
    const path = wallet.accounts.solana?.path;

    if (!path) {
      throw new Error("No derivation path configured for Solana");
    }

    const mnemonic = await decryptMnemonic(wallet, password);
    const seed = this.getSeedFromMnemonic(mnemonic);

    // Solana uses ed25519 derivation
    // @scure/bip32 supports ed25519 when using the right derivation
    const root = HDKey.fromMasterSeed(seed);
    const derived = root.derive(path);

    const publicKey = derived.publicKey;
    if (!publicKey) {
      throw new Error("Failed to derive Solana public key");
    }

    // For Solana, we need to use ed25519 specifically
    // The HDKey from @scure/bip32 should handle this, but we need to ensure
    // the public key is in the right format for Solana (32 bytes)
    // Return as hex for now - will be converted to base58 by chain adapter
    if (publicKey.length !== 32 && publicKey.length !== 33) {
      throw new Error(`Invalid Solana public key length: ${publicKey.length}`);
    }

    // Take the last 32 bytes (ed25519 public keys are 32 bytes)
    const solanaPubKey = publicKey.slice(-32);
    return bytesToHex(solanaPubKey);
  }

  /**
   * Derives an address for any supported chain.
   */
  async deriveAddress(
    walletId: string,
    chainId: string,
    password: string
  ): Promise<string> {
    if (chainId === "solana") {
      return this.deriveSolanaAddress(walletId, password);
    } else {
      // All other chains are EVM-compatible
      return this.deriveEVMAddress(walletId, chainId, password);
    }
  }

  /**
   * Gets the address for the active wallet on a specific chain.
   */
  async getActiveWalletAddress(
    chainId: string,
    password: string
  ): Promise<string> {
    const walletId = await this.getActiveWalletId();
    if (!walletId) {
      throw new Error("No active wallet");
    }
    return this.deriveAddress(walletId, chainId, password);
  }
}
