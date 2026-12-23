'use strict';
/* DroneStrike — משחק: ישויות, תנועה, בינה, נ״מ, נזק, פיצוצים, ירי וסימון. נטען מ־index.html לפי הסדר; כל הקבצים חולקים את אותו מרחב גלובלי. */
/* =====================================================================
   משחק: ישויות, תנועה, ירי, פיצוצים ומשימות
   ===================================================================== */
let M = null, drone = null;
let flyers = [], ents = [], shots = [], emiss = [], rockets = [], parts = [], decals = [], tracers = [], squads = [], helis = [], timers = [];
const FR = [];             // כוחות ידידותיים גלויים (מטרות לאויב)
let EID = 1;
const cam = { x: WORLD / 2, y: WORLD / 2, z: 2, zt: 2, slew: null };
let thermal = false, selW = 0, loadout = [], firing = false, fireCd = 0, orbitMode = false, paused = false;
let confirmAt = 0, shake = 0, staticT = 0, flashT = 0, aiT = 0;
const sway = { x: 0, y: 0 }, WIND = { x: 1.2, y: 0.5 }, WX = { drops: [], lens: [] };
const keys = {};
const later = (t, fn) => timers.push({ t, fn });
function HOOK() { return (M && MIS[M.type]) || {}; }
function obj(id) { return M.objs.find(o => o.id === id) || {}; }
function setObj(id, patch) { const o = M.objs.find(o => o.id === id); if (o) { Object.assign(o, patch); renderObjs(); } }

/* ---------- יצירת ישויות ---------- */
const CIV_COLS = ['#d9d2c3', '#6b5b4b', '#3e4b5c', '#8b3b3b', '#c8b38a', '#2b2b2b', '#5d6b4a', '#a8a39a', '#e4dccb', '#4a3f5c'];
function mkP(side, role, x, y, o) {
  const e = Object.assign({ id: EID++, k: 'p', side, role, x, y, ang: rnd(TAU), hp: 100, mhp: 100, r: 0.9, alive: true, inside: null, inT: 0, st: 'idle', t: rnd(2), cd: rnd(1, 3), spd: rnd(1.1, 1.5),
    tx: x, ty: y, hx: x, hy: y, marked: false, armed: side === 'enemy' || side === 'friend',
    col: side === 'civ' ? pick(CIV_COLS) : side === 'friend' ? '#56683f' : side === 'hostage' ? '#d2c9b6' : pick(['#2c2e25', '#38392e', '#26282a', '#3b352b']) }, o || {});
  // סוג הנשק שהדמות מחזיקה
  e.gun = side === 'friend' ? 'm4' : role === 'rpg' ? 'rpg' : role === 'manpads' ? 'manpads' : role === 'contact' ? (chance(0.6) ? 'pistol' : 'ak')
    : role === 'guard' ? (chance(0.25) ? 'pistol' : 'ak') : role === 'rifle' ? (chance(0.1) ? 'pistol' : 'ak') : 'ak';
  ents.push(e); return e;
}
function mkV(side, role, x, y, o) {
  const hp = { car: 110, technical: 120, truck: 200, target: 130, hvt: 130 }[role] || 150;
  const e = Object.assign({ id: EID++, k: 'v', side, role, x, y, ang: 0, hp, mhp: hp, r: 2.7, len: 5.2, wid: 2.4, alive: true, st: 'park', spd: 0, vmax: rnd(9, 13), cd: rnd(1, 3), marked: false, heat: 0.5,
    col: role === 'car' ? pick(['#d8d8d2', '#8a8f96', '#2e3135', '#9b2d2d', '#c9c2a8', '#3c5a7a', '#5b5f46']) : (role === 'target' || role === 'hvt') ? '#ecebe6' : role === 'technical' ? '#c9c0a4' : '#8d8a7c' }, o || {});
  if (role === 'technical') { e.len = 5.6; e.armed = true; }
  if (role === 'truck') { e.len = 7.5; e.wid = 2.6; }
  if (role === 'amb') { e.len = 6; e.wid = 2.5; e.col = '#f1f0ea'; }
  ents.push(e); return e;
}
function mkS(role, x, y, o) {
  const def = { portal: { hp: 500, r: 3.6, hard: true }, wreck: { hp: 110, r: 3 }, launcher: { hp: 110, r: 2.6 }, hmg: { hp: 80, r: 2.2, aa: true }, cache: { hp: 80, r: 2.4 }, shaft: { hp: 260, r: 2.2, hard: true }, crates: { hp: 50, r: 1.6 }, tel: { hp: 140, r: 4.5 }, uav: { hp: 80, r: 3 } }[role];
  const e = Object.assign({ id: EID++, k: 's', side: 'enemy', role, x, y, ang: rnd(TAU), hp: def.hp, mhp: def.hp, r: def.r, hard: !!def.hard, aa: !!def.aa, alive: true, cd: rnd(2, 5), marked: false }, o || {});
  ents.push(e); return e;
}
function label(e) {
  if (e.lbl) return typeof e.lbl === 'function' ? e.lbl(e) : e.lbl;
  if (e.role === 'contact') return e.armed ? (e.gun === 'pistol' ? 'איש קשר עם אקדח' : 'איש קשר חמוש') : 'איש קשר (לא חמוש)';
  if (e.convoy) return e.role === 'truck' ? 'משאית נשק' : 'טנדר ליווי';
  if (e.k === 'p' && e.side === 'enemy' && !e.armed) return 'חשוד לא חמוש';
  if (e.k === 'p' && e.side === 'enemy' && e.gun === 'pistol' && e.role !== 'contact') return 'חמוש באקדח';
  return { civ: 'אזרח', rifle: 'חמוש', guard: 'חמוש', rpg: 'נושא RPG', manpads: 'טיל כתף!', soldier: 'כוחותינו', hostage: 'חטוף', car: 'רכב אזרחי', technical: 'טנדר חמוש', truck: 'משאית',
    target: 'רכב המטרה', hvt: 'מפקד בכיר', ew: 'רכב לוחמה אלקטרונית', edrone: 'רחפן נפץ', amb: 'אמבולנס', spotter: 'תצפיתן', launcher: 'משגר רקטות', tel: 'משגר טילים בליסטיים', uav: 'אתר שיגור כטב״מים', hmg: 'מקלע נ״מ', cache: 'מצבור נשק', shaft: 'פיר מנהרה', crates: 'ארגזי תחמושת' }[e.role] || '?';
}

/* ---------- תנועה על כבישים ---------- */
function roadPos(e) {
  const A = WD.nodes[e.na], B = WD.nodes[e.nb], dx = B.x - A.x, dy = B.y - A.y, L = Math.hypot(dx, dy) || 1;
  return { x: A.x + dx * e.t - dy / L * e.off, y: A.y + dy * e.t + dx / L * e.off, ang: Math.atan2(dy, dx), L };
}
function placeOnEdge(e, ed, t, off) { e.na = ed.na; e.nb = ed.nb; e.t = t; e.off = off; const p = roadPos(e); e.x = p.x; e.y = p.y; e.ang = p.ang; }
function setRoute(e, r) { e.route = r; e.ri = 1; e.na = r[0]; e.nb = r[1]; e.t = 0; if (e.off === undefined) e.off = 2.6; }
function nextNode(e) {
  if (e.route) { e.ri++; return e.ri < e.route.length ? e.route[e.ri] : -1; }
  const nd = WD.nodes[e.nb], opts = [];
  for (const k of nd.adj) { const ed = WD.edges[k], o = ed.a === e.nb ? ed.b : ed.a; if (o !== e.na && WD.nodes[o].comp) opts.push(o); }
  return opts.length ? pick(opts) : e.na;
}
function stepRoad(e, dt, spd) {
  let A = WD.nodes[e.na], B = WD.nodes[e.nb], L = dist(A.x, A.y, B.x, B.y) || 1;
  e.t += spd * dt / L;
  let guard = 0;
  while (e.t >= 1 && guard++ < 4) {
    if (e.stopAt && e.stopAt(e)) { e.t = 1; break; }
    const nx = nextNode(e);
    if (nx < 0) { e.t = 1; e.arrived = true; break; }
    e.t = (e.t - 1) * L; e.na = e.nb; e.nb = nx;
    A = WD.nodes[e.na]; B = WD.nodes[e.nb]; L = dist(A.x, A.y, B.x, B.y) || 1; e.t /= L;
  }
  const p = roadPos(e), k = 1 - Math.exp(-dt * 9);
  e.x += (p.x - e.x) * k; e.y += (p.y - e.y) * k; e.ang = angLerp(e.ang, p.ang, dt * 7); e.moving = true; e.wp = (e.wp || 0) + spd * dt * 2.4;
}
function moveTo(e, tx, ty, spd, dt) {
  const dx = tx - e.x, dy = ty - e.y, d = Math.hypot(dx, dy); if (d < 0.25) return true;
  const s = Math.min(d, spd * dt); e.x += dx / d * s; e.y += dy / d * s; e.ang = angLerp(e.ang, Math.atan2(dy, dx), dt * 10); e.moving = true; e.wp = (e.wp || 0) + s * 2.4;
  return d <= spd * dt;
}
/* מסלול הליכה שלא עובר דרך בניינים: קו ישר אם פנוי, אחרת דרך רשת הכבישים */
function lineClear(x0, y0, x1, y1) { const n = Math.ceil(dist(x0, y0, x1, y1) / 0.8); for (let i = 1; i < n; i++) { const t = i / n; if (WD.bAt(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, 0.5)) return false; } return true; }
function planPath(x0, y0, x1, y1) {
  const pre = [], sb = WD.bAt(x0, y0, 0), db = WD.bAt(x1, y1, 0);
  if (db) { const q = boundaryToward(db, x0, y0); x1 = q.x; y1 = q.y; }        // יעד בתוך מבנה — עוצרים בקיר
  if (sb) { const q = boundaryToward(sb, x1, y1); pre.push(q); x0 = q.x; y0 = q.y; } // תקוע בתוך מבנה — יוצאים קודם
  return pre.concat(planPath2(x0, y0, x1, y1));
}
function gridPath(x0, y0, x1, y1) { // חיפוש מקומי על רשת של 2 מטר, מסביב לפינות
  const G = 2, m = 24, gx0 = Math.min(x0, x1) - m, gy0 = Math.min(y0, y1) - m, W = Math.ceil((Math.abs(x1 - x0) + 2 * m) / G), H = Math.ceil((Math.abs(y1 - y0) + 2 * m) / G);
  if (W * H > 9000) return null;
  const id = (x, y) => y * W + x, cx = x => clamp(Math.round((x - gx0) / G), 0, W - 1), cy = y => clamp(Math.round((y - gy0) / G), 0, H - 1);
  const s0 = id(cx(x0), cy(y0)), t0 = id(cx(x1), cy(y1)), prev = new Int32Array(W * H).fill(-2), q = [s0]; prev[s0] = -1;
  for (let h = 0; h < q.length; h++) {
    const u = q[h]; if (u === t0) break; const ux = u % W, uy = (u / W) | 0;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const nx = ux + dx, ny = uy + dy; if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue; const v = id(nx, ny); if (prev[v] !== -2) continue;
      if (WD.bAt(gx0 + nx * G, gy0 + ny * G, 0.7) && v !== t0) { prev[v] = -3; continue; }
      prev[v] = u; q.push(v);
    }
  }
  if (prev[t0] < -1) return null;
  const pts = []; for (let v = t0; v !== s0 && v >= 0; v = prev[v]) pts.push({ x: gx0 + (v % W) * G, y: gy0 + ((v / W) | 0) * G });
  pts.reverse(); pts.push({ x: x1, y: y1 });
  const out = []; let px = x0, py = y0, i = 0;
  while (i < pts.length) { let j = pts.length - 1; while (j > i && !lineClear(px, py, pts[j].x, pts[j].y)) j--; out.push(pts[j]); px = pts[j].x; py = pts[j].y; i = j + 1; }
  return out;
}
function planPath2(x0, y0, x1, y1) {
  if (lineClear(x0, y0, x1, y1)) return [{ x: x1, y: y1 }];
  if (dist(x0, y0, x1, y1) < 90) { const g = gridPath(x0, y0, x1, y1); if (g) return g; }
  const a = WD.nearestRoad(x0, y0), b = WD.nearestRoad(x1, y1); if (!a || !b) return [{ x: x1, y: y1 }];
  const N = WD.nodes, near = (r, ox, oy) => dist(N[r.na].x, N[r.na].y, ox, oy) < dist(N[r.nb].x, N[r.nb].y, ox, oy) ? r.na : r.nb;
  const s0 = near(a, x1, y1), t0 = near(b, x0, y0), rt = s0 === t0 ? [s0] : (WD.route(s0, t0) || [s0, t0]);
  const pts = lineClear(x0, y0, a.x, a.y) ? [{ x: a.x, y: a.y }] : (gridPath(x0, y0, a.x, a.y) || [{ x: a.x, y: a.y }]);
  for (const k of rt) pts.push({ x: N[k].x + rnd(-2, 2), y: N[k].y + rnd(-2, 2) });
  pts.push({ x: b.x, y: b.y });
  if (lineClear(b.x, b.y, x1, y1)) pts.push({ x: x1, y: y1 }); else pts.push(...(gridPath(b.x, b.y, x1, y1) || [{ x: x1, y: y1 }]));
  const out = []; let cx = x0, cy = y0, i = 0; // קיצורי דרך כשרואים נקודה רחוקה יותר
  while (i < pts.length) { let j = pts.length - 1; while (j > i && !lineClear(cx, cy, pts[j].x, pts[j].y)) j--; out.push(pts[j]); cx = pts[j].x; cy = pts[j].y; i = j + 1; }
  return out;
}
function walkTo(e, tx, ty, spd, dt, loose) { // loose: יעד שזז (רודפים) — מתכננים מחדש רק כשהוא זז הרבה
  if (!e.path || (loose ? Math.hypot(tx - e.ptx, ty - e.pty) > 12 : (tx !== e.ptx || ty !== e.pty))) { e.path = planPath(e.x, e.y, tx, ty); e.ptx = tx; e.pty = ty; }
  const last = e.path.length <= 1, p = e.path[0] || { x: tx, y: ty };
  if (moveTo(e, p.x, p.y, spd, dt)) { if (last) { e.path = null; return true; } e.path.shift(); }
  return false;
}
function boundaryToward(b, x, y) {
  const cx = clamp(x, b.x, b.x + b.w), cy = clamp(y, b.y, b.y + b.h);
  const dx = x - cx, dy = y - cy, d = Math.hypot(dx, dy);
  if (d < 0.01) return { x: clamp(x, b.x, b.x + b.w), y: b.y + b.h + 1.3 };
  return { x: cx + dx / d * 1.3, y: cy + dy / d * 1.3 };
}
function smokeBlocks(ax, ay, bx, by) { if (!M || !M.smokes) return false; for (const s of M.smokes) if (s.r > 4 && segDist(s.x, s.y, ax, ay, bx, by).d < s.r * 0.85) return true; return false; }
function nearestSeen(e, R0) { let best = null, bd = R0; for (const f of FR) { if (!f.alive || f.inside) continue; const d = dist(f.x, f.y, e.x, e.y); if (d < bd && !smokeBlocks(e.x, e.y, f.x, f.y)) { bd = d; best = f; } } return best; }
function nearestOf(list, x, y, r) { let best = null, bd = r; for (const e of list) { if (!e.alive || e.inside) continue; const d = dist(e.x, e.y, x, y); if (d < bd) { bd = d; best = e; } } return best; }
function nearestEnemy(x, y, r) { let best = null, bd = r; for (const e of ents) { if (!e.alive || e.inside || e.side !== 'enemy' || e.passive) continue; if (e.k === 'v' && !e.armed) continue; const d = dist(e.x, e.y, x, y); if (d < bd) { bd = d; best = e; } } return best; }

/* ---------- כניסה ויציאה ממבנים ---------- */
function goInside(e, r, dur, run) {
  let b = null, bd = 1e9;
  for (const q of WD.bNear(e.x, e.y, r)) { if (q.ruined) continue; const d = dist(e.x, e.y, q.x + q.w / 2, q.y + q.h / 2); if (d < bd) { bd = d; b = q; } }
  if (!b) return false;
  const p = boundaryToward(b, e.x, e.y); e.tx = p.x; e.ty = p.y; e.tb = b; e.st = 'go'; e.run = !!run; e.inDur = dur; return true;
}
function enter(e, b, dur) { e.inside = b; e.inT = dur; e.st = 'in'; e.run = false; e.moving = false; e.x = clamp(e.x, b.x + 0.8, b.x + b.w - 0.8); e.y = clamp(e.y, b.y + 0.8, b.y + b.h - 0.8); }
function exitBuilding(e) {
  const b = e.inside; e.inside = null;
  if (e.side === 'civ') {
    const q = WD.nearestRoad(b.x + b.w / 2, b.y + b.h / 2); if (!q) { e.st = 'stand'; return; }
    const p = boundaryToward(b, q.x, q.y); e.x = p.x; e.y = p.y; e.na = q.na; e.nb = q.nb; e.t = q.t; e.off = (chance(.5) ? 1 : -1) * rnd(4.6, 6);
    const rp = roadPos(e); e.tx = rp.x; e.ty = rp.y; e.st = 'toroad';
  } else { const p = boundaryToward(b, e.hx, e.hy); e.x = p.x; e.y = p.y; e.st = 'move'; e.tx = e.hx; e.ty = e.hy; }
}
function updInside(e, dt) {
  const b = e.inside;
  if (!e.still && chance(dt * 0.6)) { e.x = clamp(e.x + rnd(-2.5, 2.5), b.x + 0.8, b.x + b.w - 0.8); e.y = clamp(e.y + rnd(-2.5, 2.5), b.y + 0.8, b.y + b.h - 0.8); }
  if (e.stay) return;
  e.inT -= dt; if (e.inT <= 0) exitBuilding(e);
}
/* תגובה לפיצוץ או לירי בקרבת מקום: כל אחד מגיב אחרת ובעיכוב קטן לפי המרחק */
function panic(e, x, y) {
  if (e.k !== 'p' || e.inside || e.gone || e.side === 'friend' || e.side === 'hostage') return;
  if (e.pending || ['flee', 'panic', 'prone'].includes(e.st)) { e.fear = Math.max(e.fear || 0, 8); return; }
  const civ = e.side === 'civ', r = R();
  if (!civ && e.st === 'fight' && chance(0.6)) return; // לוחמים באמצע קרב בדרך כלל ממשיכים לירות
  const mode = civ ? (r < 0.38 ? 'flee' : r < 0.62 ? 'house' : r < 0.85 ? 'panic' : 'prone')
    : (r < 0.32 ? 'flee' : r < 0.62 ? 'house' : r < 0.82 ? 'panic' : 'prone');
  e.pending = { mode, x, y, t: rnd(0.05, 0.35) + dist(e.x, e.y, x, y) / 140 };
  e.fear = rnd(10, 20);
}
function fearFlee(e, x, y) {
  const a = Math.atan2(e.y - y, e.x - x) + gauss() * 0.9, d = rnd(25, 75), q = WD.freeSpot(e.x + Math.cos(a) * d, e.y + Math.sin(a) * d, 8);
  e.tx = q.x; e.ty = q.y; e.tb = null; e.path = null; e.st = 'flee'; e.run = true;
}
function updFear(e, dt) { // מחזיר true אם האדם עסוק עכשיו בתגובת פחד
  if (e.fear > 0) e.fear -= dt;
  if (e.pending) {
    e.pending.t -= dt; if (e.pending.t > 0) { e.ang += gauss() * dt * 6; return true; } // רגע של הלם
    const P = e.pending; e.pending = null; e.panicX = P.x; e.panicY = P.y;
    if (P.mode === 'house') { if (!goInside(e, 45, rnd(15, 40), true)) fearFlee(e, P.x, P.y); }
    else if (P.mode === 'flee') fearFlee(e, P.x, P.y);
    else if (P.mode === 'panic') { e.st = 'panic'; e.t = rnd(3, 8); e.jt = 0; }
    else { e.st = 'prone'; e.t = rnd(4, 10); }
    return true;
  }
  switch (e.st) {
    case 'flee': if (walkTo(e, e.tx, e.ty, e.side === 'civ' ? 3.8 : 4.1, dt)) { e.st = 'cower'; e.t = rnd(6, 16); } return true;
    case 'panic': // מסתובבים במקום, צעדים קצרים לכל כיוון
      e.t -= dt; e.jt -= dt;
      if (e.jt <= 0) { e.jt = rnd(0.3, 0.8); const q = { x: e.x + rnd(-3, 3), y: e.y + rnd(-3, 3) }; if (!WD.bAt(q.x, q.y, 0.6)) { e.tx = q.x; e.ty = q.y; } }
      moveTo(e, e.tx, e.ty, 2.2, dt); e.ang += Math.sin(M ? M.t * 9 + e.id : 0) * dt * 5;
      if (e.t <= 0) { if (chance(0.5)) fearFlee(e, e.panicX, e.panicY); else { e.st = 'cower'; e.t = rnd(4, 10); } }
      return true;
    case 'prone': e.t -= dt; if (e.t <= 0) { if (chance(0.6)) fearFlee(e, e.panicX, e.panicY); else { e.st = 'cower'; e.t = rnd(3, 8); } } return true;
    case 'cower': // מסתתרים ומסתכלים סביב, ואז חוזרים לשגרה
      e.t -= dt; if (chance(dt * 1.5)) e.ang += rnd(-2, 2);
      if (e.t <= 0 && !(e.fear > 0)) {
        if (e.side === 'civ') { const q = WD.nearestRoad(e.x, e.y); if (q) { e.na = q.na; e.nb = q.nb; e.t = q.t; e.off = (chance(.5) ? 1 : -1) * rnd(4.6, 6); const rp = roadPos(e); e.tx = rp.x; e.ty = rp.y; e.st = 'toroad'; e.path = null; } else { e.st = 'stand'; e.t = 5; } }
        else if ((e.huntSq && squadLead(e.huntSq)) || e.huntPt) { e.st = 'hunt'; e.path = null; }
        else { e.st = 'move'; e.tx = e.hx; e.ty = e.hy; e.path = null; }
      }
      return e.side === 'civ';
  }
  return false;
}

/* ---------- בינה: אזרחים ואויבים ---------- */
function updCiv(e, dt) {
  if (updFear(e, dt)) return;
  if (e.ai && e.ai(e, dt)) return;   // התנהגות מיוחדת של תפנית (עלייה לרכב, ילדים שמשחקים)
  switch (e.st) {
    case 'walk':
      if (e.pause > 0) { e.pause -= dt; break; }
      stepRoad(e, dt, e.spd);
      if (chance(dt * 0.035)) e.pause = rnd(2, 7);
      else if (chance(dt * 0.008)) goInside(e, 25, rnd(12, 40));
      break;
    case 'stand': e.t -= dt; if (e.t < 0) { e.t = rnd(2, 6); e.ang += rnd(-1.5, 1.5); } break;
    case 'go': if (walkTo(e, e.tx, e.ty, e.run ? 3.6 : e.spd, dt)) { if (e.tb && !e.tb.ruined) enter(e, e.tb, e.inDur || rnd(15, 40)); else { e.st = 'stand'; e.t = rnd(4, 9); } } break;
    case 'toroad': if (walkTo(e, e.tx, e.ty, e.spd, dt)) e.st = 'walk'; break;
  }
}
const erange = e => e.role === 'rpg' ? 95 : (e.role === 'rifle' || e.role === 'guard') ? (e.gun === 'pistol' ? 45 : 78) : 0;
function updEnemy(e, dt) {
  if (updFear(e, dt)) return;
  if (e.ai && e.ai(e, dt)) return;
  if (e.role === 'manpads') tryManpads(e, dt);
  const R0 = erange(e);
  if (R0 && e.st !== 'go' && FR.length) {
    if (e.st !== 'fight' || !e.tgt || !e.tgt.alive || e.tgt.inside) {
      const f = nearestSeen(e, R0);
      if (f) { e.st = 'fight'; e.tgt = f; } else if (e.st === 'fight') { e.st = 'post'; e.tgt = null; }
    }
  }
  switch (e.st) {
    case 'idle': case 'post':
      e.t -= dt;
      if (e.t < 0) { e.t = rnd(2, 6); if (e.patrol) { e.pi = !e.pi; const p = e.pi ? e.patrol : { x: e.hx, y: e.hy }; e.tx = p.x; e.ty = p.y; e.st = 'move'; } else e.ang += rnd(-1.2, 1.2); }
      break;
    case 'move': if (walkTo(e, e.tx, e.ty, e.run ? 3.3 : 1.4, dt)) { e.st = 'post'; e.run = false; } break;
    case 'fight': {
      const t = e.tgt;
      if (!t || !t.alive || t.inside || dist(e.x, e.y, t.x, t.y) > R0 * 1.25 || smokeBlocks(e.x, e.y, t.x, t.y)) { e.st = 'post'; e.tgt = null; break; }
      e.ang = angLerp(e.ang, Math.atan2(t.y - e.y, t.x - e.x), dt * 8);
      e.cd -= dt; if (e.cd <= 0) { enemyShoot(e, t); e.cd = e.role === 'rpg' ? rnd(6, 9) : rnd(0.8, 1.6); }
      break;
    }
    case 'go': if (walkTo(e, e.tx, e.ty, 3.4, dt)) { if (e.tb && !e.tb.ruined) enter(e, e.tb, e.inDur || rnd(8, 18)); else e.st = 'post'; } break;
    case 'hunt': {
      const L = e.huntSq ? squadLead(e.huntSq) : e.huntPt;
      if (!L) { e.st = 'post'; break; }
      if (dist(e.x, e.y, L.x, L.y) > Math.max(40, R0 * 0.8)) walkTo(e, L.x, L.y, 2.8, dt, true); else { e.st = 'post'; e.hx = e.x; e.hy = e.y; }
      break;
    }
    case 'contact': updContact(e, dt); break;
  }
}
function enemyShoot(e, t) {
  const acc = M ? M.Df.acc : 1;
  muzzle(e.x, e.y, e.ang);
  if (e.role === 'rpg') {
    rockets.push({ x: e.x, y: e.y, sx: e.x, sy: e.y, tx: t.x + gauss() * 3, ty: t.y + gauss() * 3, t: 0, T: Math.max(0.4, dist(e.x, e.y, t.x, t.y) / 70) });
    if (onScreen(e.x, e.y, 0)) SFX.launch();
    return;
  }
  const hit = chance(0.22 * acc * (t.cover ? 0.65 : 1) * (M && M.visMul || 1));
  tracer(e.x, e.y, t.x + (hit ? 0 : gauss() * 5), t.y + (hit ? 0 : gauss() * 5), 'e');
  if (hit) damage(t, rnd(10, 20), 'enemy');
  if (onScreen(e.x, e.y, 0)) SFX.far();
}
function updContact(e, dt) {
  if (e.cst === 0) { if (walkTo(e, e.tx, e.ty, 1.4, dt)) e.cst = 1; }
  else if (e.cst === 1) {
    if (e.car && e.car.alive) e.ang = angLerp(e.ang, Math.atan2(e.car.y - e.y, e.car.x - e.x), dt * 5);
    if (!e.car || !e.car.alive || e.car.st === 'drive') {
      e.cst = 2;
      if (e.home && !e.home.ruined) { const p = boundaryToward(e.home, e.x, e.y); e.tx = p.x; e.ty = p.y; } else { const q = WD.freeSpot(e.x + rnd(-40, 40), e.y + rnd(-40, 40), 6); e.tx = q.x; e.ty = q.y; }
    }
  } else if (e.cst === 2) {
    if (walkTo(e, e.tx, e.ty, 1.4, dt)) { if (e.home && !e.home.ruined) { enter(e, e.home, 1e9); e.stay = true; } else e.cst = 3; }
  }
}

/* ---------- רכבים ---------- */
function updVeh(e, dt) {
  if (e.st === 'boat') { updBoat(e, dt); return; }
  if (e.aa && M) updAA(e, dt);
  e.heat = clamp(e.heat + (e.moving ? dt * 0.3 : -dt * 0.01), 0.2, 1);
  e.moving = false;
  switch (e.st) {
    case 'drive':
      e.spd = Math.min(e.vmax, (e.spd || 0) + dt * 5); stepRoad(e, dt, e.spd);
      if (e.arrived) { e.arrived = false; e.st = 'park'; e.route = null; if (e.onEnd) e.onEnd(e); }
      break;
    case 'stop':
      e.spd = 0;
      if (e.stopT !== undefined) { e.stopT -= dt; if (e.stopT <= 0) { e.stopT = undefined; e.st = 'drive'; if (e.onGo) e.onGo(e); } }
      break;
    case 'hunt': {
      const L = e.huntSq ? squadLead(e.huntSq) : e.huntPt;
      e.spd = Math.min(e.vmax, (e.spd || 0) + dt * 5);
      if (L && dist(e.x, e.y, L.x, L.y) < 115) { e.st = 'fight'; break; }
      stepRoad(e, dt, e.spd);
      if (e.arrived) { e.arrived = false; e.st = 'fight'; }
      break;
    }
    case 'fight': {
      const t = nearestSeen(e, 140);
      if (!t) { reHunt(e); break; }
      e.cd -= dt;
      if (e.cd <= 0) {
        e.cd = rnd(0.18, 0.3); if (chance(0.05)) e.cd = rnd(1.5, 3);
        const hit = chance(0.1 * M.Df.acc);
        tracer(e.x, e.y, t.x + (hit ? 0 : gauss() * 5), t.y + (hit ? 0 : gauss() * 5), 'e'); muzzle(e.x, e.y, Math.atan2(t.y - e.y, t.x - e.x));
        if (hit) damage(t, rnd(10, 16), 'enemy');
        if (onScreen(e.x, e.y, 0)) SFX.far();
      }
      break;
    }
  }
}
function reHunt(v) {
  if ((!v.huntSq && !v.huntPt) || (v.rhT && M.t < v.rhT)) return; v.rhT = M.t + 5;
  const L = v.huntSq ? squadLead(v.huntSq) : v.huntPt; if (!L) return;
  const a = WD.nodeNear(v.x, v.y), b = WD.nodeNear(L.x, L.y); if (a === b) return;
  const r = WD.route(a, b); if (r && r.length > 1) { setRoute(v, r); v.st = 'hunt'; }
}

/* ---------- כוחות ידידותיים ---------- */
function polyCum(pts) { const c = [0]; for (let i = 1; i < pts.length; i++) c.push(c[i - 1] + dist(pts[i - 1].x, pts[i - 1].y, pts[i].x, pts[i].y)); return c; }
function routePts(r, off) {
  const N = WD.nodes, pts = [];
  for (let i = 0; i < r.length; i++) {
    const A = N[r[i]], P = N[r[Math.max(0, i - 1)]], Q = N[r[Math.min(r.length - 1, i + 1)]];
    const dx = Q.x - P.x, dy = Q.y - P.y, L = Math.hypot(dx, dy) || 1; pts.push({ x: A.x - dy / L * off, y: A.y + dx / L * off });
  }
  return pts;
}
function setSquadPath(sq, pts) { sq.pts = pts; sq.cum = polyCum(pts); sq.total = sq.cum[sq.cum.length - 1]; sq.prog = 0; sq.state = 'move'; }
function pathAt(sq, d) {
  d = clamp(d, 0, sq.total); const c = sq.cum, p = sq.pts;
  let i = 1; while (i < c.length - 1 && c[i] < d) i++;
  const seg = c[i] - c[i - 1] || 1, t = (d - c[i - 1]) / seg;
  return { x: lerp(p[i - 1].x, p[i].x, t), y: lerp(p[i - 1].y, p[i].y, t), ang: Math.atan2(p[i].y - p[i - 1].y, p[i].x - p[i - 1].x) };
}
function mkSquad(pts, n, name, spd) {
  const sq = { mem: [], hos: [], name, spd, halt: false, quiet: 0, state: 'move', onArrive: null };
  setSquadPath(sq, pts);
  for (let i = 0; i < n; i++) sq.mem.push(mkP('friend', 'soldier', pts[0].x + rnd(-1, 1), pts[0].y + rnd(-1, 1), { cd: rnd(1, 2) }));
  squads.push(sq); return sq;
}
const squadLead = sq => sq.mem.find(m => m.alive && !m.inside) || sq.mem.find(m => m.alive) || null;
const squadAlive = sq => sq.mem.filter(m => m.alive).length;
function updSquad(sq, dt) {
  const L = squadLead(sq); if (!L) return;
  let fire = false;
  for (const e of ents) {
    if (!e.alive || e.side !== 'enemy' || e.st !== 'fight') continue;
    if (dist(e.x, e.y, L.x, L.y) < 160) { fire = true; break; }
  }
  if (fire) {
    if (!sq.halt && sq.state === 'move' && !(sq.push > 0)) { sq.halt = true; sq.haltT = 0; radio(`כוח ׳${sq.name}׳: ${pick(['נתקלנו! תחת אש', 'יורים עלינו!', 'מגע! אנחנו תחת אש'])}`, 'friend', true); }
    sq.quiet = 0;
    if (sq.halt) { sq.haltT += dt; if (sq.haltT > 25 && sq.state === 'move') { sq.halt = false; sq.push = 12; radio(`כוח ׳${sq.name}׳: לא יכולים להישאר כאן — מתקדמים תחת אש!`, 'friend', true); } }
  } else { sq.quiet += dt; if (sq.halt && sq.quiet > 2.5) { sq.halt = false; if (sq.state === 'move') radio(`כוח ׳${sq.name}׳: ממשיכים בתנועה`, 'friend'); } }
  if (sq.push > 0) sq.push -= dt;
  if (sq.hurry > 0) sq.hurry -= dt;
  const spd = sq.spd * (sq.hurry > 0 ? 1.8 : 1);
  if (sq.state === 'move' && !sq.halt) { sq.prog = Math.min(sq.total, sq.prog + spd * dt); if (sq.prog >= sq.total) { sq.state = 'arrived'; if (sq.onArrive) sq.onArrive(sq); } }
  const col = sq.mem.filter(m => m.alive && !m.inside).concat(sq.hos.filter(h => h.alive && !h.inside));
  col.forEach((m, k) => {
    m.moving = false; m.cover = sq.halt || sq.state !== 'move';
    const p = pathAt(sq, sq.prog - k * 3.2), side = (k % 2 ? 1 : -1) * (sq.halt || sq.state !== 'move' ? 2.8 : 1.1);
    const tx = p.x + Math.cos(p.ang + Math.PI / 2) * side, ty = p.y + Math.sin(p.ang + Math.PI / 2) * side;
    m.run = sq.hurry > 0; moveTo(m, tx, ty, Math.max(spd * 1.5, m.side === 'hostage' ? 3.6 : 4.8), dt);
  });
  for (const m of sq.mem) friendFire(m, dt);
}
function friendFire(m, dt) {
  if (!m.alive || m.inside) return;
  m.cd -= dt; if (m.cd > 0) return;
  m.cd = rnd(0.9, 1.8);
  const en = nearestEnemy(m.x, m.y, 110);
  if (en) {
    m.ang = Math.atan2(en.y - m.y, en.x - m.x); muzzle(m.x, m.y, m.ang);
    tracer(m.x, m.y, en.x + gauss() * 2, en.y + gauss() * 2, 'f');
    if (chance(en.k === 'p' ? 0.14 : 0.07)) damage(en, 40, 'friend');
  }
}
function spawnHunters(sq, n, msg) {
  const L = squadLead(sq); if (!L) return;
  const ahead = pathAt(sq, Math.min(sq.total, sq.prog + 80));
  for (let i = 0; i < n; i++) { const a = rnd(TAU), r = rnd(110, 170), q = WD.freeSpot(ahead.x + Math.cos(a) * r, ahead.y + Math.sin(a) * r, 15); mkP('enemy', chance(.25) ? 'rpg' : 'rifle', q.x, q.y, { st: 'hunt', huntSq: sq }); }
  if (msg) radio(msg, 'friend', true);
}
function spawnTechnical(sq, msg) {
  const L = squadLead(sq); if (!L) return null;
  let s = -1;
  for (let t = 0; t < 100; t++) { const k = WD.randNode(40), N = WD.nodes[k], d = dist(N.x, N.y, L.x, L.y); if (d > 260 && d < 430) { s = k; break; } }
  if (s < 0) return null;
  const r = WD.route(s, WD.nodeNear(L.x, L.y)); if (!r || r.length < 2) return null;
  const v = mkV('enemy', 'technical', 0, 0, { st: 'hunt', huntSq: sq, aa: M.Df.aa > 0 && R() < ZONES[M.zone].aa, vmax: 12, off: 2.6 });
  setRoute(v, r); const p = roadPos(v); v.x = p.x; v.y = p.y; v.ang = p.ang;
  radio(msg || `כוח ׳${sq.name}׳: טנדר חמוש מתקרב אלינו!`, 'friend', true);
  return v;
}
function spawnTechnicalTo(pt, msg) { // טנדר חמוש שנוסע אל נקודה ותוקף משם
  let s = -1;
  for (let t = 0; t < 100; t++) { const k = WD.randNode(40), N = WD.nodes[k], d = dist(N.x, N.y, pt.x, pt.y); if (d > 260 && d < 430) { s = k; break; } }
  if (s < 0) return null;
  const r = WD.route(s, WD.nodeNear(pt.x, pt.y)); if (!r || r.length < 2) return null;
  const v = mkV('enemy', 'technical', 0, 0, { st: 'hunt', huntPt: { x: pt.x, y: pt.y }, aa: M.Df.aa > 0 && R() < ZONES[M.zone].aa, vmax: 12, off: 2.6 });
  setRoute(v, r); const p = roadPos(v); v.x = p.x; v.y = p.y; v.ang = p.ang;
  if (msg) radio(msg, 'bad', true);
  return v;
}
const DIRS = ['מזרח', 'דרום־מזרח', 'דרום', 'דרום־מערב', 'מערב', 'צפון־מערב', 'צפון', 'צפון־מזרח'];
const dirName = a => DIRS[((Math.round(a / (Math.PI / 4)) % 8) + 8) % 8];
function spawnHeli(p, cb) { const a = rnd(TAU); helis.push({ x: p.x + Math.cos(a) * 520, y: p.y + Math.sin(a) * 520, tx: p.x, ty: p.y, st: 'in', t: 0, rot: 0, ang: a + Math.PI, cb }); }
function updHelis(dt) {
  for (const h of helis) {
    h.rot += dt * 28;
    if (h.st === 'in') {
      const d = dist(h.x, h.y, h.tx, h.ty), v = Math.min(d, dt * (d > 90 ? 46 : Math.max(6, d * 0.5)));
      h.ang = Math.atan2(h.ty - h.y, h.tx - h.x); h.x += Math.cos(h.ang) * v; h.y += Math.sin(h.ang) * v;
      if (d < 0.6) { h.st = 'land'; h.t = 5; }
      if (d < 40 && chance(dt * 25)) parts.push({ k: 'smoke', dust: true, x: h.tx + gauss() * 12, y: h.ty + gauss() * 12, vx: gauss() * 8, vy: gauss() * 8, r: rnd(2, 4), gr: 2, t: 0, life: rnd(1.5, 3), a: 0.4 });
    } else if (h.st === 'land') { h.t -= dt; if (h.t <= 0) { h.st = 'out'; if (h.cb) h.cb(); } }
    else { h.x += Math.cos(h.ang) * dt * 40; h.y += Math.sin(h.ang) * dt * 40; }
  }
}

/* ---------- נ״מ ואיומים על הרחפן ---------- */
function updAA(e, dt) {
  if (!drone || drone.down || M.over) return;
  if (!M.Df.aa) return;   // בקל אין ירי על הרחפן בכלל
  const rng = 260 * drone.stealth, d = dist(e.x, e.y, drone.x, drone.y), low = drone.altF > 0.85;
  if (e.burst > 0) {
    e.burst -= dt; e.ft = (e.ft || 0) - dt;
    if (e.ft <= 0) {
      const tg = M.decoyD && dist(e.x, e.y, M.decoyD.x, M.decoyD.y) < 450 ? M.decoyD : drone;
      e.ft = 0.09; const a = Math.atan2(tg.y - e.y, tg.x - e.x) + gauss() * 0.08;
      tracer(e.x, e.y, e.x + Math.cos(a) * 95, e.y + Math.sin(a) * 95, 'aa');
      if (tg === drone && low && d < rng && chance(0.07 * M.aaAcc * upv('ew') * drone.stealth)) hitDrone(rnd(2, 4), 'מקלע נ״מ');
    }
    return;
  }
  e.aacd = (e.aacd === undefined ? rnd(4, 10) : e.aacd) - dt;
  if (e.aacd <= 0 && d < rng * (low ? 1 : 1.3)) {
    e.burst = rnd(0.8, 1.6); e.aacd = rnd(5, 9) / M.aaAcc;
    if (onScreen(e.x, e.y, 0)) SFX.far();
    if (!M.flags.aaWarn) { M.flags.aaWarn = true; radio('ירי נ״מ לעבר הרחפן! טפסו לגובה רב או חסלו את המקלע', 'bad', true); }
    M.aaAlert = 2;
  }
}
function tryManpads(e, dt) {
  if (!drone || drone.down || e.inside || M.over || !M.Df.aa) return;
  if (e.mcd === undefined) { e.mcd = rnd(20, 40); e.ammo = M.diff >= 4 ? 3 : 2; }
  if (e.ammo <= 0) return;
  e.mcd -= dt; if (e.mcd > 0) return;
  const rng = 380 * drone.stealth * (drone.altF < 0.85 ? 0.85 : 1) * (M.tod === 'night' ? 0.8 : 1) * (hasMod('fog') || hasMod('sand') ? 0.8 : 1);
  if (dist(e.x, e.y, drone.x, drone.y) > rng) { e.mcd = 1; return; }
  e.mcd = rnd(40, 60) / M.aaAcc; e.ammo--;
  if (!e.marked) { e.marked = true; later(1.2, () => radio('מקור השיגור סומן — חסלו את צוות טיל הכתף', 'warn')); }
  emiss.push({ sx: e.x, sy: e.y, x: e.x, y: e.y, t: 0, T: upv('maws') ? 5 : 3.4, flared: drone.flareT > 0, dec: !!(M.decoyD && dist(e.x, e.y, M.decoyD.x, M.decoyD.y) < 500) });
  SFX.launch(); radio('טיל באוויר! הפעילו נוריות!', 'bad', true); $('objBox').classList.add('hidden');
  for (let i = 0; i < 6; i++) parts.push({ k: 'smoke', x: e.x + gauss(), y: e.y + gauss(), vx: gauss() * 2, vy: gauss() * 2, r: 1.2, gr: 1.4, t: 0, life: rnd(2, 4), a: 0.6 });
  if (drone.D.autoFlare) later(0.7, () => deployFlares(true));
}
function updEmiss(dt) {
  for (let i = emiss.length - 1; i >= 0; i--) {
    const m = emiss[i]; m.t += dt; const p = Math.pow(Math.min(1, m.t / m.T), 1.3);
    const tg = m.dec && M.decoyD ? M.decoyD : drone; if (m.dec && !M.decoyD) m.dec = false;
    m.x = lerp(m.sx, tg.x, p); m.y = lerp(m.sy, tg.y, p);
    if (chance(dt * 45)) parts.push({ k: 'trail', x: m.x, y: m.y, vx: 0, vy: 0, r: 1.1, gr: 1.4, t: 0, life: 3.5, a: 0.55 });
    if (m.t >= m.T) {
      emiss.splice(i, 1); if (drone.down || M.over) continue;
      if (m.dec && M.decoyD) { fxExplosion(m.x, m.y, 3, true, 'grenade'); M.decoyD = null; sop('טיל הכתף פגע ברחפן הפיתיון — הרחפן שלנו בסדר', 'good'); continue; }
      if (m.flared && chance(upv('maws') ? 0.98 : 0.9)) radio('הטיל הוטעה ע״י הנוריות', 'good');
      else hitDrone(rnd(28, 38), 'טיל כתף');
    }
  }
  if (emiss.length) { M.alarmT = (M.alarmT || 0) - dt; if (M.alarmT <= 0) { SFX.alarm(); M.alarmT = 0.45; } }
}
function deployFlares(auto) {
  if (!M || M.over || drone.down) return;
  if (drone.flares <= 0) { if (!auto) radio('נגמרו הנוריות', 'warn'); return; }
  if (auto && drone.flareT > 0.5) return;
  drone.flares--; drone.flareT = 2.2; emiss.forEach(m => m.flared = true); SFX.flare(); flashT = Math.max(flashT, 0.12);
  $('flareN').textContent = drone.flares;
  if (auto) radio('נוריות שוגרו אוטומטית', 'good');
}
function hitDrone(a, src) {
  if (drone.down || M.over) return;
  drone.hp -= a; M.dmgTaken = true; vib([40, 30, 60]); staticT = Math.max(staticT, 0.45); shake = Math.min(1.5, shake + 0.6); SFX.hit();
  if (drone.hp <= 0) { drone.hp = 0; drone.down = true; staticT = 99; humStop(); say('הרחפן הופל'); endMission(false, `הרחפן הופל (${src})`); return; }
  if (!M.flags['h_' + src]) { M.flags['h_' + src] = true; radio(`הרחפן נפגע מ${src}!`, 'bad'); }
  if (drone.hp < drone.mhp * 0.3 && !M.flags.lowhp) { M.flags.lowhp = true; radio('נזק כבד לרחפן! התרחקו מהאיום', 'bad', true); }
}

/* ---------- נזק, פיצוצים ואפקטים ---------- */
function damage(e, a, src) { if (!e.alive || e.gone) return; e.hp -= a; e.hitT = 0.3; if (e.hp <= 0) kill(e, src); }
function kill(e, src) {
  if (!e.alive) return;
  e.alive = false; e.hp = 0; e.deadT = 0; e.killedBy = src; e.moving = false;
  if (e.role === 'edrone') { e.gone = true; fxExplosion(e.x, e.y, 2.5, true, 'grenade'); if (M && src === 'player') { M.stats.kills++; sop(pick(['רחפן הנפץ יורט!', 'יירוט! הרחפן נפל']), 'good'); } return; }
  if (e.decoy) { fxPuff(e.x, e.y, true); for (let i = 0; i < 10; i++) parts.push({ k: 'smoke', c: 'l', x: e.x + gauss() * 2, y: e.y + gauss() * 2, vx: gauss() * 3, vy: gauss() * 3, r: rnd(1, 2), gr: 1, t: 0, life: rnd(1.5, 3), a: 0.4 }); if (M && src === 'player') sop('זה היה פיתיון מתנפח — התחמושת בוזבזה', 'warn', true); return; }
  if (e.k !== 'p') {
    e.burn = rnd(15, 30); fxExplosion(e.x, e.y, e.k === 'v' ? 6 : 5, true, e.k === 'v' ? 'vehicle' : 'sec');
    if (e.role === 'tel') later(0.4, () => explode(e.x, e.y, 12, 200, { src: 'sec', bdmg: 0.6, fx: 'bomb' }));
    if (e.role === 'cache' || e.role === 'launcher' || e.role === 'crates' || e.role === 'uav') for (let i = rint(2, 4); i > 0; i--) later(rnd(0.3, 2.2), () => explode(e.x + gauss() * 6, e.y + gauss() * 6, 4, 50, { src: 'sec', bdmg: 0.3, fx: 'sec' }));
  }
  if (!M) return;
  if (src === 'player') {
    if (e.side === 'civ') { M.stats.civ++; radio(e.k === 'v' ? 'נפגע רכב אזרחי' : 'נפגעו אזרחים', 'warn'); const cf = M.Df.civFail; if (cf && M.stats.civ >= cf && !M.over) later(0.8, () => endMission(false, `הדרג המדיני עצר את המבצע — ${M.stats.civ} נפגעים אזרחיים`)); else if (cf && M.stats.civ === cf - 1) hq(`עוד פגיעה באזרחים — והמבצע ייעצר!`, 'bad', true); }
    else if (e.side === 'friend') { M.stats.ff++; radio('פגיעה בכוחותינו!', 'bad', true); }
    else if (e.side === 'hostage') radio('חטוף נפגע מהירי שלנו!', 'bad', true);
    else if (e.side === 'enemy') M.stats.kills++;
  }
  if (e.side === 'friend' && !e.tw) { M.stats.friendDead++; if (src !== 'player') radio(pick(['יש לנו נפגע!', 'לוחם נפגע!', 'נפגע בכוח, ממשיכים לפעול']), 'friend'); }
  if (e.side === 'hostage') M.stats.hostDead++;
  if (HOOK().onKill) HOOK().onKill(e, src);
  if (M.tw && M.tw.onKill) M.tw.onKill(e, src);
  if ((e.hvt || e.tag === 'מפקד' || e.nem || e.boss) && src === 'player') slowmo(1.2);
  if (e.nem && !M.nemDone) nemKilled();
  if (src === 'player') {
    if (e.side === 'civ' && !M.over) { M.civTalk = (M.civTalk || 0) + 1; if (M.civTalk === 1) hq('נפגעו אזרחים. כל העולם מסתכל עלינו — היזהרו!', 'bad', true); else if (M.civTalk === 3) hq('עוד פגיעות באזרחים יגבילו אותנו במשימות הבאות. עצרו וחשבו', 'bad', true); }
    if (e.side === 'friend' && !M.flags.ffTalk) { M.flags.ffTalk = true; hq('ירי על כוחותינו! לפני כל ירי — בדקו את הכוונת', 'bad', true); }
    if (e.side === 'enemy' && e.k === 'p') { M.kt = (M.kt || []).filter(t => M.t - t < 4); M.kt.push(M.t); if (M.kt.length === 3) sop(pick(['שלושה בבת אחת — פגיעה מצוינת!', 'יפה מאוד. האזור נקי יותר', 'ירי מדויק!']), 'good'); }
  }
}
function explode(x, y, Rr, dmg, o) {
  o = o || {}; const src = o.src || 'player', bd = o.bdmg === undefined ? 1 : o.bdmg, lt = o.light === undefined ? 1 : o.light;
  if (o.small) fxPuff(x, y, o.big); else fxExplosion(x, y, Rr, false, o.fx);
  const ruined = []; let hitE = false, hitD = false;
  for (const b of WD.bNear(x, y, Rr)) {
    if (b.ruined) continue;
    const inB = x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h, a = dmg * bd * (inB ? 1 : 0.45);
    b.hp -= a; b.hitT = 0.5;
    if (b.hp <= 0) { ruinBuilding(b); ruined.push(b); fxDust(b); SFX.boom(14); }
  }
  for (const e of ents) {
    if (!e.alive || e.gone) continue;
    if (e.inside) { const b = e.inside; if (ruined.includes(b) || b.ruined) { kill(e, src); continue; } if (circRect(x, y, Rr, b)) damage(e, dmg * 0.28 * Math.min(1.5, bd), src); continue; }
    const d = dist(x, y, e.x, e.y) - e.r;
    if (d < Rr) { const f = d <= 0 ? 1 : 1 - d / Rr; let a = dmg * (0.25 + 0.75 * f); if (e.k !== 'p') a *= e.hard ? bd : lt; if (e.bunkerOnly && bd < 1.5) a *= 0.12; if (e.side === 'enemy') { if (e.decoy) hitD = true; else hitE = true; } damage(e, a, src); }
    else if (e.k === 'p' && d < Rr * 6 + 20 && !o.small) panic(e, x, y);
    else if (e.k === 'p' && o.small && d < 20 && chance(0.7)) panic(e, x, y);
  }
  if (M && HOOK().onRuin) for (const b of ruined) HOOK().onRuin(b, src);
  if (M && HOOK().onBlast) HOOK().onBlast(x, y, Rr, src);
  if (M && src === 'player' && !o.small) { M.stats.shots = (M.stats.shots || 0) + 1; if (hitE || ruined.some(b => b.tgt)) M.stats.hits = (M.stats.hits || 0) + 1; if (hitD) M.stats.decoyHits = (M.stats.decoyHits || 0) + 1; enemyReact(x, y); }
}
/* פיצוצים: פרופיל לפי סוג הנשק וגודל הפיצוץ */
const FXP = {
  grenade: { flash: 2, fire: 6, fireR: [0.25, 0.45], fireL: [0.12, 0.3], dust: 14, dustSp: 3.2, smoke: 5, smokeC: 'g', debris: 10, dz: [6, 14], sparks: 6, shock: 0.6, embers: 0, decal: 0.8 },
  missile: { flash: 2.6, fire: 12, fireR: [0.3, 0.55], fireL: [0.25, 0.6], dust: 14, dustSp: 3, smoke: 12, smokeC: 'd', debris: 14, dz: [8, 20], sparks: 16, shock: 1, embers: 1, decal: 0.9 },
  bomb: { flash: 3, fire: 26, fireR: [0.25, 0.6], fireL: [0.5, 1.4], dust: 34, dustSp: 3.4, smoke: 30, smokeC: 'd', debris: 30, dz: [12, 34], sparks: 22, shock: 1.3, embers: 5, decal: 1, column: true },
  air: { flash: 3.4, fire: 32, fireR: [0.25, 0.6], fireL: [0.6, 1.6], dust: 40, dustSp: 3.4, smoke: 36, smokeC: 'd', debris: 36, dz: [14, 40], sparks: 26, shock: 1.4, embers: 6, decal: 1, column: true },
  bunker: { flash: 1.4, fire: 6, fireR: [0.3, 0.5], fireL: [0.2, 0.5], dust: 34, dustSp: 1.6, smoke: 6, smokeC: 'u', debris: 26, dz: [16, 40], sparks: 4, shock: 0.8, embers: 0, decal: 1.2, delay: 0.3, heave: true },
  vehicle: { flash: 2.4, fire: 14, fireR: [0.35, 0.6], fireL: [0.4, 1], dust: 6, dustSp: 2, smoke: 16, smokeC: 'd', debris: 16, dz: [8, 22], sparks: 14, shock: 0.8, embers: 2, decal: 0.9 },
  rpg: { flash: 2, fire: 7, fireR: [0.3, 0.5], fireL: [0.15, 0.4], dust: 10, dustSp: 3, smoke: 6, smokeC: 'g', debris: 8, dz: [6, 14], sparks: 8, shock: 0.6, embers: 0, decal: 0.8 },
  sec: { flash: 1.8, fire: 8, fireR: [0.3, 0.55], fireL: [0.2, 0.5], dust: 4, dustSp: 2, smoke: 6, smokeC: 'd', debris: 6, dz: [6, 16], sparks: 10, shock: 0.5, embers: 1, decal: 0.6 },
};
function fxExplosion(x, y, Rr, quiet, kind) {
  kind = FXP[kind] ? kind : Rr <= 5.5 ? 'grenade' : Rr >= 15 ? 'bomb' : 'missile';
  const P = FXP[kind], d0 = P.delay || 0, big = Rr >= 12;
  if (d0) { // פצצה חודרת: קודם חדירה קטנה, ואז התרוממות של הקרקע
    parts.push({ k: 'flash', x, y, r: Rr * 0.8, t: 0, life: 0.12 });
    for (let i = 0; i < 5; i++) parts.push({ k: 'smoke', c: 'u', x: x + gauss(), y: y + gauss(), vx: gauss() * 4, vy: gauss() * 4, r: rnd(1, 2), gr: 1.5, t: 0, life: rnd(1.5, 3), a: 0.7, drag: 3 });
  }
  parts.push({ k: 'flash', x, y, r: Rr * P.flash, t: -d0, life: big ? 0.35 : 0.2 });
  parts.push({ k: 'shock', x, y, r: Rr * 0.3, vr: Rr * 9 * P.shock, t: -d0, life: big ? 0.45 : 0.28 });
  if (big) parts.push({ k: 'shock', x, y, r: Rr * 0.2, vr: Rr * 4, t: -d0 - 0.05, life: 0.7, a: 0.35 });
  for (let i = 0; i < P.fire; i++) {
    const a = rnd(TAU), sp = rnd(0.2, 1.3) * Rr * (big ? 1.1 : 1.6), l = rnd(P.fireL[0], P.fireL[1]);
    parts.push({ k: 'fireball', x: x + gauss() * Rr * 0.15, y: y + gauss() * Rr * 0.15, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r: Rr * rnd(P.fireR[0], P.fireR[1]), gr: Rr * 0.25, t: -d0 - rnd(0, 0.08), life: l, drag: 4 });
    // כדור האש הופך לעשן
    if (chance(0.5)) parts.push({ k: 'smoke', c: P.smokeC === 'u' ? 'u' : 'd', x: x + Math.cos(a) * sp * l * 0.4, y: y + Math.sin(a) * sp * l * 0.4, vx: Math.cos(a) * sp * 0.25, vy: Math.sin(a) * sp * 0.25, r: Rr * rnd(0.2, 0.35), gr: Rr * 0.08 + 0.4, t: -d0 - l * 0.7, life: rnd(4, 9) * (big ? 1.4 : 1), a: rnd(0.35, 0.6), hot: 1, drag: 1.2 });
  }
  for (let i = 0; i < P.dust; i++) { // טבעת אבק שנזרקת לצדדים
    const a = rnd(TAU), sp = Rr * P.dustSp * rnd(0.6, 1.3);
    parts.push({ k: 'smoke', c: 'u', x: x + Math.cos(a) * Rr * 0.3, y: y + Math.sin(a) * Rr * 0.3, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r: Rr * rnd(0.2, 0.4) + 0.5, gr: Rr * 0.12 + 0.4, t: -d0 - rnd(0, 0.1), life: rnd(2.5, 6) * (P.heave ? 1.8 : 1), a: rnd(0.5, 0.75), drag: P.heave ? 1.6 : 2.6 });
  }
  for (let i = 0; i < P.smoke; i++) { // עמוד עשן שנשאר ונסחף ברוח
    const c = P.smokeC === 'd' ? (chance(0.5) ? 'd' : 'g') : P.smokeC;
    parts.push({ k: 'smoke', c, x: x + gauss() * Rr * 0.35, y: y + gauss() * Rr * 0.35, vx: gauss() * Rr * 0.3, vy: gauss() * Rr * 0.3, r: Rr * rnd(0.25, 0.45), gr: Rr * (P.column ? 0.16 : 0.12) + 0.3, t: -d0 - rnd(0.1, 0.8), life: rnd(7, 14) * (P.column ? 1.5 : 1), a: rnd(0.3, 0.55), hot: c === 'd' ? 1 : 0, drag: 1.2, wind: P.column ? 1.4 : 1 });
  }
  for (let i = 0; i < P.debris; i++) {
    const a = rnd(TAU), sp = Rr * rnd(1.5, 4.5), heavy = big && chance(0.3);
    parts.push({ k: 'debris', x, y, z: 0.5, vz: rnd(P.dz[0], P.dz[1]), vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, s: rnd(0.3, heavy ? 1.4 : 0.8), t: -d0, life: rnd(1.6, 3.2), drag: 0.6, tr: heavy, hot: P.heave ? 0 : 1, dirt: P.heave || kind === 'grenade' });
  }
  for (let i = 0; i < P.sparks; i++) { const a = rnd(TAU), sp = Rr * rnd(5, 12); parts.push({ k: 'spark', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, t: -d0, life: rnd(0.12, 0.35), drag: 2 }); }
  for (let i = 0; i < P.embers; i++) { const a = rnd(TAU), r = rnd(0.2, 0.9) * Rr; parts.push({ k: 'ember', x: x + Math.cos(a) * r, y: y + Math.sin(a) * r, r: rnd(0.6, 1.4) * (big ? 1.5 : 1), t: -d0 - rnd(0.2, 0.6), life: rnd(5, big ? 16 : 8), rate: big ? 5 : 3 }); }
  decals.push({ x, y, r: Rr * P.decal, t: 0, crater: P.heave }); if (decals.length > 90) decals.shift();
  const vis = onScreen(x, y, 80);
  if (!quiet || vis) { if (d0) later(d0, () => SFX.boom(Rr * 1.3)); else SFX.boom(Rr); if (!big) SFX.crack(); }
  if (vis) { const k = () => { shake = Math.min(1.4, shake + Rr / 14); flashT = Math.max(flashT, Math.min(0.3, Rr / 55)); if (Rr >= 5) vib(Rr >= 12 ? 70 : 25); }; if (d0) later(d0, k); else k(); }
  if (M) { scareBirds(x, y, 60 + Rr * 8); if (Rr >= 12 && M.fires) igniteNear(x, y, Rr + 4, 0.3); }
  trimParts();
}
function fxPuff(x, y, big) { // פגיעת כדור: אבק שניתז, ניצוצות, ובכבד גם רסיסי קרקע
  const k = big ? 2 : 1;
  for (let i = 0; i < 3 * k; i++) parts.push({ k: 'smoke', c: 'u', x: x + gauss() * 0.5 * k, y: y + gauss() * 0.5 * k, vx: gauss() * 3 * k, vy: gauss() * 3 * k, r: rnd(0.4, 0.8) * k, gr: 1.2 * k, t: 0, life: rnd(0.6, 1.3) * k, a: 0.6, drag: 4 });
  for (let i = 0; i < 2 * k; i++) { const a = rnd(TAU); parts.push({ k: 'spark', x, y, vx: Math.cos(a) * 25 * k, vy: Math.sin(a) * 25 * k, t: 0, life: 0.08 * k, drag: 2 }); }
  if (big) { for (let i = 0; i < 3; i++) { const a = rnd(TAU), sp = rnd(4, 9); parts.push({ k: 'debris', x, y, z: 0.3, vz: rnd(4, 9), vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, s: 0.3, t: 0, life: 1.4, drag: 0.6, dirt: true }); } decals.push({ x, y, r: 0.7, t: 0 }); if (decals.length > 90) decals.shift(); }
  trimParts();
}
function fxDust(b) {
  const cx = b.x + b.w / 2, cy = b.y + b.h / 2, n = Math.min(46, 12 + b.w * b.h / 22), R0 = Math.max(b.w, b.h) / 2;
  for (let i = 0; i < n; i++) { const a = rnd(TAU), r = rnd(0, R0); parts.push({ k: 'smoke', c: 'u', x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r, vx: Math.cos(a) * rnd(3, 9), vy: Math.sin(a) * rnd(3, 9), r: rnd(3, 6), gr: 1.8, t: -rnd(0, 0.5), life: rnd(7, 16), a: 0.65, drag: 1 }); }
  for (let i = 0; i < 18; i++) { const a = rnd(TAU), sp = rnd(4, 14); parts.push({ k: 'debris', x: cx + gauss() * R0 * 0.4, y: cy + gauss() * R0 * 0.4, z: rnd(1, 5), vz: rnd(4, 12), vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, s: rnd(0.5, 1.3), t: 0, life: rnd(2, 3.5), drag: 0.6, dirt: true }); }
}
function trimParts() { if (parts.length > 1400) parts.splice(0, parts.length - 1400); }
function muzzle(x, y, a) { parts.push({ k: 'muzzle', x: x + Math.cos(a) * 1.2, y: y + Math.sin(a) * 1.2, t: 0, life: 0.07, r: 1.2 }); }
function tracer(x0, y0, x1, y1, kind) { tracers.push({ x0, y0, x1, y1, t: 0, life: kind === 'aa' ? 0.3 : 0.16, kind }); if (tracers.length > 300) tracers.shift(); }
function updParts(dt) {
  let j = 0; const add = [];
  for (let i = 0; i < parts.length; i++) {
    const p = parts[i]; p.t += dt;
    if (p.t >= p.life) continue;
    if (p.t < 0) { parts[j++] = p; continue; }
    if (p.vx !== undefined) { const f = Math.exp(-dt * (p.drag || (p.k === 'smoke' || p.k === 'trail' ? 1.2 : 3))); p.vx *= f; p.vy *= f; p.x += p.vx * dt; p.y += p.vy * dt; }
    switch (p.k) {
      case 'smoke': case 'trail': case 'dust': { const w = p.wind || 1; p.x += WIND.x * w * dt; p.y += WIND.y * w * dt; p.r += (p.gr || 0) * dt * (1 - p.t / p.life * 0.6); break; }
      case 'ring': case 'shock': p.r += p.vr * dt; p.vr *= Math.exp(-dt * 3); break;
      case 'fireball': p.r += (p.gr || 0) * dt; break;
      case 'debris':
        if (p.z > 0) { p.z += p.vz * dt; p.vz -= 38 * dt; if (p.tr && chance(dt * 30)) add.push({ k: 'smoke', c: 'g', x: p.x, y: p.y, vx: 0, vy: 0, r: 0.35, gr: 0.8, t: 0, life: rnd(1.2, 2.4), a: 0.3 }); if (p.z <= 0) { p.z = 0; p.vx *= 0.15; p.vy *= 0.15; if (p.s > 0.9) add.push({ k: 'smoke', c: 'u', x: p.x, y: p.y, vx: 0, vy: 0, r: 0.8, gr: 1.5, t: 0, life: 1.6, a: 0.5 }); } }
        else { p.vx *= 0.8; p.vy *= 0.8; }
        break;
      case 'ember': if (chance(dt * p.rate)) add.push({ k: 'smoke', c: 'd', x: p.x + gauss() * 0.5, y: p.y + gauss() * 0.5, vx: gauss(), vy: gauss(), r: p.r * 0.8, gr: 1.4, t: 0, life: rnd(4, 9), a: 0.55, hot: 1 }); break;
    }
    parts[j++] = p;
  }
  parts.length = j; for (const q of add) parts.push(q);
  j = 0; for (let i = 0; i < tracers.length; i++) { const t = tracers[i]; t.t += dt; if (t.t < t.life) tracers[j++] = t; } tracers.length = j;
}
function updFlyers(dt) {
  for (let i = flyers.length - 1; i >= 0; i--) { const f = flyers[i]; f.t += dt; f.vx *= 1 + dt * 0.6; f.vy *= 1 + dt * 0.6; f.x += f.vx * dt; f.y += f.vy * dt;
    if (chance(dt * 40)) parts.push({ k: 'trail', x: f.x, y: f.y, vx: 0, vy: 0, r: 0.9, gr: 1.6, t: 0, life: 5, a: 0.55 });
    if (f.t > 4) flyers.splice(i, 1); }
}
function updRockets(dt) {
  for (let i = rockets.length - 1; i >= 0; i--) {
    const r = rockets[i]; r.t += dt; const p = Math.min(1, r.t / r.T);
    r.x = lerp(r.sx, r.tx, p); r.y = lerp(r.sy, r.ty, p);
    if (chance(dt * 30)) parts.push({ k: 'trail', x: r.x, y: r.y, vx: 0, vy: 0, r: 0.6, gr: 0.8, t: 0, life: 1.6, a: 0.5 });
    if (p >= 1) { rockets.splice(i, 1); explode(r.x, r.y, 4, 70, { src: 'enemy', bdmg: 0.4, fx: 'rpg' }); }
  }
}

/* ---------- ירי של השחקן ---------- */
const curW = () => loadout[selW];
const aimPoint = () => ({ x: cam.x + sway.x, y: cam.y + sway.y });
function canTrack(w) { const W = WEAPONS[w]; return !!(W.track || (W.laser && upv('laser'))); }
function lockCandidate(px) {
  if (jamLock()) return null;
  const sc = scaleNow(), a = aimPoint(); let best = null, bd = (px || (perk('lockfast') ? 40 : 28)) * DPR / sc;
  for (const e of ents) { if (!e.alive || e.inside || e.gone || e.side === 'friend' || e.side === 'hostage') continue; const d = dist(e.x, e.y, a.x, a.y) - e.r * 0.5; if (d < bd) { bd = d; best = e; } }
  return best;
}
function dangerClose(x, y, r) {
  for (const e of ents) if (e.alive && !e.inside && !e.gone && (e.side === 'friend' || e.side === 'hostage') && dist(e.x, e.y, x, y) < r + 7) return 'כוחותינו';
  if (M && M.type === 'rescue' && M.hb && !M.hb.ruined && circRect(x, y, r + 3, M.hb)) return 'בניין החטופים';
  return null;
}
function fire(auto) {
  if (!M || M.over || drone.down || paused) return;
  const s = curW(); if (!s) return;
  if (s.n <= 0) { if (!auto) radio('אין תחמושת מסוג זה — החליפו נשק', 'warn'); return; }
  if (fireCd > 0) return;
  const W = WEAPONS[s.w], a = aimPoint();
  if (heavyBanned() && HEAVY.includes(s.w)) { if (!auto) radio('אסור להטיל פצצות במשימה הזו', 'warn'); return; }
  if (W.radius > 2) {
    const dc = dangerClose(a.x, a.y, W.radius);
    if (dc && performance.now() - confirmAt > 2500) { confirmAt = performance.now(); radio(`זהירות: ${dc} בטווח הפגיעה! לחצו שוב לאישור`, 'bad'); say(dc === 'כוחותינו' ? 'כוחותינו בקרבת מקום' : 'זהירות, חטופים'); SFX.alarm(); return; }
  }
  confirmAt = 0;
  const lz = M.laser && M.laser.alive && !W.auto && s.w !== 'grenade';
  const lock = lz ? M.laser : canTrack(s.w) ? lockCandidate() : null;
  const T = W.flight * (drone.altF < 0.85 && !W.glide ? 1.4 : 1) * (s.w === 'loiter' && perk('lockfast') ? 0.8 : 1);
  if (W.decoyd) { // רחפן פיתיון: חג מעל הכוונת ומושך את הנ״מ
    M.decoyD = { x: a.x, y: a.y, cx: a.x, cy: a.y, t: 30, ang: rnd(TAU) }; s.n--; fireCd = W.cd; M.stats.used[s.w] = (M.stats.used[s.w] || 0) + 1; SFX.launch(); updWeapRow();
    sop('רחפן הפיתיון באוויר — הנ״מ יירה עליו כ־30 שניות', 'good'); return;
  }
  if (W.swarm) { // נחיל: כל רחפן ננעל על מטרה אחרת סביב הכוונת
    if (jamLock()) { radio('שיבוש אלקטרוני — הנחיל לא יכול להינעל', 'warn'); return; }
    const c = ents.filter(e => e.alive && !e.inside && !e.gone && e.side === 'enemy' && !e.decoy && (e.k !== 'p' || e.armed) && dist(e.x, e.y, a.x, a.y) < 45).sort((p, q) => (q.marked - p.marked) || dist(p.x, p.y, a.x, a.y) - dist(q.x, q.y, a.x, a.y));
    for (let i = 0; i < W.swarm; i++) { const L = c.length ? c[i % c.length] : null, t = W.flight + i * 0.35; shots.push({ w: s.w, W, x: L ? L.x : a.x + rnd(-6, 6), y: L ? L.y : a.y + rnd(-6, 6), lock: L, t, T: t, fpv: i === 0 }); }
    s.n--; fireCd = W.cd; M.stats.used[s.w] = (M.stats.used[s.w] || 0) + 1; SFX.launch(); later(0.2, SFX.launch); SFX.lock(); updWeapRow();
    sop(c.length ? `נחיל באוויר — ננעל על ${Math.min(c.length, W.swarm)} מטרות` : 'נחיל באוויר — אין מטרות נעולות, פוגע סביב הכוונת', 'good'); return;
  }
  if (W.blade && !lock) { radio('טיל ״להבים״ חייב נעילה — כוונו על מטרה', 'warn'); return; }
  const sh = { w: s.w, W, x: a.x, y: a.y, lock, t: T, T, gpsT: lock && gpsOn() && chance(0.3) ? T * rnd(0.3, 0.7) : 0, fpv: s.w === 'loiter' };
  if (W.auto) { // מקלע: פיזור שגדל באש רציפה, נותב כל כדור שלישי, ופרץ קצר בלחיצה
    M.heat = Math.min(1, (M.heat || 0) + (W.big ? 0.09 : 0.05) * (perk('steady') ? 0.7 : 1)); sh.spm = 1 + 1.6 * M.heat; M.shotN = (M.shotN || 0) + 1; sh.tr = M.shotN % 3 === 0;
    if (!auto) M.burst = W.big ? 4 : 6; else if (M.burst > 0) M.burst--;
  }
  shots.push(sh);
  s.n--; fireCd = W.cd; M.stats.used[s.w] = (M.stats.used[s.w] || 0) + 1;
  if (W.auto) (W.big ? SFX.gun50 : SFX.gun)(); else if (s.w === 'grenade') SFX.drop(); else SFX.launch();
  if (lock && !W.auto) SFX.lock();
  updWeapRow();
}
function ammoLeft() { return loadout.reduce((a, s) => a + s.n, 0) + (airBanned() ? 0 : S.air); }
function checkAmmo(dt) {
  const left = ammoLeft();
  if (left > 0 && left <= 3 && !M.flags.lowAmmo) { M.flags.lowAmmo = true; radio('התחמושת כמעט נגמרה!', 'warn', true); }
  const s = curW(); if (s && s.n <= 0) { const j = loadout.findIndex(q => q.n > 0); if (j >= 0) { selW = j; updWeapRow(); } }
  if (left === 0 && !shots.length) { M.noAmmoT = (M.noAmmoT || 0) + dt; if (M.noAmmoT > 4) endMission(false, 'נגמרה התחמושת לפני שהושלמו היעדים'); }
  else M.noAmmoT = 0;
}
function callAir() {
  if (!M || M.over || drone.down) return;
  if (airBanned()) { radio(heavyBanned() && hasMod('restrict') ? 'אזור רגיש — תקיפות מטוס אסורות במשימה הזו' : 'הלחץ הבינלאומי גבוה — הדרג המדיני לא מאשר תקיפות מטוס', 'warn'); return; }
  if (S.air <= 0) { radio('אין תקיפות מטוס במלאי — אפשר לקנות בחנות', 'warn'); return; }
  const a = aimPoint(), dc = dangerClose(a.x, a.y, 24);
  if (dc && performance.now() - confirmAt > 2500) { confirmAt = performance.now(); radio(`זהירות: ${dc} בטווח! לחצו שוב לאישור`, 'bad'); SFX.alarm(); return; }
  confirmAt = 0; S.air--; M.airUsed = (M.airUsed || 0) + 1; $('airN').textContent = S.air;
  shots.push({ w: 'air', W: { radius: 24, dmg: 520, bdmg: 2, light: 1.2, spread: 2 }, x: a.x, y: a.y, lock: null, t: 7, T: 7, air: true });
  radio('מטוס בדרך — פגיעה בעוד 7 שניות. התרחקו מהאזור!', 'good', true);
}
function updShots(dt) {
  for (let i = shots.length - 1; i >= 0; i--) {
    const s = shots[i]; s.t -= dt;
    if (s.lock && s.gpsT && s.t < s.gpsT) { s.lock = null; s.lost = true; radio('שיבוש GPS — הנעילה התנתקה!', 'warn'); }
    if (s.lock) { if (s.lock.alive && !s.lock.inside) { s.x = s.lock.x; s.y = s.lock.y; } else s.lock = null; }
    if (s.t <= 0) { shots.splice(i, 1); impact(s); }
  }
}
/* סחיפה ברוח: רימונים ופצצות לא מונחים זזים עם הרוח לפי זמן הנפילה (מקלעים, טילים מונחים ומטוס כמעט לא) */
function windDrift(s) {
  if (!s.W || s.air || s.lock || s.W.auto || s.W.track) return { x: 0, y: 0 };
  const k = (s.w === 'grenade' || s.w === 'smoke' ? 0.5 : s.w === 'missile' ? 0.12 : s.w === 'glide' ? 0.17 : s.w === 'illum' ? 0.8 : 0.3) * (s.T || 1);
  return { x: WIND.x * k, y: WIND.y * k };
}
function impact(s) {
  if (s.fpv && SET.fpv !== false && s === fpvShot()) { staticT = Math.max(staticT, 0.5); flashT = Math.max(flashT, 0.15); }
  const W = s.W; let sp = W.spread * (s.spm || 1) * (s.air ? 1 : upv('stab')) * (drone && drone.altF < 0.85 && !s.air && !W.glide ? 1.3 : 1); if (s.lock) sp *= gpsOn() ? 0.9 : 0.3;
  if (gpsOn() && (W.laser || W.track) && !s.lock) sp *= 1.4;
  if (W.blade) { // בלי פיצוץ: פגיעה רק במטרה הנעולה
    const t = s.lock && s.lock.alive ? s.lock : nearestOf(ents.filter(e => !e.gone), s.x, s.y, 1.5);
    fxPuff(s.x, s.y, true); SFX.crack(); if (t) { damage(t, W.dmg, 'player'); if (t.k === 'v' && !t.alive) radio('פגיעה ישירה ברכב — בלי נזק לסביבה', 'good'); } return;
  }
  if (hasMod('sand') && !W.auto && !W.track) sp *= 1.25;
  if (M && M.jam) sp *= 1 + M.jam * 0.8;
  const dr = windDrift(s);
  const x = s.x + gauss() * sp + dr.x, y = s.y + gauss() * sp + dr.y;
  if (W.smoke) { M.smokes.push({ x, y, r: 0.5, R: 17, t: 45 }); fxPuff(x, y, false); sop('מסך עשן מתפתח', 'good'); return; }
  if (W.illum) { M.illums.push({ x, y, z: 1, t: 40 }); SFX.flare(); sop('זיקוק תאורה באוויר', 'good'); return; }
  explode(x, y, W.radius, W.dmg, { src: 'player', bdmg: W.bdmg, light: W.light, small: !!W.auto, big: !!W.big, fx: s.air ? 'air' : s.w === 'loiter' ? 'missile' : s.w });
}

/* ---------- סימון וזיהוי ---------- */
function doMark() {
  if (!M || M.over) return;
  const a = aimPoint(), sc = scaleNow(), z = zoomEff();
  let best = null, bd = 30 * DPR / sc;
  for (const e of ents) { if (!e.alive || e.inside || e.gone) continue; const d = dist(e.x, e.y, a.x, a.y) - e.r; if (d < bd) { bd = d; best = e; } }
  const b = WD.bAt(a.x, a.y, 0.5);
  if (best && b && bd > 9 * DPR / sc) best = null;   // מכוונים לתוך מבנה — מסמנים את המבנה, אלא אם מישהו ממש בכוונת
  if (best) {
    const zp = perk('eye') ? 3 : 4, zv = perk('eye') ? 1.5 : 2;
    if (best.k === 'p' && z < zp) { radio(`קטן מדי לזיהוי — הגדילו זום (לפחות x${zp})`, 'warn'); return; }
    if (best.k !== 'p' && z < zv) { radio('הגדילו זום כדי לזהות', 'warn'); return; }
    markEnt(best, false); return;
  }
  if (b) {
    if (z < (perk('eye') ? 1.5 : 2)) { radio('הגדילו זום כדי לבדוק את המבנה', 'warn'); return; }
    const lbl = HOOK().onMarkB ? HOOK().onMarkB(b) : null; if (lbl === 'skip') return;
    b.label = lbl || 'אין ממצאים'; b.labelT = 7; SFX.lock();
    if (!lbl) radio('המבנה נבדק — לא נמצא ממצא חשוד'); else if (M.type === 'strike') radio('זוהה: ' + lbl, 'good');
    return;
  }
  radio('אין מטרה בכוונת — כוונו על אדם, רכב או מבנה', 'warn');
}
function markEnt(e, silent) {
  if (!silent && ((e.k === 's' && e.decoy) || (e.dec && e.dec.alive && !e.idd))) { identify(e); SFX.lock(); if (!e.idd && !(e.of && e.of.idd)) return; }
  const was = e.marked; e.marked = true;
  if (!silent) { SFX.lock(); radio((was ? 'מסומן: ' : 'זוהה: ') + label(e), e.side === 'enemy' ? 'bad' : e.side === 'civ' ? '' : 'friend'); }
  if (HOOK().onMark) HOOK().onMark(e, silent);
}
function autoId(dt) {
  aiT -= dt; if (aiT > 0) return; aiT = 0.5;
  if (zoomEff() < 3) return;
  for (const e of ents) {
    if (!e.alive || e.inside || e.marked || e.gone || e.side !== 'enemy' || !onScreen(e.x, e.y, 0)) continue;
    if (e.k === 'p' && !e.armed) continue;
    if (e.role === 'target' || e.role === 'amb' || e.smug || e.neutral || e.role === 'boat') continue;
    markEnt(e, true);
  }
}

/* ---------- אוכלוסייה כללית ---------- */
function populateCommon() {
  const Z = ZONES[M.zone], night = M.tod === 'night';
  const civN = Math.round(Z.civ * (night ? 0.35 : 1) * (M.civMul || 1));
  for (let i = 0; i < civN; i++) { const ed = WD.randEdge(0.2); if (!ed) break; const p = mkP('civ', 'civ', 0, 0, { st: 'walk' }); placeOnEdge(p, ed, rnd(), (chance(.5) ? 1 : -1) * rnd(4.6, 6.2)); }
  for (let i = 0; i < civN / 6; i++) {
    const b = pick(WD.B); if (!b) continue;
    const q = boundaryToward(b, b.x + b.w / 2 + rnd(-30, 30), b.y + b.h / 2 + rnd(-30, 30));
    for (let k = rint(1, 3); k > 0; k--) { let x = q.x + rnd(-2, 2), y = q.y + rnd(-2, 2); if (WD.bAt(x, y, 0.8)) { const f = WD.freeSpot(x, y, 3); x = f.x; y = f.y; } mkP('civ', 'civ', x, y, { st: 'stand', t: rnd(1, 5) }); }
  }
  const carN = Math.round(Z.cars * (night ? 0.5 : 1) * Math.min(1, M.civMul || 1));
  for (let i = 0; i < carN; i++) { const ed = WD.randEdge(0); if (!ed) break; const v = mkV('civ', 'car', 0, 0, { st: 'drive' }); placeOnEdge(v, ed, rnd(), 2.6); }
}
function placeAA(cx, cy, rad) {
  const lv = M.Df.aa, Z = ZONES[M.zone]; if (!lv) return;
  const sr = v => Math.floor(v + R());   // עיגול אקראי: 0.3 = סיכוי של 30% למקלע אחד
  const hm = sr([0, 1, 1.6, 2, 2.6][lv] * Z.aa), mp = sr([0, 0.35, 0.9, 1.4, 2][lv] * Z.aa * (Z.aa < 0.5 ? 0.5 : 1));
  for (let i = 0; i < hm; i++) { const p = WD.openSpot(cx + rnd(-rad, rad), cy + rnd(-rad, rad), 50); mkS('hmg', p.x, p.y); mkP('enemy', 'rifle', p.x + 2.2, p.y + 1.6, { st: 'post' }); }
  for (let i = 0; i < mp; i++) { const p = WD.freeSpot(cx + rnd(-rad, rad), cy + rnd(-rad, rad), 50); mkP('enemy', 'manpads', p.x, p.y, { st: 'post', passive: true }); }
}

