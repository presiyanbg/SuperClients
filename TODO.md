# TODO — Audit Findings

Review and approve items individually before implementation. This list reflects the codebase audit on 2026-09-16.

## High

- [x] Fix updates for expenses that have no task
  `UpdateExpenseRequest::authorize()` dereferences `$expense->task->client`, even though `task_id` is nullable in the expense schema and store request. Updating a client-only expense can fail before validation; authorize against `Expense::user_id` (and add coverage) in `backend/app/Http/Requests/UpdateExpenseRequest.php`.

- [x] Add a self-service password-reset request flow
  The public API and `/reset-password` page only complete a reset with an existing token. Reset-link dispatch exists only in the admin controller, so non-admin users have no implemented way to obtain the token; add a throttled public request endpoint and sign-in UI in `backend/routes/api.php`, `AuthController`, and `frontend/src/routes/auth.tsx`.

## Medium

- [x] Remove or finish orphaned status implementations
  `ExpenseStatusController` and `TaskWorkStatusController`, their requests, models, and migrations exist, but neither resource is registered in `backend/routes/api.php` and neither is consumed by the frontend. Decide whether to expose and wire them or remove the unused persistence/API code.

- [x] Consolidate the duplicated API surface
  `backend/routes/api.php` registers most protected resources twice: under `/api/v1/*` and as unversioned compatibility routes. This doubles the route surface and test/security-review burden; define a deprecation plan or document and test the legacy contract explicitly.

- [x] Paginate high-cardinality client and task reads
  `ClientController::index()` and the default `TaskController::index()` load every tenant record, while the UI contexts fetch them at application scope. Add pagination or bounded query paths before large accounts make dashboard, client, and task navigation slow.

- [x] Make recurring-reminder delivery match its scheduling claim
  The scheduled `payments:check-recurring-reminders` command only counts due reminders; it does not persist, notify, or deliver them. Either make the feature explicitly dashboard-only or implement a delivery channel in `backend/app/Console/Commands/CheckRecurringPaymentReminders.php` and `RecurringPaymentReminderService.php`.

- [x] Add request validation for calendar list ranges
  `TaskController::calendar()` and `MomentController::index()` parse or use `from`/`to` query parameters without FormRequest validation. Invalid or inverted ranges can produce inconsistent errors; centralize date/range validation and test the invalid cases.

## Low

- [ ] Add test coverage for inactive OAuth accounts
  Password login rejects suspended users, but OAuth callback issuance does not check `is_active` before creating a token in `OauthController::callback()`. Protected requests are subsequently blocked by middleware, but rejecting the callback earlier gives a clearer and more consistent account state.

- [ ] Remove or complete legacy authentication pages
  `/auth` is the current tabbed sign-in/register UI, while separate `/login` and `/register` pages remain routed and used by tests. Choose one supported flow and redirect or remove the other routes to avoid duplicated authentication UI and coverage.

- [ ] Add a frontend error-reporting test for finance exports
  `frontend/src/routes/finances.tsx` uses direct `fetch()` for CSV export instead of the shared API client, so its failures bypass shared telemetry and notification behavior. Route exports through the common error path or add explicit equivalent reporting and coverage.
