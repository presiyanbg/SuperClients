# TODO - SuperClients Platform

## Phase 1: Backend Implementation

### Authentication & User Scoping
- [x] Verify Sanctum authentication for login, registration, and session/token management.
- [ ] Ensure strict user scoping across all models and resources (Clients, Tasks, Payments, Expenses, Statuses).

### Status Management (CRUD for all Status Entities)
- [x] **Client Statuses**: Create CRUD API endpoints (`/api/v1/client-statuses`) with validation and user-scoping/defaults.
- [x] **Task Work Statuses**: Create CRUD API endpoints (`/api/v1/task-work-statuses`).
- [x] **Task Payment Statuses**: Create CRUD API endpoints (`/api/v1/task-payment-statuses`).
- [x] **Expense Statuses**: Create CRUD API endpoints (`/api/v1/expense-statuses`).
- [ ] **Payment Statuses**: Create CRUD API endpoints (`/api/v1/payment-statuses`).

### Client Management & Archiving
- [x] **Client CRUD**: Implement full CRUD (`/api/v1/clients`).
- [x] **Archiving / Soft Deletes**: Ensure client soft deletion archives clients and their sub-resources, with filter support (`?archived=true`) and restore capabilities.

### Payments Management
- [x] **Payment Database & Model**: Create `Payment` migration, `Payment` Eloquent model, and relationship bindings with `Client` and `Task`.
- [x] **Payment CRUD**: Create `PaymentController`, `StorePaymentRequest`, `UpdatePaymentRequest`, and `PaymentResource` (`/api/v1/payments`).

### Expenses Management
- [x] **Expense CRUD**: Verify and complete full CRUD (`/api/v1/expenses`) linked to `Client`, `Task`, and `ExpenseStatus`.

### Tasks & Weekly Calendar Backend API
- [x] **Task Schema & Model Updates**: Update `Task` model and migration to store date, `start_time`, `end_time` (or time slot), and unassigned status for week planning.
- [x] **Task CRUD**: Implement/complete full CRUD (`/api/v1/tasks`).
- [x] **Weekly Calendar Query API**: Support fetching tasks by selected week date range (`/api/v1/tasks?week={YYYY-WW}` or `start_date`/`end_date` query params), returning:
  - **Timed/Scheduled tasks (Row 1)**: Tasks allocated to specific time slots (e.g., Mon 08:00 - 10:00).
  - **Unassigned weekly tasks (Row 2)**: Tasks assigned to the selected week but not yet allocated to specific time slots.

---

## Phase 2: Frontend Implementation (Upcoming)
- [x] Authentication UI & login/register flows.
- [x] Client list & management views (active and archived views).
- [x] Payments & Expenses management views.
- [x] Statuses management views (create, update, delete statuses for all entities).
- [x] Weekly Calendar View for Tasks:
  - **Row 1**: Weekly time grid showing scheduled task blocks (e.g. 08:00 - 10:00).
  - **Row 2**: Unassigned weekly tasks tray for tasks due in the selected week.

---

## Phase 3: Frontend & Backend Wiring (Upcoming)
- [x] Connect client CRUD & archive workflows to API.
- [x] Connect tasks & weekly calendar drag/reschedule to backend endpoints.
- [x] Connect payments, expenses, and custom statuses to API.
