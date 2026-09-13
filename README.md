# Stickly
"Stick to your clients"

Stickly is a client-management platform for freelancers. It keeps clients,
tasks, notes, and finances together while making work-life balance a first-class
part of planning through its Moments calendar.

## Features

### Client Management

- Custom client statuses with a 50-color picker and a distinct color per client.
- Centralized notes and client context.

### Task Management

- Custom task priorities and bulk creation with spread-out due dates.
- Smart time suggestions based on a client's task history.
- Time Dreamer badges and lightweight estimated-versus-actual time statistics.

### Calendar & Work-Life Balance

- Calendar scheduling for client work.
- Moments for rest, meditation, exercise, and other personal time, with time-limit awareness.

### Finances & Statistics

- Client-linked payment and expense tracking.
- Simple yearly statistics covering clients, tasks, income, expenses, and net revenue.

### Settings, Accessibility & Support

- Light/dark color themes plus high-contrast and large-text accessibility modes.
- Built-in bug reporting with optional screenshots and report updates.

Tech stack
- Backend: PHP (Laravel)
- Frontend: TypeScript + React (Vite)
- Reverse proxy: Nginx (docker)
- Database: configured via environment variables (Postgres/MySQL supported)

Quickstart (Docker)

1. Copy or create a `.env` in the project root with `POSTGRES_DB`, `POSTGRES_USER`, and `POSTGRES_PASSWORD`.

2. Build and start the stack:

```bash
docker compose up -d --build
```

For a local backend running outside Docker, start only the persistent local database and run migrations:

```bash
docker compose up -d db
cd backend
php artisan migrate
```

The database is available at `127.0.0.1:5432` by default. Set `LOCAL_DB_PORT` in the project-root `.env` before starting it if port 5432 is already in use, then use that same port for `DB_PORT` in `backend/.env`.

3. On startup the backend runs migrations and idempotently creates or promotes
the administrator configured by `ADMIN_EMAIL`, `ADMIN_PASSWORD`, and optional
`ADMIN_NAME` in `backend/.env`. Set those before the first deployment.

4. View the app at `http://localhost` (nginx reverse proxy). Adjust port mapping in `docker-compose.yml` if needed.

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
