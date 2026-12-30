# PawCare web and mobile

## Shared files

- `frontend/lib/pawcare/design.ts` defines the palette, service names, navigation destinations, policy summaries and appointment date helpers.
- `frontend/lib/pawcare/companions.ts` holds the home illustration. Both clients use the same original photo sheet in `frontend/public/images/pawcare-samples.png`.
- `frontend/lib/pawcare/catalog.ts` holds temporary social destinations and the placeholder email. Replace the values before launch and remove the temporary labels in both Footer components. The short policy summaries need operator review.
- `mobile/metro.config.js` watches those directories. Keep the repository layout when building. A standalone copy of the mobile folder will be incomplete.
- Data changes appear on the next API fetch. Mobile screens refresh on focus, foreground and manual refresh. Rebuild or distribute a compatible Expo update after changing bundled resources or code. A new website route needs a matching native screen and navigation registration.

## Connect both applications

Set `PAWCARE_API_URL` for the web server and `EXPO_PUBLIC_API_URL` for the Expo client to the same ASP.NET API origin. On a phone the origin must be reachable from the phone. Use HTTPS for release. The API owns the Oracle connection, JWT credentials and email delivery. Keep credentials out of both clients.

From `mobile`, run `npm ci`, then `npm start`. Guest browsing opens first. Sign in to access private data. Use `npm run typecheck`, `npm test` and `npx expo export --platform all --output-dir dist/verification` to check the client. Exports are JavaScript and asset bundles. Native device builds, signing, simulator tests and an isolated Oracle environment are separate release checks.

## Vet directory

The API lists active vet accounts. Optional public metadata for a vet with user ID 42 can be supplied with the API configuration keys `VetDirectory__42__Qualification`, `VetDirectory__42__Specialty`, `VetDirectory__42__FeeBdt` and `VetDirectory__42__Photo`. Use a trusted public HTTPS image URL and verified information. No demo qualifications are assigned to actual users.

The API suggests half-hour windows between 09:00 and 17:00 Dhaka time for the current date and next 13 days. These are gap checks against bookings, not individual clinician rosters. The website retains custom time requests. The vet must confirm each request. A reschedule keeps the same pet and vet and returns the appointment to requested status. Vet and pet locks serialize overlapping requests.

## Demo collection

The preview has no production IDs or purchase, adoption or booking actions. Both clients can use the bundled examples offline. Live services continue to use the existing tables.

1. Update `frontend/lib/pawcare/examples.json` and run `node scripts/seed-showcase.mjs` from the repository root to regenerate `database/oracle/seeds/003_showcase_dev_only.sql`.
2. Optionally run the generated SQL in a dedicated development schema using SQL*Plus. The script creates `PAWCARE_DEMO_CARDS` if missing and inserts only missing photo IDs. It never modifies existing cards or real records. The normal V001–V014 migration sequence is unchanged.
3. To read that development table, enable `Demo__Enabled=true` in the Development API and set `NEXT_PUBLIC_DEMO_DATABASE=true` and `EXPO_PUBLIC_DEMO_DATABASE=true` before building the clients. The clients use bundled samples if the preview API is unavailable.

## Release checks

Verify real email delivery, owner isolation, concurrent booking and rescheduling, expired session renewal, sign-out, evidence moderation and handovers on an isolated database. Test the installed builds with narrow phones, tablets, landscape orientation, large text, screen readers, keyboard input and offline recovery. No operator social accounts or clinician schedules are provisioned automatically.
