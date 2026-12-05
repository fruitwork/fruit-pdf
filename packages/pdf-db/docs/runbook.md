# pdf-db — runbook

- **Add a migration:** a new `src/migrations/<nnn>_<context>_<name>/up.sql`, its entry in `src/manifest.ts` with the file's sha256, and `pnpm --filter @fruit-pdf/db-tests test`. Never edit an applied migration: the runner fails on a checksum mismatch.
- **A plan fails on a checksum mismatch:** an applied migration's file changed. Restore it from `main` and add a new migration instead.
- **Apply by hand:** `pnpm --filter @fruit-pdf/db migrate:plan` (or `migrate:apply`) with `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID` and the environment's wiring, as `infra/db-migrate` provides them.
