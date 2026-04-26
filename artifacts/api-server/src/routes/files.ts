import { Router, type IRouter } from "express";
import multer from "multer";
import fs from "node:fs/promises";
import path from "node:path";
import { requireAuth } from "../middlewares/auth";
import { classifyByName, isAutoCreated } from "../lib/classifier";
import {
  absoluteFromRelative,
  deleteStoredFile,
  loadMeta,
  newId,
  saveMeta,
  uniqueDestPath,
  type StoredFile,
} from "../lib/storage";
import {
  encryptBufferWithPassword,
  decryptBufferWithPassword,
  hashPassword,
  verifyPassword,
} from "../lib/crypto";
import { CATEGORIZED_DIR, UPLOADS_DIR } from "../lib/config";
import { consumeDownloadToken, issueDownloadToken } from "../lib/tokens";

const upload = multer({
  dest: UPLOADS_DIR,
  limits: { fileSize: 100 * 1024 * 1024 },
});

const router: IRouter = Router();

function toFileItem(stored: StoredFile, basePath = "/api"): {
  id: string;
  name: string;
  category: string;
  size: number;
  mimeType: string;
  locked: boolean;
  encrypted: boolean;
  uploadedAt: string;
  downloadUrl?: string;
} {
  return {
    id: stored.id,
    name: stored.name,
    category: stored.category,
    size: stored.size,
    mimeType: stored.mimeType,
    locked: stored.locked,
    encrypted: stored.encrypted,
    uploadedAt: stored.uploadedAt,
    downloadUrl: stored.locked
      ? undefined
      : `${basePath}/files/${stored.id}/download`,
  };
}

// Public download (non-locked files only)
router.get("/files/:id/download", async (req, res) => {
  const session = req.session as { authenticated?: boolean } | undefined;
  if (!session?.authenticated) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }
  const meta = await loadMeta();
  const stored = meta.files.find((f) => f.id === req.params["id"]);
  if (!stored) {
    res.status(404).json({ error: "File not found" });
    return;
  }
  if (stored.locked) {
    res.status(403).json({ error: "This file is locked" });
    return;
  }
  const abs = absoluteFromRelative(stored.relativePath);
  res.setHeader("Content-Type", stored.mimeType);
  res.setHeader(
    "Content-Disposition",
    `attachment; filename="${stored.name.replace(/"/g, "")}"`,
  );
  res.sendFile(abs);
});

// Token-based download for locked/encrypted files
router.get("/files/download/token/:token", async (req, res) => {
  const entry = consumeDownloadToken(req.params["token"]!);
  if (!entry) {
    res.status(401).json({ error: "Invalid or expired download token" });
    return;
  }
  const meta = await loadMeta();
  const stored = meta.files.find((f) => f.id === entry.fileId);
  if (!stored) {
    res.status(404).json({ error: "File not found" });
    return;
  }
  const abs = absoluteFromRelative(stored.relativePath);
  if (stored.encryptedWithPassword && stored.encryptionMeta) {
    const ciphertext = await fs.readFile(abs);
    const decrypted = decryptBufferWithPassword(
      {
        ...stored.encryptionMeta,
        ciphertext: ciphertext.toString("base64"),
      },
      entry.password,
    );
    if (!decrypted) {
      res.status(401).json({ error: "Decryption failed" });
      return;
    }
    res.setHeader("Content-Type", stored.mimeType);
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${stored.name.replace(/"/g, "")}"`,
    );
    res.send(decrypted);
    return;
  }
  res.setHeader("Content-Type", stored.mimeType);
  res.setHeader(
    "Content-Disposition",
    `attachment; filename="${stored.name.replace(/"/g, "")}"`,
  );
  res.sendFile(abs);
});

router.use(requireAuth);

router.get("/files", async (req, res) => {
  const meta = await loadMeta();
  const q = (req.query["q"] as string | undefined)?.toLowerCase().trim();
  const category = (req.query["category"] as string | undefined)?.trim();
  let files = meta.files;
  if (category) {
    files = files.filter(
      (f) => f.category.toLowerCase() === category.toLowerCase(),
    );
  }
  if (q) {
    files = files.filter((f) => f.name.toLowerCase().includes(q));
  }
  files = [...files].sort((a, b) =>
    b.uploadedAt.localeCompare(a.uploadedAt),
  );
  res.json({ files: files.map((f) => toFileItem(f)) });
});

router.post("/files/upload", upload.single("file"), async (req, res) => {
  const file = req.file;
  if (!file) {
    res.status(400).json({ error: "No file uploaded" });
    return;
  }
  const lock = String(req.body?.lock || "false") === "true";
  const password = (req.body?.password as string | undefined)?.trim() || "";
  if (lock && !password) {
    await fs.unlink(file.path).catch(() => undefined);
    res.status(400).json({ error: "Password required when locking a file" });
    return;
  }

  const originalName = file.originalname;
  const category = classifyByName(originalName);
  const ext = path.extname(originalName);

  let destPath: string;
  let storedSize = file.size;
  let encryptionMeta: StoredFile["encryptionMeta"] | undefined;

  if (lock) {
    // Encrypt the file with the supplied password and store as .enc
    const buffer = await fs.readFile(file.path);
    const payload = encryptBufferWithPassword(buffer, password);
    destPath = await uniqueDestPath(category, `${originalName}.enc`);
    const cipherBuf = Buffer.from(payload.ciphertext, "base64");
    await fs.writeFile(destPath, cipherBuf);
    storedSize = cipherBuf.length;
    encryptionMeta = {
      algo: payload.algo,
      salt: payload.salt,
      iv: payload.iv,
      authTag: payload.authTag,
    };
    await fs.unlink(file.path).catch(() => undefined);
  } else {
    destPath = await uniqueDestPath(category, originalName);
    await fs.rename(file.path, destPath);
  }

  const relativePath = path.relative(CATEGORIZED_DIR, destPath);

  let passwordHash: string | undefined;
  let passwordSalt: string | undefined;
  if (lock) {
    const h = hashPassword(password);
    passwordHash = h.hash;
    passwordSalt = h.salt;
  }

  const meta = await loadMeta();
  const stored: StoredFile = {
    id: newId(),
    name: originalName,
    category,
    size: storedSize,
    mimeType: file.mimetype || "application/octet-stream",
    uploadedAt: new Date().toISOString(),
    relativePath,
    locked: lock,
    encrypted: lock,
    encryptedWithPassword: lock,
    encryptionMeta,
    passwordHash,
    passwordSalt,
    originalExt: ext,
  };
  meta.files.push(stored);
  await saveMeta(meta);

  res.json(toFileItem(stored));
});

router.post("/files/:id/unlock", async (req, res) => {
  const meta = await loadMeta();
  const stored = meta.files.find((f) => f.id === req.params["id"]);
  if (!stored) {
    res.status(404).json({ error: "File not found" });
    return;
  }
  if (!stored.locked) {
    res.status(400).json({ error: "File is not locked" });
    return;
  }
  const password = (req.body?.password as string | undefined) || "";
  if (
    !stored.passwordHash ||
    !stored.passwordSalt ||
    !verifyPassword(password, stored.passwordHash, stored.passwordSalt)
  ) {
    res.status(401).json({ error: "Incorrect password" });
    return;
  }
  const { token, expiresAt } = issueDownloadToken(stored.id, password);
  res.json({
    downloadUrl: `/api/files/download/token/${token}`,
    expiresAt: expiresAt.toISOString(),
  });
});

router.delete("/files/:id", async (req, res) => {
  const meta = await loadMeta();
  const idx = meta.files.findIndex((f) => f.id === req.params["id"]);
  if (idx === -1) {
    res.status(404).json({ error: "File not found" });
    return;
  }
  await deleteStoredFile(meta.files[idx]!);
  meta.files.splice(idx, 1);
  await saveMeta(meta);
  res.json({ message: "Deleted" });
});

router.get("/categories", async (_req, res) => {
  const meta = await loadMeta();
  const map = new Map<string, { count: number; totalSize: number }>();
  for (const f of meta.files) {
    const entry = map.get(f.category) || { count: 0, totalSize: 0 };
    entry.count += 1;
    entry.totalSize += f.size;
    map.set(f.category, entry);
  }
  // Always include built-in categories even if empty
  const builtin = [
    "Images",
    "Videos",
    "Documents",
    "PDFs",
    "Code",
    "Resume",
    "Invoice",
    "Notes",
    "Others",
  ];
  for (const name of builtin) {
    if (!map.has(name)) map.set(name, { count: 0, totalSize: 0 });
  }
  const categories = Array.from(map.entries())
    .map(([name, v]) => ({
      name,
      count: v.count,
      totalSize: v.totalSize,
      autoCreated: isAutoCreated(name),
    }))
    .sort((a, b) => {
      if (a.autoCreated !== b.autoCreated) return a.autoCreated ? 1 : -1;
      return a.name.localeCompare(b.name);
    });
  res.json({ categories });
});

router.get("/dashboard", async (_req, res) => {
  const meta = await loadMeta();
  const totalFiles = meta.files.length;
  const totalSize = meta.files.reduce((acc, f) => acc + f.size, 0);
  const lockedCount = meta.files.filter((f) => f.locked).length;

  const map = new Map<string, { count: number; totalSize: number }>();
  for (const f of meta.files) {
    const entry = map.get(f.category) || { count: 0, totalSize: 0 };
    entry.count += 1;
    entry.totalSize += f.size;
    map.set(f.category, entry);
  }
  const categories = Array.from(map.entries())
    .map(([name, v]) => ({
      name,
      count: v.count,
      totalSize: v.totalSize,
      autoCreated: isAutoCreated(name),
    }))
    .sort((a, b) => b.count - a.count);

  const recentFiles = [...meta.files]
    .sort((a, b) => b.uploadedAt.localeCompare(a.uploadedAt))
    .slice(0, 8)
    .map((f) => toFileItem(f));

  res.json({
    totalFiles,
    totalSize,
    lockedCount,
    categories,
    recentFiles,
  });
});

export default router;
