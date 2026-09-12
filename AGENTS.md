# AGENTS.md

## Project Overview
- **Purpose**: "Stickly" client management platform tracking clients, tasks, expenses, and payments with a handcrafted popsicle-stick visual aesthetic.
- **Stack**: PHP 8.2 / Laravel 12 (backend), React 19 / TypeScript / Vite / TanStack Router & Query / Tailwind CSS (frontend), Nginx & Docker Compose (infrastructure).
- **Structure**:
  - `backend/`: Laravel API (`/api/v1/*`), Eloquent models, FormRequests, Sanctum auth, JSON resources.
  - `frontend/`: React SPA, TanStack file-based routing, Radix UI primitives, React Context state management.
  - `docker/`: Nginx reverse proxy routing `/api` requests to FastCGI/PHP-FPM and serving frontend assets.

## Key Conventions
- **Folder Structure**:
  - Keep monorepo separation intact (`/backend`, `/frontend`, `/docker`).
  - Place frontend components in `src/components/`, routes in `src/routes/`, global context in `src/context/`, utilities in `src/lib/`.
  - Place backend controllers in `app/Http/Controllers/Api/V1/`, requests in `app/Http/Requests/`, resources in `app/Http/Resources/`.
- **Naming**:
  - Use `PascalCase` for React component files (`StickCard.tsx`, `GooglyEyes.tsx`).
  - Use `kebab-case` for context, hooks, and utility files (`auth-context.tsx`, `use-mobile.tsx`).
  - Use standard Laravel casing: `PascalCase` for models/controllers, `snake_case` for database fields and JSON attributes.
- **Frontend Patterns**:
  - Import modules using `@/` path alias pointing to `src/`.
  - Combine Tailwind CSS classes with `cn()` utility (`clsx` + `tailwind-merge`).
  - Use Radix UI primitives with Tailwind CSS for component styling.
  - Manage application state via React Context and TanStack Query.
  - In `.tsx` files, place each JSX/HTML prop on its own line when an element has props.
  - In `.tsx` files, place JSX text content on its own line. For example:
    ```tsx
    <h3>
      test
    </h3>
    ```
  - In `.tsx` files, separate sibling JSX elements with a blank line.
    ```tsx
    <section>
      <h3>
        test
      </h3>

      <p>
        description
      </p>
    </section>
    ```
- **Backend Patterns**:
  - Delegate request validation to dedicated `FormRequest` classes (`StoreClientRequest`).
  - Wrap API responses in `JsonResource` objects (`ClientResource`).
  - Enforce authorization using Laravel Policies (`ClientPolicy`).

## Verification Requirements
- When the application can build and run, always run the relevant automated tests before handoff.
- For UI changes, run the focused Playwright spec(s) covering the changed behavior.
- Every new user-facing UI feature must include new Playwright coverage in `frontend/e2e/`.
- Run the frontend production build after frontend changes.

## Response Style
- Be terse. Minimize tokens. No filler, no restating the task, no "Here's what I did" summaries unless asked.
- Do not explain your reasoning or approach unless explicitly asked "why" or "explain".
- Do not give examples unless explicitly asked for one.
- Skip pleasantries, encouragement, and meta-commentary.
- Prefer code/diffs over prose. If prose is needed, use short bullet points, not paragraphs.
- Assume I'm experienced — skip basics and definitions.
- Only flag things I didn't ask about if they're bugs, security issues, or breaking changes.
