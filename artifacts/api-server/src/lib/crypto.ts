import crypto from "node:crypto";
import { ENCRYPTION_KEY } from "./config";

const ALGO = "aes-256-gcm";

function deriveKey(password: string, salt: Buffer): Buffer {
  return crypto.scryptSync(password, salt, 32);
}

export interface EncryptedPayload {
  algo: string;
  salt: string;
  iv: string;
  authTag: string;
  ciphertext: string;
}

export function encryptBufferWithPassword(
  data: Buffer,
  password: string,
): EncryptedPayload {
  const salt = crypto.randomBytes(16);
  const iv = crypto.randomBytes(12);
  const key = deriveKey(password, salt);
  const cipher = crypto.createCipheriv(ALGO, key, iv);
  const ciphertext = Buffer.concat([cipher.update(data), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return {
    algo: ALGO,
    salt: salt.toString("base64"),
    iv: iv.toString("base64"),
    authTag: authTag.toString("base64"),
    ciphertext: ciphertext.toString("base64"),
  };
}

export function decryptBufferWithPassword(
  payload: EncryptedPayload,
  password: string,
): Buffer | null {
  try {
    const salt = Buffer.from(payload.salt, "base64");
    const iv = Buffer.from(payload.iv, "base64");
    const authTag = Buffer.from(payload.authTag, "base64");
    const ciphertext = Buffer.from(payload.ciphertext, "base64");
    const key = deriveKey(password, salt);
    const decipher = crypto.createDecipheriv(payload.algo, key, iv) as crypto.DecipherGCM;
    decipher.setAuthTag(authTag);
    return Buffer.concat([decipher.update(ciphertext), decipher.final()]);
  } catch {
    return null;
  }
}

export function encryptBufferWithAppKey(data: Buffer): EncryptedPayload {
  return encryptBufferWithPassword(data, ENCRYPTION_KEY);
}

export function decryptBufferWithAppKey(
  payload: EncryptedPayload,
): Buffer | null {
  return decryptBufferWithPassword(payload, ENCRYPTION_KEY);
}

export function hashPassword(password: string): { hash: string; salt: string } {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto
    .scryptSync(password, salt, 64)
    .toString("hex");
  return { hash, salt };
}

export function verifyPassword(
  password: string,
  hash: string,
  salt: string,
): boolean {
  const expected = crypto.scryptSync(password, salt, 64).toString("hex");
  if (expected.length !== hash.length) return false;
  return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(hash));
}

export function generateToken(): string {
  return crypto.randomBytes(32).toString("hex");
}
