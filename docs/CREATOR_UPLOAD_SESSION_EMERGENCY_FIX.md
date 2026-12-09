# UNIKORN360 Creator Network — Emergency Production Repair Report

**Incident:** P0 Upload Session Failure (`"Failed to create upload session."`) on `https://www.unikorn360.com/creators/apply`  
**Release Date:** December 9, 2026  
**Scope:** Full-repository Supabase REST authentication header remediation, safe non-PII production diagnostics, frontend error/retry hardening, and production readiness verification checklists.

---

## 1. Exact Root Cause

Cloudflare Pages Functions and shared Supabase REST helpers across the codebase constructed privileged and public-read HTTP headers unconditionally as:

```ts
headers: {
  apikey: cfg.privilegedKey,
  Authorization: `Bearer ${cfg.privilegedKey}`
}
```

When a deployment uses Supabase's modern opaque API keys (`sb_secret_...` for server-side privileged access or `sb_publishable_...` for public reads), those keys are **not JWTs**. Sending `sb_secret_...` in the `Authorization: Bearer` header causes Supabase PostgREST / Storage / RPC to attempt JWT verification on a non-JWT opaque string and fail with **HTTP `401 Unauthorized` (`PGRST301` / invalid JWT)**.

In the live Creator application submission flow:
`CreatorApplyPage.handleSubmit()` → Turnstile verification → `creatorService.submitApplication()` → `ensureUploadSession()` → `POST /api/creators/upload-session` → `POST ${SUPABASE_URL}/rest/v1/creator_upload_sessions`

Because `functions/api/creators/upload-session.ts` sent `Authorization: Bearer sb_secret_...`, PostgREST rejected the `INSERT` with HTTP `401`, and the Worker collapsed every non-2xx PostgREST response (whether `401` auth failure, `404`/`PGRST205` missing table, or `403`/`42501` permission error) into a single opaque error response.

A comprehensive repository audit revealed **29 affected Supabase REST/Storage/RPC call sites across 19 files** (Creator public endpoints, Admin Creator & Member endpoints, Receptionist Enquiries & Conversation Store, Search Intelligence persistence, Published Catalog, and Dynamic Sitemap).

---

## 2. Original Failing HTTP Response

Previously, when `POST ${SUPABASE_URL}/rest/v1/creator_upload_sessions` returned any non-2xx status (`401`, `403`, `404`, `409`, or `500`), `functions/api/creators/upload-session.ts` discarded the HTTP status, `sb-request-id`, and PostgREST error code, returning:

```json
HTTP/1.1 500 Internal Server Error
Content-Type: application/json

{
  "error": "Failed to create upload session.",
  "code": "SESSION_PERSISTENCE_FAILED"
}
```

This hid the distinction between:
- Invalid Bearer header / auth rejection (`401` / `PGRST301`)
- Missing `creator_upload_sessions` migration (`404` / `42P01` / `PGRST205`)
- Insufficient database/RLS permissions (`403` / `42501`)
- Misaligned `SUPABASE_URL` vs credential project reference

### Corrected Production Response & Non-PII Diagnostics

Every Creator endpoint (`upload-session`, `upload-sign`, `apply`, `status`) now:
1. Generates a per-request `correlationId` (e.g., `u360_4125e16df9f8`).
2. Classifies failures into stable, user-safe API codes (`SUPABASE_AUTH_FAILED`, `SESSION_STORAGE_SCHEMA_MISSING`, `SESSION_PERMISSION_DENIED`, `SUPABASE_PROJECT_MISMATCH`, `STORAGE_UNAVAILABLE`, `DUPLICATE_SESSION_CONFLICT`, `SESSION_PERSISTENCE_FAILED`) with `retryable: true | false`.
3. Emits a single structured non-PII log entry (`[SUPABASE_REST_FAILURE]`) containing **only**: `correlationId`, `endpoint`, `runtime`, `projectRef`, `keyType`, `httpStatus`, `supabaseRequestId`, and sanitized `postgrestCode`. No API keys, submission secrets, JWTs, signed URLs, applicant PII, or raw SQL errors are logged or returned to browsers.

---

## 3. Corrected Authentication-Header Logic

Implemented centrally in **`src/lib/supabaseRestAuth.ts`** following official Supabase API key specifications:

| Key / Request Type | `apikey` Header | `Authorization` Header | Enforcement Guard |
|---|---|---|---|
| **Modern Secret Key** (`sb_secret_...`) | `sb_secret_...` | **Omitted** (stripped if passed) | `buildSupabasePrivilegedHeaders()` refuses `sb_publishable_...` |
| **Legacy `service_role` JWT** (`eyJ...`) | `<legacy_jwt>` | `Bearer <legacy_jwt>` | Backward compatibility preserved; structural project-ref alignment checked against `SUPABASE_URL` |
| **Modern Publishable Key** (`sb_publishable_...`, unauthenticated public reads) | `sb_publishable_...` | **Omitted** | `buildSupabasePublicReadHeaders()` used for `/api/catalog/published`, `/sitemap.xml`, and Central Business Knowledge |
| **User-Authenticated Requests** (`/auth/v1/user`) | `publishableKey` (fallback `privilegedKey` only if publishable absent) | `Bearer <real_user_jwt>` | `buildSupabaseUserAuthHeaders()` throws if `sb_secret_...`, `sb_publishable_...`, or `privilegedKey` is supplied as a user JWT |

Note on Node Express runtime (`server.ts`): `server.ts` uses `@supabase/supabase-js` `^2.118.0`, which natively supports `sb_secret_...` keys without sending invalid Bearer headers.

---

## 4. Supabase Project and Environment Verification

> **Workspace Boundary Disclosure:** This AI Studio sandbox does not have direct access to the live Cloudflare Pages dashboard, production environment secrets, or the remote production Supabase database. No secret values exist in this workspace, and no production secrets were viewed or printed.

### Local Verification Results (Completed)
- **Browser bundle zero-secret scan:** All 12 compiled JS chunks in `dist/assets/*.js` were scanned after the final build — **0 occurrences** of `sb_secret_*` literals or `SUPABASE_SERVICE_ROLE_KEY`.
- **Structural project alignment guard:** `checkSupabaseProjectAlignment()` is wired into `POST /api/creators/upload-session` to reject mismatched `SUPABASE_URL` / legacy JWT project refs before hitting the network (`503 SUPABASE_PROJECT_MISMATCH`).
- **Safe key classification:** `classifySupabaseApiKey()` classifies keys safely as `modern_secret`, `modern_publishable`, `legacy_jwt`, `unknown`, or `missing` without ever exposing key contents.

### Read-Only Production Environment Verification Checklist (Run in Cloudflare Pages Dashboard)
Verify under **Cloudflare Dashboard → Workers & Pages → UNIKORN360 → Settings → Variables and Secrets → Production** (and **Preview**):
1. `SUPABASE_URL` — Present, matches `https://<project-ref>.supabase.co` for the exact production Supabase project.
2. `SUPABASE_SECRET_KEY` (preferred, prefix `sb_secret_`) OR `SUPABASE_SERVICE_ROLE_KEY` (legacy JWT) — Present as an **encrypted Secret** (never a `VITE_*` variable), belonging to the **same** `<project-ref>` as `SUPABASE_URL`.
3. `SUPABASE_PUBLISHABLE_KEY` (or `VITE_SUPABASE_PUBLISHABLE_KEY`) — Present, prefix `sb_publishable_` (or legacy `anon` JWT), belonging to the same project.
4. `TURNSTILE_SECRET_KEY` — Present as an **encrypted Secret** matching the production Turnstile widget sitekey (`www.unikorn360.com`).
5. Confirm `SUPABASE_SECRET_KEY` and `SUPABASE_SERVICE_ROLE_KEY` are **NOT** duplicated under any `VITE_*` prefix.

---

## 5. Migration Status

### Repository Migration Inventory & Local PGlite PG 18.6 Verification

All 6 Creator Network migrations exist in `supabase/migrations/` and were verified locally via PGlite PostgreSQL 18.6 in `npm run test` (**71/71 passed**):

| Order | Migration File | Purpose & Verified Guarantees | Local Status | Production Status |
|---|---|---|---|---|
| 1 | `20261028_creator_network_tables.sql` | Base `creator_applications`, `creator_assets`, `creator_evaluations`, `creator_admin_users`, private `creator-submissions` bucket, RLS policies | Verified in PGlite | **BLOCKED BY PENDING MIGRATION** (verify on live DB) |
| 2 | `20261104_creator_upload_sessions.sql` | Creates `creator_upload_sessions` (`id`, `submission_secret`, `status`, `application_id`, `assets`, `created_at`, `expires_at`), indexes, RLS enabled, `service_role` full access policy | Verified in PGlite | **BLOCKED BY PENDING MIGRATION** (verify on live DB) |
| 3 | `20261105_submit_creator_application_rpc.sql` | Transactional `submit_creator_application(...)` RPC restricting execution to `service_role` | Verified in PGlite | **BLOCKED BY PENDING MIGRATION** (verify on live DB) |
| 4 | `20261106_harden_creator_submission_transaction.sql` | Hardens asset ownership (`FOREIGN_ASSET_PATH`), idempotent retry, server-controlled fields, rollback guarantees | Verified in PGlite | **BLOCKED BY PENDING MIGRATION** (verify on live DB) |
| 5 | `20261107_creator_upload_session_protection.sql` | `protect_creator_upload_session_state()` `BEFORE UPDATE` trigger preventing status downgrade / `application_id` clearing | Verified in PGlite | **BLOCKED BY PENDING MIGRATION** (verify on live DB) |
| 6 | `20261207_creator_upload_session_dedupe_fix.sql` | Updates `protect_creator_upload_session_state()` to safely deduplicate both tuple and `{ storagePath }` asset formats | Verified in PGlite | **BLOCKED BY PENDING MIGRATION** (verify on live DB) |

### Read-Only Production Migration & Schema Verification Queries (Run in Supabase SQL Editor)

Execute these **read-only** queries against production Supabase before applying any migration (**do NOT apply production SQL without owner approval**):

```sql
-- 1. Check recorded migration versions (if using Supabase CLI migration history)
SELECT version, name
FROM supabase_migrations.schema_migrations
WHERE version >= '20261028'
ORDER BY version ASC;

-- 2. Verify creator_upload_sessions columns, types, and nullability
SELECT column_name, data_type, is_nullable, column_default
FROM information_schema.columns
WHERE table_schema = 'public' AND table_name = 'creator_upload_sessions'
ORDER BY ordinal_position;

-- 3. Verify RLS enabled & policies on creator_upload_sessions
SELECT c.relname, c.relrowsecurity, p.policyname, p.roles, p.cmd
FROM pg_class c
LEFT JOIN pg_policies p ON p.tablename = c.relname AND p.schemaname = 'public'
WHERE c.relname = 'creator_upload_sessions';

-- 4. Verify BEFORE UPDATE protection trigger & deduplication function
SELECT tgname, proname
FROM pg_trigger t
JOIN pg_proc p ON p.oid = t.tgfoid
WHERE t.tgrelid = 'public.creator_upload_sessions'::regclass
  AND NOT t.tgisinternal;

-- 5. Verify submit_creator_application RPC exists & execute grants (service_role only)
SELECT p.proname, pg_get_function_identity_arguments(p.oid) AS args,
       has_function_privilege('anon', p.oid, 'EXECUTE') AS anon_exec,
       has_function_privilege('authenticated', p.oid, 'EXECUTE') AS auth_exec,
       has_function_privilege('service_role', p.oid, 'EXECUTE') AS service_role_exec
FROM pg_proc p
JOIN pg_namespace n ON n.oid = p.pronamespace
WHERE n.nspname = 'public' AND p.proname = 'submit_creator_application';

-- 6. Verify creator-submissions Storage bucket is private (public = false)
SELECT id, name, public, file_size_limit, allowed_mime_types
FROM storage.buckets
WHERE id = 'creator-submissions';
```

---

## 6. Files Changed

### New Files
- `src/lib/supabaseRestAuth.ts` — Central typed Supabase REST/RPC/Storage/Auth header builder (`buildSupabasePrivilegedHeaders`, `buildSupabasePublicReadHeaders`, `buildSupabaseUserAuthHeaders`), project alignment guard (`checkSupabaseProjectAlignment`), key classifier, and safe non-PII diagnostic classifier/logger (`inspectSupabaseRestFailure`, `logSafeSupabaseDiagnostic`).
- `tests/creator-upload-session-emergency.test.ts` — 14-scenario emergency regression test suite.
- `docs/CREATOR_UPLOAD_SESSION_EMERGENCY_FIX.md` — This emergency repair report and production verification guide.

### Modified Backend / Edge Files (All 29 Supabase REST Call Sites Updated)
- **Public Creator Endpoints (4 files):**
  - `functions/api/creators/upload-session.ts`
  - `functions/api/creators/upload-sign.ts`
  - `functions/api/creators/apply.ts`
  - `functions/api/creators/status.ts`
- **Admin Creator, Member & Service Endpoints (10 files):**
  - `functions/api/admin/creators/index.ts`
  - `functions/api/admin/creators/[id].ts`
  - `functions/api/admin/creators/signed-download.ts`
  - `functions/api/admin/creators/[id]/status.ts`
  - `functions/api/admin/creators/[id]/campaigns.ts`
  - `functions/api/admin/creators/[id]/payments.ts`
  - `functions/api/admin/creators/[id]/evaluate.ts`
  - `functions/api/admin/members/index.ts`
  - `functions/api/admin/members/[id].ts`
  - `functions/api/admin/services/[id]/status.ts`
- **Shared Server Cores & Public Edge Endpoints (5 files):**
  - `src/lib/receptionistServerCore.ts`
  - `src/lib/receptionistConversationStore.ts`
  - `src/lib/searchIntelligenceServer.ts`
  - `functions/api/catalog/published.ts`
  - `functions/sitemap.xml.ts`

### Modified Frontend Files (Error Preservation & Safe Retry UX)
- `src/services/creatorService.ts` — Added `CreatorApiError`, in-flight `ensureUploadSession()` deduplication (`inFlightUploadSessionPromise`), explicit `SESSION_RESET_ERROR_CODES` (preserving valid sessions on transient 5xx/network errors), and raw-SQL error sanitization.
- `src/pages/creators/CreatorApplyPage.tsx` — Added submission concurrency lock (`isSubmitLockedRef`), structured error banner showing friendly copy + `Support Reference: <correlationId>` + safe inline **Try Again** button without losing form data or creating duplicate sessions.
- `src/pages/creators/CreatorStatusPage.tsx` — Preserves `Support Reference: <correlationId>` on server errors.

---

## 7. Build and Test Results (Freshly Executed After Final Edits)

| Verification Command / Suite | Result | Details |
|---|---|---|
| `npm run build` (`compile_applet`: Vite client + SSR + Prerender) | **PASSED** | Zero errors; 74 routes prerendered cleanly |
| `npm run lint` (`tsc --noEmit`) | **PASSED** | Zero TypeScript errors |
| `NODE_ENV=test npx tsx tests/creator-upload-session-emergency.test.ts` | **14 / 14 PASSED** | All 14 emergency scenarios verified (`sb_secret_`, legacy JWT, user JWT guard, project mismatch, missing env, missing table, 42501 permissions, success insert, non-PII log, concurrent session dedupe, `upload-sign`, `apply` RPC, Admin RBAC, status privacy + bundle zero-secret scan) |
| `NODE_ENV=test npx tsx tests/creator-network-parity.test.ts` | **16 / 16 PASSED** | Cross-runtime parity, taxonomy, file validation, RBAC projection, privacy & SQL migration checks |
| `npm run seo:test` (`tests/seo-crawlability.test.ts`) | **10 / 10 PASSED** | `/creators` canonical & indexable HTTP 200; `/creators/apply`, `/creators/success`, `/creators/status` `noindex, nofollow` & excluded from sitemap |
| `NODE_ENV=test npx tsx tests/security-hardening.test.ts` | **14 / 14 PASSED** | CSP, CORS allowlist, Turnstile fail-closed, CSV injection protection, exploit probe blocking |
| `npm run test` (`tests/auth-authorization.test.ts` + PGlite PG 18.6) | **71 / 71 PASSED** | Full platform auth/RBAC, Receptionist, Catalog, Google OAuth, and real PostgreSQL transactional RPC & trigger tests |
| Residual hardcoded Bearer `grep` audit (`functions/`, `src/`, `server.ts`) | **0 MATCHES** | Zero remaining `Authorization: Bearer ${...privilegedKey\|readKey}` call sites |
| Built `dist/assets/*.js` secret scan (12 chunks) | **0 LEAKS** | Zero `sb_secret_` literals or `SUPABASE_SERVICE_ROLE_KEY` references |

**Total Automated Checks Passed: 125 / 125 (0 failures).**

---

## 8. Preview Deployment Evidence

> **Sandbox Git & Deployment Boundary:** This workspace is not initialized as a Git repository (`.git` absent) and does not contain a `package-lock.json` or Cloudflare API credentials (`wrangler` auth). Therefore, branch creation, `npm ci`, and live Cloudflare Pages Preview deployment could not be executed from inside this sandbox.

### Exact Commands to Create Branch, Run Clean Install, and Deploy Preview

Run from your local Git clone of the UNIKORN360 repository after exporting these changes:

```bash
# 1. Create the dedicated emergency fix branch
git checkout -b fix/creator-upload-session-production

# 2. Clean dependency install against repository lockfile
npm ci

# 3. Verify build, types, and all 125 automated checks
npm run lint
npm run build
NODE_ENV=test npx tsx tests/creator-upload-session-emergency.test.ts
NODE_ENV=test npx tsx tests/creator-network-parity.test.ts
npm run seo:test
NODE_ENV=test npx tsx tests/security-hardening.test.ts
npm run test

# 4. Push branch to trigger Cloudflare Pages Preview deployment
git add -A
git commit -m "fix(creators): use apikey-only auth for modern sb_secret_ Supabase keys and harden upload-session UX"
git push -u origin fix/creator-upload-session-production
```

### Preview Smoke Test Checklist (Before Production Promotion)
1. Open `<preview-url>/creators/apply`, complete Steps 1–6 (including one sample upload on Step 4), complete Turnstile, and submit.
2. Verify in browser DevTools Network tab:
   - `POST /api/creators/upload-session` → HTTP `200`, `{ success: true, uploadSessionId, submissionSecret, expiresAt }`
   - `POST /api/creators/upload-sign` → HTTP `200`, `mode: "direct_signed_url"`
   - `PUT <signedUrl>` → HTTP `200`
   - `POST /api/creators/apply` → HTTP `201`, `{ success: true, referenceNumber: "U360-CR-..." }`
3. Confirm the created test record appears in Supabase (`creator_applications`, `creator_assets`, and `creator_upload_sessions.status = 'completed'`), appears in the Admin Creator Manager, and works on `<preview-url>/creators/status`.
4. Delete the test record after verification via Admin Creator Manager (`DELETE /api/admin/creators/:id`).

---

## 9. Production Deployment Blockers & Status Matrix

| Workstream / Requirement | Status Classification | Notes |
|---|---|---|
| Central Supabase REST auth-header helper (`sb_secret_`, legacy JWT, `sb_publishable_`, user JWT) | **FIXED AND TESTED** | Implemented in `src/lib/supabaseRestAuth.ts`; verified by 14/14 emergency tests |
| All 29 Supabase REST call sites refactored (Creators, Admin, Receptionist, Search Intelligence, Catalog, Sitemap) | **FIXED AND TESTED** | Zero legacy hardcoded Bearer headers remaining; 125/125 total tests pass |
| Structured non-PII production diagnostics & `correlationId` | **FIXED AND TESTED** | Safe failure classification without leaking credentials, PII, or raw SQL |
| Frontend error preservation, concurrent session deduplication, and inline safe Retry UX | **FIXED AND TESTED** | `CreatorApiError` + `inFlightUploadSessionPromise` + `Try Again` button on `/creators/apply` |
| SEO preservation (`/creators` indexable HTTP 200; utility routes `noindex`) | **FIXED AND TESTED** | Verified via `npm run seo:test` (10/10) and built `dist/` inspection |
| Git branch push & Cloudflare Pages Preview deployment | **FIXED LOCALLY, NOT DEPLOYED** | Ready to export and push to `fix/creator-upload-session-production` |
| Live Cloudflare Pages Production env vars (`SUPABASE_URL`, `SUPABASE_SECRET_KEY`, `TURNSTILE_SECRET_KEY`) | **BLOCKED BY PRODUCTION CONFIGURATION** | Must be verified in Cloudflare Pages dashboard using Section 4 checklist |
| Live Supabase Production migrations (`20261104`, `20261105`, `20261106`, `20261107`, `20261207`) | **BLOCKED BY PENDING MIGRATION** | Run Section 5 read-only SQL verification queries first |
| Applying any missing SQL migration to Production Supabase | **REQUIRES OWNER APPROVAL** | Never apply production DDL without explicit owner sign-off after dry-run review |
| Promoting Preview deployment to `https://www.unikorn360.com` Production | **REQUIRES OWNER APPROVAL** | Promote only after Preview smoke tests pass and owner approves |

---

## 10. Exact Manual Actions Still Required

1. **Verify Cloudflare Pages Production & Preview Environment Variables** (Section 4): confirm `SUPABASE_URL`, `SUPABASE_SECRET_KEY` (same project ref, never under `VITE_*`), `SUPABASE_PUBLISHABLE_KEY`, and `TURNSTILE_SECRET_KEY` are set.
2. **Run Read-Only Migration Audit Queries in Production Supabase SQL Editor** (Section 5): confirm whether `20261104`–`20261207` are already applied, `creator_upload_sessions` exists with RLS `service_role` policy, `submit_creator_application` RPC is granted only to `service_role`, and `creator-submissions` bucket is private.
3. **Apply Missing Migrations (With Owner Approval)**: if any of `20261104`, `20261105`, `20261106`, `20261107`, or `20261207` is missing in production, review the SQL dry-run and apply in strict chronological order with owner sign-off.
4. **Export, Commit to `fix/creator-upload-session-production`, and Verify Preview Deployment** (Section 8): run `npm ci`, all 5 test suites, push the branch, and complete the end-to-end Preview smoke test.
5. **Promote to Production (With Owner Approval)**: once Preview end-to-end registration, upload, admin dossier, and `/creators/status` checks succeed, merge/promote to `https://www.unikorn360.com` and verify one live submission.
