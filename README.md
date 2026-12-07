# ProjectFlow

A full-stack, real-time collaborative project management SaaS application built with Next.js App Router, TypeScript, Tailwind CSS, Prisma, PostgreSQL, Socket.IO, dnd-kit, TanStack Query, Zustand, Recharts, and Framer Motion — featuring a layered **Liquid Glass** interface with Dark, Light, and System themes.

---

## Key Capabilities

- **Public Marketing & Legal Website**: Cinematic Landing page, Features, About, Pricing, interactive FAQ, database-backed Contact form, Sign In, Sign Up, Forgot/Reset Password, Email Verification, Privacy Policy, and Terms of Service.
- **Authentication & Security**: Bcrypt (cost 12) password hashing, HTTP-only `SameSite=Lax` signed JWT cookies backed by revocable PostgreSQL `Session` records, sliding-window rate limiting, XSS sanitization (`sanitize-html`), magic-byte file upload validation, and optional Google OAuth2.
- **Workspaces & RBAC**: Multi-workspace support with switching, archiving/restoring, email invitations, accept/decline flows, and four role tiers (`OWNER`, `ADMIN`, `MEMBER`, `VIEWER`) enforced server-side.
- **Projects & Multi-View Collaboration**: Full project CRUD, progress calculation, and 4 switchable views (**Kanban Board**, **List**, **Calendar**, **Timeline**).
- **Drag-and-Drop Kanban Board**: Powered by `dnd-kit` with column creation/renaming/deletion/reordering, card creation/movement/reordering, optimistic UI updates with automatic rollback on failure, search, filtering, and sorting.
- **Rich Task Management**: Slide-over Liquid Glass detail panel with title/description editing, multiple assignees, labels, priorities, start/due dates, checklists, verified file attachments (S3-compatible or protected local disk), `@mention` comments with edit/delete, duplication, and activity history.
- **Real-Time Socket.IO Engine**: Cookie-authenticated WebSocket handshakes with PostgreSQL-verified workspace and project rooms, database persistence prior to broadcast, reconnection support, and client-side event deduplication.
- **Calendar, Global Search (`⌘K`), Analytics & Notifications**: Month/Week/Day calendar with drag-to-reschedule, global command palette & filterable search page, Recharts analytics dashboard, and live in-app notification bell.

---

## Architecture

```
├── prisma/
│   ├── schema.prisma          # Normalized PostgreSQL schema (21+ models)
│   ├── migrations/            # Prisma SQL migrations
│   └── seed.ts                # Development seed script
├── scripts/
│   └── pg-local.mjs           # Local embedded PostgreSQL helper (port 5432)
├── src/
│   ├── app/
│   │   ├── (public)/          # Marketing, auth, and legal routes
│   │   ├── (app)/             # Protected workspace, project, calendar, analytics routes
│   │   ├── invitations/       # Invitation acceptance routes
│   │   └── api/               # REST API routes (Auth, Workspaces, Projects, Tasks, etc.)
│   ├── components/
│   │   ├── glass/             # Reusable Liquid Glass design system components
│   │   ├── marketing/         # Landing page interactive experience
│   │   ├── project/           # KanbanBoard (dnd-kit)
│   │   ├── app/               # AppShell, CommandSearchModal, TaskDetailDrawer
│   │   └── providers/         # Theme, TanStack Query, Socket.IO, MotionConfig
│   ├── lib/                   # Auth, RBAC permissions, security, storage, realtime, Zod schemas
│   ├── stores/                # Zustand UI store
│   └── proxy.ts               # Next.js 16 route protection proxy
├── tests/
│   ├── unit/                  # Vitest unit & component tests
│   └── e2e/                   # Playwright multi-user end-to-end tests
├── server.ts                  # Unified Next.js + authenticated Socket.IO HTTP server
└── .env.example               # Environment configuration template
```

---

## Getting Started Locally

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment Variables

Copy `.env.example` to `.env`:

```bash
cp .env.example .env
```

Default `.env` connects to `postgresql://postgres:postgres@127.0.0.1:5432/projectflow`.

### 3. Start PostgreSQL

If you already have PostgreSQL running on port `5432`, create the `projectflow` database and skip to step 4.

If you do **not** have a system PostgreSQL service installed, start the included local PostgreSQL instance in a terminal:

```bash
npm run db:local
```

### 4. Run Database Migrations & Seed

```bash
npm run db:migrate
npm run db:seed
```

Demo accounts created by `npm run db:seed` (all use password `Password123!`):
- `alex@projectflow.dev` (`OWNER`)
- `maya@projectflow.dev` (`ADMIN`)
- `liam@projectflow.dev` (`MEMBER`)
- `sofia@projectflow.dev` (`VIEWER`)

### 5. Start the Unified Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## Environment Variables

See `.env.example` for full documentation:

- `DATABASE_URL` *(required)* — PostgreSQL connection URI.
- `AUTH_SECRET` *(required)* — Secret key (32+ chars) used to sign session JWTs.
- `NEXT_PUBLIC_APP_URL` *(required)* — Base URL (`http://localhost:3000` locally).
- `NEXT_PUBLIC_SOCKET_URL` *(optional)* — External Socket.IO URL when deploying Next.js serverless separately from the Socket.IO server.
- `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` *(optional)* — Enables Google OAuth2 sign-in.
- `S3_ENDPOINT` / `S3_REGION` / `S3_BUCKET` / `S3_ACCESS_KEY_ID` / `S3_SECRET_ACCESS_KEY` *(optional)* — S3-compatible object storage for attachments; falls back to protected `./uploads/` storage when unset.
- `SMTP_HOST` / `SMTP_PORT` / `SMTP_USER` / `SMTP_PASS` / `EMAIL_FROM` *(optional)* — Email delivery configuration; logs preview URLs in development when unset.

---

## Testing

### Unit & Component Tests (Vitest + React Testing Library)

```bash
npm test
```

### End-to-End Tests (Playwright)

Ensure the PostgreSQL database is running, migrations are applied, and production build is up to date (`npm run build`), then run:

```bash
npm run test:e2e
```

---

## Production Build & Deployment

### Option A: Persistent Node.js Server (Recommended for Unified Next.js + Socket.IO)

Deploy to **Railway**, **Render**, **Fly.io**, or a VPS with managed **PostgreSQL** and **S3-compatible storage**:

1. Set production environment variables (`DATABASE_URL`, `AUTH_SECRET`, `NEXT_PUBLIC_APP_URL`, S3 credentials).
2. Run migrations:
   ```bash
   npx prisma migrate deploy
   ```
3. Build and start:
   ```bash
   npm run build
   npm run start
   ```

### Option B: Vercel (Next.js) + Dedicated Socket.IO Service

Serverless platforms like Vercel do not hold persistent long-lived Socket.IO connections inside serverless functions:

1. Deploy the Next.js App Router application to **Vercel** with `DATABASE_URL` (e.g., Neon, Supabase, RDS) and `S3_*` object storage configured.
2. Deploy a persistent Node.js instance running `server.ts` (or a standalone Socket.IO service sharing the same `AUTH_SECRET` and `DATABASE_URL`) on **Railway** / **Fly.io** / **Render**.
3. Set `NEXT_PUBLIC_SOCKET_URL` in Vercel to point to the persistent Socket.IO service URL.
