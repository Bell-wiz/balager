#!/usr/bin/env python3
"""Build every page of balagerhub.com (version 9, Hiwot's design, live since 29 Dec 2026).

Sources: v9/src/shell.html (header, footer, pop-ups), v9/src/calc.html (the rate
calculator), v9/src/membership.html (the one membership block), v9/src/pages/*.html (page bodies), pages/news.md (news) and
pages/selam-faq.md (Selam). Look and code: v9/v9.css over v9/base.css, v9/app.js,
v9/site.js, v9/v9.js. Then run:  python3 tools/build_pages.py
It writes the pages at the site root and news/, stamps the css and js with a
version, turns the old /v2/ and /v9/ addresses into redirects, and rebuilds
news.json and Selam's knowledge base (kb.json).

The design before this (style.css, v2/v2.css, v2/v2.js, pages/*.main.html)
is no longer used by any page. v2/media/ still is (video and sharing picture).
"""
import datetime, hashlib, html, json, pathlib, re, subprocess, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
SITE = "https://balagerhub.com"
V9 = ROOT / "v9"
subprocess.run([sys.executable, str(ROOT / "tools/build_kb.py")], check=True)  # news.json and kb.json
SRC = V9 / "src"
ver = lambda p: hashlib.sha1((V9 / p).read_bytes()).hexdigest()[:8]
esc = html.escape
nice = lambda d: f"{int(d[8:])} {datetime.date.fromisoformat(d):%b %Y}"

def photo(name, small, big, alt, cls="", pos="50% 50%"):
    w = big.rsplit("-", 1)[1]
    return (f'<div class="n-pic {cls}"><img src="/v9/media/{big}.webp" srcset="/v9/media/{small}.webp {small.rsplit("-",1)[1]}w, /v9/media/{big}.webp {w}w" '
            f'sizes="(max-width:800px) 100vw, 60vw" alt="{esc(alt)}" style="object-position:{pos}"></div>')

CHECK = '<svg viewBox="0 0 14 14" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M2.5 7.5l3 3 6-7"/></svg>'
checklist = ('<div class="n-paper" role="img" aria-label="Example checklist: Fayda ID, power of attorney and Yellow Card done, buying a home still to do"><div><b>Your checklist</b><span>Example</span></div><ul>'
             + "".join(f'<li class="on"><i>{CHECK}</i>{t}</li>' for t in ("Fayda ID", "Power of attorney", "Yellow Card")) + "<li><i></i>Buying a home</li></ul></div>")
AVENUE = photo("avenue", "addis-avenue-800", "addis-avenue-1717", "Addis Ababa at night, with traffic along a wide avenue between tall buildings", "right")
STRIPS = ('<div class="n-strips">' + "".join(f'<div><img src="/v9/media/{f}.webp" alt="{a}"></div>' for f, a in (
    ("addis-buildings-900", "Office buildings in Addis Ababa at night"), ("addis-tower-786", "A lit tower in Addis Ababa at night"),
    ("addis-avenue-800", "Traffic on a wide avenue in Addis Ababa at night"))) + "</div>")

# slug: page title, description, heading, line under it, button, picture class, picture, jump links
P = {
 "rates": ("How many birr actually arrive? USD to ETB today · Balagerhub", "Today’s highest and lowest dollar to birr rate from licensed apps, banks and bureaus, after fees, and what the difference is worth.",
   "Best exchange rate today", "How many birr actually arrive? Today’s highest and lowest rate from licensed apps, banks and bureaus.", "", "graph", (SRC / "pages/rates_top.html").read_text(), []),
 "developers": ("Real estate developer ratings · Balagerhub ባላገር · Addis Ababa", "Independent ratings of Addis Ababa real estate developers for Ethiopians abroad: scores out of 100 from court records, licences, handover history and site visits, plus real buyer stories.",
   "Addis real estate developers, rated honestly", "Know the builder before you pay. Built from court records, licences, permits, handover history and our own site visits. Never paid for.", "", "tower", '<div class="n-tower"><img src="/v9/media/developers-tower.svg" alt="Drawing of an unfinished tower with a crane"></div>',
   [("#ratings", "Ratings"), ("#share", "Share your experience"), ("#stories", "Real stories"), ("#verify", "How we check")]),
 "services": ("Our services · Balagerhub ባላገር · home & family help, contract review and site visits in Ethiopia", "Independent help on the ground for Ethiopians abroad: property inspection in Addis Ababa, home and family services, contract review by a verified lawyer, and a form to request a service.",
   "Someone on the ground, on your side", "Independent people check before you pay. We take no commission from developers.", ("#request", "Request a service"), "photo", photo("x", "addis-intersection-800", "addis-intersection-1600", "A busy crossroads in Addis Ababa at night, seen from above", "left"),
   [("#home", "Home and family"), ("#visit", "Site visits"), ("#contract", "Contract review"), ("#membership", "Membership"), ("#plans", "Plans and prices")]),
 "guides": ("Guides · Balagerhub ባላገር · Fayda, Yellow Card, power of attorney, moving home", "Step-by-step guides for Ethiopians abroad: Fayda ID, Yellow Card, telebirr, power of attorney via Digital MoFA, Mesob one-stop centres, buying a home and the rules for moving home.",
   "Get things done back home, step by step", "Clear guides for paperwork, property and moving home: what to bring, where to go, and the mistakes to avoid.", "", "paper", checklist, []),
 "community": ("Community questions and membership · Balagerhub", "Ask Ethiopians abroad who have done it: sending money, buying property and paperwork at home. Share your experience and join Balagerhub.",
   "How did you do it?", "Ask people who have done it.", "", "photo", photo("x", "coffee-ceremony-800", "coffee-ceremony-1600", "A black jebena and small coffee cups on a wooden table, on fresh grass", "right", "60% 50%"),
   [("#ask", "Ask a question"), ("#tripwall", "Stories"), ("#share-story", "Share your story"), ("#membership", "Membership"), ("#inspector", "Recommend an inspector")]),
 "calendar": ("Ethiopian calendar and date converter · Balagerhub ባላገር · holidays and fasting", "Today's Ethiopian date, a two-way Ethiopian-Gregorian date converter, public holidays and Orthodox fasting seasons, so you can plan visits, calls and paperwork in Ethiopia.",
   'Holidays and fasting, at a glance', '<span lang="am">የኢትዮጵያ ዘመን አቆጣጠር</span>', "", "photo", AVENUE, [("#calendar", "Calendar"), ("#convert", "Change a date")]),
 "news": ("What’s new · checked news for Ethiopians abroad · Balagerhub", "Checked news for Ethiopians abroad: money, property, documents and travel, each with its source.",
   "What’s new", "Checked news for Ethiopians abroad.", "", "photo", STRIPS, []),
 "about": ("About Balagerhub ባላገር", "An independent platform for Ethiopians abroad. We never hold your money, and no developer can pay for a better score.",
   "Know the facts before you act", '<span lang="am">ከመወሰንዎ በፊት እውነታውን ይወቁ።</span>', "", "photo", AVENUE, []),
 "members": ("Members’ page · Balagerhub", "Sign in to your Balagerhub membership.", "Your members’ page", '<span lang="am">አባላት</span>', "", "plain", "", []),
 "privacy": ("Privacy · Balagerhub", "How Balagerhub handles your data: what we collect, why, and how to ask us to delete it.", "Privacy", "", "", "plain", "", []),
 "terms": ("Terms · Balagerhub", "The terms for using Balagerhub and for paid membership: price, renewal, how to cancel and refunds.", "Terms", "", "", "plain", "", []),
}
HOME = ("Property checks, birr rates and paperwork help in Ethiopia | Balagerhub", "Help for Ethiopians abroad: property inspection in Addis Ababa, developer ratings, birr rates and paperwork guides. Without flying home.")
HOMETAGS = """
<meta name="google-site-verification" content="olLrV1CHEme-ppr63GEc_M9mR3mOwHNJOxU_lqzfasc">
<script type="application/ld+json">{"@context": "https://schema.org", "@graph": [{"@type": "Organization", "@id": "https://balagerhub.com/#org", "name": "Balagerhub", "alternateName": ["ባላገር", "Balager"], "url": "https://balagerhub.com/", "logo": "https://balagerhub.com/icon-512.png", "slogan": "Know the facts before you act.", "sameAs": ["https://x.com/balagerhub"]}, {"@type": "WebSite", "@id": "https://balagerhub.com/#site", "name": "Balagerhub", "alternateName": "ባላገር", "url": "https://balagerhub.com/", "inLanguage": ["en", "am"], "publisher": {"@id": "https://balagerhub.com/#org"}}]}</script>"""
HERO = """<section class="n-hero" id="top"><picture><source media="(max-width:800px)" srcset="/v9/media/addis-night-1000.webp"><img src="/v9/media/addis-night-1920.webp" srcset="/v9/media/addis-night-1600.webp 1600w, /v9/media/addis-night-1920.webp 1920w" sizes="100vw" alt="Addis Ababa at night from above, with lit buildings and light trails along a wide avenue" fetchpriority="high"></picture>
<div class="n-wrap"><h1>Get things done in Ethiopia. Without flying home.</h1>
<p class="n-lead">We check developers, visit building sites and guide you through paperwork. Inspectors in Addis Ababa.</p>
<a class="n-btn" href="/services?want=visit#request">Check my building</a>
<p class="n-note">An inspector in Addis Ababa visits the site and sends you dated photos. We agree the price and timing with you before we start.</p></div></section>"""

def top(slug):
    _, _, h, sub, btn, kind, pic, jump = P[slug]
    marks = {"guides": "gtop", "developers": "dtop", "services": "stop"}  # app.js tells the pages apart by these
    out = f'<section class="n-top n-{kind}" id="{marks.get(slug, "top")}">{pic if kind == "photo" else ""}<div class="n-wrap"><div class="n-top-t"><h1>{h}</h1>'
    out += (f'<p class="n-lead">{sub}</p>' if sub else "") + (f'<a class="n-btn" href="{btn[0]}">{btn[1]}</a>' if btn else "") + "</div>"
    out += (pic if kind in ("graph", "tower", "paper") else "") + "</div></section>"
    if jump:
        out += '\n<nav class="n-jump" aria-label="On this page"><div class="n-wrap">' + "".join(f'<a href="{u}">{t}</a>' for u, t in jump) + "</div></nav>"
    return out

NEWS = json.loads((ROOT / "news.json").read_text())["items"]
TOPIC = lambda t: t
def media(x):
    """A news picture (our own, free licence or official press photo, with its credit) or the official YouTube/Facebook player. Nothing = a clean card."""
    if x.get("vid"):
        return f'<div class="n-vid"><iframe src="{esc(x["vid"])}" title="{esc(x["t"])}" loading="lazy" allowfullscreen allow="encrypted-media; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin"></iframe></div>'
    if x.get("img"):
        src, alt, credit = x["img"]
        assert (ROOT / src.lstrip("/")).is_file(), f"news picture not found: {src}"
        return f'<figure class="n-fig"><img src="{esc(src)}" alt="{esc(alt)}" loading="lazy"><figcaption>{esc(credit)}</figcaption></figure>'
    return ""
def card(x, h="h3"):
    src = x["src"] or ("Balagerhub guide" if x["u"].startswith("/") else re.sub(r"^https?://(www\.)?([^/]+).*", r"\2", x["u"]))
    ext = "" if x["u"].startswith("/") else ' target="_blank" rel="noopener"'
    return (f'<article class="n-item{" n-haspic" if x.get("img") or x.get("vid") else ""}" data-d="{x["d"]}" data-x="{x["x"] or ""}" data-t="{esc(x["tag"])}"><p class="n-meta"><span>{esc(x["tag"])}</span><time datetime="{x["d"]}">{nice(x["d"])}</time></p>{media(x)}'
            f'<{h}><a href="/news/{x["id"]}">{esc(x["t"])}</a></{h}><p class="n-txt">{esc(x["b"])}</p><p class="n-src">Source: <a href="{esc(x["u"])}"{ext}>{esc(src)}</a></p></article>')

def write(path, title, desc, slug, topx, body, dark=False):
    s = (SRC / "shell.html").read_text()
    url = "/" if path == "index.html" else "/" + path[:-5]
    theme = 'document.documentElement.dataset.lock="1"' if dark else 'try{if(localStorage.getItem("btheme9")==="dark")document.documentElement.dataset.theme="dark"}catch(e){}'
    calc = (SRC / "calc.html").read_text()
    body = body.replace("{{MEMBERSHIP}}", (SRC / "membership.html").read_text())  # the one membership block: home, services and community
    body = re.sub(r"\{\{CALC:(.*?)\}\}", lambda m: calc.replace("{{H}}", m[1]), body)
    for k, v in {"HTMLATTR": ' data-theme="dark"' if dark else "", "TITLEATTR": esc(title), "TITLE": title, "URL": SITE + url, "HOMETAGS": HOMETAGS if url == "/" else "", "ROBOTS": '<meta name="robots" content="noindex">\n' if slug == "members" else "", "DESC": esc(desc), "THEMEJS": theme, "SLUG": slug, "TOP": topx, "BODY": body}.items():
        s = s.replace("{{" + k + "}}", v)
    for f in ("base.css", "v9.css", "site.js", "app.js", "v9.js"):
        s = s.replace(f'"/v9/{f}"', f'"/v9/{f}?v={ver(f)}"')
    if slug in P:
        s = s.replace(f'<a href="/{slug}">', f'<a href="/{slug}" aria-current="page">', 1)
    left = re.findall(r"\{\{.*?\}\}", s)
    assert not left, left
    (ROOT / path).parent.mkdir(exist_ok=True)
    (ROOT / path).write_text(s)

body = lambda n: (SRC / f"pages/{n}.html").read_text()
write("index.html", *HOME, "home", HERO, body("home").replace("{{NEWS3}}", "".join(card(x) for x in NEWS[:3])))
tags = list(dict.fromkeys(x["tag"] for x in NEWS))
news = ('<section class="n-sec"><div class="n-wrap"><div class="n-seg n-filter" id="nfilter" role="group" aria-label="Topic">' + "".join(f'<button type="button" aria-pressed="{str(t == "All").lower()}" data-t="{esc(t)}">{esc(t)}</button>' for t in ["All", *tags])
        + '</div><div class="n-newsl" id="newsl">' + "".join(card(x, "h2") for x in NEWS) + '</div><p class="n-small">We check every item against an official or reliable source. <a href="mailto:hello@balagerhub.com?subject=News%20tip">Send us a news tip</a></p></div></section>')
for slug, (title, desc, *_) in P.items():
    b = news if slug == "news" else body(slug)
    write(f"{slug}.html", title, desc, slug, top(slug), b, dark=slug == "rates")
for old in (ROOT / "news").glob("*.html"):
    old.unlink()
for x in NEWS:
    t = f'<section class="n-top n-plain" id="top"><div class="n-wrap"><div class="n-top-t"><p class="n-meta">{esc(x["tag"])} · {nice(x["d"])}</p><h1 class="n-h1s">{esc(x["t"])}</h1></div></div></section>'
    ext = "" if x["u"].startswith("/") else ' target="_blank" rel="noopener"'
    lab = f'Read it at {esc(x["src"])}' if x["src"] else ("Open the guide" if x["u"].startswith("/") else "Open the official source")
    b = f'<section class="n-sec"><div class="n-wrap n-read n-item" data-d="{x["d"]}" data-x="{x["x"] or ""}">{media(x)}<p class="n-big">{esc(x["b"])}</p><p class="n-acts"><a class="n-btn" href="{esc(x["u"])}"{ext}>{lab}</a><a href="/news">All news</a></p><p class="n-small">We check every item against an official or reliable source.</p></div></section>'
    write(f'news/{x["id"]}.html', esc(x["t"]) + " · Balagerhub", x["b"][:155], "newsitem", t, b)

# old preview addresses (/v2/... and /v9/...) go to the same page at the root
def redirect(path, to):
    path.parent.mkdir(exist_ok=True)
    path.write_text(f'''<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8">
<title>Balagerhub</title>
<meta name="robots" content="noindex">
<link rel="canonical" href="{SITE}{to}">
<meta http-equiv="refresh" content="0; url={to}">
<script>location.replace("{to}"+location.search+location.hash)</script>
</head><body><a href="{to}">Balagerhub</a></body></html>
''')
for slug in ["index", *P]:
    to = "/" if slug == "index" else "/" + slug
    redirect(V9 / f"{slug}.html", to)
    if slug not in ("news", "about"):
        redirect(ROOT / "v2" / f"{slug}.html", to)
for x in NEWS:
    redirect(V9 / "news" / f"{x['id']}.html", f"/news/{x['id']}")

urls = ["/", "/rates", "/developers", "/guides", "/calendar", "/services", "/community", "/news", "/about", "/privacy", "/terms"] + [f"/news/{x['id']}" for x in NEWS]
(ROOT / "sitemap.xml").write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + "".join(f"  <url><loc>{SITE}{u}</loc></url>\n" for u in urls) + "</urlset>\n")
print("built", len(P) + 1 + len(NEWS), "pages")
