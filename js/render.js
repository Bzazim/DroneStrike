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
  gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,0.55)'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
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
function drawWorld(sc) {
  const th = thermal, w = cv.width, h = cv.height, night = M && M.tod === 'night', dusk = M && M.tod === 'dusk';
  const setW = () => ctx.setTransform(sc, 0, 0, sc, w / 2 - VX.cx * sc, h / 2 - VX.cy * sc);
  setW();
  const hw = w / 2 / sc, hh = h / 2 / sc, x0 = VX.cx - hw, x1 = VX.cx + hw, y0 = VX.cy - hh, y1 = VX.cy + hh;
  const inV = (x, y, m) => x > x0 - m && x < x1 + m && y > y0 - m && y < y1 + m;
  /* קרקע */
  ctx.fillStyle = th ? '#3a3a3a' : WD.baseDay; ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(th ? WD.gTh : WD.gDay, 0, 0, WORLD, WORLD);
  if (sc > 2) { ctx.save(); ctx.globalAlpha = th ? 0.06 : 0.11; ctx.scale(0.35, 0.35); ctx.fillStyle = POST.noise; ctx.fillRect(x0 / 0.35, y0 / 0.35, (x1 - x0) / 0.35, (y1 - y0) / 0.35); ctx.restore(); }
  /* כבישים */
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (th) {
    ctx.strokeStyle = '#4b4b4b'; ctx.lineWidth = 4.5; ctx.stroke(WD.pDirt);
    ctx.strokeStyle = '#6c6c6c'; ctx.lineWidth = 6.5; ctx.stroke(WD.pSmall);
    ctx.strokeStyle = '#7b7b7b'; ctx.lineWidth = 9.5; ctx.stroke(WD.pMain);
  } else {
    ctx.strokeStyle = '#9d8f75'; ctx.lineWidth = 4.5; ctx.stroke(WD.pDirt);
    ctx.strokeStyle = '#8c877b'; ctx.lineWidth = 7.8; ctx.stroke(WD.pSmall);
    ctx.strokeStyle = '#78756d'; ctx.lineWidth = 6.4; ctx.stroke(WD.pSmall);
    ctx.strokeStyle = '#8c877b'; ctx.lineWidth = 11.2; ctx.stroke(WD.pMain);
    ctx.strokeStyle = '#5e5c57'; ctx.lineWidth = 9.6; ctx.stroke(WD.pMain);
    if (sc > 3) { ctx.setLineDash([3, 4]); ctx.strokeStyle = 'rgba(235,230,205,0.45)'; ctx.lineWidth = 0.25; ctx.stroke(WD.pMain); ctx.setLineDash([]); }
  }
  ctx.strokeStyle = th ? '#5c5c5c' : '#958c7d'; ctx.lineWidth = 0.7; ctx.stroke(WD.pWalls);
  if (WD.portD) drawPort(th, sc);
  drawTracks(th, inV);
  /* סימני פיצוץ */
  for (const d of decals) {
    if (!inV(d.x, d.y, d.r * 1.4)) continue;
    const s = d.r * 1.35;
    ctx.globalAlpha = th ? 0.55 : 0.85; ctx.drawImage(d.crater && !th ? CRATER : SCORCH, d.x - s, d.y - s, s * 2, s * 2);
    if (th) { const heat = clamp(1 - d.t / 45, 0, 1); if (heat > 0.02) { ctx.globalAlpha = heat * 0.55; ctx.drawImage(GLOW, d.x - s * 0.8, d.y - s * 0.8, s * 1.6, s * 1.6); } }
  }
  ctx.globalAlpha = 1;
  if (M && M.post) { ctx.strokeStyle = th ? '#6a6a6a' : '#b3a07a'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(M.post.x, M.post.y, 7.5, 0.4, TAU - 0.4); ctx.stroke(); ctx.strokeStyle = th ? '#555' : '#8f7e5c'; ctx.lineWidth = 0.3; ctx.stroke(); }
  /* בניינים (אריחים גלויים בלבד) */
  const tx0 = clamp(Math.floor((x0 - 30) / TILE), 0, TN - 1), tx1 = clamp(Math.floor((x1 + 30) / TILE), 0, TN - 1);
  const ty0 = clamp(Math.floor((y0 - 30) / TILE), 0, TN - 1), ty1 = clamp(Math.floor((y1 + 30) / TILE), 0, TN - 1);
  const vis = []; for (let ty = ty0; ty <= ty1; ty++) for (let tx = tx0; tx <= tx1; tx++) vis.push(WD.tiles[ty * TN + tx]);
  if (!th) { ctx.fillStyle = night ? 'rgba(20,18,12,0.18)' : 'rgba(28,24,16,0.36)'; for (const T of vis) ctx.fill(T.psh); }
  for (const T of vis) if (T.hasRub) { ctx.fillStyle = th ? '#474747' : '#7a766c'; ctx.fill(T.prubB); ctx.fillStyle = th ? '#5f5f5f' : '#57534b'; ctx.fill(T.prub); }
  const BC = th ? TH_B : WD.bcol;
  for (let s = 0; s < 5; s++) { ctx.fillStyle = BC[s]; for (const T of vis) ctx.fill(T.pb[s]); }
  if (sc > 1.3) { ctx.strokeStyle = th ? 'rgba(0,0,0,0.3)' : 'rgba(50,45,35,0.5)'; ctx.lineWidth = Math.max(0.2, 0.9 / sc); for (const T of vis) ctx.stroke(T.pall); }
  if (!th) { ctx.fillStyle = 'rgba(28,24,16,0.33)'; for (const T of vis) ctx.fill(T.ptksh); }
  ctx.fillStyle = th ? '#7a7a7a' : '#cfd2d0'; for (const T of vis) ctx.fill(T.ptk);
  ctx.strokeStyle = th ? '#555' : '#8d9290'; ctx.lineWidth = 0.5; for (const T of vis) ctx.stroke(T.ptk);
  if (sc > 2.6) { ctx.fillStyle = th ? '#474747' : '#3b3a36'; for (const T of vis) ctx.fill(T.ptank); ctx.fillStyle = th ? '#505050' : '#4f5c68'; for (const T of vis) ctx.fill(T.psol); }
  /* מבנים, רכבים, גופות */
  for (const e of ents) {
    if (e.gone || e.inside || !inV(e.x, e.y, 9)) continue;
    if (e.k === 's') drawStatic(e, th);
    else if (e.k === 'v') drawVeh(e, th);
    else if (!e.alive) drawBody(e, th);
  }
  if (!th) drawPeople(sc, false, inV);
  /* עצים */
  if (!th) {
    if (sc > 1.3) { ctx.fillStyle = 'rgba(20,22,12,0.33)'; for (const T of vis) ctx.fill(T.ptsh); }
    ctx.fillStyle = WD.Z.tree; for (const T of vis) ctx.fill(T.pt);
    if (sc > 2) { ctx.fillStyle = 'rgba(135,155,95,0.22)'; for (const T of vis) ctx.fill(T.pthi); }
  } else { ctx.fillStyle = 'rgba(33,33,33,0.82)'; for (const T of vis) ctx.fill(T.pt); }
  if (th) {
    drawPeople(sc, true, inV);
    const lv = upv('thermal'); ctx.globalAlpha = lv >= 2 ? 0.5 : 0.2;
    for (const e of ents) { if (!e.alive || !e.inside || e.gone || !inV(e.x, e.y, 3)) continue; ctx.drawImage(GLOW, e.x - 2.6, e.y - 2.6, 5.2, 5.2); }
    ctx.globalAlpha = 1;
  }
  drawDeco(sc, th, inV);
  if (M && M.ship) drawShip(th);
  drawBirds(th, sc, inV);
  for (const hl of helis) drawHeli(hl, th);
  drawSmoke(th, inV);
  /* לילה/דמדומים/שחר במצלמת יום */
  if (!th && (night || dusk)) { ctx.setTransform(1, 0, 0, 1, 0, 0); darkOverlay(w, h, night ? 'rgba(2,6,10,0.86)' : 'rgba(30,18,40,0.36)', sc); setW(); drawLights(vis, night, inV); }
  if (M && M.illums && M.illums.length) for (const L of M.illums) { const f = Math.min(1, L.t / 4), s2 = 6; ctx.globalAlpha = f; ctx.drawImage(FIRE_HOT, L.x - s2 / 2, L.y - s2 / 2, s2, s2); ctx.globalAlpha = 1; }
  if (M && M.decoyD) { const D = M.decoyD; ctx.save(); ctx.translate(D.x, D.y); ctx.rotate(D.ang + Math.PI / 2); ctx.fillStyle = th ? '#eee' : '#2a2d26'; ctx.beginPath(); ctx.moveTo(1.8, 0); ctx.lineTo(-1.2, -1.6); ctx.lineTo(-0.6, 0); ctx.lineTo(-1.2, 1.6); ctx.closePath(); ctx.fill(); if (th) { ctx.globalAlpha = 0.7; ctx.drawImage(GLOW, -2, -2, 4, 4); ctx.globalAlpha = 1; } ctx.restore(); }
  if (!th && M && M.tod === 'dawn') { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = 'rgba(255,145,70,0.15)'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = 'rgba(40,25,40,0.12)'; ctx.fillRect(0, 0, w, h); setW(); }
  drawEmissive(sc, th, night || dusk, inV);
  if (M && !VX.snap) drawOverlays(sc);
}

/* שכבת חושך, עם ״חורים״ של אור מזיקוקי תאורה */
let DARKC = null;
function darkOverlay(w, h, col, sc) {
  const L = M && M.illums ? M.illums : [];
  if (!L.length) { ctx.fillStyle = col; ctx.fillRect(0, 0, w, h); return; }
  if (!DARKC || DARKC.width !== w || DARKC.height !== h) DARKC = mkCanvas(w, h);
  const g = DARKC.getContext('2d'); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, w, h); g.fillStyle = col; g.fillRect(0, 0, w, h);
  g.globalCompositeOperation = 'destination-out';
  for (const I of L) { const p = w2s(I.x, I.y), r = 135 * sc * Math.min(1, I.t / 5 + 0.3), gr = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, r); gr.addColorStop(0, 'rgba(0,0,0,0.95)'); gr.addColorStop(0.6, 'rgba(0,0,0,0.75)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.beginPath(); g.arc(p.x, p.y, r, 0, TAU); g.fill(); }
  ctx.drawImage(DARKC, 0, 0);
}
/* אורות בחושך: פנסי רחוב לאורך כבישים ראשיים, וחלונות מוארים */
const LAMP = sprite([[0, 'rgba(255,214,150,0.9)'], [0.3, 'rgba(255,190,110,0.35)'], [1, 'rgba(255,170,80,0)']], 64);
const hash = (a, b) => { let x = Math.imul(Math.round(a * 13) ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(Math.round(b * 7) + 0x632be5ab, 0xc2b2ae35); x ^= x >>> 15; return ((x >>> 0) % 1000) / 1000; };
function drawLights(vis, night, inV) {
  if (!WD.lamps) {
    WD.lamps = [];
    for (const e of WD.edges) { if (!e.main) continue; const A = WD.nodes[e.a], B = WD.nodes[e.b], L = dist(A.x, A.y, B.x, B.y), n = Math.floor(L / 42); for (let i = 0; i <= n; i++) { const t = n ? i / n : 0.5, dx = (B.x - A.x) / (L || 1), dy = (B.y - A.y) / (L || 1); WD.lamps.push({ x: A.x + (B.x - A.x) * t - dy * 6.5, y: A.y + (B.y - A.y) * t + dx * 6.5 }); } }
  }
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = night ? 0.5 : 0.22;
  for (const l of WD.lamps) if (inV(l.x, l.y, 12)) ctx.drawImage(LAMP, l.x - 10, l.y - 10, 20, 20);
  for (const T of vis) {
    if (!T.pwin) { T.pwin = new Path2D(); T.glow = []; for (const b of T.b) { if (b.ruined || hash(b.x, b.y) > 0.38) continue; const k = hash(b.y, b.x); T.pwin.rect(b.x + b.w * (0.2 + k * 0.5), b.y - 0.15, 1, 0.5); T.pwin.rect(b.x + b.w + -0.35, b.y + b.h * (0.25 + k * 0.4), 0.5, 1); T.glow.push(b); } }
    ctx.globalAlpha = night ? 0.18 : 0.08;
    for (const b of T.glow) { if (b.ruined) continue; const r = Math.max(b.w, b.h) * 0.9; ctx.drawImage(LAMP, b.x + b.w / 2 - r, b.y + b.h / 2 - r, r * 2, r * 2); }
  }
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = night ? 0.85 : 0.45; ctx.fillStyle = 'rgb(255,205,130)';
  for (const T of vis) ctx.fill(T.pwin);
  ctx.globalAlpha = 1;
}
function drawPeople(sc, th, inV) {
  const minR = 1.3 * DPR / sc;
  for (const e of ents) {
    if (e.k !== 'p' || !e.alive || e.inside || e.gone || !inV(e.x, e.y, 3)) continue;
    const r = Math.max(e.r, minR);
    if (th) { ctx.globalAlpha = 0.5; ctx.drawImage(GLOW, e.x - r * 2.4, e.y - r * 2.4, r * 4.8, r * 4.8); ctx.globalAlpha = 1; }
    if (sc > 3.2) { drawFigure(e, th, sc); continue; }
    if (th) {
      ctx.fillStyle = '#f7f7f7'; circle(e.x, e.y, r * 0.75);
      if (e.armed && sc > 4) drawGun(e, '#3c3c3c');
    } else {
      ctx.fillStyle = 'rgba(0,0,0,0.33)'; circle(e.x + 0.45, e.y + 0.55, r);
      if (e.armed && sc > 3) drawGun(e, '#121212');
      ctx.fillStyle = e.col; circle(e.x, e.y, r);
      if (sc > 3.5) { ctx.fillStyle = e.side === 'friend' ? '#3e4a2e' : 'rgba(25,20,15,0.85)'; circle(e.x + Math.cos(e.ang) * 0.12, e.y + Math.sin(e.ang) * 0.12, r * 0.45); }
    }
  }
}
/* דמות מלמעלה: כתפיים, ראש, ידיים ורגליים בהליכה, נשק ביד, וצל */
const SKIN = ['#c9a27e', '#b48660', '#8f6446', '#d7b08a'], HAIR = ['#1d1712', '#2b2018', '#3a2a1c', '#151515'], SCARF = ['#e8e2d6', '#3a3f55', '#5b2b2b', '#2d2d2d', '#7a6a55'];
function drawFigure(e, th, sc) {
  if (e.skin === undefined) { e.skin = pick(SKIN); e.hair = e.side === 'civ' && chance(0.35) ? pick(SCARF) : pick(HAIR); e.pants = pick(['#2b2f38', '#3c3a33', '#4a4238', '#222']); }
  const st = e.st, prone = st === 'prone', crouch = st === 'cower' || (st === 'fight' && e.side !== 'friend');
  const walk = e.moving && !prone ? Math.sin(e.wp || 0) : 0, run = e.run || st === 'flee';
  const col = th ? '#f2f2f2' : e.col, dark = th ? '#d0d0d0' : e.pants, headC = th ? '#ffffff' : e.side === 'friend' ? '#4b5a37' : e.hair;
  ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(e.ang); if (e.kid) ctx.scale(0.68, 0.68);
  if (prone) { // שוכב על הקרקע
    if (!th) { ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(0.3, 0.35, 1.25, 0.5, 0, 0, TAU); ctx.fill(); }
    ctx.fillStyle = dark; ctx.fillRect(-1.25, -0.32, 0.8, 0.26); ctx.fillRect(-1.25, 0.06, 0.8, 0.26);
    ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(-0.05, 0, 0.6, 0.42, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = th ? '#fff' : e.skin; ctx.beginPath(); ctx.arc(0.75, 0, 0.27, 0, TAU); ctx.fill();
    ctx.fillStyle = headC; ctx.beginPath(); ctx.arc(0.68, 0, 0.24, Math.PI * 0.5, Math.PI * 1.5); ctx.fill();
    ctx.restore(); return;
  }
  const k = crouch ? 0.82 : 1;
  if (!th) { ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.beginPath(); ctx.ellipse(0.35, 0.45, 0.45 * k, 0.72 * k, 0, 0, TAU); ctx.fill(); }
  const stride = (run ? 0.6 : 0.42) * walk;
  ctx.fillStyle = dark; // רגליים
  ctx.beginPath(); ctx.ellipse(stride, -0.24, 0.32, 0.17, 0, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.ellipse(-stride, 0.24, 0.32, 0.17, 0, 0, TAU); ctx.fill();
  if (e.armed && sc > 3) drawGunLocal(e, th);
  ctx.fillStyle = col; // גוף וכתפיים
  ctx.beginPath(); ctx.ellipse(0, 0, 0.34 * k, 0.72 * k, 0, 0, TAU); ctx.fill();
  if (e.side === 'friend' || (e.armed && e.side === 'enemy' && e.role !== 'contact')) { ctx.fillStyle = th ? '#bdbdbd' : e.side === 'friend' ? '#3f4a30' : 'rgba(0,0,0,0.28)'; ctx.fillRect(-0.24 * k, -0.4 * k, 0.48 * k, 0.8 * k); } // אפוד
  ctx.fillStyle = th ? '#fff' : e.skin; // ידיים
  if (e.armed && e.gun === 'pistol') { ctx.beginPath(); ctx.arc(0.68, 0.18, 0.13, 0, TAU); ctx.arc(-stride * 0.7, -0.68 * k, 0.13, 0, TAU); ctx.fill(); }
  else if (e.armed && (e.gun === 'rpg' || e.gun === 'manpads')) { ctx.beginPath(); ctx.arc(0.45, -0.38, 0.13, 0, TAU); ctx.arc(0.05, -0.62, 0.13, 0, TAU); ctx.fill(); }
  else if (e.armed) { ctx.beginPath(); ctx.arc(0.42, -0.42, 0.13, 0, TAU); ctx.arc(0.62, 0.12, 0.13, 0, TAU); ctx.fill(); }
  else if (st === 'panic' || st === 'cower') { ctx.beginPath(); ctx.arc(0.1, -0.48, 0.13, 0, TAU); ctx.arc(0.1, 0.48, 0.13, 0, TAU); ctx.fill(); } // ידיים על הראש
  else if (e.spot) { ctx.beginPath(); ctx.arc(0.18, -0.32, 0.13, 0, TAU); ctx.arc(stride * 0.7, 0.68 * k, 0.13, 0, TAU); ctx.fill(); ctx.fillStyle = th ? '#bbb' : '#101418'; ctx.fillRect(0.12, -0.5, 0.18, 0.12); ctx.fillStyle = th ? '#fff' : e.skin; } // יד עם טלפון ליד הראש
  else { ctx.beginPath(); ctx.arc(-stride * 0.7, -0.68 * k, 0.13, 0, TAU); ctx.arc(stride * 0.7, 0.68 * k, 0.13, 0, TAU); ctx.fill(); }
  ctx.fillStyle = th ? '#fff' : e.skin; ctx.beginPath(); ctx.arc(0.05, 0, 0.3, 0, TAU); ctx.fill(); // ראש
  ctx.fillStyle = headC; ctx.beginPath(); ctx.arc(-0.02, 0, 0.29, Math.PI * 0.45, Math.PI * 1.55); ctx.fill();
  if (e.side === 'friend') { ctx.beginPath(); ctx.arc(0.04, 0, 0.33, 0, TAU); ctx.fill(); } // קסדה
  ctx.restore();
}
function drawGunLocal(e, th) { // מבט מלמעלה; ‎+x = כיוון הפנים
  const g = e.gun || 'ak', blk = th ? '#3a3a3a' : '#151515', line = (w, c, x0, y0, x1, y1) => { ctx.lineWidth = w; ctx.strokeStyle = c; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); };
  ctx.lineCap = 'butt';
  if (g === 'ak') { // קלאצ׳ניקוב: קת ומגן ידיים מעץ, גוף מתכת, קנה
    const wood = th ? '#4a4a4a' : '#7a4f2a';
    line(0.2, wood, -0.45, -0.42, -0.05, -0.33);   // קת
    line(0.17, blk, -0.05, -0.33, 0.5, -0.21);     // גוף
    line(0.17, wood, 0.5, -0.21, 0.95, -0.11);     // מגן ידיים
    line(0.07, blk, 0.95, -0.11, 1.55, 0.02);      // קנה
    line(0.1, blk, 1.47, 0, 1.6, 0.03);            // מדכא להבה
  } else if (g === 'm4') { // רובה של כוחותינו: שחור עם כוונת
    line(0.18, blk, -0.4, -0.4, 1.0, -0.1); line(0.08, blk, 1.0, -0.1, 1.5, 0); line(0.12, th ? '#555' : '#2a2a2a', 0.2, -0.27, 0.55, -0.2);
  } else if (g === 'pistol') { // אקדח ביד מושטת
    line(0.13, blk, 0.62, 0.18, 1.02, 0.18);
  } else if (g === 'rpg') { // צינור על הכתף ורש קרב בחזית
    const tube = th ? '#5a5a5a' : '#4a5236';
    line(0.26, tube, -0.95, -0.45, 1.05, -0.45);
    ctx.fillStyle = th ? '#777' : '#3b3f2c'; ctx.beginPath(); ctx.moveTo(1.0, -0.62); ctx.lineTo(1.45, -0.62); ctx.lineTo(1.75, -0.45); ctx.lineTo(1.45, -0.28); ctx.lineTo(1.0, -0.28); ctx.closePath(); ctx.fill();
    line(0.12, blk, 0.2, -0.45, 0.25, -0.25); // ידית
  } else if (g === 'manpads') { // טיל כתף נגד מטוסים: צינור ארוך, יחידת שיגור וכוונת
    const tube = th ? '#5a5a5a' : '#5d6a3e';
    line(0.3, tube, -1.2, -0.45, 1.35, -0.45);
    line(0.34, th ? '#777' : '#333', 1.3, -0.45, 1.45, -0.45);
    ctx.fillStyle = th ? '#666' : '#2b2b2b'; ctx.fillRect(0.0, -0.75, 0.35, 0.22); // כוונת/אנטנה
    line(0.12, blk, 0.25, -0.45, 0.3, -0.22);
  }
  ctx.lineCap = 'round';
}
function drawGun(e, col) {
  const a = e.ang, big = e.role === 'rpg' || e.role === 'manpads';
  ctx.strokeStyle = col; ctx.lineWidth = big ? 0.45 : 0.28; ctx.lineCap = 'butt';
  const sx = e.x + Math.cos(a + 0.6) * 0.35, sy = e.y + Math.sin(a + 0.6) * 0.35, L = big ? 2.3 : 1.9;
  ctx.beginPath(); ctx.moveTo(sx - Math.cos(a) * (big ? 0.9 : 0.2), sy - Math.sin(a) * (big ? 0.9 : 0.2)); ctx.lineTo(sx + Math.cos(a) * L, sy + Math.sin(a) * L); ctx.stroke();
  ctx.lineCap = 'round';
}
function drawBody(e, th) {
  const fade = clamp(1 - e.deadT / 120, 0, 1);
  ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(e.ang);
  if (th) { ctx.fillStyle = `rgba(${Math.round(90 + 140 * fade)},${Math.round(90 + 140 * fade)},${Math.round(90 + 140 * fade)},0.85)`; ctx.fillRect(-1.1, -0.45, 2.2, 0.9); }
  else {
    ctx.fillStyle = 'rgba(45,30,22,0.3)'; ctx.beginPath(); ctx.ellipse(0.1, 0.2, 1.4, 0.9, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = e.pants || '#2b2f38'; ctx.fillRect(-1.25, -0.36, 0.8, 0.26); ctx.fillRect(-1.2, 0.12, 0.75, 0.26);
    ctx.fillStyle = e.col; ctx.beginPath(); ctx.ellipse(-0.05, 0, 0.6, 0.44, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = e.skin || '#b48660'; ctx.beginPath(); ctx.arc(0.75, 0.05, 0.27, 0, TAU); ctx.arc(0.25, 0.7, 0.13, 0, TAU); ctx.arc(0.3, -0.62, 0.13, 0, TAU); ctx.fill();
  }
  ctx.restore();
}
function drawVeh(e, th) {
  if (e.role === 'tel') { drawStatic(e, th); return; }
  if (e.role === 'boat' || e.role === 'fish') { drawBoat(e, th); return; }
  const L = e.len, W = e.wid;
  if (!th && e.alive) { ctx.save(); ctx.translate(e.x + 0.55, e.y + 0.7); ctx.rotate(e.ang); ctx.fillStyle = 'rgba(0,0,0,0.38)'; ctx.fillRect(-L / 2, -W / 2, L, W); ctx.restore(); }
  ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(e.ang);
  if (!e.alive) {
    const heat = clamp(e.burn / 20, 0, 1);
    ctx.fillStyle = th ? `rgb(${Math.round(80 + 170 * heat)},${Math.round(80 + 170 * heat)},${Math.round(80 + 170 * heat)})` : '#1d1b19';
    ctx.fillRect(-L / 2, -W / 2, L, W); ctx.fillStyle = th ? '#555' : '#2c2926'; ctx.fillRect(-L / 2 + 1, -W / 2 + 0.4, L - 2, W - 0.8);
    ctx.restore(); return;
  }
  if (th) {
    const hot = e.heat;
    ctx.fillStyle = `rgb(${Math.round(85 + 60 * hot)},${Math.round(85 + 60 * hot)},${Math.round(85 + 60 * hot)})`; ctx.fillRect(-L / 2, -W / 2, L, W);
    ctx.globalAlpha = 0.35 + 0.6 * hot; ctx.drawImage(GLOW, L / 2 - 2.6, -1.8, 3.6, 3.6); ctx.globalAlpha = 1;
    ctx.fillStyle = '#3e3e3e'; ctx.fillRect(L / 2 - 1.8, -W / 2 + 0.3, 0.7, W - 0.6);
    if (e.role === 'technical') { ctx.fillStyle = '#9a9a9a'; ctx.fillRect(-L / 2 + 0.3, -W / 2 + 0.3, L * 0.45, W - 0.6); }
  } else {
    ctx.fillStyle = e.col; ctx.fillRect(-L / 2, -W / 2, L, W);
    if (e.role === 'technical') {
      ctx.fillStyle = '#7b7460'; ctx.fillRect(-L / 2 + 0.25, -W / 2 + 0.25, L * 0.45, W - 0.5);
      ctx.fillStyle = '#1b1b1b'; ctx.beginPath(); ctx.arc(-0.9, 0, 0.5, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#151515'; ctx.lineWidth = 0.25; ctx.beginPath(); ctx.moveTo(-0.9, 0); ctx.lineTo(1.3, 0); ctx.stroke();
    } else if (e.role === 'truck') { // משאית: תא נהג וארגז מכוסה ברזנט
      ctx.fillStyle = '#5f6150'; ctx.fillRect(-L / 2, -W / 2, L - 2.1, W);
      ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 0.15; for (let x = -L / 2 + 0.9; x < L / 2 - 2.3; x += 1.1) { ctx.beginPath(); ctx.moveTo(x, -W / 2); ctx.lineTo(x, W / 2); ctx.stroke(); }
    } else if (e.role === 'ew') { // משאית שיבוש: ארגז ציוד, תורן ואנטנות
      ctx.fillStyle = '#4f5442'; ctx.fillRect(-L / 2 + 0.2, -W / 2 + 0.2, L - 2.4, W - 0.4);
      ctx.strokeStyle = '#1b1d17'; ctx.lineWidth = 0.18; ctx.beginPath(); ctx.arc(-0.6, 0, 0.9, 0, TAU); ctx.moveTo(-0.6, 0); ctx.lineTo(1.4, -0.9); ctx.moveTo(-2, -0.8); ctx.lineTo(-2, 0.8); ctx.stroke();
      ctx.fillStyle = '#c9cbc4'; ctx.beginPath(); ctx.arc(-0.6, 0, 0.55, 0, TAU); ctx.fill();
    } else if (e.role === 'amb') { // אמבולנס: לבן, מגן דוד אדום/צלב על הגג, ופנסים מהבהבים בנסיעה
      ctx.fillStyle = '#d9d7cf'; ctx.fillRect(-L / 2 + 0.3, -W / 2 + 0.25, L - 2.3, W - 0.5);
      ctx.fillStyle = '#c8202a'; ctx.fillRect(-0.9, -0.22, 1.8, 0.44); ctx.fillRect(-0.22, -0.9, 0.44, 1.8);
      ctx.fillRect(-L / 2 + 0.3, -W / 2 + 0.25, L - 2.3, 0.22); ctx.fillRect(-L / 2 + 0.3, W / 2 - 0.47, L - 2.3, 0.22);
      const bl = (e.st === 'drive' || (M && M.tod !== 'day')) && Math.sin(performance.now() / 90) > 0;
      ctx.fillStyle = bl ? '#4aa3ff' : '#20262b'; ctx.fillRect(L / 2 - 2.1, -W / 2 + 0.3, 0.3, W - 0.6);
    } else { ctx.fillStyle = 'rgba(255,255,255,0.13)'; ctx.fillRect(-L / 2 + 1.3, -W / 2 + 0.3, L - 3, W - 0.6); ctx.fillStyle = '#20262b'; ctx.fillRect(-L / 2 + 0.45, -W / 2 + 0.3, 0.5, W - 0.6); }
    ctx.fillStyle = '#20262b'; ctx.fillRect(L / 2 - 1.75, -W / 2 + 0.25, 0.75, W - 0.5);
  }
  ctx.restore();
}
function drawStatic(e, th) {
  if (e.role === 'edrone') { drawEDrone(e, th); return; }
  if (e.role === 'portal') { // כניסה למתקן בהר: מסגרת בטון ופתח כהה; האמיתית חמה בתרמי
    ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(e.ang);
    if (!th) { ctx.fillStyle = 'rgba(60,50,40,0.35)'; ctx.beginPath(); ctx.ellipse(-3, 0, 7, 6, 0, 0, TAU); ctx.fill(); }
    ctx.fillStyle = !e.alive ? (th ? '#777' : '#3a3530') : th ? '#7a7a7a' : '#b7b2a6'; ctx.fillRect(-1, -3.4, 3.2, 6.8);
    ctx.fillStyle = th ? (e.real && e.alive ? '#f4f4f4' : '#2e2e2e') : '#141210'; ctx.fillRect(0.6, -2.3, 1.8, 4.6);
    if (th && e.real && e.alive) { ctx.globalAlpha = 0.6; ctx.drawImage(GLOW, -2, -4, 8, 8); ctx.globalAlpha = 1; }
    if (!e.alive && !th) { ctx.fillStyle = '#6b655a'; for (let i = 0; i < 6; i++) ctx.fillRect(rnd(-1, 2.5), rnd(-3, 2.5), 1.2, 1); }
    ctx.restore(); return;
  }
  if (e.role === 'wreck') { // שרידי רחפן: גוף שבור, כנפיים ועשן
    ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(e.ang);
    ctx.fillStyle = !e.alive ? '#1d1b19' : th ? '#cfcfcf' : '#5b6066'; ctx.fillRect(-2.6, -0.5, 5, 1); ctx.fillRect(-0.4, -3.4, 0.9, 3); ctx.save(); ctx.rotate(0.5); ctx.fillRect(-0.3, 0.6, 0.8, 3); ctx.restore();
    ctx.fillStyle = th ? '#999' : '#3b3f44'; ctx.fillRect(-3.2, -1, 0.7, 2);
    ctx.restore();
    if (e.alive && chance(0.08)) parts.push({ k: 'smoke', c: 'd', hot: 1, x: e.x + gauss() * 0.5, y: e.y + gauss() * 0.5, vx: gauss() * 0.3, vy: gauss() * 0.3, r: 0.6, gr: 1, t: 0, life: 4, a: 0.35 });
    return;
  }
  if (e.camo && e.alive && !th) { // רשת הסוואה: מסתירה את מה שמתחת ביום
    ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(e.ang); const R0 = e.r * 1.9;
    ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.ellipse(0.5, 0.6, R0, R0 * 0.8, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = WD.Z.tree; ctx.globalAlpha = 0.92; ctx.beginPath(); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, rr = R0 * (0.75 + 0.25 * Math.sin(i * 2.7 + e.id)); ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr * 0.8); } ctx.closePath(); ctx.fill();
    ctx.globalAlpha = 0.35; ctx.strokeStyle = WD.bcol[1]; ctx.lineWidth = 0.15; for (let i = -3; i <= 3; i++) { ctx.beginPath(); ctx.moveTo(i * R0 / 3.5, -R0 * 0.8); ctx.lineTo(i * R0 / 3.5 + 0.8, R0 * 0.8); ctx.stroke(); }
    ctx.globalAlpha = 1; ctx.restore(); return;
  }
  ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(e.ang);
  const dead = !e.alive;
  if (e.decoy && th && !dead) { ctx.globalAlpha = 0.45; } // פיתיון: קר בתרמי
  switch (e.role) {
    case 'launcher':
      ctx.fillStyle = dead ? (th ? '#888' : '#1f1d1a') : th ? '#707070' : '#6c6a55'; ctx.fillRect(-2.4, -1.6, 4.8, 3.2);
      if (!dead) { ctx.fillStyle = th ? '#3a3a3a' : '#1c1c1a'; for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) ctx.fillRect(-1.9 + i * 1.05, -1.15 + j * 0.85, 0.6, 0.55); }
      break;
    case 'hmg':
      ctx.strokeStyle = dead ? (th ? '#777' : '#2a2724') : th ? '#7c7c7c' : '#a99b79'; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.arc(0, 0, 1.9, 0.5, TAU - 0.3); ctx.stroke();
      if (!dead) { ctx.strokeStyle = th ? '#c8c8c8' : '#161616'; ctx.lineWidth = 0.3; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(2.4, 0); ctx.stroke(); ctx.fillStyle = th ? '#bbb' : '#222'; circle(0, 0, 0.45); }
      break;
    case 'cache': case 'crates':
      ctx.fillStyle = dead ? (th ? '#999' : '#24211d') : th ? '#6c6c6c' : '#7a6a48';
      ctx.fillRect(-1.6, -1.1, 1.5, 1.1); ctx.fillRect(0.2, -1.2, 1.4, 1.2); ctx.fillRect(-1.0, 0.25, 1.6, 1.0);
      if (e.role === 'cache' && !dead) { ctx.fillStyle = th ? '#5a5a5a' : '#56653f'; ctx.fillRect(-2.1, -1.6, 4.2, 1.2); }
      break;
    case 'tel': // משגר טילים בליסטיים: משאית ארוכה עם טיל
      if (!th && !dead) { ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(-6 + 0.6, -1.6 + 0.8, 12, 3.2); }
      ctx.fillStyle = dead ? (th ? '#bbb' : '#1d1b19') : th ? '#7d7d7d' : '#4f5a3c'; ctx.fillRect(-6, -1.6, 12, 3.2);
      if (!dead) {
        ctx.fillStyle = th ? '#9a9a9a' : '#3f4930'; ctx.fillRect(4, -1.6, 2.2, 3.2);
        ctx.fillStyle = th ? '#c8c8c8' : '#d9dbd6'; ctx.fillRect(-5.6, -0.6, 9.4, 1.2);
        ctx.beginPath(); ctx.moveTo(3.8, -0.6); ctx.lineTo(4.8, 0); ctx.lineTo(3.8, 0.6); ctx.fill();
        if (th && !e.decoy) { ctx.globalAlpha = 0.7; ctx.drawImage(GLOW, 3.5, -2, 4, 4); ctx.globalAlpha = 1; }
      }
      break;
    case 'uav': // מסילת שיגור ורחפני תקיפה
      ctx.strokeStyle = dead ? (th ? '#999' : '#24211d') : th ? '#8a8a8a' : '#55534c'; ctx.lineWidth = 0.5; ctx.beginPath(); ctx.moveTo(-3, 0); ctx.lineTo(3.2, 0); ctx.stroke();
      if (!dead) { ctx.fillStyle = th ? '#b0b0b0' : '#6c6f68'; for (const [dx, dy] of [[0, 0], [-1.5, 2.2], [1.2, 2.4]]) { ctx.beginPath(); ctx.moveTo(dx + 1.1, dy); ctx.lineTo(dx - 0.8, dy - 1); ctx.lineTo(dx - 0.8, dy + 1); ctx.closePath(); ctx.fill(); } }
      break;
    case 'shaft':
      if (!th) { ctx.fillStyle = '#b5a787'; circle(2.6, 1.4, 2.2); }
      ctx.fillStyle = dead ? (th ? '#999' : '#1f1d1a') : th ? '#6a6a6a' : '#8a8578'; ctx.fillRect(-1.8, -1.5, 3.6, 3);
      ctx.fillStyle = th ? (dead ? '#ddd' : '#a5a5a5') : '#121212'; circle(0, 0, 0.95);
      break;
  }
  ctx.restore();
}
function drawPort(th, sc) {
  const P = WD.portD;
  ctx.fillStyle = th ? '#4e4e4e' : '#9a988f'; ctx.fill(P.quay);
  ctx.fillStyle = th ? '#3a3a3a' : '#3d4448'; ctx.fill(P.ships); ctx.fillStyle = th ? '#666' : '#d8d6cf'; ctx.fill(P.deck);
  for (const C of P.cont) { ctx.fillStyle = th ? '#585858' : C.c; ctx.fill(C.p); }
  if (sc > 1.2) for (const c of P.cranes) { // מנוף: רגליים וזרוע מעל המים
    if (!th) { ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(c.x - 30 + 3, c.y - 1 + 4, 42, 2); }
    ctx.fillStyle = th ? '#8a8a8a' : '#c79a2c'; ctx.fillRect(c.x - 30, c.y - 1, 42, 2); ctx.fillRect(c.x - 2, c.y - 5, 10, 1.2); ctx.fillRect(c.x - 2, c.y + 4, 10, 1.2);
    ctx.fillStyle = th ? '#666' : '#7a5d18'; ctx.fillRect(c.x + 4, c.y - 2, 4, 4);
  }
}
function drawBoat(e, th) {
  if (!e.alive) { ctx.fillStyle = th ? '#888' : '#2a2724'; ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(e.ang); ctx.fillRect(-e.len / 2, -e.wid / 2, e.len, e.wid); ctx.restore(); return; }
  ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(e.ang); const L = e.len, W = e.wid;
  if (!th && e.role === 'boat') { ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.beginPath(); ctx.moveTo(-L / 2, -W / 2); ctx.lineTo(-L / 2 - 7, -W * 1.6); ctx.lineTo(-L / 2 - 7, W * 1.6); ctx.lineTo(-L / 2, W / 2); ctx.fill(); }
  ctx.fillStyle = th ? (e.role === 'boat' ? '#d8d8d8' : '#8a8a8a') : e.col; ctx.beginPath(); ctx.moveTo(L / 2, 0); ctx.lineTo(L / 6, -W / 2); ctx.lineTo(-L / 2, -W / 2); ctx.lineTo(-L / 2, W / 2); ctx.lineTo(L / 6, W / 2); ctx.closePath(); ctx.fill();
  ctx.fillStyle = th ? '#555' : 'rgba(0,0,0,0.3)'; ctx.fillRect(-L / 2 + 0.4, -W / 4, L * 0.35, W / 2);
  if (th) { ctx.globalAlpha = e.role === 'boat' ? 0.8 : 0.4; ctx.drawImage(GLOW, -L / 2 - 1.5, -1.5, 3, 3); ctx.globalAlpha = 1; }
  ctx.restore();
}
function drawShip(th) { // ספינה של כוחותינו
  const s = M.ship; if (!s) return;
  ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.ang);
  if (!th) { ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.ellipse(1.5, 2, 24, 6, 0, 0, TAU); ctx.fill(); }
  ctx.fillStyle = th ? '#9a9a9a' : '#6f7880'; ctx.beginPath(); ctx.moveTo(24, 0); ctx.lineTo(14, -5); ctx.lineTo(-22, -5); ctx.lineTo(-22, 5); ctx.lineTo(14, 5); ctx.closePath(); ctx.fill();
  ctx.fillStyle = th ? '#c8c8c8' : '#9aa3aa'; ctx.fillRect(-8, -3, 12, 6); ctx.fillRect(-16, -2, 5, 4);
  ctx.fillStyle = th ? '#eee' : '#3c4248'; ctx.beginPath(); ctx.arc(13, 0, 1.4, 0, TAU); ctx.fill(); ctx.fillRect(13, -0.3, 4, 0.6);
  if (th) { ctx.globalAlpha = 0.5; ctx.drawImage(GLOW, -20, -4, 8, 8); ctx.globalAlpha = 1; }
  if (s.hp < 100) { ctx.globalAlpha = 0.8; ctx.fillStyle = '#1d1b19'; ctx.fillRect(-4, -5, 6, 3); ctx.globalAlpha = 1; if (chance(0.3)) parts.push({ k: 'smoke', c: 'd', hot: 1, x: s.x + gauss() * 3, y: s.y + gauss() * 2, vx: gauss(), vy: gauss(), r: 1.2, gr: 1.4, t: 0, life: 6, a: 0.5 }); }
  ctx.restore();
}
function drawEDrone(e, th) {
  if (!e.alive || e.delay > 0) return;
  ctx.save(); ctx.translate(e.x + 2.2, e.y + 2.8); ctx.rotate(e.ang); if (!th) { ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(-0.9, -0.9, 1.8, 1.8); } ctx.restore();
  ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(e.ang + Math.PI / 4);
  ctx.strokeStyle = th ? '#ddd' : '#22241f'; ctx.lineWidth = 0.28; ctx.beginPath(); ctx.moveTo(-1, -1); ctx.lineTo(1, 1); ctx.moveTo(-1, 1); ctx.lineTo(1, -1); ctx.stroke();
  ctx.fillStyle = th ? 'rgba(230,230,230,0.35)' : 'rgba(30,30,30,0.25)'; for (const [x, y] of [[-1, -1], [1, 1], [-1, 1], [1, -1]]) { ctx.beginPath(); ctx.arc(x, y, 0.55, 0, TAU); ctx.fill(); }
  ctx.fillStyle = th ? '#fff' : '#3d4235'; ctx.fillRect(-0.4, -0.4, 0.8, 0.8);
  if (th) { ctx.globalAlpha = 0.8; ctx.drawImage(GLOW, -1.5, -1.5, 3, 3); ctx.globalAlpha = 1; }
  else if (Math.sin(performance.now() / 120 + e.id) > 0) { ctx.fillStyle = '#ff3b30'; ctx.beginPath(); ctx.arc(0, 0, 0.22, 0, TAU); ctx.fill(); }
  ctx.restore();
}
function drawHeli(hl, th) {
  ctx.save(); ctx.translate(hl.x, hl.y); ctx.rotate(hl.ang);
  if (!th && hl.st !== 'land') { ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.ellipse(3, 4, 4, 1.4, 0, 0, TAU); ctx.fill(); }
  ctx.fillStyle = th ? '#bdbdbd' : '#3d4637'; ctx.beginPath(); ctx.ellipse(0, 0, 3.6, 1.4, 0, 0, TAU); ctx.fill();
  ctx.fillRect(-7.5, -0.35, 5, 0.7); ctx.fillRect(-7.8, -1.3, 0.6, 2.6);
  if (th) { ctx.globalAlpha = 0.8; ctx.drawImage(GLOW, -2.5, -2, 4, 4); ctx.globalAlpha = 1; }
  ctx.strokeStyle = th ? 'rgba(220,220,220,0.5)' : 'rgba(30,30,30,0.55)'; ctx.lineWidth = 0.35;
  for (let i = 0; i < 2; i++) { const a = hl.rot + i * Math.PI / 2; ctx.beginPath(); ctx.moveTo(Math.cos(a) * -6.5, Math.sin(a) * -6.5); ctx.lineTo(Math.cos(a) * 6.5, Math.sin(a) * 6.5); ctx.stroke(); }
  ctx.fillStyle = th ? 'rgba(220,220,220,0.08)' : 'rgba(40,40,40,0.08)'; circle(0, 0, 6.5);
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
  if (dark && !th) {
    ctx.globalAlpha = 0.85;
    for (const e of ents) { if (e.k !== 'v' || !e.alive || e.st !== 'drive' && e.st !== 'hunt' || !inV(e.x, e.y, 20)) continue; const c = Math.cos(e.ang), s = Math.sin(e.ang); ctx.drawImage(FIREG, e.x + c * (e.len / 2 + 3) - 3.5, e.y + s * (e.len / 2 + 3) - 3.5, 7, 7); }
    ctx.globalAlpha = 1;
  }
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
  ctx.globalAlpha = 0.22; ctx.fillStyle = POST.scan; ctx.fillRect(0, 0, w, h); ctx.globalAlpha = 1;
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
  brackets(cx, cy, 64 * u, 46 * u, 12 * u, col, 1.2);
  if (W && W.auto) { const r = W.spread * (1 + 1.6 * (M.heat || 0)) * upv('stab') * (drone.altF < 0.85 ? 1.3 : 1) * sc; if (r > 4 * u) { ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.setLineDash([2 * u, 3 * u]); ctx.lineWidth = u; ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.stroke(); ctx.setLineDash([]); } }
  else if (W && W.radius * sc > 6 * u) { ctx.strokeStyle = dc ? 'rgba(255,90,80,0.8)' : 'rgba(255,255,255,0.35)'; ctx.setLineDash([4 * u, 4 * u]); ctx.lineWidth = u; ctx.beginPath(); ctx.arc(cx, cy, W.radius * sc, 0, TAU); ctx.stroke(); ctx.setLineDash([]); }
  if (s && canTrack(s.w)) {
    const lc = lockCandidate();
    if (lc) { const p = w2s(lc.x, lc.y), q = Math.max(9 * u, lc.r * sc * 1.9); ctx.strokeStyle = '#ff5a4f'; ctx.lineWidth = 1.6 * u; ctx.beginPath(); ctx.moveTo(p.x, p.y - q); ctx.lineTo(p.x + q, p.y); ctx.lineTo(p.x, p.y + q); ctx.lineTo(p.x - q, p.y); ctx.closePath(); ctx.stroke(); tag('נעילה', p.x, p.y - q - 8 * u, '#ff5a4f', 10); }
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
  ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(bx - u, by - u, bw + 2 * u, 7 * u);
  ctx.fillStyle = f > 0.6 ? '#5ef59a' : f > 0.3 ? '#ffb347' : '#ff5a4f'; ctx.fillRect(bx, by, bw * f, 5 * u);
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
    tag(`⚠ טיל באוויר — נוריות! ${tt.toFixed(1)}`, cx, wy, `rgba(255,${Math.round(70 + 60 * blink)},70,1)`, 16); wy -= 22 * u;
  }
  if (M.heard > 1 && !(M.alertCd > 0)) { const f = M.heard / 10; tag(`שומעים את הרחפן ${'▮'.repeat(Math.ceil(f * 6))}${'▯'.repeat(6 - Math.ceil(f * 6))}`, cx, wy, f > 0.6 ? '#ff5a4f' : '#ffb347', 13); wy -= 20 * u; }
  if (M.jam > 0.05) { tag(`⚡ שיבוש אלקטרוני ${Math.round(M.jam * 100)}%${jamLock() ? ' — אין נעילה' : ''}`, cx, wy, '#ff8a3d', 13); wy -= 20 * u; if (M.jamSrc) edgeArrow(M.jamSrc.x, M.jamSrc.y, '#ff8a3d', 'שיבוש'); }
  if (M.aaAlert > 0) { tag(drone.altF > 0.85 ? 'ירי נ״מ לעבר הרחפן!' : 'ירי נ״מ — מחוץ לטווח', cx, wy, '#ffb347', 13); wy -= 20 * u; }
  if (dc) tag(`קרוב ל${dc}!`, cx, cy + 92 * u, '#ff5a4f', 13);
  else if (M.rangeLim) tag('גבול טווח החיישן — הזיזו את מסלול הרחפן', cx, cy + 92 * u, '#ffb347', 12);
  if (M.type === 'recon' && !M.lock && !M.over) {
    const left = M.lostMax - M.lostT;
    tag(`אובדן מגע — ${left.toFixed(1)} שניות למציאת המטרה`, cx, wy, left < 5 ? '#ff5a4f' : '#ffb347', 15);
    if (M.lastSeen) edgeArrow(M.lastSeen.x, M.lastSeen.y, '#ffb347', 'נראתה לאחרונה');
  }
  if (M.tw && M.tw.intel && !M.over) edgeArrow(M.tw.intel.x, M.tw.intel.y, '#ffb347', M.tw.arrow || '');
  if (MIS[M.type].hud && !M.over) { const t = MIS[M.type].hud(); if (t) { tag(t, cx, wy, '#ffd166', 14); wy -= 20 * u; } }
  if (M.tw && M.tw.hud && !M.over) { const t = M.tw.hud(); if (t) { tag(t, cx, wy, '#ffd166', 14); wy -= 20 * u; } }
  if (M.twBanner) { const b = M.twBanner, al = Math.min(1, b.t * 1.5, (4.5 - b.t) * 4); ctx.globalAlpha = al; tag(b.text, cx, h * 0.3, '#ffd166', 22); ctx.globalAlpha = 1; }
  if (M.type === 'rescue' && M.phase === 'breach') tag(`הכוח בתוך הבניין — ${Math.max(0, M.breachT).toFixed(0)}`, cx, wy, '#5cc2ff', 14);
  if (M.type === 'recon' && M.finalT !== undefined && M.finalT > 0) tag(`חלון תקיפה: ${M.finalT.toFixed(0)} שניות`, cx, wy, '#ffd166', 14);
  if (M.endAt && !M.over && M.type === 'strike' && M.hvt && M.hvt.alive && !M.hvt.gone) tag(`בונוס מפקד: ${Math.max(0, M.endAt - M.t).toFixed(0)} שניות`, cx, wy, '#ffd166', 14);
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

