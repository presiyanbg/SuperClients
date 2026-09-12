# Status overhaul

- Tasks use the `TaskStatus` string enum: `not_started`, `in_progress`, and `done`. `done` sets `tasks_main.completed_at`; moving away from it clears the timestamp.
- Payments and expenses use the shared `PaymentStatus` string enum: `due` and `paid`. `paid` sets `paid_at`; `due` clears it. Payments remain a separate soft-deletable table with `client_id`, nullable `task_id`, `user_id`, amount, date, notes, status, and payment timestamp.
- Client statuses are the sole custom status type. `client_statuses` is owned by `user_id`, ordered by `sort_order`, soft deleted, and exposed as `name`/`sortOrder`. New users receive Lead, Active, and Inactive.

Deleting an in-use client status is blocked with HTTP 422; clients must be reassigned first.

`2026_09_10_000001_overhaul_statuses` adds the enum columns and timestamps. For legacy client-status lookup rows, it clones every referenced status per client owner, repoints `clients.client_status_id`, and creates Lead/Active/Inactive where an owner has no existing status. It also backfills payment ownership and maps legacy `paid` values to `due`/`paid`.

Run `php artisan migrate --force`. A clean database can be initialized with `php artisan migrate:fresh --seed --force`; this requires the configured database to be reachable. The local migration check could not reach its configured PostgreSQL host, while the isolated test database migration path passes.
