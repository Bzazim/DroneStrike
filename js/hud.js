'use strict';
/* DroneStrike — HUD: תור הודעות, התראות, יעד נוכחי, נתוני טיסה וכפתורי השליטה. נטען מ־index.html לפי הסדר; כל הקבצים חולקים את אותו מרחב גלובלי. */

/* =====================================================================
   הודעות: הודעה אחת גדולה בכל רגע, לפי חשיבות; תגובה לפעולה של השחקן מופיעה כשורה קטנה למטה.
   צבעים קבועים: אדום — סכנה, כתום — אזהרה, זהב — יעד, ירוק — הצלחה, כחול — כוחותינו, סגול — מדריכים, אפור — מידע.
   ===================================================================== */
const NICO = {
  crit: '<path d="M8 3h8l5 5v8l-5 5H8l-5-5V8z"/><path d="M12 7.5v5.5M12 16.3v.1"/>', warn: '<path d="M12 4l9 16H3z"/><path d="M12 10v4.5M12 17.2v.1"/>', good: '<path d="M4 12.5l5 5L20 6.5"/>',
  obj: MICO.strike, guide: '<path d="M4 5h16v11H11l-5 4v-4H4z"/>', friend: '<path d="M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z"/>', info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5M12 7.8v.1"/>',
};
const NKICK = { crit: 'סכנה', warn: 'שימו לב', good: 'הצלחה', obj: 'יעד', guide: '', friend: 'כוחותינו', info: 'עדכון' };
const WHO = [['מגדלור: ', 'hq', 'מגדלור · חמ״ל'], ['עין: ', 'sop', 'עין · חיישנים']];
const NQ = { q: [], cur: null, el: null, t: 0, last: 0, log: [], sim: false, boot: -9 };
const nowS = () => performance.now() / 1000;
/* הודעות שההתראה הקבועה למעלה כבר מציגה — לא מציגים פעמיים (הקול והיומן נשארים) */
const NCOVER = [[/^טיל באוויר/, () => emiss.length > 0], [/^ירי נ״מ לעבר/, () => M.aaAlert > 0], [/^אבד מגע/, () => M.type === 'recon' && !M.lock], [/^המשימה (הושלמה!|נכשלה)/, () => M.over]];
/* הודעות שמאבדות משמעות כשהמצב משתנה */
const NLIVE = [[/נשארו 30 שניות/, () => M.timeLeft > 8 && M.timeLeft < 31], [/^ירי נ״מ לעבר/, () => M.aaAlert > 0], [/^מקור השיגור סומן/, () => ents.some(e => e.alive && e.role === 'manpads')], [/^שיבוש אלקטרוני!/, () => M.jam > 0.02 || (M.jamSrc && M.jamSrc.alive)], [/^אבד מגע|^רגע… הנוסע/, () => !M.lock]];
function noteReset() { NQ.q.length = 0; NQ.cur = null; NQ.el = null; NQ.log.length = 0; NQ.boot = frameN; $('msgs').innerHTML = ''; $('alert').innerHTML = ''; $('mstat').innerHTML = ''; clearTimeout(hint.t); $('hint').className = 'hidden'; HM.al = HM.ms = HM.te = null; }
/* מפרקים טקסט להודעה: מי מדבר, איזה סוג, וכמה זה חשוב */
function noteOf(text, cls, voice) {
  const w = WHO.find(x => text.startsWith(x[0])), fr = /^(כוח ׳[^׳]+׳): ([\s\S]*)/.exec(text), body = w ? text.slice(w[0].length) : fr ? fr[2] : text;
  const kind = cls === 'bad' ? 'crit' : cls === 'warn' ? 'warn' : cls === 'friend' ? 'friend' : cls === 'good' ? 'good' : w ? 'guide' : 'info';
  const p = kind === 'crit' ? 4 : voice ? 3 : kind === 'warn' ? 2 : 1;
  return { text: body, kind, p, bust: w ? w[1] : fr ? 'friend' : '', kick: w ? w[2] : fr ? fr[1] : NKICK[kind], voice: voice ? text : '', f: frameN, t: nowS(), key: text };
}
function noteLog(n) { NQ.log.unshift(n); if (NQ.log.length > 14) NQ.log.pop(); }
function notePush(n) {
  noteLog(n);
  if (NQ.q.some(x => x.key === n.key)) return;
  NQ.q.push(n); NQ.q.sort((a, b) => b.p - a.p || a.t - b.t);
  if (NQ.q.length > 5) NQ.q.pop();
}
const fresh = kinds => [NQ.cur, ...NQ.q].find(n => n && frameN - n.f <= 1 && kinds.includes(n.kind));
function radio(text, cls, voice) {
  const now = performance.now();
  if (radio.last === text && now - radio.lastT < 4000) return;
  radio.last = text; radio.lastT = now;
  const n = noteOf(text, cls, voice);
  if (NCOVER.some(([re, ok]) => re.test(n.text) && ok())) { noteLog(n); SFX.radio(); if (voice) say(text); return; }
  if (!NQ.sim && frameN !== NQ.boot && !voice && !n.bust || /^אין תחמושת מסוג/.test(text)) { noteLog(n); SFX.radio(); return hint(text, n.kind); } // תגובה ללחיצה של השחקן
  const o = n.kind === 'good' || n.kind === 'friend' ? fresh(['obj']) : null; // אותו אירוע השלים יעד: הודעה אחת במקום שתיים
  if (o && o.done && !o.merged) { o.merged = true; o.text = n.text; o.bust = n.bust; o.voice = n.voice; if (NQ.cur === o) noteShow(o); return; }
  if (frameN === NQ.boot) { n.ttl = 18; if (n.kind === 'info') n.p = 3; } else if (n.p < 2) n.ttl = 7;
  notePush(n);
}
/* עדכון יעד: הושלם / נוסף */
function popObj(text, cls) {
  const done = cls !== 'new', m = done && fresh(['good', 'friend']);
  if (m) { m.kick = 'יעד הושלם'; m.kind = 'obj'; m.done = m.merged = true; m.p = Math.max(m.p, 3); if (NQ.cur === m) noteShow(m); return; }
  notePush({ text, kind: 'obj', done, p: 3, bust: '', kick: done ? 'יעד הושלם' : 'יעד חדש', voice: '', f: frameN, t: nowS(), key: 'obj' + text });
}
/* שורה קטנה מעל הנשק: תגובה מיידית לפעולה. החדשה מחליפה את הקודמת */
function hint(text, kind) {
  const h = $('hint'); h.className = ''; void h.offsetWidth; h.className = 'go k-' + (kind || 'info'); h.innerHTML = ICO(NICO[kind || 'info']) + `<span>${esc(text)}</span>`;
  clearTimeout(hint.t); hint.t = setTimeout(() => { h.classList.add('out'); hint.t = setTimeout(() => { h.className = 'hidden'; }, 260); }, 1900 + text.length * 32);
}
function noteShow(n) {
  const box = $('msgs'), d = document.createElement('div'); d.className = `msg k-${n.kind}${n.done ? ' done' : ''}`;
  d.innerHTML = `<span class="mb">${n.bust ? bustSVG(n.bust) : ICO(NICO[n.done ? 'good' : n.kind])}</span><span class="mx">${n.kick ? `<b>${esc(n.kick)}</b>` : ''}<span>${esc(n.text)}</span></span>`;
  box.innerHTML = ''; box.appendChild(d); NQ.cur = n; NQ.el = d; NQ.t = 0; n.life = clamp((n.p >= 4 ? 2.6 : 2) + n.text.length * 0.06, 3, 11);
}
const tutBusy = () => TUT.step >= 0 && tutOn();
const noteDead = n => (nowS() - n.t > (n.ttl || (n.p >= 4 ? 9 : 14)) && n !== NQ.cur) || NLIVE.some(([re, ok]) => re.test(n.text) && !ok());
function noteTick(dt) {
  if (!$('fx').classList.contains('hidden') && !M.over) { for (const n of NQ.q) n.t += dt; return; } // מחכים לסוף מעבר ההמראה
  for (let i = NQ.q.length - 1; i >= 0; i--) if (noteDead(NQ.q[i])) NQ.q.splice(i, 1);
  if (tutBusy()) { // בזמן ההדרכה הבועה של ״עין״ היא ההודעה הגדולה; מה שחשוב באמת מופיע כשורה קטנה
    const n = NQ.q[0]; if (NQ.cur) { NQ.cur = null; $('msgs').innerHTML = ''; } NQ.q.length = 0;
    if (n && n.p >= 3 && n.kind !== 'info') { hint(n.text, n.done ? 'good' : n.kind); SFX.radio(); if (n.voice) say(n.voice); } return;
  }
  const c = NQ.cur, nx = NQ.q[0];
  if (c) {
    NQ.t += dt; const min = Math.min(c.life, 1.6 + c.text.length * 0.035);
    if (nx && nx.p >= 4 && c.p < 4 && NQ.t > 0.5) { if (NQ.t < min * 0.7) { c.f = -9; NQ.q.push(c); NQ.q.sort((a, b) => b.p - a.p || a.t - b.t); } } // סכנה נכנסת מיד; מה שנקטע חוזר לתור
    else if (NQ.t < (nx ? min : c.life) && !noteDead(c)) return;
    NQ.cur = null; const el = NQ.el; if (!nx) { el.classList.add('out'); setTimeout(() => el.remove(), 260); return; }
  }
  if (nx) { NQ.q.splice(NQ.q.indexOf(nx), 1); noteShow(nx); SFX.radio(); if (nx.voice) say(nx.voice); }
}
/* יומן ההודעות האחרונות — מוצג במסך ההפסקה */
const noteLogHTML = () => NQ.log.length ? `<details class="hs"><summary>הודעות אחרונות</summary><div class="nlog">${NQ.log.slice(0, 10).map(n => `<div class="k-${n.kind}">${ICO(NICO[n.kind])}<span>${n.bust ? `<b>${esc(n.kick)}:</b> ` : ''}${esc(n.text)}</span></div>`).join('')}</div></details>` : '';

/* =====================================================================
   התראות ומצב המשימה: ההתראה החמורה ביותר גדולה, והשאר כתגיות קטנות לידה
   ===================================================================== */
function hudAlerts() {
  const A = [];
  if (M.over) return A;
  if (emiss.length) A.push({ k: 'crit', b: 1, t: 'טיל באוויר — הפעילו נוריות!', n: Math.max(0, Math.min(...emiss.map(m => m.T - m.t))).toFixed(1), s: 'טיל' });
  if (M.type === 'recon' && !M.lock) { const l = M.lostMax - M.lostT; A.push({ k: l < 5 ? 'crit' : 'warn', t: 'אובדן מגע — מצאו את המטרה וסמנו', n: l.toFixed(0), s: 'אובדן מגע' }); }
  if (M.aaAlert > 0) A.push(drone.altF > 0.85 ? { k: 'crit', t: 'ירי נ״מ לעבר הרחפן — טפסו לגובה', s: 'נ״מ' } : { k: 'warn', t: 'ירי נ״מ — מחוץ לטווח', s: 'נ״מ' });
  if (M.jam > 0.05) A.push({ k: 'warn', t: `שיבוש אלקטרוני${jamLock() ? ' — אין נעילה' : ''}`, n: Math.round(M.jam * 100) + '%', s: 'שיבוש' });
  if (M.heard > 1 && !(M.alertCd > 0)) A.push({ k: M.heard > 6 ? 'crit' : 'warn', t: 'שומעים את הרחפן — טפסו לגובה', f: M.heard / 10, s: 'רעש' });
  return A;
}
function hudStatus() { // מצב המשימה: שלב, ספירה לאחור, מי בפנים
  const L = []; if (M.over) return L; const add = (t, k) => { if (t) L.push([t, k || 'obj']); };
  if (MIS[M.type].hud) add(MIS[M.type].hud());
  if (M.type === 'rescue' && M.phase === 'breach') add(`הכוח בתוך הבניין — ${Math.max(0, M.breachT).toFixed(0)}`, 'friend');
  if (M.type === 'recon' && M.finalT > 0) add(`חלון תקיפה: ${M.finalT.toFixed(0)} שניות`);
  if (M.endAt && M.type === 'strike' && M.hvt && M.hvt.alive && !M.hvt.gone) add(`בונוס מפקד: ${Math.max(0, M.endAt - M.t).toFixed(0)} שניות`);
  if (M.tw && M.tw.hud) add(M.tw.hud());
  return L;
}
function alertsTick() {
  const A = hudAlerts(), top = A[0], sig = A.map(a => a.k + a.s + a.t).join('|');
  if (sig !== HM.al) {
    HM.al = sig; $('alert').innerHTML = top ? `<div class="al k-${top.k}${top.b ? ' hot' : ''}">${ICO(NICO[top.k])}<span>${top.t}</span>${top.f !== undefined ? '<i class="af"><b></b></i>' : '<em></em>'}</div>${A.length > 1 ? `<div class="alm">${A.slice(1).map(a => `<span class="k-${a.k}">${a.s}</span>`).join('')}</div>` : ''}` : '';
  }
  if (top) { const e = $('alert').querySelector('em'), f = $('alert').querySelector('.af b'); if (e) e.textContent = top.n || ''; if (f) f.style.width = clamp(top.f, 0, 1) * 100 + '%'; }
  const st = hudStatus(), ms = st.map(x => x.join()).join('|');
  if (ms !== HM.ms) { HM.ms = ms; $('mstat').innerHTML = st.map(([t, k]) => `<span class="k-${k}">${esc(t)}</span>`).join(''); }
}
/* נתוני טיסה מתחת למפה: זום, גובה, רוח ותנאים. הנתונים המלאים (טווח, כיוון, קואורדינטות) — לפי ההגדרה */
function teleTick() {
  const ws = Math.hypot(WIND.x, WIND.y), deg = Math.round(Math.atan2(WIND.y, WIND.x) * 180 / Math.PI), alt = Math.round(lerp(1800, 420, (drone.altF - 0.6) / 0.4) / 10) * 10;
  const h = `<span><b>x${zoomEff().toFixed(1)}</b></span><span>${alt.toLocaleString('en-US')} מ׳</span><span class="${ws > 3 ? 'k-warn' : ''}" title="רוח"><i style="transform:rotate(${deg}deg)">➤</i>${Math.round(ws * 3)}</span>${M.mods.length ? `<span class="k-warn tm">${M.mods.map(k => MODS[k].name).join(' · ')}</span>` : ''}`;
  if (h !== HM.te) { HM.te = h; $('tele').innerHTML = h; }
}
/* היעד הנוכחי: שורה אחת קבועה. הקשה פותחת את הרשימה המלאה */
function showObjs(open, ms) { clearTimeout(showHUD.t); $('objBox').classList.toggle('hidden', !open); $('goal').classList.toggle('hidden', open || !$('goal').firstChild); $('objBtn').classList.toggle('on', open); $('hud').classList.toggle('objs', open); if (open && ms) showHUD.t = setTimeout(() => showObjs(false), ms); }
/* שטח פנוי מכפתורים, לחיצים בקצה המסך (בפיקסלים של CSS) */
function hudInsets() {
  const g = $('hud'), box = id => $(id).getBoundingClientRect(), W = innerWidth, H = innerHeight, l = box('leftCol'), r = box('rightCol'), w = $('weapRow').offsetHeight;
  g.style.setProperty('--wh', w + 'px');
  HM.ins = { l: Math.max(34, l.right + 20), r: Math.max(34, W - r.left + 20), t: W < 640 ? 74 : 78, b: Math.max(40, w + 34) };
}

let lastTimerTxt = '';
function showHUD() {
  $('hud').classList.remove('hidden'); noteReset();
  SET.thPal = 'wh'; thLabel(); $('thBtn').classList.toggle('hidden', !upv('thermal'));
  $('flareN').textContent = drone.flares; $('airN').textContent = S.air; $('airBtn').classList.toggle('dis', S.air <= 0); $('airBtn').classList.toggle('hidden', S.air <= 0); // בלי מלאי הכפתור לא תופס מקום
  $('swapBtn').classList.toggle('hidden', !M.drones);
  $('laserBtn').classList.toggle('hidden', !upv('laser')); $('laserBtn').classList.remove('on'); $('hurryBtn').classList.add('hidden');
  setLbl('altBtn', 'גובה: נמוך', 'גובה'); $('altBtn').classList.remove('on'); $('orbitBtn').classList.remove('on'); $('banner').classList.add('hidden');
  HM.hits = HM.kills = 0; HM.t = HM.k = 0; HM.lock = null; HM.hp = drone.hp; HM.obj = -1; HM.vis = 0; $('hurt').classList.remove('go'); $('hud').classList.remove('crit');
  renderObjs(); buildWeapRow(); lastTimerTxt = ''; HM.hpw = -1; $('timer').classList.remove('low'); hudInsets(); showObjs(!tutOn() && innerWidth >= 900 && innerHeight > 520, 9000); // בטלפון מספיקה שורת היעד — המפה נשארת פנויה
}
function renderObjs() {
  if (!M) return;
  const vis = M.objs.filter(o => !o.hidden);
  $('objBox').innerHTML = `<h4>${MTYPES[M.type].name} <small>${M.Df.name}${M.mods.length ? ' · ' + M.mods.map(k => MODS[k].icon + ' ' + MODS[k].name).join(' · ') : ''}</small></h4>` +
    vis.map(o => `<div class="o${o.done ? ' done' : ''}${o.fail ? ' fail' : ''}${o.opt ? ' opt' : ''}">${esc(o.text)}</div>`).join('');
  const req = vis.filter(o => !o.opt), dn = vis.filter(o => o.done && !String(o.id).startsWith('ch'));
  if (HM.obj >= 0 && !M.over) { // יעד שהושלם או נוסף מקבל באנר קצר, והכפתור קופץ
    const nd = dn.find(o => !HM.seen.has(o)), nw = vis.length > HM.vis && vis[vis.length - 1];
    if (nd) popObj(nd.text.replace(/^בונוס: /, ''), ''); else if (nw && !nw.done && nw.id !== 'tw') popObj(nw.text, 'new'); // יעד של תפנית מוכרז יחד עם התפנית
    if (nd || nw) { const b = $('objBtn'); b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump'); }
  }
  HM.obj = dn.length; HM.vis = vis.length; HM.seen = new Set(dn);
  const g = $('goal'), nx = req.find(o => !o.done && !o.fail) || vis.find(o => o.opt && !o.done && !o.fail), gt = nx ? nx.text : '';
  if (gt !== HM.goal || !g.firstChild) { HM.goal = gt; g.innerHTML = gt ? `${ICO(NICO.obj)}<span>${esc(gt)}</span>` : ''; g.classList.remove('new'); void g.offsetWidth; g.classList.add('new'); }
  g.classList.toggle('hidden', !gt || !$('objBox').classList.contains('hidden'));
  setLbl('objBtn', `יעדים ${req.filter(o => o.done).length}/${req.length}`, `${req.filter(o => o.done).length}/${req.length}`);
}
function buildWeapRow() {
  const row = $('weapRow'); row.innerHTML = ''; row.classList.toggle('many', loadout.length > 3);
  loadout.forEach((s, i) => {
    const b = document.createElement('button'); b.className = 'hb wb';
    b.innerHTML = `<i class="wk">${i + 1}</i>${weaponMini(s.w)}<span>${WEAPONS[s.w].short}</span><small>${s.n}</small><i class="ab"><b></b></i>`;
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); selW = i; updWeapRow(); SFX.click(); });
    row.appendChild(b);
  });
  updWeapRow();
}
function updWeapRow() {
  [...$('weapRow').children].forEach((b, i) => {
    const s = loadout[i], sm = b.querySelector('small'), f = s.n / Math.max(1, s.max); if (+sm.textContent > s.n) { b.classList.remove('shot'); void b.offsetWidth; b.classList.add('shot'); }
    b.classList.toggle('on', i === selW); sm.textContent = s.n; b.classList.toggle('dis', s.n <= 0); b.classList.toggle('lo', f <= 0.34); b.querySelector('.ab b').style.width = f * 100 + '%';
  });
}
function hudTick() {
  noteTick(M.lastDt || 0);
  if (M.twBanner && !M.twBanner.shown) { // תפנית: הכותרת מצטרפת להודעה שלה, במקום באנר נפרד
    M.twBanner.shown = true; const n = [...NQ.q, NQ.cur].find(x => x && frameN - x.f <= 1 && x.p >= 2), k = M.twBanner.text.replace(/^⚡ /, '');
    if (n) { n.kick = k; n.p = 5; n.kind = n.kind === 'crit' ? 'crit' : 'warn'; NQ.q.sort((a, b) => b.p - a.p || a.t - b.t); if (NQ.cur === n) noteShow(n); } else notePush({ text: k, kind: 'warn', p: 5, bust: '', kick: 'תפנית', voice: '', f: frameN, t: nowS(), key: k });
  }
  if (frameN % 6 === 0) { alertsTick(); teleTick(); } if (frameN % 60 === 0) hudInsets();
  { const f = Math.round(clamp(drone.hp / drone.mhp, 0, 1) * 100); if (f !== HM.hpw) { HM.hpw = f; const b = $('hpb'); b.firstChild.style.width = f + '%'; b.className = f > 60 ? '' : f > 30 ? 'mid' : 'bad'; b.setAttribute('aria-label', `מצב הרחפן ${f}%`); } }
  const cw = curW(), cdMax = cw ? WEAPONS[cw.w].cd || 1 : 1, rd = clamp(1 - Math.max(0, fireCd) / cdMax, 0, 1), rk = Math.round(rd * 50) * 2; // טבעת הטעינה סביב כפתור האש
  if (rk !== HM.ring) { HM.ring = rk; $('fireRing').setAttribute('stroke-dasharray', rk + ' 100'); $('fireBtn').classList.toggle('rdy', rk >= 100); } $('fireBtn').classList.toggle('empty', !cw || cw.n <= 0);
  if (HM.dr !== drone) { HM.dr = drone; HM.hp = drone.hp; } if (drone.hp < HM.hp - 0.5) hurtFx(); HM.hp = drone.hp; $('hud').classList.toggle('crit', drone.hp / drone.mhp < 0.3 && !drone.down);
  const t = mmss(M.timeLeft);
  if (M.timeLeft > 5000) { const tt = M.surv ? `גל ${M.wave}` : '∞'; if (tt !== lastTimerTxt) { $('timer').textContent = tt; lastTimerTxt = tt; } }
  else if (t !== lastTimerTxt) { $('timer').textContent = t; lastTimerTxt = t; $('timer').classList.toggle('low', M.timeLeft < 30); }
  $('flareBtn').classList.toggle('alert', emiss.length > 0);
  const moving = squads.some(q => q.state === 'move' && squadLead(q)), hb = $('hurryBtn');
  hb.classList.toggle('hidden', !moving);
  if (moving) { const hs = squads.some(q => q.hurry > 0), txt = hs ? 'רצים!' : M.hurryCd > 0 ? `זרזו (${Math.ceil(M.hurryCd)})` : 'זרזו את הכוח'; setLbl('hurryBtn', txt, hs ? 'רצים!' : M.hurryCd > 0 ? Math.ceil(M.hurryCd) + ' ש׳' : 'זרזו'); hb.classList.toggle('on', hs); hb.classList.toggle('dis', !hs && M.hurryCd > 0); }
}
/* דמויות בקשר: חמ״ל ׳מגדלור׳ ומפעילת החיישנים ׳עין׳ */
function hq(text, cls, voice) { radio('מגדלור: ' + text, cls || 'hq', voice); }
function sop(text, cls, voice) { radio('עין: ' + text, cls || 'sop', voice); }
const TH_PALS = ['wh', 'bh', 'iron'], TH_PAL_TXT = { wh: 'לבן חם', bh: 'שחור חם', iron: 'צבעוני' };
function thLabel() { setLbl('thBtn', thermal ? 'תרמי: ' + TH_PAL_TXT[SET.thPal || 'wh'] : 'תרמי', thermal ? TH_PAL_TXT[SET.thPal || 'wh'] : 'תרמי'); $('thBtn').classList.toggle('on', thermal); }
/* כפתורי HUD: אייקון, תווית מלאה (מחשב), תווית קצרה מתחת לאייקון (טלפון) ומקש קיצור */
const HBTN = { objBtn: ['obj', 'יעדים'], thBtn: ['th', 'תרמי', 'T'], altBtn: ['alt', 'גובה', 'H'], orbitBtn: ['orbit', 'מסלול', 'O'], swapBtn: ['swap', 'החלף', 'X'], markBtn: ['mark', 'סמן', 'M'], laserBtn: ['laser', 'לייזר', 'L'], flareBtn: ['flare', 'נוריות', 'F', 'flareN'], airBtn: ['air', 'מטוס', 'B', 'airN'], hurryBtn: ['hurry', 'זרזו', 'G'] };
function setLbl(id, t, s) { const b = $(id), l = b && b.querySelector('.lbl'); if (!l) return; if (l.textContent !== t) { l.textContent = t; b.setAttribute('aria-label', t); } const q = b.querySelector('.ls'); if (s && q.textContent !== s) q.textContent = s; }
function hudIcons() {
  for (const id in HBTN) {
    const b = $(id), [ic, s, key, cnt] = HBTN[id]; if (b.querySelector('.ico')) continue; const t = b.textContent.trim();
    b.innerHTML = `${ICONS[ic]}<span class="lbl">${t}</span><span class="ls">${s}</span>${cnt ? `<b class="nb" id="${cnt}">0</b>` : ''}${key ? `<kbd>${key}</kbd>` : ''}`; b.setAttribute('aria-label', t);
  }
}
function toggleThermal() { // הקשה: כבוי ← לבן חם ← שחור חם ← צבעוני ← כבוי
  if (!upv('thermal')) { radio('אין מצלמה תרמית — אפשר לקנות בחנות', 'warn'); return; }
  const i = TH_PALS.indexOf(SET.thPal || 'wh');
  if (!thermal) { thermal = true; SET.thPal = 'wh'; } else if (i < TH_PALS.length - 1) SET.thPal = TH_PALS[i + 1]; else { thermal = false; SET.thPal = 'wh'; }
  saveSet(); thLabel(); SFX.click();
}
function toggleAlt() {
  if (!drone || drone.down) return;
  drone.altHigh = !drone.altHigh; setLbl('altBtn', drone.altHigh ? 'גובה: רב' : 'גובה: נמוך', drone.altHigh ? 'גובה רב' : 'גובה'); $('altBtn').classList.toggle('on', drone.altHigh);
  radio(drone.altHigh ? 'גובה רב: מחוץ לטווח מקלעי נ״מ, תמונה רחוקה יותר' : 'גובה נמוך: תמונה חדה וירי מדויק יותר'); SFX.click();
}
function toggleLaser() {
  if (!M || M.over) return;
  if (!upv('laser')) { radio('אין מסמן לייזר — אפשר לקנות בחנות', 'warn'); return; }
  if (M.laser) { M.laser = null; radio('הלייזר כובה'); }
  else {
    const c = lockCandidate(45); if (!c) { radio('כוונו על מטרה ולחצו ״לייזר״ כדי לסמן אותה', 'warn'); return; }
    M.laser = c; SFX.lock(); radio(`${label(c)} מסומן בלייזר — טילים ופצצות יינעלו עליו`, 'good');
  }
  $('laserBtn').classList.toggle('on', !!M.laser);
}
function hurry() {
  if (!M || M.over) return;
  const sq = squads.find(q => q.state === 'move' && squadLead(q)); if (!sq) { radio('אין כוח בתנועה', 'warn'); return; }
  if (M.hurryCd > 0) { radio(`אפשר לזרז שוב בעוד ${Math.ceil(M.hurryCd)} שניות`, 'warn'); return; }
  sq.hurry = 10; sq.halt = false; sq.push = 10; M.hurryCd = 25; SFX.click();
  radio(`כוח ׳${sq.name}׳: קיבלנו, רצים!`, 'friend', true);
}
function toggleOrbit() {
  orbitMode = !orbitMode; $('orbitBtn').classList.toggle('on', orbitMode);
  const b = $('banner'); b.textContent = 'הקישו על המפה — הרחפן יעבור לחוג שם'; b.classList.toggle('hidden', !orbitMode); SFX.click();
}

