import { readFile, writeFile, mkdir } from "node:fs/promises";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { getWalletsPath } from "../config/paths.js";
import { encrypt, decrypt } from "./encryption.js";

/**
 * Encrypted wallet data stored on disk.
 */
export interface EncryptedWallet {
  /** Wallet ID */
  id: string;
  /** Wallet name */
  name: string;
  /** Encrypted mnemonic */
  encryptedMnemonic: string;
  /** Derivation paths per chain */
  accounts: Record<string, { path: string }>;
  /** Creation timestamp */
  createdAt: number;
}

/**
 * Saves an encrypted wallet to disk.
 */
export async function saveWallet(
  wallet: EncryptedWallet,
  password: string
): Promise<void> {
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
 * Decrypts a wallet's mnemonic.
 */
export async function decryptMnemonic(
  wallet: EncryptedWallet,
  password: string
): Promise<string> {
  return decrypt(wallet.encryptedMnemonic, password);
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
