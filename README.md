# CampusLoop

CampusLoop is a campus marketplace for students to sell, lend, donate, and find useful items within their university community. It combines a responsive React frontend with a JWT-authenticated Express API and MongoDB persistence.

> Demo listing photographs are illustrative. They may not depict the exact item, condition, or seller; see [image credits](docs/image-credits.md).

## Screenshots

![CampusLoop landing page](docs/screenshots/landing.png)

![Marketplace filters and illustrative demo listings](docs/screenshots/marketplace-filtered.png)

![Responsive My Listings page](docs/screenshots/mobile-listing.png)

These are selected from the screenshots already in `docs/screenshots/`. Other captures containing personal names or outdated request actions are intentionally not embedded here.

## Features

- Browse active student listings with search, category/type/condition/campus filters, price ranges, sorting, and pagination.
- Register and sign in with JWT authentication; protected routes restore and validate the user's session.
- Create, edit, and delete owned listings subject to backend validation and request-history restrictions.
- Submit and manage exchange requests. Owners can accept or reject pending requests; requesters can cancel pending requests; either participant can cancel an accepted request; only the owner can complete an accepted exchange.
- Reserve listings transactionally and reject competing pending requests when an owner accepts one.
- View a student dashboard with profile details, listing/request counts, and recent owned listings and requests.
- Use responsive layouts, accessible shared controls, category-specific image fallbacks, and locally hosted illustrative demo photos.
- Seed fictional development accounts and listings through a guarded, idempotent script.

## Technology

| Area | Stack |
| --- | --- |
| Frontend | React 19, React Router 7, Vite 8, Tailwind CSS 4, Axios, Lucide React |
| Backend | Node.js, Express 5, Mongoose 9, MongoDB |
| Authentication | bcryptjs password hashing, signed JWT bearer tokens |
| Validation | express-validator and Mongoose schema validation |
| Tests | Node.js built-in test runner, Supertest, mocked data-layer tests |

Use Node.js `20.19+` or `22.12+` (or a newer supported release) for the Vite version in the lockfile. Both workspaces have their own `package-lock.json`.

## Architecture

```mermaid
flowchart LR
    student["Student browser"] --> spa["React SPA<br/>Vite + Tailwind"]
    spa -->|"JSON requests /api/*<br/>Bearer JWT"| api["Express API"]
    spa -->|"Configured image URLs"| images["Static demo image host<br/>or local Vite public assets"]
    api --> auth["Auth middleware<br/>JWT verification"]
    api --> listing["Listing, request,<br/>and dashboard routes"]
    listing --> service["Request service<br/>MongoDB transactions"]
    auth --> models["Mongoose models<br/>validation and indexes"]
    service --> models
    models --> db[("MongoDB<br/>replica set / transaction-capable deployment")]
```

The API derives owner and campus identity from the authenticated user. Request state transitions and listing reservations are enforced server-side. See [architecture details](docs/architecture.md) and the [API reference](docs/api-reference.md).

## Installation and local setup

Prerequisites:

- Node.js version listed above and npm.
- A MongoDB development database named `campusloop`. Exchange workflows require MongoDB transactions, so use a replica-set-enabled local deployment or a transaction-capable hosted deployment.

From the repository root, install the locked dependencies:

```powershell
npm --prefix server ci
npm --prefix client ci
```

Create local environment files only if they do not already exist. These commands do not overwrite existing `.env` files:

```powershell
if (!(Test-Path server\.env)) { Copy-Item server\.env.example server\.env }
if (!(Test-Path client\.env)) { Copy-Item client\.env.example client\.env }
```

Configure `server/.env` locally. The server requires:

| Variable | Purpose |
| --- | --- |
| `PORT` | API listening port; the supplied example uses `5000`. |
| `MONGODB_URI` | Private development connection string targeting the `campusloop` database. |
| `JWT_SECRET` | A strong, unique local signing secret. Never commit or share it. |
| `JWT_EXPIRES_IN` | JWT lifetime accepted by `jsonwebtoken` (the supplied example uses `7d`). |
| `CLIENT_URL` | Exact frontend origin allowed by CORS (the supplied example uses `http://localhost:5173`). |
| `NODE_ENV` | Use `development` for local work and guarded demo scripts. |

The client uses `VITE_API_URL` as its API base URL. The supplied `client/.env.example` points to `http://127.0.0.1:5000/api`; keep the `/api` suffix exactly once. Client API methods append paths such as `/auth/login` and `/listings`, so do not include `/api` again in an endpoint.

Run the API and frontend in separate terminals from the repository root:

```powershell
npm --prefix server run dev
```

```powershell
npm --prefix client run dev
```

The Vite development server normally runs at `http://localhost:5173`. Ensure that `CLIENT_URL` matches the origin used by the browser and that `VITE_API_URL` reaches the API. The API health check is `GET /api/health`.

Actual secrets and connection strings belong only in ignored local `.env` files or a secret manager. Do not paste them into issues, screenshots, documentation, or shell history. `.env.example` files contain variable names and safe placeholders only; they are not production credentials.

## Development demo data

The demo seeder creates three fictional Manipal University Jaipur student accounts and ten `ACTIVE` listings. The completed development seeding run created **3 users and 10 listings**. The script is idempotent: existing accounts, passwords, listings, and requests are not overwritten or deleted. Re-running it skips matching records.

To run it locally, first verify that `server/.env` points to the intended development database named `campusloop`. Then, in PowerShell, opt in and supply a private demo password without placing it in the command text:

```powershell
$env:NODE_ENV = 'development'
$env:SEED_DEMO = 'true'
$securePassword = Read-Host -AsSecureString -Prompt 'Choose a demo account password'
$credential = New-Object -TypeName System.Net.NetworkCredential -ArgumentList '', $securePassword
$env:DEMO_PASSWORD = $credential.Password
$securePassword.Dispose()
$credential = $null
npm --prefix server run seed:demo
Remove-Item Env:NODE_ENV, Env:SEED_DEMO, Env:DEMO_PASSWORD
```

`DEMO_PASSWORD` must be at least 8 characters and no more than 72 UTF-8 bytes. The script refuses production, requires `SEED_DEMO=true`, checks the database name before writing, hashes the password using the existing authentication behavior, and reports created/skipped counts. It does not create fake exchange history.

### Attach photos to already-seeded listings

Set `DEMO_IMAGE_BASE_URL` to an absolute HTTP(S) URL serving `client/public/demo-images/`. For a local Vite server this can be `http://localhost:5173/demo-images`; use a publicly reachable static host when browsers are on other machines.

The attachment script defaults to a read-only dry run. Verify `server/.env` targets the development database, then:

```powershell
$env:NODE_ENV = 'development'
$env:ATTACH_DEMO_IMAGES = 'true'
$env:DEMO_IMAGES_DRY_RUN = 'true'
$env:DEMO_IMAGE_BASE_URL = 'http://localhost:5173/demo-images'
npm --prefix server run demo:images
```

Review the planned exact owner/title matches and skip reasons. Applying changes requires explicit approval and both additional write gates:

```powershell
$env:DEMO_IMAGES_DRY_RUN = 'false'
$env:APPLY_DEMO_IMAGES = 'true'
npm --prefix server run demo:images
```

The script updates only `imageUrl` on eligible `ACTIVE` demo listings that have no `PENDING` or `ACCEPTED` request. It skips missing, ambiguous, non-demo, or ineligible records. It never changes ownership, other listing fields, or request history. The attachment script was not run during this documentation finalization.

See [server demo-script instructions](server/scripts/README.md) for all safety checks and exchange-workflow testing guidance.

## Testing

Run the requested checks from the repository root:

```powershell
npm --prefix client run lint
npm --prefix client run build
npm --prefix server test
git diff --check
```

The backend tests use `node --test` with Supertest and mocked data-layer behavior. They cover authentication, listing validation/authorization, request transitions and reservation conflicts, dashboard data, and health/error responses. See [test details and recorded verification](docs/testing.md).

## Engineering decisions

- **Server-derived identity:** create and update operations never trust a client-supplied owner or campus; the API uses the authenticated account.
- **Transaction-backed exchange state:** listing reservation and request transitions commit together. Conditional status updates and the unique active-request index protect against duplicate or competing reservations.
- **One set of enums and invariants:** request and listing validation use the backend's actual category, type, condition, status, date, and price rules.
- **No image upload subsystem:** listings accept optional absolute HTTP(S) image URLs. Demo photos are static assets with recorded attribution; category-specific placeholders remain available.
- **Explicit demo writes:** seed and attachment scripts have development/database checks and opt-in gates. Existing data is not overwritten, and photo attachment has a dry-run-first workflow.
- **Focused scope:** the product supports student listings and exchange requests; payment processing and chat are intentionally out of scope.

## Known limitations

- The dashboard/API returns at most **20 recent owned listings**. Use **My Listings** for the separate listings view; older records are not included in the dashboard payload.
- MongoDB must support multi-document transactions for exchange workflows and the image-attachment apply mode.
- The automated backend suite is not a browser end-to-end suite. Browser-level checks remain manual.
- The browser stores the bearer token in `localStorage`; there is no refresh-token or httpOnly-cookie session flow.
- There is no payment processing, chat, email verification, password reset, or user-provided image upload.
- Demo photographs are illustrative, not proof of an item's identity or condition. Review [image credits and license terms](docs/image-credits.md).

## Documentation

- [Architecture](docs/architecture.md)
- [API reference](docs/api-reference.md)
- [Testing and verification](docs/testing.md)
- [CodeZero and Copilot activity record](docs/codezero-activities.md)
- [Demo image credits](docs/image-credits.md)
