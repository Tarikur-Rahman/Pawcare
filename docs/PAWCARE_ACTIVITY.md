# PawCare activity release

The web and Expo clients use the same authenticated ASP.NET service and Oracle schema. There is no separate account store. Data refreshes when opening an activity section or using Refresh. These views do not implement real-time push synchronization. Demo records remain local examples. There is no Demo entry in the main menus. The existing /demo route remains reachable from sample interactions.

## Installation

1. Back up the target Oracle schema. Use a staging PDB with migrations V001 through V014 already installed. As PAWCARE_APP, run `@database/oracle/migrations/V015_activity.sql` with SQLcl or SQL*Plus from the project root. Oracle DDL commits implicitly. Inspect USER_ERRORS and USER_OBJECTS before deployment. Do not replay partially applied DDL. No live schema has been migrated by this code change.
2. Deploy the API with the existing Oracle, JWT, messaging and object storage configuration. Set API environment variables through your deployment secret manager. The example file in backend/PawCare.Api/.env.example documents names. ASP.NET does not automatically load that file.
3. Set PAWCARE_API_URL for Next and EXPO_PUBLIC_API_URL for Expo to the same API origin. Use HTTPS for deployed builds. Do not add payment secrets to either client.
4. Run `npm.cmd run dev` in frontend and `npm.cmd start` in mobile for development. Rebuild and restart existing servers after deploying the API and migration.

## Changes

| Paths | Behavior |
| --- | --- |
| backend/PawCare.Api/Modules/Activity.cs and ModuleRegistration.cs | Shared queries and validated, role-scoped actions for community posts, conversations, goods, schedules, invoices, reviews, returns and shipment creation |
| Modules/Appointments/BookingRepository.cs | Vet hours and slot generation in Dhaka time. Explicitly configured hours are enforced under the existing vet lock. The directory suggests 09–17 by default. Existing appointments survive schedule edits. |
| Modules/Orders/CheckoutService.cs, OrderRepository.cs and Fulfillment/FulfillmentService.cs | Checkout options participate in the idempotency hash. Server pricing, reservation checks and eligibility for COD shipment |
| Modules/Adoption/AdoptionRepository.cs and LostFound/LostFoundRepository.cs | Breed, sex and age from pet records and a separate public report summary. Original private descriptions remain private. |
| Modules/Sandbox.cs | Optional hosted test sessions and server-side verification for eligible BDT orders and confirmed consultations |
| database/oracle/migrations/V015_activity.sql | New PC_HOURS, PC_GOODS, PC_NOTES, PC_RETURNS, PC_SANDBOX, PC_PHOTOS, order payment choice and optional lost report public summary. Visit, goods and message notifications use the existing notifications table. |
| frontend/lib/pawcare/activity.ts, frontend/components/features/Activity.tsx and mobile/src/screens/shared/Activity.tsx | Shared types, validation, quote calculation, search and payment URL restrictions. Platform-specific forms require confirmation. |
| frontend/app, frontend/components/layout, frontend/components/shop, frontend/components/adoption and mobile/src/screens | Directory, appointments, order, checkout, public browsing, personal histories, moderation, messages and navigation updates |
| frontend/tests/activity.test.tsx, frontend/tests/orders.test.tsx, backend/PawCare.Api.Tests/SandboxValidationTests.cs | Price boundaries, form checks, destination checks, reservation confirmation, invoice guidance and payment response cases |

## HTTP contract

All paths below are relative to /api/v1. The web relay adds the session token. Native clients use their existing bearer tokens.

- GET /activity/{area}/{target} returns cards, available actions, form fields and defaults. Use zero for collection views. Public areas are goods, reviews (product ID), lost (post ID) and adopt (listing ID). Signed-in owners also have inbox, reports, visits and invoice (order ID). Vets have hours. Admins have moderate, returns and shipping. Shipment creation also checks the store operator capability.
- POST /activity takes an action, numeric id and values dictionary. Handlers independently check role and row ownership or eligibility. Examples include hours, create, edit, reserve, release, receive, rate, report, goodsphoto, lostphoto, summary, reply, ship, delivered, return, review, visitpay and orderpay. Form values are strings. Use the options from the latest GET. A reservation or moderation decision needs the current revision.
- POST /media accepts one multipart file per upload. Attach up to five owned pending files per post or listing. GET /activity/photo/{id} streams a published image only after the storage pipeline marks it SAFE, PUBLIC_APPROVED and EXIF stripped. Configure a production IObjectStorage implementation and trusted scanning workflow. No scanner was installed or bypassed.
- Existing GET /vets and /appointments/slots include scheduling changes. POST /checkout accepts shippingAddressId plus optional promo and cod fields and the existing Idempotency-Key header. PAW10 gives 10% off rounded down in minor units. BDT orders below ৳2,000 before discounts incur ৳60 delivery. Other currencies have zero delivery fees. Review these business defaults before enabling checkout.
- POST /sandbox/result accepts the provider form callback. The server independently requests order validation from [SSLCOMMERZ](https://developer.sslcommerz.com/doc/v4/) and checks the validation ID, transaction reference, amount, currency, risk and status. No real order is marked paid by this endpoint.

## Test environment and limits

Enable Sandbox__Enabled only in a test environment. Set Sandbox__StoreId and Sandbox__Secret to test credentials. Sandbox__Callback must point to the publicly reachable HTTPS API path /api/v1/sandbox/result. Set VetDirectory__{userId}__FeeBdt for eligible vets. The test minimum is ৳10. Pending tests block a new attempt for one hour. Test sessions use synthetic customer information. No card data belongs in PawCare.

Goods support local pickup with payment at handover. A reservation does not collect funds. A buyer confirms receipt. Pet sales retain the existing moderated inquiry flow. Reviews and returns require delivered orders. Return acceptance does not issue money. Live settlement, seller payouts, automatic refunds, reconciliation, push reminders, full seller storefronts and production media processing are still outstanding. The current activity lists are bounded, including 150 goods and 100 messages. 

Before release, exercise the migration in staging, two-account concurrency and ownership tests, disabled accounts, duplicate submissions, rejection and approval, shipment inventory, COD collection, refund handling, a real provider sandbox callback, device login, offline recovery and web-to-native refresh. Use a Windows environment permitted to load the .NET test DLL or a CI runner. The local Windows application control policy blocked its execution.
