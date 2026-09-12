# Backend Implementation Plan — Stickly (Laravel)

Confirmed choices
- IDs: use UUIDs for resource `id` fields.
- Backend (Laravel) database and internal models: use snake_case column names.
- API JSON responses: return camelCase keys to match the frontend TypeScript models.

---

## Summary of updates vs previous plan
- Added full user-based authentication model and `oauth_providers` table per your spec.
- Clients are now owned by `users` (client rows are private to a user).
- Tasks now reference separate status lookup tables for payment and work statuses.
- All statuses are implemented as lookup tables (client_statuses, task_payment_statuses, task_work_statuses, expense_statuses) and referenced by FK `*_status_id` on the owning rows — per your instruction.
- Soft-delete cascade for `clients` → `tasks` must be implemented in the `Client` model `deleting` event (not DB ON DELETE CASCADE) — implemented exactly as you requested.

Where the earlier plan recommended string columns or Postgres enums, this file now replaces those with explicit status tables and FK references as requested. Any previous recommendations that conflict are called out below.

## 1. ERD / Schema (tables and fields)

All tables use UUID primary keys and `created_at`/`updated_at` timestamps unless noted.

- `users`
  - `id` UUID PK
  - `name` string
  - `email` string unique
  - `password` string nullable  // **required**: password must be nullable to support OAuth-only accounts
  - `email_verified_at` timestamp nullable
  - `created_at`, `updated_at`

- `oauth_providers` (implement exactly as specified)
  - `id` UUID PK
  - `user_id` UUID FK -> `users.id` (no `ON DELETE CASCADE`; soft-deletable)
  - `provider` string (values: `google`,`apple`,`x`)
  - `provider_user_id` string
  - `access_token` text nullable (store encrypted)
  - `refresh_token` text nullable (store encrypted)
  - `deleted_at` timestamp nullable (SoftDeletes)
  - timestamps
  - unique(provider, provider_user_id)
  - unique(user_id, provider)

- `client_statuses` (lookup table)
  - `id` UUID PK
  - `key` string unique (example: `active`, `inactive`, `lead`)
  - `label` string (human readable)
  - timestamps

- `task_payment_statuses` (lookup table)
  - `id` UUID PK
  - `key` string unique (example: `owed`, `paid`)
  - `label` string
  - timestamps

- `task_work_statuses` (lookup table)
  - `id` UUID PK
  - `key` string unique (example: `in_progress`, `done`)
  - `label` string
  - timestamps

- `expense_statuses` (lookup table)
  - `id` UUID PK
  - `key` string unique (example: `pending`, `reimbursed`, `written_off`)
  - `label` string
  - timestamps

- `clients`
  - `id` UUID PK
  - `user_id` UUID FK -> `users.id` (soft deletes applied; cascade via model events)
  - `name` string
  - `phone` string nullable
  - `email` string nullable
  - `client_status_id` UUID FK -> `client_statuses.id`
  - `notes` text nullable
  - `created_at`, `updated_at`
  - `deleted_at` timestamp nullable (SoftDeletes)

- `tasks`
  - `id` UUID PK
  - `client_id` UUID FK -> `clients.id` (NO DB cascade for soft deletes; see model event)
  - `number` integer (per-client task index)
  - `title` string
  - `info` text nullable
  - `payment_status_id` UUID FK -> `task_payment_statuses.id`
  - `work_status_id` UUID FK -> `task_work_statuses.id`
  - `revenue` decimal(12,2) default 0.00
  - `expenses` decimal(12,2) default 0.00
  - `date` date
  - `hour` smallInteger
  - `duration` smallInteger
  - `created_at`, `updated_at`
  - `deleted_at` timestamp nullable (SoftDeletes)

- `expenses`
  - `id` UUID PK
  - `task_id` UUID FK -> `tasks.id` (cascade)
  - `label` string
  - `amount` decimal(10,2)
  - `date` date
  - `category` string (materials, travel, printing, software, other)
  - `expense_status_id` UUID FK -> `expense_statuses.id`
  - `billable` boolean default true
  - `markup` integer nullable
  - `rebill_paid` boolean default false
  - timestamps

Notes on foreign keys and cascade rules:
- `oauth_providers` is soft-deletable (has `deleted_at`) and does NOT use `ON DELETE CASCADE`. To preserve uniqueness while allowing soft deletes, create Postgres partial unique indexes that ignore soft-deleted rows, for example:

```sql
CREATE UNIQUE INDEX oauth_providers_provider_userid_active_idx
  ON oauth_providers (provider, provider_user_id)
  WHERE deleted_at IS NULL;

CREATE UNIQUE INDEX oauth_providers_user_provider_active_idx
  ON oauth_providers (user_id, provider)
  WHERE deleted_at IS NULL;
```

- `clients.user_id` — defaulting to `ON DELETE CASCADE` is acceptable for hard delete flows, but since we apply soft deletes across resources, client deletion should be soft; the `Client` model handles cascading soft deletes to `tasks` via the deleting event.
- `clients` → `tasks`: **do not** use DB-level `ON DELETE CASCADE` for soft-delete behavior. Implement soft-delete cascade via the `Client` model `deleting` event (exact code provided below).

## 2. Migration types and constraints (details)
- UUID primary keys: use `Schema::create(..., function (Blueprint $table) { $table->uuid('id')->primary(); ... });` or `use Illuminate\Support\Facades\Schema` helpers.
- Decimal columns: use `decimal('revenue', 12, 2)` and `decimal('expenses', 12, 2)` and `decimal('amount', 10, 2)` for expenses/payments.
- Status columns: now implemented as FK `*_status_id` to lookup tables; create those lookup tables and seed initial rows.

Indexes:
- Add indexes on `clients.user_id`, `tasks.client_id`, `tasks.date` (for calendar range queries), `clients.client_status_id`, `tasks.payment_status_id`, `tasks.work_status_id`, `expenses.expense_status_id` and foreign key columns.

## 3. Eloquent models & relationships (implementation notes)

- `User` model
  - `public function clients() { return $this->hasMany(Client::class); }`
  - `public function oauthProviders() { return $this->hasMany(OauthProvider::class); }`

- `OauthProvider` model
  - belongsTo `user()`
  - use `$casts` or encrypted attributes for `access_token`/`refresh_token` (use Laravel encryption helpers or attribute casting)

- `ClientStatus`, `TaskPaymentStatus`, `TaskWorkStatus`, `ExpenseStatus` models
  - simple Eloquent models representing lookup tables
  - `protected $fillable = ['key','label']`

- `Client` model (must implement exactly the global scope + deleting event)
  - `use SoftDeletes;`
  - `protected $fillable = ['user_id','name','phone','email','client_status_id','notes'];`
  - Add global scope to auto-filter by `user_id` so clients are invisible to other users (see code example below).
  - `protected static function boot()` — implement:

```php
protected static function boot()
{
    parent::boot();

    static::addGlobalScope('owned', function (Builder $builder) {
        if (auth()->check()) {
            $builder->where('user_id', auth()->id());
        }
    });

    static::deleting(function ($client) {
        $client->tasks()->delete(); // cascades the soft delete
    });
}
```

  - Relationships:
    - `public function user() { return $this->belongsTo(User::class); }`
    - `public function tasks() { return $this->hasMany(Task::class); }`
    - `public function status() { return $this->belongsTo(ClientStatus::class, 'client_status_id'); }`

- `Task` model
  - `use SoftDeletes;`
  - `protected $fillable = ['client_id','number','title','info','payment_status_id','work_status_id','revenue','expenses','date','hour','duration'];`
  - Relationships:
    - `public function client() { return $this->belongsTo(Client::class); }`
    - `public function expenses() { return $this->hasMany(Expense::class); }`
    - `public function paymentStatus() { return $this->belongsTo(TaskPaymentStatus::class, 'payment_status_id'); }`
    - `public function workStatus() { return $this->belongsTo(TaskWorkStatus::class, 'work_status_id'); }`

- `Expense` model
  - `protected $fillable = ['task_id','label','amount','date','category','expense_status_id','billable','markup','rebill_paid'];`
  - `public function task() { return $this->belongsTo(Task::class); }`
  - `public function status() { return $this->belongsTo(ExpenseStatus::class, 'expense_status_id'); }`

## 4. Policies (ClientPolicy & TaskPolicy)
- `ClientPolicy` (update/delete):
  - `public function update(User $user, Client $client) { return $user->id === $client->user_id; }`
  - `public function delete(User $user, Client $client) { return $user->id === $client->user_id; }`

- `TaskPolicy` (update/delete):
  - `public function update(User $user, Task $task) { return $user->id === $task->client->user_id; }`
  - `public function delete(User $user, Task $task) { return $user->id === $task->client->user_id; }`

Register policies in `AuthServiceProvider`.

## 5. API routes (REST, versioned `/api/v1`) and auth

Group under:

```php
Route::prefix('v1')->middleware(['api','auth:sanctum'])->group(function () {
    // routes below
});
```

Auth endpoints (Sanctum + OAuth linking):
- `POST /api/v1/register` — register with email/password
- `POST /api/v1/login` — login (Sanctum)
- `POST /api/v1/logout` — logout
- `GET /api/v1/user` — current user profile
- OAuth linking endpoints per provider to create `oauth_providers` rows and link to existing user accounts

Clients endpoints (only user's clients returned because of global scope):
- `GET /api/v1/clients`
- `POST /api/v1/clients`
- `GET /api/v1/clients/{client}`
- `PATCH /api/v1/clients/{client}`
- `DELETE /api/v1/clients/{client}` (soft delete)

Tasks endpoints:
- `GET /api/v1/tasks` — supports `?from=YYYY-MM-DD&to=YYYY-MM-DD` for calendar
- `POST /api/v1/tasks`
- `GET /api/v1/tasks/{task}`
- `PATCH /api/v1/tasks/{task}`
- `PATCH /api/v1/tasks/{task}/date` — date-only reschedule: payload `{ date: 'YYYY-MM-DD' }` (efficient for drag-drop calendar)
- `DELETE /api/v1/tasks/{task}` (soft delete)

Notes:
- Use token-based Sanctum auth (personal access tokens / API tokens). The frontend must store the token securely (e.g., in memory or secure storage) and send it in the `Authorization: Bearer <token>` header for API requests.

- The frontend currently has no auth calls discovered; integrating token-based Sanctum requires endpoints to create personal access tokens on login (server returns token) and the frontend to attach the token to subsequent requests.

## 6. Form Requests & Validation (match frontend fields)

- `StoreClientRequest` / `UpdateClientRequest`
  - `name` => `required|string|max:255`
  - `phone` => `nullable|string|max:50`
  - `email` => `nullable|email|max:255`
  - `client_status_id` => `required|uuid|exists:client_statuses,id`
  - `notes` => `nullable|string`

- `StoreTaskRequest` / `UpdateTaskRequest`
  - `client_id` => `required|uuid|exists:clients,id` (must belong to auth user)
  - `number` => `required|integer|min:1`
  - `title` => `required|string|max:255`
  - `info` => `nullable|string`
  - `payment_status_id` => `required|uuid|exists:task_payment_statuses,id`
  - `work_status_id` => `required|uuid|exists:task_work_statuses,id`
  - `revenue` => `nullable|numeric|min:0`
  - `expenses` => `nullable|numeric|min:0`
  - `date` => `required|date_format:Y-m-d`
  - `hour` => `nullable|integer|min:8|max:17` (enforce frontend working hours if desired)

- `PatchTaskDateRequest`
  - `date` => `required|date_format:Y-m-d`

- `StoreExpenseRequest` / `UpdateExpenseRequest`
  - `task_id` => `required|uuid|exists:tasks,id`
  - `label` => `required|string|max:255`
  - `amount` => `required|numeric|min:0.01`
  - `date` => `required|date_format:Y-m-d`
  - `category` => `required|in:materials,travel,printing,software,other`
  - `expense_status_id` => `required|uuid|exists:expense_statuses,id`
  - `billable` => `boolean`
  - `markup` => `nullable|integer|min:0|max:100`
  - `rebill_paid` => `boolean`

## 7. API Resources (response shaping — camelCase)

Map DB snake_case fields to camelCase output to match frontend types. Key resources:

- `ClientResource` => `{ id, name, phone, email, status: { id, key, label }, notes, createdAt, updatedAt }`
- `TaskResource` => `{ id, clientId, number, title, info, paymentStatus: { id, key, label }, workStatus: { id, key, label }, revenue, expenses, date, hour, duration, createdAt, updatedAt }`
- `ExpenseResource` => `{ id, taskId, label, amount, date, category, status: { id, key, label }, billable, markup, rebillPaid, createdAt, updatedAt }`

Compatibility / Conflict:
- The frontend's `Task` type (in `frontend/src/data/tasks.ts`) models a single `status` field. The new backend model exposes `paymentStatus` and `workStatus` (as nested objects). This is a conflict: the frontend will need to be updated to consume both fields, or the backend must include a derived `status` field for backward compatibility. I recommend updating the frontend; if you prefer, I can add a computed `status` string in `TaskResource` to ease migration. Please confirm.

## 8. Status storage recommendation vs Postgres enums

- You asked for status lookup tables; that's implemented here. Compared to Postgres native `ENUM` types, lookup tables have advantages:
  - Easier to add/rename values without complex DB migrations.
  - Can store labels and ordering, and expose the `id` for stable references.
  - Allow admin UI to manage status lists without migrations.

- If strong DB-level enforcement is desired, add `CHECK` constraints or FK constraints to the lookup tables (we already use FK references to the lookup tables here).

## 9. Open decisions / confirmation items
1. Confirm initial seed rows for each status table (suggested defaults):
   - `client_statuses`: `active`, `inactive`, `lead`
   - `task_payment_statuses`: `owed`, `paid`
   - `task_work_statuses`: `in_progress`, `done`
   - `expense_statuses`: `pending`, `reimbursed`, `written_off`
2. Keep or drop the standalone `payments` table from the previous plan? The new model stores `revenue`/`expenses` on `tasks` and uses `payment_status_id`, but if you still need ledger entries (deposits/invoices) we should keep `payments` and adapt endpoints accordingly.
3. Sanctum integration mode: cookie-based SPA session (recommended) or token-based? Confirm preferred approach so I scaffold accordingly and add frontend notes.
4. Back-compat for frontend `task.status`: add computed `status` string in `TaskResource` or update frontend to use `paymentStatus`/`workStatus` objects?
5. `clients.user_id` ON DELETE behavior: use `ON DELETE CASCADE` or `SET NULL`? I recommend `CASCADE` for user-account deletion flows; confirm.

## 10. Implementation plan (step-by-step)
1. Create migrations for: `users`, `oauth_providers`, status lookup tables, `clients`, `tasks`, `expenses` (and `payments` if you want to keep it).
2. Seed status lookup tables with confirmed initial rows.
3. Add seeders for status tables using provided seed data (examples below).
3. Implement Eloquent models with SoftDeletes, casts, lookup models, global scope on `Client`, and the `deleting` event for soft-delete cascade.
4. Implement `ClientPolicy` and `TaskPolicy`; register in `AuthServiceProvider`.
5. Create FormRequests using `exists:...` validation for `*_status_id` fields.
6. Create API Resources mapping snake_case -> camelCase and embedding status objects as `{ id, key, label }`.
7. Scaffold controllers and routes under `/api/v1` and protect with `auth:sanctum` (or leave open if you ask me to postpone auth integration).
8. Add seeders reflecting frontend demo data and status seeds for local testing.
9. Add tests: feature tests for ownership, soft-delete cascade, policy enforcement, calendar range query, and date-only patch.

---

If you confirm the status seed values and the open decisions above I will scaffold the migrations, models, policies, FormRequests, resources, controllers and routes next. I will also include a short developer note explaining the small frontend changes required to integrate Sanctum cookie-based auth (CSRF endpoint and credentials include).

### Seed data examples (use these exact inserts in seeders)

// ClientStatusSeeder.php
DB::table('client_statuses')->insert([
  ['id' => Str::uuid(), 'key' => 'active',   'label' => 'Active',   'created_at' => now(), 'updated_at' => now()],
  ['id' => Str::uuid(), 'key' => 'inactive', 'label' => 'Inactive', 'created_at' => now(), 'updated_at' => now()],
  ['id' => Str::uuid(), 'key' => 'lead',     'label' => 'Lead',     'created_at' => now(), 'updated_at' => now()],
]);

// TaskPaymentStatusSeeder.php
DB::table('task_payment_statuses')->insert([
  ['id' => Str::uuid(), 'key' => 'owed', 'label' => 'Owed', 'created_at' => now(), 'updated_at' => now()],
  ['id' => Str::uuid(), 'key' => 'paid', 'label' => 'Paid', 'created_at' => now(), 'updated_at' => now()],
]);

// TaskWorkStatusSeeder.php
DB::table('task_work_statuses')->insert([
  ['id' => Str::uuid(), 'key' => 'in_progress', 'label' => 'In Progress', 'created_at' => now(), 'updated_at' => now()],
  ['id' => Str::uuid(), 'key' => 'done',        'label' => 'Done',        'created_at' => now(), 'updated_at' => now()],
]);

// ExpenseStatusSeeder.php
DB::table('expense_statuses')->insert([
  ['id' => Str::uuid(), 'key' => 'pending',      'label' => 'Pending',      'created_at' => now(), 'updated_at' => now()],
  ['id' => Str::uuid(), 'key' => 'reimbursed',   'label' => 'Reimbursed',   'created_at' => now(), 'updated_at' => now()],
  ['id' => Str::uuid(), 'key' => 'written_off',  'label' => 'Written Off', 'created_at' => now(), 'updated_at' => now()],
]);


File: [backend/.github/plans/backend-implementation-plan.md](backend/.github/plans/backend-implementation-plan.md)
Next: confirm oauth_providers cascade choice and I will scaffold migrations/models/controllers accordingly