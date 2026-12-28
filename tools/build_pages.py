#!/usr/bin/env python3
"""Build every page of balagerhub.com from index.html, so the header, footer,
Selam and scripts stay identical on every page.

Edit the shared header and footer in index.html (the home page), the page
bodies in pages/*.main.html, then run:  python3 tools/build_pages.py
It also stamps style.css, app.js, v2/v2.css and v2/v2.js with a version so
browsers (and phones) fetch new copies, writes the old /v2/ addresses as
redirects to the new ones, and rebuilds Selam's knowledge base (kb.json).

Since 16 Dec 2026 the site root is the redesign that was previewed at /v2/.
Its stylesheet, script and media still live in v2/ (v2/v2.css, v2/v2.js,
v2/media/); v2/voice.js (Selam's voice, set aside for now) is not loaded.
"""
import hashlib, pathlib, re, sys
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import seo

ROOT = pathlib.Path(__file__).resolve().parent.parent
# title and search/share description of each page (the home page's are in index.html)
PAGES = {
    "guides": ("Guides · Balagerhub ባላገር · Fayda, Yellow Card, power of attorney, moving home",
               "Step-by-step guides for Ethiopians abroad: Fayda ID, Yellow Card, telebirr, power of attorney via Digital MoFA, Mesob one-stop centres, buying a home and the rules for moving home."),
    "developers": ("Real estate developer ratings · Balagerhub ባላገር · Addis Ababa",
                   "Independent ratings of Addis Ababa real estate developers for Ethiopians abroad: scores out of 100 from court records, licences, handover history and site visits, plus real buyer stories."),
    "services": ("Our services · Balagerhub ባላገር · home & family help, contract review and site visits in Ethiopia",
                 "Independent help on the ground for Ethiopians abroad: home and family services (property care, arrival help), contract review by a verified lawyer, site verification visits, and a form to request a service."),
    "rates": ("USD to ETB today: highest and lowest birr rate · Balagerhub",
              "Today's highest and lowest dollar to birr rate after fees, the National Bank of Ethiopia rate, and what the difference is worth on the amount you send."),
    "community": ("Community questions and membership · Balagerhub",
                  "Ask Ethiopians abroad who have done it: sending money, buying property and paperwork at home. Share your experience and join Balagerhub."),
    "calendar": ("Ethiopian calendar and date converter · Balagerhub ባላገር · holidays and fasting",
                 "Today's Ethiopian date, a two-way Ethiopian-Gregorian date converter, public holidays and Orthodox fasting seasons, so you can plan visits, calls and paperwork in Ethiopia."),
    "members": ("Members’ page · Balagerhub",
                "Sign in to your Balagerhub membership: the full rate list, members' notes and newsletter, rate alerts and your plan."),
    "terms": ("Terms · Balagerhub",
              "The terms for using Balagerhub and for paid membership: price, renewal, how to cancel and refunds."),
    "privacy": ("Privacy · Balagerhub",
                "How Balagerhub handles your data: what we collect, why, and how to ask us to delete it."),
}

def ver(name):
    return hashlib.sha1((ROOT / name).read_bytes()).hexdigest()[:8]

# v2.js keeps the same "which section lives on which page" map as app.js
app = (ROOT / "app.js").read_text()
pageof = re.search(r"const PAGEOF=\{.*?\};", app).group(0)
js = ROOT / "v2/v2.js"
js.write_text(re.sub(r"const PAGEOF=\{.*?\};", lambda m: pageof, js.read_text(), count=1))

home = (ROOT / "index.html").read_text()
for name in ("style.css", "app.js", "v2/v2.css", "v2/v2.js"):
    home = re.sub(rf'"/{re.escape(name)}(\?v=\w+)?"', f'"/{name}?v={ver(name)}"', home)
(ROOT / "index.html").write_text(home)

head = home[: home.index("<main>")]
tail = home[home.index('<footer class="v-foot"'):]
for slug, (title, desc) in PAGES.items():
    body = (ROOT / "pages" / f"{slug}.main.html").read_text()
    h = seo.page(head, f"{seo.SITE}/{slug}", title, desc)
    h = h.replace('<a class="brand" href="#top"', '<a class="brand" href="/"')
    h = h.replace("<body>", f'<body class="v-page v-{slug}">', 1)
    if slug == "members":  # a sign-in page: nothing for search engines
        h = h.replace("</title>", '</title>\n<meta name="robots" content="noindex">', 1)
    (ROOT / f"{slug}.html").write_text(h + "<main>\n" + body + "</main>\n\n" + tail)
    print("built", slug + ".html")

# old preview addresses (balagerhub.com/v2/...) go to the same page at the root
for slug in ["index", *PAGES]:
    to = "/" if slug == "index" else "/" + slug
    (ROOT / "v2" / f"{slug}.html").write_text(
        f'<!DOCTYPE html>\n<html lang="en"><head><meta charset="utf-8">\n'
        f'<title>Balagerhub</title>\n<meta name="robots" content="noindex">\n'
        f'<link rel="canonical" href="{seo.SITE}{to}">\n'
        f'<meta http-equiv="refresh" content="0; url={to}">\n'
        f'<script>location.replace("{to}"+location.search+location.hash)</script>\n'
        f'</head><body><a href="{to}">Balagerhub</a></body></html>\n')

# Selam's knowledge base is rebuilt from the same content
import subprocess
subprocess.run([sys.executable, str(ROOT / "tools/build_kb.py")], check=True)
