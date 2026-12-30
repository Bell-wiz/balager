# Guide for Claude: working on balagerhub.com

Balagerhub (ባላገር) is an independent site for Ethiopians abroad: birr rates, developer ratings, paperwork guides and services on the ground. Bell owns the site and Hiwot designed it. The people asking for changes are often not programmers, so explain things in plain words, without code or jargon.

## How a change goes live

- **Anything merged to `main` is on the live site within minutes.** There is no staging site.
- Make each change on its own branch, starting from the latest `main`, and open a pull request. Say in plain words what a visitor will see, with a screenshot if the look changes.
- **Bell and Hiwot can each publish website changes themselves. Hiwot does not need Bell's approval.** When the person you are working with says to publish, merge the pull request made for their request. Don't tell them to wait for the other person.
- If they haven't said to publish yet, show them the change and ask them, not someone else.
- Only one thing waits for Bell: updating the worker (see below), which only Bell can do.
- Leave other open pull requests alone: don't merge, close or push to them.
- To undo a live change, open a pull request that reverts it.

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
| Pictures | `v9/media/` (use `.webp`, and keep files small) |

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

Sign-ups, forms, email, rates and Selam run on a separate Cloudflare worker. **Merging does not update it**: Bell pastes the file into Cloudflare by hand. If a request needs a worker change, say so in the pull request, and don't merge a page that depends on it until Bell has updated the worker. After that, the page can be published without any further approval. Where you can, put page changes that don't need the worker in their own pull request, so they can go live right away.

## Keep private things out

The code, pull requests and comments are all public. Never put in passwords, keys, admin addresses, members' names or emails, or unannounced plans.
