import { createHash } from "node:crypto";
import { readFileSync, existsSync, readdirSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { manifest, BOUNDED_CONTEXTS } from "@fruit-pdf/db";
import type { BoundedContext, MigrationEntry } from "@fruit-pdf/db";

const __dirname = dirname(fileURLToPath(import.meta.url));
const MIGRATIONS_ROOT = resolve(
  __dirname,
  "../../..",
  "packages/pdf-db/src/migrations"
);

function computeChecksum(filePath: string): string {
  const content = readFileSync(filePath);
  return createHash("sha256").update(content).digest("hex");
}

describe("Migration Manifest Verifier", () => {
  const { migrations } = manifest;

  it("manifest has version 1", () => {
    expect(manifest.version).toBe(1);
  });

  it("has at least one migration", () => {
    expect(migrations.length).toBeGreaterThan(0);
  });

  describe("ID uniqueness and ordering", () => {
    it("all migration IDs are unique", () => {
      const ids = migrations.map((m) => m.id);
      expect(new Set(ids).size).toBe(ids.length);
    });

    it("migration IDs are sorted in ascending lexicographic order", () => {
      const ids = migrations.map((m) => m.id);
      const sorted = [...ids].sort();
      expect(ids).toEqual(sorted);
    });

    it("migration IDs follow the naming convention", () => {
      const pattern = /^\d{3}_[a-z]+_[a-z][a-z0-9_]*$/;
      for (const m of migrations) {
        expect(m.id).toMatch(pattern);
      }
    });
  });

  describe("bounded context ownership", () => {
    const VALID_CONTEXTS = BOUNDED_CONTEXTS;

    it("each migration declares a valid bounded context", () => {
      for (const m of migrations) {
        expect(VALID_CONTEXTS).toContain(m.context);
      }
    });
  });

  describe("file existence and manifest completeness", () => {
    it("each migration file exists on disk", () => {
      for (const m of migrations) {
        const fullPath = resolve(MIGRATIONS_ROOT, m.path);
        expect(existsSync(fullPath)).toBe(true);
      }
    });

    it("every migration directory on disk is in the manifest", () => {
      const listed = new Set(migrations.map((m) => m.path.split("/")[0]));
      for (const dir of readdirSync(MIGRATIONS_ROOT)) {
        expect(listed).toContain(dir);
      }
    });
  });

  describe("checksum integrity (drift detection)", () => {
    it.each(migrations.map((m) => [m.id, m] as [string, MigrationEntry]))(
      "checksum matches for %s",
      (_id, m) => {
        const fullPath = resolve(MIGRATIONS_ROOT, m.path);
        const actual = computeChecksum(fullPath);
        expect(actual).toBe(m.checksum);
      }
    );
  });

  describe("tenant isolation invariant (design §1.1)", () => {
    // The app's D1 holds PDF data only, every table keyed by core's org_id; no user, org,
    // member or file table lives here.
    const APP_CONTEXTS: BoundedContext[] = ["sign"];
    const appMigrations = migrations.filter((m) => APP_CONTEXTS.includes(m.context));

    it("every CREATE TABLE in an app migration has an org_id column", () => {
      for (const m of appMigrations) {
        const sql = readFileSync(resolve(MIGRATIONS_ROOT, m.path), "utf-8");
        for (const table of sql.split(/CREATE TABLE/i).slice(1)) {
          expect(table.slice(0, table.indexOf(");"))).toContain("org_id");
        }
      }
    });

    it("no app migration creates a platform table", () => {
      const PLATFORM = /CREATE TABLE(?: IF NOT EXISTS)?\s+"?(users|organizations|members|memberships|files|file_versions|sessions)\b/i;
      for (const m of appMigrations) {
        expect(readFileSync(resolve(MIGRATIONS_ROOT, m.path), "utf-8")).not.toMatch(PLATFORM);
      }
    });
  });

  describe("migration description", () => {
    it("each migration has a non-empty description", () => {
      for (const m of migrations) {
        expect(m.description.length).toBeGreaterThan(0);
      }
    });
  });
});
