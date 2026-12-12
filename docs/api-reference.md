# CampusLoop API reference

## Conventions

- API prefix: `/api`. The frontend's `VITE_API_URL` includes this prefix; individual endpoints below must not add another `/api`.
- Request and response bodies use JSON unless noted.
- Protected routes require `Authorization: Bearer <access-token>`.
- IDs are MongoDB ObjectId strings. Public responses use `id`; private password hashes and internal active-request keys are not serialized.
- Validation errors return HTTP 400 with `{ "success": false, "message": "Validation failed.", "errors": [{ "field": "...", "message": "..." }] }`. Other errors generally return `{ "success": false, "message": "..." }`.

## Enums and constraints

| Field | Allowed values / rule |
| --- | --- |
| `category` | `TEXTBOOKS`, `ELECTRONICS`, `CALCULATORS`, `LAB_EQUIPMENT`, `BICYCLES`, `FURNITURE`, `STATIONERY`, `OTHER` |
| `condition` | `NEW`, `LIKE_NEW`, `GOOD`, `FAIR` |
| `type` | `SELL`, `BORROW`, `DONATE` |
| Listing `status` | `ACTIVE`, `RESERVED`, `UNAVAILABLE`; clients may request only `ACTIVE` or `UNAVAILABLE` in listing updates. |
| Request `status` | `PENDING`, `ACCEPTED`, `REJECTED`, `CANCELLED`, `COMPLETED` |
| Price | `SELL` must be greater than zero; `BORROW` and `DONATE` require zero. |
| Borrow availability | `availableUntil` is optional and future-dated; only `BORROW` listings may have it. A BORROW request requires ordered future `requestedFrom` and `requestedUntil` dates within listing availability. |
| Image URL | Optional absolute HTTP or HTTPS URL. The API does not upload image files. |

## Health

### `GET /api/health`

Public. Returns `{ "status": "ok" }`.

## Authentication

### `POST /api/auth/register`

Public. Body: `name` (2-80 chars), `email`, `password` (at least 8 chars and at most 72 UTF-8 bytes), and `campus` (2-120 chars).

Returns HTTP 201:

```json
{
  "success": true,
  "message": "Account created successfully.",
  "token": "<access-token>",
  "user": {
    "id": "<user-id>",
    "name": "Student Name",
    "email": "student@example.edu",
    "campus": "Campus name",
    "createdAt": "<timestamp>"
  }
}
```

Passwords are hashed with bcrypt before persistence. Duplicate email returns 409. The token must be kept private.

### `POST /api/auth/login`

Public. Body: `email`, `password`. Returns HTTP 200 with the same `token` and safe `user` fields as registration. Invalid credentials return 401.

### `GET /api/auth/me`

Protected. Returns `{ "success": true, "user": { ...safe user fields... } }` for the current account.

## Listings

### `GET /api/listings`

Public. Returns only `ACTIVE` listings. Optional query parameters:

| Parameter | Meaning |
| --- | --- |
| `search` | Text search over listing title and description. |
| `category`, `type`, `condition` | Exact enum filters from the table above. |
| `campus` | Campus name filter. |
| `minPrice`, `maxPrice` | Non-negative price bounds; minimum cannot exceed maximum. |
| `sort` | `newest` (default), `oldest`, `price_asc`, or `price_desc`. |
| `page` | Positive integer; defaults to 1. |
| `limit` | Positive integer up to 50; defaults to 12. |

Response: `{ "success": true, "listings": [...], "pagination": { "page", "limit", "total", "totalPages" } }`. Each listing contains `id`, title, description, enum fields, price, campus, status, timestamps, optional `imageUrl`/`availableUntil`, and an owner object with `id` and `name`.

### `POST /api/listings`

Protected. Body fields: `title`, `description`, `category`, `condition`, `type`, `price`, and optional `imageUrl` and `availableUntil`. The server sets `owner`, `campus`, and initial `status: "ACTIVE"`. Returns HTTP 201 with `{ "success": true, "message": "...", "listing": {...} }`. The serialized owner contains its ID; the name is present when the controller has populated it.

### `GET /api/listings/:id`

Public. Returns `{ "success": true, "listing": {...} }`, with a populated owner name, or 404 if missing.

### `PATCH /api/listings/:id`

Protected; owner only. Accepts a non-empty partial listing body using the create fields and optional `status` (`ACTIVE` or `UNAVAILABLE`). Reserved listings and listings with `PENDING` or `ACCEPTED` requests cannot be edited. Returns the updated listing; its serialized owner contains the ID but is not populated with the owner's name.

### `DELETE /api/listings/:id`

Protected; owner only. Reserved listings cannot be deleted. A listing with any request history cannot be deleted; mark it unavailable instead. Success returns `{ "success": true, "message": "Listing deleted successfully." }`.

## Exchange requests

### `POST /api/listings/:id/requests`

Protected. Body may contain `message` (up to 500 characters), and for a `BORROW` listing must contain `requestedFrom` and `requestedUntil` ISO dates. The server derives requester and owner from authentication/listing data. Creates a `PENDING` request and returns HTTP 201 with `{ "success": true, "message": "...", "request": {...} }`.

### `GET /api/requests/mine`

Protected. Optional `status` enum filter, `page` (default 1), and `limit` (default 12, maximum 50). Returns separate, independently counted `incoming` and `outgoing` arrays plus pagination totals:

```json
{
  "success": true,
  "incoming": [],
  "outgoing": [],
  "pagination": {
    "page": 1,
    "limit": 12,
    "incoming": { "total": 0, "totalPages": 0 },
    "outgoing": { "total": 0, "totalPages": 0 }
  }
}
```

In this endpoint, `listing`, `requester`, and `owner` are populated safe objects. Create and state-transition responses may serialize these references as ID strings because they return an unpopulated request.

### Request state actions

All action endpoints are protected `PATCH` requests with an empty body. Success returns `{ "success": true, "message": "Request status updated successfully.", "request": {...} }`.

| Endpoint | Authorization and transition |
| --- | --- |
| `PATCH /api/requests/:id/accept` | Listing owner only; pending to accepted. Reserves the listing and rejects competing pending requests transactionally. |
| `PATCH /api/requests/:id/reject` | Listing owner only; pending to rejected. |
| `PATCH /api/requests/:id/cancel` | Requester only while pending; either requester or owner while accepted. Accepted cancellation releases the listing reservation. |
| `PATCH /api/requests/:id/complete` | Listing owner only; accepted to completed. A BORROW listing becomes active again; other types become unavailable. |

Terminal states (`REJECTED`, `CANCELLED`, `COMPLETED`) cannot be mutated through these actions. Unauthorized actors receive 403; invalid state transitions or reservation conflicts receive 409.

## Student dashboard

### `GET /api/dashboard/me`

Protected. Optional `recentLimit` is a positive integer up to 20; the client requests 20. The default is 5.

Response includes:

- `profile`: safe `id`, `name`, `email`, `campus`, `createdAt`.
- `counts`: total/active/reserved/unavailable owned listings; incoming/outgoing pending requests; accepted requests; completed exchanges.
- `recentOwnedListings`, `recentIncomingRequests`, `recentOutgoingRequests`.
- `recentLimit`: the applied limit.

The endpoint returns no more than 20 recent owned listings. It is not a complete listing history.
