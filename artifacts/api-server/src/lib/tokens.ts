// In-memory short-lived tokens that authorize a single download of a locked file.
import { generateToken } from "./crypto";

interface TokenEntry {
  fileId: string;
  password: string;
  expiresAt: number;
}

const TOKEN_TTL_MS = 5 * 60 * 1000;
const tokens = new Map<string, TokenEntry>();

export function issueDownloadToken(fileId: string, password: string): {
  token: string;
  expiresAt: Date;
} {
  const token = generateToken();
  const expiresAt = Date.now() + TOKEN_TTL_MS;
  tokens.set(token, { fileId, password, expiresAt });
  return { token, expiresAt: new Date(expiresAt) };
}

export function consumeDownloadToken(token: string): TokenEntry | null {
  const entry = tokens.get(token);
  if (!entry) return null;
  if (entry.expiresAt < Date.now()) {
    tokens.delete(token);
    return null;
  }
  // Single-use: remove after read
  tokens.delete(token);
  return entry;
}
