/* Stories of peoples: a long page that opens over the map from the button on a people's card.
   A story is data (stories/<id>.js, in KZ_STORIES[id]); this file draws any story from a small set of section types:
   text, map (a pinned map that changes as the steps scroll by), chart, photo, timeline, cards, facts.
   To add a people: write stories/<id>.js like stories/uyg.js and list it in REG below; the button then shows on its card. */
(function () {
  'use strict';
  // The peoples that have a story: the file, and the words on the button of the people's card.
  var REG = {
    kaz: { kk: 'Қазақтар тарихы', ru: 'История казахов' },
    rus: { kk: 'Орыстар тарихы', ru: 'История русских' },
    uzb: { kk: 'Өзбектер тарихы', ru: 'История узбеков' },
    ukr: { kk: 'Украиндар тарихы', ru: 'История украинцев' },
    uyg: { kk: 'Ұйғырлар тарихы', ru: 'История уйгуров' },
    ger: { kk: 'Немістер тарихы', ru: 'История немцев' },
    tat: { kk: 'Татарлар тарихы', ru: 'История татар' },
    aze: { kk: 'Әзербайжандар тарихы', ru: 'История азербайджанцев' },
    kor: { kk: 'Корейлер тарихы', ru: 'История корейцев' },
    tur: { kk: 'Түріктер тарихы', ru: 'История турок' },
    dun: { kk: 'Дүңгендер тарихы', ru: 'История дунган' },
    bel: { kk: 'Беларустар тарихы', ru: 'История белорусов' },
    taj: { kk: 'Тәжіктер тарихы', ru: 'История таджиков' },
    kur: { kk: 'Күрдтер тарихы', ru: 'История курдов' },
    pol: { kk: 'Поляктар тарихы', ru: 'История поляков' },
    kyr: { kk: 'Қырғыздар тарихы', ru: 'История кыргызов' },
    che: { kk: 'Шешендер тарихы', ru: 'История чеченцев' },
    kkp: { kk: 'Қарақалпақтар тарихы', ru: 'История каракалпаков' },
    bak: { kk: 'Башқұрттар тарихы', ru: 'История башкир' },
    ing: { kk: 'Ингуштар тарихы', ru: 'История ингушей' },
    mol: { kk: 'Молдавандар тарихы', ru: 'История молдаван' },
    arm: { kk: 'Армяндар тарихы', ru: 'История армян' },
    gre: { kk: 'Гректер тарихы', ru: 'История греков' }
  };
  Object.keys(REG).forEach(function (id) { REG[id] = { src: 'stories/' + id + '.js', cta: REG[id] }; });
  // Outlines for the story maps: the east (Central Asia and western China) or, for a story whose map reaches
  // Europe, the Caucasus or the Pacific (S.geo === 'wide'), the wide one.
  var GEOS = { east: { src: 'stories/geo-east.js', v: 'KZ_STORY_GEO' }, wide: { src: 'stories/geo-wide.js', v: 'KZ_STORY_GEO_WIDE' } };
  // The page's own files carry ?v=<commit> (set when the site is published), so a new version is fetched at once
  // instead of a cached old one; the story files get the same mark.
  var V = (function () { var s = document.currentScript, m = s && /[?&]v=([^&]+)/.exec(s.src); return m ? m[1] : ''; })();
  var UI = {
    kk: { back: '← Картаға', backEnd: '← Картаға оралу', sources: 'Дереккөздер', photos: 'Фотосуреттер',
      loading: 'Жүктелуде…', fail: 'Тарих жүктелмеді. Қайталап көріңіз.', step: 'қадам', census: 'санақ', official: '2026, ресми дерек' },
    ru: { back: '← К карте', backEnd: '← Вернуться к карте', sources: 'Источники', photos: 'Фотографии',
      loading: 'Загрузка…', fail: 'История не загрузилась. Попробуйте ещё раз.', step: 'шаг', census: 'перепись', official: '2026, официальные данные' }
  };
  var nf = new Intl.NumberFormat('ru-RU');
  function num(n) { return nf.format(Math.round(n)); }
  function pct(x) { return (x * 100).toFixed(1).replace('.', ',') + ' %'; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function clamp(x, a, b) { return Math.max(a, Math.min(b, x)); }
  function ease(u) { return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; }

  var loaded = {};
  function load(src) {
    if (!loaded[src]) loaded[src] = new Promise(function (ok, no) {
      var s = document.createElement('script');
      s.src = src + (V ? '?v=' + V : ''); s.onload = ok; s.onerror = function () { delete loaded[src]; no(new Error(src)); };
      document.head.appendChild(s);
    });
    return loaded[src];
  }

  var cur = null; // { id, S, o, el, sc, ... } while a story is open

  /* ---------- text ---------- */
  function fill(str, ctx) {
    return String(str).replace(/\{(\w+)\}/g, function (m, k) { return ctx[k] != null ? ctx[k] : m; });
  }
  function tx(v, c) { // a {kk, ru} pair (or a plain string) in the story's language, templates filled
    if (v == null) return '';
    var s = typeof v === 'string' ? v : v[c.lang] != null ? v[c.lang] : v.ru;
    return fill(s, c.ctx);
  }
  function context(S, o) {
    var d = o.data, gi = d.gi, col = gi + 1, nat = d.nat[col], home = 0;
    (S.home || []).forEach(function (rid) { home += d.regions[rid][col]; });
    var ctx = { now: num(nat), share: pct(home / nat), ofall: pct(nat / d.nat[0]), rank: tx(S.rank, { lang: o.lang, ctx: {} }) };
    Object.keys(S.dist || {}).forEach(function (k) {
      var row = district(d, S.dist[k][0], S.dist[k][1]);
      ctx[k] = row ? pct(row[gi + 2] / row[1]) : '—';
    });
    return ctx;
  }
  function district(d, rid, name) {
    var rows = d.districts[rid] || [];
    for (var i = 0; i < rows.length; i++) if (rows[i][0] === name) return rows[i];
    return null;
  }

  /* ---------- page ---------- */
  function credit(S, key) {
    var c = S.credits[key];
    if (!c) return '';
    // A credit without a license links the site the photo came from (c.site) instead.
    return '<p class="st-credit">' + (c.author ? esc(c.author) + ' · ' : '') + '<a href="' + esc(c.page) + '" target="_blank" rel="noopener">' + esc(c.license || c.site) + '</a></p>';
  }
  function src(i) { return /^https?:/.test(i) ? i : 'stories/' + i; }
  // a photo, over a glow of the people's colour that shows while it loads or if it cannot
  function bg(i) { return 'background-image:' + (i ? 'url(\'' + src(i) + '\'),' : '') + 'radial-gradient(90% 70% at 70% 30%,rgba(var(--c),.28),transparent 60%),linear-gradient(160deg,#0d3340,#03141b)'; }
  function render() {
    var S = cur.S, c = { lang: cur.o.lang, ctx: cur.ctx }, u = UI[c.lang], H = S.hero, html = '';
    var words = tx(H.title, c).split(' ');
    // A hero without a photo shows a word in large letters instead (H.art: the people's name in its own script).
    html += '<header class="st-hero"><div class="st-hero-img' + (H.img ? '' : ' st-hero-art') + '" style="' + bg(H.img) + '">' +
      (H.img ? '' : '<span' + (H.rtl ? ' dir="rtl"' : '') + '>' + esc(H.art || '') + '</span>') + '</div><div class="st-shade"></div>' +
      '<div class="st-hero-txt"><p class="st-kicker">' + esc(tx(H.kicker, c)) + '</p><h1>' + words.map(function (w, i) {
        return '<span class="w" style="--i:' + i + '"><span>' + esc(w) + '</span></span>';
      }).join(' ') + '</h1><p class="st-lede">' + esc(tx(H.lede, c)) + '</p></div>' +
      '<p class="st-cue">' + esc(tx(H.scroll, c)) + '<i></i></p>' + credit(S, H.credit) + '</header>';
    S.sections.forEach(function (s, si) { html += section(S, s, c, si); });
    html += '<footer class="st-end"><p class="st-outro rv">' + esc(tx(S.outro, c)) + '</p>' +
      '<button type="button" class="st-btn st-close2 rv">' + u.backEnd + '</button>' +
      '<h3>' + u.sources + '</h3><ol class="st-src">' + S.sources.map(function (x) {
        return '<li><a href="' + esc(x.url) + '" target="_blank" rel="noopener">' + esc(x.t) + '</a></li>';
      }).join('') + '</ol>' +
      (Object.keys(S.credits).length ? '<h3>' + u.photos + '</h3><ol class="st-src">' + Object.keys(S.credits).map(function (k) {
        var x = S.credits[k];
        return '<li>' + esc(tx(x.title, c)) + ': ' + (x.author ? esc(x.author) + ', ' : '') + '<a href="' + esc(x.page) + '" target="_blank" rel="noopener">' + esc(x.license || x.site) + '</a>' + (x.license ? ', Wikimedia Commons' : '') + '</li>';
      }).join('') + '</ol>' : '') + '</footer>';
    cur.sc.innerHTML = html;
    cur.top.querySelector('.st-back').textContent = u.back;
    cur.top.querySelectorAll('[data-slang]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.slang === c.lang)); });
    cur.el.setAttribute('aria-label', tx(H.title, c));
    setup();
  }
  function section(S, s, c, si) {
    var h = '<h2 class="rv">' + esc(tx(s.h, c)) + '</h2>';
    if (s.type === 'text') {
      return '<section class="st-sec st-text" data-s="' + si + '">' + h + (s.p[c.lang] || s.p.ru).map(function (p, i) {
        return '<p class="rv" style="--d:' + i + '">' + esc(fill(p, c.ctx)) + '</p>';
      }).join('') + '</section>';
    }
    if (s.type === 'map') {
      return '<section class="st-map" data-s="' + si + '"><div class="st-pin"><svg class="st-svg" aria-hidden="true"></svg><div class="st-year"><b></b></div>' + h + '</div>' +
        '<div class="st-steps">' + s.steps.map(function (st, i) {
          return '<article class="st-step" data-i="' + i + '"><div class="st-cardin"><p class="st-y">' + esc(tx(st.year, c)) + '</p><h3>' + esc(tx(st.h, c)) + '</h3><p>' + esc(tx(st.p, c)) + '</p></div></article>';
        }).join('') + '</div></section>';
    }
    if (s.type === 'scripts') {
      return '<section class="st-scr st-map" data-s="' + si + '"><div class="st-pin">' + h +
        '<p class="st-scr-sub">' + esc(tx(s.p, c)) + '</p><div class="st-stage">' + s.steps.map(function (st, i) {
          var letters = st.mode === 'rtl' ? '<span class="whole">' + esc(st.word) + '</span>' : Array.from(st.word).map(function (ch, j) {
            return '<span style="--k:' + j + '">' + esc(ch) + '</span>';
          }).join('');
          return '<div class="st-word ' + st.mode + '" data-i="' + i + '" style="--n:' + Array.from(st.word).length + '"' + (st.mode === 'rtl' ? ' dir="rtl"' : '') + '>' + letters + '</div>';
        }).join('') + '<div class="st-dir"></div></div><ol class="st-rail">' + s.steps.map(function (st, i) {
          return '<li data-i="' + i + '"><i></i><span>' + esc(tx(st.era, c)) + '</span></li>';
        }).join('') + '</ol></div>' +
        '<div class="st-steps">' + s.steps.map(function (st, i) {
          return '<article class="st-step" data-i="' + i + '"><div class="st-cardin"><p class="st-y">' + esc(tx(st.era, c)) + '</p><h3>' + esc(tx(st.name, c)) + '</h3><p>' + esc(tx(st.p, c)) + '</p>' +
            (st.tree ? '<ol class="st-tree">' + st.tree.map(function (x) { return '<li>' + esc(tx(x, c)) + '</li>'; }).join('') + '</ol>' : '') + '</div></article>';
        }).join('') + '</div></section>';
    }
    if (s.type === 'chart') {
      return '<section class="st-sec st-chart" data-s="' + si + '">' + h + '<p class="rv">' + esc(tx(s.p, c)) + '</p><div class="st-plot"></div>' +
        '<h3 class="rv">' + esc(tx(s.bars, c)) + '</h3><div class="st-bars rv"></div></section>';
    }
    if (s.type === 'photo') {
      return '<section class="st-photo" data-s="' + si + '"><div class="st-photo-img" style="' + bg(s.img) + '"></div>' +
        '<div class="st-photo-card rv">' + h.replace(' class="rv"', '') + '<p>' + esc(tx(s.p, c)) + '</p>' + credit(S, s.credit) + '</div></section>';
    }
    if (s.type === 'timeline') {
      return '<section class="st-sec st-tl" data-s="' + si + '">' + h + '<ol class="st-tline"><i class="st-tfill"></i>' + s.items.map(function (it) {
        return '<li class="rv"><b>' + esc(c.lang === 'ru' && it.yru ? it.yru : it.y) + '</b><span>' + esc(tx(it, c)) + '</span></li>';
      }).join('') + '</ol></section>';
    }
    if (s.type === 'cards') {
      return '<section class="st-sec st-cards" data-s="' + si + '">' + h + '<div class="st-grid">' + s.items.map(function (it, i) {
        return '<article class="st-card rv" style="--d:' + i + '">' + (it.img ? '<div class="st-card-img" style="' + bg(it.img) + '"></div>' : it.art ? '<div class="st-card-img st-art' + (it.small ? ' sm' : '') + '"' + (it.rtl ? ' dir="rtl"' : '') + '><span>' + esc(it.art) + '</span></div>' : '') +
          '<div class="st-card-txt"><h3>' + esc(tx(it.h, c)) + '</h3><p>' + esc(tx(it.p, c)) + '</p>' + credit(S, it.credit) + '</div></article>';
      }).join('') + '</div></section>';
    }
    if (s.type === 'facts') {
      return '<section class="st-sec st-facts" data-s="' + si + '">' + h + '<div class="st-fgrid">' + s.items.map(function (it, i) {
        return '<div class="st-fact rv" style="--d:' + i + '"><b data-n="' + esc(fill(it.n, c.ctx)) + '">' + esc(fill(it.n, c.ctx)) + '</b><span>' + esc(tx(it, c)) + '</span></div>';
      }).join('') + '</div></section>';
    }
    return '';
  }

  /* ---------- behaviour ---------- */
  function setup() {
    var sc = cur.sc;
    cur.maps = []; cur.charts = [];
    if (cur.io) cur.io.disconnect();
    cur.io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.classList.add('in');
        cur.io.unobserve(e.target);
        var b = e.target.querySelector && e.target.querySelector('b[data-n]');
        if (b) countUp(b);
      });
    }, { root: sc, rootMargin: '0px 0px -12% 0px', threshold: 0.01 });
    sc.querySelectorAll('.rv').forEach(function (n) { cur.io.observe(n); });
    sc.querySelectorAll('.st-map').forEach(function (n) {
      var sec = cur.S.sections[Number(n.dataset.s)];
      cur.maps.push(sec.type === 'scripts' ? makeScripts(n, sec) : makeMap(n, sec));
    });
    sc.querySelectorAll('.st-chart').forEach(function (n) { cur.charts.push(makeChart(n, cur.S.sections[Number(n.dataset.s)])); });
    onScroll();
  }
  function countUp(b) {
    var raw = b.dataset.n, m = raw.match(/^([^\d]*)([\d\s ]+(?:,\d+)?)(.*)$/);
    if (!m) return;
    var digits = m[2].replace(/[\s ]/g, ''), dec = digits.indexOf(',') >= 0 ? digits.split(',')[1].length : 0;
    var to = Number(digits.replace(',', '.')), plain = /^\d{4}$/.test(digits), t0 = performance.now();
    if (plain) return; // a year counts nothing
    (function step(now) {
      var u = clamp((now - t0) / 1400, 0, 1), v = to * (1 - Math.pow(1 - u, 4));
      b.textContent = m[1] + (dec ? v.toFixed(dec).replace('.', ',') : num(v)) + m[3];
      if (u < 1) requestAnimationFrame(step); else b.textContent = raw;
    })(t0);
  }
  var ticking = false;
  function onScroll() {
    if (ticking || !cur) return;
    ticking = true;
    requestAnimationFrame(function () {
      ticking = false;
      if (!cur) return;
      var sc = cur.sc, y = sc.scrollTop, vh = sc.clientHeight, max = sc.scrollHeight - vh;
      cur.el.style.setProperty('--prog', max > 0 ? (y / max).toFixed(4) : 0);
      var hero = sc.querySelector('.st-hero');
      if (hero) hero.style.setProperty('--hp', clamp(y / hero.offsetHeight, 0, 1).toFixed(4));
      sc.querySelectorAll('.st-photo').forEach(function (p) {
        var r = p.getBoundingClientRect();
        p.style.setProperty('--pp', clamp((vh - r.top) / (vh + r.height), 0, 1).toFixed(4));
      });
      sc.querySelectorAll('.st-tline').forEach(function (l) {
        var r = l.getBoundingClientRect();
        l.style.setProperty('--tp', clamp((vh * 0.7 - r.top) / r.height, 0, 1).toFixed(4));
      });
      cur.maps.forEach(function (m) { m.scroll(vh); });
      cur.charts.forEach(function (ch) { ch.scroll(vh); });
    });
  }

  /* ---------- the pinned map ---------- */
  function makeMap(node, sec) {
    var S = cur.S, svgEl = node.querySelector('svg'), d3 = window.d3, G = window[GEOS[S.geo || 'east'].v];
    var steps = node.querySelectorAll('.st-step'), yearEl = node.querySelector('.st-year b'), lang = cur.o.lang;
    var W = 0, H = 0, proj, svg, world, active = -1, view = { k: 1, x: 0, y: 0 }, from = null, to = null, t0 = 0, raf = 0, flows = [];
    var col = 'rgb(' + cur.o.color.join(',') + ')';
    function size() {
      W = node.querySelector('.st-pin').clientWidth; H = node.querySelector('.st-pin').clientHeight;
      var all = [[180, 90], [-180, -90]];
      sec.steps.forEach(function (st) {
        all[0][0] = Math.min(all[0][0], st.view[0][0]); all[0][1] = Math.min(all[0][1], st.view[0][1]);
        all[1][0] = Math.max(all[1][0], st.view[1][0]); all[1][1] = Math.max(all[1][1], st.view[1][1]);
      });
      proj = d3.geoMercator().fitExtent([[0, 0], [W, H]], box(all));
    }
    function box(b) { return { type: 'MultiPoint', coordinates: [b[0], [b[1][0], b[0][1]], b[1], [b[0][0], b[1][1]]] }; }
    function viewOf(st) {
      // a step with today's circles gets room around its box, so the largest circles and their labels stay in view
      var v = st.view, px = st.today ? (v[1][0] - v[0][0]) * 0.12 : 0, py = st.today ? (v[1][1] - v[0][1]) * 0.12 : 0;
      var a = proj([v[0][0] - px, v[1][1] + py]), b = proj([v[1][0] + px, v[0][1] - py]);
      var narrow = W < 760, left = narrow ? 84 : Math.min(W * 0.42, 460), right = W - (narrow ? 64 : 30), top = narrow ? 130 : 70, bottom = H - (narrow ? H * 0.4 : 40);
      var k = Math.min((right - left) / (b[0] - a[0]), (bottom - top) / (b[1] - a[1]));
      return { k: k, x: (left + right) / 2 - k * (a[0] + b[0]) / 2, y: (top + bottom) / 2 - k * (a[1] + b[1]) / 2 };
    }
    function draw() {
      size();
      svg = d3.select(svgEl).attr('viewBox', '0 0 ' + W + ' ' + H);
      svg.selectAll('*').remove();
      var defs = svg.append('defs');
      var rg = defs.append('radialGradient').attr('id', 'st-glow');
      rg.append('stop').attr('offset', '0%').attr('stop-color', col).attr('stop-opacity', 0.55);
      rg.append('stop').attr('offset', '100%').attr('stop-color', col).attr('stop-opacity', 0);
      world = svg.append('g').attr('class', 'st-world');
      var path = d3.geoPath(proj);
      Object.keys(G).forEach(function (cc) {
        world.append('path').attr('class', 'st-land' + (cc === 'kz' ? ' kz' : '')).attr('d', path({ type: 'MultiPolygon', coordinates: G[cc] }));
      });
      Object.keys(S.regionsLabel).forEach(function (k) {
        var r = S.regionsLabel[k], p = proj(r.at);
        world.append('g').attr('class', 'st-cl').attr('data-x', p[0]).attr('data-y', p[1]).append('text').attr('text-anchor', 'middle').text(r[lang]);
      });
      // glow, arrows, today's circles, places: one group for each step's things
      sec.steps.forEach(function (st, i) {
        var g = world.append('g').attr('class', 'st-layer').attr('data-i', i);
        [].concat(st.glow || []).forEach(function (k) {
          var c = proj(S.places[k].at), r = Math.abs(proj([S.places[k].at[0] + (st.glow.length > 1 && typeof st.glow !== 'string' ? 0.7 : 1.6), 0])[0] - c[0]);
          g.append('circle').attr('class', 'st-glowc').attr('cx', c[0]).attr('cy', c[1]).attr('r', r).attr('fill', 'url(#st-glow)');
        });
        (st.arrows || []).forEach(function (ar, j) {
          var a = proj(S.places[ar[0]].at), b = proj(S.places[ar[1]].at), dx = b[0] - a[0], dy = b[1] - a[1];
          var bend = 0.18, mx = (a[0] + b[0]) / 2 - dy * bend, my = (a[1] + b[1]) / 2 + dx * bend;
          var dd = 'M' + a[0] + ',' + a[1] + 'Q' + mx + ',' + my + ' ' + b[0] + ',' + b[1];
          g.append('path').attr('class', 'st-arrow' + (ar[2] ? ' ' + ar[2] : '')).attr('d', dd).attr('pathLength', 1).style('--j', j);
          var ang = Math.atan2(b[1] - my, b[0] - mx) * 180 / Math.PI;
          g.append('g').attr('class', 'st-head' + (ar[2] ? ' ' + ar[2] : '')).attr('data-x', b[0]).attr('data-y', b[1]).attr('data-a', ang).style('--j', j)
            .append('path').attr('d', 'M0,0 L-11,-5.5 L-8,0 L-11,5.5 Z');
        });
        if (st.today) {
          var d = cur.o.data, gi = d.gi, items = S.today.map(function (t) {
            var n = t[1] ? (district(d, t[0], t[1]) || [])[gi + 2] || 0 : d.regions[t[0]][gi + 1];
            return { n: n, p: proj(S.places[t[2]].at), pl: S.places[t[2]], name: t[3] ? t[3][lang] : S.places[t[2]][lang] };
          }), max = Math.max.apply(null, items.map(function (x) { return x.n; }));
          items.sort(function (a, b) { return b.n - a.n; }).forEach(function (x, j) {
            var r = 58 * Math.sqrt(x.n / max), side = x.pl.side || 'r', bg = g.append('g').attr('class', 'st-bub').attr('data-x', x.p[0]).attr('data-y', x.p[1]).style('--j', j);
            bg.append('circle').attr('r', r);
            bg.append('circle').attr('class', 'st-bdot').attr('r', 3);
            var tx0 = side === 'l' ? -r - 6 : side === 'r' ? r + 6 : 0, ty0 = side === 't' ? -r - 22 : side === 'b' ? r + 14 : -4;
            var te = bg.append('text').attr('text-anchor', side === 'l' ? 'end' : side === 'r' ? 'start' : 'middle').attr('x', tx0).attr('y', ty0);
            te.append('tspan').attr('class', 'st-bname').text(x.name);
            te.append('tspan').attr('class', 'st-bn').attr('x', tx0).attr('dy', 15).text(num(x.n));
          });
        }
      });
      // every place once, shown by the steps that name it
      Object.keys(S.places).forEach(function (k) {
        var pl = S.places[k], p = proj(pl.at), side = pl.side || 'r';
        var g = world.append('g').attr('class', 'st-pl').attr('data-p', k).attr('data-x', p[0]).attr('data-y', p[1]);
        g.append('circle').attr('r', 3.6);
        g.append('text').attr('x', side === 'l' ? -8 : side === 'r' ? 8 : 0).attr('y', side === 't' ? -9 : side === 'b' ? 17 : 4)
          .attr('text-anchor', side === 'l' ? 'end' : side === 'r' ? 'start' : 'middle').text(pl[lang]);
      });
      flows = [];
      world.selectAll('.st-arrow').each(function () { flows.push({ el: this, len: this.getTotalLength(), i: Number(this.parentNode.getAttribute('data-i')) }); });
      flowG = world.append('g').attr('class', 'st-flow');
      active = -1; view = viewOf(sec.steps[0]); apply();
    }
    var flowG = null;
    function apply() {
      world.attr('transform', 'translate(' + view.x.toFixed(2) + ',' + view.y.toFixed(2) + ') scale(' + view.k.toFixed(4) + ')');
      var k = view.k;
      world.selectAll('.st-pl, .st-cl, .st-head, .st-bub').attr('transform', function () {
        var a = this.getAttribute('data-a');
        return 'translate(' + this.getAttribute('data-x') + ',' + this.getAttribute('data-y') + ') scale(' + (1 / k).toFixed(4) + ')' + (a ? ' rotate(' + a + ')' : '');
      });
    }
    function setStep(i) {
      if (i === active) return;
      active = i;
      var st = sec.steps[i];
      steps.forEach(function (n, j) { n.classList.toggle('on', j === i); });
      world.selectAll('.st-layer, .st-head, .st-bub').classed('on', false);
      world.selectAll('.st-layer[data-i="' + i + '"]').classed('on', true);
      world.selectAll('.st-layer[data-i="' + i + '"] .st-head, .st-layer[data-i="' + i + '"] .st-bub').classed('on', true);
      world.selectAll('.st-pl').classed('on', function () { return st.show.indexOf(this.getAttribute('data-p')) >= 0; });
      yearEl.textContent = tx(st.year, { lang: cur.o.lang, ctx: {} });
      yearEl.parentNode.classList.remove('pop'); void yearEl.offsetWidth; yearEl.parentNode.classList.add('pop');
      from = { k: view.k, x: view.x, y: view.y }; to = viewOf(st); t0 = performance.now();
      if (!raf) raf = requestAnimationFrame(tick);
    }
    function tick(now) {
      raf = 0;
      if (!cur || !document.body.contains(svgEl)) return;
      if (to) {
        var u = clamp((now - t0) / 1500, 0, 1), e = ease(u);
        view = { k: from.k * Math.pow(to.k / from.k, e), x: from.x + (to.x - from.x) * e, y: from.y + (to.y - from.y) * e };
        // keep the zoom and the pan in step: pan in the zoomed frame
        apply();
        if (u >= 1) to = null;
      }
      // people moving along the arrows of the step
      var dots = [];
      flows.forEach(function (f) {
        if (f.i !== active) return;
        for (var q = 0; q < 5; q++) {
          var u2 = ((now / 2600) + q / 5 + f.len % 1) % 1, pt = f.el.getPointAtLength(u2 * f.len);
          dots.push([pt.x, pt.y, Math.sin(Math.PI * u2)]);
        }
      });
      var sel = flowG.selectAll('circle').data(dots);
      sel.enter().append('circle').merge(sel).attr('cx', function (d) { return d[0]; }).attr('cy', function (d) { return d[1]; })
        .attr('r', 2.6 / view.k).attr('opacity', function (d) { return d[2]; });
      sel.exit().remove();
      raf = requestAnimationFrame(tick);
    }
    draw();
    return {
      scroll: function (vh) {
        // Each step is a screen-tall slot whose card stays pinned while the slot passes; the step whose slot
        // holds the middle of the screen is the one shown, and a card on its way out fades.
        var best = 0;
        steps.forEach(function (n, j) {
          var r = n.getBoundingClientRect();
          if (r.top < vh * 0.5) best = j;
          n.classList.toggle('up', r.bottom < vh * 0.5);
        });
        setStep(best);
      },
      redraw: function () { var a = active; draw(); setStep(Math.max(0, a)); },
      stop: function () { if (raf) cancelAnimationFrame(raf); raf = 0; }
    };
  }

  /* ---------- one word in the scripts it was written in ---------- */
  var ARROW = { ltr: '→', rtl: '←', ttb: '↓' };
  function makeScripts(node, sec) {
    var steps = node.querySelectorAll('.st-step'), words = node.querySelectorAll('.st-word'), rail = node.querySelectorAll('.st-rail li'), dir = node.querySelector('.st-dir'), active = -1;
    function setStep(i) {
      if (i === active) return;
      var back = i < active;
      active = i;
      steps.forEach(function (n, j) { n.classList.toggle('on', j === i); });
      words.forEach(function (w, j) {
        w.classList.toggle('on', j === i);
        w.classList.toggle('gone', j !== i && (back ? j > i : j < i));
      });
      rail.forEach(function (li, j) { li.classList.toggle('on', j === i); li.classList.toggle('past', j < i); });
      node.style.setProperty('--rp', (i / Math.max(1, rail.length - 1)).toFixed(3));
      dir.textContent = ARROW[sec.steps[i].mode];
      dir.className = 'st-dir ' + sec.steps[i].mode;
      dir.classList.remove('pop'); void dir.offsetWidth; dir.classList.add('pop');
    }
    return {
      scroll: function (vh) {
        // Each step is a screen-tall slot whose card stays pinned while the slot passes; the step whose slot
        // holds the middle of the screen is the one shown, and a card on its way out fades.
        var best = 0;
        steps.forEach(function (n, j) {
          var r = n.getBoundingClientRect();
          if (r.top < vh * 0.5) best = j;
          n.classList.toggle('up', r.bottom < vh * 0.5);
        });
        setStep(best);
      },
      redraw: function () {},
      stop: function () {}
    };
  }

  /* ---------- chart: a hundred years of counts ---------- */
  function makeChart(node, sec) {
    var d = cur.o.data, c = { lang: cur.o.lang, ctx: cur.ctx }, u = UI[c.lang], plot = node.querySelector('.st-plot'), pts = d.census, prog = -1;
    var col = 'rgb(' + cur.o.color.join(',') + ')';
    function draw() {
      var W = plot.clientWidth, H = Math.max(240, Math.min(380, W * 0.5)), m = { l: 8, r: 8, t: 34, b: 30 };
      var x = function (y) { return m.l + (y - 1926) / (2026 - 1926) * (W - m.l - m.r); };
      var max = Math.max.apply(null, pts.map(function (p) { return p[1]; }));
      var y = function (n) { return H - m.b - n / (max * 1.12) * (H - m.t - m.b); };
      var line = pts.map(function (p, i) { return (i ? 'L' : 'M') + x(p[0]).toFixed(1) + ',' + y(p[1]).toFixed(1); }).join('');
      var area = line + 'L' + x(pts[pts.length - 1][0]).toFixed(1) + ',' + (H - m.b) + 'L' + x(pts[0][0]).toFixed(1) + ',' + (H - m.b) + 'Z';
      var html = '<svg viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '">' +
        '<defs><linearGradient id="st-area" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + col + '" stop-opacity=".35"/><stop offset="1" stop-color="' + col + '" stop-opacity="0"/></linearGradient>' +
        '<clipPath id="st-clip"><rect class="st-cliprect" x="0" y="0" width="0" height="' + H + '"/></clipPath></defs>' +
        '<line class="st-axis" x1="' + m.l + '" x2="' + (W - m.r) + '" y1="' + (H - m.b) + '" y2="' + (H - m.b) + '"/>' +
        '<g clip-path="url(#st-clip)"><path d="' + area + '" fill="url(#st-area)"/><path class="st-line" d="' + line + '" stroke="' + col + '"/></g>';
      // a note under one stretch of the line (sec.span, [from, to] census years; 1959–1970 if not given)
      var span = sec.span || [1959, 1970];
      var a = pts.filter(function (p) { return p[0] === span[0]; })[0], b = pts.filter(function (p) { return p[0] === span[1]; })[0];
      if (a && b && sec.note) {
        var ny = H - m.b - 26; // just above the axis, clear of the points and their numbers
        html += '<g class="st-note" data-at="' + span[1] + '"><line x1="' + x(span[0]) + '" x2="' + x(span[1]) + '" y1="' + ny + '" y2="' + ny + '"/>' +
          '<text x="' + Math.max(m.l, Math.min(x(span[0]), W - m.r - tx(sec.note, c).length * 6.8)) + '" y="' + (ny + 17) + '">' + esc(tx(sec.note, c)) + '</text></g>';
      }
      pts.forEach(function (p, i) {
        var last = i === pts.length - 1, lx = x(p[0]), anchor = i === 0 ? 'start' : last ? 'end' : 'middle';
        var crowd = !last && x(pts[i + 1][0]) - lx < 64, wide = W > 560, showY = (wide || i % 2 === 0 || last) && !crowd;
        var vy = crowd ? y(p[1]) + 22 : y(p[1]) - 11;
        html += '<g class="st-pt' + (last ? ' last' : '') + '" data-at="' + p[0] + '"><circle cx="' + lx + '" cy="' + y(p[1]) + '" r="' + (last ? 6 : 4) + '" fill="' + col + '"/>' +
          (wide || i % 2 === 0 || last ? '<text class="st-v" x="' + lx + '" y="' + vy + '" text-anchor="' + (crowd ? 'end' : anchor) + '">' + (wide || last ? num(p[1]) : Math.round(p[1] / 1000) + 'k') + '</text>' : '') +
          (showY ? '<text class="st-yr" x="' + lx + '" y="' + (H - m.b + 18) + '" text-anchor="' + anchor + '">' + Math.floor(p[0]) + '</text>' : '') + '</g>';
      });
      html += '</svg>';
      plot.innerHTML = html;
      plot.dataset.w = W; plot._x = x;
      bars();
      prog = -1;
    }
    function bars() {
      var gi = d.gi, nat = d.nat[gi + 1], rows = (cur.S.home || []).map(function (rid) { return { name: d.regionName(rid), n: d.regions[rid][gi + 1] }; });
      var rest = nat - rows.reduce(function (s, r) { return s + r.n; }, 0);
      rows.push({ name: tx(sec.other, c), n: rest, other: true });
      node.querySelector('.st-bars').innerHTML = '<div class="st-stack">' + rows.map(function (r, i) {
        return '<i style="--w:' + (r.n / nat * 100).toFixed(2) + '%;--j:' + i + (r.other ? ';opacity:.35' : ';opacity:' + (1 - i * 0.22)) + '"></i>';
      }).join('') + '</div><ul>' + rows.map(function (r, i) {
        return '<li><i style="' + (r.other ? 'opacity:.35' : 'opacity:' + (1 - i * 0.22)) + '"></i><b>' + esc(r.name) + '</b><span>' + num(r.n) + ' · ' + pct(r.n / nat) + '</span></li>';
      }).join('') + '</ul>';
    }
    draw();
    var lastW = plot.clientWidth;
    return {
      scroll: function (vh) {
        if (plot.clientWidth !== lastW) { lastW = plot.clientWidth; draw(); }
        var r = plot.getBoundingClientRect(), p = clamp((vh * 0.85 - r.top) / (vh * 0.55), 0, 1);
        if (Math.abs(p - prog) < 0.002) return;
        prog = p;
        var W = Number(plot.dataset.w), year = 1926 + p * 100, rect = plot.querySelector('.st-cliprect');
        if (rect) rect.setAttribute('width', (plot._x(year) + 8).toFixed(1));
        plot.querySelectorAll('[data-at]').forEach(function (g) { g.classList.toggle('on', Number(g.getAttribute('data-at')) <= year + 0.01); });
        void W;
      }
    };
  }

  /* ---------- open and close ---------- */
  function shell(o) {
    var el = document.createElement('div');
    el.className = 'story'; el.id = 'story';
    el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.tabIndex = -1;
    el.style.setProperty('--c', o.color.join(','));
    var r = o.from, cx = r ? r.left + r.width / 2 : window.innerWidth / 2, cy = r ? r.top + r.height / 2 : window.innerHeight / 2;
    el.style.setProperty('--ox', cx + 'px'); el.style.setProperty('--oy', cy + 'px');
    el.innerHTML = '<div class="st-prog"><i></i></div><div class="st-top"><button type="button" class="st-btn st-back"></button>' +
      '<div class="st-seg" role="group"><button type="button" data-slang="kk">ҚАЗ</button><button type="button" data-slang="ru">РУС</button></div></div>' +
      '<div class="st-scroll"><p class="st-wait">' + UI[o.lang].loading + '</p></div>';
    document.body.appendChild(el);
    return el;
  }
  function open(id, o) {
    if (cur) close(true);
    var el = shell(o);
    cur = { id: id, o: o, el: el, sc: el.querySelector('.st-scroll'), top: el.querySelector('.st-top'), maps: [], charts: [] };
    var me = cur;
    document.body.classList.add('story-open');
    requestAnimationFrame(function () { requestAnimationFrame(function () { el.classList.add('open'); }); });
    setTimeout(function () { if (cur === me) document.body.classList.add('story-on'); }, 950);
    el.addEventListener('click', function (ev) {
      var b = ev.target.closest('button');
      if (!b) return;
      if (b.classList.contains('st-back') || b.classList.contains('st-close2')) o.onClose ? o.onClose() : close();
      else if (b.dataset.slang && b.dataset.slang !== cur.o.lang) {
        var keep = cur.sc.scrollTop / Math.max(1, cur.sc.scrollHeight);
        cur.o.lang = b.dataset.slang; if (o.onLang) o.onLang(cur.o.lang);
        cur.ctx = context(cur.S, cur.o); stopAll(); render();
        cur.sc.scrollTop = keep * cur.sc.scrollHeight;
      }
    });
    el.addEventListener('keydown', function (ev) { if (ev.key === 'Escape') { ev.stopPropagation(); o.onClose ? o.onClose() : close(); } });
    cur.sc.addEventListener('scroll', onScroll, { passive: true });
    load(REG[id].src).then(function () {
      return load(GEOS[window.KZ_STORIES[id].geo || 'east'].src);
    }).then(function () {
      if (cur !== me) return;
      cur.S = window.KZ_STORIES[id]; cur.ctx = context(cur.S, o);
      render();
      setTimeout(function () { if (cur === me) el.classList.add('ready'); }, 380);
      el.focus({ preventScroll: true });
    }, function () { if (cur === me) cur.sc.innerHTML = '<p class="st-wait">' + UI[o.lang].fail + '</p>'; });
  }
  function stopAll() { if (cur) cur.maps.forEach(function (m) { m.stop(); }); }
  function close(now) {
    if (!cur) return;
    var me = cur, el = me.el;
    stopAll(); if (me.io) me.io.disconnect();
    cur = null;
    document.body.classList.remove('story-on');
    el.classList.remove('ready');
    el.classList.remove('open');
    if (me.o.from && me.o.from.btn && document.body.contains(me.o.from.btn)) {
      var q = me.o.from.btn.getBoundingClientRect();
      el.style.setProperty('--ox', (q.left + q.width / 2) + 'px'); el.style.setProperty('--oy', (q.top + q.height / 2) + 'px');
    }
    var done = function () { el.remove(); if (!cur) document.body.classList.remove('story-open'); };
    if (now) done(); else setTimeout(done, 820);
    if (me.o.from && me.o.from.btn && document.body.contains(me.o.from.btn)) me.o.from.btn.focus({ preventScroll: true });
  }
  var rT = 0;
  window.addEventListener('resize', function () {
    clearTimeout(rT);
    rT = setTimeout(function () { if (cur && cur.S) { cur.maps.forEach(function (m) { m.redraw(); }); onScroll(); } }, 200);
  });

  window.KZStory = {
    has: function (id) { return !!REG[id]; },
    cta: function (lang, id) { return REG[id].cta[lang]; },
    isOpen: function () { return !!cur; },
    open: open,
    close: function () { close(false); }
  };
})();
