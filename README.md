# Streakly

A TikTok streak reminder dashboard built with Lovable, TanStack Start, React, TypeScript, Tailwind CSS, and Supabase.

> **TikTok integration limitation:** this project does not retrieve personal TikTok streak data or send TikTok DMs automatically. It provides manual streak confirmations, contact management, schedules, and reminders. No unofficial endpoints, browser automation, or session-cookie handling are used.

## Current project status

This repository is a checkpoint export of the Lovable project **Streakly Reminder Hub**. Lovable generation stopped because its workspace ran out of credits; this is a recoverable in-progress project, not a finished product.

## Continue in Lovable

1. Sign in to the Lovable account that has available credits.
2. Create a new project by importing/cloning this GitHub repository: [FuMohAFuh/tiktokstreak](https://github.com/FuMohAFuh/tiktokstreak).
3. Let Lovable inspect the existing app before making changes.
4. Ask it to continue the incomplete implementation using the handoff prompt below.

### Handoff prompt for Lovable

```text
Clone/import the existing repository FuMohAFuh/tiktokstreak and continue the existing Streakly project from its current code. Do not start over and do not replace working code without inspecting it first.

First audit the entire repository, identify what is already implemented and what remains incomplete, inspect the roadmap.md and AGENTS.md, then continue the existing application. Preserve the current dark premium dashboard design, Arabic RTL layout, TanStack Start + React + TypeScript architecture, Supabase authentication/database setup, and all existing functionality.

Finish and test:
- Google sign-in for Streakly itself, protected routes, session persistence, sign-out, and profile state.
- Contact CRUD, TikTok handles, manual sent/received confirmations, notes, and status.
- Daily recurring schedules with timezone-aware calculations, AM/PM and 24-hour display, enable/disable, and edit/delete.
- Reminder inbox, due/upcoming/completed states, snooze/dismiss/complete, activity history, and accurate next-due display.
- Settings, timezone preferences, notification permission handling, and account data export/delete.
- Responsive mobile/desktop layouts, empty/loading/error states, accessibility, 404, and robust validation.
- Run tests, lint, typecheck, and production build; fix all failures before reporting completion.

Security requirements:
- Keep all user data owner-scoped with RLS and authenticated server-side operations.
- Never commit .env files, credentials, API keys, or service-role secrets.
- Never ask for TikTok passwords or store TikTok sessions/cookies.
- Do not claim TikTok API access exists. Do not implement unofficial TikTok endpoints, scraping, or browser automation. Keep automatic TikTok sending/data sync disabled unless documented official API permissions are genuinely available.
- Be explicit that browser notifications and scheduled background work have limitations when the app is closed unless a real supported backend scheduler is configured.

Before changing the database schema, inspect the existing migrations and data model. Preserve migration history. At the end, summarize completed work, tests run, required environment variables, and any remaining manual setup.
```

## Local development

```bash
bun install
bun run dev
```

Available scripts include `bun run build`, `bun run lint`, and `bun run test`.

## Configuration

The original Lovable project may rely on environment variables and backend resources configured in its original workspace. Those secrets are intentionally **not** included in this repository. Configure the required public Supabase/Lovable settings and OAuth redirect URLs in the new project through Lovable's supported Secrets and Auth settings. Never commit secret values.

## Stack

- TanStack Start
- React 19 + TypeScript
- Tailwind CSS 4 + shadcn/ui
- Supabase Auth + PostgreSQL / Drizzle
- Vitest
