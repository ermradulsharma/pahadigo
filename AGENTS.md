# Tripdhara Engineering Guidelines

Project: **Tripdhara** (`tripdhara-web`) — Travel & Booking Platform (Next.js 16+ Web Admin/Public SSR + `/api/v1/` Mobile APIs for Traveller & Vendor apps).

## Core Invariants
- **Stack**: Next.js 16+ (App Router), React 19, Tailwind CSS v4 (`src/app/globals.css`), MongoDB (Mongoose 9), Upstash Redis & QStash, Razorpay, Cloudinary, Cloudflare R2, Pino, Zod v4.
- **Language**: Strict ESM JavaScript (`.js`, `.jsx`) with JSDoc. Never introduce TypeScript (`.ts`, `.tsx`).
- **Next.js 16 Convention**: Use `src/proxy.js`; never create deprecated `src/middleware.js`.
- **Domain Rules**: Detailed non-overlapping guidelines live in `.agents/rules/`.
- **Workflow Skills**: Step-by-step runbooks live in `.agents/skills/` (`api-endpoint-scaffold`, `jest-esm-testing`, `qstash-async-job`, `db-seeder-runner`, `deploy-verification`, `seo-audit`, `modern-web-guidance`).

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
