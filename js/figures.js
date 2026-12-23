'use strict';
/* DroneStrike — דמויות בעולם: שלד תלת־ממדי קטן שמוטל על המפה, תנוחות שמתחלפות בהדרגה, לבוש וציוד. נטען מ־index.html לפי הסדר; כל הקבצים חולקים את אותו מרחב גלובלי. */
/* =====================================================================
   כל אדם הוא שלד: אגן, חזה, ראש, ידיים ורגליים (עם מרפק וברך). ‎x = קדימה, ‎y = ימינה, ‎z = למעלה.
   המצלמה מלוכסנת מעט, ולכן ״למעלה״ מצויר כלפי ראש המסך. הדמות ממורכזת סביב e.x,e.y.
   ===================================================================== */
const FIG = { F: 1.45, kz: 0.72, dt: 0.016, now: 0 };
const SUN = { x: 0.5, y: 0.62, a: 0.34, k: '' }; // כיוון הצל, אורכו וחוזקו לפי השעה
function setSun() { const t = M ? M.tod : 'day'; if (SUN.k === t) return; SUN.k = t; Object.assign(SUN, { day: { x: 0.5, y: 0.6, a: 0.34 }, dawn: { x: -1.05, y: 0.62, a: 0.3 }, dusk: { x: 1.15, y: 0.56, a: 0.32 }, night: { x: 0.45, y: 0.55, a: 0.22 } }[t] || {}); }
const SKIN = ['#c9a27e', '#b48660', '#8f6446', '#d7b08a'], HAIR = ['#1d1712', '#2b2018', '#3a2a1c', '#151515'], SCARF = ['#e8e2d6', '#3a3f55', '#7b3b3b', '#4b4b55', '#a3927a'];
const DRESS = ['#8a4a5e', '#4a5b7a', '#6a5a86', '#3f6a62', '#93714a', '#54525c'], PANTS = ['#2b2f38', '#3c3a33', '#4a4238', '#3a4656', '#5a5348'];
function figStyle(e) {
  const h = k => hash(e.id * 3.7 + k * 11.3, e.id * 1.9 + k * 5.1), P = (l, k) => l[Math.floor(h(k) * l.length) % l.length];
  const s = { skin: P(SKIN, 1), hair: P(HAIR, 2), pants: P(PANTS, 3), top: e.col, cover: 'hair', cc: P(SCARF, 4), vest: '', shoe: '#23211f' };
  if (e.side === 'friend') Object.assign(s, { cover: 'helmet', cc: '#5d6c46', vest: 'plate', vc: '#3f4a30', pants: '#525f3b', top: '#66754a', shoe: '#5e4f38' });
  else if (e.side === 'hostage') Object.assign(s, { top: '#ddd6c6', pants: '#74777a', beard: 1, bind: 1 });
  else if (e.boss || e.nem) Object.assign(s, { cover: 'beret', cc: '#7a2530', vest: 'coat', vc: '#35423b', top: '#35423b', pants: '#232b27', beard: 1 });
  else if (e.side === 'enemy' && e.armed && e.role !== 'contact' && e.role !== 'suspect' && e.gun !== 'pistol') {
    Object.assign(s, { cover: ['mask', 'kef', 'hood', 'cap'][Math.floor(h(5) * 4)], vest: 'rig', vc: '#6b5a3a' });
    if (s.cover === 'mask' || s.cover === 'hood') s.cc = P(['#22252a', '#3a3f35', '#2e2a26'], 6); else if (s.cover === 'cap') s.cc = '#33362c';
    if (e.role === 'rpg') s.vest = 'rockets';
  } else { // אזרחים, חשודים ונוסעים: אותו מלבוש לכולם, כדי שהמראה לא יסגיר מי הוא מי
    const f = e.side === 'civ' && !e.sus && !e.armed && !e.car && h(7) < 0.42;
    if (f) Object.assign(s, { dress: P(DRESS, 8), cover: h(9) < 0.75 ? 'hijab' : 'long', top: P(DRESS, 8) });
    else { s.cover = ['hair', 'hair', 'cap', 'hair', 'kef'][Math.floor(h(10) * 5)]; if (s.cover === 'cap') s.cc = P(['#39424d', '#7a3a33', '#d8d2c2'], 11); s.beard = h(12) < 0.35; s.bag = !e.kid && h(13) < 0.22; }
    if (e.kid) { s.top = P(['#e0a53c', '#d9583e', '#4f9ac9', '#7bb661', '#e58fb0'], 14); s.dress = f ? s.top : 0; s.cover = f ? 'long' : 'hair'; s.beard = 0; }
  }
  return s;
}
/* יעד התנוחה לפי מצב הדמות. הערכים מתקרבים אליו בהדרגה, ולכן המעבר בין מצבים חלק */
function figPose(e) {
  const st = e.st, w = e.moving && e.alive ? 1 : 0, T = { cr: 0, pr: 0, aim: 0, hh: 0, ph: 0, mv: w, run: w && (e.run || st === 'flee' || st === 'panic') ? 1 : 0, dead: e.alive ? 0 : 1, up: 0 };
  if (e.alive) {
    if (st === 'prone') T.pr = 1; else if (st === 'cower') { T.cr = 1; T.hh = e.armed ? 0 : 1; } else if (st === 'panic') T.hh = 1; else if (st === 'fight') { T.aim = 1; T.cr = e.side === 'friend' || w ? 0.25 : 0.8; }
    if (e.armed && st === 'post' && e.cover) T.aim = 0.8;
    if (st === 'flee' && !e.armed && hash(e.id, 3) < 0.4) T.up = 1;
    if (e.spot && !w) T.ph = 1;
  }
  let p = e._p; if (!p) { p = e._p = T; p.t = FIG.now; return p; }
  const dt = Math.min(0.1, Math.max(0, FIG.now - p.t)); p.t = FIG.now; const k = 1 - Math.exp(-dt * 8), kd = 1 - Math.exp(-dt * 6);
  for (const q in T) p[q] += (T[q] - p[q]) * (q === 'dead' ? kd : k);
  return p;
}
const FQ = []; // תור ציור לדמות אחת, ממוין מהרחוק לקרוב
function drawFigure(e, th, sc) {
  const s = e._s || (e._s = figStyle(e)), p = figPose(e), t = FIG.now, hi = sc > 7, ph = t * 1.9 + e.id * 1.7;
  const S = FIG.F * (e.kid ? 0.7 : 1), ca = Math.cos(e.ang), sa = Math.sin(e.ang), KZ = FIG.kz;
  const C = th ? { top: '#dcdcdc', pants: '#c4c4c4', skin: '#ffffff', hair: '#f2f2f2', cc: '#e6e6e6', vc: '#a9a9a9', shoe: '#b0b0b0', out: 'rgba(40,40,40,0.55)', dress: '#d6d6d6' } : s;
  const out = th ? C.out : 'rgba(14,12,8,0.62)', f0 = (1 - p.pr) * (1 - p.dead) * 0.62;
  const X = (x, y, z) => (ca * x - sa * y) * S, Y = (x, y, z) => (sa * x + ca * y - z * KZ) * S + f0, D = (x, y, z) => sa * x + ca * y + z * 0.8;
  /* שלד */
  const flat = Math.max(p.pr, p.dead), wk = Math.sin(e.wp || 0) * p.mv, wc = Math.cos(e.wp || 0) * p.mv, st = 0.24 + p.run * 0.16;
  const pz = lerp(lerp(0.88, 0.5, p.cr), 0.13, flat) + Math.abs(wc) * 0.03, pit = lerp(0.03 + p.cr * 0.4 + p.run * 0.28, 1.5, p.pr) * (1 - p.dead) - 1.5 * p.dead + Math.sin(ph) * 0.012;
  const sp = Math.sin(pit), cp = Math.cos(pit), br = 1 + Math.sin(ph) * 0.02;
  const cx = sp * 0.5, cz = pz + cp * 0.5 * br, nx = sp * 0.56, nz = pz + cp * 0.56 * br + p.pr * 0.05, hx = sp * 0.76 + (1 - flat) * 0.03, hz = pz + cp * 0.76 * br + p.pr * 0.12;
  const look = (1 - p.mv) * (1 - p.aim) * (1 - flat) * Math.sin(t * 0.55 + e.id) * 0.8;
  ctx.save(); ctx.translate(e.x, e.y); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  /* צל על הקרקע */
  if (!th) {
    ctx.strokeStyle = ctx.fillStyle = `rgba(12,12,8,${SUN.a})`; const L = (1 - flat * 0.85) * (1 - p.cr * 0.4) * S * (e.alive ? 1 : 0.5), bx = (ca * cx) * S * flat, by = (sa * cx) * S * flat;
    ctx.lineWidth = (s.dress ? 0.5 : 0.36) * S; ctx.beginPath(); ctx.moveTo(bx * 0.2 + SUN.x * 0.1, f0 + by * 0.2 + SUN.y * 0.1); ctx.lineTo(bx + SUN.x * L * 1.25, f0 + by + SUN.y * L * 1.25); ctx.stroke();
    if (hi) { ctx.beginPath(); ctx.arc(bx + SUN.x * L * 1.55, f0 + by + SUN.y * L * 1.55, 0.17 * S, 0, TAU); ctx.fill(); }
  }
  let n = 0; const seg = (c, w, x0, y0, z0, x1, y1, z1, x2, y2, z2, b) => { const q = FQ[n] || (FQ[n] = {}); n++; q.k = 0; q.c = c; q.w = w * S; q.a = X(x0, y0, z0); q.b = Y(x0, y0, z0); q.d0 = X(x1, y1, z1); q.e = Y(x1, y1, z1); q.m = x2 !== undefined; if (q.m) { q.f = X(x2, y2, z2); q.g = Y(x2, y2, z2); } q.d = D((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2) + (b || 0); };
  const cb = (d, fn) => { const q = FQ[n] || (FQ[n] = {}); n++; q.k = 1; q.fn = fn; q.d = d; };
  /* רגליים */
  for (const sd of [-1, 1]) {
    let fx = sd * wk * st * 1.25, fz = 0.05 + Math.max(0, sd * wc) * 0.16 * p.mv; const hy = sd * 0.1; let fy = sd * 0.12;
    fx = lerp(fx, sd > 0 ? 0.26 : -0.3, p.cr * (1 - p.mv)); fx = lerp(fx, -0.84, p.pr); fx = lerp(fx, 0.82, p.dead); fz = lerp(fz, 0.06, flat); fy = lerp(fy, sd * (0.16 + p.dead * 0.12), flat);
    const dx = fx, dz = fz - pz, L = Math.hypot(dx, dz), bend = Math.sqrt(Math.max(0, 0.2 - L * L / 4)), kx = dx / 2 - dz / (L || 1) * bend * (1 - flat), kz = pz + dz / 2 + dx / (L || 1) * bend * (1 - flat) + 0.02;
    if (!s.dress) seg(C.pants, 0.17, 0, hy, pz, kx, (hy + fy) / 2, kz, fx, fy, fz + 0.04); else if (hi) seg(C.skin, 0.1, kx, (hy + fy) / 2, kz * 0.6, fx, fy, fz + 0.03);
    if (hi) seg(C.shoe, 0.13, fx - 0.03, fy, fz, fx + 0.14 * (1 - flat), fy, fz - 0.01);
  }
  /* גוף */
  const gear = s.vest, tw = 0.36;
  if (s.dress) cb(D(0, 0, pz * 0.7), () => { // שמלה: טרפז מהמותן אל הקרסוליים
    const bz = lerp(0.14, 0.1, flat), bx = lerp(wk * 0.1, p.dead > 0.5 ? 0.6 : -0.6, flat), wy = 0.25 + p.cr * 0.08, ax = X(cx * 0.5, 0, pz + 0.12), ay = Y(cx * 0.5, 0, pz + 0.12), gx = X(bx, 0, bz), gy = Y(bx, 0, bz), W = wy * S, sway = Math.sin(ph * 1.3) * 0.02 * S;
    ctx.beginPath(); if (flat > 0.5) { ctx.lineWidth = 0.44 * S; ctx.strokeStyle = C.dress; ctx.moveTo(ax, ay); ctx.lineTo(gx, gy); ctx.stroke(); return; }
    ctx.moveTo(ax - 0.17 * S, ay); ctx.lineTo(gx - W + sway, gy); ctx.quadraticCurveTo(gx, gy + 0.14 * S, gx + W + sway, gy); ctx.lineTo(ax + 0.17 * S, ay); ctx.closePath(); ctx.strokeStyle = out; ctx.lineWidth = 0.06 * S; ctx.stroke(); ctx.fillStyle = C.dress; ctx.fill();
    if (hi) { ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.beginPath(); ctx.moveTo(ax + 0.03 * S, ay); ctx.lineTo(gx + 0.05 * S, gy + 0.05 * S); ctx.lineTo(gx + W + sway, gy); ctx.lineTo(ax + 0.17 * S, ay); ctx.fill(); }
  });
  seg(C.top, tw, 0, 0, pz + 0.05, cx * 0.86, 0, pz + (cz - pz) * 0.86);
  seg(C.top, 0.21, cx * 0.95, -0.15, cz - 0.03, cx * 0.95, 0.15, cz - 0.03, undefined, 0, 0, 0.02);
  if (gear === 'plate' || gear === 'rig') { seg(C.vc, 0.29, cx * 0.3, 0, lerp(pz, cz, 0.3), cx * 0.84, 0, lerp(pz, cz, 0.84), undefined, 0, 0, 0.05); if (sc > 11) cb(D(cx * 0.5, 0, cz) + 0.1, () => { ctx.strokeStyle = th ? '#8d8d8d' : gear === 'plate' ? '#59663f' : '#94825a'; ctx.lineWidth = 0.07 * S; ctx.lineCap = 'butt'; for (const y of [-0.12, 0, 0.12]) { ctx.beginPath(); ctx.moveTo(X(cx * 0.4 + 0.14, y, lerp(pz, cz, 0.35)), Y(cx * 0.4 + 0.14, y, lerp(pz, cz, 0.35))); ctx.lineTo(X(cx * 0.6 + 0.14, y, lerp(pz, cz, 0.62)), Y(cx * 0.6 + 0.14, y, lerp(pz, cz, 0.62))); ctx.stroke(); } ctx.lineCap = 'round'; }); }
  if (gear === 'plate' && hi) seg(th ? '#9a9a9a' : '#465232', 0.24, cx * 0.4 - 0.2, 0, lerp(pz, cz, 0.4), cx * 0.85 - 0.2, 0, lerp(pz, cz, 0.85)); // תרמיל גב
  if (gear === 'rockets') { seg(C.vc, 0.2, cx * 0.3, 0, lerp(pz, cz, 0.3), cx * 0.8, 0, lerp(pz, cz, 0.8), undefined, 0, 0, 0.04); for (const y of [-0.1, 0.1]) seg(th ? '#a0a0a0' : '#74805a', 0.11, cx * 0.4 - 0.22, y, lerp(pz, cz, 0.3), cx - 0.22, y * 1.5, cz + 0.22); }
  if (gear === 'coat') { seg(C.top, 0.42, 0, 0, pz - 0.18 * (1 - flat), cx * 0.4, 0, lerp(pz, cz, 0.4), undefined, 0, 0, 0.03); if (hi) seg(th ? '#999' : '#17191a', 0.09, 0.05, -0.17, pz + 0.08, 0.05, 0.17, pz + 0.08, undefined, 0, 0, 0.12); }
  if (s.bag && hi) seg(th ? '#a0a0a0' : '#7a5530', 0.18, -0.02, 0.24, pz - 0.02, 0.1, 0.24, pz - 0.02, undefined, 0, 0, 0.1);
  if (s.bind && !flat) seg(th ? '#aaa' : '#b7a878', 0.1, 0.27, -0.05, pz + 0.12, 0.27, 0.05, pz + 0.12, undefined, 0, 0, 0.3);
  /* ידיים ונשק */
  const g = e.armed ? e.gun || 'ak' : '', tube = g === 'rpg' || g === 'manpads', sw = wk * (0.24 + p.run * 0.12), run = p.run;
  const hand = (sd, x, y, z) => { // מפרק פשוט: מרפק באמצע הדרך, מוטה החוצה ולמטה
    const sx = cx * 0.98, sy = sd * 0.21, sz = cz - 0.02, dx = x - sx, dy = y - sy, dz = z - sz, L = Math.min(0.58, Math.hypot(dx, dy, dz)) || 0.01, b = Math.sqrt(Math.max(0, 0.085 - L * L / 4));
    seg(C.top, 0.125, sx, sy, sz, sx + dx / 2 - 0.3 * b, sy + dy / 2 + sd * b * 0.8, sz + dz / 2 - b * 0.7, x, y, z, 0.05); if (hi) cb(D(x, y, z) + 0.12, () => { ctx.fillStyle = th ? '#fff' : s.vest === 'plate' ? '#39402f' : s.skin; ctx.beginPath(); ctx.arc(X(x, y, z), Y(x, y, z), 0.075 * S, 0, TAU); ctx.fill(); });
  };
  if (e.alive || p.dead < 0.6) {
    const aim = Math.max(p.aim, p.pr), rel = 1 - aim, bz = cz - 0.02;
    if (tube) { const z = cz + 0.13; hand(1, cx + 0.2, 0.17, z - 0.09); hand(-1, cx + 0.44, 0.06, z - 0.07); figGun(g, cx + 0.1, 0.17, z, 1, 0, (0.1 + 0.25 * aim) * (g === 'manpads' ? 1.4 : 0.4) * (1 - p.pr), th, seg, hi); }
    else if (g === 'pistol') { const rx = lerp(0.06 + sw, cx + 0.5, aim), rz = lerp(cz - 0.5, bz, aim), ry = lerp(0.26, 0.06, aim); hand(1, rx, ry, rz); hand(-1, lerp(0.06 - sw, cx + 0.46, aim), lerp(-0.26, 0, aim), lerp(cz - 0.5, bz - 0.03, aim)); figGun(g, rx, ry, rz, 1, 0, lerp(-1.1, 0, aim), th, seg, hi); }
    else if (g) { const gx = lerp(0.2, cx + 0.24, aim), gy = lerp(0.12, 0.09, aim), gz = lerp(cz - 0.3 + Math.abs(wk) * 0.02, bz + 0.02, aim), yaw = lerp(-0.75 + run * 0.35, -0.03, aim), pt = lerp(-0.35 + run * 0.5, 0, aim), c = Math.cos(pt); hand(1, gx, gy, gz - 0.04); hand(-1, gx + 0.36 * Math.cos(yaw) * c, gy + 0.36 * Math.sin(yaw) * c, gz + 0.36 * Math.sin(pt) - 0.03); figGun(g, gx, gy, gz, Math.cos(yaw), Math.sin(yaw), pt, th, seg, hi); }
    else for (const sd of [-1, 1]) { // בלי נשק: תנועה, ידיים על הראש, טלפון, נפנוף
      let x = 0.05 - sd * sw, y = sd * 0.27, z = cz - 0.5 + Math.abs(sw) * 0.2;
      if (s.bind) { x = 0.26; y = sd * 0.07; z = pz + 0.13; }
      const mix = (k, a, b, c) => { x = lerp(x, a, k); y = lerp(y, b, k); z = lerp(z, c, k); };
      if (p.run > 0.01) mix(p.run * 0.6, cx + 0.2 - sd * wk * 0.25, sd * 0.24, cz - 0.24); if (p.up > 0.01) mix(p.up, cx + 0.1, sd * 0.34, cz + 0.4 + Math.sin(t * 13 + sd) * 0.07); if (p.hh > 0.01) mix(p.hh, hx, sd * 0.17, hz + 0.04);
      if (sd > 0 && p.ph > 0.01) mix(p.ph, hx + 0.08, 0.17, hz - 0.03); if (p.pr > 0.01) mix(p.pr, hx + 0.08, sd * 0.15, hz + 0.02); if (p.dead > 0.01) mix(p.dead, cx, sd * 0.5, 0.06);
      hand(sd, x, y, z); if (sd > 0 && p.ph > 0.5 && hi) seg(th ? '#999' : '#0c1014', 0.07, x + 0.03, y, z - 0.04, x + 0.03, y, z + 0.1, undefined, 0, 0, 0.2);
    }
  } else { hand(1, cx - 0.05, 0.5, 0.06); hand(-1, cx + 0.12, -0.46, 0.06); }
  /* ראש */
  cb(D(hx, 0, hz) + 0.12, () => {
    const x = X(hx, 0, hz), y = Y(hx, 0, hz), r = (e.kid ? 0.235 : 0.2) * S, la = e.ang + look, fx = Math.cos(la), fy = Math.sin(la), front = flat > 0.5 ? (p.dead > 0.5 ? 1 : 0.2) : fy; // front>0: רואים את הפנים
    if (hi) { ctx.strokeStyle = th ? '#eee' : s.skin; ctx.lineWidth = 0.13 * S; ctx.beginPath(); ctx.moveTo(X(nx, 0, nz), Y(nx, 0, nz)); ctx.lineTo(x, y); ctx.stroke(); ctx.fillStyle = out; ctx.beginPath(); ctx.arc(x, y, r + 0.035 * S, 0, TAU); ctx.fill(); }
    const cover = s.cover, cc = cover === 'hair' || cover === 'long' ? C.hair : C.cc; ctx.fillStyle = cc; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
    if (cover === 'hijab' && hi) { ctx.beginPath(); ctx.ellipse(x, y + r * 0.95, r * 1.12, r * 0.6, 0, 0, TAU); ctx.fill(); } else if (cover === 'long' && hi) { ctx.beginPath(); ctx.ellipse(x - fx * r * 0.5, y + r * 0.7, r * 0.85, r * 0.9, 0, 0, TAU); ctx.fill(); }
    if (front > -0.45) { // פנים בצד שאליו מסתכלים
      const k = clamp((front + 0.45) / 0.9, 0, 1), ox = x + fx * r * 0.45, oy = y + r * 0.2 + fy * r * 0.12; ctx.fillStyle = th ? '#fff' : s.skin; ctx.beginPath(); ctx.ellipse(ox, oy, r * lerp(0.4, 0.7, k), r * 0.72, 0, 0, TAU); ctx.fill();
      if (cover === 'mask' || cover === 'hood') { ctx.fillStyle = cc; ctx.beginPath(); ctx.ellipse(ox, oy + r * 0.38, r * 0.72, r * 0.46, 0, 0, TAU); ctx.fill(); } else if (s.beard && !th) { ctx.fillStyle = s.hair; ctx.beginPath(); ctx.ellipse(ox, oy + r * 0.44, r * 0.55, r * 0.34, 0, 0, TAU); ctx.fill(); }
      if (sc > 16 && k > 0.4 && !th) { ctx.fillStyle = '#17110c'; const bl = Math.sin(t * 0.9 + e.id * 2.3) > 0.985 || p.dead > 0.5 ? 0.02 : 0.1; for (const q of [-1, 1]) { ctx.beginPath(); ctx.ellipse(ox + q * r * 0.28, oy - r * 0.05, r * 0.09, r * bl, 0, 0, TAU); ctx.fill(); } }
    }
    ctx.fillStyle = cc;
    if (cover === 'helmet') { ctx.beginPath(); ctx.arc(x, y - r * 0.12, r * 1.14, Math.PI * 0.93, TAU + Math.PI * 0.07); ctx.quadraticCurveTo(x, y + r * 0.32, x - r * 1.12, y + r * 0.12); ctx.fill(); if (hi && !th) { ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.beginPath(); ctx.ellipse(x - r * 0.35, y - r * 0.65, r * 0.45, r * 0.25, -0.5, 0, TAU); ctx.fill(); ctx.fillStyle = '#20261f'; ctx.beginPath(); ctx.arc(x + fx * r * 0.8, y - r * 0.45 + fy * r * 0.3, r * 0.24, 0, TAU); ctx.fill(); } }
    else if (cover === 'cap' || cover === 'beret') { ctx.beginPath(); ctx.ellipse(x + (cover === 'beret' ? r * 0.2 : 0), y - r * 0.42, r * 1.1, r * 0.68, 0, 0, TAU); ctx.fill(); if (cover === 'cap') { ctx.beginPath(); ctx.ellipse(x + fx * r * 0.85, y - r * 0.2 + fy * r * 0.35, r * 0.6, r * 0.28, la, 0, TAU); ctx.fill(); } else if (!th) { ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.arc(x - r * 0.3, y - r * 0.35, r * 0.17, 0, TAU); ctx.fill(); } }
    else if (cover === 'kef') { ctx.beginPath(); ctx.ellipse(x, y - r * 0.4, r * 1.08, r * 0.7, 0, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.ellipse(x - fx * r * 0.6, y + r * 0.6, r * 0.7, r * 0.75, 0, 0, TAU); ctx.fill(); if (hi && !th) { ctx.strokeStyle = '#1c1a18'; ctx.lineWidth = r * 0.2; ctx.beginPath(); ctx.ellipse(x, y - r * 0.36, r * 0.98, r * 0.5, 0, Math.PI, TAU); ctx.stroke(); } }
    else if (cover === 'mask' || cover === 'hood' || cover === 'hijab') { ctx.lineWidth = r * 0.42; ctx.strokeStyle = cc; ctx.beginPath(); ctx.arc(x, y, r * 0.88, Math.PI * 0.9, TAU + Math.PI * 0.1); ctx.stroke(); }
    else { ctx.beginPath(); ctx.arc(x, y - r * 0.1, r, Math.PI * 0.98, TAU + 0.06); ctx.quadraticCurveTo(x, y - r * 0.62, x - r, y - r * 0.05); ctx.fill(); }
  });
  /* ציור לפי עומק */
  const L = FQ.slice(0, n).sort((a, b) => a.d - b.d), ol = 0.07 * S;
  for (const q of L) {
    if (q.k) { q.fn(); continue; }
    ctx.beginPath(); ctx.moveTo(q.a, q.b); ctx.lineTo(q.d0, q.e); if (q.m) ctx.lineTo(q.f, q.g);
    if (hi) { ctx.strokeStyle = out; ctx.lineWidth = q.w + ol; ctx.stroke(); } ctx.strokeStyle = q.c; ctx.lineWidth = q.w; ctx.stroke();
    if (sc > 12 && !th && q.w > 0.17 * S) { ctx.strokeStyle = 'rgba(255,255,255,0.13)'; ctx.lineWidth = q.w * 0.34; ctx.translate(-q.w * 0.22, -q.w * 0.05); ctx.stroke(); ctx.translate(q.w * 0.22, q.w * 0.05); }
  }
  ctx.restore();
}
function figGun(g, x, y, z, ux, uy, pt, th, seg, hi) { // הקנה בכיוון (ux,uy) בשיפוע pt; כל סוג עם צללית משלו
  const c = Math.cos(pt), s = Math.sin(pt), blk = th ? '#3a3a3a' : '#17191a', wood = th ? '#4a4a4a' : '#8a5a30', grn = th ? '#5a5a5a' : '#66734a', B = 0.16;
  const L = (col, w, a, b, up = 0, bb = 0) => seg(col, w, x + ux * c * a, y + uy * c * a, z + s * a + up, x + ux * c * b, y + uy * c * b, z + s * b + up, undefined, 0, 0, B + bb);
  if (g === 'pistol') { L(blk, 0.08, 0, 0.2); return; }
  if (g === 'rpg') { L(grn, 0.13, -0.7, 0.62); if (hi) L(wood, 0.16, -0.25, 0.1, 0, 0.01); L(th ? '#777' : '#74805a', 0.2, 0.7, 0.92, 0, 0.01); L(th ? '#888' : '#c9b98a', 0.09, 0.92, 1.1, 0, 0.02); return; }
  if (g === 'manpads') { L(grn, 0.16, -0.8, 0.95); L(blk, 0.2, 0.9, 0.98, 0, 0.01); if (hi) { L(blk, 0.14, 0.15, 0.36, 0.13, 0.02); L('#ffd166', 0.165, -0.3, -0.27, 0, 0.02); } return; }
  L(blk, 0.075, -0.12, 0.78); if (hi) { L(g === 'ak' ? wood : blk, 0.1, -0.3, -0.12, -0.02, 0.01); L(g === 'ak' ? wood : '#2f3638', 0.1, 0.28, 0.5, 0, 0.01); L(blk, 0.08, 0.14, 0.2, -0.12, 0.01); if (g === 'm4') L(blk, 0.07, 0.08, 0.2, 0.08, 0.02); } else L(blk, 0.1, -0.28, 0.4);
}
const drawBody = (e, th) => { const s = VX.sc; if (!th) { ctx.fillStyle = 'rgba(30,24,18,0.22)'; ctx.beginPath(); ctx.ellipse(e.x, e.y + 0.15, 1.5, 1, 0, 0, TAU); ctx.fill(); } const f = clamp(1 - e.deadT / 120, 0, 1); if (th) ctx.globalAlpha = 0.35 + 0.65 * f; drawFigure(e, th, s); ctx.globalAlpha = 1; };
function drawPeople(sc, th, inV) {
  const minR = 1.3 * DPR / sc, near = [];
  for (const e of ents) {
    if (e.k !== 'p' || !e.alive || e.inside || e.gone || !inV(e.x, e.y, 3)) continue;
    const r = Math.max(e.r, minR);
    if (th) { ctx.globalAlpha = 0.45; ctx.drawImage(GLOW, e.x - r * 2.4, e.y - r * 2.4, r * 4.8, r * 4.8); ctx.globalAlpha = 1; }
    if (sc > 3.2) { near.push(e); continue; }
    if (th) { ctx.fillStyle = '#f7f7f7'; circle(e.x, e.y, r * 0.75); continue; }
    ctx.fillStyle = 'rgba(0,0,0,0.33)'; ctx.beginPath(); ctx.ellipse(e.x + r * 0.6, e.y + r * 0.7, r * 1.1, r * 0.6, 0.7, 0, TAU); ctx.fill();
    ctx.fillStyle = e.side === 'friend' ? '#66754a' : e.col; ctx.beginPath(); ctx.ellipse(e.x, e.y + r * 0.2, r * 0.75, r * 0.95, 0, 0, TAU); ctx.fill();
    if (sc > 1.6) { const s = e._s || (e._s = figStyle(e)); ctx.fillStyle = s.cover === 'hair' ? s.skin : s.cc; circle(e.x, e.y - r * 0.6, r * 0.5); }
  }
  near.sort((a, b) => a.y - b.y); for (const e of near) drawFigure(e, th, sc);
}
