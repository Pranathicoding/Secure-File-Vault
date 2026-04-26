import path from "node:path";

export const APP_USERNAME = process.env["APP_USERNAME"] || "admin";
export const APP_PASSWORD = process.env["APP_PASSWORD"] || "admin";
export const APP_EMAIL = process.env["APP_EMAIL"] || `${APP_USERNAME}@example.com`;

export const SESSION_SECRET =
  process.env["SESSION_SECRET"] || "dev-only-insecure-secret-change-me";

export const STORAGE_ROOT =
  process.env["STORAGE_ROOT"] || path.resolve(process.cwd(), "storage");
export const CATEGORIZED_DIR = path.join(STORAGE_ROOT, "categorized");
export const UPLOADS_DIR = path.join(STORAGE_ROOT, "uploads");
export const META_FILE = path.join(STORAGE_ROOT, "files.json");

export const ENCRYPTION_KEY =
  process.env["ENCRYPTION_KEY"] || "default-encryption-key-change-me-please";

export const BUILTIN_CATEGORIES = [
  "Images",
  "Videos",
  "Documents",
  "PDFs",
  "Code",
  "Resume",
  "Invoice",
  "Notes",
  "Others",
] as const;

export const SENSITIVE_CATEGORIES = new Set([
  "Invoice",
  "Medical",
  "Bank",
]);
