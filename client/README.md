# ExperimentLog

**A lab notebook for comparing machine learning experiments.** Record the dataset, model settings and evaluation scores for each run, then revisit the results when choosing which model to improve.

Built by [Kumar Prince](https://github.com/princee09) with MongoDB, Express, React and Node.js.

## What you can track

Each experiment has a title, algorithm, dataset and status. Add hyperparameters, notes and four optional percentage scores — accuracy, precision, recall and F1. Leave unavailable scores blank so a missing result stays distinct from a measured zero.

For example, run a random forest with 100 trees and again with 200 trees. Record both experiments against the same test split. Search by title, filter by algorithm or status, and review whether recall improved at the cost of precision. Use the notes field to record the split and evaluation method.

ExperimentLog stores results entered by the researcher. Training and evaluation happen outside the application.

## Access and ownership

| Action | Researcher | Admin |
| --- | --- | --- |
| Create experiments | Yes | Yes |
| List and view experiments | Own | All |
| Edit experiments | Own | Own |
| Delete experiments | Own | All |
| View users and platform statistics | No | Yes |

Public registration creates a researcher account. An administrator is created separately with the seed command. The API checks the signed-in user's identity, role and record ownership. Hiding a button in React alone would still leave the API accessible.

## How a request travels through the app

1. **React and Vite** render the interface. React Router handles navigation, Axios sends API requests, and Recharts displays metrics.
2. **Express and Node.js** match the route. For protected requests, middleware verifies the bearer token and loads the current user. Controllers apply permissions and validate inputs.
3. **Mongoose and MongoDB** store users and experiments. Each experiment references its owner through `userId`. The API returns JSON to the client.

The authentication layer uses bcryptjs for password hashing and JSON Web Tokens for access tokens. The active middleware lives in `server/src/middleware/`.

## Run locally

Use Node.js 22.14 or a compatible version, npm, Git and a MongoDB database. The commands below use Windows PowerShell.

### 1. Install both applications

```powershell
git clone https://github.com/princee09/ExperimentLog.git
Set-Location ExperimentLog
npm.cmd --prefix server ci
npm.cmd --prefix client ci
```

### 2. Configure the API

From the repository root, create the local settings file once.

```powershell
if (!(Test-Path server/.env)) { Copy-Item server/.env.example server/.env }
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

Use the generated value as your JWT secret. Keep it private. Edit `server/.env` using the keys below. Replace all angle-bracket placeholders.

```dotenv
PORT=5000
MONGO_URI=<MongoDB connection string including the database name>
JWT_SECRET=<generated random value>
JWT_EXPIRY=1h
BCRYPT_SALT=12
ADMIN_EMAIL=<your admin email>
ADMIN_PASSWORD=<unique admin password>
CORS_ORIGIN=http://localhost:5173
```

For Atlas, create a database user, allow your current public IP in the project's network settings and copy the driver URI. Put `experimentlog` after the hostname slash and before any query string. If the network changes, check the IP access list again. Keep real credentials out of Git and screenshots.

### 3. Start the backend

Run from the repository root in terminal 1.

```powershell
npm.cmd --prefix server run dev
```

Check [API health](http://localhost:5000/api/health). The server should connect to MongoDB and listen on port 5000.

### 4. Start the frontend

Open terminal 2 at the repository root. Run the first command once if you need an administrator.

```powershell
npm.cmd --prefix server run seed:admin
npm.cmd --prefix client run dev
```

Open [ExperimentLog](http://localhost:5173). Register a researcher or sign in with the seeded administrator. If Vite uses another port, update `CORS_ORIGIN` to match and restart the API.

## API quick reference

Base URL — `http://localhost:5000/api`. For protected requests send `Authorization: Bearer <token>`.

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/health` | Check API availability |
| POST | `/auth/register`, `/auth/login` | Register or sign in |
| GET | `/auth/me` | Fetch the current user |
| POST | `/auth/logout` | Sign out |
| GET, POST | `/experiments` | List accessible records or create one |
| GET, PUT, DELETE | `/experiments/:id` | View, update or delete one record |
| GET | `/admin/users`, `/admin/stats` | Review users and aggregate counts |

## Verification

Run these commands from the repository root.

```powershell
npm.cmd --prefix server test
npm.cmd --prefix client run lint
npm.cmd --prefix client run build
```

**Verified during setup** — the backend connected to MongoDB Atlas and started on port 5000. The final test count, client build and end-to-end workflows still need confirmation. A test run that discovers zero tests gives no coverage.

### Manual checks

- [ ] Register two researchers. Check duplicate registration and incorrect passwords.
- [ ] Create a record as the first researcher, edit it, reload and verify that the change persists after signing back in.
- [ ] Check that a score of 101 is rejected and a score of 0 is preserved.
- [ ] Confirm that the second researcher cannot access the first researcher's record, even by its ID.
- [ ] Check the administrator's user list, experiment access and totals. Delete only a disposable test record.
- [ ] Sign out and confirm protected pages require authentication.

## Development with Code0

I used the Code0 VS Code extension to inspect the project and assist with implementation. The table separates my checks from automated checks performed by the agent.

| Activity | How Code0 helped | What I checked and the outcome |
| --- | --- | --- |
| Project structure | Mapped the Vite client, Express server and dependencies. | I reviewed the project tree in VS Code and identified two middleware directories. The active location is now `server/src/middleware/`. |
| Authentication middleware | Proposed edits to the bearer-token checks and role guard. | I reviewed a proposed deletion of all 35 lines and declined it. Code0 subsequently reported syntax checks passing. Permission checks still require two test accounts. |
| MongoDB integration | Set up the connection logic and startup validation. | I ran the server, diagnosed an Atlas connection failure, updated the network access entry and confirmed the connection and port in the terminal. |
| Environment configuration | Added an example configuration and Git ignore rules. | I ran `git check-ignore server/.env` and `git ls-files server/.env`. Git ignored the file and did not list it as tracked. |

## Limitations

- Results are entered manually. Comparing scores is meaningful only when the dataset, evaluation split and metric definitions are comparable.
- The client keeps the access token in memory. A full page reload may require another sign-in.

<!-- Before submission, add a real application screenshot or a short demo link here. Update verification results after running the checks. -->
