import fs from "node:fs/promises";
import fsSync from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { CATEGORIZED_DIR, META_FILE, STORAGE_ROOT, UPLOADS_DIR } from "./config";
import type { EncryptedPayload } from "./crypto";

export interface StoredFile {
  id: string;
  name: string;
  category: string;
  size: number;
  mimeType: string;
  uploadedAt: string;
  // Storage path relative to CATEGORIZED_DIR
  relativePath: string;
  locked: boolean;
  encrypted: boolean;
  // For locked files: per-file password verification
  passwordHash?: string;
  passwordSalt?: string;
  // For encrypted files: encryption envelope (when locked w/ password)
  encryptedWithPassword?: boolean;
  encryptionMeta?: Omit<EncryptedPayload, "ciphertext">;
  // Original extension for download filename
  originalExt: string;
}

export interface MetaDB {
  files: StoredFile[];
}

let cache: MetaDB | null = null;

async function ensureDirs(): Promise<void> {
  await fs.mkdir(STORAGE_ROOT, { recursive: true });
  await fs.mkdir(CATEGORIZED_DIR, { recursive: true });
  await fs.mkdir(UPLOADS_DIR, { recursive: true });
}

export async function ensureCategoryDir(category: string): Promise<string> {
  const safe = sanitizeCategory(category);
  const dir = path.join(CATEGORIZED_DIR, safe);
  await fs.mkdir(dir, { recursive: true });
  return dir;
}

export function sanitizeCategory(name: string): string {
  return name.replace(/[^a-zA-Z0-9 _-]/g, "").trim() || "Others";
}

export function sanitizeFilename(name: string): string {
  return name.replace(/[/\\?%*:|"<>]/g, "_");
}

export async function loadMeta(): Promise<MetaDB> {
  if (cache) return cache;
  await ensureDirs();
  if (!fsSync.existsSync(META_FILE)) {
    cache = { files: [] };
    await saveMeta(cache);
    return cache;
  }
  const raw = await fs.readFile(META_FILE, "utf8");
  try {
    cache = JSON.parse(raw) as MetaDB;
  } catch {
    cache = { files: [] };
  }
  if (!cache.files) cache.files = [];
  return cache;
}

export async function saveMeta(meta: MetaDB): Promise<void> {
  cache = meta;
  await ensureDirs();
  await fs.writeFile(META_FILE, JSON.stringify(meta, null, 2), "utf8");
}

export function newId(): string {
  return crypto.randomBytes(8).toString("hex");
}

export async function uniqueDestPath(
  category: string,
  filename: string,
): Promise<string> {
  const dir = await ensureCategoryDir(category);
  const safeName = sanitizeFilename(filename);
  let candidate = path.join(dir, safeName);
  let counter = 1;
  const ext = path.extname(safeName);
  const stem = safeName.slice(0, safeName.length - ext.length);
  while (fsSync.existsSync(candidate)) {
    candidate = path.join(dir, `${stem}-${counter}${ext}`);
    counter += 1;
  }
  return candidate;
}

export function absoluteFromRelative(relPath: string): string {
  return path.join(CATEGORIZED_DIR, relPath);
}

export async function deleteStoredFile(stored: StoredFile): Promise<void> {
  const abs = absoluteFromRelative(stored.relativePath);
  if (fsSync.existsSync(abs)) {
    await fs.unlink(abs);
  }
}
