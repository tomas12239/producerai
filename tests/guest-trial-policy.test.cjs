const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');
const ts = require('typescript');

function loadTsModule(relPath, mocks = {}, globals = {}) {
  const fullPath = path.resolve(__dirname, '..', relPath);
  const source = fs.readFileSync(fullPath, 'utf8');
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
  });
  const mod = { exports: {} };
  const keys = Object.keys(globals);
  const fn = vm.runInThisContext(
    `(function(exports, require, module, __filename, __dirname${keys.length ? ', ' + keys.join(', ') : ''}) {\n${outputText}\n})`,
    { filename: fullPath },
  );
  fn(
    mod.exports,
    (s) => {
      if (Object.prototype.hasOwnProperty.call(mocks, s)) return mocks[s];
      if (s.startsWith('@/lib/')) return loadTsModule(s.slice(2) + '.ts', mocks, globals);
      return require(s);
    },
    mod,
    fullPath,
    path.dirname(fullPath),
    ...keys.map((k) => globals[k]),
  );
  return mod.exports;
}

test('1) 11-dim client collector, Safari localStorage fallback, and SSR safety', () => {
  const throwingStorage = {
    getItem() { throw new Error('SecurityError'); },
    setItem() { throw new Error('QuotaExceeded'); },
  };
  const mod = loadTsModule('lib/guest-client.ts', {}, {
    window: { localStorage: throwingStorage, devicePixelRatio: 3 },
    navigator: {
      userAgent: 'UA',
      platform: 'iPhone',
      language: 'en-US',
      hardwareConcurrency: 6,
      deviceMemory: 8,
      maxTouchPoints: 5,
    },
    screen: { width: 390, height: 844, colorDepth: 24 },
  });
  assert.equal(mod.collectDeviceSignalString().split('|').length, 11);
  const k1 = mod.getOrCreateBrowserKey();
  assert.match(k1, /^[a-f0-9]{64}$/);
  assert.equal(mod.getOrCreateBrowserKey(), k1);
  assert.equal(mod.getClientBrowserFingerprint(), k1);

  const ssr = loadTsModule('lib/guest-client.ts', {}, {
    window: undefined,
    navigator: undefined,
    screen: undefined,
  });
  assert.equal(ssr.collectDeviceSignalString().split('|').length, 11);
  assert.equal(ssr.getOrCreateBrowserKey(), '');
});

test('2) claimDirectGoogleTrialCredits: eligible, clean denial, and Fail-Open on transient DB error', async () => {
  let mode = 'allow';
  const inserted = [];
  const policy = loadTsModule('lib/trial-credit-policy.ts', {
    '@/models/db': {
      getSupabaseClient: () => ({
        rpc: async () =>
          mode === 'allow'
            ? { data: true, error: null }
            : mode === 'deny'
              ? { data: false, error: null }
              : { data: null, error: new Error('timeout') },
      }),
    },
    '@/models/credit': { findCreditByTransNo: async (t) => inserted.find((c) => c.trans_no === t) },
    '@/lib/guest-session': {
      hmacRiskKey: async (k, v) => `hmac:${k}:${v}`,
      trialNetwork: (ip) => ip || null,
    },
    '@/lib/time': { getOneYearLaterTimestr: () => '2027-12-11T00:00:00.000Z' },
    '@/services/credit': {
      CreditsAmount: { NewUserGet: 0 },
      CreditsTransType: { NewUser: 'new_user' },
      increaseCredits: async (x) => inserted.push(x),
    },
  });

  const r1 = await policy.claimDirectGoogleTrialCredits({ userUuid: 'u1', signinIp: '203.0.113.10', credits: 20 });
  assert.equal(r1.granted, true);
  assert.equal(r1.credits, 20);
  assert.equal(r1.reason, 'eligible');

  mode = 'deny';
  const r2 = await policy.claimDirectGoogleTrialCredits({ userUuid: 'u2', signinIp: '203.0.113.10', credits: 20 });
  assert.equal(r2.granted, false);
  assert.equal(inserted.length, 0);

  mode = 'error';
  const r3 = await policy.claimDirectGoogleTrialCredits({ userUuid: 'u3', signinIp: '203.0.113.11', credits: 20 });
  assert.equal(r3.granted, true);
  assert.equal(r3.reason, 'lookup_failed_fail_open');
  assert.equal(inserted[0].trans_no, 'producerai-trial:u3');
  assert.equal(inserted[0].credits, 20);
});

test('3) mergeActiveGuestIntoFormalUser records ONLY IP-scoped device-ip-v3 key', async () => {
  const rpcCalls = [];
  process.env.AUTH_SECRET = '0123456789abcdef0123456789abcdef';
  const gs = loadTsModule('lib/guest-session.ts', {
    'server-only': {},
    'next/headers': {
      cookies: async () => ({
        get: (name) =>
          name === 'pa_trial_device'
            ? { value: '' }
            : null,
      }),
      headers: async () => new Headers({ 'cf-connecting-ip': '198.51.100.7' }),
    },
    '@/models/db': {
      getTableName: (t) => `producerai_${t}`,
      getSupabaseClient: () => ({
        rpc: async (name, params) => {
          rpcCalls.push({ name, params });
          return { data: true, error: null };
        },
      }),
    },
  });
  const { cookieValue, deviceId } = await gs.createSignedDeviceCookieValue();
  const gs2 = loadTsModule('lib/guest-session.ts', {
    'server-only': {},
    'next/headers': {
      cookies: async () => ({
        get: (name) => (name === 'pa_trial_device' ? { value: cookieValue } : null),
      }),
      headers: async () => new Headers({ 'cf-connecting-ip': '198.51.100.7' }),
    },
    '@/models/db': {
      getTableName: (t) => `producerai_${t}`,
      getSupabaseClient: () => ({
        rpc: async (name, params) => {
          rpcCalls.push({ name, params });
          return { data: true, error: null };
        },
      }),
    },
  });
  await gs2.mergeActiveGuestIntoFormalUser('u-signed');
  const noteCall = rpcCalls.find((c) => c.name === 'producerai_note_registered_device');
  assert.ok(noteCall);
  const expectedScoped = await gs2.hmacRiskKey('device-ip-v3', `198.51.100.7|${deviceId}`);
  assert.equal(noteCall.params.p_device_key, expectedScoped);
});

test('4) SQL migration enforces all 5 videoany.ai invariants', () => {
  const sql = fs.readFileSync(
    path.resolve(__dirname, '..', 'data/migrate_fix_guest_device_hash_scope.sql'),
    'utf8',
  );
  assert.match(sql, /PRIMARY KEY \(user_uuid\)/);
  assert.match(sql, /DELETE FROM public\.producerai_identity_tombstones WHERE signal_type = 'device'/);
  assert.match(sql, /CHECK \(signal_type IN \('device_ip', 'browser'\)\)/);
  assert.match(sql, /interval '24 hours'[\s\S]*?>= 3/);
  assert.match(sql, /interval '30 days'[\s\S]*?>= 10/);
  assert.match(sql, /producerai-trial:brw:/);
  assert.match(sql, /producerai-trial:net:/);
  assert.match(sql, /producerai-trial:user:/);
  assert.match(sql, /REVOKE ALL ON FUNCTION public\.producerai_claim_registered_trial\(text, text, integer\) FROM PUBLIC, anon, authenticated/);
  assert.match(sql, /GRANT EXECUTE ON FUNCTION public\.producerai_claim_registered_trial\(text, text, integer\) TO service_role/);
});

let pglitePath = null;
try {
  pglitePath = require.resolve('@electric-sql/pglite');
} catch { /* Optional PGlite dependency. */ }

test('5) SQL migration executes cleanly in PGlite with 3/24h NAT and zero cross-IP collisions', { skip: !pglitePath }, async () => {
  const { PGlite } = require(pglitePath);
  const db = new PGlite();
  try {
    await db.exec(`
      CREATE ROLE anon;
      CREATE ROLE authenticated;
      CREATE ROLE service_role;
      CREATE TABLE public.producerai_users (
        uuid character varying PRIMARY KEY,
        email text,
        nickname text,
        avatar_url text,
        locale text,
        signin_type text,
        signin_provider text,
        signin_ip text,
        invite_code text,
        invited_by text,
        is_affiliate boolean,
        created_at timestamptz DEFAULT now(),
        updated_at timestamptz DEFAULT now()
      );
      CREATE TABLE public.producerai_credits (
        id serial PRIMARY KEY,
        trans_no text UNIQUE,
        user_uuid character varying,
        trans_type text,
        credits integer,
        order_no text,
        created_at timestamptz,
        expired_at timestamptz
      );
      CREATE TABLE public.producerai_orders (
        user_uuid character varying,
        status text,
        order_no text
      );
    `);
    await db.exec(fs.readFileSync(path.resolve(__dirname, '..', 'data/migrate_guest_defense_and_checkout.sql'), 'utf8'));
    await db.exec(`
      INSERT INTO public.producerai_identity_tombstones(signal_type, signal_key) VALUES ('device', 'polluted-global-key');
      INSERT INTO public.producerai_identity_tombstones(signal_type, signal_key, created_at, expires_at)
        VALUES ('browser', 'old-browser-key', now() - interval '1 day', now() + interval '180 days');
    `);
    await db.exec(fs.readFileSync(path.resolve(__dirname, '..', 'data/migrate_fix_guest_device_hash_scope.sql'), 'utf8'));

    // Cross-IP same device_key MUST succeed
    await db.exec(`
      SELECT producerai_open_guest('t1', 'u1', 'same-dev', 'br1', 'net1', 'US', '1.1.1.1');
      SELECT producerai_claim_guest_trial('t1', NULL, 3, 10);
      SELECT producerai_open_guest('t2', 'u2', 'same-dev', 'br2', 'net2', 'US', '2.2.2.2');
    `);
    const r = await db.query(`SELECT producerai_claim_guest_trial('t2', NULL, 3, 10) AS ok;`);
    assert.equal(r.rows[0].ok, true);

    // Same-IP + same-device_key MUST fail
    await db.exec(`SELECT producerai_open_guest('t3', 'u3', 'same-dev', 'br3', 'net1', 'US', '1.1.1.1');`);
    const rSameIp = await db.query(`SELECT producerai_claim_guest_trial('t3', NULL, 3, 10) AS ok;`);
    assert.equal(rSameIp.rows[0].ok, false);

    // NAT 3/24h cap (u1 + 2 more on net1 = 3, 4th denied)
    await db.exec(`
      SELECT producerai_open_guest('t4', 'u4', 'dev4', 'br4', 'net1', 'US', '1.1.1.1');
      SELECT producerai_claim_guest_trial('t4', NULL, 3, 10);
      SELECT producerai_open_guest('t5', 'u5', 'dev5', 'br5', 'net1', 'US', '1.1.1.1');
      SELECT producerai_claim_guest_trial('t5', NULL, 3, 10);
      SELECT producerai_open_guest('t6', 'u6', 'dev6', 'br6', 'net1', 'US', '1.1.1.1');
    `);
    const rNat = await db.query(`SELECT producerai_claim_guest_trial('t6', NULL, 3, 10) AS ok;`);
    assert.equal(rNat.rows[0].ok, false);

    // Direct Google signup shares NAT cap
    await db.exec(`INSERT INTO producerai_users(uuid, email, signin_type) VALUES ('u-oauth-1', 'a@test.com', 'oauth');`);
    const rOAuthDeny = await db.query(`SELECT producerai_claim_registered_trial('u-oauth-1', 'net1', 20) AS ok;`);
    assert.equal(rOAuthDeny.rows[0].ok, false);

    await db.exec(`INSERT INTO producerai_users(uuid, email, signin_type) VALUES ('u-oauth-2', 'b@test.com', 'oauth');`);
    const rOAuthOk = await db.query(`SELECT producerai_claim_registered_trial('u-oauth-2', 'net-fresh', 20) AS ok;`);
    assert.equal(rOAuthOk.rows[0].ok, true);

    // Companion RPCs write 'device_ip' + <=30d TTL cleanly (no 23514)
    await db.exec(`
      SELECT producerai_note_registered_device('u1', 'scoped-auth-dev');
      SELECT producerai_merge_guest_into_user('t1', 'u-oauth-2');
    `);
    const ttlRes = await db.query(`
      SELECT count(*) FILTER (WHERE signal_type = 'device') AS old_dev,
             max(extract(epoch FROM (expires_at - created_at))/86400.0) AS max_days
      FROM public.producerai_identity_tombstones;
    `);
    assert.equal(Number(ttlRes.rows[0].old_dev), 0);
    assert.ok(Number(ttlRes.rows[0].max_days) <= 30.1);
  } finally {
    await db.close();
  }
});
