import { randomBytes } from "node:crypto";
import { generateMnemonic, validateMnemonic, mnemonicToSeedSync } from "bip39";
import { HDKey } from "@scure/bip32";
import { getPublicKey } from "@noble/secp256k1";
import { keccak_256 } from "@noble/hashes/sha3";
import { bytesToHex } from "@noble/hashes/utils";
import { derivePath } from "ed25519-hd-key";
import nacl from "tweetnacl";
import bs58 from "bs58";
import {
  saveWallet,
  loadWallet,
  listWalletIds,
  decryptMnemonic,
  deleteWallet as deleteWalletFile,
  updateWalletAddresses,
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
   * No password for now; encryption can be added later.
   */
  async createWallet(name: string): Promise<{
    walletId: string;
    mnemonic: string;
  }> {
    const mnemonic = generateMnemonic();
    const walletId = randomBytes(16).toString("hex");

    const accounts: Record<string, { path: string }> = {};
    for (const [chainId, path] of Object.entries(DERIVATION_PATHS)) {
      accounts[chainId] = { path };
    }

    const wallet: EncryptedWallet = {
      id: walletId,
      name,
      mnemonic,
      accounts,
      createdAt: Date.now(),
    };

    await saveWallet(wallet);
    return { walletId, mnemonic };
  }

  /**
   * Imports a wallet from a mnemonic.
   * No password for now; encryption can be added later.
   */
  async importWalletFromMnemonic(name: string, mnemonic: string): Promise<string> {
    if (!validateMnemonic(mnemonic)) {
      throw new Error("Invalid mnemonic phrase");
    }

    const walletId = randomBytes(16).toString("hex");
    const accounts: Record<string, { path: string }> = {};
    for (const [chainId, path] of Object.entries(DERIVATION_PATHS)) {
      accounts[chainId] = { path };
    }

    const wallet: EncryptedWallet = {
      id: walletId,
      name,
      mnemonic: mnemonic.trim(),
      accounts,
      createdAt: Date.now(),
    };

    await saveWallet(wallet);
    return walletId;
  }

  /**
   * Imports a wallet from a private key (EVM chains only).
   * No password for now; encryption can be added later.
   */
  async importWalletFromPrivateKey(
    name: string,
    privateKey: string
  ): Promise<string> {
    const cleanKey = privateKey.startsWith("0x")
      ? privateKey.slice(2)
      : privateKey;
    if (cleanKey.length !== 64 || !/^[0-9a-fA-F]+$/.test(cleanKey)) {
      throw new Error("Invalid private key format");
    }

    const walletId = randomBytes(16).toString("hex");
    const accounts: Record<string, { path: string }> = {};
    for (const chainId of [
      "ethereum",
      "base",
      "bsc",
      "arbitrum",
      "arbitrum-sepolia",
    ]) {
      accounts[chainId] = { path: "direct" };
    }

    const wallet: EncryptedWallet = {
      id: walletId,
      name,
      privateKey: cleanKey,
      accounts,
      createdAt: Date.now(),
    };

    await saveWallet(wallet);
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
   * Gets the active wallet mnemonic or private key (for signing).
   * Password optional when wallet has plaintext mnemonic/privateKey.
   * WARNING: Never log or persist the returned value.
   */
  async getActiveWalletMnemonic(password?: string): Promise<string> {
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
   * Password optional when wallet has plaintext mnemonic/privateKey.
   */
  async deriveEVMAddress(
    walletId: string,
    chainId: string,
    password?: string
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
   * Derives a Solana address from mnemonic using ed25519 (SLIP-0010 / BIP44 501').
   * Returns base58-encoded public key (Solana standard).
   * Password optional when wallet has plaintext mnemonic.
   */
  async deriveSolanaAddress(
    walletId: string,
    password?: string
  ): Promise<string> {
    const wallet = await loadWallet(walletId);
    const path = wallet.accounts.solana?.path;

    if (!path) {
      throw new Error("No derivation path configured for Solana");
    }

    // Private-key-only wallets (EVM import) have no mnemonic; Solana not supported
    if (wallet.privateKey) {
      throw new Error("Solana derivation requires a mnemonic; this wallet was imported from a private key");
    }

    const mnemonic = await decryptMnemonic(wallet, password);
    const seed = this.getSeedFromMnemonic(mnemonic);
    // ed25519-hd-key expects seed as hex string (full 64-byte BIP39 seed)
    const seedHex = bytesToHex(seed);

    const { key: derivedSeed } = derivePath(path, seedHex);
    // derivedSeed is 32-byte Uint8Array for ed25519
    const keypair = nacl.sign.keyPair.fromSeed(derivedSeed);
    return bs58.encode(keypair.publicKey);
  }

  /**
   * Derives an address for any supported chain.
   * Password optional when wallet has plaintext mnemonic/privateKey.
   */
  async deriveAddress(
    walletId: string,
    chainId: string,
    password?: string
  ): Promise<string> {
    if (chainId === "solana") {
      return this.deriveSolanaAddress(walletId, password);
    } else {
      return this.deriveEVMAddress(walletId, chainId, password);
    }
  }

  /**
   * Gets the address for the active wallet on a specific chain.
   * Password optional when wallet has plaintext mnemonic/privateKey.
   */
  async getActiveWalletAddress(
    chainId: string,
    password?: string
  ): Promise<string> {
    const walletId = await this.getActiveWalletId();
    if (!walletId) {
      throw new Error("No active wallet");
    }
    return this.deriveAddress(walletId, chainId, password);
  }

  /**
   * Permanently deletes a wallet from disk.
   * If the deleted wallet was active, clears active wallet in config.
   */
  async deleteWallet(walletId: string): Promise<void> {
    const activeWalletId = await getActiveWalletId();
    await loadWallet(walletId); // verify exists
    await deleteWalletFile(walletId);
    if (activeWalletId === walletId) {
      await setActiveWallet(undefined);
    }
  }

  /**
   * Returns cached addresses for display (no password).
   * If wallet has addresses for all supported chains, returns them; otherwise null.
   */
  async getAddressesForDisplay(
    walletId: string
  ): Promise<Record<string, string> | null> {
    const wallet = await loadWallet(walletId);
    const cached = wallet.addresses;
    if (!cached) return null;
    for (const chain of Object.keys(DERIVATION_PATHS)) {
      if (!cached[chain]) return null;
    }
    return cached;
  }

  /**
   * Derives addresses for all chains, caches them in the wallet file, and returns them.
   * Password optional when wallet has plaintext mnemonic/privateKey.
   */
  async deriveAndCacheAddresses(
    walletId: string,
    password?: string
  ): Promise<Record<string, string>> {
    const result: Record<string, string> = {};
    for (const chain of Object.keys(DERIVATION_PATHS)) {
      const address = await this.deriveAddress(walletId, chain, password);
      result[chain] = address;
    }
    await updateWalletAddresses(walletId, result);
    return result;
  }
}
