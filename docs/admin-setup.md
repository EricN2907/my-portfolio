# Portfolio Studio: setup and operations

## Current implementation

Next.js 16 + React 19 run the public site and `/admin`. Supabase supplies PostgreSQL, GitHub Auth and one **private** Storage bucket. Resend sends contact notifications and owner replies. No credentials or hosted projects are bundled with this code.

Without configuration the public page shows the preserved initial content. `/admin` shows setup instructions, and contact submission returns an unavailable response rather than pretending mail was sent.

## 1. Create isolated environments

Create a dedicated Supabase project for Production and a different project for Preview/development. Do not point Vercel previews at the Production project or mailbox. Use Node 22 LTS or newer supported LTS. Copy `.env.example` to `.env.local` locally; enter secrets in Vercel Environment Variables for the matching environment. Never commit `.env.local`.

Required for admin/content: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `SITE_URL`. For contact intake also set a random `CONTACT_RATE_SECRET` (at least 32 random bytes) and `CONTACT_EMAIL`. `SITE_URL` is the exact browser origin, e.g. `http://localhost:3000` or your canonical production HTTPS domain; do not include a path. State-changing requests from other origins are rejected.

Supabase's anon key is public; the service role key is server-only and bypasses RLS. Never paste the latter into client code. On non-Vercel hosting, configure `TRUSTED_PROXY_IP_HEADER` only for an IP header your reverse proxy overwrites. Production contact intake fails closed without a trusted IP source. Locally `next dev` uses a shared local bucket.

## 2. Apply schema and configure GitHub login

Apply `supabase/migrations/202612210001_portfolio.sql` once using the Supabase SQL editor or migration CLI on the dedicated project. It creates tables, service-only transaction functions, owner-only read policies and the private `portfolio-private` storage bucket. Do not apply the test database bootstrap to Supabase.

In GitHub, create an OAuth App. Use the callback URL displayed by Supabase under Authentication → Providers → GitHub (normally `https://PROJECT.supabase.co/auth/v1/callback`). Store GitHub's Client ID and Secret there, then enable the GitHub provider. Disable unused sign-in providers and anonymous sign-in. Provider login may create a Supabase Auth user; that alone grants no admin access.

In Supabase Authentication URL Configuration set the site origin and allow **only exact** `/auth/callback` URLs for local, Preview and Production origins you use. Login begins at `/auth/login`; callback exchanges the PKCE code and checks the verified GitHub identity. Only provider ID **136496226** (EricN2907) can administer. Editable profile metadata is never used for access decisions. The same ID is enforced in SQL against `auth.identities`.

Open `/admin`, sign in with EricN2907, save an initial draft imported from `data/initial-content.json`, preview it and publish it. No initial content is written automatically to a hosted database.

## 3. Resend (current email provider)

The owner switched from Mailgun because the existing Mailgun account already uses its custom-domain allowance. The owner has verified `ericn2907.id.vn` in Resend. Outgoing portfolio mail now uses Resend; the original Mailgun account/domain can stay with its existing application.

Set server-only variables (never prefix them with `NEXT_PUBLIC_`):

```dotenv
RESEND_API_KEY=your_sending_key
RESEND_FROM_EMAIL=portfolio@ericn2907.id.vn
RESEND_ALLOW_REPLIES=false
RESEND_WEBHOOK_SECRET=your_endpoint_signing_secret
```

Create a **Sending access** API key restricted to the verified domain. Store it in `.env.local` and the matching Vercel environment. `RESEND_FROM_EMAIL` is a bare address; the server adds the portfolio display name. Its default is `portfolio@ericn2907.id.vn`. Enable replies with `RESEND_ALLOW_REPLIES=true` only after verifying your own sender domain. Replies from the Resend test domain remain blocked even if that flag is true.

Notifications go to `CONTACT_EMAIL` (default `nemnguyenhoang2907@gmail.com`) with the visitor's address as Reply-To. Replies go only to the saved contact recipient, with the owner Gmail as Reply-To. Further customer replies arrive in Gmail; verifying a sending domain does not connect an incoming inbox to this admin. Disable open/click tracking in the Resend domain dashboard if you do not need tracking.

### Configure delivery webhooks after deploying

1. In Resend, create a webhook for `https://YOUR_SITE/api/webhooks/resend`.
2. Subscribe to `email.sent`, `email.delivered`, `email.delivery_delayed`, `email.bounced`, `email.failed` and `email.suppressed`.
3. Copy the endpoint's signing secret (`whsec_...`) into `RESEND_WEBHOOK_SECRET`, then redeploy. It is different from the API key.
4. Send a permitted test contact, confirm Gmail receipt and Reply-To, then inspect delivery status in admin and Resend.

The endpoint verifies the exact bounded raw body with the official Svix library, including its five-minute signing timestamp check. Only messages tagged `portfolio_mail_id` with one recipient update the outbox. Signed delivery IDs are namespaced and deduplicated atomically by PostgreSQL. Delivery delays remain accepted/pending; permanent failures become failed. Late events cannot regress delivered messages. Unrelated/unsupported events are acknowledged without saving their content. Database outages return a failure so the provider can retry webhook delivery.

The existing `/api/webhooks/mailgun` handler remains for legacy event compatibility and requires its separate `MAILGUN_WEBHOOK_SIGNING_KEY`; no Mailgun sending credentials are needed. Do not configure it as the Resend endpoint.

Provider acceptance is **not** delivery or proof of Gmail inbox placement. The admin distinguishes queued, sending, accepted, delivered, failed and unknown. Outgoing sends use a stable `Idempotency-Key` per outbox record and a 12-second timeout. Uncertain requests (transport errors, HTTP 408/409/5xx, malformed success responses) are **not retried automatically**. Check Resend email logs before creating another attempt. Failed retries create a separate linked attempt. Resend only retains API idempotency keys for 24 hours; the database claim remains the application's protection beyond that window.

After any environment change create a new deployment. Passing local tests does not prove hosted delivery. A direct provider smoke test can verify sender/API access while Supabase is absent, but does not prove persistence, auth or the full contact flow.

Official references: [send email](https://resend.com/docs/api-reference/emails/send-email), [idempotency](https://resend.com/docs/dashboard/emails/idempotency-keys), [webhook verification](https://resend.com/docs/webhooks/verify-webhooks-requests), [event types](https://resend.com/docs/webhooks/event-types).

## 4. Content and assets

Content edits create immutable versions. Restoring copies a previous version into a new draft. Publishing changes the current pointer transactionally and invalidates the public content cache. Draft preview requires owner authentication.

Use the Assets screen to upload JPEG/PNG/WebP up to 5 MB or PDF up to 10 MB. Files upload **directly** with a scoped signed Supabase URL, avoiding Vercel's request-body limit. Completion downloads and checks the bytes on the server before marking ready. Paste `/api/media/ID` into avatar/CV/project image fields. Unpublished files require owner access; currently published references can be served publicly. Files stay in the private bucket; revoking a publication does not leave a public bucket URL behind.

All historical version references block asset deletion. If cleanup fails after a database deletion, an orphaned private storage object may remain; check safe server event `portfolio.orphaned_storage_object` and delete it through Supabase after confirming no database reference. Failed/pending uploads remain visible for inspection or deletion. PDF checking verifies size/header/trailer; it is not antivirus scanning. PDFs are delivered as attachments with restrictive response headers.

The existing philosophy panel and user modifications were kept; dynamic text now comes from the versioned content. Skill pills, projects, experience, profile/contact details and social links are editable. Static decorative/service copy remains code-owned.

## 5. Verification and operational limits

- `npm test`: server validation, owner boundaries, file checks, mail errors and route behavior.
- `npm run test:db`: real PostgreSQL transaction/RLS tests on a **fresh, disposable local** database whose name starts `portfolio_admin_test`. Requires `TEST_DATABASE_URL`; refuses other hosts/names. Test prerequisites emulate Supabase auth/storage schemas, so this does not prove hosted Supabase OAuth or Storage integration.
- `npm run build` then `npm run test:e2e`: public contact interactions, admin access and responsive browser checks. Run `npx playwright install chromium` once, or set `PLAYWRIGHT_CHROMIUM_EXECUTABLE` to an existing Chromium executable. The browser tests start an isolated Supabase protocol fixture on localhost:55441 and a Production-mode Next server on localhost:3014; they never use a hosted project or send real email.
- `npm run lint`, `npm run build`, `npm audit`.

Pagination is explicit. Content versions and mail history are retained; logs contain IDs, action and timestamp, not raw contact bodies, credentials or full webhook payloads. Contact messages are intentionally visible only in their private admin detail. Rate limits store HMAC-derived keys, never raw IPs; expired keys are cleaned on subsequent intake. No background retry worker, newsletter or two-way mailbox is included.

## 6. Backup, restore and domain cutover

Before production schema changes, export application data and private Storage separately using Supabase backup/export tools. Database backups do **not** back up actual Storage file bytes. Include auth user identities if restoring the whole project; otherwise re-link actor IDs and verify the owner policy before launch. Store exports encrypted outside the repo with restricted access.

Restore first into a separate Supabase test project: apply migrations to an empty target, restore users/identities and table data in dependency order, then upload private object files under their recorded paths. Confirm version counts and asset checksums, sign in as owner, deny another user, preview historical content and publish a test version. Keep replies disabled, point notifications to a permitted test mailbox and do not replay real outgoing rows. Only cut over after this exercise succeeds.

Local `test:db` verifies a content export/import roundtrip and relational copy, but a full hosted Supabase/Auth/Storage disaster recovery exercise remains required after projects exist.

When the domain is ready, configure Vercel and DNS, change `SITE_URL`, Supabase exact callback allowlists and the Resend webhook URL. Verify the DNS records supplied by Resend for your sender domain, update `RESEND_FROM_EMAIL` if needed and redeploy. Keep the old site available until HTTPS, login, published content, uploads, real contact intake and actual email receipt all pass.
