/* Livish app bridge. Runs inside a hidden page on www.livish.com and starts the SITE'S OWN
   recommendation engine (window.lvPk), so the app's pop-ups always follow the website.
   Nothing is written to the website's cart: the app passes its own cart in. */
(function () {
  if (window.lvApp) return;
  var A = (window.lvApp = { ready: null }), LANG = window.lvAppLang === 'en' ? 'en' : 'ar', ROOT = LANG === 'ar' ? '/ar/' : '/';
  window.Shopify = window.Shopify || {};
  Shopify.locale = LANG; Shopify.routes = { root: ROOT }; Shopify.theme = { role: 'main' };
  function txt(u) { return fetch(u, { credentials: 'same-origin' }).then(function (r) { if (!r.ok) throw new Error('http ' + r.status); return r.text(); }); }
  function script(u) { return new Promise(function (ok, no) { var s = document.createElement('script'); s.src = u; s.onload = ok; s.onerror = function () { no(new Error('script')); }; document.documentElement.appendChild(s); }); }
  /* the store answers 429 when busy: wait and ask again, twice */
  function calm(u, n) { return txt(u).catch(function (e) { if (!n) throw e; return new Promise(function (ok) { setTimeout(ok, n > 1 ? 2500 : 7000); }).then(function () { return calm(u, n - 1); }); }); }
  A.ready = calm(ROOT + 'cart', 2).then(function (h) {
    var m = h.match(/window\.lvPkCfg\s*=\s*(\{[\s\S]*?\});/), e = h.match(/src="([^"]*livish-pick-rules[^"]*\.js[^"]*)"/);
    if (!m || !e) throw new Error('engine not found');
    window.lvPkCfg = (new Function('return ' + m[1]))();
    /* the site's own one-read product list (snippets/livish-pop-early.liquid): fewer requests, faster cards */
    (h.match(/<script(?![^>]*\ssrc=)[^>]*>[\s\S]*?<\/script>/g) || []).forEach(function (t) { if (/lvEarly\s*=/.test(t)) { try { (0, eval)(t.replace(/^<script[^>]*>/, '').replace(/<\/script>$/, '')); } catch (x) { window.lvEarly = undefined; } } });
    A.early = !!window.lvEarly;
    return script(e[1].replace(/&amp;/g, '&'));
  }).then(function () { if (!window.lvPk) throw new Error('engine'); try { lvPk.prefetch && lvPk.prefetch({}); } catch (x) {} return true; });
  function card(c) { return { product: c.id, variant: c.v, title: c.t || c.title, price: (c.price || 0) / 100, compare: (c.cmp || 0) / 100, image: c.img, brand: c.b || '', why: c.why || '', left: c.q || 0, tier: c.tier || '', day: c.day || '' }; }
  function num(id) { return +String(id).split('/').pop(); }
  /* the app's cart in the website's /cart.js shape */
  function site(cart, en) {
    return { token: 'app', item_count: cart.length, items: cart.map(function (l) { return { product_id: num(l.product), variant_id: num(l.variant), id: num(l.variant), quantity: l.qty, price: Math.round(l.price * 100), final_price: Math.round(l.price * 100), product_title: en ? (l.titleEn || l.title) : l.title, title: en ? (l.titleEn || l.title) : l.title, product_type: en ? (l.typeEn || l.type) : l.type, handle: l.handle || '', properties: l.offer ? { _lv_offer: '1' } : {}, line_level_discount_allocations: [] }; }), cart_level_discount_applications: [], discount_codes: (cart.codes || []).map(function (c) { return { code: c, applicable: true }; }) };
  }
  A.added = function (p, cart, n) {
    return A.ready.then(function () {
      return lvPk.atc({ mode: 'popup', n: n || 4, anchor: { id: num(p.product), type: p.typeEn || p.type, title: p.titleEn || p.title, handle: p.handle, price: Math.round(p.price * 100) }, lines: cart.map(function (l) { return { id: num(l.product), type: l.typeEn || l.type, title: l.titleEn || l.title, price: Math.round(l.price * 100), qty: l.qty }; }) });
    }).then(function (L) { return (L || []).filter(function (c) { return c && c.v; }).map(card); });
  };
  A.related = function (cart, n, exclude) {
    return A.ready.then(function () { var ex = {}; (exclude || []).forEach(function (i) { ex[num(i)] = 1; }); return lvPk.related(site(cart), { n: n || 4, en: site(cart, 1), exclude: ex }); }).then(function (L) { return (L || []).filter(function (c) { return c && c.v; }).map(card); });
  };
  A.offers = function (cart, codes, n) {
    return A.ready.then(function () { var c = site(cart); c.discount_codes = (codes || []).map(function (x) { return { code: x, applicable: true }; }); return lvPk.offer(c, { n: n || 4, en: site(cart, 1) }); }).then(function (L) {
      return { used: !!L.used, why: L.why || '', code: lvPk.CODE, items: (L || []).filter(function (c) { return c && c.v; }).map(function (c) { var o = card(c); o.compare = (c.full || 0) / 100; return o; }) };
    });
  };
  A.call = function (name, args) { return A[name].apply(null, args).then(function (r) { return JSON.stringify({ ok: r }); }, function (e) { return JSON.stringify({ error: String(e && e.message || e) }); }); };
})();
