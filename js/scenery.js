'use strict';
/* DroneStrike — הנוף: בניינים תלת־ממדיים, צמחייה, כבישים, מרקמי קרקע, צללים, אורות ואווירה. נטען מ־index.html לפי הסדר; כל הקבצים חולקים את אותו מרחב גלובלי. */
/* =====================================================================
   איכות גרפית: 2 = מלאה, 1 = בינונית, 0 = חסכונית. במצב ״אוטומטי״ יורדת לבד אם המכשיר איטי
   ===================================================================== */
const G = { q: 2, avg: 16, n: 0 };
function gfxTick(raw) { if (SET.gfx && SET.gfx !== 'auto') { G.q = SET.gfx === 'low' ? 0 : 2; return; } if (raw > 0.2 || document.hidden) return; G.avg += (raw * 1000 - G.avg) * 0.03; if (++G.n > 150 && G.q > 0 && G.avg > 30) { G.q--; G.n = 0; } }
const hash = (a, b) => { let x = Math.imul(Math.round(a * 13) ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(Math.round(b * 7) + 0x632be5ab, 0xc2b2ae35); x ^= x >>> 15; return ((x >>> 0) % 1000) / 1000; };
const FLH = 3.2, LEAN = { x: 0, y: -0.34 }; // גובה קומה, וכמה זז הגג לכל מטר גובה (הרכיב האופקי נע עם הרחפן)
const roofOff = b => ({ x: LEAN.x * b.f * FLH, y: LEAN.y * b.f * FLH });
const LAMP = sprite([[0, 'rgba(255,214,150,0.9)'], [0.3, 'rgba(255,190,110,0.35)'], [1, 'rgba(255,170,80,0)']], 64);
const SHADE = sprite([[0, 'rgba(10,16,22,0.9)'], [0.55, 'rgba(10,16,22,0.5)'], [1, 'rgba(10,16,22,0)']], 128);
const FOGG = sprite([[0, 'rgba(225,230,226,0.8)'], [0.5, 'rgba(225,230,226,0.35)'], [1, 'rgba(225,230,226,0)']], 128);
const SANDG = sprite([[0, 'rgba(196,150,92,0.8)'], [0.5, 'rgba(196,150,92,0.35)'], [1, 'rgba(196,150,92,0)']], 128);
const CONE = (() => { const c = mkCanvas(128, 96), g = c.getContext('2d'), q = g.createRadialGradient(0, 48, 2, 0, 48, 126); q.addColorStop(0, 'rgba(255,240,200,0.95)'); q.addColorStop(0.35, 'rgba(255,226,160,0.4)'); q.addColorStop(1, 'rgba(255,215,140,0)'); g.fillStyle = q; g.beginPath(); g.moveTo(0, 38); g.lineTo(128, 0); g.lineTo(128, 96); g.lineTo(0, 58); g.fill(); return c; })();

/* ---------- אריחים: בניינים לפי גובה ---------- */
function shadowPath(p, x, y, w, h, a, b) { // מלבן שנמשך לאורך (a,b), ‎b≥0; תמיד עם כיוון השעון
  if (a >= 0) { p.moveTo(x, y); p.lineTo(x + w, y); p.lineTo(x + w + a, y + b); p.lineTo(x + w + a, y + h + b); p.lineTo(x + a, y + h + b); p.lineTo(x, y + h); }
  else { p.moveTo(x, y); p.lineTo(x + w, y); p.lineTo(x + w, y + h); p.lineTo(x + w + a, y + h + b); p.lineTo(x + a, y + h + b); p.lineTo(x + a, y + b); } p.closePath();
}
function buildTileB(T) {
  T.sk = null; T.rubB = new Path2D(); T.rub = new Path2D(); T.stub = new Path2D(); T.hasRub = false; T.fl = [];
  for (const b of T.b) {
    if (b.ruined) {
      T.hasRub = true; T.rubB.rect(b.x - 0.4, b.y - 0.4, b.w + 0.8, b.h + 0.8);
      for (const r of b.rub) T.rub.rect(r[0], r[1], r[2], r[3]);
      for (let i = 0; i < 5; i++) { const q = hash(b.x + i * 7, b.y), l = 1.5 + hash(b.y, b.x + i) * Math.min(b.w, b.h) * 0.45; if (i % 2) T.stub.rect(b.x + q * (b.w - l), i < 3 ? b.y : b.y + b.h - 0.5, l, 0.5); else T.stub.rect(i < 3 ? b.x : b.x + b.w - 0.5, b.y + q * (b.h - l), 0.5, l); }
      continue;
    }
    const F = T.fl[b.f] || (T.fl[b.f] = { b: [], roof: [], all: new Path2D(), inn: new Path2D(), dsh: new Path2D(), dsd: new Path2D(), tk: new Path2D(), tks: new Path2D(), sol: new Path2D(), ac: new Path2D(), hut: new Path2D(), huts: new Path2D(), rib: new Path2D() });
    F.b.push(b); (F.roof[b.s] || (F.roof[b.s] = new Path2D())).rect(b.x, b.y, b.w, b.h); F.all.rect(b.x, b.y, b.w, b.h); F.inn.rect(b.x + 0.45, b.y + 0.45, b.w - 0.9, b.h - 0.9);
    if (b.ind) { for (let x = b.x + 1.6; x < b.x + b.w - 0.8; x += 1.6) { F.rib.moveTo(x, b.y + 0.3); F.rib.lineTo(x, b.y + b.h - 0.3); } for (let x = b.x + 4; x < b.x + b.w - 4; x += 8) F.sol.rect(x, b.y + b.h * 0.25, 2.4, b.h * 0.5); continue; }
    if (b.w > 8 && b.h > 8 && b.f > 1 || hash(b.x, b.y * 3) < 0.3) { const hw = 2.6, hh = 2.2, hx = b.x + (hash(b.y, b.x * 2) < 0.5 ? 0.6 : b.w - hw - 0.6), hy = b.y + 0.7 + hash(b.x, 5) * Math.max(0, b.h - hh - 1.8); b.hut = [hx, hy, hw, hh]; F.huts.rect(hx, hy - 0.05, hw, hh); F.hut.rect(hx, hy - 0.75, hw, hh); shadowPath(F.dsh, hx, hy, hw, hh, 1.1, 1.2); }
    for (const [dx, dy, k] of b.det) {
      const x = b.x + clamp(dx, 1.2, b.w - 1.8), y = b.y + clamp(dy, 1.2, b.h - 1.4); if (b.hut && x > b.hut[0] - 1 && x < b.hut[0] + b.hut[2] + 1 && y > b.hut[1] - 1.4 && y < b.hut[1] + b.hut[3] + 0.8) continue;
      if (k === 0) { F.dsh.moveTo(x + 1.35, y + 0.7); F.dsh.ellipse(x + 0.6, y + 0.7, 0.75, 0.6, 0, 0, TAU); F.tks.rect(x - 0.6, y - 0.55, 1.2, 0.75); F.tks.moveTo(x + 0.6, y + 0.2); F.tks.ellipse(x, y + 0.2, 0.6, 0.4, 0, 0, TAU); F.tk.moveTo(x + 0.6, y - 0.55); F.tk.ellipse(x, y - 0.55, 0.6, 0.42, 0, 0, TAU); }
      else if (hash(x, y) < 0.55) { F.sol.rect(x - 0.8, y - 0.55, 1.9, 1.05); F.dsh.rect(x - 0.5, y - 0.2, 1.9, 1.05); } else { F.dsh.rect(x - 0.3, y - 0.1, 1.2, 1.1); F.ac.rect(x - 0.6, y - 0.6, 1.2, 1); }
    }
  }
}
function tileShadows(T) { // צללים לפי השמש; נבנים מחדש רק כשהשעה או המבנים משתנים
  T.sk = SUN.k; T.sh = new Path2D(); T.tsh = new Path2D(); T.tkSh = new Path2D();
  for (const b of T.b) if (!b.ruined) { const h = b.f * FLH; shadowPath(T.sh, b.x, b.y, b.w, b.h, SUN.x * h, SUN.y * h); }
  for (const t of T.t) { const k = t.r * 0.9; T.tsh.moveTo(t.x + SUN.x * k + t.r, t.y + SUN.y * k); T.tsh.ellipse(t.x + SUN.x * k, t.y + SUN.y * k, t.r * 1.05, t.r * 0.8, 0, 0, TAU); }
  for (const t of T.tk) for (let i = 0; i < 4; i++) { const k = i * 1.2; T.tkSh.moveTo(t.x + SUN.x * k + t.r, t.y + SUN.y * k); T.tkSh.arc(t.x + SUN.x * k, t.y + SUN.y * k, t.r, 0, TAU); }
}
function buildTileT(T) { T.t.sort((a, b) => a.y - b.y); T.pt = new Path2D(); T.pth = new Path2D(); for (const t of T.t) { const y = t.y - t.r * 0.35; T.pt.moveTo(t.x + t.r, y); T.pt.arc(t.x, y, t.r, 0, TAU); const h = t.r * 0.55; T.pth.moveTo(t.x - t.r * 0.25 + h, y - t.r * 0.3); T.pth.arc(t.x - t.r * 0.25, y - t.r * 0.3, h, 0, TAU); } }

/* ---------- צמחייה: דמויות עץ מצוירות מראש לפי אזור ---------- */
const FLORA = { gaza: ['olive', 'broad', 'palm'], judea: ['olive', 'olive', 'cypress'], lebanon: ['broad', 'pine', 'cypress', 'broad'], syria: ['oak', 'olive'], yemen: ['acacia', 'palm', 'acacia'], hodeidah: ['palm', 'palm', 'acacia'], iraq: ['palm', 'acacia'], iran: ['pine', 'acacia', 'oak'] };
const mulC = (c, k) => { const a = hexRgb(c); return `rgb(${a.map(v => Math.min(255, Math.round(v * k))).join(',')})`; }; // הבהרה ששומרת על הגוון
const TSP = {}; const TS = 150, TR = 42; // גודל הקנבס ורדיוס הצמרת בפיקסלים; הבסיס ב־(75,112)
function treeSprite(kind, base, v) {
  const key = kind + base + v; if (TSP[key]) return TSP[key];
  const c = mkCanvas(TS, TS), g = c.getContext('2d'), r = mulberry32(v * 977 + kind.length * 31 + 5); g.translate(TS / 2, 112);
  const blob = (x, y, q, k) => { g.fillStyle = mulC(base, k); g.beginPath(); g.ellipse(x, y, q, q * 0.88, r() * 3, 0, TAU); g.fill(); };
  const trunk = (h, w) => { g.strokeStyle = '#4c3b28'; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, 2); g.quadraticCurveTo(v - 1, -h / 2, 0, -h); g.stroke(); };
  const crown = (cx, cy, rx, ry, n, q0) => { for (let l = 0; l < 4; l++) for (let i = 0; i < n; i++) { const a = r() * TAU, d = Math.sqrt(r()) * (1 - l * 0.13); blob(cx + Math.cos(a) * rx * d - l * rx * 0.07, cy + Math.sin(a) * ry * d - l * ry * 0.11, q0 * (1 - l * 0.17) * (0.75 + r() * 0.5), 0.62 + l * 0.36 + r() * 0.16); } };
  if (kind === 'broad' || kind === 'oak') { trunk(22, 7); crown(0, -30, TR * 0.78, TR * 0.68, 15, 11); }
  else if (kind === 'olive') { base = '#76805e'; trunk(18, 8); crown(0, -26, TR * 0.76, TR * 0.6, 20, 7); }
  else if (kind === 'pine') { trunk(24, 6); for (let l = 0; l < 5; l++) for (let i = 0; i < 13; i++) { const a = i / 13 * TAU + l, d = TR * (0.9 - l * 0.17); g.strokeStyle = mulC(base, 0.75 + l * 0.3 + r() * 0.12); g.lineWidth = 6.5; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, -22 - l * 8); g.lineTo(Math.cos(a) * d, -20 - l * 8 + Math.sin(a) * d * 0.72); g.stroke(); } }
  else if (kind === 'cypress') { trunk(12, 6); for (let l = 0; l < 4; l++) for (let i = 0; i < 26; i++) { const q = r(), w = 17 * Math.sin(Math.PI * Math.min(1, 0.16 + q * 0.84)) * (1 - l * 0.2); blob((r() * 2 - 1) * w - l * 2, -6 - q * 82, 5.5 - l * 0.7, 0.62 + l * 0.32 + r() * 0.12); } }
  else if (kind === 'palm') { trunk(44, 7); g.strokeStyle = 'rgba(0,0,0,.3)'; g.lineWidth = 1.4; for (let y = -4; y > -42; y -= 5) { g.beginPath(); g.moveTo(-3.4, y); g.lineTo(3.4, y - 1); g.stroke(); } for (let l = 0; l < 2; l++) for (let i = 0; i < 11; i++) { const a = i / 11 * TAU + l * 0.3 + v, d = TR * (1 - l * 0.2), ex = Math.cos(a) * d, ey = -46 + Math.sin(a) * d * 0.72 + 8, mx = ex * 0.55, my = -46 + (ey + 46) * 0.4 - 12; g.strokeStyle = mulC('#6f8244', 0.62 + l * 0.32 - Math.sin(a) * 0.13); g.lineWidth = 5.5 - l; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, -46); g.quadraticCurveTo(mx, my, ex, ey); g.stroke(); g.strokeStyle = 'rgba(20,28,8,.35)'; g.lineWidth = 1; g.stroke(); } g.fillStyle = '#8a6030'; for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(-4 + i * 2.6, -43 + (i % 2) * 2, 2.4, 0, TAU); g.fill(); } }
  else if (kind === 'acacia') { trunk(26, 5); g.lineWidth = 3; g.beginPath(); g.moveTo(0, -20); g.lineTo(-17, -33); g.moveTo(0, -20); g.lineTo(16, -34); g.stroke(); crown(0, -36, TR * 0.9, TR * 0.42, 18, 7.5); }
  else { for (let l = 0; l < 3; l++) for (let i = 0; i < 12; i++) { const a = r() * TAU, d = Math.sqrt(r()) * TR * 0.62; blob(Math.cos(a) * d - l * 3, -14 + Math.sin(a) * d * 0.66 - l * 5, 9 - l * 1.6, 0.7 + l * 0.38 + r() * 0.14); } } // שיח
  return TSP[key] = c;
}
function drawTrees(T, sc, inV) {
  const F = FLORA[WD.zk] || ['broad'], sway = sc > 4 && G.q > 0, t = FIG.now;
  for (const e of T.t) {
    if (!inV(e.x, e.y, 9)) continue;
    if (!e.sp) { const h = hash(e.x, e.y), k = e.r < 1.95 ? 'bush' : F[Math.floor(hash(e.y, e.x) * F.length)]; e.sp = treeSprite(k, WD.Z.tree, Math.floor(h * 3)); }
    const s = e.r / TR * 1.12, d = sway ? Math.sin(t * 1.3 + e.x * 0.3 + e.y * 0.2) * 0.022 * (hasMod('wind') || hasMod('sand') ? 3 : 1) : 0;
    if (d) { ctx.save(); ctx.transform(s, 0, d * s, s, e.x, e.y); ctx.drawImage(e.sp, -TS / 2, -112); ctx.restore(); } else ctx.drawImage(e.sp, e.x - TS / 2 * s, e.y - 112 * s, TS * s, TS * s);
  }
}

/* ---------- קרקע: מרקם פרטים לכל אזור, אבזרים קטנים, כבישים ---------- */
const GTX = {};
function groundTex(zk) { // אריח מחזורי: גרגרים, חצץ, סדקים ועשב
  if (GTX[zk]) return GTX[zk]; const Z = ZONES[zk], N = 384, c = mkCanvas(N, N), g = c.getContext('2d'), r = mulberry32(99 + zk.length * 7), wrap = (x, y, m, f) => { for (const dx of [0, -N, N]) for (const dy of [0, -N, N]) if (x + dx > -m && x + dx < N + m && y + dy > -m && y + dy < N + m) f(x + dx, y + dy); };
  const hexG = '#' + Z.ground.map(v => v.toString(16).padStart(2, '0')).join('');
  for (let i = 0; i < 60; i++) { const q = 14 + r() * 40, a = 0.05 + r() * 0.06, d = r() < 0.5; wrap(r() * N, r() * N, q, (x, y) => { const s = g.createRadialGradient(x, y, 0, x, y, q); s.addColorStop(0, `rgba(${d ? '20,16,8' : '255,246,220'},${a})`); s.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = s; g.fillRect(x - q, y - q, q * 2, q * 2); }); }
  for (let i = 0; i < 2600; i++) { g.fillStyle = r() < 0.5 ? `rgba(0,0,0,${0.06 + r() * 0.14})` : `rgba(255,248,225,${0.06 + r() * 0.14})`; g.fillRect(r() * N, r() * N, 1 + r(), 1 + r()); }
  const st = Z.rocks ? 190 : Z.style === 'village' ? 50 : 90; for (let i = 0; i < st; i++) { const q = 0.8 + r() * (Z.rocks ? 3.4 : 2), k = Z.rocks ? '#4b4844' : tint(hexG, 0.85 + r() * 0.3); wrap(r() * N, r() * N, 5, (x, y) => { g.fillStyle = 'rgba(0,0,0,.28)'; g.beginPath(); g.ellipse(x + q * 0.5, y + q * 0.55, q, q * 0.75, 0, 0, TAU); g.fill(); g.fillStyle = k; g.beginPath(); g.ellipse(x, y, q, q * 0.75, 0, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(x - q * 0.4, y - q * 0.4, q * 0.5, q * 0.4); }); }
  if (Z.style === 'open' || Z.style === 'town') for (let i = 0; i < 22; i++) { let x = r() * N, y = r() * N; g.strokeStyle = 'rgba(60,42,20,.16)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 5; k++) { x += (r() - 0.5) * 26; y += (r() - 0.5) * 26; g.lineTo(x, y); } g.stroke(); }
  const gr = Z.style === 'village' ? 420 : zk === 'syria' || zk === 'judea' ? 200 : 60; for (let i = 0; i < gr; i++) { const x = r() * N, y = r() * N, k = tint(r() < 0.4 ? '#8d8f56' : Z.tree, 0.8 + r() * 0.7); g.strokeStyle = k; g.globalAlpha = 0.55; g.lineWidth = 0.9; for (let j = 0; j < 4; j++) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 5, y - 2 - r() * 4); g.stroke(); } g.globalAlpha = 1; }
  return GTX[zk] = ctx.createPattern(c, 'repeat');
}
function patFill(p, scale, a, x0, y0, x1, y1) { ctx.save(); ctx.globalAlpha = a; ctx.scale(scale, scale); ctx.fillStyle = p; ctx.fillRect(x0 / scale, y0 / scale, (x1 - x0) / scale, (y1 - y0) / scale); ctx.restore(); }
let PROPS = null;
function propSprites() { // אבזרים קטנים שמפוזרים על הקרקע
  if (PROPS) return PROPS; const mk = (w, h, f) => { const c = mkCanvas(w * 30, h * 30), g = c.getContext('2d'); g.scale(30, 30); g.translate(w / 2, h * 0.7); f(g); return { c, w, h }; }, sh = (g, x, y, a, b) => { g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.ellipse(x, y, a, b, 0, 0, TAU); g.fill(); };
  const rock = k => mk(2.4, 1.8, g => { sh(g, 0.3, 0.2, 0.9, 0.42); g.fillStyle = tint(k, 0.66); g.beginPath(); g.moveTo(-0.85, 0.15); g.lineTo(-0.6, -0.5); g.lineTo(0.05, -0.75); g.lineTo(0.7, -0.35); g.lineTo(0.8, 0.2); g.closePath(); g.fill(); g.fillStyle = tint(k, 1.12); g.beginPath(); g.moveTo(-0.6, -0.5); g.lineTo(0.05, -0.75); g.lineTo(0.35, -0.35); g.lineTo(-0.3, -0.1); g.closePath(); g.fill(); });
  const tuft = (k, n) => mk(1.6, 1.6, g => { g.lineWidth = 0.09; g.lineCap = 'round'; for (let i = 0; i < n; i++) { const a = (i / (n - 1) - 0.5) * 1.9; g.strokeStyle = tint(k, 0.7 + (i % 3) * 0.24); g.beginPath(); g.moveTo(a * 0.15, 0); g.quadraticCurveTo(a * 0.25, -0.5, a * 0.65, -0.55 - Math.cos(a) * 0.35); g.stroke(); } });
  const cyl = (k, r, h) => mk(1.8, 2, g => { sh(g, 0.35, 0.15, 0.7, 0.32); g.fillStyle = tint(k, 0.7); g.fillRect(-r, -h, r * 2, h); g.beginPath(); g.ellipse(0, 0, r, r * 0.6, 0, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,255,255,.16)'; g.fillRect(-r * 0.7, -h, r * 0.4, h); g.fillStyle = tint(k, 1.18); g.beginPath(); g.ellipse(0, -h, r, r * 0.6, 0, 0, TAU); g.fill(); });
  return PROPS = { rock: rock('#9a9184'), basalt: rock('#5b5752'), tuft: tuft('#8b8f4e', 9), dry: tuft('#b09a5c', 7), barrel: cyl('#3c6c8c', 0.36, 0.75), barrelR: cyl('#a8482f', 0.36, 0.75), bin: cyl('#4f6a4a', 0.42, 0.7),
    tires: mk(2, 1.8, g => { sh(g, 0.25, 0.15, 0.8, 0.4); for (let i = 0; i < 3; i++) { g.fillStyle = '#151716'; g.beginPath(); g.ellipse(0, -i * 0.26, 0.58, 0.36, 0, 0, TAU); g.fill(); g.strokeStyle = '#3a3e3c'; g.lineWidth = 0.05; g.stroke(); } g.fillStyle = '#050606'; g.beginPath(); g.ellipse(0, -0.52, 0.26, 0.16, 0, 0, TAU); g.fill(); }),
    pallet: mk(2.2, 1.8, g => { sh(g, 0.2, 0.1, 0.95, 0.5); g.fillStyle = '#6b4f2c'; g.fillRect(-0.8, -0.55, 1.6, 0.95); g.fillStyle = '#a98350'; for (let i = 0; i < 4; i++) g.fillRect(-0.8, -0.65 + i * 0.25, 1.6, 0.16); }),
    trash: mk(2, 1.4, g => { const C = ['#e2ddcf', '#4f7ea8', '#c8402a', '#c9a23a', '#8a867a']; for (let i = 0; i < 9; i++) { g.fillStyle = C[i % 5]; g.save(); g.translate(Math.sin(i * 2.3) * 0.7, Math.cos(i * 3.1) * 0.32 - 0.1); g.rotate(i); g.fillRect(-0.1, -0.07, 0.22, 0.13); g.restore(); } }) };
}
function tileProps(T, k) {
  const r = mulberry32(k * 131 + 7), st = WD.Z.style, P = propSprites(), L = T.pr = [], urb = st === 'urban' || st === 'town', wild = WD.Z.rocks ? ['basalt', 'basalt', 'tuft', 'dry'] : st === 'village' ? ['tuft', 'tuft', 'rock', 'tuft'] : ['rock', 'dry', 'dry', 'tuft'], city = ['barrel', 'barrelR', 'bin', 'tires', 'pallet', 'trash', 'trash', 'rock', 'dry'];
  for (let i = 0; i < 150; i++) { const x = T.x + r() * TILE, y = T.y + r() * TILE, q = r(), s = 0.75 + r() * 0.6, d = WD.dens(x, y); if (WD.roadDist(x, y) < 6.4 || WD.bAt(x, y, 0.9) || WD.isSea(x - 4, y)) continue; const l = urb && d > 0.35 ? city : wild; L.push({ x, y, s, p: P[l[Math.floor(q * l.length)]] }); }
  L.sort((a, b) => a.y - b.y);
}
function worldPrep() { // פעם אחת לכל מפה: צבעים, מעברי חציה, טלאים, פנסים, קישוטים
  const W = WD, Z = W.Z, urb = Z.style === 'urban' || Z.style === 'town'; W.prep = true;
  W.pal = W.bcol.map(c => ({ roof: tint(c, 1.06), wall: tint(c, 0.7), side: tint(c, 0.52) })); W.palT = TH_B.map(c => ({ roof: c, wall: tint(c, 0.84), side: tint(c, 0.7) }));
  W.zeb = new Path2D(); W.patch = new Path2D(); W.junc = new Path2D(); W.lamps = []; const r = mulberry32(4242);
  W.nodes.forEach(n => { const m = n.adj.filter(k => W.edges[k].main); if (m.length < 3) return; W.junc.moveTo(n.x + 4.9, n.y); W.junc.arc(n.x, n.y, 4.9, 0, TAU); if (!urb) return; for (const k of m) { const e = W.edges[k], o = W.nodes[W.nodes[e.a] === n ? e.b : e.a], L = dist(n.x, n.y, o.x, o.y), ux = (o.x - n.x) / L, uy = (o.y - n.y) / L; for (let i = -3; i <= 3; i++) { const cx = n.x + ux * 7.4 - uy * i * 1.15, cy = n.y + uy * 7.4 + ux * i * 1.15; W.zeb.moveTo(cx - ux * 1.1, cy - uy * 1.1); W.zeb.lineTo(cx + ux * 1.1, cy + uy * 1.1); } } });
  for (const e of W.edges) { const A = W.nodes[e.a], B = W.nodes[e.b], L = dist(A.x, A.y, B.x, B.y) || 1, dx = (B.x - A.x) / L, dy = (B.y - A.y) / L; if (!e.dirt) for (let d = 9 + r() * 14; d < L - 9; d += 14 + r() * 34) { const o = (r() - 0.5) * (e.main ? 6 : 3.4), x = A.x + dx * d - dy * o, y = A.y + dy * d + dx * o; W.patch.moveTo(x, y); W.patch.lineTo(x + dx * (1.5 + r() * 3), y + dy * (1.5 + r() * 3)); } if (!e.main) continue; const n = Math.floor(L / 42); for (let i = 0; i <= n; i++) { const t = n ? i / n : 0.5; W.lamps.push({ x: A.x + (B.x - A.x) * t - dy * 6.5, y: A.y + (B.y - A.y) * t + dx * 6.5, ax: dy, bad: hash(A.x + i, B.y) < 0.09 }); } }
  W.lamps = W.lamps.filter(l => !W.isSea(l.x, l.y)); W.fieldP = W.fields.map(f => { const p = new Path2D(); if (f.dir) for (let x = f.x + 1.2; x < f.x + f.w; x += 2.5) { p.moveTo(x, f.y + 1); p.lineTo(x, f.y + f.h - 1); } else for (let y = f.y + 1.2; y < f.y + f.h; y += 2.5) { p.moveTo(f.x + 1, y); p.lineTo(f.x + f.w - 1, y); } return p; });
  if (W.sea) { const p = W.pSea = new Path2D(), l = W.pCoast = new Path2D(); p.moveTo(0, 0); for (let y = 0; y <= WORLD; y += 12) { p.lineTo(W.coast(y), y); y ? l.lineTo(W.coast(y), y) : l.moveTo(W.coast(y), y); } p.lineTo(0, WORLD); p.closePath(); }
  buildDeco();
}
function drawRoads(th, sc) {
  const S = (c, w, p) => { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.stroke(p); }; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (th) { S('#4b4b4b', 4.5, WD.pDirt); S('#6c6c6c', 6.5, WD.pSmall); S('#7b7b7b', 9.5, WD.pMain); return; }
  const urb = WD.Z.style === 'urban' || WD.Z.style === 'town', g = WD.Z.ground, sh = WD.shC || (WD.shC = `rgba(${g.map(v => Math.round(v * 0.72)).join(',')},0.55)`), hi = sc > 2.4;
  S(sh, 6, WD.pDirt); S('#a1927a', 4.6, WD.pDirt); if (hi) { S('rgba(92,76,52,0.5)', 2.9, WD.pDirt); S('#a1927a', 1.7, WD.pDirt); }
  if (urb) { S('rgba(20,16,8,0.22)', 10, WD.pSmall); S('#aaa496', 9.2, WD.pSmall); S('rgba(20,16,8,0.22)', 14.2, WD.pMain); S('#b1ab9d', 13.4, WD.pMain); if (hi) { S('#d2ccbe', 7.1, WD.pSmall); S('#d2ccbe', 10.4, WD.pMain); } } else { S(sh, 8.6, WD.pSmall); S(sh, 13, WD.pMain); }
  S('#77746c', 6.6, WD.pSmall); if (!hi) { S('#5b5a56', 9.8, WD.pMain); return; }
  S(urb ? '#4f4e4b' : '#dcd6bf', 9.8, WD.pMain); S('#5b5a56', 9.4, WD.pMain); ctx.lineCap = 'butt'; S('rgba(20,18,15,0.14)', 3.1, WD.pMain); S('#5e5d59', 1.7, WD.pMain); S('rgba(28,26,22,0.2)', 1.5, WD.patch);
  ctx.setLineDash([3, 4]); S('rgba(240,232,196,0.72)', 0.28, WD.pMain); ctx.setLineDash([]); ctx.fillStyle = '#5b5a56'; ctx.fill(WD.junc); S('rgba(236,234,224,0.7)', 0.55, WD.zeb); ctx.lineCap = 'round';
}
function drawSea(sc, x0, y0, x1, y1) { // גלים שזזים, נצנוץ וקצף בחוף
  const t = FIG.now, xe = Math.min(x1, WORLD * 0.27 + 42); if (x0 > xe) return; ctx.save(); ctx.clip(WD.pSea); ctx.drawImage(WD.gDay, 0, 0, WORLD, WORLD);
  const st = sc > 3 ? 7 : 16, y00 = Math.floor(y0 / st) * st; ctx.lineCap = 'round';
  for (let k = 0; k < 2; k++) { ctx.strokeStyle = k ? 'rgba(190,232,240,0.2)' : 'rgba(8,34,52,0.3)'; ctx.lineWidth = k ? 0.3 : 0.9; ctx.setLineDash(k ? [5, 13, 9, 17] : [16, 11]); ctx.lineDashOffset = -t * (k ? 3.2 : 1.7); ctx.beginPath(); for (let y = y00 + k * st * 0.4; y < y1 + st; y += st) { const o = hash(y, k) * 30, a = Math.sin(t * 0.8 + y) * 0.7; ctx.moveTo(x0 - o, y + a); for (let x = x0 - o; x < xe; x += 9) ctx.quadraticCurveTo(x + 4.5, y + a - 1.5 * Math.sin(x * 0.1 + t), x + 9, y + a); } ctx.stroke(); }
  ctx.setLineDash([]); ctx.restore();
  for (let i = 0; i < 3; i++) { const q = (t * 0.16 + i / 3) % 1; ctx.save(); ctx.translate(-9 * (1 - q), 0); ctx.globalAlpha = 0.55 * Math.sin(q * Math.PI); ctx.strokeStyle = '#eefaf8'; ctx.lineWidth = 0.5 + q * 0.9; ctx.stroke(WD.pCoast); ctx.restore(); } ctx.globalAlpha = 1;
}

/* ---------- בניינים: קירות, חלונות, גגות. לפי קומות, מהנמוך לגבוה ---------- */
let WINL = null; // קווי החלונות של הפריים, לשימוש חוזר בהארה בלילה
function drawBuildings(vis, th, sc, inV) {
  const pal = th ? WD.palT : WD.pal, wins = sc > 3.1 && G.q > 0, det = sc > 2.4;
  WINL = wins ? { lit: new Path2D(), fl: new Path2D() } : null;
  for (let f = 1; f <= 6; f++) {
    const ox = LEAN.x * f * FLH, oy = LEAN.y * f * FLH, W = [], X = new Path2D(); let any = false; const win = wins ? new Path2D() : null, door = sc > 5 ? new Path2D() : null, aw = sc > 5 && !th ? [] : null;
    for (const T of vis) { const F = T.fl[f]; if (!F) continue; any = true;
      for (const b of F.b) { if (!inV(b.x + b.w / 2, b.y + b.h / 2, Math.max(b.w, b.h) / 2 + f * 2)) continue; const p = W[b.s] || (W[b.s] = new Path2D()), yb = b.y + b.h, xr = b.x + b.w;
        p.moveTo(b.x, yb); p.lineTo(xr, yb); p.lineTo(xr + ox, yb + oy); p.lineTo(b.x + ox, yb + oy); p.closePath();
        const xs = ox > 0 ? b.x : xr; X.moveTo(xs, b.y); X.lineTo(xs, yb); X.lineTo(xs + ox, yb + oy); X.lineTo(xs + ox, b.y + oy); X.closePath();
        if (win && b.w > 3.4) { const nw = Math.max(1, Math.floor((b.w - 1) / 2.3)), m = (b.w - nw * 2.3 + 1.3) / 2, sd = hash(b.x, b.y); for (let j = 0; j < f; j++) { const k = (j + 0.56) / f, y = yb + oy * k, x = b.x + ox * k + m; if (j || b.ind) { win.moveTo(x, y); win.lineTo(xr + ox * k - m + 0.1, y); } else if (nw > 2) { win.moveTo(x + 2.3, y); win.lineTo(xr + ox * k - m + 0.1, y); } if (sd < 0.62 && !b.ind) for (let i = j ? 0 : 1; i < nw; i++) { const q = hash(b.x + i * 3.1, b.y + j * 5.7); if (q < 0.4) { const L = q < 0.02 ? WINL.fl : WINL.lit; L.moveTo(x + i * 2.3, y); L.lineTo(x + i * 2.3 + 1, y); } } } }
        if (door) { const dx = b.x + (b.w > 4 ? 0.8 : b.w * 0.3); door.rect(dx, yb + oy / f * 0.68, b.ind ? 3 : 1.1, -oy / f * 0.68); if (aw && b.w > 9 && hash(b.y, b.x) < 0.3 && WD.Z.style !== 'open') aw.push([dx + 2, yb + oy / f * 0.78, b.w - 4.2, hash(b.x, 8)]); }
      } }
    if (!any) continue;
    ctx.fillStyle = th ? '#4a4a4a' : 'rgb(74,68,60)'; ctx.fill(X); for (let s = 0; s < 5; s++) if (W[s]) { ctx.fillStyle = pal[s].wall; ctx.fill(W[s]); }
    if (win) { const h = -LEAN.y * FLH; ctx.lineCap = 'butt'; if (sc > 6 && !th) { ctx.strokeStyle = 'rgba(255,250,235,0.28)'; ctx.lineWidth = h * 0.56; ctx.setLineDash([1.2, 1.1]); ctx.lineDashOffset = 0.1; ctx.stroke(win); ctx.lineDashOffset = 0; } ctx.setLineDash([1, 1.3]); ctx.strokeStyle = th ? '#7d7d7d' : '#222d33'; ctx.lineWidth = h * 0.42; ctx.stroke(win); if (sc > 8 && !th) { ctx.save(); ctx.translate(0, -h * 0.1); ctx.strokeStyle = 'rgba(150,190,205,0.4)'; ctx.lineWidth = h * 0.12; ctx.stroke(win); ctx.restore(); } ctx.setLineDash([]); ctx.lineCap = 'round'; }
    if (door) { ctx.fillStyle = th ? '#3e3e3e' : '#3f3226'; ctx.fill(door); }
    if (aw) for (const [x, y, w, q] of aw) { ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(x, y + 0.5, w, 0.35); ctx.fillStyle = ['#a8482f', '#3c6c8c', '#4f7a4a', '#b08a34'][Math.floor(q * 4)]; ctx.fillRect(x, y, w, 0.6); ctx.fillStyle = 'rgba(255,255,255,0.4)'; for (let i = 0.4; i < w - 0.3; i += 1.1) ctx.fillRect(x + i, y, 0.5, 0.6); }
    ctx.save(); ctx.translate(ox, oy);
    for (const T of vis) { const F = T.fl[f]; if (!F) continue;
      for (let s = 0; s < 5; s++) if (F.roof[s]) { ctx.fillStyle = pal[s].roof; ctx.fill(F.roof[s]); }
      if (det) { ctx.fillStyle = th ? 'rgba(0,0,0,0.09)' : 'rgba(24,18,8,0.12)'; ctx.fill(F.inn); }
      if (sc > 1.3) { ctx.strokeStyle = th ? 'rgba(0,0,0,0.3)' : 'rgba(44,38,28,0.55)'; ctx.lineWidth = Math.max(0.12, 0.7 / sc); ctx.stroke(F.all); if (det && !th) { ctx.strokeStyle = 'rgba(255,250,230,0.35)'; ctx.stroke(F.inn); } }
      if (det) { if (!th) { ctx.fillStyle = 'rgba(12,10,6,0.3)'; ctx.fill(F.dsh); } ctx.strokeStyle = 'rgba(0,0,0,0.13)'; ctx.lineWidth = 0.3; ctx.stroke(F.rib); ctx.fillStyle = th ? '#505050' : '#2f4a63'; ctx.fill(F.sol); if (!th) { ctx.strokeStyle = '#b9c6cc'; ctx.lineWidth = 0.09; ctx.stroke(F.sol); } ctx.fillStyle = th ? '#6a6a6a' : '#c3c6c2'; ctx.fill(F.ac); ctx.fillStyle = th ? '#444' : '#8d887b'; ctx.fill(F.huts); ctx.fillStyle = th ? '#606060' : '#d3ccbc'; ctx.fill(F.hut); ctx.fillStyle = th ? '#3c3c3c' : '#22211f'; ctx.fill(F.tks); ctx.fillStyle = th ? '#525252' : '#4a4944'; ctx.fill(F.tk); }
    }
    ctx.restore();
  }
}
function drawRuins(vis, th) {
  for (const T of vis) if (T.hasRub) {
    ctx.fillStyle = th ? '#474747' : '#7f7a6e'; ctx.fill(T.rubB); if (!th) { ctx.strokeStyle = 'rgba(30,26,18,0.35)'; ctx.lineWidth = 0.4; ctx.stroke(T.rubB); }
    ctx.fillStyle = th ? '#3e3e3e' : '#45413a'; ctx.fill(T.rub); ctx.save(); ctx.translate(-0.12, -0.42); ctx.fillStyle = th ? '#5f5f5f' : '#8f897c'; ctx.fill(T.rub); if (!th) { ctx.strokeStyle = 'rgba(255,248,230,0.22)'; ctx.lineWidth = 0.1; ctx.stroke(T.rub); } ctx.restore();
    ctx.fillStyle = th ? '#444' : '#5d574c'; for (let i = 0; i < 4; i++) { ctx.save(); ctx.translate(0, -i * 0.22); ctx.fill(T.stub); ctx.restore(); } ctx.save(); ctx.translate(0, -0.9); ctx.fillStyle = th ? '#666' : '#b5ae9f'; ctx.fill(T.stub); ctx.restore();
  }
}
/* ---------- קישוטים: דוכנים, צלחות לוויין, כביסה ---------- */
function buildDeco() {
  const urb = ['urban', 'town', 'village'].includes(WD.Z.style); WD.deco = { stalls: [], roof: [] };
  if (urb) for (const e of WD.edges) { if (!e.main) continue; const A = WD.nodes[e.a], B = WD.nodes[e.b], L = dist(A.x, A.y, B.x, B.y); for (let d = 10; d < L - 10; d += 9) { const t = d / L, x = A.x + (B.x - A.x) * t, y = A.y + (B.y - A.y) * t; if (WD.dens(x, y) < 0.55 || hash(x, y) > 0.35) continue; const nx = -(B.y - A.y) / L, ny = (B.x - A.x) / L, sd = hash(y, x) > 0.5 ? 1 : -1; WD.deco.stalls.push({ x: x + nx * 7.5 * sd, y: y + ny * 7.5 * sd, a: Math.atan2(B.y - A.y, B.x - A.x), c: ['#b5452f', '#2f6fa0', '#c9a23a', '#4d8a4a', '#8a3d7a'][Math.floor(hash(x * 3, y) * 5)] }); } }
  for (const b of WD.B) { const h = hash(b.x * 1.7, b.y * 2.3); if (b.w < 5 || b.h < 5) continue; if (h < 0.28) WD.deco.roof.push({ k: 'dish', x: b.x + b.w * (0.2 + hash(b.y, 3) * 0.6), y: b.y + b.h * (0.2 + hash(3, b.x) * 0.6), b }); else if (h < 0.45 && urb) WD.deco.roof.push({ k: 'line', x: b.x + 1, y: b.y + b.h * (0.3 + hash(b.x, 9) * 0.4), w: b.w - 2, b }); }
}
const LAUNDRY = ['#e8e2d6', '#3a5b8a', '#b04a3a', '#d8c35a', '#5b8a5a', '#f0f0f0'];
function drawRoofDeco(sc, th, inV) {
  if (sc < 1.8) return; const t = FIG.now;
  for (const r of WD.deco.roof) {
    if (r.b.ruined || !inV(r.x, r.y, 6)) continue; const o = roofOff(r.b), x = r.x + o.x, y = r.y + o.y;
    if (r.k === 'dish') { if (!th) { ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(x + 0.5, y + 0.55, 0.6, 0.4, 0, 0, TAU); ctx.fill(); } ctx.fillStyle = th ? '#777' : '#8d8d86'; ctx.fillRect(x - 0.08, y - 0.3, 0.16, 0.7); ctx.fillStyle = th ? '#999' : '#eceae2'; ctx.beginPath(); ctx.ellipse(x, y - 0.4, 0.62, 0.46, -0.5, 0, TAU); ctx.fill(); ctx.fillStyle = th ? '#666' : '#a9a9a1'; ctx.beginPath(); ctx.ellipse(x + 0.1, y - 0.34, 0.4, 0.28, -0.5, 0, TAU); ctx.fill(); }
    else if (sc > 2.6) { ctx.strokeStyle = th ? '#888' : '#3c3a36'; ctx.lineWidth = 0.08; ctx.beginPath(); ctx.moveTo(x, y - 0.8); ctx.quadraticCurveTo(x + r.w / 2, y - 0.5, x + r.w, y - 0.8); ctx.moveTo(x, y); ctx.lineTo(x, y - 1); ctx.moveTo(x + r.w, y); ctx.lineTo(x + r.w, y - 1); ctx.stroke(); for (let i = 0; i < 5; i++) { const px = x + (i + 0.5) * r.w / 5.5, w = Math.sin(t * 2.2 + i + r.x) * 0.16, h = 0.75 + (i % 2) * 0.35; ctx.fillStyle = th ? '#8a8a8a' : LAUNDRY[(i + Math.floor(r.x)) % LAUNDRY.length]; ctx.beginPath(); ctx.moveTo(px, y - 0.64); ctx.lineTo(px + 0.6, y - 0.64); ctx.lineTo(px + 0.6 + w, y - 0.64 + h); ctx.lineTo(px + w, y - 0.64 + h); ctx.fill(); } }
  }
}
function drawStalls(sc, th, inV) {
  if (sc < 1.8) return;
  for (const s of WD.deco.stalls) { if (!inV(s.x, s.y, 4)) continue; if (!th) groundShadow(s.x, s.y, s.a, 2.8, 1.9, 1.4); ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.a); ctx.fillStyle = th ? '#666' : '#6b4f2c'; ctx.fillRect(-1.3, -0.8, 2.6, 1.6); if (!th && sc > 5) { for (let i = 0; i < 8; i++) { ctx.fillStyle = ['#d9583e', '#e8b23f', '#6f9a3c', '#c9713a'][(i + Math.floor(s.x)) % 4]; ctx.beginPath(); ctx.arc(-1 + (i % 4) * 0.65, -0.35 + Math.floor(i / 4) * 0.7, 0.24, 0, TAU); ctx.fill(); } } ctx.restore(); ctx.save(); ctx.translate(s.x, s.y - 1.05); ctx.rotate(s.a); ctx.fillStyle = th ? '#777' : s.c; ctx.fillRect(-1.5, -1.05, 3, 1.7); if (!th && sc > 3) { ctx.fillStyle = 'rgba(255,255,255,0.5)'; for (let i = -1; i <= 1; i++) ctx.fillRect(i * 1 - 0.25, -1.05, 0.5, 1.7); } ctx.restore(); }
}
function drawPoles(th, sc, inV) { if (sc < 2.4) return; ctx.lineCap = 'round'; for (const l of WD.lamps) { if (!inV(l.x, l.y, 5)) continue; const d = l.ax > 0 ? 1.1 : -1.1; if (!th) { ctx.strokeStyle = `rgba(12,12,8,${SUN.a})`; ctx.lineWidth = 0.18; ctx.beginPath(); ctx.moveTo(l.x, l.y); ctx.lineTo(l.x + SUN.x * 5, l.y + SUN.y * 5); ctx.stroke(); } ctx.strokeStyle = th ? '#777' : '#4d5450'; ctx.lineWidth = 0.17; ctx.beginPath(); ctx.moveTo(l.x, l.y); ctx.lineTo(l.x, l.y - 2.6); ctx.lineTo(l.x + d, l.y - 2.8); ctx.stroke(); ctx.fillStyle = th ? '#999' : '#d8dcd6'; ctx.fillRect(l.x + d - 0.25, l.y - 2.9, 0.5, 0.2); } }

/* ---------- אורות בלילה ובדמדומים ---------- */
function drawLights(vis, night, inV) {
  const t = FIG.now; ctx.globalCompositeOperation = 'lighter';
  for (const l of WD.lamps) { if (!inV(l.x, l.y, 13)) continue; const f = l.bad ? (Math.sin(t * 31 + l.x) + Math.sin(t * 7.3 + l.y) > -0.2 ? 1 : 0.15) : 1, d = l.ax > 0 ? 1.1 : -1.1; ctx.globalAlpha = (night ? 0.5 : 0.22) * f; ctx.drawImage(LAMP, l.x - 11, l.y - 9, 22, 18); ctx.globalAlpha = (night ? 0.9 : 0.6) * f; ctx.drawImage(LAMP, l.x + d - 1.3, l.y - 4.1, 2.6, 2.6); }
  for (const T of vis) { if (!T.glow) T.glow = T.b.filter(b => hash(b.x, b.y) < 0.3); ctx.globalAlpha = night ? 0.16 : 0.07; for (const b of T.glow) { if (b.ruined || !inV(b.x, b.y, 30)) continue; const r = Math.max(b.w, 8) * 0.75; ctx.drawImage(LAMP, b.x + b.w / 2 - r, b.y + b.h - r * 0.55, r * 2, r * 1.3); } }
  ctx.globalAlpha = 1;
  for (const e of ents) { if (e.k !== 'v' || !e.alive || e.gone || e.role === 'fish' || (e.st !== 'drive' && e.st !== 'hunt') || !inV(e.x, e.y, 24)) continue; ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(e.ang); ctx.globalAlpha = night ? 0.62 : 0.3; ctx.drawImage(CONE, e.len / 2 - 0.3, -6, 17, 12); ctx.globalAlpha = 0.9; for (const s of [-1, 1]) { ctx.drawImage(LAMP, e.len / 2 - 0.8, s * e.wid * 0.3 - 0.8, 1.6, 1.6); ctx.drawImage(FIREG, -e.len / 2 - 0.7, s * e.wid * 0.3 - 0.6, 1.2, 1.2); } ctx.restore(); }
  ctx.globalCompositeOperation = 'source-over';
  if (WINL) { ctx.lineCap = 'butt'; ctx.lineWidth = -LEAN.y * FLH * 0.42; ctx.globalAlpha = night ? 0.88 : 0.6; ctx.strokeStyle = 'rgb(255,206,128)'; ctx.stroke(WINL.lit); ctx.globalAlpha = 0.5 + 0.4 * Math.sin(t * 9) * Math.sin(t * 23.7); ctx.strokeStyle = 'rgb(150,200,255)'; ctx.stroke(WINL.fl); ctx.lineCap = 'round'; } // חלון כחול מהבהב = טלוויזיה
  ctx.globalAlpha = 1;
}
let DARKC = null;
function darkOverlay(w, h, col, sc) { // שכבת חושך, עם ״חורים״ של אור מזיקוקי תאורה
  const L = M && M.illums ? M.illums : [];
  if (!L.length) { ctx.fillStyle = col; ctx.fillRect(0, 0, w, h); return; }
  if (!DARKC || DARKC.width !== w || DARKC.height !== h) DARKC = mkCanvas(w, h);
  const g = DARKC.getContext('2d'); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, w, h); g.fillStyle = col; g.fillRect(0, 0, w, h);
  g.globalCompositeOperation = 'destination-out';
  for (const I of L) { const p = w2s(I.x, I.y), r = 135 * sc * Math.min(1, I.t / 5 + 0.3) * (1 + Math.sin(FIG.now * 17) * 0.012), gr = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, r); gr.addColorStop(0, 'rgba(0,0,0,0.95)'); gr.addColorStop(0.6, 'rgba(0,0,0,0.75)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.beginPath(); g.arc(p.x, p.y, r, 0, TAU); g.fill(); }
  ctx.drawImage(DARKC, 0, 0);
}
function drawAir(sc, x0, y0, x1, y1) { // צללי עננים, אדוות גשם, גושי ערפל וחול — על פני העולם, לא על המסך
  const t = FIG.now, night = M && M.tod === 'night', span = 420, wx = M ? WIND.x : 2, wy = M ? WIND.y : 1, fog = hasMod('fog'), sand = hasMod('sand'), rain = hasMod('rain');
  if (G.q < 1) return;
  const drift = (img, a, size, v, n) => { const ox = t * (wx * v + 2), oy = t * (wy * v + 1); for (let j = Math.floor((y0 - oy) / span) - 1; j <= Math.floor((y1 - oy) / span) + 1; j++) for (let i = Math.floor((x0 - ox) / span) - 1; i <= Math.floor((x1 - ox) / span) + 1; i++) for (let k = 0; k < n; k++) { const h = hash(i * 7 + k, j * 5), s = size * (0.7 + hash(j, i + k * 3) * 0.7), x = i * span + ox + h * span, y = j * span + oy + hash(j * 3 + k, i) * span; if (x + s < x0 || x - s > x1 || y + s < y0 || y - s > y1) continue; ctx.globalAlpha = a * (0.6 + h * 0.4); ctx.drawImage(img, x - s, y - s * 0.62, s * 2, s * 1.24); } ctx.globalAlpha = 1; };
  if (rain && sc > 2.5) { ctx.strokeStyle = night ? 'rgba(150,180,200,0.3)' : 'rgba(225,238,245,0.5)'; ctx.lineWidth = Math.max(0.05, 0.9 * DPR / sc); ctx.beginPath(); const w = x1 - x0, h = y1 - y0; for (let i = 0; i < 60; i++) { const q = t * 1.7 + hash(i, 1) * 9, c = Math.floor(q), p = q - c, x = x0 + hash(i * 3, c) * w, y = y0 + hash(c, i * 5) * h, r = p * 9 * DPR / sc; ctx.moveTo(x + r, y); ctx.ellipse(x, y, r, r * 0.6, 0, 0, TAU); } ctx.globalAlpha = 0.55; ctx.stroke(); ctx.globalAlpha = 1; }
  if (fog) drift(FOGG, night ? 0.13 : 0.4, 150, 0.6, 2); else if (sand) drift(SANDG, night ? 0.25 : 0.5, 170, 6, 2); else if (!night && sc < 9) drift(SHADE, rain ? 0.24 : 0.17, 150, 0.9, 1);
}

/* =====================================================================
   ציור העולם כולו
   ===================================================================== */
function drawWorld(sc) {
  const th = thermal, w = cv.width, h = cv.height, night = M && M.tod === 'night', dusk = M && M.tod === 'dusk', dawn = M && M.tod === 'dawn';
  const setW = () => ctx.setTransform(sc, 0, 0, sc, w / 2 - VX.cx * sc, h / 2 - VX.cy * sc);
  if (!WD.prep) worldPrep(); setW();
  if (drone) { const k = clamp((VX.cx - drone.x) / 260, -1, 1) * 0.11; LEAN.x += (k - LEAN.x) * 0.08; } else LEAN.x = 0.07;
  const hw = w / 2 / sc, hh = h / 2 / sc, x0 = VX.cx - hw, x1 = VX.cx + hw, y0 = VX.cy - hh, y1 = VX.cy + hh;
  const inV = (x, y, m) => x > x0 - m && x < x1 + m && y > y0 - m && y < y1 + m;
  /* קרקע */
  ctx.fillStyle = th ? '#3a3a3a' : WD.baseDay; ctx.fillRect(x0, y0, x1 - x0, y1 - y0); ctx.imageSmoothingEnabled = true;
  ctx.drawImage(th ? WD.gTh : WD.gDay, 0, 0, WORLD, WORLD);
  if (th) { if (sc > 2) patFill(POST.noise, 0.35, 0.06, x0, y0, x1, y1); }
  else { const P = groundTex(WD.zk), q = clamp((sc - 1.4) / 2, 0, 1); if (G.q > 0 && q < 1) patFill(P, 0.62, 0.75 * (1 - q), x0, y0, x1, y1); if (q > 0) patFill(P, sc > 11 ? 0.075 : 0.17, 0.9 * q, x0, y0, x1, y1); }
  if (!th && sc > 1.5) WD.fields.forEach((f, i) => { if (f.x > x1 || f.y > y1 || f.x + f.w < x0 || f.y + f.h < y0) return; ctx.lineCap = 'butt'; ctx.lineWidth = 1.25; ctx.strokeStyle = 'rgba(40,32,14,0.26)'; ctx.stroke(WD.fieldP[i]); ctx.save(); ctx.translate(-0.1, -0.3); ctx.setLineDash(f.k % 2 ? [0.7, 0.5] : [1.4, 0.35]); ctx.strokeStyle = ['#7d9150', '#b89f5e', '#c2ad68', '#6b8246'][f.k]; ctx.lineWidth = 0.85; ctx.stroke(WD.fieldP[i]); ctx.setLineDash([]); ctx.restore(); });
  if (WD.sea && !th) drawSea(sc, x0, y0, x1, y1);
  drawRoads(th, sc);
  /* גדרות וחומות: צל, קיר ומכסה */
  if (sc > 1.6 && !th) { ctx.save(); ctx.translate(SUN.x * 1.8, SUN.y * 1.8); ctx.strokeStyle = `rgba(12,12,8,${SUN.a})`; ctx.lineWidth = 0.9; ctx.stroke(WD.pWalls); ctx.restore(); }
  ctx.strokeStyle = th ? '#505050' : '#6f675a'; ctx.lineWidth = 0.7; ctx.stroke(WD.pWalls); if (sc > 1.6) { ctx.save(); for (let i = 1; i < 4; i++) { ctx.translate(0, -0.24); if (i === 3) ctx.strokeStyle = th ? '#666' : '#b3aa99'; ctx.stroke(WD.pWalls); } ctx.restore(); }
  if (WD.portD) drawPort(th, sc);
  drawTracks(th, inV);
  /* סימני פיצוץ */
  for (const d of decals) {
    if (!inV(d.x, d.y, d.r * 1.4)) continue; const s = d.r * 1.35;
    ctx.globalAlpha = th ? 0.55 : 0.85; ctx.drawImage(d.crater && !th ? CRATER : SCORCH, d.x - s, d.y - s, s * 2, s * 2);
    if (d.crater && !th && sc > 3) { ctx.globalAlpha = 0.5; ctx.fillStyle = '#1c150e'; for (let i = 0; i < 9; i++) { const a = i * 2.4 + d.x, r = d.r * (0.55 + hash(i, d.x) * 0.7), z = 0.2 + hash(d.y, i) * 0.4; ctx.fillRect(d.x + Math.cos(a) * r, d.y + Math.sin(a) * r, z, z * 0.7); } }
    if (th) { const heat = clamp(1 - d.t / 45, 0, 1); if (heat > 0.02) { ctx.globalAlpha = heat * 0.55; ctx.drawImage(GLOW, d.x - s * 0.8, d.y - s * 0.8, s * 1.6, s * 1.6); } }
  }
  ctx.globalAlpha = 1;
  /* אריחים גלויים */
  const tx0 = clamp(Math.floor((x0 - 30) / TILE), 0, TN - 1), tx1 = clamp(Math.floor((x1 + 30) / TILE), 0, TN - 1), ty0 = clamp(Math.floor((y0 - 30) / TILE), 0, TN - 1), ty1 = clamp(Math.floor((y1 + 30) / TILE), 0, TN - 1);
  const vis = []; for (let ty = ty0; ty <= ty1; ty++) for (let tx = tx0; tx <= tx1; tx++) { const T = WD.tiles[ty * TN + tx]; vis.push(T); if (T.sk !== SUN.k) tileShadows(T); if (sc > 3 && !T.pr) tileProps(T, ty * TN + tx); }
  if (!th && sc > 3 && G.q > 0) for (const T of vis) for (const p of T.pr) if (inV(p.x, p.y, 2)) ctx.drawImage(p.p.c, p.x - p.p.w * p.s / 2, p.y - p.p.h * p.s * 0.7, p.p.w * p.s, p.p.h * p.s);
  if (M && M.post) drawPostRing(th);
  if (!th) { ctx.fillStyle = `rgba(16,16,12,${SUN.a})`; for (const T of vis) { ctx.fill(T.sh); ctx.fill(T.tkSh); } }
  drawRuins(vis, th);
  if (!th && sc > 1.3) { ctx.fillStyle = `rgba(14,18,8,${SUN.a})`; for (const T of vis) ctx.fill(T.tsh); }
  drawStalls(sc, th, inV); drawPoles(th, sc, inV); drawBuildings(vis, th, sc, inV); drawTanks(vis, th); drawRoofDeco(sc, th, inV);
  /* מבנים, רכבים, גופות */
  const near = []; for (const e of ents) { if (e.gone || e.inside || !inV(e.x, e.y, e.len > 9 ? 12 : 9)) continue; if (e.k !== 'p' || !e.alive) near.push(e); } near.sort((a, b) => a.y - b.y);
  for (const e of near) if (e.k === 's') drawStatic(e, th); else if (e.k === 'v') drawVeh(e, th); else drawBody(e, th);
  if (!th) drawPeople(sc, false, inV);
  /* עצים */
  if (th) { ctx.fillStyle = 'rgba(33,33,33,0.82)'; for (const T of vis) ctx.fill(T.pt); }
  else if (sc > (G.q > 1 ? 1.9 : 3)) for (const T of vis) drawTrees(T, sc, inV);
  else { ctx.fillStyle = WD.Z.tree; for (const T of vis) ctx.fill(T.pt); ctx.fillStyle = 'rgba(160,178,110,0.25)'; for (const T of vis) ctx.fill(T.pth); }
  if (th) {
    drawPeople(sc, true, inV);
    const lv = upv('thermal'); ctx.globalAlpha = lv >= 2 ? 0.5 : 0.2;
    for (const e of ents) { if (!e.alive || !e.inside || e.gone || !inV(e.x, e.y, 3)) continue; ctx.drawImage(GLOW, e.x - 2.6, e.y - 2.6, 5.2, 5.2); }
    ctx.globalAlpha = 1;
  }
  if (M && M.ship) drawShip(th);
  drawBirds(th, sc, inV);
  for (const hl of helis) drawHeli(hl, th);
  drawSmoke(th, inV); if (!th) drawAir(sc, x0, y0, x1, y1);
  /* לילה/דמדומים/שחר במצלמת יום */
  if (!th && (night || dusk)) { ctx.setTransform(1, 0, 0, 1, 0, 0); if (dusk) { const g = ctx.createLinearGradient(0, 0, w, h); g.addColorStop(0, 'rgba(255,140,60,0.2)'); g.addColorStop(1, 'rgba(70,40,80,0.13)'); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h); } darkOverlay(w, h, night ? 'rgba(4,10,24,0.72)' : 'rgba(30,20,44,0.2)', sc); setW(); drawLights(vis, night, inV); }
  if (M && M.illums && M.illums.length) for (const L of M.illums) { const f = Math.min(1, L.t / 4), s2 = 6 + Math.sin(FIG.now * 21) * 0.5; ctx.globalAlpha = f; ctx.drawImage(FIRE_HOT, L.x - s2 / 2, L.y - s2 / 2, s2, s2); ctx.globalAlpha = 1; }
  if (M && M.decoyD) { const D = M.decoyD; ctx.save(); ctx.translate(D.x, D.y); ctx.rotate(D.ang + Math.PI / 2); ctx.fillStyle = th ? '#eee' : '#2a2d26'; ctx.beginPath(); ctx.moveTo(1.8, 0); ctx.lineTo(-1.2, -1.6); ctx.lineTo(-0.6, 0); ctx.lineTo(-1.2, 1.6); ctx.closePath(); ctx.fill(); if (th) { ctx.globalAlpha = 0.7; ctx.drawImage(GLOW, -2, -2, 4, 4); ctx.globalAlpha = 1; } ctx.restore(); }
  if (!th && dawn) { ctx.setTransform(1, 0, 0, 1, 0, 0); const g = ctx.createLinearGradient(w, 0, 0, h); g.addColorStop(0, 'rgba(255,170,90,0.24)'); g.addColorStop(1, 'rgba(60,40,80,0.2)'); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h); setW(); }
  drawEmissive(sc, th, night || dusk, inV);
  if (M && !VX.snap) drawOverlays(sc);
}
function drawTanks(vis, th) { // מכלי תעשייה: גליל עם פס וסולם
  for (const T of vis) for (const t of T.tk) { const h = 5 * 0.34 + t.r * 0.25; ctx.fillStyle = th ? '#666' : '#8f9693'; ctx.beginPath(); ctx.arc(t.x, t.y, t.r, 0, Math.PI); ctx.lineTo(t.x - t.r, t.y - h); ctx.lineTo(t.x + t.r, t.y - h); ctx.closePath(); ctx.fill(); if (!th) { ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.fillRect(t.x - t.r * 0.6, t.y - h, t.r * 0.35, h + t.r * 0.7); ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.fillRect(t.x + t.r * 0.45, t.y - h, t.r * 0.5, h + t.r * 0.5); } ctx.fillStyle = th ? '#7a7a7a' : '#dfe3e0'; circle(t.x, t.y - h, t.r); ctx.strokeStyle = th ? '#555' : '#9aa19e'; ctx.lineWidth = 0.35; ctx.beginPath(); ctx.arc(t.x, t.y - h, t.r * 0.94, 0, TAU); ctx.moveTo(t.x, t.y - h); ctx.lineTo(t.x + t.r, t.y - h); ctx.stroke(); ctx.fillStyle = th ? '#666' : '#c8402a'; circle(t.x, t.y - h, t.r * 0.16); }
}
function drawPostRing(th) { // מוצב: חומת שקי חול ודגל מתנופף
  const p = M.post, t = FIG.now; for (let r = 0; r < 3; r++) for (let i = 0; i < 40; i++) { const a = 0.42 + r * 0.04 + i / 39.5 * (TAU - 0.84), x = p.x + Math.cos(a) * 7.5, y = p.y + Math.sin(a) * 7.5 - r * 0.32; ctx.fillStyle = th ? ['#585858', '#666', '#747474'][r] : ['#83714d', '#a08c62', '#bca878'][r]; ctx.beginPath(); ctx.ellipse(x, y, 0.72, 0.42, a + Math.PI / 2, 0, TAU); ctx.fill(); }
  if (th) return; ctx.strokeStyle = '#c9d3cd'; ctx.lineWidth = 0.16; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x, p.y - 4.4); ctx.stroke(); ctx.fillStyle = '#5cc2ff'; ctx.beginPath(); ctx.moveTo(p.x, p.y - 4.4); for (let i = 1; i <= 6; i++) ctx.lineTo(p.x + i * 0.45, p.y - 4.4 + Math.sin(t * 5 - i) * 0.05 * i); for (let i = 6; i >= 0; i--) ctx.lineTo(p.x + i * 0.45, p.y - 3 + Math.sin(t * 5 - i) * 0.05 * i); ctx.fill();
}
function updAmbient(dt) { // אבק מרכבים, עשן ארובות ואבק מתחת למסוק
  if (!M || G.q < 1) return; const hw = cv.width / 2 / VX.sc + 10, hh = cv.height / 2 / VX.sc + 10, vis = (x, y) => Math.abs(x - VX.cx) < hw && Math.abs(y - VX.cy) < hh, wet = hasMod('rain');
  if (!wet && VX.sc > 2) for (const e of ents) if (e.k === 'v' && e.alive && !e.gone && e.role !== 'boat' && e.role !== 'fish' && (e.st === 'drive' || e.st === 'hunt') && vis(e.x, e.y) && chance(dt * 5)) parts.push({ k: 'dust', x: e.x - Math.cos(e.ang) * e.len / 2 + gauss() * 0.3, y: e.y - Math.sin(e.ang) * e.len / 2 + gauss() * 0.3, vx: gauss() * 0.4, vy: gauss() * 0.4, r: 0.7, gr: 1.1, t: 0, life: rnd(1.2, 2.2), a: 0.2 });
  for (const hl of helis) if ((hl.gz || 0) < 3 && chance(dt * 26)) { const a = rnd(TAU); parts.push({ k: 'dust', x: hl.x + Math.cos(a) * 5, y: hl.y + Math.sin(a) * 5, vx: Math.cos(a) * 7, vy: Math.sin(a) * 7, r: 1.2, gr: 2.2, t: 0, life: 1.6, a: 0.28 }); }
  for (const f of WD.factories) if (vis(f.x, f.y) && chance(dt * 1.6)) parts.push({ k: 'smoke', c: 'l', x: f.x, y: f.y - 3, vx: 0, vy: 0, r: 1.2, gr: 1.1, t: 0, life: rnd(6, 9), a: 0.22, wind: 1 });
}
