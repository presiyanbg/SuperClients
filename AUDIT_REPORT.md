# Stickly Autonomous Audit — 2026-09-09

## 1. Executive summary

- Critical: 0
- High: 4 (2 fixed, 2 need a product/security decision)
- Medium: 4 (3 fixed, 1 needs a product decision)
- Low: 2 (not auto-fixed)

Overall health is good for the API's primary ownership boundaries. Client, Task, Expense, Payment, and Moment records have authenticated-user global scopes; create/update requests additionally verify ownership where an associated client/task is supplied. No cross-tenant read or mutation path was found in the audited resource routes.

## 2. Critical & High findings

| Severity | File(s) | Issue | Why it matters | Resolution |
| --- | --- | --- | --- | --- |
| High | `backend/.env.example` | Example config contained a database host, database/user names, and a password. | Copying the file could expose or reuse access details. | Removed values in `b00b57f`. |
| High | `frontend/src/lib/api.ts` | Sanctum personal-access token is stored in `localStorage`. | Any successful XSS can extract and reuse the bearer token. | Needs human decision: migrate to same-origin, HttpOnly Sanctum session cookies with CSRF protection; this changes the deployed authentication model and is excluded by the audit's auth-change guardrail. |
| High | `backend/app/Http/Controllers/Api/V1/*StatusController.php`, status models/migrations | Status records are globally shared and every authenticated user can mutate/delete them. | One tenant can disrupt workflow labels used by every other tenant. | Needs human decision: choose system-admin-only statuses or tenant-owned statuses. The latter needs a schema/API migration. |
| High | `docker-compose.yml`, `backend/Dockerfile`, `frontend/Dockerfile` | Compose references a root `.env` and both Dockerfiles, but none exist in the repository. | Production build/start and migration verification cannot run. | Needs human decision: provide the secret-managed root `.env` and define the intended backend/frontend image build strategy. |

## 3. Medium & Low findings

| Severity | File(s) | Issue | Why it matters | Resolution |
| --- | --- | --- | --- | --- |
| Medium | `backend/routes/api.php` | Login/register had no explicit rate limit. | Enables rapid credential stuffing and account-creation abuse. | Added 6/minute login and 3/minute registration limits, with a regression test, in `4b1c2c9`. |
| Medium | `docker/nginx.conf` | Missing baseline clickjacking, MIME-sniffing, referrer, and permissions headers. | Reduces browser-side defense in depth. | Added headers in `e929967`. CSP/HSTS intentionally deferred because the deployment's HTTPS termination and permitted third-party origins are unspecified. |
| Medium | `frontend/src/lib/api.ts`, contexts, routes | 27 lint errors, primarily explicit `any` at API boundaries. | Weakens type safety around authentication and money-related payload normalization. | Removed lint errors and added narrow API payload types in `c204c17`. |
| Medium | `frontend/package-lock.json` | `js-yaml` 4.3.1 had a high-severity CPU-exhaustion advisory. | A vulnerable transitive parser could be exploited where YAML is processed. | Updated to 4.3.2 in `ce8bfa5`; `npm audit` is clean. |
| Low | `backend/app/Http/Middleware/AllowFrontendCors.php` | Authenticated API responses are permissively CORS-enabled for every origin. | Not directly exploitable without a token, but overly broad for a same-origin production proxy. | Needs human decision: establish approved development/production origins before restricting the custom middleware. |
| Low | list actions in Client/Task/Expense/Payment controllers | Several list endpoints use unbounded `get()`. | Per-tenant data growth can create slow, memory-heavy responses. | Needs human decision: pagination changes response behavior; Tasks already offers opt-in pagination. |

## 4. Performance findings & fixes

- Eager loading is used on the examined relationship-heavy API lists, so no N+1 query was found in those paths.
- Foreign-key/filter indexes exist for the audited ownership fields (`clients.user_id`, `tasks_main.client_id`, `expenses.user_id`, `payments.client_id`, and relevant status/group fields).
- Unbounded lists are recorded above; no behavioral pagination change was made.

## 5. Infra/Docker/Nginx findings & fixes

- Nginx hardening headers: fixed in `e929967`.
- Database has no host-published port in Compose: pass.
- `.env` is ignored and is not tracked: pass.
- Docker Compose build/start: blocked by missing root `.env`; no containers were created. Referenced Dockerfiles are also absent.
- `php artisan migrate --force`: not run because the required Compose backend never started.

## 6. Items needing human decision

1. Move bearer-token authentication out of `localStorage` into HttpOnly same-origin Sanctum cookies; this needs coordinated frontend, CSRF, CORS, and production-domain configuration.
2. Define ownership/admin semantics for shared workflow statuses.
3. Supply the deployment secret environment and the two missing Dockerfiles, then run the full Compose/migration validation.
4. Choose pagination contract/versioning for the remaining unbounded list endpoints.

## 7. Test, lint, and dependency-audit status

| Check | Before | After |
| --- | --- | --- |
| `php artisan test` | 26 passed, 121 assertions | 27 passed, 128 assertions |
| `npm run lint` | failed: 27 errors, 13 warnings | passed: 0 errors, 13 warnings |
| `npx tsc --noEmit` | passed | passed |
| `npm run build` | not run | passed |
| `composer audit --locked` | registry unreachable in sandbox | passed; no advisories |
| `npm audit --omit=dev` | registry unreachable in sandbox | passed; 0 vulnerabilities |

## 8. Docker/migration confirmation

`docker compose up -d --build` was attempted post-changes and failed before build because the required root `.env` is absent. Consequently, no safe migration command was available to run. This is an unresolved deployment blocker, not a code-test failure.

## 9. Commits made

1. `4b1c2c9` — `fix(security): rate limit authentication attempts`
2. `b00b57f` — `fix(security): remove example database credentials`
3. `e929967` — `fix(security): add baseline proxy response headers`
4. `ce8bfa5` — `fix(security): update vulnerable js-yaml lockfile entry`
5. `c204c17` — `chore(lint): type frontend API boundaries`
6. This report is committed as the final audit documentation commit.
