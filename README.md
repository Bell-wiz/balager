# Balager (ባላገር)

Independent hub for Ethiopians abroad: forex and remittance rates, real estate developer scorecards, and moving-home guides.

Live at https://balagerhub.com (GitHub Pages). Bureau rates load daily from https://forex.mabellesystems.com/rates.json.

## Changing the site

Page text is in `v9/src/pages/`, the header, footer and pop-ups in `v9/src/shell.html`, news in `pages/news.md`, Selam's answers in `pages/selam-faq.md`. Styles are `v9/base.css` and `v9/v9.css`; scripts are `v9/site.js`, `v9/app.js` and `v9/v9.js`. After a change run `python3 tools/build_pages.py` and commit what it writes. Don't edit the `.html` files at the root by hand.

The design used until 29 December 2026 (`style.css`, `app.js`, `v2/*.css`, `v2/*.js`, `pages/*.main.html`) is kept for now but no page uses it.
