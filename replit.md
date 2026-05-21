# Redax

Nigeria-focused fintech app for tax tracking, wallet management, and peer-to-peer transfers.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080, proxied at /api)
- `pnpm --filter @workspace/web run dev` — run the web app
- `pnpm --filter @workspace/mobile run dev` — run the Expo mobile app
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only; may require TTY, use raw SQL via executeSql in CI)
- Required env: `DATABASE_URL` — Postgres connection string

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)
- Web: React + Vite + Tailwind + shadcn/ui
- Mobile: Expo (React Native) with expo-router

## Where things live

- DB schema: `lib/db/src/schema/` — users, transactions, categories, wallets, reports, notifications
- API spec (source of truth): `lib/api-spec/openapi.yaml`
- Generated API hooks: `lib/api-client-react/src/generated/`
- API routes: `artifacts/api-server/src/routes/`
- Web pages: `artifacts/web/src/pages/`
- Mobile screens: `artifacts/mobile/app/`
- Mobile auth context: `artifacts/mobile/context/AuthContext.tsx`
- Colors: `artifacts/mobile/constants/colors.ts`, `artifacts/web/src/index.css`

## Architecture decisions

- Contract-first API: OpenAPI spec → Orval codegen → typed React Query hooks for both web and mobile
- JWT auth (no sessions) — token stored in localStorage (web) and AsyncStorage (mobile)
- All DB migrations run via raw SQL in non-TTY environments (`executeSql` in code_execution tool) since `drizzle-kit push` requires interactive TTY
- Wallet transfers are internal ledger entries — no external payment gateway needed for peer-to-peer
- Username + account number are auto-generated at registration; unique partial indexes allow NULL values

## Product

- **Dashboard**: Shows wallet balance, username, account number (copyable), income/expense summary, recent transactions, tax estimate
- **Transactions**: CRUD for income/expense transactions with category tagging
- **Wallet**: Balance display, fund wallet (Paystack/Flutterwave link), withdraw, send money to username/account number, transfer history
- **Receipt Scanner**: Camera capture or gallery pick → simulated OCR → editable transaction form → save
- **Tax Reports**: Generate/view FIRS-compliant tax reports by year
- **Settings**: Edit profile, view/copy account credentials, delete account
- **Admin**: Platform stats, user management, all transactions

## User Credentials

- Admin: `admin@taxtrackr.com` / `password` (username: admin, account: 0000000001)
- Demo user 1: `adebayo@freelance.ng` / `password123` (username: adebayo123, account: 1234567890)
- Demo user 2: `amaka@ventures.ng` / `password123` (username: amaka456, account: 0987654321)

## User preferences

- App name: **Redax**
- Color theme: dark green (#166534) + light green (#22c55e) — full dark green sidebar on web, green header on mobile
- Admin credentials: username=admin, password=password
- Nigeria-focused: ₦ currency, FIRS tax system, Nigerian phone numbers

## Gotchas

- `drizzle-kit push` requires TTY — in non-interactive shells, use raw `ALTER TABLE` SQL via `executeSql` in code_execution
- Mobile `AuthContext` uses `user.name` (not `fullName`) — the API/OpenAPI spec uses `name`
- Wallet balance stored as TEXT in DB (Drizzle decimal handling) — always parse with `Number()`
- After updating OpenAPI spec, always run `pnpm --filter @workspace/api-spec run codegen` before frontend changes
- The mobile `useColors()` hook reads from `constants/colors.ts` based on `useColorScheme()`

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
- OpenAPI spec changes → codegen → frontend usage (all three steps required)
