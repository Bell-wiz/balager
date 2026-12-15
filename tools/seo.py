"""Search and sharing tags shared by build_pages.py and build_v2.py.

The home page (index.html, v2/index.html) holds the full set of tags;
page(head, ...) copies them onto another page with that page's own address,
title and description, so Google, WhatsApp, Facebook and X show the right
words and picture for every page.
"""
import html, re

SITE = "https://balagerhub.com"

def _attr(s):
    return html.escape(s, quote=True)

def page(head, url, title, desc):
    t, d, u = _attr(title), _attr(desc), _attr(url)
    subs = [
        (r"<title>.*?</title>", f"<title>{html.escape(title, quote=False)}</title>"),
        (r'<meta name="description" content="[^"]*">', f'<meta name="description" content="{d}">'),
        (r'<link rel="canonical" href="[^"]*">', f'<link rel="canonical" href="{u}">'),
        (r'<meta property="og:title" content="[^"]*">', f'<meta property="og:title" content="{t}">'),
        (r'<meta property="og:description" content="[^"]*">', f'<meta property="og:description" content="{d}">'),
        (r'<meta property="og:url" content="[^"]*">', f'<meta property="og:url" content="{u}">'),
    ]
    for pat, new in subs:
        head = re.sub(pat, lambda m: new, head, count=1, flags=re.S)
    return head
