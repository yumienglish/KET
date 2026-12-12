/* 🌾 YumiFarm 3D – Phiên bản thử nghiệm riêng cho KET
 * Gộp Vườn từ vựng + Trại gà ngữ pháp trong 1 sân 3D chung (gà di chuyển tự do, cây lớn 3D, đồ trang trí 3D).
 * Chợ (Market) và Cửa hàng (Shop) giữ tab riêng, giữ nguyên 100% dữ liệu ket-farm & quy tắc học tập.
 * Tự động fallback về bản 2D gốc (/farm/farm.js) nếu thiết bị không hỗ trợ WebGL.
 */
(function () {
  'use strict';
  var FALLBACK_2D = window.YumiFarm;
  if (!window.YumiFarm3D || !window.YumiFarm3D.isSupported()) return;

  var IMG_BASE = '/farm/';
  var VER = '2';
  var H = 3600e3, MIN = 60e3;
  var CFG = null;

  var CROPS = {
    carrot:  { name: 'carrot',     pl: 'carrots',      e: '🥕', price: 6,  unlock: 0 },
    tomato:  { name: 'tomato',     pl: 'tomatoes',     e: '🍅', price: 9,  unlock: 40 },
    straw:   { name: 'strawberry', pl: 'strawberries', e: '🍓', price: 12, unlock: 80 },
    pumpkin: { name: 'pumpkin',    pl: 'pumpkins',     e: '🎃', price: 18, unlock: 140 }
  };
  var GOODS = {
    carrot: CROPS.carrot, tomato: CROPS.tomato, straw: CROPS.straw, pumpkin: CROPS.pumpkin,
    egg:  { name: 'egg',        pl: 'eggs',        e: '🥚', price: 8 },
    gegg: { name: 'golden egg', pl: 'golden eggs', e: '🌟', price: 20 }
  };
  var CUSTOMERS_KET = [['bunny', '🐰', 'Bella'], ['bear', '🐻', 'Ben'], ['cat', '🐱', 'Kiki'],
    ['fox', '🦊', 'Fred'], ['pig', '🐷', 'Peppy'], ['duck', '🦆', 'Dot']];
  var PLOT_PRICES = [50, 80, 120];
  var STALL = [{ price: 0, n: 4 }, { price: 100, n: 6 }, { price: 200, n: 8 }];
  var DECOR = [
    { id: 'fence', name: 'Fence', e: '🪵', price: 20 }, { id: 'scare', name: 'Scarecrow', e: '🧑‍🌾', price: 30 },
    { id: 'flower', name: 'Flower bed', e: '🌷', price: 40 }, { id: 'hive', name: 'Beehive', e: '🐝', price: 60 },
    { id: 'pond', name: 'Pond', e: '💧', price: 80 }, { id: 'tree', name: 'Apple tree', e: '🌳', price: 90 },
    { id: 'mill', name: 'Windmill', e: '🌬️', price: 150 }, { id: 'barn', name: 'Big barn', e: '🏠', price: 200 }
  ];
  var EX_RATE = 10, EX_DAY = 15, GAME_CORN = 15, HEN_FEED = 3, REVIEW_AFTER = 7 * 24 * H;
  var WATER_DELAY_0 = 10 * MIN, WATER_DELAY_1 = 18 * H, WATER_DELAY_2 = 40 * H;
  var HEN_COOL_MS = 10 * MIN, HW_BONUS_CORN = 15;
  var NUM = ['zero', 'one', 'two', 'three', 'four', 'five'];

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function now() { return Date.now(); }
  function today() { return new Date().toLocaleDateString('en-CA'); }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function sfx(n) { try { CFG && CFG.sfx && CFG.sfx(n); } catch (e) {} }
  function say(t) {
    try { if (CFG && CFG.say) return CFG.say(t); } catch (e) {}
    try { var u = new SpeechSynthesisUtterance(t); u.lang = 'en-GB'; u.rate = .9; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch (e) {}
  }
  function pic(name, e, cls) {
    return '<span class="yfi ' + (cls || '') + '" data-e="' + esc(e || '') + '"><img src="' + IMG_BASE + 'img/' + name + '.webp?v=' + VER + '" alt="" draggable="false" onerror="this.parentNode.classList.add(\'yfnoimg\')"></span>';
  }
  function T(ms) { return CFG && CFG.tester ? Math.max(5e3, Math.round(ms / 720)) : ms; }
  function left(ms) {
    if (ms <= 0) return 'now';
    var m = Math.ceil(ms / MIN); if (m < 60) return m + ' min';
    var h = Math.round(m / 60); return h < 24 ? h + ' h' : Math.round(h / 24) + ' d';
  }
  function viShort(v) { var s = String(v || '').replace(/\s*\([^)]*\)/g, '').split(/[;,]/)[0].trim(); return s || v; }

  /* ---------- trạng thái (giữ 100% schema ket-farm) ---------- */
  var S = null;
  function blank() {
    return { v: 2, corn: 0, made: 0, nPlots: 6, plots: [], seeds: { carrot: 1 }, barn: {}, words: {}, hens: {},
      stall: { lvl: 0, day: '', served: 0 }, decor: [], ex: { day: '', n: 0 }, games: { day: '', n: 0 },
      boosts: 1, hwDone: {}, harvested: 0, eggs: 0, sold: 0, updatedAt: 0 };
  }
  function load() {
    var d = null; try { d = JSON.parse(localStorage.getItem(CFG.key)); } catch (e) {}
    var b = blank();
    if (d && typeof d === 'object') {
      if (d.boosts == null) d.boosts = 1;
      if (!d.hwDone || typeof d.hwDone !== 'object') d.hwDone = {};
      S = Object.assign(b, d);
    } else {
      S = b;
    }
    while (S.plots.length < S.nPlots) S.plots.push(null);
    return S;
  }
  function save() {
    S.updatedAt = now();
    try { localStorage.setItem(CFG.key, JSON.stringify(S)); } catch (e) {}
  }
  function earn(n) { S.corn += n; S.made += n; }

  /* ---------- từ vựng ---------- */
  function wordsMap() { var m = {}; (CFG.words || []).concat(CFG.extra || []).forEach(function (w) { if (!m[w.k]) m[w.k] = w; }); return m; }
  function W(k) { return wordsMap()[k] || { k: k, w: k, vi: '' }; }
  function hasPic(w) { return !!(w.pic || w.e); }
  function wordPic(w, cls) { return w.pic ? '<img class="' + (cls || 'yfwp') + '" src="' + esc(w.pic) + '" alt="">' : '<span class="' + (cls || 'yfwp') + ' yfemo">' + esc(w.e || '❓') + '</span>'; }
  function growing() { var a = []; S.plots.forEach(function (p) { if (p) a.push(p.k); }); return a; }
  function nextWord() {
    var g = growing(), t = now();
    var fresh = (CFG.words || []).filter(function (w) { return g.indexOf(w.k) < 0 && !(S.words[w.k] && S.words[w.k].h); });
    if (fresh.length) return fresh[0].k;
    var old = (CFG.words || []).filter(function (w) { var r = S.words[w.k]; return g.indexOf(w.k) < 0 && r && r.h && t - r.h >= T(REVIEW_AFTER); })
      .sort(function (a, b) { return S.words[a.k].h - S.words[b.k].h; });
    return old.length ? old[0].k : null;
  }
  function wrongWords(k, n, field) {
    var me = W(k), seen = {}, out = [];
    seen[String(field === 'vi' ? viShort(me.vi) : me[field] || '').toLowerCase()] = 1;
    var pool = shuffle(CFG.words || []).concat(shuffle(CFG.extra || []));
    for (var i = 0; i < pool.length && out.length < n; i++) {
      var w = pool[i], key = String(field === 'vi' ? viShort(w.vi) : field === 'pic' ? (w.pic || w.e) : w.w).toLowerCase();
      if (w.k === k || !key || seen[key]) continue;
      if (field === 'pic' && !hasPic(w)) continue;
      seen[key] = 1; out.push(w);
    }
    return out;
  }
  function spellable(w) { return /^[a-z]{3,10}$/.test(w.w || ''); }

  /* ---------- bảng câu hỏi (bottom sheet) ---------- */
  function sheet(html, cls) {
    var ov = document.createElement('div'); ov.className = 'yfq ' + (cls || '');
    ov.innerHTML = '<div class="yfqc"><button class="yfqx" type="button" aria-label="Close">✕</button>' + html + '</div>';
    document.body.appendChild(ov);
    ov.addEventListener('click', function (e) { if (e.target === ov || e.target.closest('.yfqx')) close(); });
    function close() { ov.remove(); if (sheet.onclose) { var f = sheet.onclose; sheet.onclose = null; f(); } }
    return { el: ov, body: $('.yfqc', ov), close: close };
  }
  function mcq(box, opts, ans, cb, after) {
    var area = document.createElement('div'); area.className = 'yfopts' + (opts.some(function (o) { return o.pic; }) ? ' pics' : '');
    area.innerHTML = opts.map(function (o) { return '<button class="yfopt" type="button" data-v="' + esc(o.v) + '">' + o.html + '</button>'; }).join('');
    box.appendChild(area);
    var done = false;
    area.addEventListener('click', function (e) {
      var b = e.target.closest('.yfopt'); if (!b || done) return; done = true;
      var right = b.dataset.v === String(ans);
      $$('.yfopt', area).forEach(function (x) { x.disabled = true; if (x.dataset.v === String(ans)) x.classList.add('yfok'); });
      if (!right) b.classList.add('yfbad');
      sfx(right ? 'ok' : 'bad');
      if (after) after(right);
      cb(right);
    });
  }
  function spell(box, word, cb) {
    var extra = shuffle('abcdefghijklmnopqrstuvwxyz'.split('').filter(function (c) { return word.indexOf(c) < 0; })).slice(0, 2);
    var tiles = shuffle(word.split('').concat(extra));
    var area = document.createElement('div'); area.className = 'yfspell';
    area.innerHTML = '<div class="yfslots">' + word.split('').map(function () { return '<i></i>'; }).join('') + '</div>' +
      '<div class="yftiles">' + tiles.map(function (c, i) { return '<button type="button" class="yft" data-i="' + i + '">' + c + '</button>'; }).join('') +
      '<button type="button" class="yft back" aria-label="Delete">⌫</button></div>';
    box.appendChild(area);
    var got = [], done = false;
    function draw() { $$('.yfslots i', area).forEach(function (s, i) { s.textContent = got[i] != null ? tiles[got[i]] : ''; }); }
    area.addEventListener('click', function (e) {
      var b = e.target.closest('.yft'); if (!b || done) return;
      if (b.classList.contains('back')) { var j = got.pop(); if (j != null) $('.yft[data-i="' + j + '"]', area).disabled = false; draw(); return; }
      got.push(+b.dataset.i); b.disabled = true; sfx('pop'); draw();
      if (got.length === word.length) {
        done = true;
        var typed = got.map(function (i) { return tiles[i]; }).join(''), right = typed === word;
        $('.yfslots', area).classList.add(right ? 'yfok' : 'yfbad');
        if (!right) area.insertAdjacentHTML('beforeend', '<div class="yfans">✅ ' + esc(word) + '</div>');
        $$('.yft', area).forEach(function (x) { x.disabled = true; });
        sfx(right ? 'ok' : 'bad'); cb(right);
      }
    });
  }
  function nextBtn(box, label, fn, delayMs) {
    var b = document.createElement('button'); b.type = 'button'; b.className = 'yfbtn yfgo'; b.textContent = label;
    b.onclick = fn; box.appendChild(b);
    if (delayMs > 0) {
      b.disabled = true;
      setTimeout(function () { b.disabled = false; try { b.focus(); } catch (e) {} }, delayMs);
    } else {
      b.focus();
    }
    return b;
  }

  /* ---------- 🌱 VƯỜN (logic + hiệu ứng 3D) ---------- */
  function plotState(p) {
    if (!p) return 'empty';
    if (p.st >= 3) return 'ripe';
    var t = now();
    if (t >= p.due) return t - p.due > T(48 * H) || p.wilt ? 'thirsty' : 'due';
    return 'wait';
  }
  function tapPlot(i) {
    var p = S.plots[i], s = plotState(p);
    if (s === 'empty') return plantFlow(i);
    if (s === 'ripe') return harvest(i);
    if (s === 'due' || s === 'thirsty') return waterFlow(i);
    var w = W(p.k);
    var q = sheet('<div class="yfqh">' + pic(p.st ? (p.st === 1 ? 'sprout' : 'young') : 'soilw', '🌱', 'yfbig') + '<b>Growing: ' + esc(w.w) + ' (' + p.st + '/3)</b></div>' +
      '<p class="yfc">Come back in <b>' + left(p.due - now()) + '</b> to water it 💧<small class="yfvn">Ôn cách quãng giúp nhớ lâu: quay lại sau ' + left(p.due - now()) + ' để tưới.</small></p><div class="yfbtns-row" id="yfWaitBtns"></div>');
    var row = $('#yfWaitBtns', q.body);
    if (S.boosts > 0) {
      var bb = document.createElement('button'); bb.type = 'button'; bb.className = 'yfbtn yfblue';
      bb.textContent = '⚡ Water now (' + S.boosts + ' left)';
      bb.onclick = function () {
        S.boosts--; p.due = now(); save(); sfx('pop'); q.close(); render(); waterFlow(i);
      };
      row.appendChild(bb);
    }
    var ok = document.createElement('button'); ok.type = 'button'; ok.className = 'yfbtn yfgo'; ok.textContent = 'OK';
    ok.onclick = q.close; row.appendChild(ok);
  }
  function plantFlow(i) {
    var k = nextWord();
    if (!k) {
      var wkMsg = CFG.nextWeek ? 'Finish Week ' + CFG.nextWeek + ' homework to unlock new seeds + ⚡ Magic Can!' : 'Do this week’s homework to get new seeds 🌱';
      var q0 = sheet('<div class="yfqh">' + pic('seeds', '🌰', 'yfbig') + '<b>No new seeds yet</b></div><p class="yfc">All your words are growing! ' + esc(wkMsg) + '<small class="yfvn">Hết từ mới để gieo. Hoàn thành bài tập tuần để mở thêm hạt giống nhé!</small></p>');
      return nextBtn(q0.body, 'OK', q0.close);
    }
    var crops = Object.keys(CROPS).filter(function (c) { return S.seeds[c]; });
    var q = sheet('<div class="yfqh">' + pic('seeds', '🌰', 'yfbig') + '<b>Choose a seed</b></div><div class="yfseeds">' + crops.map(function (c) {
      return '<button type="button" class="yfseed" data-c="' + c + '">' + pic(c, CROPS[c].e, 'mid') + '<b>' + CROPS[c].name + '</b><small>sells ' + CROPS[c].price + ' 🌽</small></button>';
    }).join('') + '</div>' + (crops.length < 4 ? '<p class="yfc yfsm">More seeds in the 🛒 Shop</p>' : ''));
    q.body.addEventListener('click', function (e) {
      var b = e.target.closest('.yfseed'); if (!b) return;
      learnCard(q, k, b.dataset.c, i);
    });
  }
  function learnCard(q, k, crop, i) {
    var w = W(k);
    q.body.innerHTML = '<button class="yfqx" type="button" aria-label="Close">✕</button><div class="yfqh"><b>🌱 New word for your ' + CROPS[crop].name + '</b></div>' +
      '<div class="yflearn">' + (hasPic(w) ? wordPic(w, 'yfwp yfbig') : '') + '<div class="lw"><b>' + esc(w.w) + '</b> <button type="button" class="yfsay" aria-label="Listen">🔊</button></div>' +
      (w.ipa ? '<div class="ipa">' + esc(w.ipa) + '</div>' : '') + '<div class="lvi">' + esc(w.vi) + '</div></div>' +
      '<p class="yfc yfsm">Remember it! Water in <b>10 min</b> by answering about this word.<small class="yfvn">Nhớ từ này nhé: 10 phút nữa quay lại tưới cây (hoặc dùng ⚡ bình tưới thần).</small></p>';
    $('.yfsay', q.body).onclick = function () { say(w.w); };
    say(w.w);
    nextBtn(q.body, 'Plant it! 🌱', function () {
      S.plots[i] = { k: k, crop: crop, st: 0, due: now() + T(WATER_DELAY_0), at: now(), wilt: 0 };
      S.words[k] = Object.assign({ ok: 0, bad: 0 }, S.words[k] || {}); S.words[k].planted = now();
      save(); sfx('pop'); q.close(); render();
      SCENE && SCENE.fxPlot(i, 'plant');
    });
  }
  function waterFlow(i) {
    var p = S.plots[i], w = W(p.k), q = sheet('<div class="yfqh">' + pic('can', '🚿', 'mid') + '<b>Water your ' + CROPS[p.crop].name + '</b></div><div class="yfask"></div>');
    var box = $('.yfask', q.body), mode = p.st;
    if (mode === 2 && !spellable(w)) mode = 3;
    function done(right) {
      var r = S.words[p.k] = Object.assign({ ok: 0, bad: 0 }, S.words[p.k] || {});
      if (right) {
        r.ok++; p.st++; p.wilt = 0; earn(1);
        p.due = p.st === 1 ? now() + T(WATER_DELAY_1) : p.st === 2 ? now() + T(WATER_DELAY_2) : now();
        box.insertAdjacentHTML('beforeend', '<div class="yffb yfok">' + (p.st >= 3 ? '🎉 It’s ready to harvest!' : '💧 Great! It grew! Come back in ' + left(p.due - now()) + '.') + ' <b>+1 🌽</b>' +
          (p.st < 3 ? '<small class="yfvn">Cây lớn rồi! Quay lại sau ' + left(p.due - now()) + ' để tưới tiếp.</small>' : '') + '</div>');
        SCENE && SCENE.fxPlot(i, 'water');
      } else {
        r.bad++; p.wilt = 1; p.due = now() + T(10 * MIN);
        box.insertAdjacentHTML('beforeend', '<div class="yffb yfbad">🥀 Oops! <b>' + esc(w.w) + '</b> = ' + esc(w.vi) + '<small class="yfvn">Chưa đúng. Đọc lại từ này, 10 phút nữa tưới lại nha.</small></div>');
        say(w.w);
      }
      save(); render();
      nextBtn(box, 'OK', q.close);
    }
    if (mode === 0) {
      box.innerHTML = '<div class="yfprompt"><b class="bigw">' + esc(w.w) + '</b> <button type="button" class="yfsay">🔊</button><div class="yfph">What does it mean?</div></div>';
      var ws = wrongWords(p.k, 3, 'vi').concat([w]);
      mcq(box, shuffle(ws).map(function (o) { return { v: o.k, html: esc(viShort(o.vi)) }; }), p.k, done);
      say(w.w);
    } else if (mode === 1) {
      box.innerHTML = '<div class="yfprompt">' + (hasPic(w) ? wordPic(w, 'yfwp mid') : '') + '<div class="yfvi">' + esc(viShort(w.vi)) + '</div><div class="yfph">Which English word?</div></div>';
      mcq(box, shuffle(wrongWords(p.k, 3, 'w').concat([w])).map(function (o) { return { v: o.k, html: esc(o.w) }; }), p.k, done, function () { say(w.w); });
    } else if (mode === 2) {
      box.innerHTML = '<div class="yfprompt">' + (hasPic(w) ? wordPic(w, 'yfwp mid') : '') + '<div class="yfvi">' + esc(viShort(w.vi)) + '</div><button type="button" class="yfsay">🔊</button><div class="yfph">Spell the word!</div></div>';
      spell(box, w.w, done); say(w.w);
    } else {
      box.innerHTML = '<div class="yfprompt"><button type="button" class="yfsay yfbig">🔊</button><div class="yfph">Listen. Which one do you hear?</div>' +
        '<button type="button" class="yflink" id="yfNoSnd">🔇 No sound? Show hint</button><div id="yfAltHint" hidden></div></div>';
      mcq(box, shuffle(wrongWords(p.k, 3, 'w').concat([w])).map(function (o) { return { v: o.k, html: esc(o.w) }; }), p.k, done);
      var ns = $('#yfNoSnd', box);
      if (ns) ns.onclick = function () {
        ns.remove();
        var ah = $('#yfAltHint', box); ah.hidden = false;
        ah.innerHTML = (hasPic(w) ? wordPic(w, 'yfwp mid') : '') + '<div class="yfvi">' + esc(viShort(w.vi)) + '</div>';
      };
      say(w.w);
    }
    var sb = $('.yfsay', box); if (sb) sb.onclick = function () { say(w.w); };
  }
  function harvest(i) {
    var p = S.plots[i], w = W(p.k);
    S.barn[p.crop] = (S.barn[p.crop] || 0) + 1; S.harvested++;
    var r = S.words[p.k] = Object.assign({ ok: 0, bad: 0 }, S.words[p.k] || {}); r.h = now(); r.n = (r.n || 0) + 1;
    S.plots[i] = null; save(); sfx('win');
    SCENE && SCENE.fxPlot(i, 'harvest');
    var q = sheet('<div class="yfqh">' + pic(p.crop, CROPS[p.crop].e, 'yfbig yfpop') + '<b>You harvested a ' + CROPS[p.crop].name + '!</b></div>' +
      '<p class="yfc">You know <b>“' + esc(w.w) + '”</b> now 🧠 Sell it at the 🏪 Market!<small class="yfvn">Em đã thuộc từ này. Mang ra chợ bán lấy 🌽 nhé!</small></p>');
    nextBtn(q.body, 'Yay! 🎉', function () { q.close(); });
    render();
  }

  /* ---------- 🐔 GÀ NGỮ PHÁP ---------- */
  function henList() {
    var by = {};
    (CFG.gram || []).forEach(function (g) { (by[g.pt] = by[g.pt] || []).push(g); });
    return Object.keys(CFG.points || {}).filter(function (pt) { return (by[pt] || []).length >= 3; }).map(function (pt) { return { pt: pt, items: by[pt], P: CFG.points[pt] }; });
  }
  function henOf(pt) {
    var h = S.hens[pt] || (S.hens[pt] = {}), def = { day: '', fed: 0, wrong: 0, egg: 0, perfect: 0, gold: 0, laid: 0, bad: {}, coolUntil: 0 };
    for (var f in def) if (h[f] == null) h[f] = def[f];
    if (h.day !== today()) { h.day = today(); h.fed = 0; h.wrong = 0; h.coolUntil = 0; }
    return h;
  }
  function blankOut(s, g) {
    var re = new RegExp('(^|[^A-Za-z’\'])(' + g.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')(?![A-Za-z’\'])');
    return re.test(s) ? s.replace(re, '$1_____') : s.replace(g, '_____');
  }
  function tapHen(pt) {
    var x = henList().filter(function (y) { return y.pt === pt; })[0]; if (!x) return;
    var h = henOf(pt);
    if (h.fed >= HEN_FEED) {
      if (h.egg) { collectEgg(pt); return; }
      toast('😴 ' + x.P.name + ' is full today! Come back tomorrow.');
      return;
    }
    feedFlow(pt);
  }
  function feedFlow(pt) {
    var x = henList().filter(function (y) { return y.pt === pt; })[0]; if (!x) return;
    var h = henOf(pt);
    if (h.coolUntil > now()) { toast('🐔 ' + x.P.name + ' is resting for ' + left(h.coolUntil - now()) + '!'); return; }
    var last = [], consecWrong = 0;
    var q = sheet('<div class="yfqh">' + pic(h.gold ? 'hen-gold' : 'hen', '🐔', 'mid') + '<b>' + esc(x.P.name) + '</b><span class="yfgrain" id="yfGr"></span></div><div class="yfask"></div>');
    var box = $('.yfask', q.body);
    function gr() { $('#yfGr', q.body).innerHTML = Array.apply(null, Array(HEN_FEED)).map(function (_, j) { return '<i class="' + (j < h.fed ? 'yfon' : '') + '"></i>'; }).join(''); }
    function one() {
      gr();
      var c = shuffle(x.items.filter(function (it) { return last.indexOf(it.id) < 0; }))
        .sort(function (a, b) { return (h.bad[b.id] || 0) - (h.bad[a.id] || 0); });
      var it = c[0] && (h.bad[c[0].id] && Math.random() < .6 ? c[0] : pick(c.slice(0, Math.max(3, c.length)))) || pick(x.items);
      last = last.concat(it.id).slice(-2);
      box.innerHTML = '<div class="yfprompt yfgr"><div class="yfsent">' + esc(blankOut(it.s, it.g)).replace('_____', '<i class="yfgap">_____</i>') + '</div><div class="yfph">Choose the right word</div></div>';
      mcq(box, shuffle([it.g].concat(it.x)).map(function (o) { return { v: o, html: esc(o) }; }), it.g, function (right) {
        if (right) { h.fed++; consecWrong = 0; sfx('pop'); SCENE && SCENE.fxHen(pt, 'feed'); }
        else { h.wrong++; consecWrong++; h.bad[it.id] = (h.bad[it.id] || 0) + 1; }
        $('.yfsent', box).innerHTML = esc(blankOut(it.s, it.g)).replace('_____', '<b class="yffill ' + (right ? 'yfok' : 'yfbad') + '">' + esc(it.g) + '</b>');
        say(it.s);
        var cooled = !right && consecWrong >= 2;
        if (!right) {
          box.insertAdjacentHTML('beforeend', '<div class="yffb yfbad">💡 ' + esc(it.h || x.P.tip || '') +
            (cooled ? '<small class="yfvn">Sai 2 câu liên tiếp rồi! Đọc kỹ mẹo trên, 10 phút nữa cho gà ăn tiếp nha 🐔</small>' : '') + '</div>');
        }
        if (cooled) { h.coolUntil = now() + T(HEN_COOL_MS); }
        var fullNow = h.fed >= HEN_FEED;
        if (fullNow) {
          h.egg++; h.laid++;
          if (!h.wrong) { h.perfect++; if (h.perfect >= 3 && !h.gold) { h.gold = 1; box.insertAdjacentHTML('beforeend', '<div class="yffb yfgold">✨ 3 perfect days — your hen turned GOLDEN! Golden eggs sell for more!</div>'); } }
          box.insertAdjacentHTML('beforeend', '<div class="yffb yfok">🥚 Your hen laid ' + (h.gold ? 'a golden egg' : 'an egg') + '! Tap the egg next to the coop to collect it.' +
            (h.wrong ? '<small class="yfvn">Hôm nay sai ' + h.wrong + ' câu – mai không sai câu nào để tiến tới gà vàng nha!</small>' : '') + '</div>');
          sfx('win');
          SCENE && SCENE.fxHen(pt, 'egg');
        }
        gr(); save(); render();
        var pause = !right && !cooled ? (CFG && CFG.tester ? 400 : 2500) : 0;
        nextBtn(box, fullNow ? 'Done 🎉' : cooled ? 'OK, I’ll review 📖' : 'Next ▶', function () {
          (fullNow || cooled) ? q.close() : one();
        }, pause);
      });
    }
    one();
  }
  function collectEgg(pt) {
    var h = henOf(pt); if (!h.egg) return;
    var k = h.gold ? 'gegg' : 'egg', n = h.egg;
    S.barn[k] = (S.barn[k] || 0) + n; S.eggs += n; h.egg = 0; save(); sfx('pop');
    SCENE && SCENE.fxHen(pt, 'egg');
    toast((k === 'gegg' ? '🌟 +' : '🥚 +') + n + ' collected! Sell at the 🏪 Market.');
    render();
  }

  /* ---------- 📋 DANH SÁCH NHANH (mở từ nút List hoặc bấm vào Chuồng gà 3D) ---------- */
  function openQuickList(focusSec) {
    var L = henList();
    var plotsHtml = S.plots.map(function (p, i) {
      var st = plotState(p), w = p ? W(p.k) : null;
      var title = p ? (CROPS[p.crop].e + ' ' + esc(w.w)) : ('🟫 Plot #' + (i + 1) + ' (Empty)');
      var sub = st === 'empty' ? 'Tap to plant a new word' : st === 'ripe' ? 'Ready to harvest!' : (st === 'due' || st === 'thirsty') ? 'Needs water (' + p.st + '/3)' : ('Growing ' + p.st + '/3 · ' + left(p.due - now()));
      var btn = st === 'empty' ? '<button class="yfbtn yfgo" data-qp="' + i + '">Plant 🌱</button>'
        : st === 'ripe' ? '<button class="yfbtn yfgo" data-qp="' + i + '">Harvest 🧺</button>'
        : (st === 'due' || st === 'thirsty') ? '<button class="yfbtn yfblue" data-qp="' + i + '">Water 💧</button>'
        : '<button class="yfbtn" data-qp="' + i + '">⏳ ' + left(p.due - now()) + '</button>';
      return '<div class="yf3-row"><div class="rmain"><b>' + title + '</b><small>' + sub + '</small></div>' + btn + '</div>';
    }).join('');

    var hensHtml = L.length ? L.map(function (x) {
      var h = henOf(x.pt), full = h.fed >= HEN_FEED, cool = !full && h.coolUntil > now();
      var sub = (h.gold ? '✨ Golden hen' : '⭐ ' + Math.min(h.perfect, 3) + '/3 perfect days') + ' · fed ' + h.fed + '/' + HEN_FEED;
      var btns = (h.egg ? '<button class="yfbtn yfgo" data-qe="' + x.pt + '">' + (h.gold ? '🌟' : '🥚') + ' ×' + h.egg + '</button>' : '') +
        (full ? '<span class="yfbtn yflite">😴 Full</span>'
          : cool ? '<span class="yfbtn yflite">⏳ ' + left(h.coolUntil - now()) + '</span>'
          : '<button class="yfbtn yfgo" data-qh="' + x.pt + '">Feed 🌾</button>');
      return '<div class="yf3-row' + (h.gold ? ' yfgold' : '') + '"><div class="rmain"><b>' + (h.gold ? '🐓 ' : '🐔 ') + esc(x.P.name) + '</b><small>' + sub + '</small></div>' + btns + '</div>';
    }).join('') : '<p class="yfc yfsm">Finish Week 1 homework to unlock grammar hens!</p>';

    var q = sheet('<div class="yfqh"><b>📋 Farm Overview</b></div>' +
      (focusSec === 'hens'
        ? '<div class="yf3-sec">🐔 Grammar Hens (' + L.length + ')</div><div class="yf3-list">' + hensHtml + '</div><div class="yf3-sec">🌱 Garden Plots (' + S.plots.length + ')</div><div class="yf3-list">' + plotsHtml + '</div>'
        : '<div class="yf3-sec">🌱 Garden Plots (' + S.plots.length + ')</div><div class="yf3-list">' + plotsHtml + '</div><div class="yf3-sec">🐔 Grammar Hens (' + L.length + ')</div><div class="yf3-list">' + hensHtml + '</div>'));

    q.body.addEventListener('click', function (e) {
      var qp = e.target.closest('[data-qp]'); if (qp) { q.close(); tapPlot(+qp.dataset.qp); return; }
      var qh = e.target.closest('[data-qh]'); if (qh) { q.close(); feedFlow(qh.dataset.qh); return; }
      var qe = e.target.closest('[data-qe]'); if (qe) { q.close(); collectEgg(qe.dataset.qe); return; }
    });
  }

  /* ---------- 🏪 CHỢ (tab riêng) ---------- */
  function stock() { return Object.keys(GOODS).filter(function (g) { return S.barn[g] > 0; }); }
  function custToday() { if (S.stall.day !== today()) { S.stall.day = today(); S.stall.served = 0; } return STALL[S.stall.lvl].n - S.stall.served; }
  function qty(n, g) { var G = GOODS[g]; return n === 1 ? (/^[aeiou]/.test(G.name) ? 'an ' : 'a ') + G.name : NUM[n] + ' ' + G.pl; }
  function makeOrder() {
    var st = shuffle(stock());
    var types = st.slice(0, Math.min(st.length, Math.random() < .35 ? 1 : 2));
    var items = types.map(function (g) { return { g: g, n: 1 + Math.floor(Math.random() * Math.min(S.barn[g], 4)) }; });
    var list = items.map(function (it) { return qty(it.n, it.g); });
    var phr = list.length > 1 ? list.slice(0, -1).join(', ') + ' and ' + list[list.length - 1] : list[0];
    var notG = Object.keys(GOODS).filter(function (g) { return types.indexOf(g) < 0 && g !== 'gegg'; });
    var T1 = ['Hello! Could I have ' + phr + ', please?', 'Hi there! I’d like ' + phr + ', please.', 'Good morning! I need ' + phr + ' for my picnic.'];
    if (notG.length) { var ng = pick(notG); T1.push('I don’t need any ' + GOODS[ng].pl + ' today. Just ' + phr + ', please.'); T1.push('Have you got any ' + GOODS[ng].pl + '? Oh, never mind. I’ll take ' + phr + '.'); }
    return { items: items, text: pick(T1), c: pick(CUSTOMERS_KET) };
  }
  function marketHtml() {
    var st = stock(), left_ = custToday();
    var inv = Object.keys(GOODS).map(function (g) { return S.barn[g] ? '<span class="yfinv">' + pic(g, GOODS[g].e, 'ico') + '<b>' + S.barn[g] + '</b></span>' : ''; }).join('');
    return '<div class="yfstall">' + pic(S.stall.lvl ? 'stall2' : 'stall1', '🏪', 'stall') +
      '<div class="yfsign">👥 Customers today: <b>' + Math.max(0, left_) + '</b> / ' + STALL[S.stall.lvl].n + '</div></div>' +
      '<div class="yfbarn"><b>🧺 Your goods:</b> ' + (inv || '<i>nothing yet</i>') + '</div>' +
      (left_ <= 0 ? '<div class="yfhint">🌙 The market is closed. Come back tomorrow!<small class="yfvn">Hôm nay hết khách rồi. Mai quay lại nha!</small></div>'
        : !st.length ? '<div class="yfhint">🥕 No goods to sell. Harvest plants 🌱 and collect eggs 🐔 in Farm 3D first!<small class="yfvn">Chưa có hàng. Qua sân 3D thu hoạch rau và nhặt trứng trước nhé!</small></div>'
        : '<button type="button" class="yfbtn yfgo yfbig" id="yfNext">Open the shop ▶ next customer</button><div class="yfhint yfsm">Read the order carefully — the right goods and the right number!<small class="yfvn">Đọc kỹ khách gọi gì, bao nhiêu.</small></div>');
  }
  function serveFlow() {
    if (custToday() <= 0 || !stock().length) return;
    var o = makeOrder(), tries = 0, basket = {};
    var q = sheet('<div class="yfcust">' + pic('c-' + o.c[0], o.c[1], 'cust') + '<div class="yfbub"><small>' + esc(o.c[2]) + '</small><span class="ord">' + esc(o.text) + '</span> <button type="button" class="yfsay">🔊</button></div></div>' +
      '<div class="yfbasket" id="yfBk"></div><div class="yfgoods">' + stock().map(function (g) {
        return '<button type="button" class="yfgood" data-g="' + g + '">' + pic(g, GOODS[g].e, 'mid') + '<small>' + GOODS[g].name + ' · ' + S.barn[g] + '</small></button>';
      }).join('') + '</div><div class="yfask"></div>', 'market');
    var box = $('.yfask', q.body);
    $('.yfsay', q.body).onclick = function () { say(o.text); };
    function drawB() {
      var ks = Object.keys(basket).filter(function (g) { return basket[g]; });
      $('#yfBk', q.body).innerHTML = '<b>🧺</b> ' + (ks.length ? ks.map(function (g) { return '<button type="button" class="yfchip" data-g="' + g + '">' + GOODS[g].e + ' × ' + basket[g] + ' <i>✕</i></button>'; }).join('') : '<i class="yfmut">Tap the goods to fill the basket</i>');
    }
    drawB();
    var btn = nextBtn(box, 'Serve ✔', serve);
    q.body.addEventListener('click', function (e) {
      var g = e.target.closest('.yfgood'), c = e.target.closest('.yfchip');
      if (g && !q.done) { var k = g.dataset.g; if ((basket[k] || 0) < S.barn[k]) { basket[k] = (basket[k] || 0) + 1; sfx('pop'); drawB(); } }
      if (c && !q.done) { basket[c.dataset.g]--; drawB(); }
    });
    function serve() {
      var ok = o.items.every(function (it) { return basket[it.g] === it.n; }) && Object.keys(basket).every(function (g) { return !basket[g] || o.items.some(function (it) { return it.g === g; }); });
      tries++;
      var old = $('.yffb', box); if (old) old.remove();
      if (ok) {
        q.done = true; btn.remove();
        var pay = o.items.reduce(function (s, it) { return s + GOODS[it.g].price * it.n; }, 0), tip = tries === 1 ? Math.ceil(pay * .2) : 0;
        o.items.forEach(function (it) { S.barn[it.g] -= it.n; });
        earn(pay + tip); S.sold += o.items.reduce(function (s, it) { return s + it.n; }, 0); S.stall.served++; save(); render(); sfx('win');
        box.insertAdjacentHTML('beforeend', '<div class="yffb yfok">😄 Thank you! <b>+' + pay + ' 🌽</b>' + (tip ? ' + tip <b>' + tip + ' 🌽</b>' : '') + '</div>');
        bonusQ(box, q);
      } else if (tries < 2) {
        sfx('bad');
        $('.ord', q.body).innerHTML = hl(o);
        box.insertAdjacentHTML('afterbegin', '<div class="yffb yfbad">🤔 Hmm, that’s not what I asked for. Read again!<small class="yfvn">Chưa đúng món hoặc số lượng. Đọc lại (chữ tô màu) rồi thử lần nữa.</small></div>');
        say(o.text);
      } else {
        q.done = true; btn.remove(); S.stall.served++; save(); render(); sfx('bad');
        box.insertAdjacentHTML('beforeend', '<div class="yffb yfbad">😢 The customer left. They wanted: <b>' + o.items.map(function (it) { return GOODS[it.g].e + ' ' + qty(it.n, it.g); }).join(', ') + '</b></div>');
        nextBtn(box, 'OK', q.close);
      }
    }
  }
  function hl(o) {
    var t = esc(o.text);
    o.items.forEach(function (it) { var p = esc(qty(it.n, it.g)); t = t.replace(p, '<mark>' + p + '</mark>'); });
    return t;
  }
  function bonusQ(box, q) {
    var known = (CFG.words || []).filter(function (w) { return S.words[w.k] && S.words[w.k].h; });
    if (known.length < 2) return nextBtn(box, 'Next ▶', function () { q.close(); if (custToday() > 0 && stock().length) serveFlow(); });
    var w = pick(known), area = document.createElement('div'); area.className = 'yfbonus';
    area.innerHTML = '<div class="yfph">💬 “Before I go… what does <b>' + esc(w.w) + '</b> mean?” <span class="tipx">+3 🌽</span></div>';
    box.appendChild(area); say(w.w);
    mcq(area, shuffle(wrongWords(w.k, 2, 'vi').concat([w])).map(function (o) { return { v: o.k, html: esc(viShort(o.vi)) }; }), w.k, function (right) {
      if (right) { earn(3); save(); render(); }
      area.insertAdjacentHTML('beforeend', '<div class="yffb ' + (right ? 'yfok">😊 Right! +3 🌽' : 'yfbad">' + esc(w.w) + ' = ' + esc(w.vi)) + '</div>');
      nextBtn(area, custToday() > 0 && stock().length ? 'Next customer ▶' : 'Close', function () { q.close(); if (custToday() > 0 && stock().length) serveFlow(); });
    });
  }

  /* ---------- 🛒 SHOP (tab riêng – mua đồ trang trí hiện ngay trong sân 3D!) ---------- */
  function shopHtml() {
    var rows = [];
    Object.keys(CROPS).forEach(function (c) { if (CROPS[c].unlock) rows.push({ id: 'seed:' + c, art: pic(c, CROPS[c].e, 'mid'), name: CROPS[c].name + ' seeds', sub: 'sells ' + CROPS[c].price + ' 🌽 each', price: CROPS[c].unlock, own: !!S.seeds[c] }); });
    var np = S.nPlots - 6;
    if (np < PLOT_PRICES.length) rows.push({ id: 'plot', art: pic('soil', '🟫', 'mid'), name: 'More land', sub: 'one more 3D plot = one more word', price: PLOT_PRICES[np] });
    if (S.stall.lvl < STALL.length - 1) rows.push({ id: 'stall', art: pic('stall2', '🏪', 'mid'), name: 'Bigger stall', sub: STALL[S.stall.lvl + 1].n + ' customers a day', price: STALL[S.stall.lvl + 1].price });
    DECOR.forEach(function (d) { rows.push({ id: 'decor:' + d.id, art: pic('d-' + d.id, d.e, 'mid'), name: d.name, sub: '3D yard decoration', price: d.price, own: S.decor.indexOf(d.id) >= 0 }); });
    var ex = S.ex.day === today() ? S.ex.n : 0, canEx = Math.min(EX_DAY - ex, Math.floor(S.corn / EX_RATE));
    var logged = window.YumiAuth && YumiAuth.token && YumiAuth.token();
    return '<div class="yfex">' + pic('corns', '🌽', 'mid') + '<div><b>Change 🌽 → 🪙</b><small>' + EX_RATE + ' 🌽 = 1 🪙 for your wardrobe · today ' + ex + '/' + EX_DAY + ' 🪙</small></div>' +
      (logged ? '<button type="button" class="yfbtn yfgo" id="yfEx"' + (canEx > 0 ? '' : ' disabled') + '>' + (canEx > 0 ? 'Change 🌽 → 🪙' : ex >= EX_DAY ? 'Done today' : 'Need ' + EX_RATE + ' 🌽') + '</button>' : '<small>Log in to change</small>') + '</div>' +
      '<div class="yfshop">' + rows.map(function (r) {
        return '<div class="yfitem' + (r.own ? ' own' : '') + '">' + r.art + '<b>' + esc(r.name) + '</b><small>' + esc(r.sub) + '</small>' +
          (r.own ? '<span class="yfbtn yflite" aria-disabled="true">✓ Yours</span>' : '<button type="button" class="yfbtn' + (S.corn >= r.price ? ' yfgo' : '') + '" data-buy="' + r.id + '"' + (S.corn >= r.price ? '' : ' disabled') + '>' + r.price + ' 🌽</button>') + '</div>';
      }).join('') + '</div>';
  }
  function buy(id) {
    var price = 0, p = id.split(':');
    if (p[0] === 'seed') { if (S.seeds[p[1]]) return; price = CROPS[p[1]].unlock; }
    else if (p[0] === 'plot') price = PLOT_PRICES[S.nPlots - 6];
    else if (p[0] === 'stall') price = STALL[S.stall.lvl + 1].price;
    else if (p[0] === 'decor') { if (S.decor.indexOf(p[1]) >= 0) return; price = DECOR.filter(function (d) { return d.id === p[1]; })[0].price; }
    if (!price || S.corn < price) return;
    S.corn -= price;
    if (p[0] === 'seed') S.seeds[p[1]] = 1;
    else if (p[0] === 'plot') { S.nPlots++; S.plots.push(null); toast('🌱 New 3D garden plot added!'); }
    else if (p[0] === 'stall') S.stall.lvl++;
    else { S.decor.push(p[1]); toast('✨ Added to your 3D farm yard!'); }
    save(); sfx('win'); render();
  }
  function exchangeModal() {
    var ex = S.ex.day === today() ? S.ex.n : 0, maxN = Math.min(EX_DAY - ex, Math.floor(S.corn / EX_RATE));
    if (maxN <= 0 || !window.YumiAuth) return;
    var choices = [];
    if (maxN > 1) choices.push(1);
    if (maxN > 5) choices.push(5);
    choices.push(maxN);
    var q = sheet('<div class="yfqh">' + pic('corns', '🌽', 'mid') + '<b>Change 🌽 to 🪙?</b></div>' +
      '<p class="yfc yfsm">You have <b>' + S.corn + ' 🌽</b>. Today left: <b>' + (EX_DAY - ex) + ' 🪙</b>.<small class="yfvn">Đổi sang xu tủ đồ rồi không đổi ngược lại thành 🌽 được. Chọn mức muốn đổi nhé!</small></p>' +
      '<div class="yfexopts">' + choices.map(function (n, idx) {
        var cls = idx === choices.length - 1 ? 'yfbtn yfgo' : 'yfbtn yfblue';
        var lbl = (idx === choices.length - 1 && choices.length > 1 ? 'Max: ' : '') + (n * EX_RATE) + ' 🌽 → ' + n + ' 🪙';
        return '<button type="button" class="' + cls + '" data-exn="' + n + '">' + lbl + '</button>';
      }).join('') + '<button type="button" class="yfbtn" data-exn="0">Cancel</button></div>');
    q.body.addEventListener('click', function (e) {
      var b = e.target.closest('[data-exn]'); if (!b) return;
      var n = +b.dataset.exn;
      if (!n) return q.close();
      doExchange(n, b, q);
    });
  }
  function doExchange(n, btn, q) {
    if (n <= 0 || !window.YumiAuth) return;
    $$('[data-exn]', q.body).forEach(function (x) { x.disabled = true; });
    btn.textContent = '…';
    fetch(YumiAuth.url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action: 'farm', token: YumiAuth.token(), n: n, site: CFG.site }) })
      .then(function (r) { return r.json(); }).then(function (j) {
        if (!j || !j.ok) throw new Error((j && j.error) || 'Could not change coins.');
        var add = j.added || 0;
        S.corn -= add * EX_RATE; S.ex = { day: today(), n: (S.ex.day === today() ? S.ex.n : 0) + add };
        if (j.capped && !add) S.ex = { day: today(), n: EX_DAY };
        save(); q.close(); render(); sfx(add ? 'win' : 'bad');
        toast(add ? '🪙 +' + add + ' coins for your wardrobe!' : 'You already changed ' + EX_DAY + ' 🪙 today.');
        try { localStorage.removeItem(Object.keys(localStorage).filter(function (k) { return /^yumi-wallet-/.test(k); })[0]); } catch (e) {}
      }).catch(function (err) {
        q.close(); render();
        toast((err && err.message && err.message !== 'Failed to fetch') ? err.message : 'Could not connect. Try again later.');
      });
  }
  function toast(t) {
    var el = $('#yfToast'); if (!el) { el = document.createElement('div'); el.id = 'yfToast'; el.className = 'yftoast'; document.body.appendChild(el); }
    el.textContent = t; el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
    clearTimeout(toast.t); toast.t = setTimeout(function () { el.classList.remove('show'); }, 3200);
  }

  /* ---------- khung chính + vòng đời sân 3D ---------- */
  var OV = null, TAB = 'farm', SCENE = null, CAM_VIEW = 'all', LABELS_ON = true;
  var TABS = [['farm', '🌾', 'Farm 3D'], ['market', '🏪', 'Market'], ['shop', '🛒', 'Shop']];

  function buildSnapshot() {
    var plots = S.plots.map(function (p) {
      var st = plotState(p);
      return { state: st, crop: p ? p.crop : null, st: p ? p.st : 0, leftText: p ? left(p.due - now()) : '' };
    });
    var hens = henList().map(function (x) {
      var h = henOf(x.pt), full = h.fed >= HEN_FEED, cool = !full && h.coolUntil > now();
      return { pt: x.pt, name: x.P.name, fed: h.fed, egg: h.egg, gold: !!h.gold, full: full, cool: cool };
    });
    return { plots: plots, hens: hens, decor: S.decor || [] };
  }

  function badgeOf(t) {
    if (t === 'farm') {
      var pN = S.plots.filter(function (p) { var s = plotState(p); return s === 'due' || s === 'thirsty' || s === 'ripe'; }).length;
      var hN = henList().filter(function (x) { var h = henOf(x.pt); return (h.fed < HEN_FEED && !(h.coolUntil > now())) || h.egg; }).length;
      return pN + hN;
    }
    if (t === 'market') return stock().length && custToday() > 0 ? custToday() : 0;
    return 0;
  }

  function farmHudHtml() {
    var due = 0, ripe = 0, waiting = 0;
    S.plots.forEach(function (p) { var s = plotState(p); if (s === 'due' || s === 'thirsty') due++; if (s === 'ripe') ripe++; if (s === 'wait') waiting++; });
    var L = henList(), hungry = 0, eggs = 0;
    L.forEach(function (x) { var h = henOf(x.pt); if (h.fed < HEN_FEED && !(h.coolUntil > now())) hungry++; eggs += h.egg || 0; });
    var parts = [];
    if (due) parts.push('💧 ' + due);
    if (ripe) parts.push('🧺 ' + ripe);
    if (hungry) parts.push('🐔 ' + hungry);
    if (eggs) parts.push('🥚 ' + eggs);
    return '<div class="yf3-pill">' + (parts.length ? parts.join(' · ') : '🌿 All caught up!') + '</div>' +
      (S.boosts > 0 && waiting > 0 ? '<div class="yf3-pill boost">⚡ ×' + S.boosts + ' Magic Can</div>' : '') +
      '<div class="yf3-pill tip">Tap plant/hen · Drag to rotate</div>';
  }

  function destroyScene() {
    if (SCENE) { SCENE.dispose(); SCENE = null; }
  }

  function mountFarm3D(body) {
    body.innerHTML = '<div class="yf3-stage" id="yf3Stage">' +
      '<div class="yf3-hud-top" id="yf3HudTop">' + farmHudHtml() + '</div>' +
      '<div class="yf3-hud-bot">' +
        '<div class="yf3-grp">' +
          '<button type="button" class="yf3-cbtn' + (CAM_VIEW === 'all' ? ' on' : '') + '" data-cam="all">🏡 All</button>' +
          '<button type="button" class="yf3-cbtn' + (CAM_VIEW === 'garden' ? ' on' : '') + '" data-cam="garden">🌱 Garden</button>' +
          '<button type="button" class="yf3-cbtn' + (CAM_VIEW === 'hens' ? ' on' : '') + '" data-cam="hens">🐔 Hens</button>' +
        '</div>' +
        '<div class="yf3-grp">' +
          '<button type="button" class="yf3-cbtn corn" data-act="toss" title="Toss corn to call chickens">🌽 Call hens</button>' +
          '<button type="button" class="yf3-cbtn' + (LABELS_ON ? ' on' : '') + '" data-act="labels" title="Show/hide labels">🏷️</button>' +
          '<button type="button" class="yf3-cbtn list" data-act="list">📋 List</button>' +
        '</div>' +
      '</div></div>';

    var stage = $('#yf3Stage', body);
    SCENE = window.YumiFarm3D.create(stage, {
      onPlot: function (idx) { sfx('tick'); tapPlot(idx); },
      onHen: function (pt) { sfx('tick'); tapHen(pt); },
      onEgg: function (pt) { collectEgg(pt); },
      onCoop: function () { sfx('tick'); openQuickList('hens'); },
      onToss: function () { sfx('pop'); }
    });
    SCENE.setLabels(LABELS_ON);
    SCENE.sync(buildSnapshot());
    if (CAM_VIEW !== 'all') SCENE.focus(CAM_VIEW);
  }

  function render() {
    if (!OV) return;
    $('.yfcorn b', OV).textContent = S.corn;
    var bo = $('.yfboost', OV);
    if (bo) { bo.hidden = !S.boosts; $('b', bo).textContent = S.boosts; }
    $('.yftabs', OV).innerHTML = TABS.map(function (t) {
      var b = badgeOf(t[0]);
      return '<button type="button" class="yftab' + (TAB === t[0] ? ' yfon' : '') + '" data-tab="' + t[0] + '"><span>' + t[1] + '</span>' + t[2] + (b ? '<i>' + b + '</i>' : '') + '</button>';
    }).join('');

    var body = $('.yfbody', OV);
    body.className = 'yfbody t-' + TAB;
    if (TAB === 'farm') {
      if (!SCENE || !$('#yf3Stage', body)) {
        destroyScene();
        mountFarm3D(body);
      } else {
        var top = $('#yf3HudTop', body);
        if (top) top.innerHTML = farmHudHtml();
        SCENE.sync(buildSnapshot());
      }
    } else {
      destroyScene();
      body.innerHTML = TAB === 'market' ? marketHtml() : shopHtml();
    }
  }

  function open(tab) {
    if (!CFG) return;
    load();
    if (tab === 'garden' || tab === 'hens') { CAM_VIEW = tab; TAB = 'farm'; }
    else if (tab) { TAB = tab; }
    else { TAB = 'farm'; CAM_VIEW = 'all'; }
    if (OV) { destroyScene(); OV.remove(); }
    OV = document.createElement('div'); OV.className = 'yf';
    OV.innerHTML = '<div class="yfwin yf3-mode"><div class="yftop"><b class="yfttl">🌾 My Farm <span class="yf3-tag">3D</span></b>' +
      '<span class="yfboost" title="Magic Watering Cans" hidden>⚡<b>0</b></span>' +
      '<span class="yfcorn">' + pic('corn', '🌽', 'ico') + '<b>0</b></span>' +
      '<button type="button" class="yfx" aria-label="Close">✕</button></div><div class="yftabs"></div><div class="yfbody"></div></div>';
    document.body.appendChild(OV); document.documentElement.classList.add('yf-open');

    OV.addEventListener('click', function (e) {
      var t = e.target;
      if (t.closest('.yfx')) return close();
      var tb = t.closest('.yftab'); if (tb) { TAB = tb.dataset.tab; sfx('tick'); return render(); }
      var cm = t.closest('[data-cam]');
      if (cm && SCENE) {
        CAM_VIEW = cm.dataset.cam;
        $$('[data-cam]', OV).forEach(function (b) { b.classList.toggle('on', b.dataset.cam === CAM_VIEW); });
        SCENE.focus(CAM_VIEW); sfx('tick'); return;
      }
      var ac = t.closest('[data-act]');
      if (ac) {
        var a = ac.dataset.act;
        if (a === 'toss' && SCENE) { SCENE.tossCorn(); }
        else if (a === 'labels' && SCENE) { LABELS_ON = !LABELS_ON; ac.classList.toggle('on', LABELS_ON); SCENE.setLabels(LABELS_ON); SCENE.sync(buildSnapshot()); sfx('tick'); }
        else if (a === 'list') { sfx('tick'); openQuickList('plots'); }
        return;
      }
      if (t.closest('#yfNext')) return serveFlow();
      var by = t.closest('[data-buy]'); if (by) return buy(by.dataset.buy);
      var ex = t.closest('#yfEx'); if (ex) return exchangeModal();
    });
    OV._key = function (e) { if (e.key === 'Escape' && !$('.yfq')) close(); };
    document.addEventListener('keydown', OV._key);
    render();
    clearInterval(open.tm); open.tm = setInterval(function () { if (OV && !$('.yfq')) render(); }, 15e3);
  }
  function close() {
    if (!OV) return;
    destroyScene();
    document.removeEventListener('keydown', OV._key); OV.remove(); OV = null; clearInterval(open.tm);
    document.documentElement.classList.remove('yf-open');
    try { speechSynthesis.cancel(); } catch (e) {}
    if (CFG.onClose) CFG.onClose();
  }

  /* ---------- thẻ trang chủ ---------- */
  function card() {
    if (!CFG) return '';
    load();
    var locked = CFG.hwLocked && !S.plots.some(Boolean) && !S.harvested && !(CFG.words || []).length;
    if (locked) {
      var wLbl = CFG.nextWeek ? 'Week ' + CFG.nextWeek : 'your first lesson';
      return '<section class="card yfcard yflocked" id="yfCard"><div class="yfcpic">' + pic('stall1', '🏡', 'cp') + pic('hen', '🐔', 'cp2') + pic('p-carrot', '🥕', 'cp3') + '</div>' +
        '<div class="yfct"><b>🔒 🌾 My Farm <span class="yf3-tag">3D</span></b><span>Finish ' + esc(wLbl) + ' to unlock your 3D farm!</span>' +
        '<small>Hoàn thành bài tập ' + esc(wLbl) + ' để mở khoá nông trại 3D + nhận hạt giống &amp; ⚡ bình tưới thần!</small></div></section>';
    }
    if (!S.plots.some(Boolean) && !S.harvested && !(CFG.words || []).length && !henList().length) return '';
    var pDue = S.plots.filter(function (p) { var s = plotState(p); return s === 'due' || s === 'thirsty' || s === 'ripe'; }).length;
    var hDue = henList().filter(function (x) { var h = henOf(x.pt); return (h.fed < HEN_FEED && !(h.coolUntil > now())) || h.egg; }).length;
    var cust = badgeOf('market');
    var todo = [];
    if (pDue) todo.push('🌱 ' + pDue + ' plant' + (pDue > 1 ? 's' : ''));
    if (hDue) todo.push('🐔 ' + hDue + ' hen' + (hDue > 1 ? 's' : ''));
    if (cust) todo.push('🏪 ' + cust + ' customer' + (cust > 1 ? 's' : ''));
    var hwLine = CFG.nextWeek ? '<small class="yfhw">🎁 Finish Week ' + esc(CFG.nextWeek) + ' → new seeds, hens, +' + HW_BONUS_CORN + ' 🌽 &amp; ⚡ Magic Can!</small>' : '';
    return '<section class="card yfcard" id="yfCard"><div class="yfcpic">' + pic('stall1', '🏡', 'cp') + pic('hen', '🐔', 'cp2') + pic('p-carrot', '🥕', 'cp3') + '</div>' +
      '<div class="yfct"><b>🌾 My Farm <span class="yf3-tag">3D</span></b><span>' + (todo.length ? 'Waiting for you: ' + todo.join(' · ') : 'Grow words &amp; raise moving hens in 3D!') + '</span>' +
      '<small>' + pic('corn', '🌽', 'ico') + ' ' + S.corn + (S.boosts ? ' · ⚡ ' + S.boosts : '') + ' · 🧠 ' + Object.keys(S.words).filter(function (k) { return S.words[k].h; }).length + ' words harvested</small>' +
      hwLine + '</div>' +
      '<button class="btn orange yfgo" id="yfGo" type="button">' + (S.plots.some(Boolean) || S.harvested ? 'Go ▶' : 'Start ▶') + '</button></section>';
  }
  var bound = false;
  function bind() {
    if (bound) return; bound = true;
    document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('#yfGo')) { sfx('tick'); open(); } });
  }

  function addCorn(n) {
    if (!CFG || !(n > 0)) return 0;
    load(); if (S.games.day !== today()) S.games = { day: today(), n: 0 };
    var g = Math.max(0, Math.min(n, GAME_CORN - S.games.n)); if (!g) return 0;
    S.games.n += g; earn(g); save(); return g;
  }
  function hwReward(weekId) {
    if (!CFG || !weekId) return null;
    load();
    var k = String(weekId);
    if (S.hwDone[k]) return null;
    S.hwDone[k] = now();
    S.boosts = (S.boosts || 0) + 1;
    earn(HW_BONUS_CORN);
    save();
    return { corn: HW_BONUS_CORN, boosts: 1 };
  }
  function stats() { if (!CFG) return {}; load(); return { corn: S.corn, boosts: S.boosts || 0, harvested: S.harvested, eggs: S.eggs, sold: S.sold, words: Object.keys(S.words).filter(function (k) { return S.words[k].h; }).length }; }

  function init(cfg) {
    CFG = cfg;
    if (!document.getElementById('yfCss')) {
      var l1 = document.createElement('link'); l1.id = 'yfCss'; l1.rel = 'stylesheet'; l1.href = IMG_BASE + 'farm.css?v=' + VER; document.head.appendChild(l1);
    }
    if (!document.getElementById('yf3Css')) {
      var l2 = document.createElement('link'); l2.id = 'yf3Css'; l2.rel = 'stylesheet'; l2.href = 'farm3d.css?v=1'; document.head.appendChild(l2);
    }
    load(); bind();
  }

  window.__YumiFarm2D = FALLBACK_2D;
  window.YumiFarm = { init: init, card: card, bind: bind, open: open, close: close, addCorn: addCorn, hwReward: hwReward, stats: stats, GAME_CORN: GAME_CORN, _S: function () { return S; }, _scene: function () { return SCENE; } };
})();
