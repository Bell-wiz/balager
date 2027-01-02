// Tests the members-only Selam voice call token in worker.js. Nothing leaves this computer.
// Run from the repository folder:  node --no-warnings counter/test-voice.mjs
import { env, run, stripe, checkout, subscription, member, linkIn, mails, kv } from "./test-membership.mjs";
let bad = 0; const ok = (n, c) => { if (!c) bad++; console.log(c ? "PASS" : "FAIL", n); };
const signIn = async e => { kv.delete("signsent:" + e); const n = mails.filter(m => m.to[0] === e).length; await member("login", { email: e }); const m = mails.filter(m => m.to[0] === e)[n]; return (await member("session", { link: linkIn(m) })).pass; };
const call = async (o, method = "POST") => { const f = new FormData(); for (const k in o) f.set(k, o[k]); const r = await run(new Request("https://w.dev/voice-token", method === "POST" ? { method, body: f } : {})); return { status: r.status, ...(await r.json()) }; };
await stripe(subscription("v1", "active")); await stripe(checkout("v1", "voice@x.com"));
const pass = await signIn("voice@x.com");
Object.assign(env, { LIVEKIT_URL: "wss://x.livekit.cloud", LIVEKIT_API_KEY: "APIkey", LIVEKIT_API_SECRET: "s".repeat(40) });
ok("off until SELAM_VOICE is set", (await call({ pass })).status === 503 && (await member("me", { pass })).voice === false);
env.SELAM_VOICE = "someone@else.com"; ok("a test list lets only those members in", (await call({ pass })).status === 503);
env.SELAM_VOICE = "Voice@x.com, someone@else.com"; let t = await call({ pass, lang: "en" });
ok("a listed member gets a call token", t.ok && t.url === env.LIVEKIT_URL && (await member("me", { pass })).voice === true);
const claims = JSON.parse(Buffer.from(t.token.split(".")[1], "base64url"));
ok("token asks for the selam agent and keeps the language", claims.roomConfig.agents[0].agentName === "selam" && claims.attributes.lang === "en" && claims.exp - claims.iat !== 0);
env.SELAM_VOICE = "on";
ok("no pass, a bad pass or a GET gets no token", (await call({})).status === 401 && (await call({ pass: pass.slice(0, -2) + "xx" })).status === 401 && (await call({}, "GET")).status === 401);
const r = []; for (let i = 0; i < 5; i++) r.push((await call({ pass })).status);
ok("5 calls a day per member", r.slice(0, 4).every(s => s === 200) && r[4] === 429);
// talking in the chat: speech to text and text to speech are for members too
const post = async (path, body) => { const r = await run(new Request("https://w.dev" + path, { method: "POST", body })); return { status: r.status, body: await r.text() }; };
const voice = o => { const f = new FormData(); for (const k in o) f.set(k, o[k]); return f; }, audio = new File([new Uint8Array(2000)], "q");
env.AI = { run: async (m, x) => x.audio ? { text: " Is it fasting now? " } : { response: "AI " + x.messages[0].content } };
ok("speech to text: members only", (await post("/stt", voice({ audio, lang: "en" }))).status === 401 && (await post("/stt", "x")).status === 401);
ok("a member's recording becomes text", JSON.parse((await post("/stt", voice({ audio, lang: "en", pass }))).body).text === "Is it fasting now?");
ok("reading out loud: members only", (await post("/tts", JSON.stringify({ text: "Selam there" }))).status === 401 && (await post("/tts", JSON.stringify({ text: "Selam there", pass }))).status === 503);
const day = new Date().toISOString().slice(0, 10), a = JSON.parse((await post("/ask", JSON.stringify({ q: "አሁን ጾም ነው?", day }))).body);
ok("Selam answers fasting questions from the calendar", a.ok && /^(አዎ|አይ)፣ ዛሬ/.test(a.answer) && a.sources[0].u === "/calendar");
const c = await run(new Request("https://w.dev/calendar")), ct = await c.text(); ok("the calendar sheet for voice calls", c.status === 200 && ct.startsWith("Today is ") && ct.includes("Fast: "));
await stripe(subscription("e1", "active")); await stripe(checkout("e1", "ends@x.com"));
kv.delete("signsent:ends@x.com"); await member("login", { email: "ends@x.com" }); const endLink = linkIn(mails.filter(m => m.to[0] === "ends@x.com").at(-1));
await stripe(subscription("e1", "canceled", { kind: "deleted", at: Math.floor(Date.now() / 1000) + 5 }));
const ended = await member("session", { link: endLink }), bogus = await member("session", { link: "123.abc.def" });
ok("an ended membership is told so; a broken link is not", ended.status === 401 && ended.error === "ended" && bogus.status === 401 && !bogus.error);
console.log(bad ? `${bad} FAILED` : "all passed"); process.exit(bad ? 1 : 0);
