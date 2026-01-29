import { webcrypto } from "node:crypto";

type CryptoKey = Awaited<ReturnType<typeof webcrypto.subtle.importKey>>;

/**
 * Derives a key from a password using PBKDF2.
 */
async function deriveKey(
  password: string,
  salt: Uint8Array
): Promise<CryptoKey> {
  const encoder = new TextEncoder();
  const keyMaterial = await webcrypto.subtle.importKey(
    "raw",
    encoder.encode(password),
    "PBKDF2",
    false,
    ["deriveBits", "deriveKey"]
  );

  return webcrypto.subtle.deriveKey(
    {
      name: "PBKDF2",
      salt,
      iterations: 100000,
      hash: "SHA-256",
    },
    keyMaterial,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
}

/**
 * Encrypts data using AES-GCM with a password.
 * Returns base64-encoded string with salt and IV prepended.
 */
export async function encrypt(data: string, password: string): Promise<string> {
  const encoder = new TextEncoder();
  const salt = webcrypto.getRandomValues(new Uint8Array(16));
  const iv = webcrypto.getRandomValues(new Uint8Array(12));

  const key = await deriveKey(password, salt);
  const encrypted = await webcrypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    key,
    encoder.encode(data)
  );

  // Format: base64(salt) + ":" + base64(iv) + ":" + base64(encrypted)
  const saltB64 = Buffer.from(salt).toString("base64");
  const ivB64 = Buffer.from(iv).toString("base64");
  const encryptedB64 = Buffer.from(encrypted).toString("base64");

  return `${saltB64}:${ivB64}:${encryptedB64}`;
}

/**
 * Decrypts data encrypted with encrypt().
 */
export async function decrypt(
  encrypted: string,
  password: string
): Promise<string> {
  const parts = encrypted.split(":");
  if (parts.length !== 3) {
    throw new Error("Invalid encrypted data format");
  }

  const [saltB64, ivB64, encryptedB64] = parts;
  const salt = Buffer.from(saltB64, "base64");
  const iv = Buffer.from(ivB64, "base64");
  const encryptedData = Buffer.from(encryptedB64, "base64");

  const key = await deriveKey(password, salt);
  const decrypted = await webcrypto.subtle.decrypt(
    { name: "AES-GCM", iv },
    key,
    encryptedData
  );

  const decoder = new TextDecoder();
  return decoder.decode(decrypted);
}
