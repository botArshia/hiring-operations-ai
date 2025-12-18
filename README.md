# TriageHR

Lightweight HR-facing shell for the upcoming AI triage flows. Built with Next.js (App Router), TypeScript, and Tailwind CSS.

## Getting Started

- Install dependencies: `npm install`
- Run the dev server: `npm run dev`
- Visit `http://localhost:3000` — the home route redirects to `/jobs`.

## Project Structure

- `src/app/layout.tsx` — global shell with top bar and responsive sidebar.
- `src/app/*` — route pages (`/jobs`, `/candidates`, `/clarification`, `/analytics`, `/settings`).
- `src/components/ui` — reusable design system pieces (`PageHeader`, `Card`, `StatusPill`, buttons, `EmptyState`).
- `src/components/layout/app-shell.tsx` — handles navigation, active state, and mobile menu.

## Design Notes

- Light theme, neutral surfaces (`#f7f7f9` background, white cards) with a calm blue accent.
- Generous spacing (`p-5`/`p-6` defaults) and large, readable labels for non-technical HR users.
- Status colors: green = good, amber = borderline, red = fail, gray = unknown.
- Components are wired with mocked data; no backend dependencies yet.
