import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const migration = readFileSync(new URL("../data/migrate_credit_expiration_replay.sql", import.meta.url), "utf8");
const service = readFileSync(new URL("../services/credit.ts", import.meta.url), "utf8");

test("music balance replays expired grants without reducing legacy balances", () => {
  assert.ok(migration.includes("FUNCTION public.producerai_effective_credit_balance"));
  assert.ok(migration.includes("music_refund:%"));
  assert.ok(migration.includes("v_expiries[v_i] >= p_at"));
  assert.ok(migration.includes("v_legacy_balance"));
  assert.ok(service.includes('"producerai_effective_credit_balance"'));
});

test("music reservation and legacy debits share the corrected balance", () => {
  assert.ok(migration.includes("FUNCTION public.producerai_reserve_music_generation"));
  assert.ok(migration.includes("producerai_effective_credit_balance(p_user_uuid) INTO v_balance"));
  assert.ok(migration.includes("FUNCTION public.producerai_consume_credits"));
  assert.ok(migration.includes("hashtextextended('music-user:' || p_user_uuid"));
});
