# Workspace

## Overview

FileVault — an AI-style File Organizer with login/logout, password-locked file encryption, and automatic category folder creation.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5 (with `express-session` and `multer`)
- **Frontend**: React + Vite + Tailwind + wouter + TanStack Query
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)
- **File storage**: local filesystem under `storage/categorized/<Category>/`
- **Encryption**: AES-256-GCM via Node `crypto` for locked files

## Auth

- Session-cookie auth (`express-session`, cookie `fv.sid`).
- Default credentials: **`admin@example.com`** / **`admin`**.
- Override with environment variables:
  - `APP_USERNAME` — display username for the session
  - `APP_PASSWORD` — required password
  - `APP_EMAIL` — (optional) suggested email shown on login
  - `SESSION_SECRET` — sign session cookies (already set in env)
  - `ENCRYPTION_KEY` — fallback key for app-level encryption
- Login accepts an `email` (any well-formed email, the email itself is not stored as a credential) and a `password` (must equal `APP_PASSWORD`).

## File organization

- Built-in categories: Images, Videos, Documents, PDFs, Code, Resume, Invoice, Notes, Others.
- Files are auto-classified by extension and filename keywords (e.g. `resume`, `invoice`, `bank`, `medical` keywords).
- Brand-new category folders (e.g. `Audio`, `Spreadsheets`, `Presentations`, `Archives`, `Medical`, `Bank`) are auto-created on first matching upload and flagged `autoCreated: true` in the API.

## Locked files

- Each file can be locked with its own password at upload time.
- Locked files are encrypted at rest with AES-256-GCM using a key derived from the user-supplied password (scrypt + salt).
- Downloading a locked file requires posting the password to `/api/files/:id/unlock` and using the returned single-use, 5-minute download token.

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/api-server run dev` — run API server locally

See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details.
