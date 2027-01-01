// Tests the "membership is open" email page in worker.js. In-memory database, nothing leaves this computer.
// Run from the repository folder:  node --no-warnings counter/test-opening.mjs
import { run, env, mails, sq, stripe, checkout, subscription } from "./test-membership.mjs";
env.MAIL_GAP = 0; let bad = 0; const ok = (n, c) => { if (!c) bad++; console.log(c ? "PASS" : "FAIL", n); };
const W = "https://w.dev", login = await run(new Request(W + "/inbox/login", { method: "POST", body: new URLSearchParams({ key: "k", next: "/inbox" }) })), Cookie = login.headers.get("set-cookie").split(";")[0];
const page = async o => (await run(new Request(W + "/inbox/opening", o ? { method: "POST", body: new URLSearchParams(o), headers: { Cookie } } : { headers: { Cookie } }))).text();
await page(); sq.exec("DELETE FROM members");
const add = (e, c, w = 1) => sq.prepare("INSERT INTO members (email,name,waitlist,newsletter,confirmed,at) VALUES (?,?,?,1,?,?)").run(e, "<b>N", w, c, "2026-12-20");
for (let i = 0; i < 42; i++) add(`p${i}@x.com`, i % 2 ? 1 : null);
add("never@x.com", 0); add("letter@x.com", 1, 0); add("+254700", null); add("payer@x.com", 1);
await stripe(checkout("so", "payer@x.com")); await stripe(subscription("so", "active"));
const base = { subject: "Open", text: "Membership is open now, come in." }, got = () => mails.filter(m => m.subject === "Open").map(m => String(m.to));
let h = await page(); ok("lists only the right people", h.includes("42 people will get it") && !/never@|letter@|payer@/.test(h) && h.includes("1 left only a WhatsApp") && !h.includes("<b>N"));
await page({ ...base, act: "test", to: "me@x.com" }); ok("a test goes to one address", got().join() === "me@x.com");
await page({ ...base, act: "send" }); ok("nothing goes out without the tick", got().length === 1);
ok("closed without the admin sign-in", !(await (await run(new Request(W + "/inbox/opening", { method: "POST", body: new URLSearchParams({ ...base, act: "send", sure: "1" }) }))).text()).includes("p1@x.com") && got().length === 1);
h = await page({ ...base, act: "send", sure: "1" }); ok("40 at a time", got().length === 41 && h.includes("2 still to send"));
await page({ ...base, act: "send", sure: "1" }); await page({ ...base, act: "send", sure: "1" }); ok("everyone once", got().length === 43 && new Set(got()).size === 43);
console.log(bad ? bad + " FAILED" : "all passed"); process.exit(bad ? 1 : 0);
