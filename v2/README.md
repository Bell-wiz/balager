# Balager homepage v2 (draft)

A redesign of the homepage built in its own folder. The live site (`/index.html`, `style.css`, `app.js`) is not changed.
It uses the live `app.js` and `style.css`, so the rate table, hero calculator, Selam, Simple mode, What's new, the Q&A form and the member form all work exactly as they do on the live page.

## What it answers (designer feedback, 8 Dec 2026)
- **Where do my eyes land?** One headline, one button ("Compare today's rates"), and the birr calculator as the single focal point. The same pattern Wise, Remitly and Monito use: amount in, amount received out.
- **Laundry list.** Ten homepage sections became six: hero, three doors (money, property, paperwork), video and three steps, rates, three numbers, ask and join. The ticker and the duplicated service and guide cards were removed; the long rate notes are folded into "Where these rates come from".
- **Text heavy, no images.** Each door has an illustration and one sentence. Replace the illustrations with real photos when we have them (our own photos of families, inspectors on site and Addis homes will beat stock photos).
- **No video.** A 16:9 video slot sits next to "How Balager helps". Put a YouTube video id in `data-youtube` on `#vvideo` and the play button plays it.
- **Dark background.** Light by default. The moon button switches to dark and remembers the choice.

## What we borrowed from similar sites
- Remitly, Wise: the calculator is the hero; three or four numbered steps with icons; trust points as short ticks, not paragraphs.
- Monito: results ranked by amount received, provider scores, sources shown under each number.
- All three keep long text (FAQ, rules) further down or folded away.

## Going live
Merging this folder to `main` publishes it at balagerhub.com/v2/ (marked noindex) without touching the homepage. Switching the homepage over is a separate step, only when Bell says so.
