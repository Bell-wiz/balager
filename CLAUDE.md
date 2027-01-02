# Guide for Claude: working on balagerhub.com

Balagerhub (ባላገር) is an independent site for Ethiopians abroad: birr rates, developer ratings, paperwork guides and services on the ground. Bell owns the site and Hiwot designed it. The people asking for changes are often not programmers, so explain things in plain words, without code or jargon.

## Keep it simple for the person

Hiwot looks after the website: its look, words, pictures and pages. She can change and publish all of it herself, without Bell's approval. Bell helps with the code. Neither should have to think about GitHub.

1. They say what they want in their own words. Do all the technical work yourself, and don't mention branches, pull requests, merging or file names unless they ask.
2. Show a picture of the result, say in a sentence or two what visitors will see, and ask one question: **"Shall I publish it?"**
3. When they say yes ("publish", "go", "እሺ"), publish it yourself. If their first message already said to publish, don't ask again.
4. Check that it is on the live site, then tell them it's live, with the link.

Answer in the language they write in. If a small detail is unclear, pick the sensible choice and say which one you picked, because it can be changed in a minute.

## How a change goes live (for Claude)

- **Anything merged to `main` is on the live site within minutes.** There is no staging site.
- Make each change on its own branch from the latest `main` and open a pull request. Publishing means merging that pull request, once the person has said yes. If `main` has moved on, bring it in, rebuild and check again first.
- Leave other open pull requests alone, unless they are this person's own and they ask for them.
- To undo a live change, open a pull request that reverts it and publish it the same way.
- The worker (see below) updates itself when its code reaches `main`, so nothing waits for Bell. Most changes to look, words and pages don't need it.

## Where things are

| To change | Edit |
| --- | --- |
| Text on a page | `v9/src/pages/<page>.html` |
| Top of the homepage; every page's title, heading, top picture and jump links | `HERO`, `HOME` and `P` in `tools/build_pages.py` |
| Header, footer, pop-ups | `v9/src/shell.html` |
| Rate calculator box | `v9/src/calc.html` |
| News | `pages/news.md` (format at the top of the file) |
| Selam's checked answers | `pages/selam-faq.md` |
| Colours, spacing, look | `v9/v9.css` (it sits on top of `v9/base.css`) |
| Behaviour | `v9/site.js`, `v9/app.js` (rates, Selam, forms), `v9/v9.js` |
| Pictures | `v9/media/` (use `.webp`, and keep files small). To replace a picture, save it under a new name, because returning visitors first see their saved copy of the old one |
| Fonts | `v9/fonts/` (the site's own copies; the list is at the top of `v9/v9.css`) |

**After every change run `python3 tools/build_pages.py`** and commit everything it writes. It needs only Python.

These are written by a program, so never edit them by hand: the `.html` files at the root and in `news/`, `v9/*.html`, `v2/*.html`, `news.json`, `kb.json`, and `sitemap.xml`.

These belong to the old design and no page uses them: `style.css`, `v2/v2.css`, `v2/v2.js`, `pages/*.main.html`. `v2/media/` is still used.

If you rename a css or js file, or add one that every page loads, update `SHELL` in `sw.js` and raise the number in `CACHE`.

## Check before opening the pull request

1. Run the build, then look at the site with `npx serve .` (it handles addresses like `/rates`).
2. Look at each changed page on a computer and a phone width, in light and dark. The rates page is always dark.
3. After changing a form or `counter/`, run `node --no-warnings counter/test-membership.mjs` and `node --no-warnings counter/test-stories.mjs` (and `counter/test-opening.mjs`). Don't send test entries through the live site's forms: they reach real people.

## Rules for the site

These are the owner's decisions. If a request goes against one, say so and suggest checking with Bell first. Everything else can go ahead without asking Bell.

**Rates**
- Visitors see only the highest rate, the lowest rate, the difference and the National Bank rate. **Never show which app, bank or bureau gives a rate**, on any page, in the ticker, in news, in Selam's answers or in any file here. The full list is for members.
- This repository is public. A name hidden with css or left in a script is still published.

**Membership**
- Never call membership "free", and don't change the price, the refund terms or the payment links unless Bell asks.
- `PAID.open` in `v9/site.js` keeps payments on. Don't change it. Text inside `data-pay="open"` shows while payments are open, `data-pay="closed"` if they are ever closed again, and `data-pay="app"` in the Android app, so edit them together.
- Bank and bureau rates go straight to the worker from `tools/bank_rates.py`. Never write a rate with its bank or app name into this repository.

**Services**
- Taking requests now: site visits (property inspection), property and home, contract review, provider reviews.
- Coming later: arrival services, family care, bereavement support.
- When one changes, change it everywhere: `v9/src/pages/home.html`, `v9/src/pages/services.html`, `v9/app.js` and `pages/selam-faq.md`.

**Facts and trust**
- Publish only what has been checked against an official or reliable source, and link the source. Never invent a review, a story, a score, a number or a deadline.
- Developers can't pay for a better score. Balagerhub never holds customers' money and takes no commission from developers. Don't write anything that suggests otherwise.
- Shared stories appear only after they are approved in the admin pages. Don't add them to the page by hand.

**Words and look**
- The name is "Balagerhub", and the tagline is "Know the facts before you act." / «ከመወሰንዎ በፊት እውነታውን ይወቁ።»
- Write short, plain English. Mark Amharic text with `lang="am"`. Ask a native speaker to check new Amharic, Tigrinya or Afaan Oromoo.
- Keep to the current design: its colours, fonts and button styles are already in `v9/v9.css`.

**Forms**
- Each form has a hidden trap field for spam robots. Keep it `display:none`, and never name the input `website`, or browsers fill it in and real messages are lost.

## The worker (`counter/worker.js`)

Sign-ups, forms, payments, email, rates and Selam run on a separate Cloudflare worker, `balager-counter`. When a change to `counter/` reaches `main`, Cloudflare runs every `counter/test-*.mjs` and then deploys the worker by itself, in a minute or two. Nobody pastes code into Cloudflare.

- It handles members' details and payments, so be careful: run every `counter/test-*.mjs` first, change `WORKER_VERSION`, and say in plain words what will be different.
- A page and the worker don't go live at the same moment. Make the page cope with the old worker, or publish the worker change first.
- After publishing, check that "Workers Builds: balager-counter" on the commit passed. If it failed, the old worker is still running: fix it or revert.
- Don't rename or remove anything in `counter/wrangler.jsonc`. It connects the worker to its database, storage and timers.
- New passwords or keys are added by Bell in Cloudflare, never in this repository.

## Keep private things out

The code, pull requests and comments are all public. Never put in passwords, keys, admin addresses, members' names or emails, or unannounced plans.
