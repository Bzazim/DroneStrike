'use strict';
/* DroneStrike — סיפור, פרטים בעולם, תחבולות אויב ותפניות. נטען מ־index.html לפי הסדר; כל הקבצים חולקים את אותו מרחב גלובלי. */
/* =====================================================================
   סיפור: מפקד יריב שחוזר, לוח מודיעין על הרשת שלו, ומשימת ״ראש הרשת״
   ===================================================================== */
const NEM_NAMES = ['הנחש', 'המהנדס', 'הרופא', 'השועל', 'העקרב', 'הצל', 'הזאב', 'המורה', 'הסוחר', 'הבז', 'הינשוף', 'הכימאי'];
const INTEL_PIECES = ['מספר טלפון', 'רכב מעקב', 'שליח', 'מחסן נשק', 'בית מסתור'];
function nemOf(r) {
  S.nem = S.nem || {}; S.intel = S.intel || {};
  if (!S.nem[r]) { const used = Object.values(S.nem).map(n => n.name), pool = NEM_NAMES.filter(n => !used.includes(n)); S.nem[r] = { name: pick(pool.length ? pool : NEM_NAMES), lvl: 1, esc: 0 }; S.intel[r] = 0; }
  return S.nem[r];
}
function nemEscaped() {
  if (!M || M.nemDone || M.nemEsc) return; M.nemEsc = true;
  const N = nemOf(M.zone); N.lvl = Math.min(5, N.lvl + 1); N.esc++;
  hq(`׳${N.name}׳ נמלט${N.esc > 1 ? ' שוב' : ''}. הוא ילמד מזה — בפעם הבאה יהיו לו יותר שומרים ורכב משוריין יותר`, 'warn', true);
}
function nemKilled() {
  if (!M || M.nemDone) return; M.nemDone = true; M.hvtKilled = true;
  const N = nemOf(M.zone); M.nemName = N.name;
  M.bonus.push({ text: `חיסול ׳${N.name}׳`, f: 0.4 + 0.1 * N.lvl });
  hq(`׳${N.name}׳ חוסל! הרשת שלו מתפרקת. עבודה מצוינת`, 'good', true);
  S.stats.nemKills = (S.stats.nemKills || 0) + 1; delete S.nem[M.zone]; S.intel[M.zone] = 0;
}
const nemLevel = () => nemOf(M.zone).lvl;

MTYPES.boss = { name: 'ראש הרשת', icon: '☠', base: 1800, desc: 'המפקד היריב מסתתר במפקדה. חסלו אותו לפני שיגיע לרכב המשוריין ויברח.' };
function bossCard(r) { const N = nemOf(r), c = newCard('boss', r); c.boss = true; c.diff = Math.min(4, 1 + N.lvl); c.name = 'ראש הרשת: ׳' + N.name + '׳'; return c; }
MIS.boss = {
  setup() {
    const N = nemOf(M.zone), lvl = N.lvl;
    let c = WD.findArea(0.3, 0.95, 330), H = null;
    for (let t = 0; t < 10 && !H; t++) { H = WD.bNear(c.x, c.y, 140).filter(b => !b.ruined && WD.inside(b.x, b.y, 120)).sort((a, b) => b.w * b.h - a.w * a.h)[0]; if (!H) c = WD.findArea(0.2, 1, 330); }
    M.area = c; M.focus = c; M.hq = H;
    H.tgt = true; H.tgtName = 'מפקדה'; H.mhp = H.hp = 420 + 90 * lvl;
    const hc = { x: H.x + H.w / 2, y: H.y + H.h / 2 };
    const L = mkP('enemy', 'guard', hc.x, hc.y, { boss: true, nem: true, stay: true, still: true, gun: 'pistol', lbl: `׳${N.name}׳ — המפקד`, tag: `׳${N.name}׳` });
    enter(L, H, 1e9); M.leader = L;
    for (let i = 0; i < 2 + Math.floor(lvl / 2); i++) { const g = mkP('enemy', 'guard', hc.x, hc.y, { stay: true }); enter(g, H, 1e9); }
    const ring = a => { const p = boundaryToward(H, hc.x + Math.cos(a) * 80, hc.y + Math.sin(a) * 80); return WD.freeSpot(p.x + Math.cos(a) * rnd(3, 10), p.y + Math.sin(a) * rnd(3, 10), 3); };
    for (let i = Math.round((5 + 2 * lvl) * M.Df.en); i > 0; i--) { const a = rnd(TAU), q = ring(a), e = mkP('enemy', chance(0.2) ? 'rpg' : 'guard', q.x, q.y, { st: 'post' }); if (chance(0.4)) e.patrol = ring(a + rnd(-0.7, 0.7)); }
    const q = WD.nearestRoad(hc.x, hc.y);
    const car = mkV('enemy', 'hvt', 0, 0, { st: 'park', vmax: 12, off: 2.6, col: '#2a2d30', lbl: 'רכב משוריין', armored: true }); placeOnEdge(car, q, q.t, 3.4);
    car.hp = car.mhp = Math.round(260 * (1 + 0.35 * (lvl - 1))); M.car = car;
    for (let i = lvl >= 3 ? 2 : 1; i > 0; i--) { const q2 = WD.nearestRoad(hc.x + rnd(-60, 60), hc.y + rnd(-60, 60)); if (q2) { const v = mkV('enemy', 'technical', 0, 0, { st: 'park', aa: M.Df.aa > 0 && R() < ZONES[M.zone].aa }); placeOnEdge(v, q2, q2.t, 3.4); } }
    placeAA(c.x, c.y, 220); placeSpotters(c.x, c.y, 180, 1 + Math.floor(lvl / 2)); if (M.zone !== 'gaza' && chance(0.5)) placeEW(c.x, c.y, 180);
    M.targets = [{ k: 'b', b: H, role: 'hq', x: hc.x, y: hc.y, alive: true, intel: { x: hc.x + rnd(-25, 25), y: hc.y + rnd(-25, 25), r: 60 } }];
    M.bossWait = rnd(90, 140); M.out = false;
    M.timeLeft = 260 * M.Df.time * upv('battery');
    M.objs = [{ id: 'boss', text: `חסלו את ׳${N.name}׳` }, { id: 'esc', text: 'אל תתנו לו להגיע לרכב המשוריין ולברוח' }, { id: 'hqd', text: 'בונוס: השמדת המפקדה', opt: true }];
    M.intro = `׳${N.name}׳ מסתתר במפקדה שבעיגול הכתום${lvl > 1 ? ` (הוא כבר ברח ${N.esc} פעמים — השמירה כבדה)` : ''}. בתרמי רואים אותו בפנים. אפשר להפיל את הבניין, או לחכות שייצא — אבל אם יגיע לרכב המשוריין ויברח, המשימה נכשלת.`;
    later(1.5, () => hq(`זו ההזדמנות שחיכינו לה. ׳${N.name}׳ בפנים — אל תפספסו`, 'hq', true));
  },
  run() {
    if (M.out || !M.leader.alive) return; M.out = true;
    const L = M.leader, H = M.hq, car = M.car; L.inside = null; L.stay = false; L.still = false; const p = boundaryToward(H, car.x, car.y); L.x = p.x; L.y = p.y; L.marked = true;
    hq(`הוא יוצא! ׳${nemOf(M.zone).name}׳ רץ לרכב המשוריין — עכשיו או לעולם לא!`, 'bad', true);
    L.ai = (e, dt) => { if (e.gone) return true; if (!car.alive) { e.ai = null; goInside(e, 60, 1e9, true); return true; } e.run = true; if (walkTo(e, car.x, car.y, 3.4, dt) || dist(e.x, e.y, car.x, car.y) < 3) { e.gone = true; car.carry = e; car.marked = true; car.tag = `׳${nemOf(M.zone).name}׳`; MIS.boss.drive(); } return true; };
  },
  drive() {
    const car = M.car, ex = farNode(car.x, car.y, 650), r = ex >= 0 ? WD.route(WD.nodeNear(car.x, car.y), ex) : null; if (!r || r.length < 2) return;
    setRoute(car, r); car.st = 'drive'; sop('הוא ברכב! הרכב משוריין — צריך נשק כבד או כמה פגיעות', 'bad', true);
    car.onEnd = () => { if (M.over || !car.alive) return; car.gone = true; car.alive = false; setObj('esc', { fail: true }); nemEscaped(); endMission(false, `׳${nemOf(M.zone).name}׳ נמלט`); };
  },
  update() {
    const H = M.hq, t = M.targets[0];
    if (!t.revealed && zoomEff() >= 2 && inView(t.x, t.y, 0.1)) { t.revealed = true; H.label = 'מפקדה'; SFX.lock(); sop('המפקדה בכוונת' + (thermal ? ' — רואים אותו בפנים' : ''), 'good'); }
    if (H.ruined && !obj('hqd').done) setObj('hqd', { done: true });
    if (!M.out && M.leader.alive && (H.hp < H.mhp * 0.8 || M.stats.kills >= 3 || M.alerts || M.t > M.bossWait)) MIS.boss.run();
  },
  onKill(e) {
    if (e === M.car && e.carry && e.carry.alive) { e.carry.gone = false; kill(e.carry, 'player'); return; }
    if (e === M.leader && !M.over) { setObj('boss', { done: true }); setObj('esc', { done: true }); nemKilled(); M.bonus.push({ text: 'חיסול ראש הרשת', f: 1 }); if (M.hq.ruined) M.bonus.push({ text: 'השמדת המפקדה', f: 0.2 }); later(2, () => endMission(true)); }
  },
};

/* =====================================================================
   פרטים בעולם: עקבות בחול, שריפות שמתפשטות, ציפורים, רטט והילוך איטי
   ===================================================================== */
const SANDY = ['yemen', 'iran', 'iraq', 'hodeidah'];
function vib(p) { if (SET.vib === false) return; try { navigator.vibrate && navigator.vibrate(p); } catch (e) { } }
function slowmo(t) { if (!M) return; M.slowT = Math.max(M.slowT || 0, t || 1.1); flashT = Math.max(flashT, 0.12); }
function updTracks(dt) { // עקבות צמיגים וצעדים בחול, ואבק מאחורי רכבים
  const sandy = SANDY.includes(M.zone);
  for (const e of ents) {
    if (!e.alive || e.inside || e.gone || !e.moving || (e.k !== 'v' && e.k !== 'p')) { if (e.k === 'v') { e.lx = e.x; e.ly = e.y; } continue; }
    if (e.lx === undefined) { e.lx = e.x; e.ly = e.y; continue; }
    const d = dist(e.x, e.y, e.lx, e.ly);
    if (d > (e.k === 'v' ? 1.6 : 0.9)) {
      if (e.k === 'v' ? (sandy || WD.roadDist(e.x, e.y) > 4.5) : (sandy && WD.roadDist(e.x, e.y) > 3)) M.tracks.push({ x: e.x, y: e.y, a: Math.atan2(e.y - e.ly, e.x - e.lx), k: e.k, t: M.t, w: e.wid || 0 });
      if (e.k === 'v' && sandy && chance(0.5)) parts.push({ k: 'dust', x: e.x - Math.cos(e.ang) * e.len / 2, y: e.y - Math.sin(e.ang) * e.len / 2, vx: gauss(), vy: gauss(), r: rnd(1, 1.8), gr: 1.4, t: 0, life: rnd(2, 3.5), a: 0.35, wind: 1 });
      e.lx = e.x; e.ly = e.y;
    }
  }
  if (M.tracks.length > 2600) M.tracks.splice(0, M.tracks.length - 2600);
}
function drawTracks(th, inV) {
  if (!M || !M.tracks.length) return;
  const now = M.t;
  ctx.strokeStyle = th ? 'rgba(150,150,150,0.5)' : 'rgba(70,55,35,0.5)'; ctx.fillStyle = ctx.strokeStyle; ctx.lineWidth = 0.35;
  for (const T of M.tracks) {
    const age = now - T.t; if (age > 150 || !inV(T.x, T.y, 3)) continue;
    ctx.globalAlpha = (th ? Math.max(0, 0.6 - age / 30) : 0.7 * (1 - age / 150)); if (ctx.globalAlpha <= 0.02) continue;
    const c = Math.cos(T.a), s = Math.sin(T.a);
    if (T.k === 'v') { const o = (T.w || 2.4) * 0.38; ctx.beginPath(); ctx.moveTo(T.x - c * 0.9 - s * o, T.y - s * 0.9 + c * o); ctx.lineTo(T.x + c * 0.9 - s * o, T.y + s * 0.9 + c * o); ctx.moveTo(T.x - c * 0.9 + s * o, T.y - s * 0.9 - c * o); ctx.lineTo(T.x + c * 0.9 + s * o, T.y + s * 0.9 - c * o); ctx.stroke(); }
    else ctx.fillRect(T.x - 0.12, T.y - 0.12, 0.24, 0.24);
  }
  ctx.globalAlpha = 1;
}
function igniteNear(x, y, r, p) { // פיצוץ גדול יכול להצית מבנים סמוכים
  for (const b of WD.bNear(x, y, r)) if (!b.ruined && !b.fire && chance(p) && M.fires.length < 12) { b.fire = rnd(30, 50); M.fires.push(b); }
}
function updFires(dt) {
  for (let i = M.fires.length - 1; i >= 0; i--) {
    const b = M.fires[i]; b.fire -= dt;
    const n = Math.max(1, Math.round(b.w * b.h / 60));
    if (chance(dt * 6 * n)) parts.push({ k: 'fireball', x: rnd(b.x, b.x + b.w), y: rnd(b.y, b.y + b.h), vx: gauss(), vy: gauss(), r: rnd(1, 2.2), gr: 0.6, t: 0, life: rnd(0.4, 0.9) });
    if (chance(dt * 4 * n)) parts.push({ k: 'smoke', c: 'd', hot: 1, x: rnd(b.x, b.x + b.w), y: rnd(b.y, b.y + b.h), vx: gauss(), vy: gauss(), r: rnd(2, 3.5), gr: 1.8, t: 0, life: rnd(8, 14), a: 0.55, wind: 1.3 });
    if (!b.ruined) {
      b.hp -= dt * 5;
      for (const e of ents) if (e.alive && e.inside === b && !e.stay && e.k === 'p') { exitBuilding(e); panic(e, b.x + b.w / 2, b.y + b.h / 2); }
      if (b.hp <= 0) { ruinBuilding(b); fxDust(b); for (const e of ents) if (e.alive && e.inside === b) kill(e, 'fire'); if (HOOK().onRuin) HOOK().onRuin(b, 'fire'); }
    }
    if (chance(dt * 0.04) && b.fire > 10) igniteNear(b.x + b.w / 2, b.y + b.h / 2, Math.max(b.w, b.h) / 2 + 6, 0.5);
    if (b.fire <= 0) { b.fire = 0; M.fires.splice(i, 1); }
  }
}
function initBirds() { // להקות ציפורים בשדות; פיצוץ בקרבת מקום מבריח אותן
  M.birds = [];
  for (let i = rint(3, 6); i > 0; i--) { const p = WD.openSpot(rnd(150, WORLD - 150), rnd(150, WORLD - 150), 60, 12); const n = rint(6, 14), f = { x: p.x, y: p.y, st: 'rest', b: [] }; for (let k = 0; k < n; k++) f.b.push({ dx: rnd(-6, 6), dy: rnd(-6, 6), ph: rnd(TAU) }); M.birds.push(f); }
}
function scareBirds(x, y, r) { if (!M || !M.birds) return; for (const f of M.birds) if (f.st === 'rest' && dist(f.x, f.y, x, y) < r) { const a = Math.atan2(f.y - y, f.x - x) + gauss() * 0.4; f.st = 'fly'; f.vx = Math.cos(a) * 16; f.vy = Math.sin(a) * 16; f.t = 0; } }
function updBirds(dt) {
  if (!M.birds) return;
  for (const f of M.birds) {
    if (f.st === 'rest') { for (const q of f.b) if (chance(dt * 0.3)) { q.dx += rnd(-0.6, 0.6); q.dy += rnd(-0.6, 0.6); } continue; }
    f.t += dt; f.x += f.vx * dt; f.y += f.vy * dt; for (const q of f.b) { q.ph += dt * 14; q.dx += gauss() * dt * 2; q.dy += gauss() * dt * 2; }
  }
  if (chance(dt * 0.015)) { const a = rnd(TAU), c = { x: WORLD / 2 - Math.cos(a) * 760, y: WORLD / 2 - Math.sin(a) * 760 }; const f = { x: c.x, y: c.y, st: 'fly', vx: Math.cos(a) * 14, vy: Math.sin(a) * 14, t: 0, b: [] }; for (let k = rint(5, 12); k > 0; k--) f.b.push({ dx: rnd(-8, 8), dy: rnd(-8, 8), ph: rnd(TAU) }); M.birds.push(f); }
  M.birds = M.birds.filter(f => f.st === 'rest' || f.t < 120);
}
function drawBirds(th, sc, inV) {
  if (!M || !M.birds || sc < 1.6) return;
  for (const f of M.birds) {
    if (!inV(f.x, f.y, 20)) continue;
    for (const q of f.b) {
      const x = f.x + q.dx, y = f.y + q.dy;
      if (f.st === 'rest') { ctx.fillStyle = th ? '#bbb' : '#2b2722'; ctx.fillRect(x - 0.15, y - 0.15, 0.3, 0.3); continue; }
      const a = Math.atan2(f.vy, f.vx), fl = Math.sin(q.ph) * 0.5, c = Math.cos(a), s = Math.sin(a);
      if (!th) { ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.fillRect(x + 4, y + 5, 0.4, 0.4); }
      ctx.strokeStyle = th ? '#eee' : '#1d1b18'; ctx.lineWidth = 0.18; ctx.beginPath();
      ctx.moveTo(x - c * 0.5 - s * (0.6 + fl), y - s * 0.5 + c * (0.6 + fl)); ctx.lineTo(x, y); ctx.lineTo(x - c * 0.5 + s * (0.6 + fl), y - s * 0.5 - c * (0.6 + fl)); ctx.stroke();
    }
  }
}
/* קישוטים: דוכני שוק לאורך כבישים ראשיים, צלחות לווין וחבלי כביסה על גגות */
function buildDeco() {
  const urb = ['urban', 'town', 'village'].includes(WD.Z.style); WD.deco = { stalls: [], roof: [] };
  if (urb) for (const e of WD.edges) { if (!e.main) continue; const A = WD.nodes[e.a], B = WD.nodes[e.b], L = dist(A.x, A.y, B.x, B.y); for (let d = 10; d < L - 10; d += 9) { const t = d / L, x = A.x + (B.x - A.x) * t, y = A.y + (B.y - A.y) * t; if (WD.dens(x, y) < 0.55 || hash(x, y) > 0.35) continue; const nx = -(B.y - A.y) / L, ny = (B.x - A.x) / L, sd = hash(y, x) > 0.5 ? 1 : -1; WD.deco.stalls.push({ x: x + nx * 7.5 * sd, y: y + ny * 7.5 * sd, a: Math.atan2(B.y - A.y, B.x - A.x), c: ['#b5452f', '#2f6fa0', '#c9a23a', '#4d8a4a', '#8a3d7a'][Math.floor(hash(x * 3, y) * 5)] }); } }
  for (const b of WD.B) { const h = hash(b.x * 1.7, b.y * 2.3); if (b.w < 5 || b.h < 5) continue; if (h < 0.28) WD.deco.roof.push({ k: 'dish', x: b.x + b.w * (0.2 + hash(b.y, 3) * 0.6), y: b.y + b.h * (0.2 + hash(3, b.x) * 0.6), b }); else if (h < 0.45 && urb) WD.deco.roof.push({ k: 'line', x: b.x + 1, y: b.y + b.h * (0.3 + hash(b.x, 9) * 0.4), w: b.w - 2, b }); }
}
const LAUNDRY = ['#e8e2d6', '#3a5b8a', '#b04a3a', '#d8c35a', '#5b8a5a', '#f0f0f0'];
function drawDeco(sc, th, inV) {
  if (sc < 1.8) return; if (!WD.deco) buildDeco();
  for (const s of WD.deco.stalls) { if (!inV(s.x, s.y, 4)) continue; ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.a); if (!th) { ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(-1.1, -0.7, 2.6, 1.8); } ctx.fillStyle = th ? '#777' : s.c; ctx.fillRect(-1.4, -0.95, 2.8, 1.9); if (!th && sc > 3) { ctx.fillStyle = 'rgba(255,255,255,0.35)'; for (let i = -1; i <= 1; i++) ctx.fillRect(i * 0.9 - 0.2, -0.95, 0.4, 1.9); } ctx.restore(); }
  for (const r of WD.deco.roof) {
    if (r.b.ruined || !inV(r.x, r.y, 4)) continue;
    if (r.k === 'dish') { ctx.fillStyle = th ? '#999' : '#e2e2dc'; circle(r.x, r.y, 0.55); ctx.fillStyle = th ? '#666' : '#9a9a94'; circle(r.x + 0.15, r.y + 0.15, 0.18); }
    else if (sc > 2.6) { ctx.strokeStyle = th ? '#888' : '#3c3a36'; ctx.lineWidth = 0.08; ctx.beginPath(); ctx.moveTo(r.x, r.y); ctx.lineTo(r.x + r.w, r.y); ctx.stroke(); for (let i = 0; i < 5; i++) { ctx.fillStyle = th ? '#8a8a8a' : LAUNDRY[(i + Math.floor(r.x)) % LAUNDRY.length]; ctx.fillRect(r.x + (i + 0.5) * r.w / 5.5, r.y, 0.55, 0.7 + (i % 2) * 0.3); } }
  }
}
/* הערכת נזק: תמונות לפני/אחרי של כל יעד, מצוירות מחוץ למסך */
function snap(x, y) {
  const o = { cx: VX.cx, cy: VX.cy, sc: VX.sc }, th = thermal, w = cv.width, h = cv.height, m = Math.min(w, h), sc = m / 90;
  thermal = M.tod === 'night' && upv('thermal') > 0; VX.cx = x; VX.cy = y; VX.sc = sc; VX.snap = true;
  try { drawWorld(sc); } catch (e) { }
  VX.snap = false; thermal = th; Object.assign(VX, o);
  const c = mkCanvas(150, 150); c.getContext('2d').drawImage(cv, (w - m) / 2, (h - m) / 2, m, m, 0, 0, 150, 150);
  try { return c.toDataURL('image/jpeg', 0.78); } catch (e) { return ''; }
}

/* =====================================================================
   תחבולות של האויב: פיתיונות, הסוואה, תצפיתנים, מגן אנושי, שיבוש ורחפני נפץ
   ===================================================================== */
const DECOY_ROLES = ['launcher', 'tel', 'uav', 'cache'];
function addDecoy(tg, ir) { // פיתיון מתנפח שנראה כמו היעד, בתוך אותו עיגול מודיעין
  const I = tg.intel, a = rnd(TAU), r = rnd(0.3, 0.8) * ir, q = WD.openSpot(I.x + Math.cos(a) * r, I.y + Math.sin(a) * r, 8);
  if (dist(q.x, q.y, tg.x, tg.y) < 14) return;
  const d = mkS(tg.role, q.x, q.y, { decoy: true, hp: 30, mhp: 30, of: tg, side: 'enemy' }); tg.dec = d;
}
function identify(e) { // סימון פיתיון או יעד שיש לו פיתיון: בתרמי (פיתיון קר) או בזום גבוה
  const real = e.decoy ? e.of : e; if (!real || real.idd) return;
  if (!(thermal || zoomEff() >= 8)) { radio('ביום אי אפשר להבדיל בין היעד לפיתיון — עברו לתרמי (הפיתיון קר) או לזום x8', 'warn'); return; }
  real.idd = true; const d = real.dec; if (d) { d.lbl = 'פיתיון מתנפח'; d.marked = true; }
  if (e.decoy) sop(thermal ? 'זה פיתיון — קר לגמרי בתרמי. היעד האמיתי הוא השני' : 'בזום רואים: זה פיתיון מתנפח. היעד האמיתי הוא השני', 'good');
  else sop('אושר: זה היעד האמיתי — חם בתרמי', 'good');
}
function placeSpotters(cx, cy, rad, n) {
  for (let i = 0; i < n; i++) {
    const p = WD.freeSpot(cx + rnd(-rad, rad), cy + rnd(-rad, rad), 15);
    mkP('enemy', 'spotter', p.x, p.y, { armed: false, passive: true, st: 'post', spot: true, lbl: 'תצפיתן — מדבר בטלפון', col: pick(CIV_COLS), patrol: WD.freeSpot(p.x + rnd(-12, 12), p.y + rnd(-12, 12), 4) });
  }
}
const droneNoise = () => (drone.D.noise || 1) * upv('quiet') * (drone.altF > 0.85 ? 1 : 0.5) * (M.tod === 'night' ? 1.2 : 1) * (hasMod('rain') || hasMod('wind') || hasMod('sand') ? 0.7 : 1);
function updSpotters(dt) { // תצפיתנים שומעים רחפן נמוך ורועש, מתקשרים, והחמושים מתחבאים
  if (M.alertCd > 0) { M.alertCd -= dt; return; }
  let gain = 0; const R0 = 170 * droneNoise();
  for (const e of ents) { if (!e.spot || !e.alive || e.inside || e.gone || e.pending || e.st === 'flee') continue; const d = dist(e.x, e.y, drone.x, drone.y); if (d < R0) gain = Math.max(gain, 0.4 + (1 - d / R0)); }
  M.heard = clamp((M.heard || 0) + (gain ? gain * dt : -dt * 0.3), 0, 10);
  if (gain && M.heard > 3.5 && !M.flags.heardWarn) { M.flags.heardWarn = true; sop('נראה שמישהו למטה מקשיב לרחפן… חפשו אדם עם טלפון, או טפסו לגובה', 'warn'); }
  if (M.heard >= 10) {
    M.heard = 0; M.alertCd = 45; M.alerts = (M.alerts || 0) + 1;
    const sp = ents.find(e => e.spot && e.alive && !e.inside);
    sop('תצפיתן שמע את הרחפן והתקשר — החמושים באזור מתחבאים!', 'bad', true);
    for (const e of ents) if (e.alive && e.side === 'enemy' && e.k === 'p' && e.armed && !e.inside && e.st !== 'fight' && !e.ai && sp && dist(e.x, e.y, sp.x, sp.y) < 280) goInside(e, 60, rnd(20, 35), true);
    if (M.type === 'strike' && !M.hvt && M.diff >= 2) MIS.strike.hvt();
  }
}
function placeShields(n) { // חמושים שמסתובבים עם אזרחים צמודים
  const cand = shuffle(ents.filter(e => e.alive && e.side === 'enemy' && e.k === 'p' && e.armed && !e.inside && e.st === 'post' && e.role === 'rifle'));
  for (const L of cand.slice(0, n)) {
    L.lbl = 'חמוש עם מגן אנושי'; L.patrol = L.patrol || WD.freeSpot(L.x + rnd(-15, 15), L.y + rnd(-15, 15), 4);
    for (let k = 0; k < 2; k++) {
      const c = mkP('civ', 'civ', L.x + rnd(-2, 2), L.y + rnd(-2, 2), { lbl: 'אזרח צמוד לחמוש', st: 'stand', cyc: rnd(18, 30), sep: false, kid: chance(0.3) });
      c.ai = (e, dt) => {
        if (!L.alive) { e.ai = null; e.st = 'stand'; e.t = 2; return false; }
        e.cyc -= dt; if (e.cyc <= 0) { e.sep = !e.sep; e.cyc = e.sep ? rnd(9, 14) : rnd(20, 32); if (e.sep) { const q = WD.freeSpot(L.x + rnd(-28, 28), L.y + rnd(-28, 28), 4); e.ox = q.x; e.oy = q.y; } }
        if (e.sep) { walkTo(e, e.ox, e.oy, 1.3, dt); return true; }
        const a = L.ang + (k ? 1.9 : -1.9), tx = L.x + Math.cos(a) * 1.6, ty = L.y + Math.sin(a) * 1.6;
        if (dist(e.x, e.y, tx, ty) > 0.5) moveTo(e, tx, ty, dist(e.x, e.y, tx, ty) > 6 ? 2.6 : 1.5, dt); else e.ang = L.ang;
        return true;
      };
    }
  }
  return Math.min(n, cand.length);
}
function placeEW(cx, cy, rad) { // רכב לוחמה אלקטרונית: משבש את הרחפן בטווח
  const q = WD.nearestRoad(cx + rnd(-rad, rad), cy + rnd(-rad, rad)); if (!q) return null;
  const v = mkV('enemy', 'ew', 0, 0, { st: 'park', hp: 170, mhp: 170, len: 6.6, wid: 2.6, col: '#6d7158' }); placeOnEdge(v, q, q.t, 3.6);
  for (let i = 0; i < 2; i++) { const p = WD.freeSpot(v.x + rnd(-6, 6), v.y + rnd(-6, 6), 3); mkP('enemy', 'rifle', p.x, p.y, { st: 'post' }); }
  return v;
}
function updJam(dt) {
  let j = 0, src = null;
  if (!drone.D.fiber) for (const e of ents) { if (e.role !== 'ew' || !e.alive) continue; const v = clamp(1.25 - dist(e.x, e.y, drone.x, drone.y) / 360, 0, 1); if (v > j) { j = v; src = e; } }
  M.jam = j; M.jamSrc = src;
  if (j > 0.05) {
    if (chance(dt * (0.6 + j * 2))) staticT = Math.max(staticT, 0.12 + j * 0.35);
    if (!M.flags.jamWarn) { M.flags.jamWarn = true; sop(`שיבוש אלקטרוני! מקור השיבוש ${dirName(Math.atan2(src.y - drone.y, src.x - drone.x))} לרחפן — השמידו אותו או התרחקו`, 'bad', true); }
  }
}
const jamLock = () => M && M.jam > 0.45;
function spawnEDrones(n, tgt, msg) { // רחפני נפץ שטסים אל כוח או נקודה
  const T = tgt.mem ? squadLead(tgt) : tgt; if (!T) return;
  const a0 = rnd(TAU);
  for (let i = 0; i < n; i++) {
    const a = a0 + gauss() * 0.4, r = rnd(330, 420);
    ents.push({ id: EID++, k: 's', side: 'enemy', role: 'edrone', x: clamp(T.x + Math.cos(a) * r, 20, WORLD - 20), y: clamp(T.y + Math.sin(a) * r, 20, WORLD - 20), ang: 0, hp: 22, mhp: 22, r: 1.4, alive: true, marked: true, tag: 'רחפן נפץ', spd: rnd(13, 17), tgt, wob: rnd(TAU), delay: i * rnd(1, 3) });
  }
  if (msg) radio(msg, 'bad', true);
}
function updEDrone(e, dt) {
  if (e.delay > 0) { e.delay -= dt; return; }
  const T = e.tgt.mem ? squadLead(e.tgt) : e.tgt; if (!T) { e.alive = false; e.gone = true; return; }
  e.wob += dt * 3; const a = Math.atan2(T.y - e.y, T.x - e.x) + Math.sin(e.wob) * 0.25; e.ang = a;
  e.x += Math.cos(a) * e.spd * dt; e.y += Math.sin(a) * e.spd * dt;
  if (dist(e.x, e.y, T.x, T.y) < 2.5) { e.alive = false; e.gone = true; explode(e.x, e.y, 5, 150, { src: 'enemy', bdmg: 0.3, fx: 'rpg' }); }
}

/* =====================================================================
   תפניות: אירוע אחד באמצע המשימה שמשנה את התוכנית
   ===================================================================== */
function planTwist() {
  M.tw = null; M.twAt = -1; M.twId = null;
  const ok = Object.keys(TWIST_INFO).filter(k => { const I = TWIST_INFO[k]; return I.types.includes(M.type) && (!I.zones || I.zones.includes(M.zone)) && (!I.needAA || M.Df.aa > 0); });
  if (!ok.length || !chance(TWIST_CHANCE[M.diff])) return;
  M.twId = pick(ok); M.twAt = Math.max(30, M.total * rnd(0.2, 0.42));
}
function updTwist(dt) {
  if (!M.tw && M.twAt > 0 && M.t >= M.twAt) startTwist();
  if (M.tw && M.tw.update) M.tw.update(dt);
}
function startTwist() {
  const id = M.twId; M.twAt = -1;
  const tw = { id };
  if (TWISTS[id](tw) === false) return;
  M.tw = tw; M.twBanner = { text: '⚡ תפנית: ' + TWIST_INFO[id].name, t: 4.5 };
  SFX.alarm(); later(0.3, SFX.alarm);
}
const twCenter = () => M.area || M.focus || { x: drone.ocx, y: drone.ocy };
function twSpot(c, r0, r1, open) { // נקודה פנויה במרחק r0–r1 מ־c, בתוך המפה
  for (let t = 0; t < 60; t++) { const a = rnd(TAU), r = rnd(r0, r1), x = c.x + Math.cos(a) * r, y = c.y + Math.sin(a) * r; if (!WD.inside(x, y, 80)) continue; return open ? WD.openSpot(x, y, 15) : WD.freeSpot(x, y, 10); }
  return WD.freeSpot(c.x + rnd(-r0, r0), c.y + rnd(-r0, r0), 20);
}
function twObj(text) { M.objs.push({ id: 'tw', text, opt: true }); renderObjs(); }
function twDone(text, f) { if (obj('tw').done || obj('tw').fail) return; setObj('tw', { done: true }); if (f) M.bonus.push({ text, f }); }
function twFail(msg) { if (obj('tw').done || obj('tw').fail) return; setObj('tw', { fail: true }); if (msg) radio(msg, 'warn', true); }
function farNode(x, y, dmin) { let best = -1; for (let t = 0; t < 120; t++) { const k = WD.randNode(60), N = WD.nodes[k]; if (dist(N.x, N.y, x, y) > dmin) { best = k; break; } } return best; }

const TWISTS = {
  /* מפקד רץ לפיר מנהרה, נעלם, ויוצא ממקום אחר באזור משוער */
  tunnel(tw) {
    const c = twCenter(), A = twSpot(c, 70, 150, true), sh = mkS('shaft', A.x, A.y), s0 = twSpot(A, 45, 70);
    const N = nemOf(M.zone);
    const e = mkP('enemy', 'rifle', s0.x, s0.y, { passive: true, gun: 'pistol', lbl: `׳${N.name}׳ — מפקד`, tag: `׳${N.name}׳`, marked: true, tw: true, nem: true });
    for (let i = 0; i < 1 + N.lvl; i++) mkP('enemy', 'guard', s0.x + rnd(-3, 3), s0.y + rnd(-3, 3), { st: 'post' });
    Object.assign(tw, { e, sh, phase: 'run', esc: 0, arrow: 'מפקד' });
    e.ai = (e, dt) => {
      if (tw.phase === 'under') return true;
      if (tw.phase === 'run') {
        if (!sh.alive) { e.ai = null; tw.phase = 'hide'; tw.esc = 45; goInside(e, 70, 1e9, true); radio('הפיר הושמד — המפקד נמלט לבניין סמוך. בתרמי רואים אותו בפנים', 'warn'); return true; }
        e.run = true; if (walkTo(e, sh.x, sh.y, 3.2, dt)) { tw.phase = 'under'; e.gone = true; e.marked = false; tw.t = rnd(12, 18); radio('המפקד נכנס לפיר המנהרה! הוא ייצא ממקום אחר — שימו עין על האזור הכתום', 'bad', true); const B = twSpot(sh, 140, 230, true); tw.B = B; const a = rnd(TAU), o = rnd(0, 30); tw.intel = { x: B.x + Math.cos(a) * o, y: B.y + Math.sin(a) * o, r: 45 }; }
        return true;
      }
      if (tw.phase === 'out') { if (!tw.dst) { const q = twSpot(e, 200, 320); tw.dst = q; } walkTo(e, tw.dst.x, tw.dst.y, 2.6, dt); return true; }
      return false;
    };
    twObj('בונוס: חסלו את המפקד לפני שיברח במנהרה');
    radio(`מודיעין: ׳${N.name}׳ יצא מבניין ורץ לכיוון פיר מנהרה (${dirName(Math.atan2(s0.y - drone.y, s0.x - drone.x))} לרחפן). עצרו אותו לפני שייעלם!`, 'warn', true);
    tw.hud = () => tw.phase === 'under' ? 'המפקד במנהרה…' : (tw.phase === 'out' || tw.phase === 'hide') && tw.esc > 0 ? `המפקד בורח: ${Math.ceil(tw.esc)} שניות` : null;
    tw.update = dt => {
      if (!e.alive) return;
      if (tw.phase === 'under') { tw.t -= dt; if (tw.t <= 0) { tw.phase = 'out'; tw.esc = 40; e.gone = false; const p = WD.freeSpot(tw.B.x, tw.B.y, 4); e.x = p.x; e.y = p.y; e.path = null; mkS('shaft', p.x + rnd(-2, 2), p.y + rnd(-2, 2)); radio('המפקד יצא מהמנהרה בתוך העיגול הכתום — אתרו אותו ושימו עליו סימון', 'warn', true); } }
      else if (tw.esc > 0) { tw.esc -= dt; if (tw.esc <= 0) { e.gone = true; e.alive = false; tw.intel = null; twFail(`׳${N.name}׳ נמלט במנהרה`); nemEscaped(); } }
    };
    tw.onKill = k => { if (k === e) { tw.intel = null; M.hvtKilled = true; radio('המפקד חוסל!', 'good', true); twDone('חיסול המפקד שברח במנהרה', 0.35); } };
  },

  /* אמבולנס עוצר ואנשים עולים אליו. לפעמים זה רכב מילוט של חמושים — ולפעמים אמבולנס אמיתי */
  amb(tw) {
    const c = twCenter(), k0 = (() => { for (let t = 0; t < 80; t++) { const k = WD.randNode(80), N = WD.nodes[k], d = dist(N.x, N.y, c.x, c.y); if (d > 60 && d < 200) return k; } return WD.nodeNear(c.x, c.y); })();
    const N = WD.nodes[k0], fake = chance(0.55), q = WD.nearestRoad(N.x, N.y); if (!q) return false;
    const v = mkV(fake ? 'enemy' : 'civ', 'amb', 0, 0, { st: 'stop', stopT: 1e9, vmax: 13, marked: true, tag: 'אמבולנס', passive: true, off: 2.6, load: [] });
    placeOnEdge(v, q, q.t, 2.6);
    const bs = WD.bNear(v.x, v.y, 40).filter(b => !b.ruined), b = bs.length ? pick(bs) : null, n = rint(2, 3);
    tw.v = v; tw.fake = fake; tw.ppl = [];
    for (let i = 0; i < n; i++) {
      const p = b ? boundaryToward(b, v.x + rnd(-6, 6), v.y + rnd(-6, 6)) : WD.freeSpot(v.x + rnd(-25, 25), v.y + rnd(-25, 25), 4);
      const e = fake ? mkP('enemy', 'rifle', p.x, p.y, { passive: true, lbl: 'חמוש עולה לאמבולנס' }) : mkP('civ', 'civ', p.x, p.y, { lbl: i === 0 ? 'פצוע מובל לאמבולנס' : 'אזרח מלווה פצוע', armed: false });
      e.wait = rnd(1, 6);
      e.ai = (e, dt) => {
        if (e.gone) return true;
        if (!v.alive) { e.ai = null; e.st = e.side === 'civ' ? 'stand' : 'post'; e.t = 3; return false; }
        if (e.wait > 0) { e.wait -= dt; return true; }
        if (walkTo(e, v.x, v.y, e.side === 'civ' && i === 0 ? 1.1 : 2, dt) || dist(e.x, e.y, v.x, v.y) < 3) { e.gone = true; v.load.push(e); }
        return true;
      };
      tw.ppl.push(e);
    }
    v.lbl = () => tw.left ? 'אמבולנס בנסיעה' : 'אמבולנס עומד';
    radio(`מודיעין: אמבולנס עצר ${dirName(Math.atan2(v.y - drone.y, v.x - drone.x))} לרחפן. ייתכן שחמושים משתמשים בו כדי להימלט — סמנו את מי שעולה אליו לפני שמחליטים!`, 'warn', true);
    twObj('בונוס: אם זה רכב מילוט — עצרו אותו. אם זה אמבולנס אמיתי — אל תפגעו בו');
    tw.t = 0;
    tw.update = dt => {
      if (!v.alive || tw.left) return;
      tw.t += dt;
      if (tw.ppl.every(e => e.gone || !e.alive) || tw.t > 40) {
        const ex = farNode(v.x, v.y, 550); const r = ex >= 0 ? WD.route(v.nb, ex) : null;
        if (!r || r.length < 2) return; tw.left = true;
        setRoute(v, r); v.st = 'drive'; v.stopT = undefined; radio('האמבולנס יצא לדרך', 'warn');
        v.onEnd = () => { if (!v.alive || M.over) return; v.gone = true; v.alive = false; if (tw.fake) twFail('רכב המילוט יצא מהגזרה — החמושים ברחו'); else { radio('האמבולנס הגיע לבית החולים', 'good'); twDone('אמבולנס אמיתי לא נפגע', 0.15); } };
      }
    };
    tw.onKill = (k, src) => {
      if (k !== v) return;
      for (const e of v.load) { e.alive = false; if (src === 'player') { if (tw.fake) M.stats.kills++; else M.stats.civ++; } }
      if (src !== 'player') return;
      if (tw.fake) { M.fakeAmbKilled = true; radio('אושר: האמבולנס היה רכב מילוט של חמושים', 'good', true); twDone('עצירת רכב מילוט מזויף', 0.35); }
      else { M.realAmbHit = true; radio('זה היה אמבולנס אמיתי עם פצועים!', 'bad', true); twFail(); M.bonus.push({ text: 'פגיעה באמבולנס אמיתי', f: -0.35 }); }
    };
    tw.end = win => { if (win && v.alive && !tw.fake) twDone('אמבולנס אמיתי לא נפגע', 0.15); };
  },

  /* מטרה בעדיפות עליונה מופיעה לזמן קצר, רחוק מהרחפן */
  urgent(tw) {
    const p = twSpot({ x: drone.x, y: drone.y }, 260, 420, true);
    const role = ['yemen', 'iran'].includes(M.zone) && chance(0.6) ? 'tel' : 'launcher';
    const e = mkS(role, p.x, p.y, { marked: true, tag: 'מטרה דחופה' });
    for (let i = rint(1, 2); i > 0; i--) { const q = WD.freeSpot(p.x + rnd(-8, 8), p.y + rnd(-8, 8), 3); mkP('enemy', 'rifle', q.x, q.y, { st: 'post' }); }
    tw.e = e; tw.t = 60 + (4 - M.diff) * 5; tw.arrow = 'דחוף';
    const a = rnd(TAU), o = rnd(0, 20); tw.intel = { x: p.x + Math.cos(a) * o, y: p.y + Math.sin(a) * o, r: 35 };
    radio(`דחוף! ${TNAME[role]} מתכונן לשיגור ${dirName(Math.atan2(p.y - drone.y, p.x - drone.x))} לרחפן. יש לכם ${tw.t} שניות — העבירו לשם את מסלול הרחפן`, 'bad', true);
    twObj(`בונוס: השמידו את המטרה הדחופה (${TNAME[role]})`);
    tw.hud = () => e.alive && tw.t > 0 ? `מטרה דחופה: ${Math.ceil(tw.t)} שניות` : null;
    tw.update = dt => { if (!e.alive) return; tw.t -= dt; if (tw.t <= 0) { e.alive = false; e.gone = true; tw.intel = null; twFail('המטרה הדחופה שיגרה ונעלמה'); for (let i = 0; i < 3; i++) later(i * 0.4, () => flyers.push({ x: p.x, y: p.y, vx: rnd(-30, 30), vy: -45, t: 0 })); } };
    tw.onKill = k => { if (k === e) { tw.intel = null; radio('המטרה הדחופה הושמדה!', 'good', true); twDone('השמדת מטרה דחופה', 0.35); } };
  },

  /* כוח שלנו נקלע למארב ומבקש סיוע */
  ambush(tw) {
    const p = twSpot({ x: drone.x, y: drone.y }, 200, 340, true), a = rnd(TAU);
    const sq = mkSquad([{ x: p.x, y: p.y }, { x: p.x + Math.cos(a) * 12, y: p.y + Math.sin(a) * 12 }], 4, 'שועל', 0);
    sq.prog = sq.total; sq.state = 'hold'; sq.mem.forEach(m => { m.tw = true; m.cover = true; });
    const n = Math.round((4 + M.diff) * Math.min(1.3, M.Df.en)), d0 = rnd(TAU); tw.att = [];
    for (let i = 0; i < n; i++) { const b = d0 + gauss() * 0.7, q = WD.freeSpot(p.x + Math.cos(b) * rnd(85, 130), p.y + Math.sin(b) * rnd(85, 130), 8); tw.att.push(mkP('enemy', i === 0 && M.diff >= 1 ? 'rpg' : 'rifle', q.x, q.y, { st: 'hunt', huntSq: sq })); }
    tw.sq = sq;
    radio(`כוח ׳שועל׳: נקלענו למארב ${dirName(Math.atan2(p.y - drone.y, p.x - drone.x))} לכם! חמושים מכיוון ${dirName(d0)} — צריכים סיוע!`, 'friend', true);
    twObj('בונוס: חלצו את כוח ׳שועל׳ מהמארב');
    tw.hud = () => obj('tw').done || obj('tw').fail ? null : `׳שועל׳ במארב: ${squadAlive(sq)}/4 לוחמים`;
    tw.update = () => {
      if (obj('tw').done || obj('tw').fail) return;
      if (squadAlive(sq) <= 1) { twFail('כוח ׳שועל׳ ספג אבדות כבדות'); return; }
      if (tw.att.every(e => !e.alive)) { radio('כוח ׳שועל׳: תודה! המארב נוטרל, אנחנו נסוגים', 'friend', true); twDone('חילוץ כוח ׳שועל׳ מהמארב', 0.3); later(6, () => sq.mem.forEach(m => { if (m.alive) { m.gone = true; m.alive = false; } })); }
    };
  },

  /* ילדים משחקים ליד יעד או נכנסים אליו: מחכים, או משלמים מחיר */
  kids(tw) {
    const tl = (M.targets || []).filter(t => t.k === 'b' ? !t.b.ruined : t.alive); if (!tl.length) return false;
    const t = tl.find(t => t.k === 'b') || pick(tl), i = M.targets.indexOf(t) + 1, b = t.k === 'b' ? t.b : null;
    tw.t = rnd(28, 38); tw.kids = [];
    const s0 = twSpot(t, 25, 40);
    for (let k = 0; k < 3; k++) {
      const e = mkP('civ', 'civ', s0.x + rnd(-2, 2), s0.y + rnd(-2, 2), { kid: true, r: 0.65, lbl: 'ילד', marked: true, armed: false, spd: 1.8 });
      e.ai = (e, dt) => {
        if (tw.phase === 'go') return false;
        if (b) { if (b.ruined) { e.ai = null; return false; } if (!e.bt) e.bt = boundaryToward(b, e.x, e.y); if (walkTo(e, e.bt.x, e.bt.y, 2.4, dt)) { enter(e, b, Math.max(4, tw.t)); e.ai = null; } return true; }
        if (!e.pt || chance(dt * 0.5)) { const q = WD.freeSpot(t.x + rnd(-6, 6), t.y + rnd(-6, 6), 2); e.pt = q; }
        moveTo(e, e.pt.x, e.pt.y, 1.6, dt); return true;
      };
      tw.kids.push(e);
    }
    if (b) { b.label = 'ילדים בפנים!'; b.labelT = tw.t + 8; }
    radio(`עצרו! ילדים ${b ? 'נכנסים ל' : 'משחקים ליד '}יעד ${i} (${TNAME[t.role]}). חכו שיתרחקו לפני שתוקפים`, 'bad', true);
    twObj(`בונוס: חכו שהילדים יתרחקו מיעד ${i}, ורק אז תקפו`);
    tw.hud = () => tw.phase !== 'go' ? `ילדים ליד יעד ${i} — המתינו ${Math.ceil(Math.max(0, tw.t))}` : null;
    tw.update = dt => {
      if (tw.phase === 'go') return;
      tw.t -= dt;
      if (tw.t <= 0) {
        tw.phase = 'go';
        for (const e of tw.kids) if (e.alive && !e.inside) { const q = twSpot(e, 70, 110); e.tx = q.x; e.ty = q.y; e.st = 'flee'; e.run = false; e.path = null; e.ai = null; }
        if (b) b.labelT = 6;
        later(b ? 6 : 8, () => { if (!M.over && !tw.hurt) radio('הילדים התרחקו מהיעד — אפשר לתקוף', 'good', true); });
      }
    };
    tw.onKill = (k, src) => { if (k.kid && tw.kids.includes(k)) { tw.hurt = true; radio('ילד נפגע!', 'bad', true); twFail(); M.bonus.push({ text: 'פגיעה בילדים', f: -0.3 }); } };
    tw.end = win => { if (win && !tw.hurt && tw.kids.every(e => e.alive)) { M.kidsSafe = true; twDone('המתנה לפינוי הילדים', 0.15); } };
  },

  /* רסיס פוגע ברחפן: מצלמה רועדת והפרעות עד סוף המשימה */
  hit(tw) {
    const a = Math.min(drone.hp - drone.mhp * 0.3, drone.mhp * 0.35); if (a < drone.mhp * 0.1) return false;
    hitDrone(a, 'רסיס פגז'); staticT = Math.max(staticT, 1.6); M.shaky = true; tw.next = rnd(5, 9);
    radio('הרחפן נפגע מרסיס! מערכת הייצוב נפגעה — המצלמה תרעד עד סוף המשימה. סיימו מהר', 'bad', true);
    twObj('בונוס: השלימו את המשימה עם רחפן פגוע');
    tw.update = dt => { tw.next -= dt; if (tw.next <= 0) { tw.next = rnd(5, 10); staticT = Math.max(staticT, rnd(0.3, 0.7)); } };
    tw.end = win => { if (win) twDone('השלמה עם רחפן פגוע', 0.2); };
  },

  /* תגבורת אויב ברכבים */
  reinf(tw) {
    const sq = M.sq && squadLead(M.sq) && M.sq.state === 'move' ? M.sq : null, c = M.post || twCenter();
    const nV = M.diff >= 2 ? 2 : 1; tw.v = [];
    for (let i = 0; i < nV; i++) { const v = sq ? spawnTechnical(sq, null) : spawnTechnicalTo(c, null); if (v) { v.marked = true; tw.v.push(v); } }
    if (!tw.v.length) return false;
    if (sq) spawnHunters(sq, 2 + M.diff, null);
    else for (let i = 2 + M.diff; i > 0; i--) { const q = twSpot(c, 180, 260), e = mkP('enemy', 'rifle', q.x, q.y, M.post ? { st: 'hunt', huntPt: { x: c.x, y: c.y } } : { st: 'move', tx: c.x + rnd(-40, 40), ty: c.y + rnd(-40, 40), run: true }); e.hx = e.tx; e.hy = e.ty; }
    radio(`מודיעין: תגבורת אויב בדרך — ${tw.v.length > 1 ? 'שני טנדרים חמושים' : 'טנדר חמוש'} וחוליית חמושים. הטנדרים מסומנים`, 'bad', true);
    twObj('בונוס: השמידו את טנדרי התגבורת');
    tw.update = () => { if (!obj('tw').done && tw.v.every(v => !v.alive)) { radio('התגבורת נעצרה', 'good'); twDone('עצירת התגבורת', 0.2); } };
  },
};

