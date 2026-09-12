# Stickly
"Stick to your clients"

Stickly is a concise client-management platform for tracking clients, tasks, expenses, and payments.

Tech stack
- Backend: PHP (Laravel)
- Frontend: TypeScript + React (Vite)
- Reverse proxy: Nginx (docker)
- Database: configured via environment variables (Postgres/MySQL supported)

Quickstart (Docker)

1. Copy or create a `.env` in the project root with your DB credentials and other required environment variables (DB_HOST, DB_PORT, DB_DATABASE, DB_USERNAME, DB_PASSWORD).

2. Build and start the stack:

```bash
docker compose up -d --build
```

3. Run migrations (from host):

```bash
docker compose exec backend php artisan migrate --force
```

4. View the app at `http://localhost` (nginx reverse proxy). Adjust port mapping in `docker-compose.yml` if needed.

API & Authentication
- API endpoints are served under `/api/` and proxied to the backend by nginx.
- Authentication uses Laravel Sanctum (token/session based). Obtain tokens via the API or use session auth when running the frontend in the browser.
- `GET /api/v1/statistics?year=YYYY` returns tenant-scoped yearly clients, tasks, payment totals, expenses, net revenue (payments minus expenses), and a 12-month financial breakdown. Archived clients and their financial records are excluded.

Notes
- The `docker-compose.yml` reads DB connection values from the project `.env` (DB_HOST, DB_PORT, DB_DATABASE, DB_USERNAME, DB_PASSWORD) and the backend service uses `env_file: .env`.
- If the backend Dockerfile exposes PHP-FPM, nginx is configured to proxy PHP requests to `backend:9000` (FastCGI). If your backend already exposes an HTTP server, nginx will proxy `/api/` to `backend:80`.
- For production, review secrets management, HTTPS termination, and nginx tuning in `docker/nginx.conf`.

If you want, I can add a `db` service (Postgres/MySQL) to `docker-compose.yml` and example `.env` values.
