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
PAGES = {
    "guides": "Guides · ባላገር Balager",
    "developers": "Real estate developer ratings · ባላገር Balager",
    "services": "Our services · ባላገር Balager",
    "privacy": "Privacy · ባላገር Balager",
    # pages that exist only in v2; their bodies are in v2/pages/
    "rates": "Exchange rates · how many birr arrive · ባላገር Balager",
    "community": "Community questions and membership · ባላገር Balager",
}

def v2links(html):
    """Point links at the v2 pages instead of the live ones."""
    html = re.sub(r'href="/(developers|guides|services)(?=[#"])', r'href="/v2/\1', html)
    html = re.sub(r'href="/v2/(rates|community)\.html', r'href="/v2/\1', html)
    html = re.sub(r'href="/?privacy(\.html)?"', 'href="/v2/privacy"', html)
    html = html.replace('href="/#', 'href="#')  # v2.js sends these to the right v2 page
    return html

def guides_v2_only(body):
    """Mesob guide: on v2 only until Bell approves it for the live site.
    Its section is v2/pages/guides.mesob.html; to go live, move it into
    pages/guides.main.html (with the jump button and link card) and delete
    this function."""
    mesob = (V2 / "pages" / "guides.mesob.html").read_text()
    body = body.replace('<section class="band" id="remains">', mesob + '<section class="band" id="remains">', 1)
    body = body.replace('<a class="btn ghost" href="#remains">', '<a class="btn ghost" href="#mesob">Mesob one-stop centres</a><a class="btn ghost" href="#remains">', 1)
    card = ('<a class="rule glink" href="https://mesobcenter.et/" target="_blank" rel="noopener"><h3>Mesob one-stop centres</h3>'
            '<p>Government services, required documents, fees and processing times in one place.</p><span class="small">mesobcenter.et ↗</span></a>\n')
    body = body.replace('<a class="rule glink" href="https://ethiopianembassy.org/duty-free-notes/"', card + '<a class="rule glink" href="https://ethiopianembassy.org/duty-free-notes/"', 1)
    assert body.count('id="mesob"') == 1 and body.count('mesobcenter.et ↗') == 1
    return body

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
for name in ("v2.css", "v2.js"):
    v = hashlib.sha1((V2 / name).read_bytes()).hexdigest()[:8]
    home = re.sub(rf'/v2/{re.escape(name)}(\?v=\w+)?"', f'/v2/{name}?v={v}"', home)
(V2 / "index.html").write_text(home)

head = home[: home.index("<main>")]
tail = home[home.index('<footer class="v-foot"'):]
for slug, title in PAGES.items():
    if slug == "privacy":
        src = (ROOT / "privacy.html").read_text()
        body = src[src.index("<main>") + 6: src.index("</main>")]
        body = re.sub(r'<a class="top" href="/">.*?</a>\n?', "", body, count=1)
        body = f'<section class="v-band v-doc"><div class="wrap">\n{body}</div></section>\n'
    elif (V2 / "pages" / f"{slug}.main.html").exists():
        body = (V2 / "pages" / f"{slug}.main.html").read_text()
    else:
        body = (ROOT / "pages" / f"{slug}.main.html").read_text()
    if slug == "guides":
        body = guides_v2_only(body)
    h = re.sub(r"<title>.*?</title>", f"<title>{title}</title>", head, count=1)
    h = h.replace('<a class="brand" href="#top"', '<a class="brand" href="/v2/"')
    h = h.replace("<body>", f'<body class="v-page v-{slug}">', 1)
    (V2 / f"{slug}.html").write_text(h + "<main>\n" + v2links(body) + "</main>\n\n" + tail)
    print("built v2/" + slug + ".html")
