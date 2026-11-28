# Xpand Bharat HR

The HR portal for Xpand Bharat — a React + Vite frontend for the
[xpand-bharat-hr-backend](../xpand-bharat-hr-backend) API. Same codebase as
Aurigin's portal, rebranded (navy and orange, Xpand Bharat logo), with
Xpand Bharat's leave types and without Aurigin's BNI and BeeBark pages.

## Setup

```bash
npm install
cp .env.example .env.local   # points at the local API (port 4001)
npm run dev                  # http://localhost:5180
```

The backend must be running (`npm run dev` in `xpand-bharat-hr-backend`, on
port 4001) — the app loads everything from the API and shows a "Couldn't
reach the Xpand Bharat HR API" screen with a Retry button if it can't. The
ports differ from Aurigin's (4000/5173) so both can run side by side.

Log in with a seeded account; `npm run seed` on the backend prints a
one-time temp password for each. Accounts created that way land on a
forced change-password prompt on first login.

## Environment

| Variable | Purpose |
|---|---|
| `VITE_API_URL` | Base URL of the API, including `/api`. e.g. `http://localhost:4001/api`. |

## Scripts

| Script | Does |
|---|---|
| `npm run dev` | Vite dev server with HMR |
| `npm run build` | Production build to `dist/` |
| `npm run preview` | Serve the built `dist/` locally |
| `npm run lint` | Oxlint |
| `npm run guide` | Regenerates the role guides in `public/` (`-- --api <url> --token <jwt>` to use live settings) |

## How it's put together

- `src/context/AuthContext.jsx` — login, the stored JWT, and the current
  user. `src/lib/api.js` attaches the token to every request and bounces to
  `/login` on a 401.
- `src/context/HRDataContext.jsx` — loads every collection once after
  login and exposes the mutators pages call. Each mutator writes through
  the API, then refetches what the change affects, so there's no local
  copy of server state to drift.
- `src/data/*.js` — static constants and pure helpers only (leave types,
  departments, core values, the policy text shown during onboarding).
  Employee, leave, attendance, kudos and announcement *records* all come
  from the API.
- Routes are role-gated in `src/App.jsx` via `RequireAuth` / `RequireRole`
  (Analytics is admin/hr only), and the sidebar filters its own links by
  role to match.
- The logo ships twice (`public/logo-*.png` and `logo-*-dark.png`);
  `BrandLogo` renders both and `index.css` shows the one for the theme.
- HR runs the company from the portal: the Handbook page (upload/replace
  the PDF — until one exists, new hires acknowledge the policies HR shares
  with them), Holidays (the company calendar), Settings (leave accrual,
  probation, office hours, weekly offs per department, the new-hire
  checklist), Attendance (edit anyone's day), and each profile's HR actions
  (edit details, reset password, adjust leave balances).
- New hires get a guided welcome flow (`src/components/onboarding/`) that
  walks them through meeting the team and acknowledging company policies
  before the rest of the app opens up.

## Deploying to Vercel

`vercel.json` rewrites all paths to `/`, so client-side routes survive a
direct visit or a refresh instead of 404ing.

1. In the Vercel dashboard: **Add New… → Project**, import this repo.
2. Set `VITE_API_URL` (Settings → Environment Variables) to the deployed
   API, e.g. `https://<backend-project>.vercel.app/api`. It's read at
   build time, so changing it needs a redeploy to take effect.
3. Make sure the backend's `CORS_ORIGIN` includes this app's deployed
   origin, or every request will fail CORS.
