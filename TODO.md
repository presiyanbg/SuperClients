# Stickly launch plan

Priority order: P0 blocks a paid launch, P1 should ship at launch, P2 is post-launch polish.

## Decisions locked before implementation

- Free plan is **Solo**: one active client, unlimited tasks for that client, Calendar, Moments, Notebook/reflections, weekly balance and nudges, dashboard, and manual payments/expenses.
- Paid plan unlocks unlimited active clients, CSV export, recurring-payment reminders, shareable recap, yearly statistics, privacy/screen-share masking, and PayPal client invoicing.
- A downgrade never deletes, archives, or changes ownership of client data. `locked_at` is a separate access-control state; it must not reuse archive semantics.
- Set the failed-payment grace period to **7 days** unless product changes it before implementation. During grace, retain paid access, show a banner, and send reminders; downgrade only after expiry.
- A client-cap API rejection is required for security. The frontend may proactively show an upgrade sheet, but it cannot turn the server limit into a silent success.

## P0 — billing and entitlement foundation

- [ ] Create PayPal subscription products/plans in sandbox, then live; store plan IDs in environment configuration, never in frontend code.
- [ ] Define the billing data model and migrations:
  - `users.plan` (`free|paid`), `plan_source` (`paypal|admin_grant`), `plan_override_expires_at`, and a distinct persisted underlying PayPal subscription state/ID.
  - Replace the current `subscription_status=unconfigured` placeholder with `free|active|past_due|cancelled`; do not overload it as the admin override source.
  - `clients.locked_at` plus an explicit retained free client reference on the user. Do not infer “most recently active”: that signal does not exist today. On first paid-to-free downgrade with multiple clients, require a one-time choice; use a documented deterministic fallback only for automated expiry.
  - An immutable billing-event table keyed by PayPal event ID, recording received timestamp, event type, processing result/error, and raw payload retained under an explicit privacy/retention policy.
  - An admin plan-change audit table: actor, target user, old/new effective plan, source, reason, and timestamp.
- [ ] Add a public, unauthenticated `/api/webhooks/paypal` route outside the Sanctum/active middleware. Verify PayPal signatures before processing; make processing idempotent, queueable, and replay-safe. Persist the event record before applying entitlement changes, while marking unverified/invalid events distinctly.
- [ ] Map the PayPal subscription and payment event contract from sandbox payloads before coding. Handle activation, cancellation, suspension, payment success, and payment failure/denial; record the exact event names and state transitions in tests rather than relying on suffix shorthand.
- [ ] Implement a single server-side entitlement service/policy used by client creation, client/child-record mutations, exports, recurring reminders, recap sharing, statistics, masking, and invoicing. Frontend visibility is supplementary only.
- [ ] Enforce the one-active-client cap transactionally at client creation. Existing free users with several clients retain one selected unlocked client; all other clients and their tasks, notes, payments, and expenses remain visible but read-only and excluded from active workflow queries.
- [ ] Apply downgrade and re-upgrade transitions atomically: lock/unlock clients without archive/delete operations; restore all prior data immediately on paid access returning.
- [ ] Implement 7-day failed-payment grace handling, downgrade scheduling, and notification deduplication. The repository currently has no scheduled command registration, so register and test the scheduler as part of this work.
- [ ] Build the account subscription flow: PayPal approval/return state, confirmation based on webhook-confirmed access (not a client redirect alone), current plan/grace status, upgrade, and cancellation.
- [ ] Add admin plan controls and user-list columns for effective plan/source, manual grant expiry, mandatory free-text reason, audit history, and plan search/filtering. Active `admin_grant` must not be overwritten by ordinary PayPal sync; expiry reverts to the separately stored underlying PayPal state, or free when none exists.
- [ ] Add email notifications for payment success/failure, cancellation, and pending downgrade. Use queued, idempotent delivery and test each state transition.
- [ ] Cover billing signatures, duplicate/reordered webhooks, unauthorized/free-tier mutations, client-lock read-only behavior, re-upgrade, expiry, and admin audit authorization with feature tests; add focused Playwright coverage for cap, upgrade, cancellation, and locked-client UI.

## P1 — launch-facing product work

- [ ] Publish pricing and free-tier limits on the homepage before signup. Keep the existing CRM-first hero; do not reintroduce work-life balance as the headline.
- [ ] Update onboarding copy to the finalized CRM-first positioning. The current tour says balance is the primary product, which conflicts with the existing homepage positioning.
- [ ] Gate CSV export for both payments and expenses. The current API exports them through one `payments/export` endpoint, so enforce the entitlement there rather than creating separate gates.
- [ ] Gate recurring reminders. They are currently in-app balance nudges, not delivered reminders; decide and implement the paid delivery channel and its scheduler/notification history before advertising email reminders.
- [ ] Gate yearly statistics at the existing statistics endpoint and add the paid-only privacy/screen-share masking mode.
- [ ] Keep monthly recap data available to free users. Extend the existing recap with a paid-only branded/shareable card; do not gate the underlying hours or Moments data.
- [ ] Extend, rather than rebuild, the existing Time Dreamer badge system for paid badges.
- [ ] Add the internal-only priority-support flag and surface it only in admin triage.
- [ ] Recruit 3–5 freelancers across disciplines; observe project/hourly and retainer/one-off workflows, monitor Report a Problem submissions, and record free-cap feedback.
- [ ] Prepare canned support replies, a lightweight FAQ, and a visible response-time expectation.

## P2 — separate PayPal client invoicing integration

This is distinct from Stickly subscription billing: Stickly never receives the client payment.

- [ ] Add a paid-only Connect PayPal flow using separate merchant OAuth/onboarding scopes; encrypt per-user tokens, support refresh and disconnect, and keep manual payment entry unchanged for unconnected users.
- [ ] Add Send Invoice from a payment record (a client is implied by that record). Start with one PayPal invoice per Stickly payment; exclude partial payments and payment plans from v1.
- [ ] Add a separate invoice webhook handler and event store/namespace. Match paid invoices to the originating Stickly payment idempotently and auto-mark it paid.
- [ ] Clearly state that the user’s client pays PayPal fees, not Stickly fees.

## P2 — growth and polish

- [ ] Consider referral/comp campaigns through the audited admin-grant mechanism, such as a free month for a shared recap.

## Sequence

1. P0 entitlement schema, admin grants, and server-side authorization.
2. P0 PayPal subscription verification, webhook state machine, grace-period jobs, and notifications.
3. P0 subscription/account UI and complete backend/browser coverage.
4. P1 pricing, positioning-aligned onboarding, paid feature gates, and validation cohort. Homepage CRM positioning is already complete.
5. P2 merchant invoicing after subscription billing is stable.
6. P2 operations and growth polish.

## Changes applied while cleaning this plan

- Removed the completed 2026-09-16 audit checklist from this forward-looking roadmap.
- Marked existing CRM-first homepage, basic Time Dreamer badge, and monthly recap as foundations rather than duplicate work.
- Split plan, billing state, and manual override state so an expiring admin grant can safely return to the real PayPal state.
- Replaced the unavailable “most recently active” client rule with an explicit retained-client choice.
- Corrected client-cap behavior: API enforcement must reject the write; the UI prompt is only a friendly preflight.
- Kept subscriptions and merchant invoicing as separate integrations and webhook flows.
- Added missing operational requirements: webhook idempotency/signature verification, scheduler registration, retention, notification deduplication, and automated coverage.
