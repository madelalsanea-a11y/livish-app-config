/* Livish app bridge. Runs inside a hidden page on www.livish.com and starts the SITE'S OWN
   recommendation engine (window.lvPk), so the app's pop-ups always follow the website.
   Nothing is written to the website's cart: the app passes its own cart in. */
(function () {
  if (window.lvApp) return;
  var A = (window.lvApp = { ready: null }), LANG = window.lvAppLang === 'en' ? 'en' : 'ar', ROOT = LANG === 'ar' ? '/ar/' : '/';
  window.Shopify = window.Shopify || {};
  Shopify.locale = LANG; Shopify.routes = { root: ROOT }; Shopify.theme = { role: 'main' };
  function txt(u) { return fetch(u, { credentials: 'same-origin' }).then(function (r) { if (!r.ok) throw new Error('http ' + r.status); return r.text(); }); }
  function script(u) { return new Promise(function (ok, no) { var s = document.createElement('script'); s.charset = 'utf-8'; s.src = u; s.onload = ok; s.onerror = function () { no(new Error('script')); }; document.documentElement.appendChild(s); }); }
  /* the store answers 429 when busy: wait and ask again, twice */
  function calm(u, n) { return txt(u).catch(function (e) { if (!n) throw e; return new Promise(function (ok) { setTimeout(ok, n > 1 ? 2500 : 7000); }).then(function () { return calm(u, n - 1); }); }); }
  A.ready = calm(ROOT + 'cart', 2).then(function (h) {
    A.html = h;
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
  /* The pop-up after an add, as on the site (livish-routine.js): four cards, never three, the set that holds the product first. */
  A.added = function (p, cart) {
    var pid = num(p.product), an = { id: pid, type: p.typeEn || p.type, title: p.titleEn || p.title, handle: p.handle, price: Math.round(p.price * 100) };
    var lines = cart.map(function (l) { return { id: num(l.product), type: l.typeEn || l.type, title: l.titleEn || l.title, price: Math.round(l.price * 100), qty: l.qty }; });
    var ex = {}; cart.forEach(function (l) { ex[num(l.product)] = 1; }); ex[pid] = 1;
    function ask(x, dry) { return lvPk.atc({ mode: 'popup', n: 4, anchor: an, lines: lines, exclude: x, dry: dry }); }
    return A.ready.then(function () { return Promise.all([ask(ex), A.swap(cart, pid, 2200)]); }).then(function (r) {
      var O = r[0] || [], w = r[1], no = Object.assign({}, ex), out = [];
      if (w) w.cs.concat(w.sets).forEach(function (i) { no[i] = 1; });
      function take(c) { if (!c || !c.v || no[c.id] || (w && c.bun) || out.length > 3) return; no[c.id] = 1; out.push(c); }
      O.forEach(take); if (w) (O.alt || []).forEach(take);
      return (out.length > 3 ? Promise.resolve([]) : ask(Object.assign({}, no), 1).then(function (m) { return (m || []).concat((m && m.alt) || []); }, function () { return []; })).then(function (m) {
        m.forEach(function (c) { if (!c.bun) take(c); });
        try { lvPk.shown(O.M, out); } catch (x) {}
        return { head: O.head || null, items: out.map(card), swap: w };
      });
    });
  };
  /* read ahead, so the first pop-up can already have the swap card */
  A.ready.then(function () { swap().then(function () { lvPk.bundles && lvPk.bundles().catch(function () {}); }, function () {}); }, function () {});
  /* "Swap for the bundle and save": the site's own finder and words (window.lvSwap in livish-popup-checkout.js) */
  var SW;
  function swap() {
    return SW = SW || A.ready.then(function () {
      var m = A.html.match(/src="([^"]*livish-popup-checkout\.js[^"]*)"/), c = A.html.match(/window\.lvPcCfg\s*=\s*(\{[\s\S]*?\});/); if (!m) throw new Error('swap');
      document.documentElement.lang = LANG; document.documentElement.dir = LANG === 'ar' ? 'rtl' : 'ltr';
      window.lvPcCfg = Object.assign(c ? (new Function('return ' + c[1]))() : {}, { onCart: 0 });
      return script(m[1].replace(/&amp;/g, '&'));
    }).then(function () { if (!window.lvSwap) throw new Error('swap'); return lvSwap; }).catch(function (e) { SW = null; throw e; });
  }
  A.swap = function (cart, must, ms) {
    var f = swap().then(function (X) {
      var c = site(cart); c.currency = 'KWD'; c.item_count = 0; c.total_price = 0;
      c.items.forEach(function (i, n) {
        var l = cart[n], t = i.price * l.qty; i.sku = l.sku || ''; i.nosku = l.sku ? 0 : 1; i.image = l.image || ''; i.original_line_price = t; i.final_line_price = l.cut ? t - 1 : t;
        c.item_count += l.qty; c.total_price += t;
      });
      return X.find(c, 0, null, null, must || undefined).then(function (w) {
        if (!w) return null;
        function words(st) { var d = new DOMParser().parseFromString(X.html(w, st), 'text/html'), q = function (s) { var e = d.querySelector(s); return e ? e.textContent.trim() : ''; }; return { title: q('h4'), name: q('.lv-pc__swt p'), sub: q('.lv-pc__swt small'), one: q('.lv-pc__one'), extra: q('.lv-pc__swx'), button: q('button') }; }
        return { product: +w.id, variant: w.v, image: w.img, price: w.p / 100, sum: w.sum / 100, cs: w.cs.map(String), sets: w.sets.map(String), inn: w.inn.map(function (l) { return { product: l.product_id, variant: l.variant_id, image: l.image }; }), go: words(''), done: words('done') };
      });
    });
    return Promise.race([f, new Promise(function (ok) { setTimeout(ok, ms || 2500); })]).then(function (w) { return w || null; }, function () { return null; });
  };
  A.related = function (cart, n, exclude) {
    return A.ready.then(function () { var ex = {}; (exclude || []).forEach(function (i) { ex[num(i)] = 1; }); return lvPk.related(site(cart), { n: n || 4, en: site(cart, 1), exclude: ex }); }).then(function (L) { return (L || []).filter(function (c) { return c && c.v; }).map(card); });
  };
  A.offers = function (cart, codes, n) {
    return A.ready.then(function () { var c = site(cart); c.discount_codes = (codes || []).map(function (x) { return { code: x, applicable: true }; }); return lvPk.offer(c, { n: n || 4, en: site(cart, 1) }); }).then(function (L) {
      return { used: !!L.used, why: L.why || '', code: lvPk.CODE, items: (L || []).filter(function (c) { return c && c.v; }).map(function (c) { var o = card(c); o.compare = (c.full || 0) / 100; return o; }) };
    });
  };
  /* the pop-up before the bag / checkout, with the site's own options (livish-popup-checkout.js): the swap card, up to 3 offers,
     up to 7 cards. seen = what the other pop-ups and the bag's own row already showed */
  function set(a) { var o = {}; (a || []).forEach(function (i) { o[num(i)] = 1; }); return o; }
  A.checkout = function (cart, codes, nOffers, nMore, gap, seen) {
    var c, en, ex = {}, bk = {}, had = {}, w;
    return A.ready.then(function () {
      c = site(cart); en = site(cart, 1);
      c.discount_codes = (codes || []).map(function (x) { return { code: x, applicable: true }; });
      c.items.forEach(function (i) { had[i.product_id] = 1; });
      return Promise.all([nOffers ? lvPk.offer(c, { n: nOffers, en: en }) : [], (codes || []).length ? null : A.swap(cart, 0, 2000)]);
    }).then(function (r) {
      var A0 = r[0] || []; w = r[1];
      if (w) w.cs.concat(w.sets).forEach(function (i) { ex[i] = 1; });
      var o = { used: !!A0.used, why: A0.why || '', code: lvPk.CODE, items: A0.filter(function (p) { return p && p.v && p.img && !had[p.id] && !ex[p.id]; }) };
      o.items.forEach(function (p) { ex[p.id] = 1; if (p.b && p.k) bk[p.b + '|' + p.k] = 1; });
      o.items = o.items.map(function (p) { var x = card(p); x.compare = (p.full || 0) / 100; return x; });
      return lvPk.related(c, { n: nMore, gap: Math.round((gap || 0) * 100), exclude: ex, en: en, more: 6, relax: 1, band: 1, avoidBK: bk, oneBrand: 1, fill: 1 }).then(function (B) {
        if (B && B.pick) try { B = B.pick(set(seen), nMore, 2, undefined, 4); } catch (x) {}
        B = (B || []).filter(function (p) { return p && p.v && p.img && !had[p.id] && !ex[p.id]; });
        /* the strongest proven pair with something in the bag goes first (bagLayout) */
        var b = -1; B.forEach(function (p, i) { if (p.pw && p.ps > 0 && (b < 0 || p.ps > B[b].ps)) b = i; }); B.forEach(function (p, i) { if (p.wide && p.pw) b = i; });
        if (b < 0) B.forEach(function (p, i) { if (b < 0 && p.why !== 'discovery' && p.why !== 'device') b = i; });
        if (b > 0) B.unshift(B.splice(b, 1)[0]);
        var out = B.map(card), l = b > -1 && B[0].pw && c.items.filter(function (i) { return i.product_id === +B[0].pw && !i.properties._lv_offer; })[0];
        if (l) out[0].pair = lvPk.shortName ? lvPk.shortName(l.product_title) : l.product_title;
        return { offers: o, more: out, swap: w };
      });
    });
  };
  /* the next cards for "Continue shopping" */
  A.next = function (cart, n, gap, exclude, seen) {
    return A.ready.then(function () { return lvPk.related(site(cart), { n: n, gap: Math.round((gap || 0) * 100), exclude: set(exclude), en: site(cart, 1), more: 6, relax: 1, band: 1, oneBrand: 1, fill: 1 }); }).then(function (B) {
      if (B && B.pick) try { B = B.pick(set(seen), n, 2, undefined, 4); } catch (x) {}
      var ex = set(exclude); return (B || []).filter(function (p) { return p && p.v && p.img && !ex[p.id]; }).map(card);
    });
  };
  /* what was on screen: the next visit starts with other cards */
  A.shownB = function (ids) { return A.ready.then(function () { try { lvPk.shownB(ids.map(num)); } catch (x) {} return true; }); };
  /* the website's own search rules (livish-search-core/-data/-near.js): what a word means, prices in words, other spellings */
  var W;
  A.words = function () {
    return W = W || A.ready.then(function () {
      var h = A.html, src = function (n) { var m = h.match(new RegExp('src="([^"]*' + n + '\\.js[^"]*)"')); if (!m) throw new Error(n); return m[1].replace(/&amp;/g, '&'); };
      var m = h.match(/<script id="lv2-config"[^>]*>([\s\S]*?)<\/script>/); A.searchCfg = m ? JSON.parse(m[1]) : {};
      return script(src('livish-search-data')).then(function () { return script(src('livish-search-core')); });
    }).catch(function (e) { W = null; throw e; });
  };
  var types = function () { return A.searchCfg.types || []; };
  A.find = function (q) {
    return A.words().then(function () {
      var C = LivishSearchCore, p = C.parse(q, window.lvSearchData);
      return { q: C.plans(p, types())[0], min: p.min, max: p.max, sort: p.sort, sale: !!p.sale, brand: p.brand ? [p.brand].concat(C.brands[p.brand] || []) : [], gender: p.gender };
    });
  };
  A.near = function (q) {
    return A.words().then(function () { return window.lvNear || !A.searchCfg.near ? 0 : script(A.searchCfg.near); }).then(function () {
      return (window.lvNear ? lvNear.find(q, LANG) : []).concat(LivishSearchCore.corrections(q, window.lvSearchData, types(), []));
    });
  };
  /* results in the order of the website's search page: exact names first, then best selling (livish-search-merch.json) */
  var M;
  A.order = function (q, items, sort) {
    return A.words().then(function () {
      return M = M || fetch(A.searchCfg.merchUrl).then(function (r) { if (!r.ok) throw new Error('merch'); return r.json(); }).then(function (r) { var o = {}; r.items.forEach(function (x, i) { o[x[0]] = i; }); return o; }).catch(function (e) { M = null; throw e; });
    }).then(function (rank) {
      var C = LivishSearchCore, p = C.parse(q, window.lvSearchData), by = sort || (p.sort === 'relevance' ? 'best-selling' : p.sort);
      return items.map(function (x, i) { x.vendor = x.vendor || ''; x.variants = []; x.tags = x.tags || []; x.sourceOrder = i; x.score = 0; x.bestRank = rank[x.id]; return x; })
        .sort(function (a, b) { return C.compareMatches(a, b, p, by); }).map(function (x) { return x.id; });
    });
  };
  A.call = function (name, args) { return A[name].apply(null, args).then(function (r) { return JSON.stringify({ ok: r }); }, function (e) { return JSON.stringify({ error: String(e && e.message || e) }); }); };
})();
