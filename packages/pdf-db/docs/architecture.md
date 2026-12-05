# pdf-db — architecture

- `src/d1/` — the executor over a Worker's D1 binding (placeholder translation, bind values, typed errors). Runtime- and dependency-free.
- `src/runner/` — the migration runner: reads `src/manifest.ts`, checks each applied migration's checksum, applies the pending ones in order. Rows applied earlier that the manifest no longer lists (the cirrus-baseline platform's, removed in FP1) are ignored.
- `src/migrations/<id>/up.sql` — one directory per migration; `tests/pdf-db` checks every directory is listed, every checksum matches, and every app table carries `org_id`.

`infra/db-migrate` (`buildFilter: @fruit-pdf/db`) plans on pull requests and applies on `main`, after `cloudflare-d1`.
