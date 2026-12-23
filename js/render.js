'use strict';
/* DroneStrike — ציור: מצלמה, עולם, אפקטים, סימבולוגיה ומפה קטנה. נטען מ־index.html לפי הסדר; כל הקבצים חולקים את אותו מרחב גלובלי. */
/* =====================================================================
   ציור: מצלמת יום ותרמית, אפקטים, סימבולוגיה ומפה קטנה
   ===================================================================== */
const cv = $('cv'), ctx = cv.getContext('2d');
const miniCv = $('mini'), mctx = miniCv.getContext('2d');
let DPR = 1, POST = null, frameN = 0;
const VX = { cx: WORLD / 2, cy: WORLD / 2, sc: 1 };
function resize() { DPR = Math.min(2, window.devicePixelRatio || 1); cv.width = Math.round(innerWidth * DPR); cv.height = Math.round(innerHeight * DPR); buildPost(); }
const zoomEff = () => cam.z * (drone ? drone.altF : 1);
const scaleNow = () => Math.min(cv.width, cv.height) / (VIEW_UNITS / zoomEff());
const w2s = (x, y) => ({ x: (x - VX.cx) * VX.sc + cv.width / 2, y: (y - VX.cy) * VX.sc + cv.height / 2 });
const s2w = (x, y) => ({ x: (x - cv.width / 2) / VX.sc + VX.cx, y: (y - cv.height / 2) / VX.sc + VX.cy });
function onScreen(x, y, m) { const p = w2s(x, y); m = (m || 0) * DPR; return p.x > -m && p.y > -m && p.x < cv.width + m && p.y < cv.height + m; }
function inView(x, y, f) { const p = w2s(x, y), mx = cv.width * f, my = cv.height * f; return p.x > mx && p.y > my && p.x < cv.width - mx && p.y < cv.height - my; }

function sprite(stops, size) { const c = mkCanvas(size, size), g = c.getContext('2d'), gr = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2); stops.forEach(([o, col]) => gr.addColorStop(o, col)); g.fillStyle = gr; g.fillRect(0, 0, size, size); return c; }
const GLOW = sprite([[0, 'rgba(255,255,255,1)'], [0.35, 'rgba(255,255,255,0.55)'], [1, 'rgba(255,255,255,0)']], 64);
const FIREG = sprite([[0, 'rgba(255,245,210,1)'], [0.3, 'rgba(255,170,60,0.85)'], [0.7, 'rgba(200,60,10,0.35)'], [1, 'rgba(120,20,0,0)']], 64);
const SMOKE_D = sprite([[0, 'rgba(38,36,33,0.9)'], [0.4, 'rgba(46,44,41,0.55)'], [1, 'rgba(55,52,48,0)']], 64);
const SMOKE_G = sprite([[0, 'rgba(92,90,86,0.95)'], [0.45, 'rgba(100,98,94,0.55)'], [1, 'rgba(110,108,104,0)']], 64);
const SMOKE_L = sprite([[0, 'rgba(205,203,198,0.95)'], [0.45, 'rgba(210,208,203,0.5)'], [1, 'rgba(215,213,208,0)']], 64);
const SMOKE_U = sprite([[0, 'rgba(176,158,126,0.95)'], [0.45, 'rgba(170,153,123,0.55)'], [1, 'rgba(165,150,120,0)']], 64);
const SMOKE_TH = sprite([[0, 'rgba(150,150,150,0.9)'], [0.45, 'rgba(140,140,140,0.45)'], [1, 'rgba(130,130,130,0)']], 64);
const FIRE_HOT = sprite([[0, 'rgba(255,255,240,1)'], [0.25, 'rgba(255,236,150,0.95)'], [0.6, 'rgba(255,160,50,0.6)'], [1, 'rgba(220,70,0,0)']], 64);
const FIRE_COOL = sprite([[0, 'rgba(230,100,25,0.9)'], [0.45, 'rgba(150,45,12,0.55)'], [1, 'rgba(60,20,10,0)']], 64);
const CRATER = sprite([[0, 'rgba(60,45,30,0.85)'], [0.55, 'rgba(90,72,50,0.5)'], [0.8, 'rgba(140,120,90,0.35)'], [1, 'rgba(150,130,100,0)']], 64);
const SCORCH = sprite([[0, 'rgba(18,14,10,0.8)'], [0.6, 'rgba(25,20,15,0.45)'], [1, 'rgba(25,20,15,0)']], 64);
function buildPost() {
  const w = cv.width, h = cv.height;
  const vig = mkCanvas(w, h), g = vig.getContext('2d'), gr = g.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.34, w / 2, h / 2, Math.hypot(w, h) * 0.6);
  gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,0.42)'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  const nzc = mkCanvas(256, 256), n = nzc.getContext('2d'), id = n.createImageData(256, 256);
  for (let i = 0; i < 256 * 256; i++) { const v = Math.random() * 255; id.data[i * 4] = id.data[i * 4 + 1] = id.data[i * 4 + 2] = v; id.data[i * 4 + 3] = 255; }
  n.putImageData(id, 0, 0);
  const sh = Math.max(3, Math.round(3 * DPR)), sl = mkCanvas(1, sh), s = sl.getContext('2d'); s.fillStyle = 'rgba(0,0,0,0.55)'; s.fillRect(0, 0, 1, Math.max(1, Math.round(DPR)));
  POST = { vig, nzc, noise: ctx.createPattern(nzc, 'repeat'), scan: ctx.createPattern(sl, 'repeat') };
}

function render() {
  const w = cv.width, h = cv.height;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (!WD) { ctx.fillStyle = '#070b09'; ctx.fillRect(0, 0, w, h); return; }
  FIG.now = performance.now() / 1000; setSun();
  let sc = scaleNow();
  const sh = shake > 0.02 ? shake * 3 * DPR / sc : 0;
  VX.cx = cam.x + sway.x + (sh ? gauss() * sh : 0); VX.cy = cam.y + sway.y + (sh ? gauss() * sh : 0); VX.sc = sc;
  const fp = fpvShot();
  if (fp) { // מצלמת FPV: בשניות האחרונות רואים מתוך התחמושת המשוטטת
    const q = clamp(1 - fp.t / FPV_T, 0, 1), e = q * q * (3 - 2 * q);
    VX.cx = lerp(VX.cx, fp.x, e) + gauss() * q * 0.15; VX.cy = lerp(VX.cy, fp.y, e) + gauss() * q * 0.15; sc = VX.sc = sc * (1 + e * 7);
  }
  drawWorld(sc);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (M && thermal && SET.thPal && SET.thPal !== 'wh') thermalPalette(SET.thPal);
  drawPost();
  if (fp) drawFPV(fp);
  else if (M && drone) { drawHUD(sc); if (frameN % 3 === 0) drawMini(); }
}

const circle = (x, y, r) => { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); };
const FPV_T = 1.4;
function fpvShot() { if (!M || M.over || SET.fpv === false) return null; let b = null; for (const s of shots) if (s.fpv && s.t < FPV_T && (!b || s.t < b.t)) b = s; return b; }
function drawFPV(s) { // מסגרת של מצלמת FPV: רעש אנלוגי שגובר, כוונת, ונתונים
  const w = cv.width, h = cv.height, u = DPR, q = clamp(1 - s.t / FPV_T, 0, 1);
  ctx.save(); ctx.globalAlpha = 0.1 + q * 0.35; ctx.translate((Math.random() * 256) | 0, (Math.random() * 256) | 0); ctx.fillStyle = POST.noise; ctx.fillRect(-256, -256, w + 256, h + 256); ctx.restore();
  for (let i = 0; i < 3 + q * 10; i++) { const y = Math.random() * h; ctx.globalAlpha = 0.2 + q * 0.4; ctx.drawImage(POST.nzc, 0, (Math.random() * 250) | 0, 256, 2, 0, y, w, (2 + Math.random() * 6) * u); }
  ctx.globalAlpha = 1;
  const cx = w / 2, cy = h / 2; ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 2 * u;
  ctx.beginPath(); ctx.arc(cx, cy, 26 * u, 0, TAU); ctx.moveTo(cx - 40 * u, cy); ctx.lineTo(cx - 12 * u, cy); ctx.moveTo(cx + 12 * u, cy); ctx.lineTo(cx + 40 * u, cy); ctx.stroke();
  tag('FPV · ' + (s.W.short || ''), 70 * u, 40 * u, '#ffffff', 14, 'left');
  tag(`${Math.max(0, Math.round(s.t / FPV_T * 180))} מ׳ · ${Math.round(60 + q * 70)} קמ״ש`, cx, cy + 50 * u, '#ffffff', 12);
  tag(s.lock && s.lock.alive ? 'נעול' : 'ללא נעילה', cx, cy - 46 * u, s.lock && s.lock.alive ? '#ff5a4f' : '#ffb347', 12);
  ctx.strokeStyle = 'rgba(0,0,0,0.6)'; ctx.lineWidth = 40 * u; ctx.strokeRect(0, 0, w, h);
}
function thermalPalette(p) { // ״שחור חם״ = היפוך; ״ברזל״ = צבעים חמים על בסיס סגול
  const w = cv.width, h = cv.height; ctx.save();
  if (p === 'bh') { ctx.globalCompositeOperation = 'difference'; ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h); }
  else if (p === 'iron') { ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = 'rgb(255,160,60)'; ctx.fillRect(0, 0, w, h); ctx.globalCompositeOperation = 'screen'; ctx.fillStyle = 'rgb(46,0,70)'; ctx.fillRect(0, 0, w, h); ctx.globalCompositeOperation = 'overlay'; ctx.fillStyle = 'rgba(255,230,120,0.25)'; ctx.fillRect(0, 0, w, h); }
  ctx.restore();
}
function drawSmoke(th, inV) {
  for (const p of parts) {
    if (p.t < 0) continue;
    if (p.k === 'debris') {
      if (!inV(p.x, p.y, 4)) continue;
      const f = 1 - p.t / p.life, z = p.z || 0, sz = p.s * (1 + z * 0.03);
      ctx.globalAlpha = Math.min(1, f * 2);
      if (z > 0.3 && !th) { ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(p.x + z * 0.35 - sz / 2, p.y + z * 0.45 - sz / 2, sz, sz); }
      const heat = th && p.hot ? Math.max(0, 1 - p.t / 1.2) : 0;
      ctx.fillStyle = th ? `rgb(${80 + 175 * heat | 0},${80 + 175 * heat | 0},${80 + 175 * heat | 0})` : p.dirt ? '#5e5140' : '#2a2724';
      ctx.fillRect(p.x - sz / 2, p.y - sz / 2, sz, sz * 0.8);
      continue;
    }
    if (p.k !== 'smoke' && p.k !== 'trail' && p.k !== 'dust') continue;
    if (!inV(p.x, p.y, (p.r || 1) * 1.3 + 2)) continue;
    const u = p.t / p.life, fin = Math.min(1, p.t / Math.min(0.25, p.life * 0.1)), a = (p.a || 0.5) * fin * Math.pow(1 - u, 1.15);
    let img;
    if (th) { img = SMOKE_TH; ctx.globalAlpha = a * (p.hot ? 0.15 + 0.4 * Math.max(0, 1 - p.t / 2.5) : 0.22); }
    else { img = p.k === 'trail' ? SMOKE_L : (p.c === 'u' || p.dust || p.k === 'dust') ? SMOKE_U : p.c === 'd' ? SMOKE_D : p.c === 'l' ? SMOKE_L : SMOKE_G; ctx.globalAlpha = a; }
    const sz = p.r * 2.5; ctx.drawImage(img, p.x - sz / 2, p.y - sz / 2, sz, sz);
  }
  ctx.globalAlpha = 1;
}
function drawEmissive(sc, th, dark, inV) {
  for (const p of parts) {
    if (p.t < 0 || !inV(p.x, p.y, (p.r || 2) * 3)) continue;
    const u = p.t / p.life, f = 1 - u;
    switch (p.k) {
      case 'fire': ctx.globalAlpha = f; { const s = p.r * 2.2; ctx.drawImage(th ? GLOW : FIREG, p.x - s / 2, p.y - s / 2, s, s); } break;
      case 'fireball': { // לבן־צהוב → כתום → אדום כהה
        const s = p.r * 2.3; let img = th ? GLOW : u < 0.3 ? FIRE_HOT : u < 0.65 ? FIREG : FIRE_COOL;
        ctx.globalAlpha = th ? Math.min(1, f * 1.4) : Math.min(1, f * 1.8); ctx.drawImage(img, p.x - s / 2, p.y - s / 2, s, s); break;
      }
      case 'ember': { const fl = 0.55 + 0.45 * Math.sin(p.t * 23 + p.x) * Math.sin(p.t * 13.7 + p.y); ctx.globalAlpha = Math.min(1, f * 3) * fl; const s = p.r * 2.4; ctx.drawImage(th ? GLOW : FIREG, p.x - s / 2, p.y - s / 2, s, s); break; }
      case 'flash': ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.pow(f, 1.5) * 0.9; { const s = p.r * 2; ctx.drawImage(th ? GLOW : FIRE_HOT, p.x - s / 2, p.y - s / 2, s, s); ctx.globalAlpha *= 0.35; ctx.drawImage(GLOW, p.x - s * 1.2, p.y - s * 1.2, s * 2.4, s * 2.4); } ctx.globalCompositeOperation = 'source-over'; break;
      case 'muzzle': ctx.globalAlpha = f; { const s = Math.max(p.r * 2.4, 4 * DPR / sc); ctx.drawImage(th ? GLOW : FIREG, p.x - s / 2, p.y - s / 2, s, s); } break;
      case 'spark': ctx.globalAlpha = f; ctx.strokeStyle = th ? '#fff' : 'rgb(255,225,150)'; ctx.lineWidth = Math.max(0.15, 0.9 * DPR / sc); ctx.beginPath(); ctx.moveTo(p.x - p.vx * 0.035, p.y - p.vy * 0.035); ctx.lineTo(p.x, p.y); ctx.stroke(); break;
      case 'ring': case 'shock': ctx.globalAlpha = f * f * (p.a || 0.6); ctx.strokeStyle = th ? '#fff' : 'rgb(255,245,225)'; ctx.lineWidth = Math.max(0.25, p.r * 0.06); ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, TAU); ctx.stroke(); break;
    }
  }
  ctx.globalAlpha = 1;
  const lw = Math.max(0.22, 1.3 * DPR / sc);
  for (const t of tracers) {
    const p = t.t / t.life, hx = lerp(t.x0, t.x1, p), hy = lerp(t.y0, t.y1, p), q = Math.max(0, p - 0.3), tx = lerp(t.x0, t.x1, q), ty = lerp(t.y0, t.y1, q);
    if (!inV(hx, hy, 5) && !inV(tx, ty, 5)) continue;
    ctx.strokeStyle = th ? 'rgba(255,255,255,0.9)' : t.kind === 'f' ? 'rgba(255,235,150,0.85)' : t.kind === 'aa' ? 'rgba(255,150,60,0.9)' : 'rgba(255,190,90,0.9)';
    ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(hx, hy); ctx.stroke();
  }
  for (const f of flyers) if (inV(f.x, f.y, 4)) ctx.drawImage(th ? GLOW : FIRE_HOT, f.x - 2, f.y - 2, 4, 4);
  for (const r of rockets) if (inV(r.x, r.y, 4)) ctx.drawImage(th ? GLOW : FIREG, r.x - 1.6, r.y - 1.6, 3.2, 3.2);
  for (const m of emiss) if (inV(m.x, m.y, 5)) ctx.drawImage(th ? GLOW : FIREG, m.x - 2.2, m.y - 2.2, 4.4, 4.4);
  /* תחמושת שלנו בדרך */
  if (drone) for (const s of shots) {
    const W = s.W;
    if (W.auto) { // נותבים של מקלע: פס אור קצר שמגיע מכיוון הרחפן
      if (!s.tr) continue;
      const q = 1 - s.t / s.T, dx = s.x - drone.x, dy = s.y - drone.y, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, far = 70 * (1 - q), px = s.x - ux * far, py = s.y - uy * far;
      if (!inV(px, py, 12)) continue;
      ctx.strokeStyle = th ? 'rgba(255,255,255,0.95)' : W.big ? 'rgba(255,200,120,0.95)' : 'rgba(255,225,150,0.9)'; ctx.lineWidth = Math.max(0.15, (W.big ? 1.6 : 1.1) * DPR / sc);
      ctx.beginPath(); ctx.moveTo(px - ux * 7, py - uy * 7); ctx.lineTo(px, py); ctx.stroke(); continue;
    }
    if (W.radius <= 2) continue;
    if (s.w === 'grenade') { // נפילה אנכית: הרימון מתרחק מהמצלמה ומתכווץ עד הפגיעה
      if (!inV(s.x, s.y, 10)) continue;
      const q = 1 - s.t / s.T, px = DPR / sc, sz = lerp(30, 4, Math.pow(q, 0.6)) * px, wob = Math.sin(s.t * 19) * 0.25;
      ctx.save(); ctx.translate(s.x + Math.sin(s.t * 7) * 0.15, s.y); ctx.rotate(wob);
      ctx.fillStyle = th ? '#d8d8d8' : '#3d4235'; ctx.strokeStyle = th ? '#555' : 'rgba(225,235,210,0.85)'; ctx.lineWidth = 1.2 * px; ctx.beginPath(); ctx.ellipse(0, 0, sz * 0.38, sz * 0.5, 0, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = th ? '#bbb' : '#20231c'; ctx.lineWidth = sz * 0.12; ctx.beginPath(); ctx.moveTo(-sz * 0.45, -sz * 0.45); ctx.lineTo(sz * 0.45, -sz * 0.45); ctx.moveTo(0, -sz * 0.75); ctx.lineTo(0, -sz * 0.2); ctx.stroke();
      ctx.restore();
      if (q > 0.55) { ctx.globalAlpha = (q - 0.55) * 1.4; ctx.fillStyle = 'rgba(0,0,0,0.5)'; circle(s.x + 0.3, s.y + 0.4, 0.5); ctx.globalAlpha = 1; }
      continue;
    }
    const lead = s.air ? 0.45 : 0.6; if (s.t > lead) continue;
    const q = 1 - s.t / lead, dx = s.x - drone.x, dy = s.y - drone.y, L = Math.hypot(dx, dy) || 1;
    const dirx = s.air ? Math.cos(s.T * 7) : dx / L, diry = s.air ? Math.sin(s.T * 7) : dy / L;
    const far = (s.air ? 160 : 70) * (1 - q), px = s.x - dirx * far, py = s.y - diry * far;
    if (!inV(px, py, 10)) continue;
    ctx.strokeStyle = th ? 'rgba(255,255,255,0.9)' : 'rgba(255,230,180,0.9)'; ctx.lineWidth = Math.max(0.3, 1.6 * DPR / sc);
    ctx.beginPath(); ctx.moveTo(px - dirx * 5, py - diry * 5); ctx.lineTo(px, py); ctx.stroke();
    ctx.drawImage(th ? GLOW : FIREG, px - 1.5, py - 1.5, 3, 3);
  }
}
function drawOverlays(sc) {
  const px = DPR / sc;
  ctx.lineWidth = 1.5 * px; ctx.setLineDash([6 * px, 5 * px]);
  if (M.targets) {
    ctx.strokeStyle = 'rgba(255,180,70,0.85)';
    for (const t of M.targets) { if (!t.intel || (t.k === 'b' ? t.b.ruined : !t.alive)) continue; ctx.beginPath(); ctx.arc(t.intel.x, t.intel.y, t.intel.r, 0, TAU); ctx.stroke(); }
  }
  if (M.post) { ctx.setLineDash([]); ctx.strokeStyle = 'rgba(92,194,255,0.7)'; ctx.lineWidth = 1.5 * px; ctx.beginPath(); ctx.arc(M.post.x, M.post.y, 11, 0, TAU); ctx.stroke(); ctx.setLineDash([6 * px, 5 * px]); }
  for (const sq of squads) {
    if (sq.state !== 'move' || !squadLead(sq)) continue;
    ctx.strokeStyle = 'rgba(92,194,255,0.65)'; ctx.beginPath();
    const p0 = pathAt(sq, sq.prog); ctx.moveTo(p0.x, p0.y);
    for (let i = 1; i < sq.pts.length; i++) if (sq.cum[i] > sq.prog) ctx.lineTo(sq.pts[i].x, sq.pts[i].y);
    ctx.stroke();
    const e = sq.pts[sq.pts.length - 1]; ctx.beginPath(); ctx.arc(e.x, e.y, 6, 0, TAU); ctx.stroke();
  }
  if (M.lz) { ctx.strokeStyle = 'rgba(94,245,154,0.9)'; ctx.beginPath(); ctx.arc(M.lz.x, M.lz.y, 9, 0, TAU); ctx.stroke(); }
  if (M.areaC) { ctx.strokeStyle = 'rgba(255,180,70,0.6)'; ctx.beginPath(); ctx.arc(M.areaC.x, M.areaC.y, M.areaC.r, 0, TAU); ctx.stroke(); }
  if (M.tw && M.tw.intel) { const I = M.tw.intel; ctx.strokeStyle = 'rgba(255,180,70,0.95)'; ctx.lineWidth = 2 * px; ctx.beginPath(); ctx.arc(I.x, I.y, I.r, 0, TAU); ctx.stroke(); ctx.lineWidth = 1.5 * px; }
  if (M.type === 'recon' && !M.lock && M.lastSeen) { ctx.strokeStyle = 'rgba(255,180,70,0.8)'; ctx.beginPath(); ctx.arc(M.lastSeen.x, M.lastSeen.y, 14, 0, TAU); ctx.stroke(); }
  ctx.setLineDash([]);
}

/* ---------- אפקטי מצלמה ---------- */
function drawPost() {
  const w = cv.width, h = cv.height;
  if (flashT > 0) { ctx.fillStyle = `rgba(255,255,255,${Math.min(0.5, flashT * 1.6)})`; ctx.fillRect(0, 0, w, h); }
  const lv = upv('thermal');
  ctx.save(); ctx.globalAlpha = thermal ? (lv >= 2 ? 0.05 : 0.1) : 0.055;
  ctx.translate((Math.random() * 256) | 0, (Math.random() * 256) | 0); ctx.fillStyle = POST.noise; ctx.fillRect(-256, -256, w + 256, h + 256); ctx.restore();
  ctx.globalAlpha = 0.11; ctx.fillStyle = POST.scan; ctx.fillRect(0, 0, w, h); ctx.globalAlpha = 1;
  if (M && drone) drawWeather(w, h);
  if (M && drone && Math.random() < 0.012 + (M.jam || 0) * 0.1) for (let i = rint(1, 3); i > 0; i--) { const bw = rnd(40, 160) * DPR, bh = rnd(8, 30) * DPR, sx = rnd(0, w - bw), sy = rnd(0, h - bh); ctx.drawImage(cv, sx, sy, bw, bh, sx + rnd(-10, 10) * DPR, sy, bw, bh); }
  ctx.drawImage(POST.vig, 0, 0);
  if (!drone) return;
  const dmg = 1 - drone.hp / drone.mhp, st = staticT > 0 ? Math.min(1, staticT * 1.6) : dmg > 0.7 ? 0.08 : 0;
  if (st > 0) {
    const n = Math.floor(18 * st) + 2;
    for (let i = 0; i < n; i++) { const y = Math.random() * h, hh = (Math.random() * 12 + 2) * DPR; ctx.globalAlpha = 0.2 + 0.6 * st; ctx.drawImage(POST.nzc, (Math.random() * 128) | 0, 0, 128, 4, 0, y, w, hh); }
    ctx.globalAlpha = 1;
  }
  if (drone.down) {
    ctx.save(); ctx.globalAlpha = 0.92; ctx.translate((Math.random() * 256) | 0, (Math.random() * 256) | 0); ctx.fillStyle = POST.noise; ctx.fillRect(-256, -256, w + 256, h + 256); ctx.restore();
    tag('אות אבד — הרחפן הופל', w / 2, h / 2, '#ff5a4f', 24);
  }
}

function drawWeather(w, h) {
  const th = thermal, night = M.tod === 'night', rad = upv('radar') ? 0.3 : 1;
  ctx.save(); ctx.globalAlpha = rad;
  if (hasMod('fog')) { // ערפל: סמיך יותר בגובה רב, התרמי חודר חלקית
    const dens = lerp(0.36, 0.76, clamp((1 - drone.altF) / 0.4, 0, 1)) * (th ? 0.55 : 1);
    ctx.fillStyle = th ? `rgba(128,128,128,${dens})` : night ? `rgba(26,30,34,${dens * 0.7})` : `rgba(200,204,198,${dens})`; ctx.fillRect(0, 0, w, h);
    ctx.save(); ctx.globalAlpha = 0.12; ctx.globalCompositeOperation = th || night ? 'source-over' : 'screen'; ctx.translate(-(M.t * 6 * DPR) % (256 * 6), 0); ctx.scale(6, 6); ctx.fillStyle = POST.noise; ctx.fillRect(0, 0, w / 6 + 512, h / 6 + 64); ctx.restore();
  }
  if (hasMod('sand')) { ctx.fillStyle = th ? 'rgba(110,110,110,0.32)' : night ? 'rgba(60,42,22,0.4)' : 'rgba(168,124,70,0.46)'; ctx.fillRect(0, 0, w, h); }
  if (hasMod('rain')) { ctx.fillStyle = th ? 'rgba(90,90,90,0.16)' : 'rgba(40,50,60,0.2)'; ctx.fillRect(0, 0, w, h); }
  const D = WX.drops;
  if (D.length) {
    const rain = hasMod('rain'), m = Math.hypot(WIND.x, WIND.y) || 1, ux = rain ? WIND.x * 0.03 : WIND.x / m, uy = rain ? 1 : WIND.y / m, len = (rain ? 22 : 14) * DPR;
    ctx.strokeStyle = rain ? (th ? 'rgba(220,220,220,0.28)' : 'rgba(190,205,220,0.32)') : th ? 'rgba(200,200,200,0.22)' : 'rgba(225,190,140,0.35)';
    ctx.lineWidth = (rain ? 1 : 1.4) * DPR; ctx.beginPath();
    for (const d of D) { ctx.moveTo(d.x, d.y); ctx.lineTo(d.x - ux * len * d.l, d.y - uy * len * d.l); }
    ctx.stroke();
  }
  for (const L of WX.lens) { // טיפות על העדשה
    const a = Math.min(1, L.t * 3) * (1 - L.t / L.life);
    const g = ctx.createRadialGradient(L.x - L.r * 0.3, L.y - L.r * 0.3, L.r * 0.1, L.x, L.y, L.r);
    g.addColorStop(0, `rgba(255,255,255,${0.22 * a})`); g.addColorStop(0.7, `rgba(180,200,210,${0.08 * a})`); g.addColorStop(1, `rgba(20,30,40,${0.25 * a})`);
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(L.x, L.y, L.r, 0, TAU); ctx.fill();
  }
  ctx.restore();
}

/* ---------- סימבולוגיה על המסך ---------- */
function tag(text, x, y, col, size, align) {
  ctx.font = `700 ${Math.round((size || 11) * DPR)}px system-ui,-apple-system,"Segoe UI",Arial,sans-serif`;
  ctx.textAlign = align || 'center'; ctx.textBaseline = 'middle';
  ctx.lineWidth = 3 * DPR; ctx.strokeStyle = 'rgba(0,0,0,0.75)'; ctx.lineJoin = 'round'; ctx.strokeText(text, x, y);
  ctx.fillStyle = col; ctx.fillText(text, x, y);
}
function plate(text, x, y, col, size) { // התראה על לוחית כהה עם פס צבע, כדי שתבלוט מעל המפה
  const u = DPR; ctx.font = `700 ${Math.round(size * u)}px system-ui,-apple-system,"Segoe UI",Arial,sans-serif`;
  const w = ctx.measureText(text).width / 2 + 11 * u, h = size * 0.86 * u, c = 5 * u;
  ctx.fillStyle = 'rgba(6,11,9,0.8)'; ctx.beginPath(); ctx.moveTo(x - w + c, y - h); ctx.lineTo(x + w, y - h); ctx.lineTo(x + w, y + h - c); ctx.lineTo(x + w - c, y + h); ctx.lineTo(x - w, y + h); ctx.lineTo(x - w, y - h + c); ctx.closePath(); ctx.fill();
  ctx.fillStyle = col; ctx.fillRect(x + w - 2.5 * u, y - h, 2.5 * u, h * 2 - c); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text, x - u, y + 0.5 * u);
}
function brackets(x, y, hw, hh, len, col, lw) {
  ctx.strokeStyle = col; ctx.lineWidth = (lw || 1.5) * DPR; ctx.beginPath();
  for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { ctx.moveTo(x + sx * hw, y + sy * (hh - len)); ctx.lineTo(x + sx * hw, y + sy * hh); ctx.lineTo(x + sx * (hw - len), y + sy * hh); }
  ctx.stroke();
}
function edgeArrow(x, y, col, text) {
  const p = w2s(x, y), w = cv.width, h = cv.height, m = 46 * DPR;
  if (p.x > m && p.y > m && p.x < w - m && p.y < h - m) return false;
  const cx = w / 2, cy = h / 2, dx = p.x - cx, dy = p.y - cy;
  const k = Math.min((w / 2 - m) / Math.max(1e-6, Math.abs(dx)), (h / 2 - m) / Math.max(1e-6, Math.abs(dy)));
  const ex = cx + dx * k, ey = cy + dy * k, a = Math.atan2(dy, dx);
  ctx.save(); ctx.translate(ex, ey); ctx.rotate(a); ctx.fillStyle = col; ctx.strokeStyle = 'rgba(0,0,0,0.7)'; ctx.lineWidth = 2 * DPR;
  ctx.beginPath(); ctx.moveTo(11 * DPR, 0); ctx.lineTo(-6 * DPR, -7 * DPR); ctx.lineTo(-6 * DPR, 7 * DPR); ctx.closePath(); ctx.stroke(); ctx.fill(); ctx.restore();
  if (text) tag(text, ex - Math.cos(a) * 26 * DPR, ey - Math.sin(a) * 18 * DPR, col, 10);
  return true;
}
const ZONE_LL = { judea: [32.46, 35.30], syria: [33.10, 35.85], iraq: [33.35, 43.80], hodeidah: [14.80, 42.95], gaza: [31.42, 34.37], lebanon: [33.21, 35.41], yemen: [15.31, 44.12], iran: [34.32, 47.08] };
function latLon(x, y) { const b = ZONE_LL[M.zone] || [31, 35], la = b[0] + (WORLD / 2 - y) / 111000, lo = b[1] + (x - WORLD / 2) / (111000 * Math.cos(la * Math.PI / 180)); return `${la.toFixed(4)}°N ${lo.toFixed(4)}°E`; }
function clockTxt() { const st = { day: 10.3, dawn: 5.6, dusk: 18.8, night: 23.2 }[M.tod] || 12, h = (st + M.t / 3600) % 24, m = Math.floor(h % 1 * 60); return String(Math.floor(h)).padStart(2, '0') + ':' + String(m).padStart(2, '0') + ' L'; }
function drawHUD(sc) {
  const w = cv.width, h = cv.height, cx = w / 2, cy = h / 2, u = DPR, th = thermal, now = performance.now() / 1000;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  /* סימונים בעולם */
  if (M.targets) M.targets.forEach((t, i) => {
    if (!t.intel || (t.k === 'b' ? t.b.ruined : !t.alive)) return;
    if (t.revealed) {
      const p = w2s(t.x, t.y), q = t.k === 'b' ? Math.max(10 * u, Math.max(t.b.w, t.b.h) * sc * 0.6) : Math.max(11 * u, t.r * sc * 2), unk = t.dec && t.dec.alive && !t.idd;
      if (unk) { const d = t.dec, dp = w2s(d.x, d.y); if (onScreen(d.x, d.y, 0)) { brackets(dp.x, dp.y, q, q, q * 0.4, '#ffd166', 2); tag(`יעד ${i + 1}?`, dp.x, dp.y - q - 10 * u, '#ffd166', 12); } }
      if (!edgeArrow(t.x, t.y, '#ffd166', 'יעד ' + (i + 1))) { brackets(p.x, p.y, q, q, q * 0.4, '#ffd166', 2); tag(unk ? `יעד ${i + 1}?` : `יעד ${i + 1}: ${TNAME[t.role]}`, p.x, p.y - q - 10 * u, '#ffd166', 12); }
      return;
    }
    if (M.Df.assist < 2 ? onScreen(t.intel.x, t.intel.y, 30) : !edgeArrow(t.intel.x, t.intel.y, '#ffb347', 'יעד ' + (i + 1))) { const p = w2s(t.intel.x, t.intel.y); if (t.intel.r * sc > 40 * u) tag('יעד ' + (i + 1), p.x, p.y - t.intel.r * sc - 8 * u, '#ffb347', 11); else tag('יעד ' + (i + 1), p.x, p.y, '#ffb347', 11); }
  });
  for (const b of WD.B) {
    if (!b.label || b.ruined) continue;
    if (b.tgt && M.type === 'strike' && M.targets.some(t => t.b === b && t.revealed)) continue;
    const perm = b.tgt && b.label === b.tgtName;
    if (!perm && !(b.labelT > 0)) continue;
    const p = w2s(b.x + b.w / 2, b.y + b.h / 2); tag(b.label, p.x, p.y, perm ? '#ff5a4f' : '#d8e8dc', 10);
  }
  if (M.type === 'rescue') for (const c of M.cands) {
    const b = c.b; if (b.ruined) continue;
    const ccx = b.x + b.w / 2, ccy = b.y + b.h / 2, col = c.state === 2 ? '#ff5a4f' : c.state === 1 ? '#8a9a90' : '#ffd166';
    if (M.phase === 'find' && edgeArrow(ccx, ccy, col, c.letter)) continue;
    const p = w2s(ccx, ccy), s = Math.max(8 * u, Math.max(b.w, b.h) * sc * 0.55);
    if (c.state !== 1 || M.phase === 'find') { brackets(p.x, p.y, s, s, Math.min(s * 0.4, 9 * u), col, 1.2); tag(c.state === 2 ? 'חטופים' : c.state === 1 ? c.letter + ' ✗' : c.letter, p.x, p.y - s - 9 * u, col, 12); }
  }
  for (const sq of squads) {
    const L = squadLead(sq); if (!L) continue;
    edgeArrow(L.x, L.y, '#5cc2ff', '׳' + sq.name + '׳');
    if (sq.state === 'move' && !(M.lz && M.phase === 'extract')) { const e = sq.pts[sq.pts.length - 1]; if (!edgeArrow(e.x, e.y, '#5cc2ff', 'יעד')) { const p = w2s(e.x, e.y); tag('יעד', p.x, p.y - 12 * u, '#5cc2ff', 10); } }
  }
  if (M.lz && !edgeArrow(M.lz.x, M.lz.y, '#5ef59a', 'H')) { const p = w2s(M.lz.x, M.lz.y); tag('H', p.x, p.y, '#5ef59a', 14); }
  for (const e of ents) {
    if (!e.alive || e.inside || e.gone || (e.side !== 'friend' && e.side !== 'hostage')) continue;
    const p = w2s(e.x, e.y); if (p.x < 0 || p.y < 0 || p.x > w || p.y > h) continue;
    const yo = Math.max(7 * u, e.r * sc * 1.4) + 4 * u;
    ctx.fillStyle = e.side === 'friend' ? '#5cc2ff' : '#ffd166'; ctx.beginPath(); ctx.moveTo(p.x - 4 * u, p.y - yo - 5 * u); ctx.lineTo(p.x + 4 * u, p.y - yo - 5 * u); ctx.lineTo(p.x, p.y - yo); ctx.closePath(); ctx.fill();
  }
  for (const e of ents) {
    if (!e.alive || !e.marked || e.inside || e.gone || (e.obj && e.revealed)) continue;
    const special = e.hvt || (e.role === 'target') || e.tag;
    const col = special ? '#ffd166' : e.neutral ? '#d8e8dc' : e.side === 'enemy' ? '#ff5a4f' : e.side === 'civ' ? '#a6f0bf' : '#5cc2ff';
    if (special && edgeArrow(e.x, e.y, col, e.tag || (e.hvt ? 'מפקד' : 'מטרה'))) continue;
    const p = w2s(e.x, e.y); if (p.x < -30 || p.y < -30 || p.x > w + 30 || p.y > h + 30) continue;
    const q = Math.max(8 * u, e.r * sc * 1.7);
    brackets(p.x, p.y, q, q, q * 0.45, col, 1.3);
    if (special || sc > 2.2 || e.side === 'enemy') tag(special ? (e.tag || (e.hvt ? 'מפקד' : 'מטרה')) : label(e), p.x, p.y + q + 9 * u, col, 10);
  }
  if (upv('sigint')) for (const e of ents) { // יירוט תקשורת: גל סביב מי שמדבר בטלפון
    if (!e.alive || e.gone || !(e.spot || e.role === 'contact' || e.hvt || e.tag === 'מפקד' || e.nem) || !onScreen(e.x, e.y, 0)) continue;
    const talk = Math.sin(now * 0.35 + e.id * 1.7) > 0.1; if (!talk) continue;
    const p = w2s(e.x, e.y), ph = (now * 1.4 + e.id) % 1;
    ctx.strokeStyle = `rgba(124,200,255,${0.9 * (1 - ph)})`; ctx.lineWidth = 1.5 * u; ctx.beginPath(); ctx.arc(p.x, p.y, (8 + ph * 22) * u, 0, TAU); ctx.stroke();
    if (!e.inside) { tag('📶 מדבר', p.x, p.y - 20 * u, '#7cc8ff', 9); if (!e.marked && e.k === 'p') markEnt(e, true); }
  }
  /* תחמושת בדרך */
  for (const s of shots) {
    if (s.W.radius <= 2) continue;
    const p = w2s(s.x, s.y), r = Math.max(6 * u, s.W.radius * sc);
    ctx.strokeStyle = s.air ? '#ffb347' : 'rgba(255,215,110,0.9)'; ctx.lineWidth = 1.2 * u; ctx.setLineDash([3 * u, 3 * u]);
    ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
    tag(s.t.toFixed(1), p.x, p.y - r - 8 * u, s.air ? '#ffb347' : '#ffd166', 10);
  }
  if (M.laser) { // נקודת הלייזר על המטרה
    const p = w2s(M.laser.x, M.laser.y), q = Math.max(10 * u, M.laser.r * sc * 2.1), pl = 0.6 + 0.4 * Math.sin(now * 12);
    const dp = w2s(drone.x, drone.y), dx = dp.x - p.x, dy = dp.y - p.y, L = Math.hypot(dx, dy) || 1;
    ctx.strokeStyle = `rgba(255,60,60,${0.35 * pl})`; ctx.lineWidth = 1.2 * u; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + dx / L * 140 * u, p.y + dy / L * 140 * u); ctx.stroke();
    ctx.fillStyle = `rgba(255,70,70,${pl})`; ctx.beginPath(); ctx.arc(p.x, p.y, 3 * u, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#ff5a4f'; ctx.lineWidth = 1.6 * u; ctx.beginPath(); ctx.moveTo(p.x, p.y - q); ctx.lineTo(p.x + q, p.y); ctx.lineTo(p.x, p.y + q); ctx.lineTo(p.x - q, p.y); ctx.closePath(); ctx.stroke();
    tag('לייזר', p.x, p.y + q + 9 * u, '#ff5a4f', 10);
  }
  /* כוונת */
  const s = curW(), W = s ? WEAPONS[s.w] : null, a = aimPoint();
  const dc = W ? (W.auto ? dangerClose(a.x, a.y, W.spread * 2) : W.radius > 2 ? dangerClose(a.x, a.y, W.radius) : null) : null;
  const col = dc ? 'rgba(255,90,80,0.95)' : th ? 'rgba(255,255,255,0.92)' : 'rgba(205,255,220,0.92)';
  ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = 1.5 * u;
  const g = 9 * u, L = 34 * u;
  ctx.beginPath(); ctx.moveTo(cx - L, cy); ctx.lineTo(cx - g, cy); ctx.moveTo(cx + g, cy); ctx.lineTo(cx + L, cy); ctx.moveTo(cx, cy - L); ctx.lineTo(cx, cy - g); ctx.moveTo(cx, cy + g); ctx.lineTo(cx, cy + L); ctx.stroke();
  ctx.fillRect(cx - u, cy - u, 2 * u, 2 * u);
  ctx.lineWidth = u; ctx.beginPath(); for (let i = -3; i <= 3; i++) if (i) { ctx.moveTo(cx + i * 8.5 * u + Math.sign(i) * 7 * u, cy - 3 * u); ctx.lineTo(cx + i * 8.5 * u + Math.sign(i) * 7 * u, cy + 3 * u); } ctx.stroke();
  if (M.stats.hits > HM.hits || M.stats.kills > HM.kills) { HM.k = M.stats.kills > HM.kills ? 1 : 0; HM.t = now; } HM.hits = M.stats.hits; HM.kills = M.stats.kills;
  if (now - HM.t < 0.45 && HM.t) { // סימון פגיעה: איקס שנפתח סביב הכוונת
    const k = (now - HM.t) / 0.45, r0 = (12 + k * 7) * u, r1 = r0 + 9 * u; ctx.globalAlpha = 1 - k * k; ctx.strokeStyle = HM.k ? '#ff5a4f' : '#fff'; ctx.lineWidth = 2.4 * u; ctx.beginPath(); for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { ctx.moveTo(cx + a * r0 * 0.7, cy + b * r0 * 0.7); ctx.lineTo(cx + a * r1 * 0.7, cy + b * r1 * 0.7); } ctx.stroke(); ctx.globalAlpha = 1; ctx.strokeStyle = col;
  }
  brackets(cx, cy, 64 * u, 46 * u, 12 * u, col, 1.2);
  if (W && W.auto) { const r = W.spread * (1 + 1.6 * (M.heat || 0)) * upv('stab') * (drone.altF < 0.85 ? 1.3 : 1) * sc; if (r > 4 * u) { ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.setLineDash([2 * u, 3 * u]); ctx.lineWidth = u; ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.stroke(); ctx.setLineDash([]); } }
  else if (W && W.radius * sc > 6 * u) { ctx.strokeStyle = dc ? 'rgba(255,90,80,0.8)' : 'rgba(255,255,255,0.35)'; ctx.setLineDash([4 * u, 4 * u]); ctx.lineWidth = u; ctx.beginPath(); ctx.arc(cx, cy, W.radius * sc, 0, TAU); ctx.stroke(); ctx.setLineDash([]); }
  if (s && canTrack(s.w)) {
    const lc = lockCandidate();
    if (lc !== HM.lock) { HM.lock = lc; HM.lt = now; }
    if (lc) { const p = w2s(lc.x, lc.y), k = Math.max(0, 1 - (now - HM.lt) * 4), q = Math.max(9 * u, lc.r * sc * 1.9) * (1 + k * k * 1.8), a = k * 1.4; ctx.strokeStyle = '#ff5a4f'; ctx.lineWidth = 1.6 * u; ctx.beginPath(); for (let i = 0; i < 4; i++) ctx.lineTo(p.x + Math.cos(a + i * TAU / 4) * q, p.y + Math.sin(a + i * TAU / 4) * q); ctx.closePath(); ctx.stroke();
      ctx.setLineDash([5 * u, 7 * u]); ctx.lineDashOffset = -now * 26 * u; ctx.globalAlpha = 0.6; ctx.beginPath(); ctx.arc(p.x, p.y, q * 1.35, 0, TAU); ctx.stroke(); ctx.globalAlpha = 1; ctx.setLineDash([]); ctx.lineDashOffset = 0; tag('נעילה', p.x, p.y - q - 8 * u, '#ff5a4f', 10); }
  }
  /* סחיפה ברוח: איפה הרימון/הפצצה ינחתו בפועל */
  if (M.Df.assist > 0 && W && !W.auto && !W.track && !(s && canTrack(s.w) && lockCandidate())) {
    const d = windDrift({ W, w: s.w, T: W.flight * (drone.altF < 0.85 ? 1.4 : 1) });
    if (Math.hypot(d.x, d.y) * sc > 6 * u) {
      const p = w2s(a.x + d.x, a.y + d.y); ctx.strokeStyle = 'rgba(120,200,255,0.75)'; ctx.lineWidth = 1.2 * u; ctx.setLineDash([3 * u, 3 * u]);
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(p.x, p.y); ctx.stroke(); ctx.setLineDash([]);
      ctx.beginPath(); ctx.arc(p.x, p.y, 5 * u, 0, TAU); ctx.stroke(); tag('נחיתה', p.x, p.y + 13 * u, 'rgba(150,215,255,0.95)', 9);
    }
  }
  /* טלמטריה */
  const alt = Math.round(lerp(1800, 420, (drone.altF - 0.6) / 0.4));
  const dcol = th ? 'rgba(235,235,235,0.85)' : 'rgba(200,240,212,0.85)';
  tag(`x${zoomEff().toFixed(1)} · ${alt.toLocaleString('en-US')} מ׳ · ${th ? 'תרמי' : 'יום'}`, cx, cy - 58 * u, dcol, 10);
  const rng = dist(drone.x, drone.y, a.x, a.y);
  const ll = latLon(a.x, a.y), brg = (Math.round(Math.atan2(a.x - drone.x, -(a.y - drone.y)) * 180 / Math.PI) + 360) % 360;
  tag(`טווח ${(Math.hypot(rng, alt) / 1000).toFixed(2)} ק״מ · כיוון ${String(brg).padStart(3, '0')}° · ${ll}`, cx, cy + 58 * u, dcol, 10);
  tag(`${clockTxt()} · ${MTYPES[M.type].name.toUpperCase()} · ${drone.D.name}${drone.D.fiber ? ' (סיב)' : ''}`, cx, h - 14 * u, 'rgba(200,240,212,0.55)', 9);
  if (W) tag(`${W.name} · ${s.n}`, cx, cy + 74 * u, s.n > 0 ? dcol : '#ff5a4f', 10);
  /* מד עמידות */
  const bw = 120 * u, bx = cx - bw / 2, by = 48 * u, f = drone.hp / drone.mhp;
  { const n = 12, sw = bw / n, lo = f < 0.3 && Math.sin(now * 9) > 0; ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(bx - 3 * u, by - 2 * u, bw + 6 * u, 10 * u);
    for (let i = 0; i < n; i++) { const v = clamp(f * n - i, 0, 1); ctx.fillStyle = 'rgba(255,255,255,0.13)'; ctx.fillRect(bx + i * sw + u * 0.6, by, sw - 1.2 * u, 6 * u); if (v > 0) { ctx.fillStyle = lo ? '#ffb3ad' : f > 0.6 ? '#5ef59a' : f > 0.3 ? '#ffb347' : '#ff5a4f'; ctx.fillRect(bx + i * sw + u * 0.6, by, (sw - 1.2 * u) * v, 6 * u); } } }
  /* חץ רוח ותנאים */
  { const ws = Math.hypot(WIND.x, WIND.y), wx = bx + bw + 30 * u, wy0 = by + 3 * u, an = Math.atan2(WIND.y, WIND.x), strong = ws > 3;
    ctx.save(); ctx.translate(wx, wy0); ctx.rotate(an); ctx.strokeStyle = strong ? '#7cc8ff' : 'rgba(200,240,212,0.6)'; ctx.fillStyle = ctx.strokeStyle; ctx.lineWidth = 2 * u;
    ctx.beginPath(); ctx.moveTo(-9 * u, 0); ctx.lineTo(7 * u, 0); ctx.stroke(); ctx.beginPath(); ctx.moveTo(10 * u, 0); ctx.lineTo(4 * u, -4 * u); ctx.lineTo(4 * u, 4 * u); ctx.closePath(); ctx.fill(); ctx.restore();
    tag(`רוח ${Math.round(ws * 3)} קשר`, wx + 26 * u, wy0, strong ? '#7cc8ff' : 'rgba(200,240,212,0.7)', 9, 'left');
    if (M.mods.length) tag(M.mods.map(k => MODS[k].icon + ' ' + MODS[k].name).join(' · '), bx - 10 * u, wy0, '#ffb347', 9, 'right'); }
  /* אזהרות */
  let wy = cy - 92 * u;
  if (emiss.length) {
    const blink = 0.5 + 0.5 * Math.sin(now * 18);
    ctx.strokeStyle = `rgba(255,40,40,${0.35 + 0.5 * blink})`; ctx.lineWidth = 7 * u; ctx.strokeRect(3 * u, 3 * u, w - 6 * u, h - 6 * u);
    const tt = Math.max(0, Math.min(...emiss.map(m => m.T - m.t)));
    plate(`⚠ טיל באוויר — נוריות! ${tt.toFixed(1)}`, cx, wy, `rgba(255,${Math.round(70 + 60 * blink)},70,1)`, 16); wy -= 32 * u;
  }
  if (M.heard > 1 && !(M.alertCd > 0)) { const f = M.heard / 10; plate(`שומעים את הרחפן ${'▮'.repeat(Math.ceil(f * 6))}${'▯'.repeat(6 - Math.ceil(f * 6))}`, cx, wy, f > 0.6 ? '#ff5a4f' : '#ffb347', 13); wy -= 27 * u; }
  if (M.jam > 0.05) { plate(`⚡ שיבוש אלקטרוני ${Math.round(M.jam * 100)}%${jamLock() ? ' — אין נעילה' : ''}`, cx, wy, '#ff8a3d', 13); wy -= 27 * u; if (M.jamSrc) edgeArrow(M.jamSrc.x, M.jamSrc.y, '#ff8a3d', 'שיבוש'); }
  if (M.aaAlert > 0) { plate(drone.altF > 0.85 ? 'ירי נ״מ לעבר הרחפן!' : 'ירי נ״מ — מחוץ לטווח', cx, wy, '#ffb347', 13); wy -= 27 * u; }
  if (dc) plate(`קרוב ל${dc}!`, cx, cy + 92 * u, '#ff5a4f', 13);
  else if (M.rangeLim) plate('גבול טווח החיישן — הזיזו את מסלול הרחפן', cx, cy + 92 * u, '#ffb347', 12);
  if (M.type === 'recon' && !M.lock && !M.over) {
    const left = M.lostMax - M.lostT;
    plate(`אובדן מגע — ${left.toFixed(1)} שניות למציאת המטרה`, cx, wy, left < 5 ? '#ff5a4f' : '#ffb347', 15);
    if (M.lastSeen) edgeArrow(M.lastSeen.x, M.lastSeen.y, '#ffb347', 'נראתה לאחרונה');
  }
  if (M.tw && M.tw.intel && !M.over) edgeArrow(M.tw.intel.x, M.tw.intel.y, '#ffb347', M.tw.arrow || '');
  if (MIS[M.type].hud && !M.over) { const t = MIS[M.type].hud(); if (t) { plate(t, cx, wy, '#ffd166', 14); wy -= 27 * u; } }
  if (M.tw && M.tw.hud && !M.over) { const t = M.tw.hud(); if (t) { plate(t, cx, wy, '#ffd166', 14); wy -= 27 * u; } }
  if (M.twBanner) { const b = M.twBanner, al = Math.min(1, b.t * 1.5, (4.5 - b.t) * 4); ctx.globalAlpha = al; plate(b.text, cx, h * 0.3, '#ffd166', 20); ctx.globalAlpha = 1; }
  if (M.type === 'rescue' && M.phase === 'breach') plate(`הכוח בתוך הבניין — ${Math.max(0, M.breachT).toFixed(0)}`, cx, wy, '#5cc2ff', 14);
  if (M.type === 'recon' && M.finalT !== undefined && M.finalT > 0) plate(`חלון תקיפה: ${M.finalT.toFixed(0)} שניות`, cx, wy, '#ffd166', 14);
  if (M.endAt && !M.over && M.type === 'strike' && M.hvt && M.hvt.alive && !M.hvt.gone) plate(`בונוס מפקד: ${Math.max(0, M.endAt - M.t).toFixed(0)} שניות`, cx, wy, '#ffd166', 14);
}

/* ---------- מפה קטנה ---------- */
function drawMini() {
  const m = mctx, k = 240 / WORLD;
  m.setTransform(1, 0, 0, 1, 0, 0); m.drawImage(WD.mini, 0, 0);
  m.setTransform(k, 0, 0, k, 0, 0);
  const lw = 1 / k;
  m.lineWidth = 2 * lw; m.setLineDash([5 * lw, 5 * lw]); m.strokeStyle = 'rgba(94,245,154,0.4)';
  m.beginPath(); m.arc(drone.x, drone.y, drone.D.sensor, 0, TAU); m.stroke();
  m.strokeStyle = 'rgba(255,255,255,0.45)'; m.beginPath(); m.arc(drone.ocx, drone.ocy, drone.orbit, 0, TAU); m.stroke(); m.setLineDash([]);
  { const a = performance.now() / 1000 * 1.5, R0 = drone.D.sensor; for (let i = 0; i < 9; i++) { m.fillStyle = `rgba(94,245,154,${0.15 - i * 0.016})`; m.beginPath(); m.moveTo(drone.x, drone.y); m.arc(drone.x, drone.y, R0, a - (i + 1) * 0.07, a - i * 0.07); m.closePath(); m.fill(); } }
  const dot = (x, y, r, col) => { m.fillStyle = col; m.beginPath(); m.arc(x, y, r * lw, 0, TAU); m.fill(); };
  if (M.targets) for (const t of M.targets) if (t.intel && !(t.k === 'b' ? t.b.ruined : !t.alive)) { m.strokeStyle = '#ffb347'; m.lineWidth = 2 * lw; m.beginPath(); m.arc(t.intel.x, t.intel.y, t.intel.r, 0, TAU); m.stroke(); }
  if (M.type === 'rescue') for (const c of M.cands) dot(c.b.x + c.b.w / 2, c.b.y + c.b.h / 2, 4, c.state === 2 ? '#ff5a4f' : c.state === 1 ? '#7a8a80' : '#ffd166');
  for (const sq of squads) {
    if (sq.state === 'move') { m.strokeStyle = 'rgba(92,194,255,0.8)'; m.lineWidth = 2 * lw; m.beginPath(); const p0 = pathAt(sq, sq.prog); m.moveTo(p0.x, p0.y); for (let i = 1; i < sq.pts.length; i++) if (sq.cum[i] > sq.prog) m.lineTo(sq.pts[i].x, sq.pts[i].y); m.stroke(); }
    const L = squadLead(sq); if (L) dot(L.x, L.y, 4, '#5cc2ff');
  }
  if (M.lz) dot(M.lz.x, M.lz.y, 5, '#5ef59a');
  if (M.tw && M.tw.intel) { m.strokeStyle = '#ffb347'; m.lineWidth = 3 * lw; m.beginPath(); m.arc(M.tw.intel.x, M.tw.intel.y, M.tw.intel.r, 0, TAU); m.stroke(); }
  if (M.tw && M.tw.sq) { const L = squadLead(M.tw.sq); if (L) dot(L.x, L.y, 5, '#5cc2ff'); }
  for (const e of ents) if (e.alive && e.tag && !e.gone && !e.inside && e.marked) dot(e.x, e.y, 4.5, '#ffd166');
  if (M.hvt && M.hvt.alive && !M.hvt.gone) dot(M.hvt.x, M.hvt.y, 4, '#ffd166');
  if (M.type === 'recon') { if (M.lock) dot(M.tcar.x, M.tcar.y, 4, '#ffd166'); else if (M.lastSeen) dot(M.lastSeen.x, M.lastSeen.y, 4, '#ffb347'); }
  if (M.Df.assist > 0) for (const e of ents) if (e.alive && e.marked && e.side === 'enemy' && !e.inside && !e.gone && !e.hvt && e.role !== 'target' && !e.neutral) dot(e.x, e.y, 2.2, '#ff5a4f');
  if (M.areaC) { m.strokeStyle = 'rgba(255,180,70,0.8)'; m.lineWidth = 2 * lw; m.beginPath(); m.arc(M.areaC.x, M.areaC.y, M.areaC.r, 0, TAU); m.stroke(); }
  if (M.ship) dot(M.ship.x, M.ship.y, 6, '#5cc2ff');
  if (M.drones) { const o = M.drones[M.di ^ 1]; if (o) { dot(o.drone.x, o.drone.y, 4, '#ffffff'); m.strokeStyle = 'rgba(255,255,255,0.35)'; m.lineWidth = 1.5 * lw; m.beginPath(); m.arc(o.drone.ocx, o.drone.ocy, o.drone.orbit, 0, TAU); m.stroke(); } }
  const hw = cv.width / 2 / VX.sc, hh = cv.height / 2 / VX.sc, gj = gpsOn() ? 1 : 0, jx = gj * Math.sin(M.t * 1.7) * 40 + gj * gauss() * 8, jy = gj * Math.cos(M.t * 1.3) * 40 + gj * gauss() * 8;
  m.strokeStyle = '#5ef59a'; m.lineWidth = 2 * lw; m.strokeRect(VX.cx - hw + jx, VX.cy - hh + jy, hw * 2, hh * 2);
  if (drone.D.fiber && M.home) { m.strokeStyle = 'rgba(255,209,102,0.55)'; m.lineWidth = 2 * lw; m.setLineDash([3 * lw, 4 * lw]); m.beginPath(); m.arc(M.home.x, M.home.y, drone.D.leash, 0, TAU); m.stroke(); m.setLineDash([]); m.beginPath(); m.moveTo(M.home.x, M.home.y); m.lineTo(drone.x, drone.y); m.stroke(); }
  if (gj) { m.setTransform(1, 0, 0, 1, 0, 0); m.fillStyle = 'rgba(255,180,70,0.9)'; m.font = 'bold 22px system-ui'; m.textAlign = 'center'; m.fillText('GPS ✕', 120, 230); m.setTransform(k, 0, 0, k, 0, 0); }
  m.save(); m.translate(drone.x + jx, drone.y + jy); m.rotate(drone.heading); m.fillStyle = '#fff';
  m.beginPath(); m.moveTo(9 * lw, 0); m.lineTo(-6 * lw, -6 * lw); m.lineTo(-3 * lw, 0); m.lineTo(-6 * lw, 6 * lw); m.closePath(); m.fill(); m.restore();
}

