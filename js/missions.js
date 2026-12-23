'use strict';
/* DroneStrike — סוגי המשימות הבסיסיים. נטען מ־index.html לפי הסדר; כל הקבצים חולקים את אותו מרחב גלובלי. */
/* =====================================================================
   סוגי משימות
   ===================================================================== */
const MIS = {};

/* ----- תקיפה ----- */
MIS.strike = {
  setup() {
    let c = WD.findArea(0.3, 0.95, 320);
    if (WD.factories.length) { const f = WD.factories.filter(f => WD.inside(f.x, f.y, 280)); if (f.length) c = pick(f); }
    M.area = c; M.focus = c;
    const cls = drone.D.cls, kinds = REGION_KINDS[M.zone].filter(k => cls >= 2 || !['depot', 'factory', 'shaft'].includes(k));
    const n = 2 + (M.diff >= 2 ? 1 : 0) + (M.diff >= 4 ? 1 : 0), pts = []; M.targets = [];
    for (let i = 0; i < n; i++) {
      const kind = pick(kinds); let tg = null;
      for (let tr = 0; tr < 60 && !tg; tr++) {
        const a = rnd(TAU), r = rnd(30, 250), x = c.x + Math.cos(a) * r, y = c.y + Math.sin(a) * r;
        if (!WD.inside(x, y, 90) || pts.some(q => dist(q.x, q.y, x, y) < 110)) continue;
        if (kind === 'depot' || kind === 'factory') {
          const fac = kind === 'factory', b = WD.bNear(x, y, fac ? 90 : 35).find(b => !b.ruined && !b.tgt && (fac ? b.ind || b.w * b.h > 500 : b.w * b.h > 140)); if (!b) continue;
          b.tgt = true; b.tgtName = TNAME[kind]; b.mhp = b.hp = Math.round((fac ? 300 : 190) + M.diff * 20);
          tg = { k: 'b', b, role: kind, x: b.x + b.w / 2, y: b.y + b.h / 2, alive: true };
          const p = boundaryToward(b, x + rnd(-20, 20), y + rnd(-20, 20)); mkS('crates', p.x, p.y);
        } else if (kind === 'technical') {
          const q = WD.nearestRoad(x, y); if (!q) continue;
          tg = mkV('enemy', 'technical', 0, 0, { st: 'park', aa: M.Df.aa > 0 && R() < ZONES[M.zone].aa }); placeOnEdge(tg, q, q.t, 3.4);
        } else { const q = WD.openSpot(x, y, 30); tg = mkS(kind, q.x, q.y); }
      }
      if (!tg) continue;
      pts.push({ x: tg.x, y: tg.y }); tg.obj = true; tg.idx = M.targets.length + 1;
      const ir = (38 + M.diff * 12) * (perk('intel') ? 0.7 : 1), a = rnd(TAU), o = rnd(0, ir * 0.75);
      tg.intel = { x: tg.x + Math.cos(a) * o, y: tg.y + Math.sin(a) * o, r: ir };
      misIntel(tg);
      M.targets.push(tg);
      if (tg.k === 's' && DECOY_ROLES.includes(tg.role) && M.diff >= 1 && chance(0.25 + M.diff * 0.1)) addDecoy(tg, ir);
      if (tg.k === 's' && M.diff >= 1 && chance(0.2 + M.diff * 0.05)) tg.camo = true;
      const g = Math.round((rint(1, 2) + M.diff * 0.6) * M.Df.en);
      for (let k = 0; k < g; k++) { const q = WD.freeSpot(tg.x + rnd(-16, 16), tg.y + rnd(-16, 16), 6); const e = mkP('enemy', chance(0.2) && M.diff >= 1 ? 'rpg' : 'rifle', q.x, q.y, { st: 'post' }); if (chance(0.4)) e.patrol = WD.freeSpot(q.x + rnd(-14, 14), q.y + rnd(-14, 14), 4); }
    }
    for (let k = Math.round(3 * M.Df.en); k > 0; k--) { const q = WD.freeSpot(c.x + rnd(-220, 220), c.y + rnd(-220, 220), 20); mkP('enemy', 'rifle', q.x, q.y, { st: 'post', patrol: WD.freeSpot(q.x + rnd(-25, 25), q.y + rnd(-25, 25), 6) }); }
    placeAA(c.x, c.y, 230);
    placeSpotters(c.x, c.y, 200, [0, 1, 2, 2, 3][M.diff]);
    M.shields = M.diff >= 2 || (M.diff === 1 && chance(0.4)) ? placeShields(M.diff >= 3 ? 2 : 1) : 0;
    if (M.diff >= 2 && M.zone !== 'gaza' && chance(0.5)) placeEW(c.x, c.y, 200);
    M.timeLeft = (150 + M.targets.length * 45) * M.Df.time * upv('battery');
    M.objs = M.targets.map((t, i) => ({ id: 't' + i, text: `${TNAME[t.role]} — יעד ${i + 1}` }));
    if (M.diff >= 2) { M.objs.push({ id: 'hvt', text: 'בונוס: חיסול מפקד בכיר שנמלט', opt: true, hidden: true }); later(rnd(35, 65), () => MIS.strike.hvt()); }
    M.milN = ents.filter(e => e.side === 'enemy' && e.k === 'p').length; M.milK = 0;
    M.objs.push({ id: 'mil', text: `בונוס: חיסול חמושים (0/${M.milN})`, opt: true });
    M.intro = `המטרות: ${[...new Set(M.targets.map(t => TNAME[t.role]))].join(', ')}. חפשו בתוך העיגולים הכתומים — כשמתקרבים, היעד מסומן בצהוב. החמושים רק שומרים: המשימה נגמרת כשכל היעדים מושמדים.`;
  },
  hvt() {
    if (M.over || M.endAt) return;
    const near = M.targets[0] || M.area, q = WD.nearestRoad(near.x + rnd(-60, 60), near.y + rnd(-60, 60)); if (!q) return;
    let far = -1; for (let t = 0; t < 80; t++) { const k = WD.randNode(60), N = WD.nodes[k]; if (dist(N.x, N.y, q.x, q.y) > 650) { far = k; break; } }
    if (far < 0) return;
    const r = WD.route(q.na, far); if (!r || r.length < 2) return;
    const N = nemOf(M.zone);
    const v = mkV('enemy', 'hvt', 0, 0, { vmax: 10, st: 'drive', marked: true, hvt: true, nem: true, off: 2.6, tag: `׳${N.name}׳`, lbl: `רכב של ׳${N.name}׳` });
    v.hp = v.mhp = Math.round(130 * (1 + 0.35 * (N.lvl - 1)));
    setRoute(v, r); const p = roadPos(v); v.x = p.x; v.y = p.y; v.ang = p.ang;
    v.onEnd = () => { if (v.alive && !M.over) { setObj('hvt', { fail: true }); v.alive = false; v.gone = true; nemEscaped(); if (M.endAt) M.endAt = Math.min(M.endAt, M.t + 1.5); } };
    M.hvt = v; setObj('hvt', { hidden: false, text: `בונוס: חיסול ׳${N.name}׳ שנמלט` });
    radio(`מודיעין: ׳${N.name}׳ נמלט ברכב — מסומן במסגרת צהובה.${N.esc ? ` הוא כבר ברח ${N.esc} פעמים, והרכב שלו ממוגן יותר.` : ''} חסלו אותו לפני שייצא מהגזרה!`, 'warn', true);
  },
  update() {
    let left = 0;
    M.targets.forEach((t, i) => {
      if (!t.revealed && (t.k === 'b' ? !t.b.ruined : t.alive) && zoomEff() >= 2 && inView(t.x, t.y, 0.08) && (!t.camo || thermal || zoomEff() >= 7)) {
        t.revealed = true; if (t.k === 'b') t.b.label = TNAME[t.role];
        if (t.dec && t.dec.alive) radio(`זוהו שני ${TNAME[t.role]} ביעד ${i + 1} — אחד מהם פיתיון! סמנו אותם בתרמי כדי לדעת`, 'warn');
        else radio(`זוהה יעד ${i + 1}: ${TNAME[t.role]}${t.camo ? ' מתחת לרשת הסוואה' : ''} — השמידו אותו!`, 'good');
        SFX.lock();
      }
      const dead = t.k === 'b' ? t.b.ruined : !t.alive, o = M.objs.find(o => o.id === 't' + i);
      if (dead && !o.done) { o.done = true; renderObjs(); radio(`${TNAME[t.role]} הושמד!`, 'good'); say('מטרה הושמדה'); }
      if (!dead) left++;
    });
    if (!left && !M.endAt) {
      const hv = M.hvt && M.hvt.alive && !M.hvt.gone;
      M.endAt = M.t + (hv ? 20 : 1.5);
      if (hv) radio('כל היעדים הושמדו! יש עוד 20 שניות לחסל את המפקד לבונוס', 'good');
    }
    if (M.endAt && M.t >= M.endAt) { if (M.milK) M.bonus.push({ text: `חיסול חמושים (${M.milK})`, f: Math.min(0.25, M.milK * 0.03) }); endMission(true); }
  },
  onKill(e, src) {
    if (e.side === 'enemy' && e.k === 'p' && src === 'player') { M.milK++; setObj('mil', { text: `בונוס: חיסול חמושים (${M.milK}/${M.milN})`, done: M.milK >= M.milN }); }
    if (e.hvt && !M.over) { M.hvtKilled = true; setObj('hvt', { done: true }); M.bonus.push({ text: 'חיסול מפקד בכיר', f: 0.35 }); radio('המפקד חוסל!', 'good', true); if (M.endAt) M.endAt = Math.min(M.endAt, M.t + 1.5); }
  },
  onMarkB(b) { return b.tgt ? b.tgtName : null; },
};

/* ----- סיוע לכוחות ----- */
MIS.cas = {
  setup() {
    let best = null;
    for (let t = 0; t < 90 && !best; t++) {
      const a = WD.randNode(140), b = WD.randNode(140), A = WD.nodes[a], B = WD.nodes[b], d = dist(A.x, A.y, B.x, B.y);
      if (d < 560 || d > 950) continue;
      const r = WD.route(a, b); if (!r || r.length < 4) continue;
      const pts = routePts(r, 3.2), c = polyCum(pts); if (c[c.length - 1] > 1250) continue;
      best = pts;
    }
    if (!best) { const a = WD.randNode(140), b = WD.randNode(140); best = routePts(WD.route(a, b) || [a, b], 3.2); }
    const sq = mkSquad(best, 6, 'נמר', 9); M.sq = sq; M.focus = { x: best[0].x, y: best[0].y };
    const mid = pathAt(sq, sq.total / 2); M.area = mid;
    const k = 2 + M.diff;
    for (let i = 0; i < k; i++) {
      const d = sq.total * (0.14 + 0.8 * (i + rnd(0.15, 0.85)) / k), p = pathAt(sq, d), side = chance(.5) ? 1 : -1;
      const n = Math.round((rint(2, 3) + Math.floor(M.diff / 2)) * Math.min(1.3, M.Df.en));
      for (let j = 0; j < n; j++) {
        const o = rnd(24, 52) * side, al = rnd(-22, 22);
        const q = WD.freeSpot(p.x + Math.cos(p.ang) * al + Math.cos(p.ang + Math.PI / 2) * o, p.y + Math.sin(p.ang) * al + Math.sin(p.ang + Math.PI / 2) * o, 6);
        mkP('enemy', j === 0 && M.diff >= 2 && chance(.6) ? 'rpg' : 'rifle', q.x, q.y, { st: 'post' });
      }
    }
    M.techAt = M.diff >= 2 ? sq.total * rnd(0.4, 0.6) : -1;
    M.huntAt = M.diff >= 1 ? sq.total * rnd(0.25, 0.45) : -1;
    M.edAt = M.diff >= 1 ? sq.total * rnd(0.5, 0.75) : -1;
    placeAA(mid.x, mid.y, 260);
    placeSpotters(mid.x, mid.y, 250, [0, 1, 1, 2, 2][M.diff]);
    if (M.diff >= 2) placeShields(1);
    if (M.diff >= 3 && M.zone !== 'gaza' && chance(0.4)) placeEW(mid.x, mid.y, 250);
    M.maxDead = [3, 3, 2, 2, 1][M.diff];
    M.timeLeft = (sq.total / sq.spd * 1.6 + 75) * M.Df.time * upv('battery');
    M.objs = [{ id: 'reach', text: 'ליוו את כוח ׳נמר׳ עד נקודת היעד' }, { id: 'loss', text: `שמרו על הכוח: עד ${M.maxDead} הרוגים (0)` }, { id: 'clean', text: 'בונוס: בלי פגיעה באזרחים', opt: true }];
    M.intro = 'כוח ׳נמר׳ (סימונים כחולים) נע בציר הכחול. חסלו את החמושים שמחכים לו בדרך. המשימה נגמרת כשהכוח מגיע ליעד.';
  },
  update() {
    const sq = M.sq;
    if (M.huntAt > 0 && sq.prog >= M.huntAt) { M.huntAt = -1; spawnHunters(sq, 2 + M.diff, 'כוח ׳נמר׳: חמושים מתקרבים מהצד!'); }
    if (M.techAt > 0 && sq.prog >= M.techAt) { M.techAt = -1; spawnTechnical(sq); }
    if (M.edAt > 0 && sq.prog >= M.edAt) { M.edAt = -1; spawnEDrones(1 + Math.ceil(M.diff / 2), sq, 'כוח ׳נמר׳: רחפני נפץ בדרך אלינו! יירטו אותם — מקלע, רימון או משוטטת'); }
    const dead = M.stats.friendDead, o = M.objs.find(o => o.id === 'loss'), txt = `שמרו על הכוח: עד ${M.maxDead} הרוגים (${dead})`;
    if (o.text !== txt) { o.text = txt; renderObjs(); }
    const pct = Math.round(sq.prog / sq.total * 100), rt = `ליוו את כוח ׳נמר׳ עד נקודת היעד (${pct}%)`, ro = M.objs.find(o => o.id === 'reach');
    if (ro.text !== rt) { ro.text = rt; renderObjs(); }
    if (dead > M.maxDead) { setObj('loss', { fail: true }); return endMission(false, 'הכוח ספג אבדות כבדות מדי'); }
    if (sq.state === 'arrived') {
      setObj('reach', { done: true }); setObj('loss', { done: true });
      if (M.stats.civ === 0) { setObj('clean', { done: true }); M.bonus.push({ text: 'בלי פגיעה באזרחים', f: 0.15 }); }
      if (dead === 0) M.bonus.push({ text: 'בלי אבדות בכוח', f: 0.2 });
      endMission(true);
    }
  },
};

/* ----- חילוץ חטופים ----- */
MIS.rescue = {
  setup() {
    let c = WD.findArea(0.3, 0.95, 320), cands = [];
    const want = 3 + (M.diff >= 2 ? 1 : 0) + (M.diff >= 4 ? 1 : 0);
    for (let t = 0; t < 8 && cands.length < 3; t++) {
      cands = [];
      const all = shuffle(WD.bNear(c.x, c.y, 220).filter(b => !b.ruined && b.w * b.h >= 110 && WD.inside(b.x, b.y, 80)));
      for (const b of all) { if (cands.every(o => dist(o.x, o.y, b.x, b.y) > 50)) cands.push(b); if (cands.length >= want) break; }
      if (cands.length < 3) c = WD.findArea(0.2, 1, 320);
    }
    M.area = c; M.focus = c;
    const H = pick(cands); M.hb = H;
    M.cands = cands.map((b, i) => ({ b, letter: 'אבגדה'[i], state: 0 }));
    const nh = rint(2, 4); M.hostN = nh;
    const cx = H.x + rnd(1.5, H.w * 0.45), cy = H.y + rnd(1.5, H.h * 0.45);
    for (let i = 0; i < nh; i++) { const e = mkP('hostage', 'hostage', cx, cy, { stay: true, still: true, armed: false }); enter(e, H, 1e9); e.x = clamp(cx + rnd(-1.5, 1.5), H.x + .8, H.x + H.w - .8); e.y = clamp(cy + rnd(-1.5, 1.5), H.y + .8, H.y + H.h - .8); }
    for (let i = 0; i < 2; i++) { const e = mkP('enemy', 'guard', H.x + H.w / 2, H.y + H.h / 2, { stay: true, inGuard: true }); enter(e, H, 1e9); }
    const g = Math.round((2 + M.diff) * Math.min(1.4, M.Df.en));
    const ring = a => { const p = boundaryToward(H, H.x + H.w / 2 + Math.cos(a) * 80, H.y + H.h / 2 + Math.sin(a) * 80); return { x: p.x + Math.cos(a) * rnd(2, 9), y: p.y + Math.sin(a) * rnd(2, 9) }; };
    for (let i = 0; i < g; i++) { const a = rnd(TAU), q0 = ring(a), q = WD.bAt(q0.x, q0.y, 1) ? WD.freeSpot(q0.x, q0.y, 4) : q0, e = mkP('enemy', 'guard', q.x, q.y, { st: 'post' }); if (chance(.35)) { const p2 = ring(a + rnd(-0.8, 0.8)); e.patrol = WD.bAt(p2.x, p2.y, 1) ? WD.freeSpot(p2.x, p2.y, 4) : p2; } }
    let armedDecoy = M.diff >= 2;
    for (const cd of M.cands) {
      if (cd.b === H) continue; const b = cd.b;
      for (let i = rint(2, 4); i > 0; i--) { const e = mkP('civ', 'civ', b.x + b.w / 2, b.y + b.h / 2, { stay: true }); enter(e, b, 1e9); e.x = rnd(b.x + 1, b.x + b.w - 1); e.y = rnd(b.y + 1, b.y + b.h - 1); }
      if (armedDecoy) { armedDecoy = false; for (let i = 0; i < 2; i++) { const a = rnd(TAU), p = boundaryToward(b, b.x + b.w / 2 + Math.cos(a) * 80, b.y + b.h / 2 + Math.sin(a) * 80); mkP('enemy', 'rifle', p.x + Math.cos(a) * 3, p.y + Math.sin(a) * 3, { st: 'post' }); } }
      else if (chance(0.6)) { const p = boundaryToward(b, b.x - 30, b.y + b.h / 2); for (let i = rint(1, 3); i > 0; i--) mkP('civ', 'civ', p.x + rnd(-2, 2), p.y + rnd(-2, 2), { st: 'stand', t: rnd(1, 5) }); }
    }
    placeAA(c.x, c.y, 240);
    placeSpotters(c.x, c.y, 200, [0, 1, 1, 2, 2][M.diff]);
    M.phase = 'find';
    M.timeLeft = (110 + M.cands.length * 22) * M.Df.time * upv('battery');
    M.objs = [{ id: 'find', text: 'אתרו את בניין החטופים וסמנו אותו' }, { id: 'cover', text: 'חפו על כוח החילוץ בדרך לבניין' }, { id: 'ext', text: 'ליוו את הכוח והחטופים למסוק' }, { id: 'safe', text: `החטופים בחיים (${nh}/${nh})` }];
    M.intro = `${nh} חטופים באחד מ־${M.cands.length} המבנים המסומנים. חפשו שומרים חמושים בחוץ` +
      (upv('thermal') ? ', ובתרמי — אנשים שלא זזים בתוך מבנה' : '') + '. כוונו על הבניין ולחצו ״סמן״. אחר כך חסלו את השומרים בלי לפגוע בבניין, וליוו את הכוח למסוק.';
  },
  onMarkB(b) {
    if (M.phase !== 'find') return null;
    const c = M.cands.find(c => c.b === b);
    if (!c) { radio('המבנה הזה לא ברשימת החשודים', 'warn'); return 'skip'; }
    if (c.state === 1) { radio('המבנה כבר נבדק — שלילי', 'warn'); return 'skip'; }
    if (b === M.hb) { c.state = 2; setObj('find', { done: true }); radio(`אומת! החטופים בבניין ${c.letter}. כוח החילוץ יוצא לדרך — חפו עליו`, 'good', true); MIS.rescue.launch(); return 'חטופים'; }
    c.state = 1; M.timeLeft -= 20; radio(`שלילי — אין סימני חטופים בבניין ${c.letter}. הפסדנו 20 שניות`, 'warn'); return 'skip';
  },
  launch() {
    const H = M.hb, hc = { x: H.x + H.w / 2, y: H.y + H.h / 2 };
    let s = -1; for (let t = 0; t < 150; t++) { const k = WD.randNode(60), N = WD.nodes[k], d = dist(N.x, N.y, hc.x, hc.y); if (d > 220 && d < 340) { s = k; break; } }
    if (s < 0) s = WD.randNode(60);
    const tn = WD.nodeNear(hc.x, hc.y), r = WD.route(s, tn) || [s, tn], pts = routePts(r, 3.2);
    pts.push(boundaryToward(H, pts[pts.length - 1].x, pts[pts.length - 1].y));
    const sq = mkSquad(pts, 6, 'ברק', 8.5); M.sq = sq; M.phase = 'approach';
    const add = (sq.total / sq.spd * 1.6 + 60) * upv('battery'); M.timeLeft += add; M.total += add;
    radio(`נוספו ${Math.round(add)} שניות לליווי הכוח`, 'good');
    sq.onArrive = () => { M.breachWait = true; };
    M.huntAt = M.diff >= 1 ? sq.total * 0.6 : -1;
  },
  update(dt) {
    const alive = ents.filter(e => e.side === 'hostage' && e.alive).length, o = M.objs.find(o => o.id === 'safe'), txt = `החטופים בחיים (${alive}/${M.hostN})`;
    if (o.text !== txt) { o.text = txt; renderObjs(); }
    if (M.hb.ruined) return endMission(false, 'בניין החטופים קרס');
    if (alive * 2 < M.hostN || alive === 0) return endMission(false, 'החטופים נפגעו');
    const sq = M.sq; if (!sq) return;
    if (squadAlive(sq) === 0) return endMission(false, 'כוח החילוץ הושמד');
    if (M.phase === 'approach') {
      if (M.huntAt > 0 && sq.prog >= M.huntAt) { M.huntAt = -1; spawnHunters(sq, 2 + M.diff, 'כוח ׳ברק׳: חמושים מתקרבים לבניין!'); if (M.diff >= 3) spawnTechnical(sq); }
      if (M.breachWait && !sq.halt) {
        M.breachWait = false; M.phase = 'breach'; M.breachT = 9; setObj('cover', { done: true });
        radio('כוח ׳ברק׳: פורצים לבניין!', 'friend', true);
        sq.mem.forEach(m => { if (m.alive) { enter(m, M.hb, 1e9); m.stay = true; } });
        for (const e of ents) if (e.inGuard && e.alive) later(rnd(2, 6), () => { if (e.alive) kill(e, 'friend'); });
        for (let i = 0; i < 6; i++) later(rnd(1.5, 7), () => { const H = M.hb; if (!H.ruined) parts.push({ k: 'muzzle', x: rnd(H.x, H.x + H.w), y: rnd(H.y, H.y + H.h), t: 0, life: 0.12, r: 2 }); SFX.far(); });
      }
    } else if (M.phase === 'breach') { M.breachT -= dt; if (M.breachT <= 0) MIS.rescue.extract(); }
    else if (M.phase === 'extract' && sq.state === 'arrived') {
      M.phase = 'lz'; radio('הגענו לנקודת האיסוף. מסוק בדרך — החזיקו מעמד!', 'friend', true);
      spawnHeli(M.lz, () => MIS.rescue.board());
    }
  },
  extract() {
    const H = M.hb, sq = M.sq, hc = { x: H.x + H.w / 2, y: H.y + H.h / 2 };
    let lz = null;
    for (let t = 0; t < 100 && !lz; t++) { const a = rnd(TAU), r = rnd(180, 280), p = WD.openSpot(hc.x + Math.cos(a) * r, hc.y + Math.sin(a) * r, 40, 10); if (WD.inside(p.x, p.y, 80) && !WD.bNear(p.x, p.y, 14).length) lz = p; }
    if (!lz) lz = WD.openSpot(WORLD / 2, WORLD / 2, 200, 10);
    M.lz = lz;
    const a = WD.nodeNear(hc.x, hc.y), b = WD.nodeNear(lz.x, lz.y), r = WD.route(a, b) || [a, b];
    const pts = [boundaryToward(H, WD.nodes[a].x, WD.nodes[a].y), ...routePts(r, 3.2), { x: lz.x, y: lz.y }];
    setSquadPath(sq, pts); sq.spd = 7.5; sq.onArrive = null;
    const add = (sq.total / sq.spd * 1.6 + 50) * upv('battery'); M.timeLeft += add; M.total += add;
    sq.mem.forEach(m => { if (m.alive && m.inside) { m.inside = null; m.stay = false; m.x = pts[0].x + rnd(-1, 1); m.y = pts[0].y + rnd(-1, 1); m.st = 'idle'; } });
    for (const h of ents) if (h.side === 'hostage' && h.alive) { h.inside = null; h.stay = false; h.x = pts[0].x + rnd(-1, 1); h.y = pts[0].y + rnd(-1, 1); h.st = 'idle'; sq.hos.push(h); }
    M.phase = 'extract';
    radio('כוח ׳ברק׳: יש לנו את החטופים! יוצאים לנקודת האיסוף', 'friend', true);
    spawnHunters(sq, 2 + M.diff, null);
    if (M.diff >= 2) spawnTechnical(sq, 'טנדר חמוש רודף אחרי הכוח!');
    if (M.diff >= 2) later(rnd(8, 15), () => { if (!M.over) spawnEDrones(2, sq, 'רחפני נפץ בדרך לכוח החילוץ! יירטו אותם'); });
  },
  board() {
    if (M.over) return;
    const sq = M.sq, alive = sq.hos.filter(h => h.alive).length;
    setObj('ext', { done: true });
    if (alive === M.hostN) { M.hostAllSafe = true; setObj('safe', { done: true }); M.bonus.push({ text: 'כל החטופים חולצו בשלום', f: 0.3 }); }
    if (M.stats.friendDead === 0) M.bonus.push({ text: 'בלי אבדות בכוח', f: 0.15 });
    endMission(true);
    for (const m of sq.mem.concat(sq.hos)) if (m.alive) { m.gone = true; m.alive = false; }
  },
};

/* ----- סיור ומעקב ----- */
MIS.recon = {
  setup() {
    const nStops = 2 + (M.diff >= 2 ? 1 : 0) + (M.diff >= 4 ? 1 : 0);
    let cur = WD.randNode(250); const path = [cur]; M.stops = [];
    for (let s = 0; s < nStops; s++) {
      let nb = -1;
      for (let t = 0; t < 100; t++) { const k = WD.randNode(140), A = WD.nodes[k], C = WD.nodes[cur], d = dist(A.x, A.y, C.x, C.y); if (d > 230 && d < 420) { nb = k; break; } }
      if (nb < 0) nb = WD.randNode(140);
      const r = WD.route(cur, nb); if (!r || r.length < 2) continue;
      path.push(...r.slice(1)); M.stops.push(path.length - 1); cur = nb;
    }
    if (path.length < 2) { const r = WD.route(cur, WD.randNode(140)); if (r) path.push(...r.slice(1)); M.stops = [path.length - 1]; }
    M.stopDone = [];
    const car = mkV('enemy', 'target', 0, 0, { vmax: 7.5, st: 'drive', marked: true, passive: true, off: 2.6 });
    setRoute(car, path); const p = roadPos(car); car.x = p.x; car.y = p.y; car.ang = p.ang;
    M.path = path; M.swapAt = M.diff >= 1 && M.stops.length > 1 && chance(0.35 + M.diff * 0.12) ? rint(0, M.stops.length - 2) : -1;
    car.stopAt = v => {
      const ri = v.ri + (v.riOff || 0), i = M.stops.indexOf(ri); if (i < 0 || M.stopDone[i] || ri === path.length - 1) return false;
      M.stopDone[i] = true; v.st = 'stop'; v.stopT = rnd(14, 18); MIS.recon.meet(v, false); if (i === M.swapAt) MIS.recon.swap(v); return true;
    };
    car.onEnd = v => MIS.recon.meet(v, true);
    M.tcar = car; M.lock = true; M.lostT = 0; M.lostMax = [25, 20, 16, 12, 9][M.diff];
    M.contactsArmed = 0; M.contactsMarked = 0;
    for (let i = [0, 2, 4, 6, 8][M.diff]; i > 0; i--) { const ed = WD.randEdge(0.1); if (!ed) break; const v = mkV('civ', 'car', 0, 0, { st: 'drive', col: '#ecebe6', decoy: true, vmax: rnd(7, 10) }); placeOnEdge(v, ed, rnd(), 2.6); }
    const cum = polyCum(path.map(k => WD.nodes[k]));
    const len = cum[cum.length - 1];
    M.focus = { x: car.x, y: car.y }; M.area = { x: car.x, y: car.y };
    const mid = WD.nodes[path[Math.floor(path.length / 2)]]; placeAA(mid.x, mid.y, 280);
    if (M.diff >= 2 && M.zone !== 'gaza' && chance(0.35)) placeEW(mid.x, mid.y, 250);
    M.timeLeft = ((len / 7.2 + M.stops.length * 17 + 25) * 1.3 + 20) * upv('battery');
    M.objs = [{ id: 'track', text: 'עקבו אחרי רכב המטרה עד היעד הסופי' }, { id: 'lost', text: `אל תאבדו מגע יותר מ־${M.lostMax} שניות ברצף` },
      { id: 'contacts', text: 'בונוס: סמנו אנשי קשר חמושים (0)', opt: true }, { id: 'strike', text: 'בונוס: השמדת הרכב ביעד הסופי', opt: true, hidden: true }];
    M.intro = 'עקבו אחרי רכב המטרה. אם הוא יוצא מהמסך — מוצאים אותו ומסמנים מחדש. בעצירות סמנו את החמושים.';
  },
  meet(v, final) {
    if (M.over) return;
    const bs = WD.bNear(v.x, v.y, 45).filter(b => !b.ruined), b = bs.length ? pick(bs) : null;
    const n = rint(2, 3), armedN = Math.max(1, Math.round(n * 0.5));
    for (let i = 0; i < n; i++) {
      const src = b ? boundaryToward(b, v.x + rnd(-5, 5), v.y + rnd(-5, 5)) : { x: v.x + rnd(-15, 15), y: v.y + rnd(-15, 15) };
      const e = mkP('enemy', 'contact', src.x, src.y, { st: 'contact', cst: 0, armed: i < armedN, passive: true, car: v, home: b, tx: v.x + rnd(-3.5, 3.5), ty: v.y + rnd(-3.5, 3.5) }); { const q = WD.freeSpot(e.tx, e.ty, 3); e.tx = q.x; e.ty = q.y; }
      if (e.armed) M.contactsArmed++;
    }
    MIS.recon.contactsTxt();
    if (final) {
      setObj('track', { done: true }); setObj('lost', { done: true }); M.finalT = 22; setObj('strike', { hidden: false });
      radio('הרכב הגיע ליעד הסופי. אושרה תקיפה על הרכב — בונוס אם תשמידו אותו בתוך 20 שניות', 'good', true);
    } else radio('הרכב עצר — סמנו את מי שנפגש איתו', 'warn');
  },
  swap(v) { // המטרה עוברת לרכב אחר בעצירה, והרכב המקורי ממשיך כהטעיה
    const q = WD.nearestRoad(v.x + rnd(-30, 30), v.y + rnd(-30, 30)); if (!q || dist(q.x, q.y, v.x, v.y) < 10) return;
    const v2 = mkV('enemy', 'target', 0, 0, { vmax: 8, st: 'park', passive: true, off: 2.6, col: pick(['#8a8f96', '#2e3135', '#9b2d2d', '#3c5a7a']), lbl: x => M.tcar === x ? 'רכב המטרה' : 'רכב חונה' }); placeOnEdge(v2, q, q.t, 3.2);
    const pas = mkP('enemy', 'contact', v.x + 2, v.y + 2, { armed: false, passive: true, lbl: 'נוסע שעובר רכב' });
    pas.ai = (e, dt) => { if (e.gone) return true; if (walkTo(e, v2.x, v2.y, 1.6, dt) || dist(e.x, e.y, v2.x, v2.y) < 2.5) e.gone = true; return true; };
    v.onGo = () => {
      if (M.over || !v2.alive) return;
      const n2 = WD.nodeNear(v2.x, v2.y), rest = M.path.slice(v.ri), r1 = WD.route(n2, rest[0]); if (!r1) return;
      const r2 = r1.concat(rest.slice(1)); setRoute(v2, r2); v2.riOff = M.path.length - r2.length; v2.st = 'drive';
      v2.stopAt = v.stopAt; v2.onEnd = v.onEnd; v.stopAt = null; v.onEnd = null; v.route = null;
      v.role = 'car'; v.side = 'civ'; v.decoy = true; v.marked = false; v.col = '#ecebe6'; v.vmax = 9;
      M.tcar = v2; v2.marked = false;
      if (M.lock) { M.lock = false; M.lastSeen = { x: v2.x, y: v2.y }; M.lostT = -10; }
      later(6, () => { if (!M.over && !M.lock) sop('רגע… הנוסע עבר לרכב אחר בעצירה! מצאו את הרכב החדש וסמנו אותו', 'bad', true); });
    };
  },
  contactsTxt() { setObj('contacts', { text: `בונוס: סמנו אנשי קשר חמושים (${M.contactsMarked}/${M.contactsArmed})` }); },
  update(dt) {
    const car = M.tcar;
    if (!car.alive) {
      if (M.finalT !== undefined) { setObj('strike', { done: true }); M.bonus.push({ text: 'השמדת רכב המטרה', f: 0.3 }); MIS.recon.finish(); return; }
      return endMission(false, 'רכב המטרה הושמד לפני הזמן — המודיעין אבד');
    }
    if (M.finalT !== undefined) { M.finalT -= dt; if (M.finalT <= 0) { MIS.recon.finish(); return; } }
    const vis = inView(car.x, car.y, 0.03);
    if (M.lock && !vis && M.finalT === undefined) { M.lock = false; car.marked = false; M.lastSeen = { x: car.x, y: car.y }; radio('אבד מגע עם המטרה! מצאו את הרכב וסמנו אותו מחדש', 'bad', true); }
    if (!M.lock && M.finalT === undefined) { M.lostT += dt; if (M.lostT > M.lostMax) { setObj('lost', { fail: true }); return endMission(false, 'המטרה אבדה'); } }
  },
  finish() {
    if (M.over) return;
    if (M.contactsMarked > 0) { setObj('contacts', { done: true }); M.bonus.push({ text: `סימון אנשי קשר חמושים (${M.contactsMarked})`, f: Math.min(0.4, M.contactsMarked * 0.08) }); }
    endMission(true);
  },
  onMark(e, silent) {
    const car = M.tcar;
    if (e === car) { if (!M.lock) { M.lock = true; M.lostT = 0; radio('מגע חודש — ממשיכים במעקב', 'good'); } return; }
    if (e.decoy && !silent) radio('רכב שגוי — זה לא רכב המטרה', 'warn');
    if (e.role === 'contact' && e.armed && !e.counted) { e.counted = true; M.contactsMarked++; MIS.recon.contactsTxt(); }
  },
};

/* ----- יירוט שיירה ----- */
MIS.convoy = {
  setup() {
    const exits = WD.nodes.map((n, k) => k).filter(k => { const n = WD.nodes[k]; return n.comp && Math.min(n.x, n.y, WORLD - n.x, WORLD - n.y) < 130; });
    let r = null;
    for (let t = 0; t < 120 && !r; t++) {
      const a = WD.randNode(250), b = pick(exits), A = WD.nodes[a], B = WD.nodes[b], d = dist(A.x, A.y, B.x, B.y);
      if (d < 600 || d > 1150) continue; const rr = WD.route(a, b); if (rr && rr.length > 5) r = rr;
    }
    if (!r) r = WD.route(WD.randNode(250), pick(exits)) || [WD.randNode(200), WD.randNode(200)];
    const n = 3 + Math.floor(M.diff / 1.5); M.convoy = []; M.escaped = 0; M.allowEsc = M.diff <= 1 ? 1 : 0;
    for (let i = 0; i < n; i++) {
      const role = i === 0 || (i === n - 1 && M.diff >= 1) ? 'technical' : 'truck';
      const v = mkV('enemy', role, 0, 0, { st: 'stop', stopT: 3 + i * 2.4, vmax: 8.5, convoy: true, marked: true, off: 2.6, aa: role === 'technical' && M.Df.aa > 0 && R() < ZONES[M.zone].aa });
      v.armed = role === 'technical'; if (role === 'truck') { v.hp = v.mhp = 160; }
      setRoute(v, r.slice());
      for (let adv = (n - 1 - i) * 24; adv > 0; adv -= 2) stepRoad(v, 0.2, 10); // טור: המוביל מקדימה, וכל רכב 24 מטר מאחוריו
      const p = roadPos(v); v.x = p.x; v.y = p.y; v.ang = p.ang; v.stopT = 3;
      v.onEnd = () => { if (v.alive && !M.over) { v.gone = true; v.alive = false; M.escaped++; radio('רכב מהשיירה ברח מהגזרה!', 'bad', true); } };
      M.convoy.push(v);
    }
    const len = polyCum(r.map(k => WD.nodes[k])).pop();
    const mid = WD.nodes[r[Math.floor(r.length / 2)]]; placeAA(mid.x, mid.y, 260);
    if (M.diff >= 2 && M.zone !== 'gaza' && chance(0.4)) { const ew = placeEW(mid.x, mid.y, 120); }
    M.focus = { x: M.convoy[0].x, y: M.convoy[0].y }; M.area = M.focus;
    M.timeLeft = (len / 8.5 + n * 2.4 + 40) * 1.3 * upv('battery');
    M.objs = [{ id: 'kill', text: `השמידו את השיירה (0/${n})` }, { id: 'esc', text: M.allowEsc ? `מותר שיברח לכל היותר רכב אחד` : 'אסור שאף רכב יברח' }, { id: 'clean', text: 'בונוס: בלי פגיעה באזרחים', opt: true }];
    M.intro = 'שיירת נשק (מסומנת בצהוב) נוסעת אל גבול הגזרה, וטנדרים חמושים מלווים אותה. השמידו את כל הרכבים לפני שיברחו. הרחפן עוקב אחרי השיירה לבד.';
  },
  update() {
    const n = M.convoy.length, dead = M.convoy.filter(v => !v.alive && !v.gone).length, o = M.objs.find(o => o.id === 'kill'), txt = `השמידו את השיירה (${dead}/${n})`;
    if (o.text !== txt) { o.text = txt; renderObjs(); }
    if (M.escaped > M.allowEsc) { setObj('esc', { fail: true }); return endMission(false, 'השיירה ברחה מהגזרה'); }
    if (M.convoy.every(v => !v.alive)) {
      setObj('kill', { done: true }); setObj('esc', { done: true });
      if (M.stats.civ === 0) { setObj('clean', { done: true }); M.bonus.push({ text: 'בלי פגיעה באזרחים', f: 0.15 }); }
      if (!M.escaped) M.bonus.push({ text: 'אף רכב לא ברח', f: 0.2 });
      endMission(true);
    }
  },
};

/* ----- הגנה על מוצב ----- */
MIS.defend = {
  setup() {
    let c = null;
    for (let t = 0; t < 80 && !c; t++) { const a = WD.findArea(0.1, 0.8, 320), q = WD.openSpot(a.x, a.y, 90, 9); if (!WD.bNear(q.x, q.y, 12).length && WD.inside(q.x, q.y, 300)) c = q; }
    c = c || WD.openSpot(WORLD / 2, WORLD / 2, 200, 9);
    M.post = { x: c.x, y: c.y, mem: [] }; M.area = c; M.focus = c;
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; M.post.mem.push(mkP('friend', 'soldier', c.x + Math.cos(a) * 5, c.y + Math.sin(a) * 5, { cd: rnd(1, 2), ang: a, cover: true, st: 'post' })); }
    M.wave = 0; M.nextWave = 8; M.maxDead = [3, 3, 2, 2, 1][M.diff];
    placeAA(c.x, c.y, 260);
    M.timeLeft = (100 + M.diff * 25); M.holdWin = true;
    M.objs = [{ id: 'hold', text: 'החזיקו מעמד עד שתגיע תגבורת' }, { id: 'loss', text: `עד ${M.maxDead} הרוגים במוצב (0)` }, { id: 'clean', text: 'בונוס: בלי פגיעה באזרחים', opt: true }];
    M.intro = 'המוצב (חיילים כחולים בעיגול) מותקף. חוליות חמושים מגיעות מכמה כיוונים — חסלו אותן לפני שהן מגיעות. כשהשעון מגיע לאפס, התגבורת מגיעה.';
  },
  update(dt) {
    for (const m of M.post.mem) friendFire(m, dt);
    M.nextWave -= dt;
    if (M.nextWave <= 0 && M.timeLeft > 15) {
      M.nextWave = rnd(16, 24) * (M.diff >= 3 ? 0.8 : 1); M.wave++;
      const c = M.post, a = rnd(TAU), n = Math.round((3 + M.diff) * Math.min(1.4, M.Df.en));
      for (let i = 0; i < n; i++) { const r = rnd(200, 260), b = a + gauss() * 0.3, q = WD.freeSpot(c.x + Math.cos(b) * r, c.y + Math.sin(b) * r, 10); mkP('enemy', i === 0 && M.diff >= 1 ? 'rpg' : 'rifle', q.x, q.y, { st: 'hunt', huntPt: { x: c.x, y: c.y } }); }
      if (M.diff >= 2 && M.wave % 2 === 0) spawnTechnicalTo(c, 'טנדר חמוש בדרך למוצב!');
      if (M.diff >= 1 && M.wave % 2 === 1 && M.wave > 1) spawnEDrones(M.diff >= 3 ? 2 : 1, { x: c.x, y: c.y }, 'רחפן נפץ בדרך למוצב! יירטו אותו');
      radio(`גל תקיפה ${M.wave} מכיוון ${dirName(a)}!`, 'bad', true);
    }
    const dead = M.post.mem.filter(m => !m.alive).length, o = M.objs.find(o => o.id === 'loss'), txt = `עד ${M.maxDead} הרוגים במוצב (${dead})`;
    if (o.text !== txt) { o.text = txt; renderObjs(); }
    if (dead > M.maxDead) { setObj('loss', { fail: true }); return endMission(false, 'המוצב נפל'); }
  },
  win() {
    setObj('hold', { done: true }); setObj('loss', { done: true }); radio('התגבורת הגיעה! המוצב החזיק מעמד', 'good', true);
    if (M.stats.civ === 0) { setObj('clean', { done: true }); M.bonus.push({ text: 'בלי פגיעה באזרחים', f: 0.15 }); }
    if (!M.post.mem.some(m => !m.alive)) M.bonus.push({ text: 'בלי אבדות במוצב', f: 0.2 });
  },
};

/* ----- ציד משגרים ----- */
MIS.launch = {
  setup() {
    const c = WD.findArea(0.05, 0.8, 320); M.area = c; M.focus = c;
    const n = 3 + (M.diff >= 2 ? 1 : 0) + (M.diff >= 4 ? 1 : 0); M.targets = []; M.launchDir = rnd(TAU);
    for (let i = 0; i < n; i++) {
      let p = null; for (let t = 0; t < 60; t++) { const q = WD.openSpot(c.x + rnd(-230, 230), c.y + rnd(-230, 230), 20); if (WD.inside(q.x, q.y, 90) && M.targets.every(o => dist(o.x, o.y, q.x, q.y) > 80)) { p = q; break; } }
      if (!p) continue;
      const e = mkS('launcher', p.x, p.y, { obj: true }); e.idx = M.targets.length + 1; M.targets.push(e);
      for (let k = rint(1, 2); k > 0; k--) { const q = WD.freeSpot(p.x + rnd(-7, 7), p.y + rnd(-7, 7), 3); mkP('enemy', 'rifle', q.x, q.y, { st: 'post' }); }
    }
    M.salvos = 0; M.maxSalvo = [6, 5, 5, 4, 4][M.diff]; M.nextLaunch = rnd(6, 10);
    for (const t of M.targets) if (M.diff >= 1 && chance(0.25)) t.camo = true;
    for (let i = M.diff >= 1 ? rint(1, 1 + Math.floor(M.diff / 2)) : 0; i > 0; i--) { const q = WD.openSpot(c.x + rnd(-220, 220), c.y + rnd(-220, 220), 20); mkS('launcher', q.x, q.y, { decoy: true, hp: 30, mhp: 30 }); }
    placeAA(c.x, c.y, 240);
    placeSpotters(c.x, c.y, 200, [0, 1, 1, 2, 2][M.diff]);
    if (M.diff >= 2 && M.zone !== 'gaza' && chance(0.4)) placeEW(c.x, c.y, 200);
    M.timeLeft = (200 + M.targets.length * 30) * M.Df.time * upv('battery');
    M.objs = [{ id: 'kill', text: `השמידו את המשגרים (0/${M.targets.length})` }, { id: 'salvo', text: `מטחים שנורו: 0/${M.maxSalvo}` }];
    M.intro = 'משגרים מוסתרים יורים רקטות. כל שיגור משאיר עשן וחושף את האזור בעיגול כתום שמצטמצם בכל שיגור. השמידו את כולם לפני שיירו יותר מדי.';
  },
  salvo(e) {
    const a = M.launchDir + gauss() * 0.15;
    for (let k = 0; k < rint(3, 6); k++) later(k * 0.3, () => {
      if (!e.alive) return; flyers.push({ x: e.x, y: e.y, vx: Math.cos(a) * 45, vy: Math.sin(a) * 45, t: 0 });
      parts.push({ k: 'flash', x: e.x, y: e.y, r: 5, t: 0, life: 0.2 });
      for (let i = 0; i < 6; i++) parts.push({ k: 'smoke', c: 'g', x: e.x + gauss(), y: e.y + gauss(), vx: gauss() * 5, vy: gauss() * 5, r: rnd(1.5, 3), gr: 1.8, t: 0, life: rnd(6, 12), a: 0.6 });
      if (onScreen(e.x, e.y, 200)) SFX.launch();
    });
    e.shots = (e.shots || 0) + 1;
    const r = [45, 26, 12][Math.min(2, e.shots - 1)] * (perk('intel') ? 0.7 : 1), an = rnd(TAU), off = rnd(0, r * 0.6);
    e.intel = { x: e.x + Math.cos(an) * off, y: e.y + Math.sin(an) * off, r };
  },
  update(dt) {
    M.nextLaunch -= dt;
    if (M.nextLaunch <= 0) {
      const alive = M.targets.filter(e => e.alive);
      if (alive.length) { const e = pick(alive); MIS.launch.salvo(e); M.salvos++; radio(`שיגור רקטות! (${M.salvos}/${M.maxSalvo}) — האזור סומן בכתום`, 'bad', true); }
      M.nextLaunch = rnd(14, 22) * (M.diff >= 3 ? 0.8 : 1);
    }
    let left = 0;
    M.targets.forEach((t, i) => {
      if (t.intel && !t.revealed && t.alive && zoomEff() >= 2 && inView(t.x, t.y, 0.08) && (!t.camo || thermal || zoomEff() >= 7)) { t.revealed = true; radio(`זוהה משגר ${i + 1} — השמידו אותו!`, 'good'); SFX.lock(); }
      if (t.alive) left++;
    });
    const n = M.targets.length, ko = M.objs.find(o => o.id === 'kill'), kt = `השמידו את המשגרים (${n - left}/${n})`, so = M.objs.find(o => o.id === 'salvo'), stx = `מטחים שנורו: ${M.salvos}/${M.maxSalvo}`;
    if (ko.text !== kt || so.text !== stx) { ko.text = kt; so.text = stx; renderObjs(); }
    if (!left) { setObj('kill', { done: true }); setObj('salvo', { done: true }); if (M.salvos <= 2) M.bonus.push({ text: 'חוסלו לפני שהספיקו לירות', f: 0.25 }); return endMission(true); }
    if (M.salvos >= M.maxSalvo) { setObj('salvo', { fail: true }); return endMission(false, 'המשגרים ירו יותר מדי רקטות'); }
  },
};

/* ----- קושי: מודיעין שגוי ואויב שמגיב ----- */
function misIntel(tg) { // לפעמים עיגול המודיעין במקום הלא נכון, והעדכון מגיע רק אחרי זמן
  if (!chance(M.Df.intelErr || 0)) return;
  const I = tg.intel, a = rnd(TAU), d = I.r * rnd(1.6, 2.4), good = { x: I.x, y: I.y, r: I.r };
  tg.intel = { x: clamp(tg.x + Math.cos(a) * d, 60, WORLD - 60), y: clamp(tg.y + Math.sin(a) * d, 60, WORLD - 60), r: I.r }; tg.badIntel = true;
  later(rnd(50, 80), () => { if (M.over || !tg.alive && tg.k !== 'b' || tg.revealed) return; tg.intel = good; tg.badIntel = false; sop(`עדכון מודיעין: יעד ${tg.idx || ''} נמצא במקום אחר — העיגול הוזז`, 'warn', true); });
}
function enemyReact(x, y) { // אחרי פיצוץ: חלק מהחמושים מתפזרים למבנים, וטנדרים חונים נוסעים משם
  const p = M.Df.react || 0; if (!p || (M.reactT && M.t < M.reactT)) return; M.reactT = M.t + 8;
  let n = 0;
  for (const e of ents) {
    if (!e.alive || e.inside || e.gone || e.side !== 'enemy' || e.ai || e.passive) continue;
    const d = dist(e.x, e.y, x, y); if (d > 110 || d < 5) continue;
    if (e.k === 'p' && (e.st === 'post' || e.st === 'idle' || e.st === 'move') && chance(p)) { if (goInside(e, 55, rnd(15, 35), true)) n++; }
    else if (e.k === 'v' && e.role === 'technical' && e.st === 'park' && chance(p * 0.7)) { const k = farNode(e.x, e.y, 220), r = k >= 0 ? WD.route(WD.nodeNear(e.x, e.y), k) : null; if (r && r.length > 1) { setRoute(e, r); e.st = 'drive'; n++; } }
  }
  if (n >= 2 && !M.flags.reactMsg) { M.flags.reactMsg = true; sop('החמושים מתפזרים אחרי הפיצוץ — חלקם נכנסו למבנים', 'warn'); }
}

