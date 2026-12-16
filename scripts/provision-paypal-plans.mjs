#!/usr/bin/env node

import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { createClient } from "@supabase/supabase-js";

const root = process.cwd();
const args = new Set(process.argv.slice(2));
const applyMigration = args.has("--apply-migration");
const dryRun = args.has("--dry-run");
const confirmLive = args.has("--confirm-live");

function parseEnvFile(path) {
  if (!existsSync(path)) return {};
  const values = {};
  for (const rawLine of readFileSync(path, "utf8").split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const match = line.match(/^(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/);
    if (!match) continue;
    let value = match[2].trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    values[match[1]] = value;
  }
  return values;
}

for (const filename of [".env.production", ".env.local", ".env"]) {
  const values = parseEnvFile(resolve(root, filename));
  for (const [key, value] of Object.entries(values)) {
    if (!process.env[key]) process.env[key] = value;
  }
}

const catalog = JSON.parse(
  readFileSync(resolve(root, "data/paypal-plan-catalog.json"), "utf8"),
);
const migrationSql = readFileSync(
  resolve(root, "data/migrate_add_paypal_plan_catalog.sql"),
  "utf8",
);

const paypalMode = process.env.PAYPAL_MODE === "live" ? "live" : "sandbox";
const paypalApi =
  paypalMode === "live"
    ? "https://api-m.paypal.com"
    : "https://api-m.sandbox.paypal.com";
const clientId = process.env.PAYPAL_CLIENT_ID;
const clientSecret = process.env.PAYPAL_CLIENT_SECRET;
const supabaseUrl = process.env.SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const tablePrefix = process.env.DB_TABLE_PREFIX || "";
const tableName = `${tablePrefix}paypal_plan_catalog`;
const transientHttpStatuses = new Set([408, 425, 429, 500, 502, 503, 504]);

if (!clientId || !clientSecret) {
  throw new Error("PAYPAL_CLIENT_ID and PAYPAL_CLIENT_SECRET are required");
}
if (!supabaseUrl || !serviceRoleKey) {
  throw new Error("SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required");
}
if (!/^[a-z0-9_]+$/i.test(tableName)) {
  throw new Error("Unsafe PayPal catalog table name");
}
if (paypalMode === "live" && !confirmLive && !dryRun) {
  throw new Error("Live provisioning requires --confirm-live");
}

const supabase = createClient(supabaseUrl, serviceRoleKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

function wait(ms) {
  return new Promise((resolvePromise) => setTimeout(resolvePromise, ms));
}

function terminalError(message) {
  const error = new Error(message);
  error.retryable = false;
  return error;
}

function retryDelay(attempt, retryAfter = "") {
  const retryAfterSeconds = Number(retryAfter);
  if (Number.isFinite(retryAfterSeconds) && retryAfterSeconds > 0) {
    return Math.min(retryAfterSeconds * 1000, 10_000);
  }
  return Math.min(500 * 2 ** attempt, 4_000);
}

function isTransientSupabaseError(error) {
  const status = Number(error?.status || error?.code);
  const message = `${error?.message || ""} ${error?.details || ""}`;
  return (
    transientHttpStatuses.has(status) ||
    /fetch failed|network|timeout|timed out|econnreset|socket|temporarily unavailable/i.test(
      message,
    )
  );
}

async function runSupabaseQuery(label, queryFactory) {
  for (let attempt = 0; attempt < 4; attempt += 1) {
    const result = await queryFactory();
    if (!result.error || !isTransientSupabaseError(result.error) || attempt === 3) {
      return result;
    }
    const delay = retryDelay(attempt);
    console.warn(`${label} temporarily failed; retrying in ${delay}ms.`);
    await wait(delay);
  }
  throw new Error(`${label} retry loop ended unexpectedly`);
}

function stableRequestId(prefix, value) {
  const digest = createHash("sha256").update(value).digest("hex").slice(0, 22);
  return `${prefix}_${digest}`.slice(0, 38);
}

function getProjectRef() {
  const hostname = new URL(supabaseUrl).hostname;
  const projectRef = hostname.split(".")[0];
  if (!/^[a-z0-9-]+$/i.test(projectRef)) throw new Error("Invalid Supabase project ref");
  return projectRef;
}

function getSupabaseAccessToken() {
  return process.env.SUPABASE_ACCESS_TOKEN || "";
}

async function applyCatalogMigration() {
  const token = getSupabaseAccessToken();
  if (!token) {
    throw new Error(
      "Catalog table is missing. SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY can write rows but cannot create tables. Apply data/migrate_add_paypal_plan_catalog.sql once, or set a valid SUPABASE_ACCESS_TOKEN and re-run with --apply-migration.",
    );
  }

  const response = await fetch(
    `https://api.supabase.com/v1/projects/${getProjectRef()}/database/query`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ query: migrationSql, read_only: false }),
    },
  );
  if (!response.ok) {
    const detail = await response.text();
    throw new Error(`Supabase migration failed (${response.status}): ${detail}`);
  }
  console.log(`Created fixed Plan catalog table: ${tableName}`);
}

async function ensureCatalogTable() {
  const { error } = await runSupabaseQuery("Supabase catalog check", () =>
    supabase.from(tableName).select("plan_key").limit(1),
  );
  if (!error) return;

  const missing =
    error.code === "PGRST205" ||
    error.code === "42P01" ||
    /could not find the table|does not exist/i.test(error.message || "");
  if (!missing) throw error;
  if (dryRun) {
    console.log(`[dry-run] Would create fixed Plan catalog table: ${tableName}`);
    return;
  }
  if (!applyMigration) {
    throw new Error(
      `Catalog table ${tableName} is missing. Apply data/migrate_add_paypal_plan_catalog.sql once, or re-run with --apply-migration and SUPABASE_ACCESS_TOKEN.`,
    );
  }
  await applyCatalogMigration();
}

let paypalAccessToken = "";

async function getPayPalAccessToken() {
  if (paypalAccessToken) return paypalAccessToken;
  const credentials = Buffer.from(`${clientId}:${clientSecret}`).toString("base64");
  for (let attempt = 0; attempt < 4; attempt += 1) {
    try {
      const response = await fetch(`${paypalApi}/v1/oauth2/token`, {
        method: "POST",
        headers: {
          Authorization: `Basic ${credentials}`,
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: "grant_type=client_credentials",
      });
      if (response.ok) {
        const payload = await response.json();
        paypalAccessToken = payload.access_token;
        return paypalAccessToken;
      }
      if (!transientHttpStatuses.has(response.status) || attempt === 3) {
        throw terminalError(`PayPal authentication failed (${response.status})`);
      }
      await wait(retryDelay(attempt, response.headers.get("retry-after") || ""));
    } catch (error) {
      if (error?.retryable === false || attempt === 3) throw error;
      await wait(retryDelay(attempt));
    }
  }
  throw new Error("PayPal authentication retry loop ended unexpectedly");
}

async function paypalRequest(endpoint, options = {}) {
  const token = await getPayPalAccessToken();
  for (let attempt = 0; attempt < 4; attempt += 1) {
    try {
      const response = await fetch(`${paypalApi}${endpoint}`, {
        ...options,
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
          ...options.headers,
        },
        body: options.body ? JSON.stringify(options.body) : undefined,
      });
      const raw = await response.text();
      let payload = {};
      try {
        payload = raw ? JSON.parse(raw) : {};
      } catch {
        payload = { message: raw.slice(0, 300) };
      }
      if (response.ok) return payload;
      if (transientHttpStatuses.has(response.status) && attempt < 3) {
        await wait(retryDelay(attempt, response.headers.get("retry-after") || ""));
        continue;
      }
      const issue = payload.message || payload.name || `HTTP ${response.status}`;
      throw terminalError(
        `PayPal ${options.method || "GET"} ${endpoint}: ${issue}`,
      );
    } catch (error) {
      if (error?.retryable === false || attempt === 3) throw error;
      await wait(retryDelay(attempt));
    }
  }
  throw new Error(`PayPal ${options.method || "GET"} ${endpoint} retry loop ended unexpectedly`);
}

async function listAllProducts() {
  const products = [];
  for (let page = 1; page <= 50; page += 1) {
    const payload = await paypalRequest(
      `/v1/catalogs/products?page=${page}&page_size=20&total_required=true`,
    );
    products.push(...(payload.products || []));
    if (!payload.total_pages || page >= payload.total_pages) break;
  }
  return products;
}

async function ensurePayPalProduct() {
  const products = await listAllProducts();
  const matches = products.filter((product) => product.name === catalog.paypalProductName);
  if (matches.length > 1) {
    throw new Error(`More than one PayPal Product matches ${catalog.paypalProductName}`);
  }
  if (matches[0]) {
    console.log(`Reusing PayPal Product ${matches[0].id}`);
    return matches[0].id;
  }
  if (dryRun) {
    console.log(`[dry-run] Would create PayPal Product: ${catalog.paypalProductName}`);
    return "DRY_RUN_PRODUCT";
  }

  const product = await paypalRequest("/v1/catalogs/products", {
    method: "POST",
    headers: {
      "PayPal-Request-Id": stableRequestId(
        "product",
        `${paypalMode}:${catalog.paypalProductName}`,
      ),
    },
    body: {
      name: catalog.paypalProductName,
      description: catalog.paypalProductDescription,
      type: "SERVICE",
      category: "SOFTWARE",
    },
  });
  console.log(`Created PayPal Product ${product.id}`);
  return product.id;
}

function assertPlanMatches(plan, definition) {
  const cycle = plan.billing_cycles?.find((item) => item.tenure_type === "REGULAR");
  const fixedPrice = cycle?.pricing_scheme?.fixed_price;
  const returnedAmount = Number(fixedPrice?.value);
  const matches =
    plan.status === "ACTIVE" &&
    cycle?.frequency?.interval_unit === definition.interval &&
    Number(cycle?.frequency?.interval_count) === definition.intervalCount &&
    fixedPrice?.currency_code?.toLowerCase() === definition.currency.toLowerCase() &&
    Number.isFinite(returnedAmount) &&
    Math.round(returnedAmount * 100) === definition.amount;
  if (!matches) {
    throw new Error(`PayPal Plan ${plan.id} does not match ${definition.planKey}`);
  }
}

async function listProductPlans(productId) {
  const plans = [];
  for (let page = 1; page <= 50; page += 1) {
    const payload = await paypalRequest(
      `/v1/billing/plans?product_id=${encodeURIComponent(productId)}&page=${page}&page_size=20&total_required=true`,
    );
    plans.push(...(payload.plans || []));
    if (!payload.total_pages || page >= payload.total_pages) break;
  }
  return plans;
}

async function getPlan(planId) {
  return paypalRequest(`/v1/billing/plans/${encodeURIComponent(planId)}`);
}

async function findRemotePlan(productId, definition, listedPlans) {
  const candidates = listedPlans.filter((plan) => plan.name === definition.name);
  for (const candidate of candidates) {
    const detail = await getPlan(candidate.id);
    try {
      assertPlanMatches(detail, definition);
      return detail;
    } catch {
      // An old Plan with the same display name is not safe to reuse.
    }
  }
  return null;
}

async function createPlan(productId, definition) {
  const value = (definition.amount / 100).toFixed(2);
  return paypalRequest("/v1/billing/plans", {
    method: "POST",
    headers: {
      "PayPal-Request-Id": stableRequestId(
        "plan",
        `${paypalMode}:${definition.planKey}`,
      ),
    },
    body: {
      product_id: productId,
      name: definition.name,
      description: `${definition.name} fixed subscription Plan`,
      billing_cycles: [
        {
          frequency: {
            interval_unit: definition.interval,
            interval_count: definition.intervalCount,
          },
          tenure_type: "REGULAR",
          sequence: 1,
          total_cycles: 0,
          pricing_scheme: {
            fixed_price: {
              value,
              currency_code: definition.currency.toUpperCase(),
            },
          },
        },
      ],
      payment_preferences: {
        auto_bill_outstanding: true,
        setup_fee_failure_action: "CONTINUE",
        payment_failure_threshold: 3,
      },
    },
  });
}

function assertDatabaseRowMatches(row, definition) {
  const matches =
    row.catalog_version === catalog.catalogVersion &&
    row.business_product_id === definition.productId &&
    row.price_tier === definition.priceTier &&
    row.amount === definition.amount &&
    row.credits === definition.credits &&
    row.currency.toLowerCase() === definition.currency.toLowerCase() &&
    row.billing_interval === definition.interval &&
    row.interval_count === definition.intervalCount &&
    row.enabled === true;
  if (!matches) {
    throw new Error(`Database row does not match fixed config: ${definition.planKey}`);
  }
}

async function upsertCatalogRow(productId, plan, definition) {
  if (dryRun) {
    console.log(`[dry-run] Would store ${definition.planKey}`);
    return;
  }
  const { error } = await runSupabaseQuery("Supabase catalog upsert", () =>
    supabase.from(tableName).upsert(
      {
        paypal_mode: paypalMode,
        plan_key: definition.planKey,
        catalog_version: catalog.catalogVersion,
        business_product_id: definition.productId,
        price_tier: definition.priceTier,
        amount: definition.amount,
        credits: definition.credits,
        currency: definition.currency,
        billing_interval: definition.interval,
        interval_count: definition.intervalCount,
        paypal_product_id: productId,
        paypal_plan_id: plan.id,
        paypal_plan_status: plan.status,
        enabled: true,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "paypal_mode,plan_key" },
    ),
  );
  if (error) throw error;
}

async function provision() {
  console.log(
    `Provisioning ${catalog.plans.length} fixed PayPal Plans in ${paypalMode} mode${dryRun ? " (dry-run)" : ""}.`,
  );
  await ensureCatalogTable();
  const productId = await ensurePayPalProduct();
  const listedPlans = dryRun ? [] : await listProductPlans(productId);

  for (const definition of catalog.plans) {
    const { data: existingRow, error } = await runSupabaseQuery(
      `Supabase lookup ${definition.planKey}`,
      () =>
        supabase
          .from(tableName)
          .select("*")
          .eq("paypal_mode", paypalMode)
          .eq("plan_key", definition.planKey)
          .maybeSingle(),
    );
    if (error && !dryRun) throw error;

    if (existingRow) {
      assertDatabaseRowMatches(existingRow, definition);
      const remote = await getPlan(existingRow.paypal_plan_id);
      assertPlanMatches(remote, definition);
      console.log(`Verified ${definition.planKey} -> ${remote.id}`);
      continue;
    }

    let plan = dryRun
      ? null
      : await findRemotePlan(productId, definition, listedPlans);
    if (plan) {
      console.log(`Recovered existing ${definition.planKey} -> ${plan.id}`);
    } else if (dryRun) {
      console.log(`[dry-run] Would create ${definition.planKey}`);
      continue;
    } else {
      plan = await createPlan(productId, definition);
      plan = await getPlan(plan.id);
      assertPlanMatches(plan, definition);
      listedPlans.push(plan);
      console.log(`Created ${definition.planKey} -> ${plan.id}`);
    }
    await upsertCatalogRow(productId, plan, definition);
  }

  if (!dryRun) {
    const currentPlanKeys = catalog.plans.map((plan) => plan.planKey);
    const { count, error } = await runSupabaseQuery(
      "Supabase final catalog count",
      () =>
        supabase
          .from(tableName)
          .select("plan_key", { count: "exact", head: true })
          .eq("paypal_mode", paypalMode)
          .eq("enabled", true)
          .in("plan_key", currentPlanKeys),
    );
    if (error) throw error;
    if (count !== catalog.plans.length) {
      throw new Error(
        `Expected ${catalog.plans.length} enabled Plans, found ${count}`,
      );
    }
  }

  console.log("Fixed PayPal Plan provisioning completed successfully.");
}

provision().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
