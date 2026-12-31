# Livish app 2.0 settings (branch `v2`, folder `v2/`)

Only the new app reads this. The app in the stores reads branch `main`: never change `main` for the new app.

Live address: `https://raw.githubusercontent.com/madelalsanea-a11y/livish-app-config/v2/v2/app.json`
(GitHub keeps a copy for about 5 minutes, so a change shows after up to 5 minutes and the next opening or pull-to-refresh.)

Rules
- Raise `revision` by 1 on every save. Keep `schema: 1`.
- The app refuses a file that is not valid JSON, has no home sections or fewer than 3 tabs, and stays on the last good one.
- Unknown section types or links are ignored, never an error.
- Texts and pictures: one text for both languages, or `{"ar": "...", "en": "..."}`.
- Pictures: https links on the store's file server, without `?width=`. The app asks for the right size.
- `collection` is the number at the end of the collection id. `product` too.
- Any section or item can carry: `off: true` (hidden), `from` / `to` (Kuwait time, `2027-01-05T09:00`), `minBuild` / `maxBuild`.
- Every section and item has a unique, stable `id`.

`screens.home.sections` (order = order on the page), `screens.categories.sections`, or any new `screens.<name>` with `title` and `sections`.

| type | fields |
| --- | --- |
| `slider` | `items[] {id,title,image,link}`, `seconds` (0 = no auto-play), `ratio` (width/height, default 2.276) |
| `banner` | `title, image, link`, `ratio` (default 2.34) |
| `banners` | sideways strip: `items[]` as slider, `width` (points on screen), `ratio` |
| `tiles` | categories: `items[] {id,title,image,link}`; `grid: true` + `columns` for a grid, otherwise two sliding lines. Pictures are square |
| `products` | `title, sub, count` and either `collection` or `products: ["id", ...]`. Sold-out products are left out |
| `sets` | big cards: `collection, title, sub, count` |
| `heading` `text` `html` `button` `points` `space` | `title,sub` / `text` / `html` / `title,link` / none / `height` |

Links: `{"collection":"659978518601"}`, `{"product":"123"}`, `{"brand":"أنوا"}`, `{"search":"..."}`, `{"screen":"brands|vee|wishlist|<own page>"}`, `{"tab":"cart"}`, `{"web":"https://..."}` (inside the app), `{"url":"https://..."}` (outside the app).

Not for a dashboard: `features`, `links`, `theme`, `tabs`, `engine.js`.

`features.siteHome`: the app's home follows the website's home page (Shopify theme editor). While the site sends nothing, `screens.home.sections` is shown.
- `on`: true/false. `ar` / `en`: the home page addresses. `minutes`: how often it is read again.
- `pages`: a website page, or `collections/x`, to a collection; `"web"` opens it as a web page.
- `sets`: collections drawn as big cards. `hide`: ids of website sections to leave out.
- `add`: app-only parts, `{"after": "tiles", "section": {...}}`.

## Pop-up counts (same as the website)
- `addedPopup.count` 4: cards after the first add of a visit, always an even number.
- `checkoutPopup.offers` 3 (15% offers in one row) and `more` 7 ("often bought").
  `onBag` true: a tap on the bag opens it once per visit; false: only the payment button does.
- `cartRelated.count` 4: the row inside the bag.
