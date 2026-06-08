# AGENTS.md

## Cursor Cloud specific instructions

### Overview

This is **推しでスイカゲーム (Oshi de Suika Game)** — a client-side-only React + Vite web app. There is no backend, no database, and no external services required. All state is stored in `localStorage`.

### Commands

Standard commands are defined in `package.json`:

- **Dev server**: `npm run dev` (Vite dev server on port 5173 with `--host`)
- **Lint**: `npm run lint` (ESLint 9)
- **Build**: `npm run build` (Vite production build to `dist/`)
- **Preview**: `npm run preview` (serves the production build locally)

### Notes

- There are pre-existing lint errors (`no-unused-vars`) and warnings (`react-hooks/exhaustive-deps`) in `GameCanvas.jsx` and `PhotoUpload.jsx`. These are not regressions — they exist in the baseline code.
- The `wrangler` dependency in `package.json` is only used for Cloudflare Pages deployment and is not needed for local development.
- No automated test suite exists in this codebase. Manual testing via the browser is the primary validation method.
- The game requires uploading at least one photo before gameplay can begin. Photos are cropped to circles via Canvas API.
