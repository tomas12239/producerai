const {test} = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const ts = require("typescript");
const path = require("node:path");
const root = path.resolve(__dirname, "..");
function load(file, mocks) {
  const src = fs.readFileSync(path.join(root, file), "utf8");
  const compiled = ts.transpileModule(src, {
    compilerOptions: {module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true},
  });
  const result = {};
  new Function("require", "exports", compiled.outputText)(id => {
    if (Object.hasOwn(mocks, id)) return mocks[id];
    if (id.endsWith(".json")) return require(path.join(root, id.slice(2)));
    if (id.startsWith("@/lib/")) return load(id.slice(2) + ".ts", mocks);
    throw new Error("Unexpected dependency " + id);
  }, result);
  return result;
}
async function checkout(id, guest, fail = false, allowed = true) {
  let order, detail, params;
  const mocks = {
    "@/lib/hash": {getSnowId: () => "test"},
    "@/services/user": {getUserUuid: () => guest ? null : "registered", getUserEmail: () => guest ? "" : "buyer@example.com"},
    "@/models/user": {findUserByUuid: () => ({signin_type: guest ? "guest" : "oidc"})},
    "@/models/order": {
      insertOrder: data => { order = data; },
      updateOrderWaffoSession: async (_, text) => { detail = JSON.parse(text); },
    },
    "@/lib/guest-session": {
      checkEdgeRateLimit: () => allowed, extractClientIpFromHeaders: () => "test",
      ensureGuestSession: () => ({session:{userUuid:"test-guest",email:"g_test@guest.producerai.art"}}),
      attachGuestCookies() {}, issueGuestCheckoutRecoveryToken: () => null,
    },
    "@/lib/payment/waffo": {isWaffoConfigured: () => true, createWaffoCheckout: async input => {
      params = input;
      if (fail) throw new Error("mock timeout");
      return {sessionId:"mock", checkoutUrl:"https://example.com/checkout"};
    }},
  };
  const route = load("app/api/waffo/checkout/route.ts", mocks);
  const response = await route.POST(new Request("https://example.com/api/waffo/checkout", {
    method:"POST", headers:{"cf-ipcountry":"DE",cookie:"first_touch_attribution="+encodeURIComponent(JSON.stringify({first_landing_path:"/tools/page?secret=1"}))},
    body:JSON.stringify({product_id:id, amount:1, credits:999999, country_code:"US",
      checkout_attempt_id:"waffo_012345678",device_info:{device_type:"mobile",device_os:"Android",user_uuid:"bogus"},
      analytics_context:{page_path:"/creations?rt=secret",source:"download_gate",locale:"ko",email:"not-allowed"}}),
  }));
  return {order, detail, params, status: response.status, body:await response.json()};
}
test("Guest Lite uses catalog, trusted country and separate landing and checkout paths",async()=>{
  const {order,detail,params,body}=await checkout("lite_monthly",true);
  assert.equal(body.code,0);
  assert.deepEqual([order.amount,order.credits,order.user_uuid,order.device_os],[990,800,"test-guest","Android"]);
  assert.equal(order.first_landing_path,"/tools/page");
  assert.equal(detail.country_code,"DE");
  assert.equal(detail.analytics_context.page_path,"/creations");
  assert.equal(detail.analytics_context.email,undefined);
  assert.equal(detail.checkout_attempt_id,"waffo_012345678");
  assert.equal(detail.checkout_state,"ready");
  assert.equal(params.buyerEmail,undefined);
  assert.equal(params.language,"ko-KR");
});
test("Registered Starter is one-time, with email prefilled",async()=>{
  const {order,params}=await checkout("starter_pack",false);
  assert.deepEqual([order.amount,order.credits,order.order_type],[2000,1000,"one_time"]);
  assert.equal(params.buyerEmail,"buyer@example.com");
});
test("Provider timeout is not a decline and does not grant credits",async()=>{
  const {order,body,detail}=await checkout("lite_monthly",true,true);
  assert.equal(body.code,-1);
  assert.equal(order.status,"created");
  assert.equal(detail.checkout_state,"unconfirmed");
  assert.equal(detail.interrupted_at,"request_session");
});
test("Unknown product never opens a session",async()=>{
  const {order,params,body}=await checkout("invalid",false);
  assert.equal(body.code,-1);
  assert.equal(order,undefined);
  assert.equal(params,undefined);
});

test("Rate limit rejects before order creation or Waffo calls",async()=>{
  const {order,params,status}=await checkout("lite_monthly",true,false,false);
  assert.equal(status,429);
  assert.equal(order,undefined);
  assert.equal(params,undefined);
});
