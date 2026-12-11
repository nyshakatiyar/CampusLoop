# CampusLoop client

The client uses `VITE_API_URL` as its API base URL. Authentication tokens are persisted in `localStorage` for this assessment. This is convenient for session restoration, but JavaScript-accessible storage means a cross-site scripting vulnerability could expose a token; production deployments should consider secure, `HttpOnly`, `SameSite` cookies and appropriate CSRF protection. Passwords are never stored locally.

Marketplace, listing management, requests, dashboard, and profile pages are marked as Phase 2 placeholders; their routes do not yet implement those features.
