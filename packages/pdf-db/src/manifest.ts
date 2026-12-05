import type { MigrationManifest } from "./types.js";

// Fruit PDF's own D1 (design §1.1): PDF-specific data only, keyed by core's org_id. The
// signing tables (250_sign_core, 251_sign_sender, 301_sign_otp_limits) move here from
// Pagewell in FP4, numbers kept. The cirrus-baseline platform migrations were removed in FP1;
// the runner ignores rows already applied that the manifest no longer lists.
export const manifest: MigrationManifest = {
  version: 1,
  migrations: [
    {
      id: "000_control_baseline",
      context: "control",
      path: "000_control/up.sql",
      checksum:
        "c7f11499fa82d6fd2baa1af7fc75eeb73cd7be252af2e56841509c66001d638b",
      description:
        "Baseline control migration — creates the migration tracking schema",
    },
  ],
};
