# Stickly
"Stickly - Stick to your schedule"

Stickly is a client-management platform for freelancers. It keeps clients,
tasks, notes, and finances together while making work-life balance a first-class
part of planning through its Moments calendar.

## Features

### Authentication & Accounts

- Password registration, sign-in, token logout, and token-based password-reset completion.
- Google, Apple, and Yahoo OAuth sign-in, plus linked-provider management for signed-in users.
- Account profile, password, workday, theme, reminder, and onboarding-completion settings.

### Client Management

- Tenant-scoped client CRUD with name, contact details, about text, status, and a persisted client color.
- User-defined client statuses and client detail views with recent payments and expenses.
- Client-level Time Dreamer indicators derived from completed-task time reflections.

### Task Management

- Tenant-scoped task CRUD with client, priority, status, description, scheduled date, due date, time, and duration.
- User-defined task priorities and bulk task groups with optional weekday-spread due dates.
- Unassigned-task queue, scheduled-task updates, completion timestamps, and daily overwork warnings.
- Server-side prevention of overlapping scheduled tasks and Moments.

### Calendar & Work-Life Balance

- Week and month calendar views for scheduled tasks, unassigned tasks, and personal Moments.
- Pointer, touch, and pen interactions for moving and resizing calendar items.
- Personal Moment CRUD for protected non-work time.
- Weekly workload and Moment totals, monthly time-reflection recap, and in-app balance nudges.

### Notebook & Reflections

- Paginated Notebook of immutable client and task notes.
- Task-completion time reflections with planned versus actual time and under/on/over classification.

### Finances

- Client- and optionally task-linked payment and expense CRUD with due/paid state tracking.
- User-defined expense categories, monthly/category/client filters, pagination, and finance totals.
- Payment and expense CSV exports.
- Recurring payment definitions with weekly, biweekly, or monthly reminder calculations.

### Archive

- Reversible archive for clients, tasks, expenses, and payments, with archived-record filtering and detail previews.
- Client archive and restore cascades to its active tasks, expenses, and payments.
- Permanent deletion of archived records.

### Dashboards & Statistics

- Dashboard cards for current client, task, payment, expense, and revenue figures.
- Yearly tenant-scoped client, task, payment, expense, revenue, and monthly financial statistics.

### Settings & Accessibility

- Persisted color themes, device-local high-contrast and large-text modes, and quick theme switching.
- Configurable calendar start/end hours, maximum daily work-hours alert, payment nudges, and weekly digest preference.

### Support, Observability & Administration

- Problem reports with optional PNG/JPEG screenshots, user/admin replies, unread notifications, and Reverb updates.
- Browser/API/runtime error capture with an admin error log.
- Admin user search and pagination, per-user statistics, password-reset email dispatch, suspension/reactivation, finance summaries, and report management.

### Onboarding

- Restartable, persisted onboarding tour that advances from successful client, task, calendar, Moment, reflection, payment, and expense actions.

Tech stack
- Backend: PHP (Laravel)
- Frontend: TypeScript + React (Vite)
- Reverse proxy: Nginx (docker)
- Database: configured via environment variables (Postgres/MySQL supported)

## Docker deployment and environment setup

The project-root `.env` is the source of truth for shared Docker, admin, and
Reverb settings. `backend/.env` receives all root values; `frontend/.env`
receives only `VITE_*` values, so server secrets never enter the browser build.

### 1. Create the environment files

```bash
cp .env.example .env
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

Keep any existing production database values when upgrading an existing
installation. In the project-root `.env`, set every value below:

```env
# PostgreSQL container and Docker Compose
POSTGRES_DB=superclients
POSTGRES_USER=superclients
POSTGRES_PASSWORD=use-a-long-unique-password

# Administrator created or promoted automatically when the backend starts
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=use-a-long-unique-password
ADMIN_NAME=Administrator

# Laravel broadcasting credentials -- keep the secret server-side only
BROADCAST_CONNECTION=reverb
REVERB_APP_ID=stickly
REVERB_APP_KEY=replace-with-generated-key
REVERB_APP_SECRET=replace-with-generated-secret

# Browser-facing WebSocket address
# For Docker, Reverb is internally served by Nginx on this public address.
VITE_REVERB_APP_KEY=replace-with-the-same-generated-key
VITE_REVERB_HOST=your-pi-ip-or-domain
VITE_REVERB_PORT=80
VITE_REVERB_SCHEME=http
```

For HTTPS behind a domain, use `VITE_REVERB_PORT=443` and
`VITE_REVERB_SCHEME=https`.

Generate the Reverb credentials without installing PHP on the host:

```bash
docker compose run --rm --no-deps --entrypoint php backend -r 'echo "REVERB_APP_KEY=".bin2hex(random_bytes(16)).PHP_EOL; echo "REVERB_APP_SECRET=".bin2hex(random_bytes(32)).PHP_EOL;'
```

Copy the output into the root `.env` using the exact names
`REVERB_APP_KEY` and `REVERB_APP_SECRET` (no backslashes). Use the generated
key again as `VITE_REVERB_APP_KEY`.

### 2. Sync root settings into backend and frontend

```bash
node scripts/sync-env.mjs
```

Preview without writing files:

```bash
node scripts/sync-env.mjs --check
```

If Node.js is not installed on the host, use Docker instead:

```bash
docker run --rm --user "$(id -u):$(id -g)" -v "$PWD:/app" -w /app node:22-alpine node scripts/sync-env.mjs
```

Run the sync command again whenever the root `.env` changes. The frontend is
rebuilt from its `VITE_*` values, so it must be rebuilt after changes to the
public Reverb address or app key.

### 3. Build and start the stack

```bash
docker compose up -d --build
docker compose ps
docker compose logs reverb --tail=50
```

The backend container runs migrations and `php artisan admin:seed` at startup.
To apply changed administrator credentials to a running installation:

```bash
docker compose exec backend php artisan admin:seed
```

Reverb is internal-only on port `8080`; Nginx upgrades browser WebSocket
connections on the same public HTTP/HTTPS port as the application. Do not add
a host port mapping for Reverb.

For a local backend running outside Docker, start only the persistent local database and run migrations:

```bash
docker compose up -d db
cd backend
php artisan migrate
```

The database is available at `127.0.0.1:5432` by default. Set `LOCAL_DB_PORT` in the project-root `.env` before starting it if port 5432 is already in use, then use that same port for `DB_PORT` in `backend/.env`.

View the app at `http://localhost` (nginx reverse proxy). Adjust port mapping in `docker-compose.yml` if needed.

API & Authentication
- API endpoints are served under `/api/` and proxied to the backend by nginx.
- Authentication uses Laravel Sanctum (token/session based). Obtain tokens via the API or use session auth when running the frontend in the browser.
- `GET /api/v1/statistics?year=YYYY` returns tenant-scoped yearly clients, tasks, payment totals, expenses, net revenue (payments minus expenses), and a 12-month financial breakdown. Archived clients and their financial records are excluded.
- Admin-only endpoints are under `/api/admin`. `GET /api/admin/users` supports
  `search`, `page`, and `per_page`; admins can inspect user statistics, send a
  password reset email, and suspend/reactivate accounts. The current payment
  model tracks users' client invoices, not Stickly subscriptions. Until billing
  is integrated, `subscription_status` is a minimal access/billing placeholder.

OAuth
- Google, Apple, and Yahoo use server-side Socialite redirects at `/api/auth/{provider}/redirect` and `/api/auth/{provider}/callback` (Apple callback accepts `POST`). No Apple JavaScript SDK is required.
- Set `FRONTEND_URL`, plus each provider's `*_CLIENT_ID`, `*_CLIENT_SECRET`, and `*_REDIRECT_URI` from [`backend/.env.example`](backend/.env.example). Apple can instead generate its client secret from `APPLE_KEY_ID`, `APPLE_TEAM_ID`, and `APPLE_PRIVATE_KEY`.
- Register the callback URLs with providers as `https://your-domain/api/auth/google/callback`, `.../apple/callback`, and `.../yahoo/callback`. Apple requires HTTPS for its nonce cookie.

Notes
- The `docker-compose.yml` reads PostgreSQL credentials from the project `.env`; the Docker backend reaches it at `db`, while the local backend reaches it at `127.0.0.1`.
- If the backend Dockerfile exposes PHP-FPM, nginx is configured to proxy PHP requests to `backend:9000` (FastCGI). If your backend already exposes an HTTP server, nginx will proxy `/api/` to `backend:80`.
- For production, review secrets management, HTTPS termination, and nginx tuning in `docker/nginx.conf`.

If you want, I can add a `db` service (Postgres/MySQL) to `docker-compose.yml` and example `.env` values.
