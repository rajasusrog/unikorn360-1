# UNIKORN360 — Mandatory GitHub-First Deployment Governance

**Effective Date:** 2026-12-21  
**Authoritative Policy:** GitHub is the sole authoritative source of truth for all UNIKORN360 website, Inbox360 Worker, configuration, migration, creative asset, and release documentation.

Every deployment MUST follow:
`LOCAL DEVELOPMENT → TEST → COMMIT → GITHUB PUSH → REMOTE VERIFICATION → AUTHORIZED DEPLOYMENT → POST-DEPLOYMENT VERIFICATION`.

- Never deploy uncommitted or unpushed changes.
- Never force-push, overwrite remote history, or merge into `main`/`master` without explicit founder approval.
- Direct `wrangler deploy` / Pages deploy is permitted only from a clean checkout of an exact, verified GitHub commit SHA with explicit environment targeting.
- Record repository, remote origin, branch, local/remote commit SHA, environment, Cloudflare deployment/version ID, timestamp, test results, and rollback target for every release.
