/* =====================================================================
   KET Adventure – GAME (chủ đề vũ trụ, cho học sinh ~12 tuổi)
   âm thanh, pháo giấy, huy hiệu, bản đồ vũ trụ, Quick review
   (nạp sau app.js – dùng chung $, $$, lsGet, lsSet, LESSONS, VOCAB, say, starsOf, starRow…)
   ===================================================================== */
const SND_KEY = 'ket-sound', BADGE_KEY = 'ket-badges', REV_KEY = 'ket-review';

/* ---------- Hình vẽ ChatGPT (img/ui/*.webp) ----------
   ART = false: chưa có hình → dùng emoji. Khi đã cắt hình xong vào img/ui/ thì đổi thành true. */
const ART = true;
function uimg(name, emo, cls){
  if (!ART) return `<span class="${cls} emo">${emo}</span>`;
  return `<img class="${cls}" src="img/ui/${name}.webp" alt="" onerror="this.outerHTML='<span class=&quot;${cls} emo&quot;>${emo}</span>'">`;
}

/* ---------- Âm thanh (tự tạo bằng WebAudio, không cần file) ---------- */
let AC = null;
const soundOn = () => lsGet(SND_KEY) !== false;
const TUNES = {
  pop: [[660, .05], [990, .07]], tick: [[880, .05]], ok: [[660, .08], [880, .08], [1320, .14]],
  bad: [[200, .2]], win: [[523, .1], [659, .1], [784, .1], [1047, .34]], badge: [[784, .1], [988, .1], [1175, .1], [1568, .36]],
};
function sfx(kind){
  if (!soundOn() || !TUNES[kind]) return;
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)();
    if (AC.state === 'suspended') AC.resume();
    let t = AC.currentTime + .01;
    TUNES[kind].forEach(([f, d]) => {
      const o = AC.createOscillator(), g = AC.createGain();
      o.type = kind === 'bad' ? 'square' : 'triangle'; o.frequency.value = f;
      g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(kind === 'bad' ? .05 : .16, t + .012);
      g.gain.exponentialRampToValueAtTime(.0001, t + d);
      o.connect(g).connect(AC.destination); o.start(t); o.stop(t + d + .03); t += d * .9;
    });
  } catch (e) {}
}
function paintSnd(){
  const b = document.getElementById('sndBtn'); if (!b) return;
  b.textContent = soundOn() ? '🔊' : '🔇';
  b.title = soundOn() ? 'Sound off' : 'Sound on';
}
(function(){
  const b = document.getElementById('sndBtn'); if (!b) return;
  b.addEventListener('click', () => { lsSet(SND_KEY, !soundOn()); paintSnd(); sfx('tick'); });
  paintSnd();
})();

/* ---------- Pháo giấy ---------- */
function confetti(n){
  const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  n = reduce ? 30 : (n || 150);
  const box = document.createElement('div'); box.className = 'confetti';
  const C = ['#ff5fa8', '#ffd23f', '#2bd47d', '#3a8bff', '#7b5cff', '#ff8a3d'];
  for (let i = 0; i < n; i++){
    const p = document.createElement('i');
    p.style.left = Math.random() * 100 + 'vw'; p.style.background = C[i % C.length];
    p.style.animationDelay = Math.random() * .7 + 's'; p.style.animationDuration = 2.2 + Math.random() * 1.8 + 's';
    p.style.setProperty('--dx', Math.round(Math.random() * 200 - 100) + 'px'); p.style.setProperty('--r', Math.round(Math.random() * 900) + 'deg');
    if (i % 3 === 0) p.style.borderRadius = '50%';
    box.appendChild(p);
  }
  document.body.appendChild(box); setTimeout(() => box.remove(), 5000);
}
// gọi sau khi nộp bài (app.js)
function afterSubmit(){
  const r = S.r2 || S.r1;
  if (S.phase === 'done' && r && r.score === r.total){ confetti(50); sfx('win'); } // pháo giấy nhẹ, không chặn bấm
  else sfx('ok');
  if (S.phase === 'done'){
    if (FARM_ON && typeof WEEK_NO !== 'undefined'){
      farmInit(gameData());
      const rw = YumiFarm.hwReward('w' + WEEK_NO);
      const sum = rw && $('#summaryBox .sumr');
      if (sum) sum.insertAdjacentHTML('beforeend', `<div class="newbdg">🌾 My Farm: <b>+${rw.corn} 🌽</b> &amp; <b>+1 ⚡ Magic Watering Can</b>!</div>`);
    }
    setTimeout(() => checkBadges(true), 1200);
  }
}

/* ---------- Số liệu tổng (sao, từ, chuỗi tuần, ôn từ) ---------- */
function gameData(){
  const weeks = Object.keys(LESSONS).map(Number).filter(w => w <= OPEN_WEEK).sort((a, b) => a - b);
  const states = weeks.map(w => ({ w, L: LESSONS[w], s: lsGet(storeKey(w)) || {} }));
  const rev = Object.assign({ plays: 0, best: 0, stars: 0, days: {} }, lsGet(REV_KEY) || {});
  let lessonStars = 0, done = 0, run = 0, maxStreak = 0;
  const pool = [];
  states.forEach(x => {
    const n = starsOf(x.s); lessonStars += n;
    if (n){ done++; (x.L.newWords || []).forEach(k => { if (VOCAB[k] && !pool.includes(k)) pool.push(k); }); }
    run = x.s.phase === 'done' ? run + 1 : 0; maxStreak = Math.max(maxStreak, run);
  });
  const stars = lessonStars + rev.stars;
  return { weeks, states, rev, lessonStars, stars, words: pool.length, done, maxStreak, pool };
}

// 🌾 My Farm: 3/12/2026 chỉ bật cho tài khoản thử (IS_TESTER) – cô duyệt xong thì đổi thành: const FARM_ON = !!window.YumiFarm;
// cô 28/12/2026: dừng nông trại, ẩn cả với tài khoản thử. Mở lại = bỏ "false && "
const FARM_ON = false && !!window.YumiFarm && typeof IS_TESTER !== 'undefined' && IS_TESTER;

/* ---------- Huy hiệu (dễ đạt hơn B2, hợp tuổi 12) ---------- */
const BADGES = [
  { id: 'first', img: 1, icon: '🚀', name: 'Lift-off!', desc: 'Finish your first lesson', test: d => d.done >= 1 },
  { id: 'focus', img: 2, icon: '🎯', name: 'Super Focus', desc: 'Finish a lesson without leaving the page',
    test: d => d.states.some(x => x.s.phase === 'done' && x.s.r1 && !x.s.r1.leaves && (!x.s.r2 || x.s.r2.leaves === x.s.r1.leaves)) },
  { id: 'perfect', img: 3, icon: '💯', name: 'Perfect!', desc: 'All correct on try 1', test: d => d.states.some(x => x.s.r1 && x.s.r1.total && x.s.r1.score === x.s.r1.total) },
  { id: 'never', img: 4, icon: '💪', name: 'Never Give Up', desc: 'Fix every wrong answer', test: d => d.states.some(x => x.s.r2 && x.s.r2.score === x.s.r2.total) },
  FARM_ON ? { id: 'harvest', img: 5, icon: '🧺', name: 'First Harvest', desc: 'Harvest a word in My Farm', test: d => d.rev.best >= 8 || YumiFarm.stats().harvested >= 1 }
    : { id: 'quick', img: 5, icon: '⚡', name: 'Quick Thinker', desc: '8/10 in Quick review', test: d => d.rev.best >= 8 },
  { id: 'streak', img: 6, icon: '🔥', name: '2-Week Streak', desc: 'Finish 2 weeks in a row', test: d => d.maxStreak >= 2 },
  { id: 'stars', img: 7, icon: '🌟', name: 'Star Collector', desc: 'Get 10 stars', test: d => d.stars >= 10 },
  { id: 'words', img: 8, icon: '📚', name: 'Word Explorer', desc: 'Learn 30 new words', test: d => d.words >= 30 },
];
const badgeImg = b => uimg('badge-' + b.img, b.icon, 'bi');
const earnedBadges = d => BADGES.filter(b => b.test(d)).map(b => b.id);
// huy hiệu thu gọn: 1 dòng "🏅 My badges 2/8 ▸", bấm mới mở lưới icon nhỏ
function badgesHtml(d){
  const got = earnedBadges(d);
  return `<details class="card badges fold"><summary><h2>My badges <span class="bcount">${got.length}/${BADGES.length}</span></h2></summary>
    <div class="bgrid">${BADGES.map(b => { const on = got.includes(b.id);
      return `<div class="bdg${on ? ' on' : ''}"><span class="bwrap">${badgeImg(b)}${on ? '' : '<i class="block">🔒</i>'}</span><b>${b.name}</b><small>${b.desc}</small></div>`; }).join('')}</div></details>`;
}
// dòng báo nhỏ ở góc dưới, tự tắt ~2.5 s, không chặn bấm (thay popup che màn hình)
function ntoast(html, ms = 2600){
  let t = $('#ntoast');
  if (!t){ document.body.insertAdjacentHTML('beforeend', '<div class="ntoast" id="ntoast" role="status" hidden></div>'); t = $('#ntoast'); }
  t.innerHTML = html; t.hidden = false; t.classList.remove('show'); void t.offsetWidth; t.classList.add('show');
  clearTimeout(ntoast.tm); ntoast.tm = setTimeout(() => { t.hidden = true; }, ms);
}
// huy hiệu mới. Sau khi nộp (inline = true): ghi 1 dòng nhỏ trong thẻ điểm (không che điểm / đáp án); ở trang chủ: dòng báo nhỏ
function checkBadges(inline){
  const d = gameData(), got = earnedBadges(d), seen = lsGet(BADGE_KEY) || [];
  const fresh = got.filter(id => !seen.includes(id));
  if (!fresh.length) return;
  lsSet(BADGE_KEY, seen.concat(fresh));
  const html = '🏅 New badge: ' + fresh.map(id => `<b>${BADGES.find(x => x.id === id).name}</b>`).join(', ');
  const sum = inline && $('#summaryBox .sumr');
  if (sum) sum.insertAdjacentHTML('beforeend', `<div class="newbdg">${html}</div>`);
  else ntoast(html);
  sfx('badge');
}

/* ---------- Bản đồ vũ trụ: mỗi tuần 1 hành tinh ---------- */
const SPACE = ['🪐', '🌙', '☄️', '🛰️', '👽', '🌍', '🔭', '🌞'];
const XS = [50, 76, 50, 24];
function mapHtml(d){
  // tuần đã xong: xám nhỏ · chưa làm: có màu · tuần này: nhãn THIS WEEK cạnh nút (home-clean.css)
  const here = (typeof thisWeek === 'function' ? thisWeek(d) : null) || d.states[d.states.length - 1] || null;
  const cur = here && here.s.phase !== 'done' ? here : null;
  const rows = d.states.map(x => ({ x }));
  if (LESSONS[OPEN_WEEK + 1]) rows.push({ lock: OPEN_WEEK + 1 });
  rows.push({ exam: true });
  return `<section class="map" id="map"><h2 class="maph">My homework</h2><svg class="mpath" id="mpath" aria-hidden="true"></svg>
    ${rows.map((r, i) => {
      const X = XS[i % XS.length], dx = X === 50 ? (i % 4 === 0 ? 82 : 18) : 100 - X;
      const deco = `<span class="decowrap" style="left:${dx}%">${uimg('isle-' + ((i % 8) + 1), SPACE[i % SPACE.length], 'deco')}</span>`;
      if (r.exam) return `<div class="mrow">${deco}<div class="st lock exam" style="left:${X}%"><span class="node n4">${uimg('node-4', '🏆', 'ni')}</span><span class="slab"><b>Final stop</b><span>KET exam ⭐</span></span></div></div>`;
      if (r.lock) return `<div class="mrow">${deco}<div class="st lock" style="left:${X}%"><span class="node n3">${uimg('node-3', '🔒', 'ni')}</span><span class="slab"><b>Week ${r.lock}</b><span>Unlocks soon!</span></span></div></div>`;
      const { w, L, s } = r.x, res = s.r2 || s.r1;
      const tag = s.phase === 'done' ? `<span class="sst">${res ? res.score + '/' + res.total : 'Done'}</span>`
        : s.phase === 'retry' || s.phase === 'review' ? '<span class="sst warn">Fix wrong answers</span>'
        : s.startedAt ? '<span class="sst warn">In progress</span>' : '';
      const now = r.x === here || (typeof NEW_FROM !== 'undefined' && w >= NEW_FROM);
      return `<div class="mrow">${deco}<a class="st${s.phase === 'done' ? ' done' : ''}${cur === r.x ? ' cur' : ''}${now ? ' now' : ''}" style="left:${X}%" href="?w=${w}">
        ${now ? `<span class="wkb${X > 50 ? ' l' : ''}">This week</span>` : ''}
        <span class="node c${w % 4}">${uimg('node-' + (w % 2 ? 1 : 2), w % 2 ? '🪐' : '🌍', 'ni')}</span>
        <span class="slab"><b>Week ${w} · ${esc(L.code)}</b><span>${esc(L.title)}</span>${tag}</span></a></div>`;
    }).join('')}</section>`;
}
// vẽ đường bay nối các hành tinh (sau khi trang đã hiện)
function drawMap(){
  const m = $('#map'), svg = $('#mpath'); if (!m || !svg) return;
  const mr = m.getBoundingClientRect();
  const pts = $$('#map .node').map(n => { const r = n.getBoundingClientRect(); return [r.left - mr.left + r.width / 2, r.top - mr.top + r.height / 2]; });
  svg.setAttribute('width', mr.width); svg.setAttribute('height', mr.height); svg.setAttribute('viewBox', `0 0 ${mr.width} ${mr.height}`);
  const path = ps => ps.map((p, i) => { if (!i) return `M${p[0]},${p[1]}`; const q = ps[i - 1], my = (q[1] + p[1]) / 2; return ` C${q[0]},${my} ${p[0]},${my} ${p[0]},${p[1]}`; }).join('');
  const doneN = $$('#map .st.done').length;
  svg.innerHTML = `<path d="${path(pts)}" class="pth"/>${doneN ? `<path d="${path(pts.slice(0, doneN + 1))}" class="pth done"/>` : ''}`;
}
window.addEventListener('resize', () => { if (!LESSON) drawMap(); });

/* ---------- 🌾 My Farm (thay Quick review, 3/12/2026): vườn từ vựng + trại gà ngữ pháp + chợ – /farm/farm.js dùng chung ---------- */
// hạt giống & gà = chỉ mở theo các bài ĐÃ LÀM XONG (gắn động lực nộp BTVN); chưa xong bài 1 → hiện thẻ khoá giới thiệu
function farmInit(d){
  if (!FARM_ON) return false;
  const vw = k => ({ k, w: VOCAB[k].w, vi: VOCAB[k].vi, ipa: VOCAB[k].ipa });
  const doneWeeks = d.states.filter(x => starsOf(x.s) > 0).map(x => x.w);
  const nextUndone = d.states.find(x => x.s.phase !== 'done');
  YumiFarm.init({
    site: 'ket', key: 'ket-farm', tester: typeof IS_TESTER !== 'undefined' && IS_TESTER,
    words: d.pool.filter(k => VOCAB[k]).map(vw),
    extra: Object.keys(VOCAB).filter(k => !d.pool.includes(k)).map(vw),
    gram: typeof FARM_GRAM !== 'undefined' ? FARM_GRAM.filter(g => FARM_POINTS[g.pt] && doneWeeks.includes(FARM_POINTS[g.pt].w)) : [],
    points: typeof FARM_POINTS !== 'undefined' ? FARM_POINTS : {},
    hwLocked: d.done === 0,
    nextWeek: nextUndone ? nextUndone.w : null,
    say: t => say(t), sfx: k => sfx(k), onClose: () => { if (!LESSON) renderHome(); }
  });
  return true;
}
function farmCard(d){ return farmInit(d) ? YumiFarm.card() : reviewCard(d); }

/* ---------- Quick review: 10 từ / 90 giây (chỉ dùng khi farm.js không tải được) ---------- */
const QR_SECS = 90;
// thẻ game đang khoá (chưa xong bài nào) thì ẩn hẳn
function reviewCard(d){
  if (d.pool.length < 4) return '';
  return `<section class="card qr">${uimg('qr-1', '⚡', 'qri')}
    <div class="qrt"><b>Quick review</b><span>${Math.min(10, d.pool.length)} words · ${QR_SECS} seconds · win up to ⭐⭐⭐</span>
    ${d.rev.plays ? `<small>Best: ${d.rev.best}/10 · Played ${d.rev.plays}×</small>` : ''}</div>
    <button class="btn orange" id="qrBtn" type="button">Play ▶</button></section>`;
}
const today = () => new Date().toLocaleDateString('en-CA');
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--){ const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const viShort = v => (v.vi.replace(/\s*\([^)]*\)/g, '').trim() || v.vi);
function startReview(){
  const d = gameData(); if (d.pool.length < 4) return;
  const keys = shuffle(d.pool).slice(0, 10);
  const others = shuffle(Object.keys(VOCAB).filter(k => !keys.includes(k)));
  const Q = keys.map((k, i) => {
    const mode = i % 2 ? 'vi' : 'en';
    const wrong = shuffle(d.pool.filter(x => x !== k)).concat(others).filter(x => viShort(VOCAB[x]) !== viShort(VOCAB[k]) && VOCAB[x].w !== VOCAB[k].w);
    return { k, mode, opts: shuffle([k].concat(wrong.slice(0, 3))) };
  });
  const G = { i: 0, score: 0, left: QR_SECS, lock: false, timer: null, over: false };
  const ov = document.createElement('div'); ov.className = 'fxov game';
  ov.innerHTML = `<div class="gcard"><div class="ghead"><b>⚡ Quick review</b><span class="gsc" id="gSc">0</span><button class="gx" type="button" aria-label="Close">✕</button></div>
    <div class="gtime"><i id="gT"></i></div><div id="gBody"></div></div>`;
  document.body.appendChild(ov);
  const body = ov.querySelector('#gBody');
  const close = () => { clearInterval(G.timer); ov.remove(); document.removeEventListener('keydown', onKey); renderHome(); };
  const onKey = ev => { if (ev.key === 'Escape') close(); };
  document.addEventListener('keydown', onKey);
  ov.querySelector('.gx').onclick = close;
  function show(){
    const q = Q[G.i], v = VOCAB[q.k];
    body.innerHTML = `<div class="gno">${G.i + 1} / ${Q.length}</div>
      ${q.mode === 'en' ? `<div class="gq"><button class="gsay" type="button" aria-label="Listen">🔊</button> ${esc(v.w)}</div><div class="gh">What does it mean?</div>`
        : `<div class="gq vi">${esc(viShort(v))}</div><div class="gh">Which English word?</div>`}
      <div class="gopts">${q.opts.map(o => `<button class="gopt" type="button" data-k="${esc(o)}">${esc(q.mode === 'en' ? viShort(VOCAB[o]) : VOCAB[o].w)}</button>`).join('')}</div>`;
    if (q.mode === 'en') say(v.w);
    const s = body.querySelector('.gsay'); if (s) s.onclick = () => say(v.w);
    G.lock = false;
  }
  body.addEventListener('click', ev => {
    const b = ev.target.closest('.gopt'); if (!b || G.lock) return;
    G.lock = true;
    const q = Q[G.i], right = b.dataset.k === q.k;
    body.querySelectorAll('.gopt').forEach(x => { if (x.dataset.k === q.k) x.classList.add('ok'); });
    if (right){ G.score++; sfx('ok'); ov.querySelector('#gSc').textContent = G.score; }
    else { b.classList.add('bad'); sfx('bad'); }
    if (q.mode === 'vi') say(VOCAB[q.k].w);
    setTimeout(() => { if (G.over) return; G.i++; G.i < Q.length ? show() : end(); }, right ? 750 : 1500);
  });
  function end(){
    if (G.over) return; G.over = true;
    clearInterval(G.timer);
    if (window.YumiAvatar && G.score >= 5) YumiAvatar.gamePlayed('quick-review'); // +5 xu (≥5 câu đúng, máy chủ giới hạn 3 lượt/ngày)
    const st = G.score >= Q.length ? 3 : G.score >= Q.length * .7 ? 2 : G.score >= Q.length * .4 ? 1 : 0;
    const r = Object.assign({ plays: 0, best: 0, stars: 0, days: {} }, lsGet(REV_KEY) || {});
    const t = today(), n = r.days[t] || 0, gain = n < 3 ? st : 0; // mỗi ngày tính sao 3 lượt đầu
    r.plays++; r.best = Math.max(r.best, Q.length ? G.score : 0); r.stars += gain; r.days = { [t]: n + 1 };
    lsSet(REV_KEY, r);
    body.innerHTML = `<div class="gend">${uimg('mascot-' + (st >= 2 ? 2 : 3), st >= 2 ? '🐶🏆' : '🐶👍', 'gmas')}<div class="gbig">${G.score} / ${Q.length}</div>
      <div class="gst">${[1, 2, 3].map(i => `<span class="${i <= st ? '' : 'off'}">⭐</span>`).join('')}</div>
      <p>${G.score === Q.length ? 'Amazing! You know them all! 🏆' : G.score >= Q.length * .7 ? 'Great job! Keep it up! 💪' : 'Good try! Play again to remember more. 🌱'}</p>
      <p class="muted small">${gain ? `+${gain} ⭐ added to your stars` : st ? 'No more stars today (3 games max). Keep playing to remember the words!<small class="tr">Hôm nay em đã nhận đủ sao ôn từ (3 lượt). Vẫn chơi tiếp để nhớ từ nhé!</small>' : ''}</p>
      <div class="gbtns"><button class="btn" type="button" id="gAgain">Play again 🔁</button><button class="btn lite" type="button" id="gClose">Close</button></div></div>`;
    if (st === 3){ confetti(); sfx('win'); } else sfx('ok');
    body.querySelector('#gAgain').onclick = () => { clearInterval(G.timer); ov.remove(); document.removeEventListener('keydown', onKey); startReview(); };
    body.querySelector('#gClose').onclick = close;
  }
  const bar = ov.querySelector('#gT');
  G.timer = setInterval(() => {
    G.left -= .25; bar.style.width = Math.max(0, G.left / QR_SECS * 100) + '%';
    bar.classList.toggle('low', G.left <= 15);
    if (G.left <= 0){ G.lock = true; end(); }
  }, 250);
  show();
}

/* ---------- Trang làm bài: "ting" + nảy nhẹ khi điền xong / chạm chọn (không lộ đúng sai) ---------- */
const canPlay = () => typeof S !== 'undefined' && S && (S.phase === 'work' || S.phase === 'retry');
function bounce(el){ if (!el) return; el.classList.remove('popin'); void el.offsetWidth; el.classList.add('popin'); }
document.addEventListener('change', ev => {
  const el = ev.target; if (!el.matches || !el.matches('input.txt') || el.disabled || !canPlay()) return;
  if (el.value.trim()){ sfx('pop'); bounce(el); }
});
document.addEventListener('click', ev => {
  if (!canPlay() || !ev.target.closest) return;
  const z = ev.target.closest('.zone, .bstar, .pk, .cb, .tf'); if (z && !z.disabled){ sfx('pop'); bounce(z.closest('.bstar') || z); }
});

/* ---------- Gắn vào trang chủ ---------- */
// Bỏ nút "This week" to (cô 29/12) → mở trang mà tuần này nằm dưới màn hình thì cuộn tới đó 1 lần
let WK_SEEN = false;
function showThisWeek(){
  if (WK_SEEN) return; WK_SEEN = true;
  const st = document.querySelector('#map .st.now:not(.done)') || document.querySelector('#map .st.now'); if (!st || scrollY > 0) return;
  if (st.getBoundingClientRect().bottom > innerHeight - 12) scrollTo(0, st.getBoundingClientRect().top + scrollY - innerHeight / 3);
}
function afterHome(){
  drawMap(); setTimeout(() => { drawMap(); showThisWeek(); }, 300); // vẽ lại khi font/ảnh tải xong
  const b = $('#qrBtn'); if (b) b.onclick = () => { sfx('tick'); startReview(); };
  if (FARM_ON) YumiFarm.bind();
  setTimeout(() => checkBadges(false), 600);
}
