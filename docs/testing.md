# Testing and verification

## Automated checks

Run from the repository root:

```powershell
npm --prefix client run lint
npm --prefix client run build
npm --prefix server test
git diff --check
```

| Check | Result in final documentation pass |
| --- | --- |
| `npm --prefix client run lint` | Passed |
| `npm --prefix client run build` | Passed |
| `npm --prefix server test` | Passed: 46 tests, 0 failures |
| `git diff --check` | Passed |

The backend command runs Node's built-in test runner over five test files. The 46 tests cover authentication and safe user serialization; listing creation, validation, owner restrictions, browse filtering, and deletion safeguards; request validation, authorization, state transitions, and concurrency conflicts; dashboard response/privacy behavior; and health/404 behavior. The request suite includes a mocked concurrent-accept regression test that checks one listing cannot be reserved twice.

These are automated unit/API tests with mocked data-layer behavior. They do not replace a live database check or a browser end-to-end suite.

## Integration and concurrency verification history

Earlier project validation, reported in the assessment handoff, independently checked live MongoDB integration, JWT authentication, marketplace CRUD, transaction-backed exchange requests, and concurrent reservation protection. This documentation pass did not connect to MongoDB or repeat those integration/concurrency runs. The current 46-test suite was run separately and passed.

The demo seeder's completed development run created **3 users and 10 listings**. That is a previously completed run, not a result generated during this documentation pass. The seed and image-attachment scripts were not executed here; no database mutation was performed.

## Screenshot review and manual checks

The repository currently contains 18 PNG screenshots under `docs/screenshots/` (the requested inventory referred to 17). All available captures were reviewed. The README embeds only `landing.png`, `marketplace-filtered.png`, and `mobile-listing.png`. Captures showing account names/personal information, incorrect pending outgoing `Accept`/`Decline` controls, or the outdated `Keep it` confirmation label were not selected. The other screenshot files were left untouched.

Before submission, manually verify in a browser using a development database:

1. Landing, registration/login, restored session, logout, and protected-route redirects.
2. Marketplace search, filters, sorting, pagination, listing images, and fallback placeholders.
3. Listing creation/edit/delete validation and ownership restrictions.
4. Incoming pending requests show owner actions; outgoing pending requests show requester cancellation only. Confirm accepted cancellation for either participant, owner-only completion, and no actions for terminal states.
5. Dashboard counts/recent records and its 20-listing limit notice; responsive navigation/footer and mobile listing layout.
6. If applying demo images, first inspect the attachment script's dry-run report and confirm its target database and exact match/skip counts. Do not use apply mode without explicit authorization.

Do not use screenshots as proof of a backend transaction; verify real actions against a development database when performing those manual checks.
