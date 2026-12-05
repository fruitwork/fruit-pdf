# pdf-db

Fruit PDF's own D1 database (design §1.1): the D1 executor the app workers use, the migration runner `db-migrate` runs (`dist/runner/cli.js`), and the ordered migrations.

It holds PDF-specific data only, every row keyed by fruit-core's `org_id`. No user, org, member or file table lives here: those are fruit-core's. Today the manifest lists `000_control` alone; the signing migrations (`250_sign_core`, `251_sign_sender`, `301_sign_otp_limits`) move here from Pagewell in FP4.
