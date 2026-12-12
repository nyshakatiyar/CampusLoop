# CampusLoop

CampusLoop is a campus marketplace for students to sell, lend, donate, and find useful items within their university community. It combines a responsive React frontend with a JWT-authenticated Express API and MongoDB persistence.

> Demo listing photographs are illustrative. They may not depict the exact item, condition, or seller; see [image credits](docs/image-credits.md).

## Screenshots

### 1. Landing Page

<p align="center">
  <img src="docs/screenshots/landing.png" alt="CampusLoop landing page with its campus-sharing message and marketplace call to action" width="100%">
</p>
<p align="center"><sub>The forest-green and off-white landing page introduces the student marketplace.</sub></p>

### 2. Student Authentication — Login and Registration

<table>
  <tr>
    <td width="50%" align="center">
      <img src="docs/screenshots/login.png" alt="Login page with blank email and password fields" width="100%">
      <br><sub>Login</sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/screenshots/register.png" alt="Registration page with blank name, email, campus, and password fields" width="100%">
      <br><sub>Create an account</sub>
    </td>
  </tr>
</table>

### 3. Marketplace — Product Listings, Photographs, Search and Filters

<p align="center">
  <img src="docs/screenshots/marketplace-filtered.png" alt="Marketplace with search and category, type, condition, sort, price, and campus filters above illustrated product listings" width="100%">
</p>
<p align="center"><sub>Filtered demo listings use illustrative, credited photographs; they do not represent the exact items or their condition.</sub></p>

### 4. Student Dashboard

No existing dashboard screenshot can be included without showing account names or profile details.

### 5. My Listings

<p align="center">
  <img src="docs/screenshots/my-listings.png" alt="My Listings page for a fictional seeded demo student, showing three active listings with illustrative photographs" width="100%">
</p>
<p align="center"><sub>This capture uses the fictional demo account and demo listings; item photographs are illustrative.</sub></p>

### 6. Exchange Request Workflow — Incoming, Outgoing, Confirmation and Accepted

No request-workflow capture is included. Available screenshots either show account details, display outdated Accept and Decline actions on a pending outgoing request, or use the superseded “Keep it” confirmation label. They are intentionally excluded so the gallery does not document incorrect permissions or stale UI.

### 7. Empty-State Handling

No empty-state capture is included because the available dashboard and My Listings empty-state screenshots show account names. No replacement screenshot was created.

### 8. Responsive Mobile Experience

<p align="center">
  <img src="docs/screenshots/mobile-listing.png" alt="Mobile My Listings page showing the recent-listing limit notice and a wireless mouse card" width="360">
</p>
<p align="center"><sub>A narrow-screen listing view with the recent-listing limit notice and product image.</sub></p>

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

## Code0-Assisted Development

The five activities below are grounded in retained local Code0 plans/task records and repository outcomes. The architecture-planning prompt was not retained and is labeled as reconstructed; the saved task briefs are not execution transcripts. Human-review summaries describe decisions visible in the approved plans and final source; no separate review transcript is available. Source files and commits verify implementation outcomes, not sole authorship by an AI tool. See the [detailed Code0 activity report](docs/codezero-activities.md).

### 1. System architecture and implementation planning

- **Code0 task:** Reconstructed summary, not a verbatim prompt: plan the initial backend structure and implementation sequence before marketplace features.
- **AI assistance:** A retained Code0 backend-foundation plan outlined database startup, Express app/error handling, a health endpoint, and tests isolated from MongoDB.
- **Human review:** Kept fail-fast configuration, safe error responses, and a testable app/server separation.
- **Independent verification:** Health and 404 tests are in the backend suite; the latest recorded full run passed 46/46 tests.
- **Outcome:** Backend foundation in [app.js](server/src/app.js), [server.js](server/src/server.js), [db.js](server/src/config/db.js), and [health.test.js](server/tests/health.test.js); see commit [b1ec7ea](https://github.com/nyshakatiyar/CampusLoop/commit/b1ec7ea).

### 2. JWT authentication and registration error debugging

- **Code0 task:** A saved task brief asked for diagnosis of a live registration failure; the earlier authentication-implementation prompt is available only as a plan, so its summary is reconstructed.
- **AI assistance:** Code0 plans covered the User model, validation, JWT authentication, safe user serialization, and debugging invalid JWT configuration and registration persistence order.
- **Human review:** Preserved bcrypt password handling and byte limits, validated JWT configuration before startup, signed before saving a new account, and kept diagnostics free of credentials.
- **Independent verification:** Auth regression tests are included in the 46 passing backend tests; separate live authentication verification was reported earlier and was not repeated for this documentation review.
- **Outcome:** [authController.js](server/src/controllers/authController.js), [jwt.js](server/src/config/jwt.js), and [auth.test.js](server/tests/auth.test.js); see commits [6aa2804](https://github.com/nyshakatiyar/CampusLoop/commit/6aa2804) and [4464d09](https://github.com/nyshakatiyar/CampusLoop/commit/4464d09).

### 3. Marketplace CRUD, search, filtering, and validation

- **Code0 task:** The saved task brief requested listing CRUD with owner authorization, search, filtering, sorting, pagination, validation, and mocked tests.
- **AI assistance:** Code0 planning covered the listing schema, validators, routes, controller, and test coverage.
- **Human review:** Kept owner/campus server-derived, enforced type/price/date rules, bounded search, and whitelisted sort orders.
- **Independent verification:** Listing regression tests are included in the 46 passing backend tests; live CRUD verification was reported earlier, not rerun here.
- **Outcome:** [Listing.js](server/src/models/Listing.js), [listingController.js](server/src/controllers/listingController.js), and [listing.test.js](server/tests/listing.test.js); see commit [6242f86](https://github.com/nyshakatiyar/CampusLoop/commit/6242f86).

### 4. Transactional exchange requests and concurrency protection

- **Code0 task:** The saved task brief requested MongoDB-transaction-backed request lifecycle, reservation/state transitions, dashboard endpoints, and tests.
- **AI assistance:** Code0 planning covered transactional request services, participant authorization, listing reservation, history preservation, and concurrent conflict tests.
- **Human review:** Kept the no-non-transaction-fallback rule, active-request uniqueness, conditional state transitions, and owner/requester permission boundaries.
- **Independent verification:** The 46-test suite includes mocked competing-acceptance and transaction-failure tests. Independent live MongoDB/concurrency verification was reported earlier; it was not repeated here.
- **Outcome:** [requestService.js](server/src/services/requestService.js), [requestController.js](server/src/controllers/requestController.js), and [request.test.js](server/tests/request.test.js); see commit [ef10dd5](https://github.com/nyshakatiyar/CampusLoop/commit/ef10dd5).

### 5. React frontend foundation and authentication integration

- **Code0 task:** The saved task brief requested a responsive Vite/React foundation, shared UI, Axios integration, AuthContext, login/registration, and protected routes.
- **AI assistance:** Code0 planning covered the frontend structure, design system, session restoration, API error handling, and authentication screens.
- **Human review:** Reused installed dependencies and backend contracts, kept incomplete Phase 2 routes explicitly identified, and documented the localStorage token tradeoff.
- **Independent verification:** The latest recorded frontend lint and production build both passed; browser end-to-end testing is not automated.
- **Outcome:** [AuthContext.jsx](client/src/context/AuthContext.jsx), [client.js](client/src/api/client.js), and [AppRouter.jsx](client/src/routes/AppRouter.jsx); see commit [bee0523](https://github.com/nyshakatiyar/CampusLoop/commit/bee0523).

**After CodeZero:** Project history records a CodeZero token-exchange HTTP 429 authentication failure. Subsequent marketplace Phase 2 work, request-action UI fixes, demo seeding, image preparation, and this documentation were assisted by GitHub Copilot and are not attributed to Code0.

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
