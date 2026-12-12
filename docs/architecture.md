# CampusLoop architecture

## System overview

CampusLoop is a two-workspace MERN application. The browser runs a React single-page application. It calls a JSON API served by Express, which validates input, authenticates JWT bearer tokens, applies business rules, and persists users, listings, and requests through Mongoose.

```mermaid
flowchart LR
    student["Student"] --> browser["Browser"]
    browser --> react["React SPA<br/>React Router + Tailwind"]
    react -->|"Axios; JSON; /api base URL"| express["Express API"]
    react -->|"Configured absolute HTTP(S) URLs"| public["Static demo photos"]
    express --> health["Health route"]
    express --> auth["Authentication routes"]
    express --> listings["Listing routes"]
    express --> requests["Exchange-request routes"]
    express --> dashboard["Dashboard route"]
    auth --> middleware["JWT auth middleware"]
    listings --> middleware
    requests --> middleware
    dashboard --> middleware
    requests --> service["Request service"]
    service -->|"MongoDB session transaction"| models["Mongoose models"]
    auth --> models
    listings --> models
    dashboard --> models
    models --> mongo[("MongoDB")]
```

The client API base URL is configured with `VITE_API_URL` and normally ends in `/api`. Client methods append route paths such as `/auth/login`, not another `/api` prefix. The server restricts cross-origin calls using `CLIENT_URL`.

## Frontend

The React application is bootstrapped in `client/src/main.jsx` and routes are composed in `client/src/routes/AppRouter.jsx`. Shared auth state is provided by `AuthContext`; protected routes require an authenticated user. The Axios client adds the stored bearer token, normalizes API errors, and handles expired sessions.

Feature areas are organized as:

- `client/src/api/`: auth, listing, request, dashboard, and shared Axios clients.
- `client/src/pages/`: landing/auth pages, marketplace, listing detail and forms, My Listings, Requests, and Dashboard.
- `client/src/components/`: reusable layout, marketplace, form, loading, status, and confirmation UI.
- `client/src/utils/`: marketplace query helpers, client-side validation, and request-action permission checks.

The browser renders listing images from absolute URLs. The category-specific fallback remains available if an image cannot load. Demo photos are static files under `client/public/demo-images/`; `DEMO_IMAGE_BASE_URL` provides the URL prefix recorded by the demo scripts.

## Backend

`server/src/app.js` mounts:

- `/api/health`
- `/api/auth`
- `/api/listings`
- `/api` request routes
- `/api/dashboard`

Route validators check HTTP input and controllers serialize responses. `requireAuth` verifies a signed bearer JWT and populates the authenticated user ID. Owner identity and campus are derived from that identity, not from request bodies.

### Data model

```mermaid
erDiagram
    USER ||--o{ LISTING : owns
    USER ||--o{ REQUEST : requests
    USER ||--o{ REQUEST : receives
    LISTING ||--o{ REQUEST : has
    USER {
        ObjectId id
        string name
        string email
        string passwordHash
        string campus
    }
    LISTING {
        ObjectId id
        ObjectId owner
        string title
        string category
        string condition
        string type
        number price
        string campus
        string status
    }
    REQUEST {
        ObjectId id
        ObjectId listing
        ObjectId requester
        ObjectId owner
        string status
        string activeRequestKey
    }
```

`User.passwordHash` is excluded from normal queries and public serializers. Listings carry their owner and campus, a category/type/condition, price, optional image URL and borrowing availability date, and a status. Requests link a requester and owner to a listing and retain the exchange status.

## Exchange lifecycle and concurrency

Exchange writes run through `server/src/services/requestService.js` in MongoDB sessions/transactions. The service:

1. Creates a request only for an active listing, rejects self-requests and duplicate active requests, and validates borrowing dates for `BORROW` listings.
2. Uses a listing write (`requestSequence` increment) as a contention point and a unique active-request key to make competing requests conflict safely.
3. Accepts only a pending request from its listing owner, changes the listing from `ACTIVE` to `RESERVED`, and rejects other pending requests for that listing in the same transaction.
4. Allows only the requester to cancel a pending request. Either participant may cancel an accepted request; that transaction releases the reservation.
5. Allows only the owner to complete an accepted request. Completion marks a non-borrow listing `UNAVAILABLE`; a completed borrow listing returns to `ACTIVE`.

If MongoDB transactions are unavailable, exchange operations fail rather than falling back to non-atomic writes. A transaction-capable deployment (such as a replica set) is required.

## Demo data and images

`server/scripts/demoData.js` is the shared source for fictional demo identities, listing definitions, and image filename/URL mapping. `seedDemo.js` only inserts missing demo accounts and listings after development opt-in and database-name checks. `attachDemoImages.js` defaults to dry-run and limits any approved write to `imageUrl` on exact demo owner/title matches that are active and have no active request. See the [script README](../server/scripts/README.md).

## Configuration and trust boundaries

- Server configuration is loaded by `dotenv/config` from `server/.env` when commands run with the server workspace as the working directory.
- The API requires `PORT`, `MONGODB_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN`, and `CLIENT_URL`; demo scripts additionally require their own explicit opt-in variables.
- The client uses `VITE_API_URL`; the environment template points it to the API's `/api` base.
- Actual `.env` files are ignored. Only the `.env.example` templates belong in the repository.
