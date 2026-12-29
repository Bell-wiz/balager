
/* ===================== TEST COPY =====================
   Everything above is the real worker, unchanged. This part turns it into a private copy of the whole site:
   - pages come from the waiting branch on GitHub, with every link and worker address pointing at this copy
   - every email the worker sends is kept on the /test page; nothing is sent
   - "paying" opens a pretend checkout that sends the worker the same messages Stripe would; no money, no Stripe
   Built by counter/build-test-site.mjs. Needs KV (COUNTER), D1 (DB) and the secret ADMIN_KEY, all separate from the live worker's. */
const T_RAW = `https://raw.githubusercontent.com/Bell-wiz/balager/${T_BRANCH}/`, T_PIN = `https://cdn.jsdelivr.net/gh/Bell-wiz/balager@${T_SHA}/`;
const T_LIVE = "https://balagerhub.com", T_WORKER = "https://balager-counter.felleke.workers.dev";
const T_TYPES = { html: "text/html", js: "text/javascript", css: "text/css", json: "application/json", png: "image/png", jpg: "image/jpeg", svg: "image/svg+xml", webp: "image/webp", mp4: "video/mp4", ico: "image/x-icon", woff2: "font/woff2", txt: "text/plain", xml: "text/xml" };
let tEnv = null;

async function tFile(path) { // the branch as it is now; if GitHub refuses or the branch is gone, the commit this file was built from
  for (const base of [T_RAW, T_PIN]) {
    try { const r = await globalThis.fetch(base + path, { cf: { cacheTtl: 120, cacheEverything: true } }); if (r.ok) return r; if (r.status === 404 && base === T_PIN) return r; } catch (e) {}
  }
  return new Response("not found", { status: 404 });
}
// Used by the worker code above in place of the normal fetch
async function tFetch(u, o) {
  const url = String((u && u.url) || u);
  if (url.startsWith("https://api.mail.hostinger.com/")) {
    const m = JSON.parse(o.body), D = await tDb(tEnv);
    await D.prepare("INSERT INTO tmail (at, addr, subject, body) VALUES (?,?,?,?)").bind(new Date().toISOString(), String(m.to[0]), m.subject, m.text).run();
    return new Response("{}");
  }
  if (url.startsWith(T_LIVE + "/kb.json")) return tFile("kb.json");
  return globalThis.fetch(u, o);
}
async function tDb(env) {
  const D = await db(env);
  await D.prepare("CREATE TABLE IF NOT EXISTS tmail (id INTEGER PRIMARY KEY AUTOINCREMENT, at TEXT, addr TEXT, subject TEXT, body TEXT)").run();
  return D;
}
async function tPayers(D) { return (await D.prepare("SELECT * FROM payers ORDER BY at DESC LIMIT 50").all()).results || []; }

async function tStripe(env, ctx, ev) { // signed and checked exactly like a Stripe sandbox message
  const raw = JSON.stringify({ livemode: false, created: Math.floor(Date.now() / 1000), ...ev }), t = Math.floor(Date.now() / 1000);
  const sig = await hmac({ ADMIN_KEY: env.STRIPE_WEBHOOK_SECRET_TEST }, t + "." + raw);
  const jobs = [], r = await stripeHook(new Request("https://test/stripe", { method: "POST", body: raw, headers: { "Stripe-Signature": `t=${t},v1=${sig}` } }), env, { waitUntil: p => jobs.push(p) });
  await Promise.all(jobs);
  if (!r.ok) throw new Error("pretend payment refused: " + (await r.text()));
}
const tSub = (p, status, x = {}) => ({ object: { id: p.sub, status, customer: "cus_test", cancel_at: null, items: { data: [{ current_period_end: Math.floor(Date.now() / 1000) + (p.plan === "year" ? 365 : 30) * 86400, price: { unit_amount: p.plan === "year" ? 7900 : 799, currency: "usd", recurring: { interval: p.plan } } }] }, ...x } });

async function tRates(env) { // on the live site the GitHub Action sends these; here they are read from the public places
  const old = await kvJson(env, "bankrates");
  if (old.at && age(old.at) < 3 * 36e5) return;
  const kept = { ...old, at: new Date().toISOString() }, get = async u => { try { const r = await globalThis.fetch(u); return r.ok ? await r.json() : null; } catch (e) { return null; } };
  const [a, c, f] = await Promise.all([get(T_LIVE + "/boa.json"), get(T_LIVE + "/cbe.json"), get("https://forex.mabellesystems.com/rates.json")]);
  if (a && a.rates) kept.abyssinia = { board: a.board, bonus: a.bonus, rates: a.rates };
  if (c && c.rates) kept.cbe = { board: c.board, bonus: c.bonus, rates: c.rates };
  const cash = f && Array.isArray(f.days) && f.days.length ? cashTable(f.days.slice(0, 5)) : null;
  if (cash) kept.cash = cash;
  if (kept.abyssinia || kept.cbe || kept.cash) await env.COUNTER.put("bankrates", JSON.stringify(kept));
}

const tPage = (title, body) => html(`<main><p><a href="/" style="color:#f5c542">Test site</a> · <a href="/test" style="color:#f5c542">Test tools</a></p><h1>${title}</h1>${body}</main>`);
async function tTools(request, env, ctx, origin) {
  const D = await tDb(env);
  if (request.method === "POST") {
    const f = await request.formData(), act = String(f.get("act") || ""), p = (await tPayers(D)).find(x => x.sub === f.get("sub"));
    if (p && act === "end") await tStripe(env, ctx, { type: "customer.subscription.updated", data: tSub(p, "active", { cancel_at: Math.floor(Date.now() / 1000) + 30 * 86400 }) });
    if (p && act === "stop") await tStripe(env, ctx, { type: "customer.subscription.deleted", data: tSub(p, "canceled") });
    if (p && act === "late") await tStripe(env, ctx, { type: "customer.subscription.updated", data: tSub(p, "past_due") });
    if (act === "alert") { // pretend every rate was lower before, then run the hourly job
      await env.COUNTER.put("alertlow", JSON.stringify(Object.fromEntries(RATE_APPS.map(a => [a.id, 100]))));
      await firstToday(env, "ratealert"); await D.prepare("DELETE FROM meta WHERE k='ratealert'").run();
      await memberJobs(env);
    }
    if (act === "mail") await memberJobs(env);
    if (act === "clear") await D.batch(["payers", "mprefs", "mmail", "mposts", "tmail", "members"].map(t => D.prepare("DELETE FROM " + t)));
    return new Response(null, { status: 303, headers: { Location: "/test" } });
  }
  const mails = (await D.prepare("SELECT * FROM tmail ORDER BY id DESC LIMIT 30").all()).results || [], people = await tPayers(D), book = await rateBook(env);
  const btn = (act, label, sub = "") => `<form method="post" style="display:inline"><input type="hidden" name="sub" value="${esc(sub)}"><button class="go" name="act" value="${act}" style="width:auto;margin:4px 6px 4px 0;padding:9px 14px;font-size:14px">${label}</button></form>`;
  const link = t => esc(t).replace(/https?:\/\/[^\s<]+/g, u => `<a href="${u.startsWith(T_LIVE) ? u.slice(T_LIVE.length) || "/" : u}" style="color:#f5c542;word-break:break-all">${u.startsWith(T_LIVE) ? origin + u.slice(T_LIVE.length) : u}</a>`);
  return tPage("Test tools", `<p>This is a private copy. Nothing here touches balagerhub.com, no money moves and no email leaves it.</p>
<ol><li><a href="/services#pricing" style="color:#f5c542">Open the plans</a> and choose monthly or yearly.</li><li>Fill in the pretend payment.</li><li>Come back here, open the emails below, and use the members' page to sign in.</li><li><a href="/rates" style="color:#f5c542">Open Rates</a> signed in and signed out to compare.</li></ol>
<p>Admin pages: <a href="/inbox/paid" style="color:#f5c542">Paying members</a> · <a href="/inbox/mposts" style="color:#f5c542">Write members' notes</a> · <a href="/inbox/rates" style="color:#f5c542">Rates</a></p>
<p><small>Rates here: app rates ${book.apps.some(a => a.by.US && a.by.US.live) ? "loaded" : "<b>not loaded</b>"} · bank rates ${book.apps.some(a => a.loc && a.by.US) ? "loaded" : "<b>not loaded</b>"} · bureaus and National Bank ${book.cash.USD ? "loaded" : "<b>not loaded</b>"}</small></p>
<h2>Test members</h2>${people.map(p => `<article><b>${esc(p.email)}</b> <small>${p.plan === "year" ? "yearly" : "monthly"} · ${esc(p.status)}${p.ends ? " · ends " + esc(p.ends.slice(0, 10)) : ""}</small><br>${p.status === "canceled" ? "" : btn("end", "Cancel, keep until the paid period ends", p.sub) + btn("late", "Card fails", p.sub) + btn("stop", "End access now", p.sub)}</article>`).join("") || "<p>None yet.</p>"}
<h2>Emails</h2><p>${btn("mail", "Send waiting newsletters now")}${btn("alert", "Send a rate alert now")}</p>
${mails.map(m => `<article><header><b>${esc(m.subject)}</b><br><small>To ${esc(m.addr)} · ${esc(m.at.slice(0, 16).replace("T", " "))} UTC</small></header><p class="story" style="white-space:pre-wrap">${link(m.body)}</p></article>`).join("") || "<p>No emails yet.</p>"}
<h2>Start over</h2><p>Removes all test members, notes and emails from this copy.</p>${btn("clear", "Clear the test data")}`);
}
async function tPay(request, url, env, ctx) {
  const plan = url.searchParams.get("plan") === "year" ? "year" : "month";
  if (request.method === "POST") {
    const f = await request.formData(), email = String(f.get("email") || "").trim().toLowerCase(), p = { sub: "sub_test_" + crypto.randomUUID().slice(0, 8), plan };
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return tPage("Pretend payment", "<p>Please go back and enter an email address.</p>");
    env.TEST_EMAILS += "," + email;
    await tStripe(env, ctx, { type: "customer.subscription.created", data: tSub(p, "active") });
    await tStripe(env, ctx, { type: "checkout.session.completed", data: { object: { mode: "subscription", subscription: p.sub, customer: "cus_test", payment_status: "paid", customer_details: { email, name: String(f.get("name") || "") } } } });
    return new Response(null, { status: 303, headers: { Location: "/members?paid=1" } });
  }
  return tPage("Pretend payment", `<p>On the real site, this is Stripe's payment page. Here no card is needed and nothing is charged.</p><form method="post"><p><b>${plan === "year" ? "$79 a year" : "$7.99 a month"}</b></p><input name="name" placeholder="Name"><input name="email" type="email" required placeholder="Email (any address, nothing is sent)"><button class="go">Pretend to pay</button></form>`);
}

async function tStatic(url) {
  let path = decodeURIComponent(url.pathname).replace(/^\/+/, "") || "index.html";
  if (path.endsWith("/")) path += "index.html";
  if (path === "sw.js") return new Response("", { status: 404 }); // no offline copy of a test site
  if (!/\.[a-z0-9]+$/i.test(path)) path += ".html";
  const ext = path.split(".").pop().toLowerCase(), r = await tFile(path);
  if (!r.ok) return tPage("Page not found", "<p>This page isn't in the test copy.</p>");
  const headers = { "Content-Type": (T_TYPES[ext] || "application/octet-stream") + (/^(html|js|css|json|txt|xml|svg)$/.test(ext) ? "; charset=utf-8" : ""), "Cache-Control": "private, max-age=60" };
  if (ext !== "html" && ext !== "js") return new Response(r.body, { headers });
  let t = (await r.text()).replaceAll(T_WORKER, url.origin + "/api").replaceAll(T_LIVE, url.origin);
  if (ext === "js") t = t.replace(/(const PAID=\{open:)\w+/, "$1true").replace(/\b(month|year):"https:\/\/buy\.stripe\.com\/[^"]*"/g, '$1:"/test/pay?plan=$1"').replace(/portal:"https:\/\/billing[^"]*"/g, 'portal:"/test"').replace(/const TS_KEY="[^"]*"/, 'const TS_KEY=""');
  else t = t.replace(/<\/body>/i, '<div style="position:fixed;left:12px;bottom:12px;z-index:9999;background:#7a1fa2;color:#fff;border-radius:999px;padding:8px 14px;font:600 13px system-ui">TEST COPY · <a href="/test" style="color:#fff">emails and tools</a></div></body>');
  return new Response(t, { headers });
}

export default {
  async fetch(request, realEnv, ctx) {
    const url = new URL(request.url);
    const missing = [["COUNTER", "KV namespace"], ["DB", "D1 database"], ["ADMIN_KEY", "secret"]].filter(([k]) => !realEnv[k]);
    if (missing.length) return html(`<main><h1>Almost there</h1><p>Still to add in Cloudflare, on this worker:</p><ul>${missing.map(([k, w]) => `<li><b>${k}</b> (${w})</li>`).join("")}</ul></main>`);
    // only what the test needs is handed on, so a real mail or Stripe secret could not be used even if it were set here
    const env = { COUNTER: realEnv.COUNTER, DB: realEnv.DB, AI: realEnv.AI, ADMIN_KEY: realEnv.ADMIN_KEY, MAIL_API_TOKEN: "test", STRIPE_WEBHOOK_SECRET_TEST: "test-" + realEnv.ADMIN_KEY };
    tEnv = env;
    let r;
    if (url.pathname === "/inbox/login" && request.method === "POST") {
      const a = await site.fetch(request, env, ctx), h = new Headers(a.headers);
      if (a.status === 303) { h.set("Location", "/test"); h.set("Set-Cookie", h.get("Set-Cookie").replace("SameSite=Strict", "SameSite=Lax")); }
      r = new Response(a.body, { status: a.status, headers: h });
    } else if (url.pathname === "/robots.txt") r = new Response("User-agent: *\nDisallow: /\n");
    else if (!(await sessionOk(request, env))) r = loginPage("");
    else {
      const D = await tDb(env);
      env.TEST_EMAILS = (await tPayers(D)).map(p => p.email).filter(Boolean).join(",");
      if (/^\/(test|inbox\/rates|api\/(rates|member\/rates))$/.test(url.pathname)) await tRates(env);
      if (url.pathname === "/test") r = await tTools(request, env, ctx, url.origin);
      else if (url.pathname === "/test/pay") r = await tPay(request, url, env, ctx);
      else if (url.pathname.startsWith("/api/")) r = await site.fetch(new Request(url.origin + url.pathname.slice(4) + url.search, request), env, ctx);
      else if (/^\/(inbox|stats)/.test(url.pathname)) r = await site.fetch(request, env, ctx);
      else r = await tStatic(url);
    }
    const h = new Headers(r.headers); h.set("X-Robots-Tag", "noindex, nofollow");
    return new Response(r.body, { status: r.status, headers: h });
  },
};
