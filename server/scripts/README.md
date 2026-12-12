# CampusLoop demo data seeder

The demo seeder adds three fictional student accounts and ten marketplace listings to the development database. It never changes or deletes existing users, passwords, listings, or exchange requests. It does not create exchange history.

## Safety checks

The script refuses to run unless all of these are true:

- `NODE_ENV` is `development`.
- `SEED_DEMO` is exactly `true`.
- `DEMO_PASSWORD` is set, at least 8 characters, and no more than 72 UTF-8 bytes.
- `MONGODB_URI` names the `campusloop` database, and the connected database is verified to have that name before any writes.

Confirm that the configured URI points to your **development** database before opting in. Do not point it at production. The script does not print the URI, password, password hashes, or other credentials.

## Run from PowerShell

Ensure your local MongoDB connection settings are available to the server process (for example, in the server's ignored `.env` file), then from the repository root set the opt-in variables in the current PowerShell session:

```powershell
$env:NODE_ENV = 'development'
$env:SEED_DEMO = 'true'
$securePassword = Read-Host -AsSecureString -Prompt 'Choose a demo account password'
$credential = New-Object -TypeName System.Net.NetworkCredential -ArgumentList '', $securePassword
$env:DEMO_PASSWORD = $credential.Password
$securePassword.Dispose()
$credential = $null
npm --prefix server run seed:demo
```

The chosen password is used only for newly created demo accounts. Existing accounts are left unchanged, including their passwords. Clear the shell variables when finished:

```powershell
Remove-Item Env:NODE_ENV, Env:SEED_DEMO, Env:DEMO_PASSWORD
```

Run the command again to fill in missing records. Existing accounts and listings are reported as skipped; listings are identified by their owner and title. The script reports created/skipped totals and closes its database connection.

## Optional listing images

The locally hosted, resized demo photos are in `client/public/demo-images/`; image credits and licenses are listed in [image-credits.md](../../docs/image-credits.md). Set `DEMO_IMAGE_BASE_URL` to the public HTTP(S) base URL that serves that directory. For a default local Vite server, for example:

```powershell
$env:DEMO_IMAGE_BASE_URL = 'http://localhost:5173/demo-images'
```

The seed script uses that base URL for listings created in future runs. Existing listings are deliberately not changed by the seeder. The `demoImageFiles` mapping in [demoData.js](./demoData.js) defines the filenames.

## Attach photos to existing demo listings

The image-attachment script defaults to a read-only dry run. It verifies the development database name, exact demo owners and listing titles, `ACTIVE` status, and absence of `PENDING` or `ACCEPTED` requests. Its dry-run output shows the image URL each listing would receive and why any listing is skipped:

```powershell
$env:NODE_ENV = 'development'
$env:ATTACH_DEMO_IMAGES = 'true'
$env:DEMO_IMAGES_DRY_RUN = 'true'
$env:DEMO_IMAGE_BASE_URL = 'http://localhost:5173/demo-images'
npm --prefix server run demo:images
```

Confirm that the configured MongoDB URI targets your development database before running, even for a dry run. The script never logs MongoDB credentials. To actually update listings, obtain approval first, then set both additional write gates:

```powershell
$env:DEMO_IMAGES_DRY_RUN = 'false'
$env:APPLY_DEMO_IMAGES = 'true'
npm --prefix server run demo:images
```

The apply operation runs transactionally and sets only `imageUrl` on each eligible listing. It leaves ownership, other listing fields, and exchange-request history unchanged.

## Test exchange workflows

New demo accounts all use the `DEMO_PASSWORD` supplied for the run. Sign in as one account, browse another account's active listings, and submit a request. Then sign in as the listing owner to accept or decline it. Sign in as the requester to cancel a pending request. For an accepted request, either participant can cancel; the owner can instead mark it complete. The backend enforces these permissions and updates listing availability. Since the seeder creates no requests, these workflows are real application transactions rather than fabricated history.
