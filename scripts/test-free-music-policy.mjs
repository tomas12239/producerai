import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { getFreeCreditsByCountry } from "../lib/country-strategy.ts";
import { DAILY_MUSIC_FREE_SONGS } from "../lib/daily-music-allowance-policy.ts";

// Exercise the real policy used by signup and the public trial-credit endpoint.
for (const country of ["US", "CA", "GB", "AU", "NZ", "JP", "KR", "SG", "HK", "TW", "DE", "FR", "LU", "BR", "MX", "CL", " us "]) {
  assert.equal(getFreeCreditsByCountry(country), 20, country);
}
for (const country of [undefined, null, "", " ", "XX", "CN", "IN", "BD", "TR", "RO", "SA", "PL", "IL"]) {
  assert.equal(getFreeCreditsByCountry(country), 0, String(country));
}
assert.equal(DAILY_MUSIC_FREE_SONGS, 0);

const read = (path) => readFile(new URL(path, import.meta.url), "utf8");
const original = await read("../data/migrate_music_generation_cost_guards.sql");
const migration = await read("../data/migrate_disable_daily_music_allowance.sql");
const reservation = (sql) => sql.match(/CREATE OR REPLACE FUNCTION public\.producerai_reserve_music_generation\([\s\S]*?\n\$\$;/)?.[0];
assert.ok(reservation(migration));
assert.equal(reservation(migration), reservation(original), "Existing and fresh databases must use the same policy");
assert.match(migration, /v_daily_free_songs CONSTANT INTEGER := 0;/);
assert.match(migration, /v_use_daily_free := v_daily_free_songs > 0\s+AND NOT v_is_paid/);
assert.match(original, /IF v_generation.credit_source = 'daily_free' THEN/, "Keep refunds for historical free generations");
console.log("free music policy tests: OK");
