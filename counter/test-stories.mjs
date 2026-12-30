// Tests trip stories in worker.js: sending, approving, showing, taking off. In-memory database, nothing leaves this computer.
// Run from the repository folder:  node --no-warnings counter/test-stories.mjs
import { run, env } from "./test-membership.mjs";
const files = new Map(), old = env.COUNTER;
env.COUNTER = { ...old, put: async (k, v, o) => { if (o && o.metadata) files.set(k, { value: v, metadata: o.metadata }); else await old.put(k, v); }, getWithMetadata: async k => files.get(k) || { value: null },
  get: async (k, o) => o ? (files.get(k) || {}).value ?? null : old.get(k), delete: async k => { files.delete(k); await old.delete(k); } };
let bad = 0; const ok = (n, c) => { if (!c) bad++; console.log(c ? "PASS" : "FAIL", n); };
const W = "https://w.dev", J = async p => (await run(new Request(W + p))).json();
const seg = (m, t) => [0xff, m, 0, t.length + 2, ...Buffer.from(t)];
const jpg = new Uint8Array([0xff, 0xd8, ...seg(0xe0, "JFIF"), ...seg(0xe1, "Exif GPS-SECRET"), ...seg(0xfe, "note"), 0xff, 0xda, 0, 2, 1, 2, 3, 0xff, 0xd9]);
const send = async (o, types = []) => { const f = new FormData(); for (const k in o) f.set(k, o[k]); types.forEach((t, i) => f.append("files", new File([jpg], `p${i}`, { type: t }))); return (await run(new Request(W + "/submit", { method: "POST", body: f }))).json(); };
const base = { dev: "Time back home: Food & coffee", site: "Arba <b>Minch", status: "When: 2026-10 · Recommends: Yes, go!", name: "Meron", city: "Toronto", contact: "secret@x.com" };
ok("a story with 5 photos is saved", (await send({ ...base, story: "My trip\r\n\r\nLine one, long enough.\r\n\r\nCall 0911\r\n\r\n(Profile circle: Green)", publish: "Yes, with my first name" }, ["image/jpeg", "image/heic", "image/jpeg", "image/jpeg", "image/jpeg"])).files === 5);
await new Promise(r => setTimeout(r, 5)); await send({ ...base, story: "Quiet\n\nAnonymous story text.", publish: "Yes, anonymously" });
await new Promise(r => setTimeout(r, 5)); await send({ ...base, story: "Private\n\nNot for the site.", publish: "No" });
await new Promise(r => setTimeout(r, 5)); await send({ ...base, dev: "Broker or seller: X", story: "A broker took my money", publish: "Yes, anonymously" });
ok("nothing is public before approval", (await J("/trips")).trips.length === 0);
const login = await run(new Request(W + "/inbox/login", { method: "POST", body: new URLSearchParams({ key: "k", next: "/inbox" }) })), Cookie = login.headers.get("set-cookie").split(";")[0];
const page = async () => (await run(new Request(W + "/inbox", { headers: { Cookie } }))).text();
let h = await page(); const ids = Object.fromEntries([...h.matchAll(/<article id="s([^"]+)">([\s\S]*?)<\/article>/g)].map(m => [/My trip/.test(m[2]) ? "a" : /Quiet/.test(m[2]) ? "b" : /Private/.test(m[2]) ? "c" : "d", m[1]]));
ok("only the two allowed trip stories can be approved", (h.match(/Approve and show on the site/g) || []).length === 2 && h.includes("did not allow publishing"));
ok("text is escaped and the circle note is taken out", !h.includes("Arba <b>Minch") && /<textarea[^>]*>Line one, long enough\.\n\nCall 0911<\/textarea>/.test(h));
const act = async (o, c = Cookie) => run(new Request(W + "/inbox/story", { method: "POST", body: new URLSearchParams(o), headers: c ? { Cookie: c } : {} }));
await act({ id: ids.a, act: "publish", title: "Hacked", story: "x" }, ""); ok("approving needs the admin sign-in", (await J("/trips")).trips.length === 0);
await act([["id", ids.a], ["act", "publish"], ["title", "My trip"], ["story", "Line one, long enough."], ["place", "Arba Minch"], ["name", "Meron"], ["city", "Toronto"], ["photo", "0"], ["photo", "1"], ["photo", "2"]]);
await act({ id: ids.b, act: "publish", title: "Quiet", story: "Anonymous story text.", name: "Meron", city: "Toronto" });
await act({ id: ids.c, act: "publish", title: "Private", story: "no" }); await act({ id: ids.d, act: "publish", title: "Broker", story: "no" });
let t = (await J("/trips")).trips, a = t.find(x => x.id === ids.a), b = t.find(x => x.id === ids.b);
ok("only approved stories are public, with the edited text", t.length === 2 && a.title === "My trip" && a.story === "Line one, long enough." && a.when === "2026-10" && a.circle === "Green" && a.rec === "Yes, go!" && a.kind === "Food & coffee");
ok("no contact detail, country or removed text gets out", !/secret|0911|contact|country/.test(JSON.stringify(t))); ok("an anonymous story shows no name", b.name === "" && b.city === "");
ok("only JPEG photos are shown", JSON.stringify(a.photos) === "[0,2]");
const pic = await run(new Request(`${W}/trip-photo?id=${ids.a}&n=0`)), bytes = Buffer.from(await pic.arrayBuffer());
ok("a photo comes without its hidden details", pic.status === 200 && pic.headers.get("content-type") === "image/jpeg" && !bytes.includes("GPS-SECRET") && bytes.includes("JFIF") && bytes.at(-1) === 0xd9);
ok("other photos stay private", (await run(new Request(`${W}/trip-photo?id=${ids.a}&n=3`))).status === 404 && (await run(new Request(`${W}/trip-photo?id=${ids.c}&n=0`))).status === 404);
h = await page(); ok("the admin page shows what is on the site", (h.match(/✓ On the site/g) || []).length === 2);
await act({ id: ids.a, act: "publish", title: "Better title", story: "Line one, long enough." }); t = (await J("/trips")).trips; ok("changes are saved", t.find(x => x.id === ids.a).title === "Better title" && t.length === 2);
await act({ id: ids.b, act: "remove" }); ok("taking it off works, the submission stays", (await J("/trips")).trips.length === 1 && (await page()).includes("Quiet"));
await run(new Request(W + "/inbox/delete", { method: "POST", body: new URLSearchParams({ id: ids.a }), headers: { Cookie } })); ok("deleting a submission also takes it off the site", (await J("/trips")).trips.length === 0);
console.log(bad ? bad + " FAILED" : "all passed"); process.exit(bad ? 1 : 0);
