#!/usr/bin/env python3
"""Build the extra pages from index.html, so the header, footer, Selam and
scripts stay identical on every page.

Edit the shared parts in index.html, the page bodies in pages/*.main.html,
then run:  python3 tools/build_pages.py
It also stamps style.css / app.js with a version so browsers fetch new copies.
"""
import hashlib, pathlib, re

ROOT = pathlib.Path(__file__).resolve().parent.parent
PAGES = {
    "guides": {
        "title": "Guides · ባላገር Balager · Fayda, Yellow Card, power of attorney, moving home",
        "desc": "Step-by-step guides for Ethiopians abroad: Fayda ID, Yellow Card, telebirr, power of attorney via Digital MoFA, Mesob one-stop centres, buying a home and the rules for moving home.",
    },
    "developers": {
        "title": "Real estate developer ratings · ባላገር Balager · Addis Ababa",
        "desc": "Independent ratings of Addis Ababa real estate developers for Ethiopians abroad: scores out of 100 from court records, licences, handover history and site visits, plus real buyer stories.",
    },
    "services": {
        "title": "Our services · ባላገር Balager · contract review and site visits in Ethiopia",
        "desc": "Independent help on the ground for Ethiopians abroad: contract review by a verified lawyer, site verification visits by an inspector, and Balager plans and prices.",
    },
}

def ver(name):
    return hashlib.sha1((ROOT / name).read_bytes()).hexdigest()[:8]

def stamp(html):
    html = re.sub(r'href="style\.css(\?v=\w+)?"', f'href="style.css?v={ver("style.css")}"', html)
    return re.sub(r'src="app\.js(\?v=\w+)?"', f'src="app.js?v={ver("app.js")}"', html)

home = stamp((ROOT / "index.html").read_text())
(ROOT / "index.html").write_text(home)

head = home[: home.index('<section class="hero" id="top">')]
tail = home[home.index('<footer class="band"'):]

for slug, meta in PAGES.items():
    body = (ROOT / "pages" / f"{slug}.main.html").read_text()
    h = re.sub(r"<title>.*?</title>", f"<title>{meta['title']}</title>", head, count=1)
    h = re.sub(r'<meta name="description" content=".*?">',
               f'<meta name="description" content="{meta["desc"]}">\n<link rel="canonical" href="https://balagerhub.com/{slug}">', h, count=1)
    (ROOT / f"{slug}.html").write_text(h + "<main>\n" + body + "</main>\n\n" + tail)
    print("built", slug + ".html")

# Selam's knowledge base is rebuilt from the same content
import subprocess, sys
subprocess.run([sys.executable, str(ROOT / "tools/build_kb.py")], check=True)
