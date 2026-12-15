#!/usr/bin/env python3
"""Build the v2 (redesign) pages in v2/ from v2/index.html and the same page
bodies the live site uses (pages/*.main.html, privacy.html).

Edit the v2 header and footer in v2/index.html, then run:
    python3 tools/build_v2.py
The live pages are not touched. Run it after tools/build_pages.py whenever a
page body changes, so v2 shows the same content.
"""
import pathlib, re

ROOT = pathlib.Path(__file__).resolve().parent.parent
V2 = ROOT / "v2"
import sys
sys.path.insert(0, str(ROOT / "tools"))
import seo
# title and search/share description of each page (the home page's are in v2/index.html)
PAGES = {
    "guides": ("Guides for Ethiopians abroad: Fayda, Yellow Card, power of attorney · Balagerhub",
               "Step-by-step guides for Ethiopians abroad: Fayda ID, Yellow Card, telebirr, power of attorney via Digital MoFA, Mesob one-stop centres, buying a home and the rules for moving home."),
    "developers": ("Addis Ababa real estate developer ratings · Balagerhub",
                   "Independent ratings of Addis Ababa real estate developers for Ethiopians abroad: scores out of 100 from court records, licences, handover history and site visits, plus real buyer stories."),
    "services": ("Contract review and site visits in Ethiopia · Balagerhub",
                 "Independent help on the ground for Ethiopians abroad: contract review by a verified lawyer, site verification visits by an inspector, and Balagerhub plans and prices."),
    "privacy": ("Privacy · Balagerhub",
                "How Balagerhub handles your data: what we collect, why, and how to ask us to delete it."),
    # pages that exist only in v2; their bodies are in v2/pages/
    "rates": ("USD to ETB today: how many birr arrive with each app and bank · Balagerhub",
              "Compare today's dollar to birr rates from remittance apps and Ethiopian banks, after fees: see which one puts the most birr in your family's hands."),
    "community": ("Community questions and membership · Balagerhub",
                  "Ask Ethiopians abroad who have done it: sending money, buying property and paperwork at home. Share your experience and join Balagerhub."),
}

def v2links(html):
    """Point links at the v2 pages instead of the live ones."""
    html = re.sub(r'href="/(developers|guides|services)(?=[#"])', r'href="/v2/\1', html)
    html = re.sub(r'href="/v2/(rates|community)\.html', r'href="/v2/\1', html)
    html = re.sub(r'href="/?privacy(\.html)?"', 'href="/v2/privacy"', html)
    html = html.replace('href="/#', 'href="#')  # v2.js sends these to the right v2 page
    return html

# v2.js keeps the same "which section lives on which page" map as app.js
app = (ROOT / "app.js").read_text()
pageof = re.search(r"const PAGEOF=\{.*?\};", app).group(0)
js = V2 / "v2.js"
js.write_text(re.sub(r"const PAGEOF=\{.*?\};", lambda m: pageof, js.read_text(), count=1))

# the shared stylesheet and script carry the live site's cache version
live = (ROOT / "index.html").read_text()
home = (V2 / "index.html").read_text()
for pat in (r'/style\.css\?v=\w+', r'/app\.js\?v=\w+'):
    home = re.sub(pat, re.search(pat.replace("/", "", 1), live).group(0).join(["/", ""]), home)
home = v2links(home)
# v2's own files get a version too, so phones don't keep an old copy
import hashlib
for name in ("v2.css", "v2.js", "voice.js"):
    v = hashlib.sha1((V2 / name).read_bytes()).hexdigest()[:8]
    home = re.sub(rf'/v2/{re.escape(name)}(\?v=\w+)?"', f'/v2/{name}?v={v}"', home)
(V2 / "index.html").write_text(home)

head = home[: home.index("<main>")]
tail = home[home.index('<footer class="v-foot"'):]
for slug, (title, desc) in PAGES.items():
    if slug == "privacy":
        src = (ROOT / "privacy.html").read_text()
        body = src[src.index("<main>") + 6: src.index("</main>")]
        body = re.sub(r'<a class="top" href="/">.*?</a>\n?', "", body, count=1)
        body = f'<section class="v-band v-doc"><div class="wrap">\n{body}</div></section>\n'
    elif (V2 / "pages" / f"{slug}.main.html").exists():
        body = (V2 / "pages" / f"{slug}.main.html").read_text()
    else:
        body = (ROOT / "pages" / f"{slug}.main.html").read_text()
    h = seo.page(head, f"{seo.SITE}/v2/{slug}", title, desc)
    h = h.replace('<a class="brand" href="#top"', '<a class="brand" href="/v2/"')
    h = h.replace("<body>", f'<body class="v-page v-{slug}">', 1)
    (V2 / f"{slug}.html").write_text(h + "<main>\n" + v2links(body) + "</main>\n\n" + tail)
    print("built v2/" + slug + ".html")
