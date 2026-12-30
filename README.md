# PawCare

PawCare connects pet owners, veterinarians and administrators through a Next.js website and an Expo application for Android and iOS. Both clients use one ASP.NET Core API and one Oracle database. The goal is to keep care records, appointments, supplies and community services accessible from either device.

**Project status** — A full installation needs Oracle migrations **V001–V015**, a private JWT signing key and working email delivery for new accounts. Bundled examples can be explored without an account. Live online payment collection, automatic refunds and production media processing remain outstanding.

[Features](#features) · [Architecture](#architecture) · [Requirements](#requirements) · [Database](#oracle-setup) · [API setup](#api-configuration) · [Web](#web-application) · [Mobile](#mobile-application) · [Payments](#payments) · [Testing](#testing-and-contributing) · [Deployment](#deployment) · [Troubleshooting](#troubleshooting)

## Features

| Area | Current behavior |
| --- | --- |
| Accounts and care | Registration, email verification, session renewal, password recovery, profiles, addresses, pets, medical history, care routines, reminders, expenses, favorites and notifications |
| Veterinary visits | Vet directory, qualifications and fees when configured, appointment requests, rescheduling, cancellation, history, availability and assigned visit management |
| Food & Store | Product details, search, filters, sorting, saved items, cart, checkout, shipment tracking, invoices, reviews and return requests |
| Community | Adoption applications and handovers, Lost & Found reports and claims, pet listing inquiries, a pet-supplies marketplace and private messages |
| Administration | Users, verification, moderation, catalog, inventory, orders, shipments, returns, reviews and reports. Some operations require additional capabilities. |

### Veterinary appointments

Owners choose a pet and veterinarian, check available times and enter a reason for the visit. The directory uses active vet accounts. Slots cover 14 calendar days in Asia/Dhaka at 30-minute intervals. The default suggested window is 09:00–17:00. Vets can set whole-hour opening and closing times and working days, where Sunday is 0 and Saturday is 6. Existing bookings survive schedule edits.

The API checks configured hours, locks the vet and pet rows, and rejects overlapping requested or confirmed appointments. A new or rescheduled request needs vet confirmation. Vets can confirm, reject, complete or record a no-show. Summaries are limited to assigned visits. The vet workspace does not provide unrestricted access to owner medical records.

### Food, cart and fulfillment

Buy Now sets the selected product quantity in the **existing cart** and opens checkout. Review all lines before submitting. The API reads prices from Oracle, snapshots the shipping address and items, reserves stock and clears the cart in one transaction. Monetary amounts use integer minor units.

- `PAW10` gives 10% off, rounded down in minor units.
- BDT orders below ৳2,000 before discount incur ৳60 delivery. Other orders have zero delivery fees under the current rule.
- Orders start as `PLACED` with an unpaid reservation or cash on delivery (COD). Eligible unpaid orders can be cancelled.
- Store operators can ship paid or COD orders with carrier and tracking details. Customers can view itemized invoices, confirm delivery, submit reviews and request returns. Web invoices support browser printing.

These commercial defaults are in [OrderRepository.cs](backend/PawCare.Api/Modules/Orders/OrderRepository.cs) and [the shared quote helper](frontend/lib/pawcare/activity.ts). Review them before deployment.

### Marketplace, adoption and Lost & Found

**Pet supplies.** Owners can create, edit and remove listings, attach images and message each other. Reviewed listings move from `AVAILABLE` to `RESERVED` and then `SOLD` when the buyer confirms receipt. Reservations can be released. Buyers and sellers arrange local pickup and payment directly. Buyers can report items and rate sellers. Animal listings follow a separate approval and inquiry process with welfare evidence. Completing a live animal sale through the API is disabled.

**Adoption.** Search by species, breed, age, gender and area where data is available. Owners submit drafts for moderation, review applications and accept or reject applicants. Acceptance matches the parties. Both must confirm the handover to complete it.

**Lost & Found.** Create and manage lost or found reports, add photos, search by area or pet details, send private messages, submit sightings and pursue ownership claims. Public summaries are separate from private descriptions and proof. Editing an open report or setting a public summary returns it to draft for moderation. Owners can mark an open report reunited when there is no active claim. Claims use the verification and confirmation workflow.

## Architecture

```text
Browser → Next.js App Router → auth handlers / API relay ─┐
          Next.js server components → server-side HTTP ───┤
Android / iOS → Expo client → bearer-authenticated HTTP ──┤
                                                          ↓
                                      ASP.NET Core /api/v1 → Oracle
                                          ├─ SMTP email
                                          ├─ private object storage
                                          └─ optional payment sandbox
```

| Path | Responsibility |
| --- | --- |
| [backend/PawCare.Api](backend/PawCare.Api/) | Startup, configuration, middleware, access policies, Oracle access, feature modules, integrations and workers |
| [backend/PawCare.Api.Tests](backend/PawCare.Api.Tests/) and [backend/PawCare.IntegrationTests](backend/PawCare.IntegrationTests/) | .NET tests and opt-in Oracle integration checks |
| [database/oracle](database/oracle/) | Schema bootstrap, migrations, seeds, verification and deployment support |
| [frontend](frontend/) | Next.js routes under `app/`, API handlers, components, domain helpers, public images and Vitest tests |
| [mobile](mobile/) | Expo entry point, navigation, screens, controls, API client, secure token storage, public cache and Jest tests |
| [frontend/lib/pawcare](frontend/lib/pawcare/) | Shared design tokens, services, illustrations, example data, activity types, validation and quote calculations |
| [scripts](scripts/) and [docs](docs/) | Maintenance tools, seed generation, design and operational notes |

The [Metro configuration](mobile/metro.config.js) watches `frontend/lib/pawcare` and `frontend/public/images`. Include both in mobile checkouts and build contexts. Changes to shared modules reach each client when rebuilt. Web and native screens are separate implementations.

## Requirements

| Component | Versions and dependencies |
| --- | --- |
| API | .NET 10 SDK, ASP.NET Core minimal APIs, JWT bearer authentication, OpenAPI and Oracle.ManagedDataAccess.Core 23.26.400. See [the project file](backend/PawCare.Api/PawCare.Api.csproj). |
| Database | Oracle Database 19c+ or Oracle Database Free with a pluggable database (PDB), SQL*Plus or SQLcl. V014 requires `FREEPDB1`. |
| JavaScript tooling | Node.js 22.13+ satisfies both package engine minimums. Use npm and each client’s own lockfile. |
| Web | Next.js 16, React 19, TypeScript 5.9, Lucide, Vitest 4, jsdom and Testing Library. See [frontend/package.json](frontend/package.json). |
| Mobile | Expo SDK 58, React Native 0.88, React 19, TypeScript 6, React Navigation 7, SecureStore, AsyncStorage, ImagePicker, Expo Notifications, SVG, Lucide and Jest 30. See [mobile/package.json](mobile/package.json). |

Use a compatible physical device or emulator. Local iOS simulator work requires macOS and Xcode. The root [global.json](global.json) selects Microsoft.Testing.Platform for .NET tests.

Commands use PowerShell from the repository root unless a section changes directory. Use separate terminals for the API, Next.js and Expo. There is no root npm install step.

```powershell
dotnet --version
node --version
npm --version
```

For a public UI preview, skip to [Web application](#web-application). Without an API, live requests can fail or show an unavailable notice. For persistent workflows, prepare Oracle, start the API, then run the clients.

## Oracle setup

Use an isolated development PDB. Back up existing environments before changes. Oracle DDL implicitly commits. If a migration stops, inspect the ledger and objects before retrying. Never replay bootstrap or an already applied migration against an existing installation.

### Fresh database

Start `sqlplus /nolog` from the repository root. Connect interactively as a provisioning administrator to the intended PDB. Keep credentials out of command arguments and scripts. Confirm the PDB has `USERS` and `TEMP` tablespaces, then run the bootstrap once.

```sql
SHOW CON_NAME
@database/oracle/000_create_schema.sql
```

Reconnect as the schema owner. This example uses the local Oracle Free listener. SQL*Plus prompts for the password. Stop on the first error.

```sql
CONNECT PAWCARE_APP@"//localhost:1521/FREEPDB1"
SHOW USER
SHOW CON_NAME
SET SQLBLANKLINES ON
@database/oracle/migrations/V001_core_care.sql
@database/oracle/migrations/V002_identity_profiles.sql
@database/oracle/migrations/V003_assets_notifications_audit.sql
@database/oracle/migrations/V004_adoption.sql
@database/oracle/migrations/V005_donations.sql
@database/oracle/migrations/V006_pet_marketplace.sql
@database/oracle/migrations/V007_moderation_favorites.sql
@database/oracle/migrations/V008_lost_found.sql
@database/oracle/migrations/V009_food_catalog_inventory.sql
@database/oracle/migrations/V010_cart_orders.sql
@database/oracle/migrations/V011_payments_delivery_reviews.sql
@database/oracle/migrations/V012_outbox_keys_indexes.sql
@database/oracle/migrations/V013_auth_verification.sql
@database/oracle/migrations/V014_password_recovery.sql
@database/oracle/migrations/V015_activity.sql
@database/oracle/seeds/001_reference_data.sql
```

The reference seed inserts missing food categories. The older `apply_v002_v012.sql` wrapper also invokes V013 and reference data, but omits V014 and V015. Do not combine it with the full sequence above.

### Existing database and verification

Inspect the ledger first. Apply only missing migrations in numeric order. For an installation already at V014, use [V015_activity.sql](database/oracle/migrations/V015_activity.sql). V014 explicitly checks the schema and PDB. For a different PDB name, resolve the deployment mismatch with the database maintainer before proceeding.

```sql
SELECT migration_version, applied_at
FROM schema_migrations
WHERE provider = 'ORACLE'
ORDER BY migration_version;

SELECT object_name, object_type, status
FROM user_objects
WHERE status = 'INVALID';

SELECT name, type, line, text
FROM user_errors
ORDER BY name, sequence;
```

Expect V001 through V015 and investigate invalid objects and compilation errors. **The API readiness check stops at V014.** V015 adds `PC_HOURS`, `PC_GOODS`, `PC_NOTES`, `PC_RETURNS`, `PC_SANDBOX` and `PC_PHOTOS`, plus payment choice, public report summaries and notification triggers. Missing V015 can break the vet directory, checkout and community features even when readiness succeeds.

### Examples and optional seeds

| Source | When to use it |
| --- | --- |
| [examples.json](frontend/lib/pawcare/examples.json) | Default illustrated examples on both clients. Sample actions do not create live bookings, orders or applications. |
| [002_demo_data_dev_only.sql](database/oracle/seeds/002_demo_data_dev_only.sql) | Fictional rows in application tables on a disposable local database only. Run after the reference seed. Confirm the target PDB and follow the interactive prompt. Demo identities cannot sign in. |
| [003_showcase_dev_only.sql](database/oracle/seeds/003_showcase_dev_only.sql) | Separate `PAWCARE_DEMO_CARDS` table for the development showcase API. It does not create live stock or accounts. |

Run only the desired optional script as `PAWCARE_APP` in local development.

```sql
@database/oracle/seeds/002_demo_data_dev_only.sql
@database/oracle/seeds/003_showcase_dev_only.sql
```

For the database showcase, set `Demo__Enabled=true` in the Development API, `NEXT_PUBLIC_DEMO_DATABASE=true` in web and `EXPO_PUBLIC_DEMO_DATABASE=true` in mobile. Restart the processes. The endpoint is `GET /api/v1/demo`. After changing `examples.json`, run `node scripts/seed-showcase.mjs` to regenerate the third SQL file. Its inserts skip existing photo IDs.

## API configuration

Prepare the development environment. The copy guard preserves an existing file.

```powershell
Set-Location backend/PawCare.Api
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
$env:DOTNET_ENVIRONMENT = "Development"
dotnet restore
```

[Program.cs](backend/PawCare.Api/Program.cs) reads `.env` from the working directory only when Development is selected **before** startup. `DOTNET_ENVIRONMENT` takes precedence over `ASPNETCORE_ENVIRONMENT`. Existing shell variables take precedence over the file. Use double underscores for nested .NET settings.

Edit the local file before starting. Replace the placeholders privately. The API rejects empty, short and `REPLACE_` signing keys. Generate a private random signing secret of at least 32 UTF-8 bytes. Never commit the filled file.

```dotenv
ASPNETCORE_URLS=http://127.0.0.1:5080
ConnectionStrings__PawCare=User Id=PAWCARE_APP;Password=<local-password>;Data Source=localhost:1521/FREEPDB1
Jwt__Issuer=PawCare
Jwt__Audience=PawCareClients
Jwt__SigningKey=REPLACE_WITH_A_PRIVATE_RANDOM_SIGNING_KEY
OpenApi__Enabled=true
Email__VerificationUrlBase=http://localhost:3000
Email__Smtp__Enabled=true
Email__Smtp__Host=<smtp-host>
Email__Smtp__Port=587
Email__Smtp__Username=<smtp-user>
Email__Smtp__Password=<smtp-secret>
Email__Smtp__FromAddress=<authorized-sender-address>
Storage__PrivateRoot=C:\PawCarePrivate
Sandbox__Enabled=false
```

Use a dedicated absolute storage path outside the application tree, writable by the API process. On Unix, use a private path such as `/var/lib/pawcare-private`. SMTP requires authentication and STARTTLS. For browsing only, leave SMTP disabled and expect verification and password recovery delivery to be unavailable.

Start the API in `backend/PawCare.Api` using the same shell.

```powershell
dotnet run --no-launch-profile
```

In another terminal, check the listener, Oracle readiness and a public endpoint.

```powershell
$api = "http://127.0.0.1:5080"
Invoke-RestMethod "$api/api/health"
Invoke-RestMethod "$api/api/health/ready"
Invoke-RestMethod "$api/api/v1/vets"
```

### Optional settings

| Environment variable | Purpose |
| --- | --- |
| `Cors__AllowedOrigins__0` | Explicit origin for a direct browser client if needed. Use indexed entries for additional origins. The normal web client uses the same-origin Next.js relay. |
| `RateLimiting__RequestsPerMinute`, `Health__OracleTimeoutSeconds` | Accepted ranges are 10–2,000 requests per minute and 1–30 seconds. |
| `VetDirectory__42__Qualification`, `VetDirectory__42__Specialty`, `VetDirectory__42__FeeBdt`, `VetDirectory__42__Photo` | Replace 42 with a real vet user ID. Use a whole BDT fee and an HTTPS photo URL. These values enrich active profiles. |
| `Workers__Reminders__Enabled`, `Workers__Outbox__Enabled` | Enable reminder generation and outbox processing together for scheduled in-app notifications. V015 also creates direct alerts for visit, message and goods changes. |
| `Workers__Inventory__Enabled` | Enables expired reservation reconciliation. Review the COD interaction under [release limits](#security-and-release-limits) first. |
| `Demo__Enabled`, `Sandbox__Enabled` | Independent switches for development showcase data and test payment sessions. |

## Web application

Open a new terminal at the repository root.

```powershell
Set-Location frontend
npm ci
if (-not (Test-Path .env.local)) { Copy-Item .env.example .env.local }
```

Set the following in `frontend/.env.local`. Use the API origin without `/api/v1`. Next.js appends the prefix.

```dotenv
PAWCARE_API_URL=http://127.0.0.1:5080
NEXT_PUBLIC_DEMO_DATABASE=false
```

```powershell
npm run dev
```

Open [PawCare](http://localhost:3000). Start at `/vets`, `/shop`, `/marketplace`, `/adopt` or `/lost-found`. Signed-in workspaces start at `/dashboard`, `/vet` and `/admin`. Examples are separate from live listings. The main menus have no Demo entry. Sample interactions can still open the `/demo` preview, which resets on refresh.

## Mobile application

Use another terminal at the repository root.

```powershell
Set-Location mobile
npm ci
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
```

For a physical phone, use the development computer’s LAN IPv4 address in `mobile/.env`. Replace the example address below.

```dotenv
EXPO_PUBLIC_API_URL=http://192.168.1.30:5080
EXPO_PUBLIC_DEMO_DATABASE=false
```

1. For trusted local testing, restart the API with `ASPNETCORE_URLS=http://0.0.0.0:5080` or bind to the computer’s LAN address. Restrict firewall access to the trusted development network. Prefer HTTPS and test data.
2. Check `http://192.168.1.30:5080/api/health` on the phone using the actual address. Loopback on a phone refers to the phone itself. The [mobile HTTP client](mobile/src/lib/api/http.ts) explicitly rejects `10.0.2.2`. Use a reachable LAN address for Android emulators too.
3. In `mobile/`, run `npm start` and open the project with the Metro QR code or a compatible installed build. `npm run android` and `npm run ios` launch Expo for those platforms. Restart with `npx expo start --clear` after endpoint or Metro changes.

The mobile client accepts an origin or an address ending in `/api/v1`. Release builds require HTTPS. All `EXPO_PUBLIC_*` and `NEXT_PUBLIC_*` values are public. Keep Oracle credentials, signing keys, SMTP credentials and sandbox secrets on the server.

## Authentication and authorization

- Self-registration creates an `OWNER` in `PENDING_VERIFICATION`. The API accepts passwords of 12–128 characters. Verification links expire after 24 hours. A failed email send can leave a pending account. Fix SMTP and request another verification link.
- `Email__VerificationUrlBase` must point to the reachable **web origin** without a path, query or fragment. The web verification handler forwards the token to the API. Recovery starts from either client and opens `/reset-password` with the token in the URL fragment. Reset tokens last 30 minutes. Recovery allows HTTP only on loopback. Use a reachable HTTPS web origin for links opened on a separate phone.
- The API validates JWT signatures, issuer, audience, lifetime and the current session, user and role against Oracle. Refresh tokens rotate. Web cookies are HTTP-only, SameSite Strict and Secure in production. State-changing requests through the web relay use same-origin checks and the `X-PawCare-Request: web` marker.
- Mobile uses Expo SecureStore for tokens. AsyncStorage provides a 24-hour fallback only for selected public adoption, marketplace, Lost & Found and shop lists. Cached results are labeled stale. Private records and pending writes do not have an offline sync queue.
- Public registration cannot create a `VET` or `ADMIN`. Provision privileged accounts separately. Seller approval and store operation are additional capabilities. Server-side ownership and assignment checks apply independently of visible menus.

## API reference and synchronization

The base path is `/api/v1`. In Development with OpenAPI enabled, inspect [the generated OpenAPI JSON](http://127.0.0.1:5080/openapi/v1.json). See [ModuleRegistration.cs](backend/PawCare.Api/Modules/ModuleRegistration.cs) and the endpoint files in each module for route definitions.

| Area | Representative routes relative to the base |
| --- | --- |
| Identity | `POST /auth/register`, `POST /auth/login`, `POST /auth/refresh`, `POST /auth/logout`, `GET /auth/me`, `POST /auth/verify-email`, `POST /auth/resend-verification`, `POST /auth/forgot-password`, `POST /auth/reset-password` |
| Visits | `GET /vets`, `GET /appointments/slots?vetId=…&petId=…`, `GET /appointments`, `POST /appointments`, `PATCH /appointments/{id}`, `POST /appointments/{id}/cancel` |
| Store | `GET /shop/categories`, `GET /shop/products`, `GET /cart`, `PUT /cart/items`, `POST /checkout`, `GET /orders/{id}`, `POST /orders/{id}/cancel`, `GET /orders/{id}/shipments` |
| Community | `GET /adoptions`, `POST /adoptions/{id}/applications`, `GET /marketplace/pets`, `POST /marketplace/inquiries`, `GET /lost-found`, `POST /lost-found/{id}/sightings` |
| Activity | `GET /activity/{area}/{target}`, `POST /activity`, `GET /activity/photo/{id}` |
| Media and notifications | `POST /media` with multipart field `file`, `GET /media/mine`, `GET /notifications`, `POST /notifications/{id}/read` |

Protected direct API calls use bearer tokens. Browser components use `/api/auth/{action}` and `/api/relay/...`. Server components call the backend directly. Many successful responses wrap their payload in `data`. Some mutations return HTTP 204. Preserve request IDs when reporting errors and redact credentials and private data.

For activity areas, use target `0` for collections such as `goods`, `inbox`, `visits` and `hours`. Use a record ID for `invoice`, `reviews`, `adopt` and `lost`. The server returns permitted actions and form metadata. Submit the action, ID and string-valued fields. See [Activity.cs](backend/PawCare.Api/Modules/Activity.cs) for the contract.

`PUT /cart/items` sets the absolute quantity. Zero removes the line. `POST /checkout` accepts `shippingAddressId` and optional `promo` and `cod`. Supply an `Idempotency-Key` of 12–160 letters, digits, hyphens or underscores. Reuse the same key when retrying an unchanged checkout after a timeout. Check order history before beginning a new checkout.

**Cross-platform check.** Sign in as the same verified owner on both clients. Save a favorite or change a cart quantity on web, then refresh mobile. Reverse the direction with a profile edit. Both clients read the same records on fetch, focus or explicit refresh. There is no continuous real-time replication. Preview state is local.

## Payments

The optional [SSLCOMMERZ sandbox adapter](backend/PawCare.Api/Modules/Sandbox.cs) is isolated from the live payment gateway. Configure the following **on the API only** in a test environment. Obtain test credentials from the provider and replace the example host with the externally reachable HTTPS API host.

```dotenv
Sandbox__Enabled=true
Sandbox__StoreId=<sandbox-store-id>
Sandbox__Secret=<sandbox-secret>
Sandbox__Callback=https://api.example.com/api/v1/sandbox/result
```

1. Restart the API. For consultation tests, set a fee such as `VetDirectory__42__FeeBdt=850` using an actual vet ID. Use a confirmed upcoming visit or a placed, unpaid BDT store order. COD orders are excluded. The test minimum is ৳10.
2. Choose **Test payment** from the invoice or visit reminders. The API starts a hosted test session using `orderpay` or `visitpay`. Use only test payment details.
3. The provider posts to `/api/v1/sandbox/result`. The API requests independent validation and checks transaction reference, validation ID, status, risk, currency and amount. Refresh the activity view to inspect the test status.

A redirect alone proves nothing about payment. Verified sandbox results stay in `PC_SANDBOX`. They never mark orders paid, authorize fulfillment or collect real funds. Pending test sessions can be retried after one hour. The separate live [payment gateway](backend/PawCare.Api/Infrastructure/Payments/) remains disabled. Enabling the sandbox does not enable it.

## Testing and contributing

Run these checks from the repository root. Install client dependencies first. The client manifests have no dedicated lint script. Type checks, tests and builds are separate checks.

```powershell
dotnet build backend/PawCare.Api/PawCare.Api.csproj --configuration Release
dotnet test backend/PawCare.Api.Tests/PawCare.Api.Tests.csproj --configuration Release

Push-Location frontend
npm run typecheck
npm test
npm run build
Pop-Location

Push-Location mobile
npm run typecheck
npm test
npm run doctor
npx expo export --platform all --output-dir .expo/qa-export
Pop-Location
```

Both clients support `npm run test:watch` in their respective directories. Expo export checks JavaScript bundles and assets. Signed native installation and physical-device testing are separate steps.

### Oracle integration checks

Read [ApiDatabaseFixture.cs](backend/PawCare.IntegrationTests/ApiDatabaseFixture.cs) first. Use a dedicated test database and inject `PAWCARE_TEST_ORACLE_CONNECTION` privately into the test process. The fixture checks the session user, current schema and PDB. In a dedicated PowerShell session, set the following for the example test PDB.

```powershell
$env:PAWCARE_TEST_ORACLE_OPT_IN = "I_ACCEPT_READ_ONLY_ORACLE_TESTS"
$env:PAWCARE_TEST_EXPECTED_PDB = "FREEPDB1"
$env:PAWCARE_TEST_EXPECTED_SCHEMA = "PAWCARE_APP"
dotnet test backend/PawCare.IntegrationTests/PawCare.IntegrationTests.csproj --configuration Release
```

The [migration reader](backend/PawCare.Api/Infrastructure/Database/MigrationRunner.cs) stops at V014 and the integration suite still contains **14-migration baseline assertions**. Inspect any mismatch against V015. Passing the older checks alone cannot validate the current schema. Keep migration history intact.

### Before submitting changes

- Keep deployed migration files immutable. Add new versioned migrations, update schema checks and document recovery steps.
- If an API contract changes, update both clients, shared types and regression tests. Verify against [CI](.github/workflows/ci.yml).
- Exercise registration, verification, recovery, logout and wrong-role access with separate test accounts. Test overlapping visits, a competing reservation, checkout retries, cancellation and stock release.
- Verify moderation and private messages with two accounts. Check that pending uploads and private proof remain inaccessible publicly.
- Check small screens, keyboard navigation, slow networks, offline labels and device-to-web refresh. Record skipped tests or external dependencies in the change description.

## Deployment

**API.** Publish from the repository root.

```powershell
dotnet publish backend/PawCare.Api/PawCare.Api.csproj -c Release -o ./artifacts/api
```

Apply and verify migrations before switching traffic. Run the published `PawCare.Api.dll` with the .NET 10 ASP.NET Core runtime. Inject production settings through environment variables or a secret manager. Use `DOTNET_ENVIRONMENT=Production`, `OpenApi__Enabled=false`, `Demo__Enabled=false` and `Sandbox__Enabled=false`. Terminate HTTPS at a trusted edge, restrict direct API access as appropriate, and check both health endpoints and V015 separately.

**Web.** [next.config.ts](frontend/next.config.ts) uses standalone output. The [Dockerfile](frontend/Dockerfile) copies the standalone server, static assets and public files. Build from a clean checkout without local secrets in the build context. Set public flags before building and supply `PAWCARE_API_URL` at runtime.

```powershell
docker build -t pawcare-web ./frontend
docker run --rm -p 3000:3000 -e PAWCARE_API_URL=https://api.example.com pawcare-web
```

Replace the example API origin before running. Loopback inside the web container points to the container itself. The production web server requires HTTPS for remote upstreams. Serve the website over HTTPS so Secure cookies work.

**Mobile.** Review [app.json](mobile/app.json) and [eas.json](mobile/eas.json). Configure the Android package, iOS bundle identifier, actual EAS project ID, signing credentials and production HTTPS API URL. Ensure the build includes the shared frontend folders. With a configured Expo account and EAS CLI 16+, run from `mobile/` as appropriate.

```powershell
eas build --profile preview --platform android
eas build --profile production --platform ios
```

The preview Android profile creates an internal APK. The production profile requires platform credentials. Confirm native configuration and notification permissions on actual devices before distributing.

## Security and release limits

- Keep `.env` files, bearer tokens, connection strings, email links and settlement credentials out of source control, logs, screenshots and client bundles. Use explicit CORS origins and restrict access to private storage.
- Local development storage quarantines uploads. Production requires an `IObjectStorage` implementation, scanning, metadata removal and a trusted approval process. Up to five pending images can be attached to a supply listing or report. Publication requires `SAFE`, `PUBLIC_APPROVED`, stripped EXIF and an eligible parent record. A successful upload alone does not publish a photo.
- **Review reservation expiry before enabling COD in production.** Checkout creates 30-minute stock reservations. The [inventory worker](backend/PawCare.Api/Workers/InventoryReconcileWorker.cs) considers expired `PLACED` orders without checking `payment_choice`. It can cancel unshipped COD orders. With the worker disabled, do not assume automatic release.
- Return approval records a decision. Automatic money movement, live settlement, seller payouts and reconciliation remain outstanding. The supply marketplace uses pickup and payment at handover.
- Scheduled in-app reminders depend on workers. Do not assume remote push delivery from an in-app notification. Verify native credentials and device behavior separately.
- Activity views have limits, including 150 goods, 100 messages and 50 published product reviews. Full pagination and real-time synchronization are not implemented.
- The [contact configuration](frontend/lib/pawcare/catalog.ts) contains temporary email and social destinations. Replace them with verified links before release.

## Troubleshooting

| Symptom | Check |
| --- | --- |
| API ignores local settings | Start in `backend/PawCare.Api` and set Development before launching. Inspect existing shell overrides without printing secrets. Restart after edits. |
| Health succeeds but readiness returns 503 | Check the Oracle listener, PDB service, credentials, schema and migration ledger through V014. Verify V015 separately if the directory or checkout fails. |
| Registration fails or no email arrives | Check SMTP credentials, STARTTLS, sender and web origin. If the account already exists, use resend verification. The fictional seed accounts cannot sign in. |
| Login works locally but the deployed session disappears | Check HTTPS, proxy host and origin handling, Secure cookies and API issuer, audience and signing key consistency. |
| Mobile reports an unconfigured or unreachable API | Check the LAN address, firewall, API binding and phone browser health check. Restart Metro after changing `EXPO_PUBLIC_API_URL`. |
| Metro cannot resolve shared files | Restore the sibling `frontend/lib/pawcare` and `frontend/public/images` directories and restart Expo with a cleared cache. |
| Only examples appear | Select live listings and check API availability, publication status, stock and moderation. The showcase seed does not create live products. |
| Sandbox option is missing or a test stays pending | Check eligibility, test credentials, exact HTTPS callback path and server access to the provider. Inspect the test state before retrying. |
| Windows blocks the .NET test assembly | Use an approved development machine or CI runner. A successful build with zero executed tests does not verify backend behavior. |
| Port 3000 is occupied or an earlier build appears | Stop the previous web process in its terminal, then restart from `frontend/`. If changing the web origin, update verification and recovery settings too. |

For implementation details, start with [API startup](backend/PawCare.Api/Program.cs), [activity workflows](backend/PawCare.Api/Modules/Activity.cs), [web API integration](frontend/lib/api/) and [mobile API integration](mobile/src/lib/api/).
