import { readFile, writeFile, mkdir, unlink } from "node:fs/promises";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { getWalletsPath } from "../config/paths.js";
import { encrypt, decrypt } from "./encryption.js";

/**
 * Wallet data stored on disk.
 * When encryption is disabled: mnemonic or privateKey is stored in plaintext.
 * When encryption is enabled later: encryptedMnemonic will be used.
 */
export interface EncryptedWallet {
  /** Wallet ID */
  id: string;
  /** Wallet name */
  name: string;
  /** Encrypted mnemonic (when encryption is used) */
  encryptedMnemonic?: string;
  /** Plaintext mnemonic (when encryption is disabled) */
  mnemonic?: string;
  /** Plaintext private key for EVM direct import (when encryption is disabled) */
  privateKey?: string;
  /** Derivation paths per chain */
  accounts: Record<string, { path: string }>;
  /** Creation timestamp */
  createdAt: number;
  /** Cached derived addresses (public, no password needed to show) */
  addresses?: Record<string, string>;
}

/**
 * Saves a wallet to disk (plaintext for now; encryption can be added later).
 */
export async function saveWallet(wallet: EncryptedWallet): Promise<void> {
  const walletsPath = getWalletsPath();
  if (!existsSync(walletsPath)) {
    await mkdir(walletsPath, { recursive: true });
  }

  const walletPath = join(walletsPath, `${wallet.id}.json`);
  await writeFile(walletPath, JSON.stringify(wallet, null, 2) + "\n", "utf-8");
}

/**
 * Loads an encrypted wallet from disk.
 */
export async function loadWallet(walletId: string): Promise<EncryptedWallet> {
  const walletPath = join(getWalletsPath(), `${walletId}.json`);
  if (!existsSync(walletPath)) {
    throw new Error(`Wallet not found: ${walletId}`);
  }

  const content = await readFile(walletPath, "utf-8");
  return JSON.parse(content) as EncryptedWallet;
}

/**
 * Lists all wallet IDs.
 */
export async function listWalletIds(): Promise<string[]> {
  const walletsPath = getWalletsPath();
  if (!existsSync(walletsPath)) {
    return [];
  }

  const files = await import("node:fs/promises");
  const entries = await files.readdir(walletsPath);
  return entries
    .filter((entry) => entry.endsWith(".json"))
    .map((entry) => entry.replace(/\.json$/, ""));
}

/**
 * Returns the wallet's mnemonic or private key (for signing).
 * When wallet has plaintext mnemonic/privateKey, password is not needed.
 * When wallet uses encryption, password is required.
 */
export async function decryptMnemonic(
  wallet: EncryptedWallet,
  password?: string
): Promise<string> {
  if (wallet.mnemonic) return wallet.mnemonic;
  if (wallet.privateKey) return wallet.privateKey;
  if (wallet.encryptedMnemonic && password !== undefined) {
    return decrypt(wallet.encryptedMnemonic, password);
  }
  throw new Error("Wallet requires a password to unlock");
}

/**
 * Encrypts a mnemonic for storage.
 */
export async function encryptMnemonic(
  mnemonic: string,
  password: string
): Promise<string> {
  return encrypt(mnemonic, password);
}

/**
 * Deletes a wallet file from disk.
 * Does not clear active wallet in config; caller should do that if needed.
 */
export async function deleteWallet(walletId: string): Promise<void> {
  const walletPath = join(getWalletsPath(), `${walletId}.json`);
  if (!existsSync(walletPath)) {
    throw new Error(`Wallet not found: ${walletId}`);
  }
  await unlink(walletPath);
}

/**
 * Updates cached addresses for a wallet (public data only).
 * Reads wallet file, sets addresses, writes back without re-encrypting.
 */
export async function updateWalletAddresses(
  walletId: string,
  addresses: Record<string, string>
): Promise<void> {
  const wallet = await loadWallet(walletId);
  const updated = { ...wallet, addresses };
  const walletsPath = getWalletsPath();
  if (!existsSync(walletsPath)) {
    await mkdir(walletsPath, { recursive: true });
  }
  const walletPath = join(walletsPath, `${walletId}.json`);
  await writeFile(
    walletPath,
    JSON.stringify(updated, null, 2) + "\n",
    "utf-8"
  );
}
