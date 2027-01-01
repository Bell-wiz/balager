#!/usr/bin/env python3
"""Build kb.json, the knowledge base Selam answers from.

It is made only from Balager's own content:
  - the page sections (v9/src/pages/*.html)
  - the data in v9/app.js (developer ratings, checklist tasks, how-it-works flows, real stories)
  - pages/selam-faq.md (checked answers written by hand)
Run:  python3 tools/build_kb.py   (build_pages.py runs it too)
The worker fetches https://balagerhub.com/kb.json, so a push updates Selam.
"""
import html, json, pathlib, re, subprocess, urllib.parse

ROOT = pathlib.Path(__file__).resolve().parent.parent
PAGES = {"" if n == "home" else n: ROOT / f"v9/src/pages/{n}.html" for n in ("home", "guides", "developers", "services", "rates", "community", "about")}
SKIP = {"best", "work", "intro", "start", "whatsnew", "joinstrip", "devprev", "top", "join", "name", "gtop", "dtop", "stop", "member", "guides", "devs-t", "svc-t"}  # hero/intro/forms: little to answer from
chunks = []

def add(title, url, text):
    text = re.sub(r"\s+", " ", text).strip()
    if len(text) < 40:
        return
    # long blocks are split so retrieval stays precise
    while len(text) > 1400:
        cut = text.rfind(". ", 0, 1300)
        cut = cut + 1 if cut > 400 else 1300
        chunks.append({"t": title, "u": url, "x": text[:cut].strip()})
        text = text[cut:]
    chunks.append({"t": title, "u": url, "x": text.strip()})

def plain(s):
    s = re.sub(r'<(div|span|p)\b[^>]*data-pay="(?:closed|app)"[^>]*>[\s\S]*?</\1>', " ", s)  # wording for when payments are closed, and for the Android app
    s = re.sub(r"\{\{.*?\}\}", " ", s)
    s = re.sub(r"<(script|style|form|svg)[\s\S]*?</\1>", " ", s)
    s = re.sub(r"<(br|/p|/li|/div|/h\d|/tr)[^>]*>", "\n", s)
    s = re.sub(r"<li[^>]*>", "\n- ", s)
    s = re.sub(r"<[^>]+>", " ", s)
    return html.unescape(s)

# the membership block is the same on three pages: Selam reads it once, as part of the homepage, with each card's "Now" or "Coming soon" beside its name
MEMBERSHIP = re.sub(r"<em[^>]*>([^<]+)</em><h3>([^<]+)</h3>", r"<h3>\2 (\1)</h3>", (ROOT / "v9/src/membership.html").read_text()).replace('<p class="mfound">', "<h3>Price and founding members</h3><p>")
for slug, path in PAGES.items():
    src = path.read_text().replace("{{MEMBERSHIP}}", MEMBERSHIP if not slug else "")
    for m in re.finditer(r'<section[^>]*\bid="([\w-]+)"[^>]*>([\s\S]*?)</section>', src):
        sid, body = m.group(1), m.group(2)
        if sid in SKIP:
            continue
        url = ("/" + slug if slug else "/") + "#" + sid
        h2 = re.search(r"<h2[^>]*>([\s\S]*?)</h2>", body)
        eb = re.search(r'class="eyebrow"[^>]*>([\s\S]*?)</div>', body)
        sec = re.sub(r"\s+", " ", plain((eb.group(1) + ": " if eb else "") + (h2.group(1) if h2 else sid))).strip()
        parts = re.split(r"<h3[^>]*>([\s\S]*?)</h3>", body)
        add(sec, url, plain(parts[0]))
        for i in range(1, len(parts), 2):
            add(sec + " · " + plain(parts[i]).strip(), url, plain(parts[i]) + ". " + plain(parts[i + 1]))

d = json.loads(subprocess.check_output(["node", str(ROOT / "tools/kb_data.js")]))
cat = {k: (n, w) for k, n, w in d["CAT"]}
for v in d["DEV"]:
    got = sum(v.get("s", {}).values()); mx = sum(cat[k][1] for k in v.get("s", {}))
    pct = round(got / mx * 100) if mx else 0
    grade = ("A" if pct >= 85 else "B" if pct >= 70 else "C" if pct >= 55 else "D") if mx >= 50 else None
    pts = "; ".join(f"{cat[k][0]} {s}/{cat[k][1]}" for k, s in v.get("s", {}).items()) or "nothing checked yet"
    ev = "; ".join(e[1] + (f" ({e[0]})" if e[0] else "") for e in v.get("e", []))
    add(f"Developer rating · {v['n']}", "/developers#ratings",
        f"{v['n']} ({v.get('m','')}). Provisional grade: {grade or 'not enough evidence for a grade'}"
        + (f", {pct}% of the {mx} points checked so far" if mx else "") + f". Points: {pts}. Summary: {v.get('sum','')} "
        f"Key finding: {v.get('f','')}. Evidence: {ev}")
add("How developers are scored", "/developers#verify",
    "Each developer is scored out of 100 from cited evidence: " + ", ".join(f"{n} {w}" for k, n, w in d["CAT"])
    + ". Grades: A 85+, B 70–84, C 55–69, D below 55; a grade is shown only once at least 50 points have been checked. "
    "Developers get a right of reply, never a better score. Scores are never for sale.")
for group, tasks in d["T"].items():
    for x in tasks:
        facts = "; ".join(f"{a}: {b}" for a, b in x.get("f", []))
        add(f"Checklist · {x['t']} ({x.get('a','')})", "/guides#roadmap",
            f"{x.get('i','')} Facts: {facts}. Steps: " + "; ".join(x.get("c", [])) + ". Watch out: " + " ".join(x.get("w", []))
            + (" Links: " + "; ".join(f"{t} {u}" for t, u in x.get("l", [])) if x.get("l") else ""))
for k, f in d["FLOW"].items():
    add(f"How it works · {f['en']} ({f.get('am','')})", "/guides#how",
        " ".join(f"{i+1}. {s[0]} ({s[1]}): {s[2]}" for i, s in enumerate(f["s"])))
for s in d["ST"]:
    add(f"Real story · {s['co']}", "/developers#stories",
        f"{s['w']}, {s['co']}: \"{s['q']}\" Waited {s['f']}: {s['fl']}. What could have helped: {s['h']}. Source: {s['s']} {s['u']}")
add("Exchange rates on Balager", "/rates#money",
    "The Rates page shows everyone today's highest and lowest birr rate after fees, what the difference is worth on the amount you send, "
    "a calculator from birr to your currency, and the National Bank of Ethiopia rate for the last 30 days. Which app, bank or bureau gives each rate will be for members. "
    "Today's figures are given to Selam separately.")

faq = (ROOT / "pages/selam-faq.md").read_text()
for m in re.finditer(r"^## (.+)\n([\s\S]*?)^url: (\S+)", faq, re.M):
    add("FAQ · " + m.group(1).strip(), m.group(3).strip(), m.group(1).strip() + " " + m.group(2))

# What's new (pages/news.md) -> news.json for the alert panel, and into Selam's knowledge
import datetime
news = []
def player(u):
    """The official player's address for a YouTube or Facebook link."""
    y = re.search(r"(?:youtube\.com/(?:watch\?(?:.*&)?v=|shorts/|live/|embed/)|youtu\.be/)([\w-]{11})", u)
    if y:
        return "https://www.youtube-nocookie.com/embed/" + y[1]
    assert re.match(r"https://(www\.|m\.)?facebook\.com/", u), f"news video must be a YouTube or Facebook link: {u}"
    kind = "video" if re.search(r"/(videos|watch|reel)", u) else "post"
    return f"https://www.facebook.com/plugins/{kind}.php?show_text={'false' if kind == 'video' else 'true'}&href=" + urllib.parse.quote(u, safe="")
for m in re.finditer(r"^## (\d{4}-\d{2}-\d{2}) \| ([^|\n]+)((?:\|[^\n]*)?)\n(.+)\n([\s\S]*?)(?:^source: (.+)\n)?^link: (\S+)", (ROOT / "pages/news.md").read_text(), re.M):
    d, tag, flags, title, body, src, link = m.groups()
    pic, vid = (re.search(rf"^{k}: (.+)$", body, re.M) for k in ("image", "video"))
    body = re.sub(r"^(image|video): .+$", "", body, flags=re.M)
    ex = re.search(r"expires (\d{4}-\d{2}-\d{2})", flags)
    item = {"id": d + "-" + re.sub(r"[^a-z0-9]+", "-", title.lower())[:40], "d": d, "tag": tag.strip(), "t": title.strip(),
            "b": re.sub(r"\s+", " ", body).strip(), "u": link, "urgent": "urgent" in flags, "src": (src or "").strip() or None, "x": ex.group(1) if ex else None}
    if pic:
        parts = [p.strip() for p in pic[1].split("|")]
        assert len(parts) == 3 and all(parts) and parts[0].startswith("/v9/media/"), f"news picture needs: /v9/media/file.webp | what it shows | whose photo and licence ({title})"
        item["img"] = parts
    if vid or re.match(r"https://(www\.|m\.)?(youtube\.com|youtu\.be|facebook\.com)/", link):
        item["vid"] = player(vid[1].strip() if vid else link)
    news.append(item)
    if not item["x"] or item["x"] >= datetime.date.today().isoformat():
        add(f"News {d} · {item['t']}", link if link.startswith("/") else "/", f"{item['t']} ({d}, {item['tag']}{', source: ' + item['src'] if item['src'] else ''}). {item['b']} More: {link}")
(ROOT / "news.json").write_text(json.dumps({"items": news}, ensure_ascii=False, separators=(",", ":")))
print(f"news.json: {len(news)} items")

for i, c in enumerate(chunks):
    c["id"] = i
(ROOT / "kb.json").write_text(json.dumps({"v": 1, "chunks": chunks}, ensure_ascii=False, separators=(",", ":")))
print(f"kb.json: {len(chunks)} chunks, {sum(len(c['x']) for c in chunks)//1000}k characters")
