# Balager v2 (now the live site)

**16 Dec 2026: this redesign is the live site at the root (balagerhub.com).** The home page is `/index.html`, page bodies are in `pages/*.main.html` (including `rates`, `community`, `privacy`), and `python3 tools/build_pages.py` builds every page. This folder keeps the shared `v2.css`, `v2.js`, `media/` and the set-aside `voice.js`; the `v2/*.html` files are only redirects from the old preview addresses. The notes below are the history of the preview.

A redesign of the whole site built in its own folder: home, Guides, Developers, Services and Privacy. The live site (`/index.html`, `style.css`, `app.js`) is not changed.
It uses the live `app.js` and `style.css`, so the rate table, hero calculator, Selam, Simple mode, What's new, the Q&A form and the member form all work exactly as they do on the live page.

## What it answers (designer feedback, 8 Dec 2026)
- **Where do my eyes land?** One headline, one button ("Compare today's rates"), and the birr calculator as the single focal point. The same pattern Wise, Remitly and Monito use: amount in, amount received out.
- **Laundry list.** Ten homepage sections became six: hero, three doors (money, property, paperwork), video and three steps, rates, three numbers, ask and join. The ticker and the duplicated service and guide cards were removed; the long rate notes are folded into "Where these rates come from".
- **Text heavy, no images.** Each door has an illustration and one sentence. Replace the illustrations with real photos when we have them (our own photos of families, inspectors on site and Addis homes will beat stock photos).
- **No video.** The intro video (`v2/media/intro.mp4`, 1:20, 5.5 MB, poster `intro.jpg`) plays next to "How Balager helps". It is served from the site itself; to use YouTube instead, clear `data-src` and put the video id in `data-youtube` on `#vvideo`.
- **Dark background.** Light by default. The moon button switches to dark and remembers the choice.

## What we borrowed from similar sites
- Remitly, Wise: the calculator is the hero; three or four numbered steps with icons; trust points as short ticks, not paragraphs.
- Monito: results ranked by amount received, provider scores, sources shown under each number.
- All three keep long text (FAQ, rules) further down or folded away.

## How the pages are made
- `v2/index.html` is the home page and holds the v2 header and footer. The menu matches the live site: Exchange rates, Buying property, Our services, Guides, Community.
- `v2/rates.html` and `v2/community.html` exist only in v2 (bodies in `v2/pages/`): on the live site the rate table, questions and membership sit on the long homepage.
- All other v2 pages are built by `python3 tools/build_v2.py` from the same page bodies the live site uses (`pages/*.main.html`, `privacy.html`), so the content never drifts. Run it after `tools/build_pages.py` whenever a page body changes.
- `v2/v2.js` keeps every link inside v2, points the shared data files at the site root, and runs the light/dark switch and the video.
- Inner pages: on the light theme the live site's dark sections turn light (see the end of `v2.css`); the dark theme keeps the live look.

## Going live
Merging this folder to `main` publishes it at balagerhub.com/v2/ (marked noindex) without touching the live pages. Switching the live site over is a separate step, only when Bell says so.

## Search (SEO) at the switch
Every v2 page already carries its own title, description, share picture (`v2/media/og.png`, 1200x630) and Organization/WebSite data, set by `tools/seo.py`. When v2 moves to the site root: remove `<meta name="robots" content="noindex">`, change the canonical and `og:url` addresses from `/v2/...` to the root addresses, add `/rates` and `/community` to `sitemap.xml`, and redirect old links (`/#money` and so on) to the new pages.
