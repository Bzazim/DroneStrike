'use strict';
/* DroneStrike — מחזור משימה: התחלה, סיום ולולאת העדכון. נטען מ־index.html לפי הסדר; כל הקבצים חולקים את אותו מרחב גלובלי. */
/* =====================================================================
   מחזור משימה
   ===================================================================== */
function resetWorldState() { flyers = []; ents = []; shots = []; emiss = []; rockets = []; parts = []; decals = []; tracers = []; squads = []; helis = []; timers = []; EID = 1; FR.length = 0; }
function startMission(card, diff, droneId, lo) {
  auInit();
  WD = genWorld(card.seed, card.zone);
  resetWorldState();
  const D = DRONES[droneId];
  M = { card, type: card.type, diff, Df: DIFFS[diff], zone: card.zone, tod: card.tod, t: 0, timeLeft: 0, total: 0, over: false, objs: [], bonus: [], flags: {},
    mods: (card.mods || []).slice(), ch: card.ch, stats: { civ: 0, ff: 0, kills: 0, friendDead: 0, hostDead: 0, used: {} } };
  M.civMul = (hasMod('rain') ? 0.5 : 1) * (hasMod('sand') ? 0.4 : 1) * (hasMod('fog') ? 0.8 : 1) * (hasMod('restrict') ? 1.5 : 1);
  M.visMul = hasMod('rain') ? 0.85 : hasMod('sand') ? 0.8 : 1;
  drone = { id: droneId, D, x: 0, y: 0, ocx: 0, ocy: 0, ang: rnd(TAU), orbit: D.orbit, speed: D.speed * upv('engine'), mhp: Math.round(D.hp * upv('armor')), hp: 0,
    flares: upv('flares') + perk('flares'), flareT: 0, altF: 1, altHigh: false, heading: 0, down: false, stealth: (D.stealth || 1) * (hasMod('fog') ? 0.8 : 1) };
  drone.hp = drone.mhp;
  loadout = lo.map(s => ({ w: s.w, n: s.n, max: s.n }));
  selW = 0; firing = false; fireCd = 0; orbitMode = false; paused = false; shake = 0; staticT = 0; flashT = 0; confirmAt = 0;
  thermal = card.tod === 'night' && upv('thermal') > 0;
  { const wa = rnd(TAU), ws = hasMod('wind') ? rnd(4.5, 6.5) : hasMod('sand') ? rnd(3.5, 5) : rnd(0.4, 2.2); WIND.x = Math.cos(wa) * ws; WIND.y = Math.sin(wa) * ws; }
  WX.drops = []; WX.lens = []; M.smokes = []; M.illums = []; M.decoyD = null; M.tracks = []; M.fires = []; initBirds();
  M.aaAcc = M.Df.acc * ZONES[M.zone].aaAcc;
  populateCommon();
  MIS[M.type].setup();
  if (!M.holdWin) M.timeLeft *= (hasMod('battery') ? 0.75 : 1) * (1 + 0.1 * perk('time'));
  M.total = M.timeLeft;
  if (M.ch) M.objs.push({ id: 'ch', text: '★ אתגר: ' + CHALLENGES[M.ch].text, opt: true });
  planTwist();
  const f = M.focus;
  drone.ocx = f.x; drone.ocy = f.y; drone.x = f.x + Math.cos(drone.ang) * D.orbit; drone.y = f.y + Math.sin(drone.ang) * D.orbit;
  cam.x = f.x; cam.y = f.y; cam.z = cam.zt = 2; cam.slew = null; M.home = { x: f.x, y: f.y };
  M.bda = (M.targets || []).slice(0, 5).map(t => ({ t, name: TNAME[t.role], before: snap(t.k === 'b' ? t.b.x + t.b.w / 2 : t.x, t.k === 'b' ? t.b.y + t.b.h / 2 : t.y) }));
  showHUD(); staticT = 0.9; flashT = 0.2;
  radio(`${ZONES[card.zone].name} — ${card.camp ? `שלב ${card.stage + 1}` : 'מבצע'} ׳${card.name}׳: ${M.intro}`, '', false);
  const aaN = ents.filter(e => e.alive && (e.aa || e.role === 'manpads')).length;
  radio(aaN ? `מודיעין: יש נ״מ באזור (${aaLabel(diff, card.zone)}). שימו לב להתרעות.` : 'אין איום נ״מ על הרחפן במשימה הזו', aaN ? 'warn' : 'good');
  if (M.tod === 'night' && !upv('thermal')) radio('משימת לילה בלי מצלמה תרמית — יהיה קשה לראות', 'warn');
  later(1.2, () => { if (!M.over) hq(`${rankOf(S.xp)}, כאן מגדלור. ${pick(['בהצלחה — אנחנו איתכם.', 'זמן אוויר יקר, אל תבזבזו אותו.', 'שמרו על האזרחים — כל העולם מסתכל.', 'זהו מצב אמת. תעבדו נקי.'])}`); });
  if (pressureLvl()) later(3.5, () => hq(pressureLvl() >= 2 ? 'הלחץ הבינלאומי חמור: אין אישור לפצצות ולתקיפות מטוס' : 'הלחץ הבינלאומי גבוה: אין אישור לתקיפות מטוס', 'warn'));
  if (M.mods.length) later(2.5, () => radio('תנאי משימה: ' + M.mods.map(k => MODS[k].name).join(' · ') + (hasMod('wind') ? ` — הרוח נושבת מ${dirName(Math.atan2(-WIND.y, -WIND.x))}` : ''), 'warn'));
  if (hasMod('fog')) later(5, () => radio('ערפל: בגובה רב כמעט לא רואים — רדו נמוך כדי לזהות', 'warn'));
  humStart();
}
function endMission(win, reason) {
  if (!M || M.over) return;
  M.over = true; M.win = win; M.reason = reason || ''; firing = false;
  if (M.tw && M.tw.end) M.tw.end(win);
  $('fireBtn').classList.remove('held');
  radio(win ? 'המשימה הושלמה!' : 'המשימה נכשלה: ' + reason, win ? 'good' : 'bad');
  hq(win ? (M.stats.civ ? 'המשימה הושלמה, אבל המחיר באזרחים יעלה לנו.' : pick(['עבודה טובה. חוזרים הביתה.', 'משימה הושלמה — כל הכבוד.', 'נקי ומדויק. כל הכבוד.'])) : pick(['לא הפעם. נתחקר ונחזור.', 'קיבלנו. מחזירים את הרחפן.']), win ? 'hq' : 'bad');
  say(win ? 'המשימה הושלמה' : 'המשימה נכשלה');
  if (win) SFX.win(); else SFX.fail();
  $('hud').classList.remove('crit'); endFx(win, reason);
  const m = M; setTimeout(() => { if (M !== m) return; humStop(); showDebrief(); }, 2600);
}

function updDrone(dt, dd) {
  const d = dd || drone; if (d.down) return;
  d.altF += clamp((d.altHigh ? 0.6 : 1) - d.altF, -dt * 0.14, dt * 0.14);
  if (M.type === 'recon' && M.lock && M.tcar.alive) { const k = 1 - Math.exp(-dt * 0.8); d.ocx += (M.tcar.x - d.ocx) * k; d.ocy += (M.tcar.y - d.ocy) * k; }
  if (M.manualT > 0) M.manualT -= dt;
  if (M.type === 'convoy' && !(M.manualT > 0)) { const v = M.convoy.find(v => v.alive && !v.gone); if (v) { const k = 1 - Math.exp(-dt * 0.7); d.ocx += (v.x - d.ocx) * k; d.ocy += (v.y - d.ocy) * k; } }
  leashClamp();
  d.ang += d.speed / d.orbit * dt;
  const px = d.ocx + Math.cos(d.ang) * d.orbit, py = d.ocy + Math.sin(d.ang) * d.orbit, dx = px - d.x, dy = py - d.y, L = Math.hypot(dx, dy);
  const v = d.speed * (L > d.orbit * 0.5 ? 1.7 : 1.15) * dt;
  if (L > 0.01) { const s = Math.min(L, v); d.x += dx / L * s; d.y += dy / L * s; d.heading = Math.atan2(dy, dx); }
  d.flareT -= dt;
}
function leashClamp() { // רחפן סיב: הכבל מגביל את המרחק מנקודת השיגור
  if (!drone || !drone.D.fiber || !M) return false; const L = drone.D.leash, d = dist(drone.ocx, drone.ocy, M.home.x, M.home.y);
  if (d <= L) return false; drone.ocx = M.home.x + (drone.ocx - M.home.x) / d * L; drone.ocy = M.home.y + (drone.ocy - M.home.y) / d * L; return true;
}
function setOrbit(x, y) {
  drone.ocx = clamp(x, 0, WORLD); drone.ocy = clamp(y, 0, WORLD); if (M) M.manualT = 15;
  if (leashClamp()) radio('הכבל לא מגיע רחוק יותר — הרחפן ייעצר בקצה', 'warn');
  orbitMode = false; $('orbitBtn').classList.remove('on'); $('banner').classList.add('hidden');
  radio('הרחפן בדרך למסלול החדש'); SFX.click();
}
function updCam(dt) {
  const sc = scaleNow(), kp = 380 * DPR / sc * dt;
  if (keys.ArrowLeft || keys.KeyA) { cam.x -= kp; cam.slew = null; }
  if (keys.ArrowRight || keys.KeyD) { cam.x += kp; cam.slew = null; }
  if (keys.ArrowUp || keys.KeyW) { cam.y -= kp; cam.slew = null; }
  if (keys.ArrowDown || keys.KeyS) { cam.y += kp; cam.slew = null; }
  if (keys.KeyQ || keys.Minus) cam.zt = clamp(cam.zt * Math.exp(-dt * 1.6), 1, maxZoom());
  if (keys.KeyE || keys.Equal) cam.zt = clamp(cam.zt * Math.exp(dt * 1.6), 1, maxZoom());
  if (cam.slew) { const k = 1 - Math.exp(-dt * 6); cam.x += (cam.slew.x - cam.x) * k; cam.y += (cam.slew.y - cam.y) * k; if (dist(cam.x, cam.y, cam.slew.x, cam.slew.y) < 0.4) cam.slew = null; }
  cam.z += (cam.zt - cam.z) * (1 - Math.exp(-dt * 9));
  if (drone && M) {
    const r = drone.D.sensor, d = dist(cam.x, cam.y, drone.x, drone.y);
    M.rangeLim = d > r - 2;
    if (d > r) { cam.x = drone.x + (cam.x - drone.x) / d * r; cam.y = drone.y + (cam.y - drone.y) / d * r; if (cam.slew) cam.slew = null; }
  }
  cam.x = clamp(cam.x, 0, WORLD); cam.y = clamp(cam.y, 0, WORLD);
  const t = performance.now() / 1000;
  const sm = (drone ? 1 + (1 - drone.altF) : 1) * (perk('steady') ? 0.6 : 1) * (M && M.shaky ? 3.2 : 1) * (M && M.jam ? 1 + M.jam * 2.5 : 1) * (hasMod('wind') || hasMod('sand') ? 1.4 : 1);
  sway.x = (Math.sin(t * 0.7) * 0.22 + Math.sin(t * 1.9 + 1) * 0.08 + (M && M.shaky ? Math.sin(t * 7.3) * 0.12 : 0)) * sm;
  sway.y = (Math.cos(t * 0.6) * 0.22 + Math.sin(t * 2.3) * 0.08 + (M && M.shaky ? Math.cos(t * 6.1) * 0.12 : 0)) * sm;
}
const maxZoom = () => upv('zoom');

function updEnts(dt) {
  FR.length = 0;
  for (const e of ents) if (e.alive && !e.inside && !e.gone && e.side === 'friend') FR.push(e);
  for (const e of ents) {
    if (!e.alive) {
      if (e.burn > 0) { e.burn -= dt; if (chance(dt * 6)) parts.push({ k: 'smoke', c: 'd', hot: 1, x: e.x + gauss(), y: e.y + gauss(), vx: gauss(), vy: gauss(), r: rnd(1, 2), gr: 1.7, t: 0, life: rnd(5, 10), a: 0.6, wind: 1.2 }); if (chance(dt * 8)) parts.push({ k: 'fireball', x: e.x + gauss() * 1.2, y: e.y + gauss() * 1.2, vx: gauss(), vy: gauss(), r: rnd(0.6, 1.3), gr: 0.5, t: 0, life: rnd(0.3, 0.7) }); }
      e.deadT = (e.deadT || 0) + dt; continue;
    }
    if (e.hitT > 0) e.hitT -= dt;
    if (e.k === 'p') {
      e.moving = false;
      if (e.inside) updInside(e, dt);
      else if (e.side === 'civ') updCiv(e, dt);
      else if (e.side === 'enemy') updEnemy(e, dt);
    } else if (e.k === 'v') updVeh(e, dt);
    else if (e.k === 's' && e.aa && M) updAA(e, dt);
    else if (e.role === 'edrone' && M) updEDrone(e, dt);
  }
}

function update(dt) {
  if (!M) { demoUpdate(dt); return; }
  if (paused) return;
  NQ.sim = true; M.t += dt; // הודעות מכאן הן אירועים בשטח; הודעות מלחיצה של השחקן מוצגות כשורה קטנה
  if (!M.over) {
    M.timeLeft -= dt;
    if (M.timeLeft <= 0) { M.timeLeft = 0; if (M.holdWin) { if (MIS[M.type].win) MIS[M.type].win(); endMission(true); } else if (M.endAt) endMission(true); else endMission(false, M.type === 'recon' ? 'הסוללה נגמרה' : 'נגמר הזמן'); }
  }
  fireCd -= dt;
  if (curW() && WEAPONS[curW().w].auto && (firing || M.burst > 0)) fire(true);
  M.heat = Math.max(0, (M.heat || 0) - dt * 0.9);
  M.lastDt = dt; updDrone(dt); updCam(dt);
  updEnts(dt);
  for (const sq of squads) updSquad(sq, dt);
  updShots(dt); updRockets(dt); updFlyers(dt); updEmiss(dt); updHelis(dt); updParts(dt);
  for (let i = timers.length - 1; i >= 0; i--) { if (i >= timers.length) continue; timers[i].t -= dt; if (timers[i].t <= 0) { const f = timers[i].fn; timers.splice(i, 1); f(); } }
  if (!M.over && MIS[M.type].update) MIS[M.type].update(dt);
  if (!M.over) { updTwist(dt); updSpotters(dt); updJam(dt); if (!M.holdWin && M.timeLeft < 30 && M.total > 60 && !M.flags.lowT) { M.flags.lowT = true; hq('נשארו 30 שניות!', 'warn', true); } }
  if (M.twBanner) { M.twBanner.t -= dt; if (M.twBanner.t <= 0) M.twBanner = null; }
  if (M.hurryCd > 0) M.hurryCd -= dt;
  if (M.laser && (!M.laser.alive || M.laser.inside || M.laser.gone || !inView(M.laser.x, M.laser.y, 0))) { M.laser = null; $('laserBtn').classList.remove('on'); radio('הסימון בלייזר אבד', 'warn'); }
  if (!M.over && M.type !== 'recon') checkAmmo(dt);
  if (upv('ai')) autoId(dt);
  staticT = Math.max(0, staticT - dt); flashT = Math.max(0, flashT - dt); shake *= Math.exp(-dt * 5);
  M.aaAlert = Math.max(0, (M.aaAlert || 0) - dt);
  for (const d of decals) d.t += dt;
  for (const b of WD.B) if (b.labelT > 0) b.labelT -= dt;
  updWeather(dt); updGear(dt); updTracks(dt); updFires(dt); updBirds(dt);
  if (M.slowT > 0) M.slowT -= dt / 0.3;
  hudTick(); NQ.sim = false;
}

/* ---------- מזג אוויר: טיפות, גרגרי חול וטיפות על העדשה (בקואורדינטות מסך) ---------- */
function updGear(dt) {
  for (let i = M.smokes.length - 1; i >= 0; i--) {
    const s = M.smokes[i]; s.t -= dt; s.r = Math.min(s.R, s.r + dt * 6) * (s.t < 6 ? Math.max(0.3, s.t / 6) : 1); s.x += WIND.x * dt * 0.35; s.y += WIND.y * dt * 0.35;
    if (chance(dt * 9)) { const a = rnd(TAU), r = rnd(0, s.r * 0.8); parts.push({ k: 'smoke', c: 'l', x: s.x + Math.cos(a) * r, y: s.y + Math.sin(a) * r, vx: gauss(), vy: gauss(), r: rnd(3, 5), gr: 1.2, t: 0, life: rnd(6, 10), a: 0.75, wind: 0.6 }); }
    if (s.t <= 0) M.smokes.splice(i, 1);
  }
  for (let i = M.illums.length - 1; i >= 0; i--) { const L = M.illums[i]; L.t -= dt; L.x += WIND.x * dt * 0.6; L.y += WIND.y * dt * 0.6; if (L.t <= 0) M.illums.splice(i, 1); }
  const D = M.decoyD; if (D) { D.t -= dt; D.ang += dt * 0.9; D.x = D.cx + Math.cos(D.ang) * 30; D.y = D.cy + Math.sin(D.ang) * 30; if (D.t <= 0) { M.decoyD = null; sop('הסוללה של רחפן הפיתיון נגמרה', 'warn'); } }
}
function updWeather(dt) {
  const rain = hasMod('rain'), sand = hasMod('sand'), w = cv.width, h = cv.height, D = WX.drops;
  if (!rain && !sand) { D.length = 0; WX.lens.length = 0; return; }
  const want = rain ? 170 : 110;
  while (D.length < want) D.push({ x: Math.random() * w, y: Math.random() * h, l: rnd(0.6, 1.4), s: rnd(0.7, 1.3) });
  const vx = rain ? WIND.x * 30 * DPR : WIND.x * 70 * DPR, vy = rain ? 950 * DPR : WIND.y * 70 * DPR;
  for (const d of D) {
    d.x += vx * d.s * dt; d.y += vy * d.s * dt;
    if (d.y > h + 40) { d.y = -40; d.x = Math.random() * w; } if (d.y < -40) d.y = h + 40;
    if (d.x > w + 40) d.x = -40; if (d.x < -40) d.x = w + 40;
  }
  if (rain) {
    if (chance(dt * 1.4) && WX.lens.length < 9) WX.lens.push({ x: Math.random() * w, y: Math.random() * h, r: rnd(10, 26) * DPR, t: 0, life: rnd(2.5, 5) });
    for (let i = WX.lens.length - 1; i >= 0; i--) { const L = WX.lens[i]; L.t += dt; L.y += dt * 6 * DPR; if (L.t > L.life) WX.lens.splice(i, 1); }
  }
}

/* ---------- מצב הדגמה ברקע התפריט ---------- */
let demo = null;
function demoInit() {
  const zone = pick(ZORDER);
  WD = genWorld((Math.random() * 2 ** 31) | 0, zone); resetWorldState(); M = null; drone = null;
  for (let i = 0; i < 16; i++) { const ed = WD.randEdge(0); if (!ed) break; const v = mkV('civ', 'car', 0, 0, { st: 'drive' }); placeOnEdge(v, ed, rnd(), 2.6); }
  for (let i = 0; i < 50; i++) { const ed = WD.randEdge(0.2); if (!ed) break; const p = mkP('civ', 'civ', 0, 0, { st: 'walk' }); placeOnEdge(p, ed, rnd(), (chance(.5) ? 1 : -1) * rnd(4.6, 6.2)); }
  const a = rnd(TAU); demo = { vx: Math.cos(a) * 9, vy: Math.sin(a) * 9, t: 0 };
  cam.x = WORLD / 2; cam.y = WORLD / 2; cam.z = cam.zt = 2.6; thermal = false;
}
function demoUpdate(dt) {
  if (!demo) return;
  demo.t += dt;
  cam.x += demo.vx * dt; cam.y += demo.vy * dt;
  if (cam.x < 250 || cam.x > WORLD - 250) demo.vx *= -1;
  if (cam.y < 250 || cam.y > WORLD - 250) demo.vy *= -1;
  if (demo.t > 9) { demo.t = 0; thermal = !thermal; }
  for (const e of ents) { if (!e.alive) continue; if (e.k === 'v') updVeh(e, dt); else if (e.inside) updInside(e, dt); else updCiv(e, dt); }
  updParts(dt);
  const t = performance.now() / 1000; sway.x = Math.sin(t * 0.7) * 0.2; sway.y = Math.cos(t * 0.6) * 0.2;
}

