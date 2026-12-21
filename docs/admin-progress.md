# Portfolio admin implementation ledger

Plan: owner-approved Next.js + Supabase + Mailgun implementation, 2026-12-21.
Branch: feature/portfolio-admin.

## Completed locally

- Upgraded Next.js 14 / React 18 to supported Next.js 16.5.3 / React 19.3.1; migrated to flat ESLint config.
- Added owner-only GitHub authentication and PostgreSQL policies/RPCs. Confirmed EricN2907 provider ID is 136496226 via GitHub API.
- Added structured content versions, draft editor, private preview, publish and restore; public components consume published data.
- Added signed private uploads, byte/type validation, controlled streamed media delivery and historical-reference deletion protection.
- Added persisted contact intake, honeypot, shared PostgreSQL rate limit, atomic outbox claims, replies, retries, signed/deduplicated Mailgun events and audit log.
- Added admin overview, content, assets, inbox, email history and audit screens.
- Added .env.example and docs/admin-setup.md with deployment, sandbox, domain cutover and backup/restore instructions.

## Verification

- Final production build and lint pass. All 31 unit/API tests across 7 files pass; dependency audit reports zero vulnerabilities.
- PostgreSQL 17 integration passed on isolated localhost:55439 database portfolio_admin_test. Verified RLS/RPC access, concurrent deduplication/rate limit/send claims, webhook ordering/replay, retries, version restore, asset protection and content backup roundtrip. Local test cluster stopped afterward.
- Four Playwright scenarios pass against the Production build and an isolated local Supabase protocol fixture. This proves browser/API behavior with simulated services, not hosted Supabase OAuth/Storage or real email delivery.
- Whole-branch read-only review completed. Fixed stale editor initialization, immediate publication cache invalidation, email-to-contact navigation, project ID uniqueness and environment-scoped content cache. Regression tests added for cache isolation and malformed webhook input.
- Original app/globals.css, BackgroundBlob.tsx and Signature.tsx remain byte-identical to the user's starting edits. About.tsx keeps the existing philosophy panel and adds editable values.

## Rulings and external work

- User explicitly requested code first and has no dedicated Supabase project. No hosted project, DNS, shared migration, real email or Production deployment was created.
- Service configuration fails closed. Public initial content remains available before setup; contact does not claim receipt without persistence.
- Public cache is scoped to the Supabase project; unpublished assets stay private and publication invalidates cached content immediately.
- Use Mailgun sandbox only for authorized recipients until the custom domain is verified; replies to arbitrary visitors remain disabled by default.
- Full hosted Auth/Storage/Mailgun integration and full backup/restore rehearsal remain pending service provisioning. Local tests do not establish these outcomes.

## Resend follow-up (2026-12-21)

- Ruling: switch outgoing email to Resend after the owner selected it, verified ericn2907.id.vn, and saved a local API key; keep the original Mailgun domain untouched. Keep the old signed Mailgun webhook for compatibility, with its own optional secret. No SQL migration or shared database mutation is needed.
- Local key presence was checked without displaying its value. Supabase URL, anon key and service role key are still absent.
- Resend sends retain atomic database claims, fixed saved recipients/Reply-To, text-only messages and timeout handling. Added provider idempotency keys and correlation tags. Replies stay disabled by default and cannot use the test sender.
- Added bounded raw-body Svix verification and mapping of sent/delivered/delayed/failed/bounced/suppressed events to the existing transaction. No raw provider errors, subjects, email bodies or credentials are copied into logs.
- TDD: new dispatch expectations failed against Mailgun (13 failures); new webhook contract failed against the previous handler (12 failures). After implementation all 51 unit/API tests pass. Installed Svix 2 returns no parsed payload, so the verified raw body is parsed only after verification; a real-library regression test covers this behavior.
- Browser fixtures explicitly clear RESEND_API_KEY so local E2E cannot use the owner's live key.
- Final verification: production build and lint pass; 51/51 unit/API tests and 4/4 browser scenarios pass. Production dependency audit reports zero vulnerabilities. The compiled public static assets do not contain the local API key; .env.local remains Git-ignored.
- Fresh read-only Resend review found no critical/important issues. Verified the existing SQL lifecycle alongside the new event mapping and test isolation. No production database migration is needed for the provider switch.
- Sent ONE permitted direct provider smoke email to nemnguyenhoang2907@gmail.com, from portfolio@ericn2907.id.vn, Reply-To the same owner Gmail, subject [Portfolio] Kiểm tra kết nối Resend. Resend accepted it at 2026-12-21T04:26:58Z, provider ID 01a296da-4a5b-76a4-8f14-104a080fd5ed. The request used a stable idempotency key and was not resent.
- The sending-only API key cannot retrieve message status (HTTP 401 on the read-only lookup). This is not evidence of failed sending. Actual Gmail receipt/inbox placement remains unconfirmed; verify through Gmail or the Resend dashboard. No need to broaden the application key's permissions.
- Real hosted contact persistence/auth and production webhook delivery still require Supabase and deployment. No commit, push or deployment was performed in this follow-up.
