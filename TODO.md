# TODO - SuperClients Platform

## Phase 1: Backend Implementation

### Authentication & User Scoping
- [x] Verify Sanctum authentication for login, registration, and session/token management.
- [ ] Ensure strict user scoping across all models and resources (Clients, Jobs, Payments, Expenses, Statuses).

### Status Management (CRUD for all Status Entities)
- [x] **Client Statuses**: Create CRUD API endpoints (`/api/v1/client-statuses`) with validation and user-scoping/defaults.
- [x] **Job Work Statuses**: Create CRUD API endpoints (`/api/v1/job-work-statuses`).
- [x] **Job Payment Statuses**: Create CRUD API endpoints (`/api/v1/job-payment-statuses`).
- [x] **Expense Statuses**: Create CRUD API endpoints (`/api/v1/expense-statuses`).
- [ ] **Payment Statuses**: Create CRUD API endpoints (`/api/v1/payment-statuses`).

### Client Management & Archiving
- [x] **Client CRUD**: Implement full CRUD (`/api/v1/clients`).
- [x] **Archiving / Soft Deletes**: Ensure client soft deletion archives clients and their sub-resources, with filter support (`?archived=true`) and restore capabilities.

### Payments Management
- [x] **Payment Database & Model**: Create `Payment` migration, `Payment` Eloquent model, and relationship bindings with `Client` and `Job`.
- [x] **Payment CRUD**: Create `PaymentController`, `StorePaymentRequest`, `UpdatePaymentRequest`, and `PaymentResource` (`/api/v1/payments`).

### Expenses Management
- [x] **Expense CRUD**: Verify and complete full CRUD (`/api/v1/expenses`) linked to `Client`, `Job`, and `ExpenseStatus`.

### Jobs & Weekly Calendar Backend API
- [x] **Job Schema & Model Updates**: Update `Job` model and migration to store date, `start_time`, `end_time` (or time slot), and unassigned status for week planning.
- [x] **Job CRUD**: Implement/complete full CRUD (`/api/v1/jobs`).
- [x] **Weekly Calendar Query API**: Support fetching jobs by selected week date range (`/api/v1/jobs?week={YYYY-WW}` or `start_date`/`end_date` query params), returning:
  - **Timed/Scheduled jobs (Row 1)**: Jobs allocated to specific time slots (e.g., Mon 08:00 - 10:00).
  - **Unassigned weekly jobs (Row 2)**: Jobs assigned to the selected week but not yet allocated to specific time slots.

---

## Phase 2: Frontend Implementation (Upcoming)
- [x] Authentication UI & login/register flows.
- [x] Client list & management views (active and archived views).
- [x] Payments & Expenses management views.
- [x] Statuses management views (create, update, delete statuses for all entities).
- [x] Weekly Calendar View for Jobs:
  - **Row 1**: Weekly time grid showing scheduled job blocks (e.g. 08:00 - 10:00).
  - **Row 2**: Unassigned weekly jobs tray for jobs due in the selected week.

---

## Phase 3: Frontend & Backend Wiring (Upcoming)
- [x] Connect client CRUD & archive workflows to API.
- [x] Connect jobs & weekly calendar drag/reschedule to backend endpoints.
- [x] Connect payments, expenses, and custom statuses to API.
