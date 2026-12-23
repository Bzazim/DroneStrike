'use strict';
/* DroneStrike — משימות נוספות ומבצע יומי. נטען מ־index.html לפי הסדר; כל הקבצים חולקים את אותו מרחב גלובלי. */
/* =====================================================================
   משימות נוספות (שלב 8): דפוסי חיים, הקש בגג, מנהרות, יורה ובורח, הברחה,
   רחפן שהופל, שני רחפנים, הישרדות, סירות נפץ ומתקן תת־קרקעי
   ===================================================================== */
Object.assign(MTYPES, {
  pol: { name: 'דפוסי חיים', icon: '👁', base: 950, desc: 'כמה חשודים מסתובבים בשכונה — רק אחד מהם המפקד. צפו, למדו את ההתנהגות שלהם, ופגעו רק בו.' },
  knock: { name: '״הקש בגג״', icon: '⌂', base: 900, desc: 'מחסן נשק בבית מגורים עם משפחה בפנים. ירי אזהרה, וידוא שהבית התפנה — ורק אז תקיפה.' },
  tunnels: { name: 'ציד מנהרות', icon: '⛏', base: 980, desc: 'פירי מנהרות מוסתרים באזור. חמושים מגיחים מהאדמה — אתרו את הפירים והשמידו אותם.' },
  scoot: { name: 'יורה ובורח', icon: '⇡', base: 1000, desc: 'משגר טילים מסתתר במבנה, יוצא לירות וחוזר. תפסו אותו בחוץ לפני שישגר שוב.' },
  smuggle: { name: 'הברחה בגבול', icon: '⛟', base: 940, desc: 'כמה משאיות עברו את המעבר, ובחלק מהן נשק. מי שעוצר בדרך ופוגש חמושים — הוא המבריח.' },
  downed: { name: 'רחפן שהופל', icon: '✈', base: 1050, desc: 'רחפן שלנו הופל. האויב רץ לקחת את השרידים — עצרו אותו ואבטחו את צוות האיסוף.' },
  dual: { name: 'שני רחפנים', icon: '⇄', base: 1100, desc: 'שתי קבוצות יעדים רחוקות זו מזו. מפעילים שני רחפנים ומחליפים ביניהם.' },
  survival: { name: 'הישרדות', icon: '∞', base: 500, desc: 'גלים בלי סוף על המוצב — כל גל קשה מהקודם. כמה תחזיקו?' },
  boats: { name: 'סירות נפץ', icon: '⛴', base: 1000, desc: 'סירות נפץ מהירות מסתערות על ספינה שלנו. זהו אותן בין סירות הדייגים ועצרו אותן.' },
  fortress: { name: 'מתקן תת־קרקעי', icon: '⛰', base: 1250, desc: 'מתקן בתוך ההר עם כמה כניסות — רק אחת אמיתית. מצאו אותה ופגעו בה בפצצה חודרת.' },
});
const twSpots = (c, r0, r1) => twSpot(c, r0, r1, true);
function wanderAI(c, R0) { // הליכה בין מבנים באזור, עם עצירות
  return (e, dt) => {
    if (e.gone) return true;
    if (e.pz > 0) { e.pz -= dt; if (chance(dt * 0.5)) e.ang += rnd(-1, 1); return true; }
    if (!e.wt) { const bs = WD.bNear(c.x + rnd(-R0, R0), c.y + rnd(-R0, R0), 40).filter(b => !b.ruined); e.wt = bs.length ? boundaryToward(pick(bs), e.x, e.y) : WD.freeSpot(c.x + rnd(-R0, R0), c.y + rnd(-R0, R0), 6); }
    if (walkTo(e, e.wt.x, e.wt.y, e.spd || 1.3, dt)) { e.wt = null; e.pz = rnd(5, 14); }
    return true;
  };
}
function followAI(L, k, armed) { // הולך אחרי מישהו במרחק קבוע
  return (e, dt) => {
    if (!L.alive || L.gone) { e.ai = null; e.st = e.side === 'civ' ? 'stand' : 'post'; e.t = 3; return false; }
    const a = L.ang + Math.PI + (k ? 0.5 : -0.5), tx = L.x + Math.cos(a) * 5.5, ty = L.y + Math.sin(a) * 5.5;
    if (dist(e.x, e.y, tx, ty) > 1) moveTo(e, tx, ty, dist(e.x, e.y, tx, ty) > 8 ? 2.6 : 1.5, dt); else e.ang = L.ang;
    return true;
  };
}

/* ----- דפוסי חיים ----- */
MIS.pol = {
  setup() {
    const c = WD.findArea(0.35, 1, 320); M.area = c; M.focus = c; M.areaC = { x: c.x, y: c.y, r: 170 };
    const n = 4 + (M.diff >= 2 ? 1 : 0), real = rint(0, n - 1), L = 'אבגדה'; M.sus = [];
    for (let i = 0; i < n; i++) {
      const p = WD.freeSpot(c.x + rnd(-110, 110), c.y + rnd(-110, 110), 10), isR = i === real;
      const e = mkP(isR ? 'enemy' : 'civ', 'suspect', p.x, p.y, { armed: false, passive: true, marked: true, tag: `חשוד ${L[i]}׳`, lbl: `חשוד ${L[i]}׳`, sus: true, real: isR, col: pick(CIV_COLS), spd: rnd(1.1, 1.4) });
      e.ai = wanderAI(c, 120); M.sus.push(e);
    }
    const R0 = M.sus[real], dec = shuffle(M.sus.filter(e => !e.real));
    for (let k = 0; k < 2; k++) { const g = mkP('enemy', 'guard', R0.x + rnd(-4, 4), R0.y + rnd(-4, 4), { passive: true, gun: 'pistol', lbl: 'גבר שהולך אחרי החשוד' }); g.ai = followAI(R0, k); }
    if (dec[0]) for (let k = 0; k < 2; k++) { const g = mkP('civ', 'civ', dec[0].x, dec[0].y, { lbl: 'גבר שהולך אחרי החשוד' }); g.ai = followAI(dec[0], k); }
    if (dec[1]) { const g = mkP('civ', 'civ', dec[1].x, dec[1].y, { lbl: 'גבר שהולך אחרי החשוד' }); g.ai = followAI(dec[1], 0); }
    placeAA(c.x, c.y, 220);
    M.timeLeft = (200 + M.diff * 10) * M.Df.time * upv('battery');
    M.calls = [rnd(35, 50), rnd(85, 105), rnd(140, 160)];
    M.objs = [{ id: 'id', text: 'זהו מי מבין החשודים הוא המפקד, וחסלו רק אותו' }, { id: 'inn', text: 'אל תפגעו בחשודים חפים מפשע' }];
    M.intro = `${n} חשודים מסומנים מסתובבים באזור — רק אחד מהם המפקד. צפו בהם, הקשיבו למודיעין, ותקפו רק כשאתם בטוחים.`;
    later(9, () => sop('לפי המודיעין, המפקד לא זז בלי שני שומרי ראש חמושים באקדחים — הם הולכים כמה מטרים מאחוריו. בזום x4 ומעלה רואים אקדח', 'sop', true));
  },
  update(dt) {
    while (M.calls.length && M.t >= M.calls[0]) {
      M.calls.shift(); const r = M.sus.find(e => e.real && e.alive); if (!r) break;
      hq('יירטנו עכשיו שיחת טלפון של המפקד! חפשו מי מהחשודים מחזיק טלפון ליד הראש', 'hq', true);
      r.spot = true; later(8, () => { r.spot = false; });
      const d = M.sus.filter(e => !e.real && e.alive); if (d.length && chance(0.45)) { const x = pick(d); later(rnd(0, 3), () => { x.spot = true; later(6, () => { x.spot = false; }); }); }
    }
  },
  onKill(e, src) {
    if (!e.sus || M.over) return;
    if (e.real) { setObj('id', { done: true }); if (M.sus.every(s => s.real || s.alive)) setObj('inn', { done: true }); M.hvtKilled = true; radio('אושר: זה היה המפקד', 'good', true); later(1.5, () => endMission(true)); }
    else if (src === 'player') { setObj('inn', { fail: true }); later(1, () => endMission(false, 'פגעתם בחשוד חף מפשע')); }
  },
};

/* ----- הקש בגג ----- */
MIS.knock = {
  setup() {
    let c = WD.findArea(0.4, 1, 320), H = null;
    for (let t = 0; t < 8 && !H; t++) { H = WD.bNear(c.x, c.y, 110).filter(b => !b.ruined && b.w * b.h >= 110 && b.w * b.h < 500).sort((a, b) => dist(a.x, a.y, c.x, c.y) - dist(b.x, b.y, c.x, c.y))[0]; if (!H) c = WD.findArea(0.25, 1, 320); }
    M.area = c; M.focus = c; M.H = H; H.tgt = true; H.tgtName = 'מחסן נשק בבית מגורים'; H.mhp = H.hp = 230 + M.diff * 25;
    const hc = { x: H.x + H.w / 2, y: H.y + H.h / 2 }; M.inH = [];
    for (let i = rint(4, 7); i > 0; i--) { const e = mkP('civ', 'civ', hc.x, hc.y, { stay: true, kid: chance(0.35), lbl: 'בני משפחה' }); enter(e, H, 1e9); e.x = rnd(H.x + 1, H.x + H.w - 1); e.y = rnd(H.y + 1, H.y + H.h - 1); M.inH.push(e); }
    for (let i = 0; i < 2; i++) { const e = mkP('enemy', 'guard', hc.x, hc.y, { stay: true }); enter(e, H, 1e9); M.inH.push(e); }
    for (let i = Math.round((2 + M.diff) * M.Df.en); i > 0; i--) { const q = twSpots(hc, 20, 70); mkP('enemy', 'rifle', q.x, q.y, { st: 'post' }); }
    placeAA(c.x, c.y, 220); placeSpotters(c.x, c.y, 150, [0, 0, 1, 1, 2][M.diff]);
    M.targets = [{ k: 'b', b: H, role: 'depot', x: hc.x, y: hc.y, alive: true, intel: { x: hc.x, y: hc.y, r: 26 } }];
    M.timeLeft = (170 + M.diff * 10) * M.Df.time * upv('battery');
    M.objs = [{ id: 'knock', text: 'ירו אזהרה ליד הבית (רימון או מקלע) — בלי להרוס אותו' }, { id: 'empty', text: 'ודאו שהמשפחה יצאה: סמנו את הבית לספירה' }, { id: 'kill', text: 'השמידו את הבית' }];
    M.intro = 'בבית שבעיגול מחסן נשק — וגם משפחה. ״הקישו בגג״: ירי אזהרה ליד הבית, חכו שייצאו (סמנו את הבית כדי לספור מי בפנים), ורק אז השמידו אותו.';
  },
  inside: () => ents.filter(e => e.alive && e.inside === M.H),
  onBlast(x, y, Rr, src) {
    const H = M.H; if (M.knocked || src !== 'player' || H.ruined || !circRect(x, y, Rr + 9, H)) return;
    M.knocked = true; setObj('knock', { done: true }); sop('האזהרה התקבלה — רואים תנועה בבית. חכו שייצאו', 'good', true);
    for (const e of M.inH) if (e.alive && e.inside === H && (e.side === 'civ' || chance(0.5))) later(rnd(3, 12), () => { if (!e.alive || e.inside !== H) return; e.stay = false; exitBuilding(e); fearFlee(e, H.x + H.w / 2, H.y + H.h / 2); });
    if (M.diff >= 2) later(rnd(18, 26), () => { if (M.over || H.ruined) return; const q = boundaryToward(H, H.x - 30, H.y - 30), e = mkP('enemy', 'rifle', q.x - 20, q.y - 20, { st: 'go', tx: q.x, ty: q.y, tb: H, inDur: 1e9, run: true }); sop('חמוש רץ חזרה לבית — כנראה לקחת נשק', 'warn'); });
  },
  onMarkB(b) {
    if (b !== M.H) return null;
    const ins = MIS.knock.inside(), civ = ins.filter(e => e.side === 'civ').length;
    if (!civ) setObj('empty', { done: true });
    sop(civ ? `בבית עדיין ${ins.length} אנשים — מהם ${civ} אזרחים` : ins.length ? `בבית נשארו ${ins.length} חמושים בלבד — אפשר לתקוף` : 'הבית ריק', civ ? 'warn' : 'good');
    return `בפנים: ${ins.length}${civ ? ` (${civ} אזרחים)` : ''}`;
  },
  onRuin(b) {
    if (b !== M.H || M.over) return; setObj('kill', { done: true });
    if (!M.inH.some(e => e.side === 'civ' && !e.alive)) { M.bonus.push({ text: 'הבית פונה לפני התקיפה', f: 0.3 }); setObj('empty', { done: true }); }
    later(2, () => endMission(true));
  },
};

/* ----- ציד מנהרות ----- */
MIS.tunnels = {
  setup() {
    const c = WD.findArea(0.1, 0.85, 320); M.area = c; M.focus = c; M.areaC = { x: c.x, y: c.y, r: 230 };
    const n = 3 + (M.diff >= 2 ? 1 : 0) + (M.diff >= 4 ? 1 : 0); M.targets = [];
    for (let i = 0; i < n; i++) {
      let p = null; for (let t = 0; t < 60 && !p; t++) { const q = WD.freeSpot(c.x + rnd(-200, 200), c.y + rnd(-200, 200), 15); if (dist(q.x, q.y, c.x, c.y) < 215 && M.targets.every(o => dist(o.x, o.y, q.x, q.y) > 70)) p = q; }
      if (!p) continue;
      const e = mkS('shaft', p.x, p.y, { obj: true, camo: chance(0.4 + M.diff * 0.1), vent: true }); e.idx = M.targets.length + 1; M.targets.push(e);
    }
    for (let i = Math.round(3 * M.Df.en); i > 0; i--) { const q = WD.freeSpot(c.x + rnd(-200, 200), c.y + rnd(-200, 200), 10); mkP('enemy', 'rifle', q.x, q.y, { st: 'post', patrol: WD.freeSpot(q.x + rnd(-20, 20), q.y + rnd(-20, 20), 4) }); }
    placeAA(c.x, c.y, 230); placeSpotters(c.x, c.y, 200, [0, 1, 1, 2, 2][M.diff]);
    M.nextPop = rnd(10, 16);
    M.timeLeft = (220 + n * 25) * M.Df.time * upv('battery');
    M.objs = [{ id: 'kill', text: `אתרו והשמידו את פירי המנהרות (0/${M.targets.length})` }];
    M.intro = 'פירי מנהרות מוסתרים בתוך העיגול. חמושים מגיחים מהם — עקבו אחריהם. בתרמי הפירים חמים (אוויר שיוצא מהם), וחלק מכוסים ברשת. כשמוצאים פיר — הוא מסומן, והורסים אותו (עדיף פצצה חודרת).';
  },
  update(dt) {
    M.nextPop -= dt;
    const alive = M.targets.filter(t => t.alive);
    if (M.nextPop <= 0 && alive.length) {
      M.nextPop = rnd(16, 26); const s = pick(alive), out = chance(0.65);
      if (out) { const q = WD.freeSpot(s.x + rnd(-40, 40), s.y + rnd(-40, 40), 6); mkP('enemy', 'rifle', s.x + 1.5, s.y + 1.5, { st: 'move', tx: q.x, ty: q.y, hx: q.x, hy: q.y }); }
      else { const q = WD.freeSpot(s.x + rnd(-50, 50), s.y + rnd(-50, 50), 8), e = mkP('enemy', 'rifle', q.x, q.y, { passive: true }); e.ai = (e, dt) => { if (e.gone) return true; if (!s.alive) { e.ai = null; return false; } if (walkTo(e, s.x, s.y, 1.6, dt)) e.gone = true; return true; }; }
      if (chance(0.5)) sop(out ? `תנועה ${dirName(Math.atan2(s.y - drone.y, s.x - drone.x))} לרחפן — מישהו הגיח מהאדמה` : 'מישהו הולך לכיוון שדה פתוח ונעלם… שווה לעקוב', 'sop');
    }
    for (const s of alive) if (chance(dt * 0.6)) parts.push({ k: 'smoke', c: 'l', hot: 1, x: s.x + gauss() * 0.5, y: s.y + gauss() * 0.5, vx: gauss() * 0.4, vy: gauss() * 0.4, r: 0.8, gr: 0.9, t: 0, life: 3, a: 0.12 });
    let left = 0;
    M.targets.forEach((t, i) => {
      if (!t.revealed && t.alive && zoomEff() >= 3 && inView(t.x, t.y, 0.12) && (!t.camo || thermal || zoomEff() >= 7)) { t.revealed = true; t.marked = true; t.intel = { x: t.x, y: t.y, r: 12 }; radio(`נמצא פיר מנהרה (${i + 1})! השמידו אותו`, 'good', true); SFX.lock(); }
      if (t.alive) left++;
    });
    const n = M.targets.length, o = obj('kill'), tx = `אתרו והשמידו את פירי המנהרות (${n - left}/${n})`; if (o.text !== tx) setObj('kill', { text: tx });
    if (!left) { setObj('kill', { done: true }); endMission(true); }
  },
};

/* ----- יורה ובורח ----- */
MIS.scoot = {
  setup() {
    const c = WD.findArea(0.05, 0.75, 320); M.area = c; M.focus = c; M.areaC = { x: c.x, y: c.y, r: 260 };
    const nT = M.diff >= 3 ? 2 : 1; M.tels = [];
    for (let i = 0; i < nT; i++) {
      const hn = (() => { for (let t = 0; t < 80; t++) { const k = WD.randNode(80), N = WD.nodes[k]; if (dist(N.x, N.y, c.x, c.y) < 230 && WD.bNear(N.x, N.y, 25).length) return k; } return WD.nodeNear(c.x, c.y); })();
      const v = mkV('enemy', 'tel', WD.nodes[hn].x, WD.nodes[hn].y, { st: 'park', hp: 160, mhp: 160, len: 12, wid: 3.2, r: 4.5, gone: true, vmax: 8, scoot: true, lbl: 'משגר טילים נייד' });
      M.tels.push({ v, hn, ph: 'hidden', t: rnd(8, 16) + i * 25 });
    }
    M.salvos = 0; M.maxSalvo = M.diff <= 1 ? 4 : 3;
    placeAA(c.x, c.y, 240); placeSpotters(c.x, c.y, 220, [0, 1, 1, 2, 2][M.diff]); if (M.diff >= 2 && M.zone !== 'gaza' && chance(0.4)) placeEW(c.x, c.y, 200);
    M.timeLeft = (260 + nT * 40) * M.Df.time * upv('battery');
    M.objs = [{ id: 'kill', text: `השמידו את המשגר${nT > 1 ? 'ים' : ''} (0/${nT})` }, { id: 'salvo', text: `שיגורים: 0/${M.maxSalvo}` }];
    M.intro = `משגר טילים מסתתר במבנה באזור, יוצא לנקודת שיגור, יורה וחוזר להסתתר. בתרמי המנוע חם כשהוא נוסע. כל שיגור מסמן את נקודת השיגור — תפסו אותו בחוץ לפני ${M.maxSalvo} שיגורים.`;
  },
  update(dt) {
    for (const T of M.tels) {
      const v = T.v; if (!v.alive) continue;
      if (T.ph === 'hidden') { T.t -= dt; if (T.t <= 0) MIS.scoot.out(T); }
      else if (T.ph === 'setup') { T.t -= dt; if (chance(dt * 4)) parts.push({ k: 'dust', x: v.x + gauss() * 3, y: v.y + gauss() * 3, vx: gauss(), vy: gauss(), r: 1.2, gr: 1, t: 0, life: 2, a: 0.25 }); if (T.t <= 0) MIS.scoot.fire(T); }
    }
    let left = M.tels.filter(T => T.v.alive).length, n = M.tels.length, kt = `השמידו את המשגר${n > 1 ? 'ים' : ''} (${n - left}/${n})`, st = `שיגורים: ${M.salvos}/${M.maxSalvo}`;
    if (obj('kill').text !== kt || obj('salvo').text !== st) { setObj('kill', { text: kt }); setObj('salvo', { text: st }); }
    if (!left) { setObj('kill', { done: true }); setObj('salvo', { done: true }); if (M.salvos <= 1) M.bonus.push({ text: 'נתפס לפני שהספיק לירות שוב', f: 0.25 }); endMission(true); }
    else if (M.salvos >= M.maxSalvo) { setObj('salvo', { fail: true }); endMission(false, 'המשגר שיגר יותר מדי טילים'); }
  },
  out(T) {
    const v = T.v, c = M.area; let ln = -1;
    for (let t = 0; t < 80; t++) { const k = WD.randNode(90), N = WD.nodes[k], d = dist(N.x, N.y, WD.nodes[T.hn].x, WD.nodes[T.hn].y); if (d > 140 && d < 320 && WD.dens(N.x, N.y) < 0.4 && dist(N.x, N.y, c.x, c.y) < 300) { ln = k; break; } }
    const r = ln >= 0 ? WD.route(T.hn, ln) : null; if (!r || r.length < 2) { T.t = 5; return; }
    v.gone = false; v.heat = 1; setRoute(v, r); v.st = 'drive'; T.ph = 'drive';
    if (M.diff <= 1) sop('תנועה של רכב כבד — אולי המשגר יצא ממסתור', 'sop');
    v.onEnd = () => { if (!v.alive) return; T.ph = 'setup'; T.t = rnd(12, 16); v.st = 'park'; };
  },
  fire(T) {
    const v = T.v; M.salvos++; T.shots = (T.shots || 0) + 1;
    for (let k = 0; k < 3; k++) later(k * 0.5, () => { if (!v.alive) return; flyers.push({ x: v.x, y: v.y, vx: rnd(-20, 20), vy: -50, t: 0 }); parts.push({ k: 'flash', x: v.x, y: v.y, r: 8, t: 0, life: 0.25 }); for (let i = 0; i < 10; i++) parts.push({ k: 'smoke', c: 'l', x: v.x + gauss() * 2, y: v.y + gauss() * 2, vx: gauss() * 5, vy: gauss() * 5, r: rnd(2, 4), gr: 2, t: 0, life: rnd(8, 14), a: 0.6 }); SFX.launch(); });
    const r = [55, 35, 20][Math.min(2, T.shots - 1)], a = rnd(TAU), o = rnd(0, r * 0.5); M.areaC = { x: v.x + Math.cos(a) * o, y: v.y + Math.sin(a) * o, r };
    radio(`שיגור טיל! (${M.salvos}/${M.maxSalvo}) — נקודת השיגור סומנה. המשגר חוזר למסתור!`, 'bad', true);
    const r2 = WD.route(WD.nodeNear(v.x, v.y), T.hn); if (!r2 || r2.length < 2) { v.gone = true; T.ph = 'hidden'; T.t = rnd(25, 40); return; }
    setRoute(v, r2); v.st = 'drive'; T.ph = 'back';
    v.onEnd = () => { if (!v.alive) return; v.gone = true; v.st = 'park'; T.ph = 'hidden'; T.t = rnd(25, 40); };
  },
};

/* ----- הברחה בגבול ----- */
MIS.smuggle = {
  setup() {
    const exits = WD.nodes.map((n, k) => k).filter(k => { const n = WD.nodes[k]; return n.comp && Math.min(n.x, n.y, WORLD - n.x, WORLD - n.y) < 130; });
    const cp = pick(exits), C = WD.nodes[cp]; M.cp = C;
    const n = 4 + Math.floor(M.diff / 2), k = M.diff >= 3 ? 2 : 1, smug = shuffle([...Array(n).keys()]).slice(0, k); M.trucks = []; M.smugN = k; M.escaped = 0;
    for (let i = 0; i < n; i++) {
      let dst = -1; for (let t = 0; t < 80; t++) { const q = WD.randNode(100), Q = WD.nodes[q], d = dist(Q.x, Q.y, C.x, C.y); if (d > 520 && d < 950) { dst = q; break; } }
      if (dst < 0) dst = WD.randNode(100);
      const full = WD.route(cp, dst); if (!full || full.length < 4) continue;
      const midRi = Math.floor(full.length * rnd(0.35, 0.6)), isS = smug.includes(i);
      const v = mkV(isS ? 'enemy' : 'civ', 'truck', 0, 0, { st: 'stop', stopT: 4 + i * 7, vmax: rnd(7.5, 9.5), passive: true, smug: isS, neutral: true, lbl: 'משאית', off: 2.6 });
      if (isS) v.hp = v.mhp = 170;
      setRoute(v, full); const p = roadPos(v); v.x = p.x; v.y = p.y; v.ang = p.ang; v.midRi = midRi;
      v.stopAt = x => { if (x.ri !== x.midRi || x.met) return false; x.met = true; x.st = 'stop'; x.stopT = rnd(12, 16); MIS.smuggle.meet(x); return true; };
      v.onEnd = () => { if (!v.alive || M.over) return; v.gone = true; v.alive = false; if (v.smug) { M.escaped++; radio('משאית הברחה הגיעה ליעד — הנשק הועבר!', 'bad', true); } };
      M.trucks.push(v);
    }
    M.smugN = M.trucks.filter(v => v.smug).length;
    M.area = C; M.focus = C; placeAA(WORLD / 2, WORLD / 2, 300);
    M.timeLeft = 330 * M.Df.time * upv('battery');
    M.objs = [{ id: 'kill', text: `השמידו את משאיות ההברחה (0/${M.smugN})` }, { id: 'civ', text: 'אל תפגעו במשאיות אזרחיות' }, { id: 'esc', text: 'אף משאית הברחה לא מגיעה ליעד' }];
    M.intro = `${M.trucks.length} משאיות עוברות במעבר, ובכל אחת נשק? לא — רק ב־${M.smugN}. כל משאית עוצרת פעם אחת בדרך: מי שפוגש אנשים חמושים, הוא המבריח. עקבו, סמנו את מי שנפגש איתן, ותקפו.`;
  },
  meet(v) {
    const bs = WD.bNear(v.x, v.y, 40).filter(b => !b.ruined), b = bs.length ? pick(bs) : null;
    for (let i = rint(2, 3); i > 0; i--) {
      const src = b ? boundaryToward(b, v.x + rnd(-5, 5), v.y + rnd(-5, 5)) : WD.freeSpot(v.x + rnd(-15, 15), v.y + rnd(-15, 15), 4);
      const e = mkP(v.smug ? 'enemy' : 'civ', 'contact', src.x, src.y, { cst: 0, armed: v.smug && (i > 1 || chance(0.6)), passive: true, car: v, home: b, tx: v.x + rnd(-3, 3), ty: v.y + rnd(-3, 3), lbl: v.smug ? undefined : 'סוחר שפורק סחורה' });
      const q = WD.freeSpot(e.tx, e.ty, 3); e.tx = q.x; e.ty = q.y; e.ai = (e, dt) => { updContact(e, dt); return true; };
    }
  },
  update() {
    const dead = M.trucks.filter(v => v.smug && !v.alive && !v.gone).length, tx = `השמידו את משאיות ההברחה (${dead}/${M.smugN})`;
    if (obj('kill').text !== tx) setObj('kill', { text: tx });
    if (M.trucks.some(v => !v.smug && !v.alive && !v.gone && v.killedBy === 'player')) setObj('civ', { fail: true });
    if (M.escaped) { setObj('esc', { fail: true }); return endMission(false, 'משאית הברחה הגיעה ליעד'); }
    if (dead >= M.smugN) { setObj('kill', { done: true }); setObj('esc', { done: true }); if (!obj('civ').fail) setObj('civ', { done: true }); endMission(true); }
  },
};

/* ----- רחפן שהופל ----- */
MIS.downed = {
  setup() {
    const c = WD.openSpot(...Object.values(WD.findArea(0.05, 0.7, 330)), 60, 8); M.area = c; M.focus = c;
    const w = { id: EID++, k: 's', side: 'obj', role: 'wreck', x: c.x, y: c.y, ang: rnd(TAU), hp: 110, mhp: 110, r: 3, alive: true, marked: true, tag: 'הרחפן שהופל', lbl: 'שרידי הרחפן' }; ents.push(w); M.wreck = w;
    MIS.downed.wave(4 + M.diff * 2, 160, 260);
    if (M.diff >= 2) later(rnd(20, 35), () => { if (!M.over) spawnTechnicalTo(c, 'טנדר חמוש בדרך לשרידים!'); });
    placeAA(c.x, c.y, 250);
    M.lz = WD.openSpot(c.x + rnd(-45, 45), c.y + rnd(-45, 45), 25, 10); M.capT = 0; M.phase = 'wait'; M.nextW = 30;
    M.timeLeft = 9999; M.holdWin = false;
    later(rnd(24, 32), () => MIS.downed.heliIn());
    M.objs = [{ id: 'cap', text: 'אל תתנו לאויב לקחת את השרידים' }, { id: 'rec', text: 'אבטחו את צוות האיסוף עד שהמסוק יאסוף אותו' }, { id: 'self', text: 'אפשרות אחרונה: להשמיד בעצמכם את השרידים (בלי בונוס)', opt: true }];
    M.intro = 'רחפן שלנו הופל, וחמושים רצים לקחת את השרידים. עצרו אותם. מסוק יביא צוות איסוף — שמרו עליו עד שיסיים. אם המצב אבוד, אפשר להשמיד את השרידים בעצמכם.';
  },
  wave(n, r0, r1) { const c = M.wreck, a0 = rnd(TAU); for (let i = 0; i < n; i++) { const a = a0 + gauss() * 1.2, q = WD.freeSpot(c.x + Math.cos(a) * rnd(r0, r1), c.y + Math.sin(a) * rnd(r0, r1), 10); mkP('enemy', i % 4 === 3 && M.diff >= 1 ? 'rpg' : 'rifle', q.x, q.y, { st: 'hunt', huntPt: { x: c.x, y: c.y } }); } },
  heliIn() {
    if (M.over) return; sop('המסוק בדרך עם צוות האיסוף', 'friend', true);
    spawnHeli(M.lz, () => {
      if (M.over) return; const sq = mkSquad([{ x: M.lz.x, y: M.lz.y }, { x: M.wreck.x + 3, y: M.wreck.y + 3 }], 4, 'נשר', 4); M.sq = sq; M.phase = 'go';
      sq.onArrive = () => { M.phase = 'work'; M.workT = 35 + M.diff * 5; sop('הצוות ליד השרידים — מפרקים רכיבים. שמרו עליהם!', 'friend', true); };
    });
  },
  update(dt) {
    const w = M.wreck;
    if (!w.alive) { setObj('self', { done: true }); M.bonus.push({ text: 'השרידים הושמדו לפני שנלקחו', f: -0.3 }); return endMission(true); }
    const en = ents.some(e => e.alive && !e.inside && e.side === 'enemy' && e.k === 'p' && dist(e.x, e.y, w.x, w.y) < 6), fr = FR.some(f => dist(f.x, f.y, w.x, w.y) < 18);
    if (en && !fr) { M.capT += dt; if (M.capT > 1 && !M.flags.capW) { M.flags.capW = true; hq('חמושים ליד השרידים! הם מנסים לקחת אותם!', 'bad', true); } } else M.capT = Math.max(0, M.capT - dt * 0.5);
    if (M.capT > 9) { setObj('cap', { fail: true }); return endMission(false, 'האויב לקח את שרידי הרחפן'); }
    M.nextW -= dt; if (M.nextW <= 0 && M.phase !== 'done') { M.nextW = rnd(25, 35); MIS.downed.wave(2 + Math.ceil(M.diff / 2), 200, 280); radio('עוד חוליה בדרך לשרידים', 'warn'); }
    if (M.sq && squadAlive(M.sq) === 0) { setObj('rec', { fail: true }); return endMission(false, 'צוות האיסוף הושמד'); }
    if (M.phase === 'work') { M.workT -= dt; if (M.workT <= 0) { M.phase = 'out'; sop('הרכיבים אצלנו — המסוק חוזר לאסוף', 'friend', true); spawnHeli(M.lz, () => { if (M.over) return; setObj('cap', { done: true }); setObj('rec', { done: true }); if (M.stats.friendDead === 0) M.bonus.push({ text: 'צוות האיסוף חזר שלם', f: 0.25 }); M.bonus.push({ text: 'הרכיבים הסודיים חולצו', f: 0.3 }); endMission(true); }); if (M.sq) setSquadPath(M.sq, [{ x: M.wreck.x, y: M.wreck.y }, { x: M.lz.x, y: M.lz.y }]); } }
  },
};
MIS.downed.hud = () => M.phase === 'work' ? `צוות האיסוף עובד: ${Math.ceil(M.workT)}` : M.capT > 0.5 ? `האויב לוקח את השרידים! ${Math.ceil(9 - M.capT)}` : null;

/* ----- שני רחפנים ----- */
MIS.dual = {
  setup() {
    const c1 = WD.findArea(0.15, 0.9, 260); let c2 = null; for (let t = 0; t < 60 && !c2; t++) { const q = WD.findArea(0.1, 0.9, 220); if (dist(q.x, q.y, c1.x, c1.y) > 600) c2 = q; } c2 = c2 || { x: WORLD - c1.x, y: WORLD - c1.y };
    M.area = c1; M.focus = c1; M.targets = []; const kinds = REGION_KINDS[M.zone].filter(k => DECOY_ROLES.includes(k) || k === 'launcher'); if (!kinds.length) kinds.push('launcher');
    for (const c of [c1, c2]) for (let i = 0; i < 2; i++) {
      let p = null; for (let t = 0; t < 40 && !p; t++) { const q = WD.openSpot(c.x + rnd(-120, 120), c.y + rnd(-120, 120), 20); if (M.targets.every(o => dist(o.x, o.y, q.x, q.y) > 60)) p = q; }
      if (!p) continue; const tg = mkS(pick(kinds), p.x, p.y, { obj: true }); tg.idx = M.targets.length + 1;
      const ir = 45 + M.diff * 8, a = rnd(TAU), o = rnd(0, ir * 0.7); tg.intel = { x: tg.x + Math.cos(a) * o, y: tg.y + Math.sin(a) * o, r: ir }; misIntel(tg); M.targets.push(tg);
      for (let k = Math.round((1 + M.diff * 0.6) * M.Df.en); k > 0; k--) { const q = WD.freeSpot(tg.x + rnd(-14, 14), tg.y + rnd(-14, 14), 5); mkP('enemy', 'rifle', q.x, q.y, { st: 'post' }); }
    }
    placeAA(c1.x, c1.y, 200); placeAA(c2.x, c2.y, 200);
    const D2 = DRONES.kite, d2 = { id: 'kite', D: D2, x: c2.x + D2.orbit, y: c2.y, ocx: c2.x, ocy: c2.y, ang: rnd(TAU), orbit: D2.orbit, speed: D2.speed * upv('engine'), mhp: Math.round(D2.hp * upv('armor')), hp: 0, flares: 2, flareT: 0, altF: 1, altHigh: false, heading: 0, down: false, stealth: D2.stealth, second: true };
    d2.hp = d2.mhp;
    M.drones = [null, { drone: d2, loadout: [{ w: 'grenade', n: 14, max: 14 }, { w: 'missile', n: 2, max: 2, free: true }], selW: 0 }]; M.di = 0;
    M.timeLeft = (260 + M.diff * 15) * M.Df.time * upv('battery');
    M.objs = M.targets.map((t, i) => ({ id: 't' + i, text: `${TNAME[t.role]} — יעד ${i + 1} (${i < 2 ? 'אזור א׳' : 'אזור ב׳'})` }));
    M.intro = 'שתי קבוצות יעדים רחוקות זו מזו. הרחפן שלכם חג מעל אזור א׳, ורחפן ״שחף״ נוסף (רימונים ושני טילים) מעל אזור ב׳. כפתור ״החלף רחפן״ (או X) עובר ביניהם.';
  },
  update() {
    const o = M.drones[M.di ^ 1]; if (o) updDrone(M.lastDt || 0.016, o.drone);
    M.targets.forEach((t, i) => {
      if (!t.revealed && t.alive && zoomEff() >= 2 && inView(t.x, t.y, 0.08)) { t.revealed = true; radio(`זוהה יעד ${i + 1}: ${TNAME[t.role]}`, 'good'); SFX.lock(); }
      if (!t.alive && !obj('t' + i).done) { setObj('t' + i, { done: true }); radio(`${TNAME[t.role]} הושמד!`, 'good'); }
    });
    if (M.targets.every(t => !t.alive)) endMission(true);
  },
};
function swapDrone() {
  if (!M || !M.drones || M.over) return;
  M.drones[M.di] = { drone, loadout, selW }; M.di ^= 1; ({ drone, loadout, selW } = M.drones[M.di]);
  cam.x = drone.ocx; cam.y = drone.ocy; cam.slew = null; staticT = 0.35;
  buildWeapRow(); $('flareN').textContent = drone.flares; setLbl('altBtn', drone.altHigh ? 'גובה: רב' : 'גובה: נמוך', drone.altHigh ? 'גובה רב' : 'גובה'); $('altBtn').classList.toggle('on', drone.altHigh);
  radio(`עברתם לרחפן ״${drone.D.name}״`, 'good'); SFX.click();
}

/* ----- הישרדות ----- */
MIS.survival = {
  setup() {
    MIS.defend.setup(); M.surv = true; M.holdWin = false; M.timeLeft = 99999; M.maxDead = 4;
    M.objs = [{ id: 'hold', text: 'החזיקו מעמד כמה שיותר גלים' }, { id: 'loss', text: `עד ${M.maxDead} הרוגים במוצב (0)` }];
    const best = (S.best && S.best.surv && S.best.surv[M.zone]) || 0;
    M.intro = `גלים בלי סוף על המוצב, כל גל קשה מהקודם. החזיקו לפחות 3 גלים כדי להצליח.${best ? ` השיא שלכם כאן: ${best} גלים.` : ''}`;
  },
  update(dt) {
    for (const m of M.post.mem) friendFire(m, dt);
    M.nextWave -= dt;
    if (M.nextWave <= 0) {
      M.wave++; M.nextWave = rnd(15, 21) * Math.max(0.55, 1 - M.wave * 0.035);
      const c = M.post, a = rnd(TAU), n = Math.round((3 + M.diff + Math.floor(M.wave / 2)) * Math.min(1.4, M.Df.en));
      for (let i = 0; i < n; i++) { const r = rnd(200, 260), b = a + gauss() * 0.35, q = WD.freeSpot(c.x + Math.cos(b) * r, c.y + Math.sin(b) * r, 10); mkP('enemy', i % 4 === 0 && M.wave > 1 ? 'rpg' : 'rifle', q.x, q.y, { st: 'hunt', huntPt: { x: c.x, y: c.y } }); }
      if (M.wave % 2 === 0) spawnTechnicalTo(c, 'טנדר חמוש בדרך למוצב!');
      if (M.wave % 3 === 0) spawnEDrones(1 + Math.floor(M.wave / 4), { x: c.x, y: c.y }, 'רחפני נפץ בדרך למוצב!');
      radio(`גל ${M.wave} מכיוון ${dirName(a)}!`, 'bad', true);
      if (M.wave > 1 && M.wave % 3 === 1) { M.post.mem.forEach(m => { if (m.alive) m.hp = Math.min(m.mhp, m.hp + 40); }); hq('תחמושת ותגבורת רפואית הגיעו למוצב', 'hq'); }
    }
    const dead = M.post.mem.filter(m => !m.alive).length, tx = `עד ${M.maxDead} הרוגים במוצב (${dead})`; if (obj('loss').text !== tx) setObj('loss', { text: tx });
    const ht = `החזיקו מעמד כמה שיותר גלים — גל ${M.wave}`; if (obj('hold').text !== ht) setObj('hold', { text: ht });
    if (dead > M.maxDead) {
      const w = Math.max(0, M.wave - 1); S.best = S.best || {}; S.best.surv = S.best.surv || {}; M.survBest = w > (S.best.surv[M.zone] || 0); S.best.surv[M.zone] = Math.max(S.best.surv[M.zone] || 0, w);
      if (w >= 3) { setObj('hold', { done: true }); M.bonus.push({ text: `שרדתם ${w} גלים`, f: 0.35 * (w - 1) }); }
      endMission(w >= 3, `המוצב נפל אחרי ${w} גלים`);
    }
  },
};
MIS.survival.hud = () => `גל ${M.wave} · הגל הבא בעוד ${Math.max(0, Math.ceil(M.nextWave))}`;

/* ----- סירות נפץ ----- */
MIS.boats = {
  setup() {
    if (!WD.sea) return MIS.strike.setup();
    let p = null; for (let t = 0; t < 60 && !p; t++) { const y = rnd(350, WORLD - 350), x = WD.coast(y) - rnd(110, 160); if (x > 120 && WD.isSea(x, y)) p = { x, y }; }
    p = p || { x: 150, y: WORLD / 2 };
    M.ship = { x: p.x, y: p.y, hp: 100, ang: -Math.PI / 2 + rnd(-0.3, 0.3) }; M.area = p; M.focus = { x: p.x + 60, y: p.y };
    M.wave = 0; M.waves = 3 + Math.floor(M.diff / 2); M.nextWave = 12;
    for (let i = 6 + M.diff; i > 0; i--) { const q = MIS.boats.seaPt(p, 60, 380); if (q) mkV('civ', 'fish', q.x, q.y, { st: 'boat', r: 2, len: 5, wid: 1.9, vmax: 3, ang: rnd(TAU), col: pick(['#d7d2c4', '#3c6c8c', '#b9493a', '#e2d7b0']), lbl: 'סירה', neutral: true }); }
    placeAA(WD.coast(p.y) + 120, p.y, 160);
    M.timeLeft = 9999; M.holdWin = false;
    M.objs = [{ id: 'kill', text: `עצרו את גלי סירות הנפץ (0/${M.waves})` }, { id: 'ship', text: 'הספינה שלנו שלמה (100%)' }, { id: 'fish', text: 'בונוס: בלי פגיעה בסירות דייגים', opt: true }];
    M.intro = 'ספינה שלנו עוגנת מול החוף. סירות נפץ מהירות יגיעו בגלים — הן שועטות ישר אל הספינה, בניגוד לסירות הדייגים האיטיות. עצרו אותן לפני שיפגעו.';
  },
  seaPt(c, r0, r1) { for (let t = 0; t < 60; t++) { const a = rnd(TAU), r = rnd(r0, r1), x = c.x + Math.cos(a) * r, y = c.y + Math.sin(a) * r; if (x > 20 && y > 20 && y < WORLD - 20 && WD.isSea(x, y) && WD.coast(y) - x > 25) return { x, y }; } return null; },
  update(dt) {
    if (!M.ship) return MIS.strike.update(dt);
    const S0 = M.ship;
    M.nextWave -= dt;
    if (M.nextWave <= 0 && M.wave < M.waves) {
      M.wave++; M.nextWave = rnd(26, 34);
      const n = Math.min(6, 2 + M.diff + Math.floor(M.wave / 2)), a0 = Math.PI + rnd(-0.9, 0.9);
      for (let i = 0; i < n; i++) { const a = a0 + gauss() * 0.4, r = rnd(380, 520); let x = clamp(S0.x + Math.cos(a) * r, 15, WD.coast(S0.y) - 40), y = clamp(S0.y + Math.sin(a) * r, 30, WORLD - 30); later(i * rnd(0.5, 1.5), () => { if (!M.over) mkV('enemy', 'boat', x, y, { st: 'boat', r: 2, len: 4.6, wid: 1.7, vmax: rnd(13, 17) * (1 + M.diff * 0.06), hp: 55, mhp: 55, zig: rnd(TAU), lbl: 'סירה', neutral: true, col: pick(['#d7d2c4', '#e2d7b0', '#9aa1a4']) }); }); }
      radio(`גל ${M.wave}: סירות מהירות מתקרבות ממערב!`, 'bad', true);
    }
    const boats = ents.filter(e => e.role === 'boat' && e.alive);
    const tx = `עצרו את גלי סירות הנפץ (${Math.max(0, M.wave - (boats.length ? 1 : 0))}/${M.waves})`; if (obj('kill').text !== tx) setObj('kill', { text: tx });
    if (ents.some(e => e.role === 'fish' && !e.alive && e.killedBy === 'player')) setObj('fish', { fail: true });
    if (S0.hp <= 0) { setObj('ship', { fail: true }); return endMission(false, 'הספינה נפגעה קשה'); }
    if (M.wave >= M.waves && !boats.length && M.nextWave < 25) { setObj('kill', { done: true }); setObj('ship', { done: true }); if (!obj('fish').fail) { setObj('fish', { done: true }); M.bonus.push({ text: 'בלי פגיעה בסירות דייגים', f: 0.15 }); } if (S0.hp >= 100) M.bonus.push({ text: 'הספינה לא נפגעה', f: 0.25 }); endMission(true); }
  },
};
MIS.boats.hud = () => M.ship ? `ספינה: ${Math.max(0, Math.round(M.ship.hp))}%` : null;
function updBoat(e, dt) {
  e.moving = true; e.heat = 1;
  if (e.role === 'boat' && M.ship) {
    e.zig += dt * 1.3; const a = Math.atan2(M.ship.y - e.y, M.ship.x - e.x) + Math.sin(e.zig) * 0.35; e.ang = angLerp(e.ang, a, dt * 4);
    e.x += Math.cos(e.ang) * e.vmax * dt; e.y += Math.sin(e.ang) * e.vmax * dt;
    if (chance(dt * 30)) parts.push({ k: 'smoke', c: 'l', x: e.x - Math.cos(e.ang) * 2.5, y: e.y - Math.sin(e.ang) * 2.5, vx: gauss(), vy: gauss(), r: 0.7, gr: 1.4, t: 0, life: 2.5, a: 0.5, wind: 0.2 });
    if (dist(e.x, e.y, M.ship.x, M.ship.y) < 10) { e.alive = false; e.gone = true; explode(e.x, e.y, 8, 260, { src: 'enemy', fx: 'vehicle' }); M.ship.hp -= 34; setObj('ship', { text: `הספינה שלנו שלמה (${Math.max(0, Math.round(M.ship.hp))}%)` }); hq('סירת נפץ פגעה בספינה!', 'bad', true); }
  } else { // סירת דייגים: שטה לאט בין נקודות
    if (!e.wp2 || dist(e.x, e.y, e.wp2.x, e.wp2.y) < 4) e.wp2 = MIS.boats.seaPt(e, 30, 120) || { x: e.x, y: e.y };
    const a = Math.atan2(e.wp2.y - e.y, e.wp2.x - e.x); e.ang = angLerp(e.ang, a, dt); e.x += Math.cos(e.ang) * e.vmax * dt; e.y += Math.sin(e.ang) * e.vmax * dt;
  }
}

/* ----- מתקן תת־קרקעי ----- */
MIS.fortress = {
  setup() {
    const c = WD.openSpot(...Object.values(WD.findArea(0, 0.25, 330)), 60, 12); M.area = c; M.focus = c; M.areaC = { x: c.x, y: c.y, r: 90 };
    const a0 = rnd(TAU), n = 3, ri = rint(0, n - 1), L = 'אבג'; M.portals = [];
    for (let i = 0; i < n; i++) { const a = a0 + i * 0.9, q = WD.openSpot(c.x + Math.cos(a) * 45, c.y + Math.sin(a) * 45, 8, 6); M.portals.push(mkS('portal', q.x, q.y, { ang: a + Math.PI, real: i === ri, marked: true, tag: `כניסה ${L[i]}׳`, lbl: `כניסה ${L[i]}׳`, hard: true, bunkerOnly: true, hp: 480 + M.diff * 40, mhp: 480 + M.diff * 40, r: 3.6 })); }
    M.real = M.portals[ri];
    placeAA(c.x, c.y, 200); for (let i = 1 + Math.floor(M.diff / 2); i > 0; i--) { const q = twSpots(c, 60, 140); mkS('hmg', q.x, q.y); }
    for (let i = Math.round((4 + M.diff) * M.Df.en); i > 0; i--) { const q = twSpots(c, 20, 90); mkP('enemy', 'rifle', q.x, q.y, { st: 'post' }); }
    if (M.zone !== 'gaza' && chance(0.5)) placeEW(c.x, c.y, 160);
    M.nextTruck = rnd(14, 22);
    M.timeLeft = (240 + M.diff * 15) * M.Df.time * upv('battery');
    M.objs = [{ id: 'real', text: 'מצאו את הכניסה האמיתית והשמידו אותה (פצצה חודרת או פצצה)' }, { id: 'once', text: 'בונוס: בלי לבזבז פצצות על כניסות דמה', opt: true }];
    M.intro = 'מתקן בתוך ההר עם שלוש כניסות — רק אחת אמיתית. רמזים: אוויר חם יוצא ממנה (תרמי), ומשאיות נכנסות אליה. רק פצצה חודרת או פצצה כבדה פוגעות בבטון.';
  },
  update(dt) {
    const R0 = M.real; if (R0.alive && chance(dt * 1.2)) parts.push({ k: 'smoke', c: 'l', hot: 1, x: R0.x + gauss(), y: R0.y + gauss(), vx: gauss() * 0.5, vy: gauss() * 0.5, r: 1, gr: 1.2, t: 0, life: 4, a: 0.14 });
    M.nextTruck -= dt;
    if (M.nextTruck <= 0 && R0.alive) {
      M.nextTruck = rnd(28, 40); let s = -1; for (let t = 0; t < 60; t++) { const k = WD.randNode(40), N = WD.nodes[k], d = dist(N.x, N.y, R0.x, R0.y); if (d > 300 && d < 520) { s = k; break; } }
      const r = s >= 0 ? WD.route(s, WD.nodeNear(R0.x, R0.y)) : null;
      if (r && r.length > 1) { const v = mkV('enemy', 'truck', 0, 0, { st: 'drive', passive: true, vmax: 9, off: 2.6, lbl: 'משאית' }); setRoute(v, r); const p = roadPos(v); v.x = p.x; v.y = p.y; v.ang = p.ang; v.onEnd = () => { v.st = 'portal'; }; }
    }
    for (const v of ents) if (v.st === 'portal' && v.alive && !v.gone) { if (moveTo(v, R0.x, R0.y, 4, dt) || dist(v.x, v.y, R0.x, R0.y) < 3) { v.gone = true; v.alive = false; if (onScreen(v.x, v.y, 0)) sop('משאית נכנסה לתוך ההר', 'sop'); } }
    if (!R0.alive && !M.over && !M.fdone) { M.fdone = true; setObj('real', { done: true }); if (M.portals.every(p => p.real || p.alive)) { setObj('once', { done: true }); M.bonus.push({ text: 'פגיעה ראשונה בכניסה הנכונה', f: 0.3 }); } hq('הכניסה הראשית קרסה — המתקן נאטם!', 'good', true); for (let i = 0; i < 5; i++) later(0.3 + i * 0.4, () => explode(R0.x + gauss() * 6, R0.y + gauss() * 6, 6, 80, { src: 'sec', bdmg: 0.3, fx: 'sec' })); later(3, () => endMission(true)); }
  },
  onKill(e) { if (e.role === 'portal' && !e.real && !M.over) sop(`${e.lbl} הייתה כניסת דמה — אין פיצוצים משניים`, 'warn', true); },
};

/* ----- מבצע יומי ----- */
const todayKey = () => new Date().toISOString().slice(0, 10);
function dailyCard() {
  const key = todayKey(), seed = [...key].reduce((a, c) => Math.imul(a ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261), r = mulberry32(seed);
  const open = ZORDER.filter(regionOpen), zone = open[Math.floor(r() * open.length)], types = REGION_TYPES[zone].filter(t => t !== 'survival'), type = types[Math.floor(r() * types.length)];
  const c = newCard(type, zone, r); c.daily = key; c.diff = 2; c.seed = seed; c.name = 'יומי ' + key.slice(5).split('-').reverse().join('.'); if (!c.mods.length) c.mods = rollMods(zone, type, r).slice(0, 1).concat([]); if (!c.mods.length) c.mods = ['wind'];
  return c;
}

