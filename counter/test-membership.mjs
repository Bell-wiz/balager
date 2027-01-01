// Tests paid membership in worker.js with an in-memory database and pretend Stripe messages. Nothing leaves this computer.
// Run from the repository folder:  node --no-warnings counter/test-membership.mjs
import { timingSafeEqual as tse, createHmac, generateKeyPairSync, sign } from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import { readFileSync, writeFileSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
crypto.subtle.timingSafeEqual = (a, b) => tse(Buffer.from(a), Buffer.from(b));
const copy = mkdtempSync(tmpdir() + "/bw-") + "/worker.mjs";
writeFileSync(copy, readFileSync(new URL("./worker.js", import.meta.url)));
export const worker = (await import(copy)).default;
export const mails = [], kv = new Map(), sq = new DatabaseSync(":memory:");
let mailDown = false;
const real = globalThis.fetch;
globalThis.fetch = async (u, o) => {
  if (String(u).startsWith("https://api.mail.hostinger.com")) { if (mailDown) return new Response("down", { status: 500 }); mails.push(JSON.parse(o.body)); return new Response("{}"); }
  if (String(u).endsWith("/.well-known/jwks")) return new Response(JSON.stringify({ keys: [ghKey.publicKey.export({ format: "jwk" })].map(k => ({ ...k, kid: "k1" })) }));
  return new Response("{}", { status: 500 });
};
const ghKey = generateKeyPairSync("rsa", { modulusLength: 2048 });
// bank and bureau rates, as the GitHub Action sends them
export const feed = async (body, claims = {}, key = ghKey.privateKey) => {
  const b = x => Buffer.from(JSON.stringify(x)).toString("base64url"), t = Math.floor(Date.now() / 1000);
  const m = b({ alg: "RS256", kid: "k1" }) + "." + b({ iss: "https://token.actions.githubusercontent.com", aud: "balager-rates", repository: "Bell-wiz/balager", ref: "refs/heads/main", nbf: t - 5, exp: t + 300, ...claims });
  return (await run(new Request("https://w.dev/rates/feed", { method: "POST", body: JSON.stringify(body), headers: { Authorization: "Bearer " + m + "." + sign("RSA-SHA256", Buffer.from(m), key).toString("base64url") } }))).status;
};
export const day = (n = 0) => new Date(Date.now() - n * 864e5).toISOString().slice(0, 10);
export const sampleFeed = { abyssinia: { board: day(), bonus: 12, rates: { USD: { rate: 181.65 }, GBP: { rate: 241.5 } } }, cbe: { board: day(2), bonus: 7.875, rates: { USD: { rate: 177.65 }, GBP: { rate: 236.26 } } },
  days: [{ date: day(), nbe: { USD: 161 }, quotes: { rooha: { updatedAt: day(), rates: { USD: { buy: 183.08, sell: 186.74 } } }, "x<b>": { rates: { USD: { buy: 180, sell: 184 } } } } }, { date: day(1), nbe: { USD: 160.5, GBP: 211 }, quotes: { haron: { updatedAt: day(1), rates: { USD: { buy: 190, sell: 194 }, GBP: { buy: 237, sell: 241 } } } } }] };
globalThis.caches = { default: { match: async () => null, put: async () => {} } };
const st = (q, a = []) => ({ bind: (...b) => st(q, b), run: async () => ({ meta: { changes: Number(sq.prepare(q).run(...a).changes) } }), first: async () => sq.prepare(q).get(...a) ?? null, all: async () => ({ results: sq.prepare(q).all(...a) }) });
const DB = { prepare: q => st(q), batch: async l => { for (const x of l) await x.run(); } };
const COUNTER = { get: async k => kv.get(k) ?? null, put: async (k, v) => { kv.set(k, v); }, delete: async k => { kv.delete(k); }, list: async () => ({ keys: [] }) };
export const env = { ADMIN_KEY: "k", MAIL_API_TOKEN: "x", COUNTER, DB, STRIPE_WEBHOOK_SECRET: "whsec_live", STRIPE_WEBHOOK_SECRET_TEST: "whsec_test", TEST_EMAILS: "tester@x.com" };
const now = () => Math.floor(Date.now() / 1000), T = now();
export async function run(req) { const jobs = []; const r = await worker.fetch(req, env, { waitUntil: p => jobs.push(p) }); await Promise.all(jobs); return r; }
export async function cron(c = "30 * * * *") { const jobs = []; await worker.scheduled({ cron: c }, env, { waitUntil: p => jobs.push(p) }); await Promise.all(jobs); }
export const stripe = async (ev, { secret, t = now(), body, header } = {}) => {
  const raw = JSON.stringify(ev); secret ??= ev.livemode ? "whsec_live" : "whsec_test";
  const h = header ?? `t=${t},v0=${"a".repeat(64)},v1=${createHmac("sha256", secret).update(t + "." + raw).digest("hex")}`;
  const r = await run(new Request("https://w.dev/stripe", { method: "POST", body: body ?? raw, headers: { "Stripe-Signature": h } })); return r.status;
};
export const checkout = (sub, email, live = true, pay = "paid", type = "checkout.session.completed") => ({ type, livemode: live, created: T, data: { object: { mode: "subscription", subscription: sub, customer: "cus", payment_status: pay, customer_details: { email, name: "Abeba <b>K" } } } });
export const subscription = (sub, status, { live = true, at = T, kind = "updated", until = T + 2592000, ...x } = {}) => ({ type: "customer.subscription." + kind, livemode: live, created: at, data: { object: { id: sub, status, customer: "cus", cancel_at: null, items: { data: [{ current_period_end: until, price: { unit_amount: 799, currency: "usd", recurring: { interval: "month" } } }] }, ...x } } });
export const member = async (what, o) => { const f = new FormData(); for (const k in o) f.set(k, o[k]); const r = await run(new Request("https://w.dev/member/" + what, { method: "POST", body: f })); return { status: r.status, ...(await r.json()) }; };
export const linkIn = m => /#in=(\S+)/.exec(m.text)[1];
if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split("/").pop())) {
  let bad = 0; const ok = (n, c) => { if (!c) bad++; console.log(c ? "PASS" : "FAIL", n); };
  const row = s => sq.prepare("SELECT * FROM payers WHERE sub=?").get(s), to = e => mails.filter(m => m.to[0] === e);
  const signIn = async e => { kv.delete("signsent:" + e); const n = to(e).length; await member("login", { email: e }); const m = to(e)[n]; return m ? (await member("session", { link: linkIn(m) })).pass : null; };
  // who paid
  await stripe(subscription("s1", "active")); await stripe(checkout("s1", "Me@Gmail.com")); await stripe(checkout("s1", "me@gmail.com"));
  ok("payment recorded, one welcome email only", row("s1").paid === 1 && row("s1").email === "me@gmail.com" && to("me@gmail.com").length === 1);
  await stripe(subscription("s1", "incomplete", { kind: "created" })); ok("a same-second older message doesn't undo it", row("s1").status === "active");
  const n0 = sq.prepare("SELECT COUNT(*) n FROM payers").get().n;
  ok("forged, changed, old and wrong-mode messages refused", [await stripe(checkout("h", "h@x.com"), { secret: "zzz" }), await stripe(checkout("h", "h@x.com"), { secret: "whsec_test" }), await stripe(checkout("h", "h@x.com"), { body: "{}" }), await stripe(checkout("h", "h@x.com"), { t: now() - 900 }), await stripe(checkout("h", "h@x.com"), { header: "" })].every(s => s === 400) && sq.prepare("SELECT COUNT(*) n FROM payers").get().n === n0);
  // signing in
  let pass = await signIn("me@gmail.com"), me = await member("me", { pass });
  ok("a member signs in and sees the page", me.ok && me.plan === "month" && me.alerts === true);
  const before = mails.length, a = await member("login", { email: "nobody@x.com" }), b = await member("login", { email: "me@gmail.com" });
  ok("a non-member gets the same answer and no email", JSON.stringify(a) === JSON.stringify(b) && !mails.slice(before).some(m => m.to[0] === "nobody@x.com"));
  const link = linkIn(to("me@gmail.com").at(-1));
  ok("the emailed link can't be used as a pass, nor a changed pass", (await member("me", { pass: link })).status === 401 && (await member("me", { pass: pass.replace(/[^.]+$/, Buffer.from("other@x.com").toString("base64url")) })).status === 401 && (await member("me", {})).status === 401);
  const t0 = Date.now; Date.now = () => t0() + 31 * 60e3; ok("the link expires after 30 minutes", (await member("session", { link })).status === 401);
  Date.now = () => t0() + 31 * 864e5; ok("the pass expires after 30 days", (await member("me", { pass })).status === 401); Date.now = t0;
  // sandbox payments
  await stripe(checkout("t1", "tester@x.com", false)); await stripe(subscription("t1", "active", { live: false })); await stripe(checkout("t2", "stranger@x.com", false)); await stripe(subscription("t2", "active", { live: false }));
  ok("sandbox payment opens the page only for TEST_EMAILS", !!(await signIn("tester@x.com")) && !(await signIn("stranger@x.com")) && to("stranger@x.com").length === 0);
  // bank payment
  await stripe(checkout("s3", "bank@x.com", true, "unpaid")); await stripe(subscription("s3", "active")); const early = to("bank@x.com").length || (await signIn("bank@x.com"));
  await stripe(checkout("s3", "bank@x.com", true, "paid", "checkout.session.async_payment_succeeded")); ok("a bank payment opens access only once cleared", !early && to("bank@x.com").length === 1 && !!(await signIn("bank@x.com")));
  // members-only content and emails
  const lf = new FormData(); lf.set("key", "k"); lf.set("next", "/inbox/mposts"); const lr = await run(new Request("https://w.dev/inbox/login", { method: "POST", body: lf })), Cookie = lr.headers.get("set-cookie").split(";")[0];
  const pf = new FormData(); pf.set("kind", "evidence"); pf.set("title", "Note one"); pf.set("body", "Court <file> https://x.com"); pf.set("mail", "1");
  ok("publishing needs the admin sign-in", !(await (await run(new Request("https://w.dev/inbox/mposts", { method: "POST", body: pf }))).text()).includes("Published") && !sq.prepare("SELECT COUNT(*) n FROM mposts").get().n);
  const pf2 = new FormData(); for (const [k, v] of pf) pf2.set(k, v); const ap = await (await run(new Request("https://w.dev/inbox/mposts", { method: "POST", body: pf2, headers: { Cookie } }))).text();
  ok("admin publishes, members see it", lr.headers.get("location") === "/inbox/mposts" && ap.includes("Published") && ap.includes("Court &lt;file&gt;") && (await member("me", { pass })).posts[0].title === "Note one");
  const paid = await (await run(new Request("https://w.dev/inbox/paid", { headers: { Cookie } }))).text(); ok("admin list: 2 real payers, tests apart, names escaped", paid.includes("Paying members · 2") && paid.includes("Test payments · 2") && !paid.includes("Abeba <b>K"));
  const apps = (tap, xe) => kv.set("apps", JSON.stringify({ taptap: { at: new Date().toISOString(), rates: { US: { rate: tap, fee: 0 } } }, xe: { at: new Date().toISOString(), rates: { US: { rate: xe, fee: 0, feePct: 1 } } } }));
  const subj = e => to(e).map(m => m.subject);
  apps(180, 179); mailDown = true; await cron(); mailDown = false; await cron(); await cron();
  ok("a failed email is retried, then sent once", subj("me@gmail.com").filter(s => s === "Note one").length === 1);
  const off = await member("alerts", { pass, on: "0" }); apps(181, 179); await cron(); ok("a small rise sends nothing", off.alerts === false && !subj("bank@x.com").some(s => s.includes("rate is up")));
  apps(183, 179); await cron(); await cron(); ok("a 1% rise alerts once, and not people who turned alerts off", subj("bank@x.com").filter(s => s.includes("183.00")).length === 1 && !subj("me@gmail.com").some(s => s.includes("rate is up")));
  // exchange rates: names only for members
  const get = async (path, h = {}) => (await run(new Request("https://w.dev" + path, { headers: h }))).text(), NAMES = /taptap|xe\b|western|abyssinia|cbe|ethiodirect|telebirr|awash|ezremit|rooha|haron/i;
  ok("only our own GitHub Action on main can send bank rates", [await feed(sampleFeed, { repository: "x/balager" }), await feed(sampleFeed, { ref: "refs/heads/other" }), await feed(sampleFeed, { aud: "x" }), await feed(sampleFeed, { exp: 1 }), await feed(sampleFeed, {}, generateKeyPairSync("rsa", { modulusLength: 2048 }).privateKey), (await run(new Request("https://w.dev/rates/feed", { method: "POST", body: "{}" }))).status].every(x => x === 401) && !kv.has("bankrates"));
  ok("bank rates arrive", (await feed(sampleFeed)) === 200 && (await feed({})) === 400);
  apps(180, 179); let raw = await get("/rates"), pr = JSON.parse(raw);
  ok("everyone gets highest, lowest after fees and the National Bank rate, with no names", pr.from.US.high === 181.65 && pr.from.US.low === 177.21 && pr.cash.USD.nbe === 161 && pr.cash.USD.high === 183.08 && pr.cash.GBP.nbe === 211 && pr.from.AE.high === null && !NAMES.test(raw) && (await get("/apps")) === "{}");
  const full = await member("rates", { pass });
  ok("a member gets the full list, others are refused", full.ok && full.apps.find(a => a.id === "abyssinia").by.US.rate === 181.65 && full.cash.USD.bureaus[0][0] === "Rooha" && full.cash.USD.bureaus.at(-1)[3] === day(1) && !JSON.stringify(full.cash).includes("<") && (await member("rates", {})).status === 401 && (await member("rates", { pass: "x.y" })).status === 401);
  const hand = async (o, h = { Cookie }) => { const f = new FormData(); for (const k in o) f.set(k, o[k]); return (await run(new Request("https://w.dev/inbox/rates", { method: "POST", body: f, headers: h }))).text(); };
  await hand({ app: "ezremit", from: "US", rate: "190" }, {}); const refused = !kv.has("handrates"); await hand({ app: "ezremit", from: "US", rate: "190" });
  ok("a rate typed in by the admin shows to members; with no known fee it isn't the highest", refused && (await member("rates", { pass })).apps.find(a => a.id === "ezremit").by.US.nofee === 1 && JSON.parse(await get("/rates")).from.US.high === 181.65);
  await hand({ app: "ezremit", from: "US", rate: "182", fee: "0" }); ok("with its fee it is", JSON.parse(await get("/rates")).from.US.high === 182);
  Date.now = () => t0() + 9 * 864e5; ok("old rates drop out", JSON.parse(await get("/rates")).from.US.high === null); Date.now = t0;
  kv.delete("bankrates"); kv.delete("handrates");
  // ending
  await stripe(subscription("s1", "active", { at: T + 5, cancel_at: T + 2592000 })); ok("cancelled but still paid: access stays, end date shown", !!(await member("me", { pass })).ends);
  await stripe(subscription("s1", "canceled", { at: T + 9, kind: "deleted" })); await stripe(subscription("s1", "active", { at: T + 20 })); ok("subscription over: access closes at once", (await member("me", { pass })).status === 401 && !(await signIn("me@gmail.com")));
  await stripe(subscription("s3", "active", { at: T + 9, until: T - 11 * 86400 })); ok("lost cancel message: closes 10 days after the paid period", !(await signIn("bank@x.com")));
  console.log(bad ? bad + " FAILED" : "all passed"); process.exit(bad ? 1 : 0);
}
