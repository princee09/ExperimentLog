# ExperimentLog

ExperimentLog is a MERN app for recording and comparing machine-learning experiment configurations and results. It stores manually entered data; it does not train models or process datasets.

## Features and roles

- Researchers register, record experiments, track metrics/status, search and filter their own work, and compare 2–4 runs.
- Administrators can view platform statistics and registered users, see all experiments, edit their own experiments, and delete any experiment.
- Passwords are hashed with bcryptjs. Protected API requests use a one-hour JWT. The frontend keeps the token in memory, so a page reload signs the user out.

## Stack and structure

- React, Vite, React Router, Axios, Lucide, Recharts
- Node.js, Express, Mongoose, MongoDB, bcryptjs, JWT

```text
client/src/                 React app, auth, workspace and pages
server/src/config/          Environment and MongoDB configuration
server/src/models/          User and Experiment schemas
server/src/controllers/     Auth, experiment and admin handlers
server/src/routes/          REST API routes
server/src/middleware/      JWT/role checks and error responses
server/scripts/seedAdmin.js Repeat-safe admin account creation
server/tests/               Node built-in tests; no database required
```

## Local setup

1. Install Node.js 22 or newer and have a MongoDB database available.
2. Copy `server/.env.example` to `server/.env`. Set `MONGO_URI`, a private `JWT_SECRET` of at least 32 characters, and `ADMIN_EMAIL` / `ADMIN_PASSWORD` (at least 12 characters). Keep `.env` files private.
3. Copy `client/.env.example` to `client/.env.local` if the API is not at the default URL. Set `VITE_API_URL=http://localhost:5000/api` for the local backend.
4. In one PowerShell window, run the backend from the project root:

   ```powershell
   Set-Location server
   npm.cmd run dev
   ```

5. In another PowerShell window, run the frontend:

   ```powershell
   Set-Location client
   npm.cmd run dev
   ```

6. To create the administrator, run `npm.cmd run seed:admin` from `server\`. It does not promote an existing researcher; choose an unused `ADMIN_EMAIL` or create the account separately.

## API

All endpoints return JSON with a `success` field and data/message. Protected endpoints require `Authorization: Bearer <token>`.

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| GET | `/api/health` | Public | Health response |
| POST | `/api/auth/register` | Public | Create researcher account |
| POST | `/api/auth/login` | Public | Sign in and receive JWT |
| GET | `/api/auth/me` | Signed in | Current user |
| POST | `/api/auth/logout` | Signed in | Stateless logout acknowledgement; client discards token |
| GET, POST | `/api/experiments` | Signed in | List or create experiments |
| GET, PUT, DELETE | `/api/experiments/:id` | Signed in | Read, update or delete an experiment |
| GET | `/api/admin/users` | Admin | Paginated user list |
| GET | `/api/admin/stats` | Admin | Platform counts and best recorded accuracy |

Experiment listing accepts `search` (title), `algorithm`, `status`, and `sort=asc|desc` (creation date). Metrics may be omitted or null; recorded metric values must be 0–100.

## Roles

| Action | Researcher | Admin |
| --- | --- | --- |
| View experiments | Own only | All |
| Create experiments | Yes | Yes |
| Update experiments | Own only | Own only |
| Delete experiments | Own only | Any |
| View users and platform stats | No | Yes |

## Checks

- `server\`: `npm.cmd test` — **8 tests passed** (controller validation, auth, role checks and ownership; no MongoDB connection).
- `client\`: `npm.cmd run lint` — **passed**.
- `client\`: `npm.cmd run build` — **not verified here**. Vite could not write its temporary config under `client/node_modules/.vite-temp` in this sandbox. Run `npm.cmd run build` from `client\` in a normal PowerShell session.
- `http://localhost:5000/api/health` — **not reachable from this session**; run `Invoke-RestMethod http://localhost:5000/api/health` locally to verify the running backend.

## Screenshots

Add genuine screenshots after running the application locally.

## AI-assisted development and limitations

Code0 was used for project analysis/planning and the reported scaffolding, configuration, model and partial middleware work. CodeZero work items tracked the backend and frontend implementation and verification in this repository. The test results above are from commands actually run in this session. No direct Codex CLI activity is represented as Code0 work.

Live Atlas-backed workflows and the frontend production build still need local verification. Future improvements could add pagination for experiment lists and end-to-end tests against a dedicated test database.
