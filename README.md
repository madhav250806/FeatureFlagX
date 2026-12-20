# FeatureFlagX — Frontend Dashboard

Modern React 18 + Vite admin dashboard for **FeatureFlagX**, a dynamic feature flag management platform. Built with React Router v6, Axios, Recharts, and plain CSS with full responsive support.

## Features

- **Authentication & RBAC**: Login & Register pages with validation, JWT stored in `localStorage`, automatic `Authorization: Bearer <token>` injection, global `401` logout/redirect, and role-based permissions (`ADMIN`, `DEVELOPER`, `VIEWER`).
- **Dashboard**: KPI stat cards (projects, flags, enabled flags, evaluations today), 7-day evaluation trend line chart, and recent audit activity feed.
- **Projects**: Searchable project cards grid and Create Project modal.
- **Project Detail**: Environment tabs (`Development`, `Staging`, `Production`), searchable/filterable feature flag table (`All`, `Enabled`, `Disabled`, `Archived`), optimistic ON/OFF toggles with rollback on failure, Create Flag modal, and team member management (`ADMIN` only).
- **Flag Detail**: Edit metadata, per-environment enable toggle, `RolloutSlider` with quick presets (`5%`, `20%`, `50%`, `100%`), targeting rules builder (attribute, operator, value), archive/restore and permanent delete with confirmation modal, and per-flag audit history panel.
- **Audit Logs**: Filterable table (user, action, entity, date range) with pagination.
- **API Keys** (`ADMIN` only): Project-scoped masked keys per environment, one-time reveal of newly generated keys with copy button, and key revocation.
- **Analytics**: Bar chart of evaluations per flag, pie chart of enabled vs. disabled flags in Production, and cross-environment rollout progress view.

## Getting Started

```bash
npm install
npm run dev
```

Open the local URL printed by Vite (default: `http://localhost:5173`).

### Demo Accounts (Mock Mode)

All demo accounts use the password **`password123`**:

| Role | Email | Permissions |
| --- | --- | --- |
| `ADMIN` | `admin@featureflagx.io` | Full access including team members & API keys |
| `DEVELOPER` | `dev@featureflagx.io` | Create/edit/toggle/archive flags and projects |
| `VIEWER` | `viewer@featureflagx.io` | Read-only access across the dashboard |

### Seeded Mock Data

- **2 Projects**: E-Commerce Web App (`ecommerce-web`), Mobile Checkout Service (`mobile-checkout`)
- **8 Feature Flags**: `dark_mode`, `online_payment`, `special_offers`, `new_checkout_flow`, `ai_recommendations` (archived), `express_shipping`, `biometric_login`, `loyalty_rewards`
- **3 Environments**: Development (`DEV`), Staging (`STAGING`), Production (`PROD`)
- **18 Audit Logs** across users, actions, entities, and timestamps
- **5 Masked API Keys** across projects and environments

## Switching from Mock Mode to the Real Backend

Switching to your live backend requires a **single one-line change** in [`src/config.js`](src/config.js):

```js
export const USE_MOCK = false; // change from true to false
```

Configure the backend base URL via a `.env` file (see `.env.example`):

```env
VITE_API_BASE_URL=http://localhost:8080/api/v1
```

If `VITE_API_BASE_URL` is not provided, it defaults to `http://localhost:8080/api/v1`.

### Expected Backend Endpoints

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `POST` | `/auth/register` | Register a new user (`{ name, email, password, role }`) |
| `POST` | `/auth/login` | Authenticate user (`{ email, password }`) → `{ token, user }` |
| `GET` / `POST` | `/projects` | List or create projects |
| `GET` | `/projects/{id}` | Get project details & team members |
| `POST` | `/projects/{id}/members` | Add team member |
| `PUT` | `/projects/{id}/members/{memberId}` | Update team member role |
| `DELETE` | `/projects/{id}/members/{memberId}` | Remove team member |
| `GET` | `/projects/{id}/flags?env=DEV` | List flags scoped to an environment |
| `POST` | `/projects/{id}/flags` | Create a feature flag |
| `GET` | `/flags/{id}` | Get single flag with all environments |
| `PUT` | `/flags/{id}` | Update flag name, description, or archive state |
| `DELETE` | `/flags/{id}` | Delete a flag permanently |
| `PUT` | `/flags/{id}/environments/{env}` | Update `{ enabled, rolloutPercentage, rules }` |
| `GET` | `/audit-logs` | Paginated, filterable audit logs |
| `GET` / `POST` | `/projects/{id}/api-keys` | List masked keys or generate a new key |
| `DELETE` | `/api-keys/{id}` | Revoke an API key |
| `GET` | `/analytics/summary` | Dashboard stats, 7-day trend, charts & rollout matrix |

## Project Structure

```text
src/
  api/          # Axios client + domain API modules
  components/   # Reusable UI components
  context/      # AuthContext and ToastContext
  mock/         # Seeded mock dataset and mutation helpers
  pages/        # Route-level page components
  styles/       # Global stylesheet & responsive layout
  utils/        # Date, number, and error formatting helpers
  config.js     # USE_MOCK flag, API base URL, environments, rule metadata
  App.jsx       # Route definitions & layout shell
  main.jsx      # Entry point
```

## Production Build

```bash
npm run build
npm run preview
```

## Run with Docker

```bash
docker build -t featureflagx-frontend .
docker run -p 5173:80 featureflagx-frontend
```

Open `http://localhost:5173`. To point the containerized build at a live backend API (with `USE_MOCK = false` in `src/config.js`), pass `VITE_API_BASE_URL` at build time:

```bash
docker build --build-arg VITE_API_BASE_URL=https://your-api.com/api/v1 -t featureflagx-frontend .
```
