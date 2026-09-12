# Stickly E2E tests

Playwright runs against a disposable Docker Compose project (`stickly-e2e`) and its
own PostgreSQL database, `stickly_test`. It never runs migrations or seeds against
the development Compose project/database.

## Run

```bash
docker compose -p stickly-e2e -f docker-compose.e2e.yml up -d --build
cd frontend
npx playwright install --with-deps chromium
npm run test:e2e
```

Use `E2E_BASE_URL=http://localhost:8082` to override the target. `test:e2e:ci`
runs headless with two retries; failures retain screenshots, video, and a retry trace.
The suite has one worker because every spec resets and seeds the shared disposable
database in `beforeAll`. Every spec runs in the desktop and touch projects below.

| Project      | Device profile | Input coverage                                    |
| ------------ | -------------- | ------------------------------------------------- |
| `chromium`   | Desktop Chrome | Mouse/keyboard baseline                           |
| `iphone-13`  | iPhone 13      | `hasTouch` and `isMobile`; form and calendar taps |
| `ipad-gen-7` | iPad (gen 7)   | `hasTouch` and `isMobile`; form and calendar taps |

## Test data and authentication

`Database\\Seeders\\E2eSeeder` creates two fixed users and deterministic UUIDs.
Every spec runs `migrate:fresh --seed --seeder=E2eSeeder` inside only the `backend`
container of the `stickly-e2e` project, then logs in through Sanctum once and writes
an owner storage state reused by that spec. The second user verifies tenant isolation
using both the UI and protected endpoints.

## Coverage

- Auth: invalid/valid login, logout, browser validation.
- Clients: list/search/empty state/loading skeleton, create/read/edit, tenant access.
- Tasks: list/filter/empty state/detail/create/delete, tenant access.
- Payments and expenses: seeded ledger rendering and creates; tenant payment access.
- Client statuses, task priorities, and expense categories: create, rename, order,
  delete where applicable, and tenant isolation.
- Moments: calendar rendering/create/edit/delete/native validation and tenant access.
- Calendar: day/week/month seeded placement, unassigned-task scheduling, touch
  long-press resize mode, and daily-work-limit blocking.
- Settings: profile and reminder persistence plus workday start/end/alert settings.
- Statistics: seeded payment/revenue/expense totals and an empty year.

## TODO / intentionally skipped

- OAuth provider redirects are intentionally not exercised because they leave the
  disposable application and require third-party credentials.
- Clients only archive/restore via their sheet; the current test covers edit and the
  API ownership contract, while archive/restore should be added after an accessible
  confirmation/status affordance is introduced.
- Payments, expenses, and moments lack all of the requested independent UI detail,
  edit, and delete affordances (payment delete uses a browser confirm; expense delete
  is available only from the ledger action). Add stable affordances before expanding
  these workflow assertions.
- Client-status delete is immediate (no confirmation dialog); this is covered as-is.
