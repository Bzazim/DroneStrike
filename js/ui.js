'use strict';
/* DroneStrike — ממשק: מסכים, חנות, תדריך, סיכום ו־HUD. נטען מ־index.html לפי הסדר; כל הקבצים חולקים את אותו מרחב גלובלי. */
/* =====================================================================
   ממשק: תפריט, בסיס (משימות/האנגר/חנות), תדריך, סיכום, HUD וקלט
   ===================================================================== */
const UI = {};
function showScreen(html, keepScroll) {
  const s = $('screen'), y = s.scrollTop; s.classList.toggle('na', !!keepScroll); s.innerHTML = html; s.classList.remove('hidden'); s.scrollTop = keepScroll ? y : 0; watchArt();
}
function hideScreen() { $('screen').classList.add('hidden'); }
function showModal(html, keepScroll) {
  const m = $('modal'), old = m.querySelector('.sheet'), y = old ? old.scrollTop : 0;
  m.innerHTML = `<div class="sheet${keepScroll ? ' na' : ''}">${html}</div>`; m.classList.remove('hidden');
  if (keepScroll) m.querySelector('.sheet').scrollTop = y; watchArt();
}
function hideModal() { $('modal').classList.add('hidden'); $('modal').innerHTML = ''; }
function closeModal() { if (M && !M.over && paused) UI.pause(); else hideModal(); }
function toast(t) {
  const el = $('toast'); el.textContent = t; el.classList.remove('hidden'); el.style.opacity = '1';
  clearTimeout(toast.t); toast.t = setTimeout(() => { el.style.opacity = '0'; setTimeout(() => el.classList.add('hidden'), 400); }, 1800);
}
/* רכיבים אחידים לכל המסכים: כותרת חלון, לשוניות משנה, מתג ואריחי נתונים */
const shHead = (t, sub, close = 'closeModal()') => `<div class="shh"><div><h2>${t}</h2>${sub ? `<p class="note">${sub}</p>` : ''}</div><button class="bx" onclick="${close}" aria-label="סגירה">✕</button></div>`;
const subTabs = (cats, cur, fn) => `<div class="scats" role="tablist" style="--c:${cats.length}">${cats.map(([k, n, ic, c]) => `<button class="scat ${k === cur ? 'on' : ''}" role="tab" aria-selected="${k === cur}" onclick="${fn}('${k}')">${uIco(ic)}<span>${n}</span>${c !== undefined && c !== '' ? `<small>${c}</small>` : ''}</button>`).join('')}</div>`;
const sw = (on, act, label) => `<button class="sw ${on ? 'on' : ''}" role="switch" aria-checked="${!!on}" aria-label="${label}" onclick="${act}"><i></i></button>`;
const tiles = a => `<div class="tiles">${a.map(([l, v, c]) => `<div><small>${l}</small><b class="${c || ''}">${v}</b></div>`).join('')}</div>`;
const subScroll = () => { const e = document.querySelector('.scats'), sc = $('screen'); if (!e) return; const y = e.offsetTop + e.parentElement.offsetTop - 70; if (sc.scrollTop > y) sc.scrollTop = y; };
function confirmBox(text, okText, onOk) {
  UI._ok = () => { hideModal(); onOk(); };
  showModal(`${shHead(text, '', 'hideModal()')}<div class="two"><button class="btn red" onclick="UI._ok()">${okText}</button><button class="btn" onclick="hideModal()">ביטול</button></div>`);
}

/* ---------- לוח משימות ואזורים ---------- */
function newCard(type, zone, r) {
  r = r || Math.random; const th = S && upv('thermal') > 0, q = r();
  const tod = q < 0.5 ? 'day' : q < 0.62 ? 'dawn' : (q < 0.82 || !th) ? 'dusk' : 'night';
  return { type, zone, tod, seed: (r() * 2 ** 31) | 0, name: opName(r), mods: rollMods(zone, type, r), ch: rollChallenge(type, r) };
}
const starKey = (r, i) => r + ':' + i;
const starsTxt = n => '★'.repeat(n) + '☆'.repeat(3 - n);
const cardBonus = c => (c.mods || []).reduce((a, k) => a + MODS[k].bonus, 0) + (c.tod === 'night' ? NIGHT_BONUS : 0);
const modTags = c => (c.mods || []).map(k => `<span class="tag w" title="${esc(MODS[k].desc)}">${MODS[k].icon} ${MODS[k].name}</span>`).join('');
function boardTypes(r) { const t = shuffle(REGION_TYPES[r].slice()).slice(0, BOARD_N); while (t.length < 3) t.push('strike'); return t; }
function ensureBoard(r) { r = r || S.region; if (!S.boards[r] || !S.boards[r].length) S.boards[r] = boardTypes(r).map(t => newCard(t, r)); }
function campCard(r, i) {
  if (i === undefined) i = S.camp[r];
  const st = CAMPAIGN[r].stages[i]; if (!st) return null;
  const seed = (ZORDER.indexOf(r) * 1000 + i * 37 + 12345) | 0, c = newCard(st.type, r, mulberry32(seed * 7 + 3));
  c.name = st.name; c.camp = true; c.stage = i; c.diff = st.diff; c.replay = i < S.camp[r];
  c.seed = seed; if (c.tod === 'night' && !upv('thermal')) c.tod = 'dusk';
  if (r === 'gaza' && i === 0) { c.mods = []; c.tod = 'day'; } // השלב הראשון ביום ובלי תנאים קשים
  return c;
}
/* ---------- תפריט ראשי ---------- */
function showMenu() {
  TAB = '';
  $('hud').classList.add('hidden'); hideModal();
  if (M || !WD) demoInit();
  const sv = loadSave(), has = !!sv;
  const id = pick(['hawk', 'eagle', 'shadow', 'phantom', 'viper']);
  showScreen(`<div class="wrap mm"><div class="logo">Drone<i>Strike</i></div>
    <div class="sub">חמ״ל רחפנים — תקיפה · סיוע לכוחות · חילוץ חטופים · סיור ומעקב</div>
    <div class="mdr" id="stage" style="--ac:${DRONE_ACC[id]}"><svg viewBox="36 22 248 134" role="img" aria-label="${DRONES[id].name}"><g class="ashadow"><ellipse cx="160" cy="146" rx="62" ry="6" fill="#000" opacity=".4"/></g><g class="afloat" id="heroG"></g></svg></div>
    <div class="menu">
      ${has ? '<button class="btn pri big2" onclick="UI.cont()">המשך<small>' + rankOf(sv.xp || 0) + ' · ' + (ZONES[sv.region] || ZONES.gaza).name + ' · <bdi>' + fmtMoney(sv.money) + '</bdi></small></button>' : ''}
      <button class="btn ${has ? '' : 'pri big2'}" onclick="UI.newGame()">משחק חדש</button>
      <div class="two"><button class="btn" onclick="UI.help()">${uIco('help')} איך משחקים</button><button class="btn" onclick="UI.settings()">${uIco('gear')} הגדרות</button></div>
    </div>
    <p class="note" style="text-align:center;margin-top:24px">8 אזורים · 18 סוגי משימות · 9 רחפנים</p></div>`);
  HERO.id = null; heroStart(id);
}
UI.cont = () => { auInit(); S = loadSave() || newSave(); if (S.tut === undefined) S.tut = S.stats.done > 0 ? 9 : 0; for (const r of ZORDER) S.camp[r] = S.camp[r] || 0; S.best = S.best || {}; if (!regionOpen(S.region)) S.region = 'gaza'; ensureBoard(); save(); showBase('missions'); };
UI.newGame = () => {
  auInit();
  const go = () => { S = newSave(); S.tut = 0; ensureBoard(); save(); showBase('missions'); UI.welcome(); };
  if (loadSave()) confirmBox('להתחיל משחק חדש? ההתקדמות הקיימת תימחק.', 'משחק חדש', go); else go();
};

/* ---------- בסיס ---------- */
let TAB = 'missions';
function showBase(tab) {
  const same = tab === TAB; if (tab) TAB = tab;
  M = null; drone = null; $('hud').classList.add('hidden'); hideModal();
  if (!WD) demoInit();
  const tabs = `<nav class="tabs main" aria-label="ניווט ראשי">${[['missions', 'משימות'], ['hangar', 'האנגר'], ['shop', 'חנות'], ['pilot', 'טייס']].map(([k, n]) => `<button class="tab ${TAB === k ? 'on' : ''}" ${TAB === k ? 'aria-current="page"' : ''} onclick="showBase('${k}')">${uIco(k)}<span>${n}</span>${k === 'pilot' && perkPts() > 0 ? '<i class="dot"></i>' : ''}</button>`).join('')}</nav>`;
  const hdr = `<div class="wrap hd"><div class="hdr"><div class="t">${GAME_NAME}</div>${tabs}<div class="chips"><button class="chip rk" onclick="showBase('pilot')">${uIco('pilot')}<span>${rankOf(S.xp)}</span></button>
    <span class="chip mny" aria-label="תקציב">${uIco('coin')}<b class="${S.money < 0 ? 'neg' : ''}">${fmtMoney(S.money)}</b></span></div><button class="mbtn" onclick="UI.menu()" aria-label="תפריט">${uIco('menu')}</button></div></div>`;
  const body = TAB === 'missions' ? missionsHTML() : TAB === 'hangar' ? hangarHTML() : TAB === 'pilot' ? pilotHTML() : shopHTML();
  showScreen(`${hdr}<div class="wrap">${body}</div>`, same);
  if (TAB === 'hangar') heroStart(hangarSel());
  for (const q of ['.zones .on', '.track .cur']) { const e = document.querySelector(q), c = e && e.parentElement; if (c) { const a = e.getBoundingClientRect(), b = c.getBoundingClientRect(); c.scrollLeft += a.left + a.width / 2 - b.left - b.width / 2; } }
}
UI.menu = () => showModal(`${shHead('תפריט')}<div class="menu"><button class="btn" onclick="UI.settings()">${uIco('gear')} הגדרות</button><button class="btn" onclick="UI.help()">${uIco('help')} איך משחקים</button><button class="btn" onclick="showMenu()">${uIco('menu')} חזרה למסך הפתיחה</button></div>`);
function missionsHTML() {
  ensureBoard();
  const reg = S.region, Z = ZONES[reg], C = CAMPAIGN[reg], done = S.camp[reg], st = C.stages;
  const chips = ZORDER.map(r => { const open = regionOpen(r);
    return `<button class="tab ${r === reg ? 'on' : ''}" ${open ? `onclick="UI.region('${r}')"` : 'disabled'} style="${open ? '' : 'opacity:.5'}">${open ? '' : uIco('lock')}${ZONES[r].name}${open ? ` <span class="zp" aria-label="${S.camp[r]} מתוך 5">${[0, 1, 2, 3, 4].map(i => `<i class="${i < S.camp[r] ? 'f' : ''}"></i>`).join('')}</span>` : ''}</button>`; }).join('');
  const locked = ZORDER.filter(r => !regionOpen(r) && regionOpen(CAMPAIGN[r].need[0])).map(r => `${ZONES[r].name} — נפתח אחרי ${CAMPAIGN[r].need[1]} שלבים ב${ZONES[CAMPAIGN[r].need[0]].name}`);
  const track = `<div class="track">${st.map((x, i) => { const sn = S.stars[starKey(reg, i)] || 0, ok = i < done, cur = i === done;
    return `<${ok || cur ? 'button' : 'div'} class="stg ${ok ? 'ok' : cur ? 'cur' : ''}" ${ok ? `onclick="UI.briefCamp(${i})" title="משחק חוזר לשיפור הכוכבים"` : cur ? 'onclick="UI.briefCamp()"' : ''}><span class="n">${ok || cur ? mIco(x.type) : uIco('lock')}</span><span>${x.name}</span>${ok ? `<span class="ss">${starsTxt(sn)}</span>` : ''}</${ok || cur ? 'button' : 'div'}>`; }).join('')}</div>`;
  const pct = c => cardBonus(c) ? `כולל +${Math.round(cardBonus(c) * 100)}% על תנאים` : '';
  const aaT = d => `<span class="tag ${Z.aa >= 1 && d ? 'w' : ''}">נ״מ: ${aaLabel(d, reg)}</span>`;
  const cc = done < st.length ? (() => { const x = st[done], T = MTYPES[x.type], c = campCard(reg);
    return mCard({ type: x.type, cls: 'feat wide', click: 'UI.briefCamp()', ac: 'var(--acc)', art: missionArt(x.type, reg, c.seed, c.tod), badge: `מערכה · שלב ${done + 1}/5`, title: x.name, sub: `${T.name} · ${Z.name}`, diff: x.diff, price: fmtMoney(T.base * DIFFS[x.diff].mult * CAMP_MULT * (1 + cardBonus(c))), priceL: `תגמול מערכה ×${CAMP_MULT}`,
      tags: todTag(c.tod) + aaT(x.diff) + modTags(c), desc: T.desc, foot: `<span>${pct(c)}</span><span class="go">לתדריך ◂</span>` }); })()
    : mCard({ type: 'defend', cls: 'wide', art: missionArt('defend', reg, 99, 'dawn'), badgeL: '✔ הושלמה', badgeC: 'g', title: `המערכה ב${Z.name} הושלמה`, sub: 'כל חמשת השלבים', desc: 'אפשר לשחק שוב שלבים לשיפור כוכבים, או להמשיך במשימות הנוספות.' });
  const N = nemOf(reg), iv = S.intel[reg] || 0, ready = iv >= INTEL_PIECES.length, bd = Math.min(4, 1 + N.lvl);
  const board = mCard({ type: 'boss', cls: ready ? 'feat' : 'mini', click: ready ? 'UI.briefBoss()' : '', ac: ready ? 'var(--bad)' : 'var(--warn)', art: missionArt('boss', reg, 31, 'night'), badge: ready ? 'זמינה!' : `מודיעין ${iv}/${INTEL_PIECES.length}`, title: `הרשת של ׳${N.name}׳`, sub: N.lvl > 1 ? `ברח ${N.esc} פעמים · שמירה ${'▮'.repeat(N.lvl)}` : 'מפקד הרשת באזור',
    diff: ready ? bd : undefined, price: ready ? fmtMoney(MTYPES.boss.base * DIFFS[bd].mult * 2) + '+' : '', tags: INTEL_PIECES.map((x, i) => `<span class="tag ${i < iv ? 'g' : ''}">${i < iv ? '✔ ' + x : '? ' + x}</span>`).join(''),
    desc: ready ? `<b style="color:var(--bad)">המודיעין הושלם — ׳${N.name}׳ אותר במפקדה.</b>` : `כל משימה שמושלמת באזור חושפת חלק ברשת (שלושה כוכבים — שניים). כשהלוח מלא, נפתחת משימה נגד ׳${N.name}׳ עצמו. אם תפגשו אותו קודם — חסלו אותו לפני שיברח.`, foot: ready ? '<span></span><span class="go">לתדריך ◂</span>' : '' });
  const pl = pressureLvl(), pc = pl === 2 ? 'var(--bad)' : pl ? 'var(--warn)' : 'var(--acc2)';
  const info = `<div class="zbar"><div class="zd"><b>${Z.name}</b> ${Z.desc} · איום נ״מ ${Z.threat}</div><div class="zp2 ${pl ? 'hot' : ''}" style="--k:${pc}"><span>לחץ בינלאומי <b>${Math.round(S.pressure || 0)}%</b></span>${meter((S.pressure || 0) / 100, pc)}${pl ? `<small>${pl === 2 ? 'אין אישור לפצצות ולתקיפות מטוס' : 'אין אישור לתקיפות מטוס'}</small>` : ''}</div></div>`;
  const d = dailyCard(), dDone = S.daily && S.daily.date === d.daily, dT = MTYPES[d.type], dl = S.stats.done < 3;
  const daily = mCard({ type: d.type, cls: 'mini', click: dl ? '' : 'UI.briefDaily()', ac: 'var(--gold)', art: missionArt(d.type, d.zone, d.seed, d.tod), badge: '☀ יומי', badgeL: dDone ? `שיא: ${S.daily.best.toLocaleString('en-US')}` : '', badgeC: 'g', lock: dl ? `נפתח אחרי 3 משימות מוצלחות (${S.stats.done}/3)` : '', title: `מבצע יומי · ${d.name.slice(5)}`, sub: `${dT.name} · ${ZONES[d.zone].name}`,
    diff: d.diff, price: fmtMoney(dT.base * DIFFS[d.diff].mult) + '+', tags: todTag(d.tod) + modTags(d), desc: 'אותה משימה לכל השחקנים היום. התגמול המלא בפעם הראשונה, ואחר כך אפשר לשחק שוב לשיפור הניקוד.', foot: `<span>${dDone ? `הניקוד שלכם היום: ${S.daily.best.toLocaleString('en-US')}` : 'עוד לא שיחקתם היום'}</span>${dl ? '' : '<span class="go">לתדריך ◂</span>'}` });
  const sl = rankIdx(S.xp) < 2, sb = (S.best.surv && S.best.surv[reg]) || 0;
  const surv = mCard({ type: 'survival', cls: 'mini', click: sl ? '' : 'UI.briefSurv()', ac: 'var(--friend)', art: missionArt('survival', reg, 5, 'dusk'), badge: '∞ הישרדות', badgeL: sb ? `שיא: ${sb} גלים` : '', badgeC: 'y', lock: sl ? `נפתח בדרגה ״${rankName(2)}״` : '', title: `הישרדות ב${Z.name}`, sub: 'גלים בלי סוף', desc: MTYPES.survival.desc, foot: `<span>שיא: ${sb} גלים</span>${sl ? '' : '<span class="go">לתדריך ◂</span>'}` });
  return `<div class="zones">${chips}</div>${info}
  ${locked.length ? `<p class="note">${locked.join(' · ')}</p>` : ''}
  ${S.money < 0 ? '<p class="note" style="color:var(--bad)">התקציב במינוס — רימונים תמיד זמינים בחינם, אז אפשר להמשיך במשימות ולהחזיר את החוב.</p>' : ''}
  <div class="sec">מערכה · ${done < st.length ? `שלב ${done + 1} מתוך ${st.length}` : 'הושלמה'}${done ? '<small class="note">הקשה על שלב שהושלם — משחק חוזר לשיפור כוכבים</small>' : ''}</div>${track}
  <div class="grid mg">${cc}${board}</div>
  <div class="sec">משימות נוספות <small class="note">הקושי לבחירתכם</small><button class="btn sm" style="margin-inline-start:auto" onclick="UI.reroll()">רענון</button></div>
  <div class="grid mg">${S.boards[reg].map((c, i) => { const T = MTYPES[c.type], b = 1 + cardBonus(c), n = S.stats.types[c.type] || 0;
    return mCard({ type: c.type, click: `UI.brief(${i})`, n: i, art: missionArt(c.type, c.zone, c.seed, c.tod), badge: n ? '' : 'סוג חדש!', title: T.name, sub: `מבצע ׳${esc(c.name)}׳`, cls: 'mini', priceL: 'תגמול לפי הקושי', price: `${fmtMoney(T.base * b)} – ${fmtMoney(T.base * 5 * b)}`, tags: todTag(c.tod) + modTags(c), desc: T.desc, foot: `<span>${n ? `הושלם ${n}×` : ''}</span><span class="go">לתדריך ◂</span>` });
  }).join('')}</div>
  <div class="sec">מצבים מיוחדים</div><div class="grid mg">${daily}${surv}</div>`;
}
UI.region = r => { if (!regionOpen(r)) return; S.region = r; ensureBoard(r); save(); SFX.click(); showBase('missions'); };
let PCAT = 'perks', HCAT = 'fleet'; // הלשונית הפתוחה במסך הטייס ובהאנגר
UI.pcat = k => { PCAT = k; SFX.click(); showBase('pilot'); subScroll(); }; UI.hcat = k => { HCAT = k; SFX.click(); showBase('hangar'); subScroll(); };
function pilotHTML() {
  const i = rankIdx(S.xp), cur = RANKS[i][0], nx = RANKS[i + 1], pts = perkPts();
  const bar = nx ? (S.xp - cur) / (nx[0] - cur) : 1;
  const perks = PERKS.map(p => { const lv = perk(p.id), can = pts > 0 && lv < p.max;
    return `<div class="card prk"><div class="pt"><h3>${p.name}</h3><p>${p.desc}</p></div><div class="pa"><div class="lvl">${Array.from({ length: p.max }, (_, k) => `<i class="${k < lv ? 'f' : ''}"></i>`).join('')}</div>
      ${lv >= p.max ? '<span class="tag g">רמה מרבית</span>' : `<button class="btn sm pri" ${can ? '' : 'disabled'} onclick="UI.perk('${p.id}')">שדרוג</button>`}</div></div>`; }).join('');
  const got = ACHIEVEMENTS.filter(a => S.ach[a.id]).length;
  const ach = ACHIEVEMENTS.map(a => { const on = !!S.ach[a.id]; return `<div class="card ach ${on ? '' : 'no'}">${medal(a.icon, on)}<div><h3>${a.name}</h3><p>${a.desc}</p></div></div>`; }).join('');
  const st = S.stats, h = Math.floor(st.time / 3600), m = Math.floor(st.time % 3600 / 60), totStars = Object.values(S.stars).reduce((a, b) => a + b, 0);
  const types = Object.keys(MTYPES).map(t => `<div><span>${MTYPES[t].name}:</span> ${st.types[t] || 0}</div>`).join('');
  return `<div class="card pcard">${bustSVG('pilot')}<div style="display:flex;flex-direction:column;gap:7px"><h3 style="font-size:22px">${rankOf(S.xp)}</h3>
      <span class="note">${nx ? `${S.xp.toLocaleString('en-US')} / ${nx[0].toLocaleString('en-US')} ניסיון · הדרגה הבאה: ${nx[1]}` : `${S.xp.toLocaleString('en-US')} ניסיון · הדרגה הגבוהה ביותר`}</span>
      ${meter(bar, 'linear-gradient(90deg,var(--acc2),var(--acc))')}</div></div>
    ${subTabs([['perks', 'יכולות', 'star', pts || ''], ['ach', 'הישגים', 'medal', `${got}/${ACHIEVEMENTS.length}`], ['stats', 'סטטיסטיקה', 'bars']], PCAT, 'UI.pcat')}
    ${PCAT === 'perks' ? `<p class="note">${pts > 0 ? `<b style="color:var(--gold)">${pts} נקודות פנויות.</b> ` : 'אין נקודות פנויות. '}כל דרגה חדשה נותנת נקודת יכולת.</p><div class="grid">${perks}</div>` : PCAT === 'ach' ? `<p class="note">כל הישג: +${ACH_XP} ניסיון.</p><div class="grid ag">${ach}</div>` : `
    <div class="card"><div class="stat"><div><span>הצלחות:</span> ${st.done}</div><div><span>כישלונות:</span> ${st.failed}</div><div><span>זמן טיסה:</span> ${h ? h + ' ש׳ ' : ''}${m} דק׳</div><div><span>הרווחתם:</span> ${fmtMoney(st.earned)}</div>
      <div><span>חמושים שחוסלו:</span> ${st.kills}</div><div><span>אזרחים שנפגעו:</span> ${st.civ}</div><div><span>כוכבים שנאספו:</span> ${st.stars}</div><div><span>כוכבי מערכה:</span> ${totStars}/${ZORDER.length * 15}</div>
      <div><span>רצף נוכחי:</span> ${st.streak}</div><div><span>רצף שיא:</span> ${st.bestStreak}</div><div><span>משימות נקיות:</span> ${st.cleanWins}</div><div><span>הצלחות עם תפנית:</span> ${st.twistWins}</div></div>
      <div class="sec" style="margin-top:6px">הצלחות לפי סוג</div><div class="stat">${types}</div></div>`}`;
}
UI.perk = id => { const p = PERKS.find(x => x.id === id); if (perkPts() <= 0 || perk(id) >= p.max) return; S.perks[id] = perk(id) + 1; SFX.buy(); save(); toast(`${p.name}: רמה ${S.perks[id]}`); showBase('pilot'); };
/* ---------- האנגר: הרחפן הנבחר, הצי, מחסן החימוש והמערכות ---------- */
const DMAX = { pay: 110, hp: 220, sensor: 760, speed: 62 };
function droneStats(k) {
  const D = DRONES[k], bar = (l, v, m, t) => `<div class="sbar"><span>${l}</span><i><b style="width:${Math.round(clamp(v / m, 0.04, 1) * 100)}%"></b></i><span>${t}</span></div>`;
  return `<div class="sbars">${bar('מטען', payOf(k), DMAX.pay, payOf(k) + ' ק״ג')}${bar('עמידות', D.hp * upv('armor'), DMAX.hp * 1.5, Math.round(D.hp * upv('armor')))}${bar('חיישן', D.sensor, DMAX.sensor, D.sensor + ' מ׳')}${bar('מהירות', D.speed, DMAX.speed, D.speed)}${bar('חמקנות', 1.3 - (D.stealth || 1), 0.9, D.stealth < 0.7 ? 'גבוהה' : D.stealth < 1 ? 'בינונית' : 'נמוכה')}</div>`;
}
const clsName = c => ['', 'רימונים, משוטטות ומקלע', 'גם טילים ומקלע כבד', 'גם פצצות'][c];
function fleetCard(k, sel, act) {
  const D = DRONES[k], own = !!S.drones[k], lk = droneLocked(k);
  return `<button class="fc ${k === sel ? 'on' : ''} ${lk ? 'lk' : ''}" ${lk ? '' : `onclick="${act}('${k}')"`} aria-label="${D.name}"><div class="art">${droneArt(k)}${lk ? `<div class="lockov">${LOCK}נפתח בדרגה<br>${rankName(D.rank)}</div>` : !own ? `<span class="badge y">${fmtMoney(priceOf(D.price))}</span>` : ''}</div>
    <div class="nm">${D.name}<small>${own ? 'בצי' : lk ? 'נעול' : 'בחנות'}</small></div></button>`;
}
let HSEL = null;
const hangarSel = () => HSEL && DRONES[HSEL] ? HSEL : S.drones[S.lastDrone] ? S.lastDrone : 'wasp';
UI.hstep = d => { const i = DORDER.indexOf(hangarSel()); UI.hsel(DORDER[(i + d + DORDER.length) % DORDER.length]); };
function hangarHTML() {
  const sel = hangarSel(), D = DRONES[sel], own = !!S.drones[sel], lk = droneLocked(sel);
  const hero = `<div class="hero" style="--ac:${DRONE_ACC[sel]}"><div style="position:relative;display:grid">${heroArt(sel).replace(/<\/div>$/, `<div class="sttl"><b>${D.name}</b><small>${DRONE_CODE[sel]}</small></div></div>`)}<div class="stage" style="position:absolute;inset:0;min-height:0;aspect-ratio:auto;background:none;pointer-events:none"><button class="arr p" style="pointer-events:auto" onclick="UI.hstep(-1)" aria-label="הרחפן הקודם">›</button><button class="arr nx" style="pointer-events:auto" onclick="UI.hstep(1)" aria-label="הרחפן הבא">‹</button></div></div><div class="hinf">
      <h2 style="font-size:19px">${D.type}</h2><p class="note" style="font-size:13.5px;color:#c4d2c8;margin:0">${D.desc}</p>
      ${droneStats(sel)}
      <div class="tags"><span class="tag g">${clsName(D.cls)}</span>${D.autoFlare ? '<span class="tag g">נוריות אוטומטיות</span>' : ''}${D.fiber ? '<span class="tag g">חסין לשיבוש · כבל 650 מ׳</span>' : ''}<span class="tag">שיקום: ${fmtMoney(D.repair * upv('crew') * (perk('repair') ? 0.7 : 1))}</span></div>
      <div style="display:flex;gap:8px;margin-top:auto;padding-top:6px">${own ? (S.lastDrone === sel ? '<span class="picked">✔ נבחר לטיסה הבאה</span>' : `<button class="btn pri sm" onclick="UI.pickDrone('${sel}')">בחירה לטיסה הבאה</button>`)
        : lk ? `<span class="tag w" style="padding:10px 14px;font-size:14px">${uIco('lock')} נפתח בדרגה ״${rankName(D.rank)}״</span>` : `<button class="btn pri sm" ${S.money < priceOf(D.price) ? 'disabled' : ''} onclick="UI.buyDrone('${sel}','hangar')">קנייה · ${fmtMoney(priceOf(D.price))}</button>`}</div></div></div>`;
  const fleet = DORDER.map(k => fleetCard(k, sel, 'UI.hsel')).join('');
  const am = WORDER.map(k => { const W = WEAPONS[k], n = W.free ? '∞' : S.ammo[k] || 0, lkW = weaponLocked(k);
    return `<div class="card img ${n ? '' : 'nil'}"><div class="art">${weaponArt(k)}${lkW ? `<div class="lockov">${LOCK}נפתח בדרגה ${rankName(W.rank)}</div>` : `<span class="badge l ${n ? 'y' : ''}">במלאי: ${n}</span>`}</div><div class="cb"><h3 style="font-size:14.5px">${W.name}</h3>
      <div class="pc"><div class="pro">＋ ${W.pro}</div><div class="con">－ ${W.con}</div></div></div></div>`; }).join('')
    + `<div class="card img"><div class="art">${weaponArt('air')}<span class="badge l ${S.air ? 'y' : ''}">במלאי: ${S.air}</span></div><div class="cb"><h3 style="font-size:14.5px">תקיפת מטוס</h3><div class="pc"><div class="pro">＋ הרס גדול מאוד</div><div class="con">－ 7 שניות המתנה, אסורה בלחץ גבוה</div></div></div></div>`;
  const ups = UPGRADES.map(u => { const lv = S.up[u.id] || 0, mx = u.levels.length - 1;
    return `<div class="card img ${lv ? '' : 'nil'}"><div class="art">${upgradeArt(u.id)}<span class="badge l ${lv ? 'g' : ''}">${u.show(upv(u.id))}</span></div><div class="cb"><h3 style="font-size:14px">${u.name}</h3><div class="lvl">${Array.from({ length: mx }, (_, i) => `<i class="${i < lv ? 'f' : ''}"></i>`).join('')}</div></div></div>`; }).join('');
  return `${hero}${subTabs([['fleet', 'הצי', 'drone', `${DORDER.filter(k => S.drones[k]).length}/${DORDER.length}`], ['ammo', 'מחסן חימוש', 'ammo'], ['sys', 'מערכות', 'sensor']], HCAT, 'UI.hcat')}
    ${HCAT === 'fleet' ? `<div class="fleet">${fleet}</div>` : HCAT === 'ammo' ? `<div class="grid wgrid">${am}</div>` : `<div class="grid ugrid">${ups}</div>`}`;
}
UI.hsel = k => { HSEL = k; SFX.click(); showBase('hangar'); };
UI.pickDrone = k => { if (!S.drones[k]) return; S.lastDrone = k; save(); SFX.buy(); toast(`״${DRONES[k].name}״ ייצא למשימה הבאה`); showBase('hangar'); };
function shopHTML() {
  const m = S.money, cls = maxOwnedCls(), ri = rankIdx(S.xp);
  const drones = DORDER.filter(k => !S.drones[k]).map(k => {
    const D = DRONES[k], lk = droneLocked(k), pr = priceOf(D.price);
    return `<div class="card img"><div class="art">${droneArt(k)}${lk ? `<div class="lockov">${LOCK}נפתח בדרגה ״${rankName(D.rank)}״</div>` : ''}</div><div class="cb"><h3>${D.name} <small class="note">${D.type}</small></h3><p>${D.desc}</p>
      ${droneStats(k)}
      <div class="row"><span class="price">${fmtMoney(pr)}</span>${lk ? `<span class="tag w">דרגה ${D.rank + 1}</span>` : `<button class="btn sm pri" ${m < pr ? 'disabled' : ''} onclick="UI.buyDrone('${k}')">קנייה</button>`}</div></div></div>`;
  }).join('') || '<p class="note">יש לכם את כל הרחפנים.</p>';
  const clsTxt = ['', 'כל רחפן', 'מ״בז״ ומעלה', 'מ״עיט״ ומעלה'];
  const ammo = WORDER.filter(k => !WEAPONS[k].free).map(k => {
    const W = WEAPONS[k], lk = ri < (W.rank || 0), pr = priceOf(W.price);
    return `<div class="card img"><div class="art">${weaponArt(k)}<span class="badge l ${S.ammo[k] ? 'y' : ''}">במלאי: ${S.ammo[k] || 0}</span>${lk ? `<div class="lockov">${LOCK}נפתח בדרגה ״${rankName(W.rank)}״</div>` : ''}</div><div class="cb"><h3>${W.name}</h3><p class="dsc">${W.desc}</p>
      <div class="pc"><div class="pro">＋ ${W.pro}</div><div class="con">－ ${W.con}</div></div>
      <div class="tags"><span class="tag ${cls < W.cls ? 'w' : ''}">${clsTxt[W.cls]}</span><span class="tag">${kgTxt(W.wt * W.step)} ק״ג${W.step > 1 ? ` ל־${W.step}` : ''}</span></div>
      <div class="row"><span class="price">${fmtMoney(pr)} ל־${W.pack}</span>${lk ? `<span class="tag w">דרגה ${W.rank + 1}</span>` : `<button class="btn sm pri" ${m < pr ? 'disabled' : ''} onclick="UI.buyAmmo('${k}')">קנייה</button>`}</div></div></div>`;
  }).join('') + `<div class="card img"><div class="art">${weaponArt('air')}<span class="badge l ${S.air ? 'y' : ''}">במלאי: ${S.air}</span></div><div class="cb"><h3>תקיפת מטוס</h3><p class="dsc">מטוס קרב מטיל פצצה כבדה על נקודת הכוונת, 7 שניות אחרי הקריאה. הרס גדול — היזהרו מכוחות קרובים.</p>
      <div class="row"><span class="price">${fmtMoney(priceOf(AIRSTRIKE_PRICE))}</span><button class="btn sm pri" ${m < priceOf(AIRSTRIKE_PRICE) ? 'disabled' : ''} onclick="UI.buyAir()">קנייה</button></div></div></div>`;
  const upCard = u => {
    const lv = S.up[u.id] || 0, nx = u.levels[lv + 1], lk = ri < (u.rank || 0);
    return `<div class="card img"><div class="art">${upgradeArt(u.id)}${lk ? `<div class="lockov">${LOCK}נפתח בדרגה ״${rankName(u.rank)}״</div>` : ''}</div><div class="cb"><h3>${u.name}</h3><p class="dsc">${u.desc}</p>
      <div class="row"><div class="lvl">${u.levels.slice(1).map((_, i) => `<i class="${i < lv ? 'f' : ''}"></i>`).join('')}</div><span class="note">${u.show(upv(u.id))}${nx ? ' ← ' + u.show(nx.v) : ''}</span></div>
      <div class="row">${nx ? `<span class="price">${fmtMoney(priceOf(nx.price))}</span>${lk ? '<span class="tag w">נעול</span>' : `<button class="btn sm pri" ${m < priceOf(nx.price) ? 'disabled' : ''} onclick="UI.buyUp('${u.id}')">${lv ? 'שדרוג' : 'קנייה'}</button>`}` : '<span class="tag g">רמה מרבית</span>'}</div></div></div>`;
  };
  return `${subTabs(SHOP_CATS.map(([k, n, ic, c]) => [k, n, ic, c()]), SHOPC, 'UI.scat')}
    ${perk('haggle') ? `<p class="note" style="color:var(--acc)">קשרים ברכש: ${perk('haggle') * 10}% הנחה על הכול</p>` : ''}
    ${SHOPC === 'drones' ? `<div class="grid">${drones}</div>` : SHOPC === 'ammo' ? `<div class="grid wgrid">${ammo}</div>`
      : `<div class="grid ugrid">${UPGRADES.filter(u => u.cat === (SHOPC === 'sensor' ? 'sensor' : 'support')).map(upCard).join('')}</div>`}`;
}
/* קטגוריות בחנות: רואים רק קטגוריה אחת בכל פעם, בלי לגלול את כל החנות */
let SHOPC = 'drones';
const SHOP_CATS = [['drones', 'רחפנים', 'drone', () => DORDER.filter(k => !S.drones[k]).length], ['ammo', 'חימוש', 'ammo', () => WORDER.filter(k => !WEAPONS[k].free).length + 1],
  ['sensor', 'חיישנים', 'sensor', () => UPGRADES.filter(u => u.cat === 'sensor' && (S.up[u.id] || 0) < u.levels.length - 1).length], ['support', 'תמיכה', 'support', () => UPGRADES.filter(u => u.cat === 'support' && (S.up[u.id] || 0) < u.levels.length - 1).length]];
UI.scat = k => { SHOPC = k; SFX.click(); showBase('shop'); subScroll(); };
function pay(price) { price = priceOf(price); if (S.money < price) return false; S.money -= price; SFX.buy(); save(); return true; }
UI.buyDrone = (k, back) => { if (droneLocked(k)) return; if (pay(DRONES[k].price)) { S.drones[k] = 1; toast(`נקנה: ${DRONES[k].name}`); showBase(back || 'shop'); } };
UI.buyAmmo = k => { const W = WEAPONS[k]; if (rankIdx(S.xp) < (W.rank || 0)) return; if (pay(W.price)) { S.ammo[k] = (S.ammo[k] || 0) + W.pack; toast(`נקנו ${W.pack} × ${W.name}`); showBase('shop'); } };
UI.buyAir = () => { if (pay(AIRSTRIKE_PRICE)) { S.air++; toast('נקנתה תקיפת מטוס'); showBase('shop'); } };
UI.buyUp = id => { const u = UPGRADES.find(x => x.id === id), lv = S.up[id] || 0, nx = u.levels[lv + 1]; if (rankIdx(S.xp) < (u.rank || 0)) return; if (nx && pay(nx.price)) { S.up[id] = lv + 1; toast(`${u.name}: ${u.show(nx.v)}`); showBase('shop'); } };
UI.reroll = () => { S.boards[S.region] = null; ensureBoard(); save(); SFX.click(); showBase('missions'); };

/* ---------- תדריך ---------- */
let BR = null; // BR.tab: ׳info׳ (המשימה) או ׳gear׳ (רחפן וחימוש)
UI.btab = k => { BR.tab = k; SFX.click(); for (const e of document.querySelectorAll('.bpane')) e.classList.toggle('hidden', e.dataset.k !== k); for (const e of document.querySelectorAll('.btabs .scat')) { const on = e.dataset.k === k; e.classList.toggle('on', on); e.setAttribute('aria-selected', on); } const sh = document.querySelector('.sheet'), t = document.querySelector('.btabs'); if (sh.scrollTop > t.offsetTop) sh.scrollTop = t.offsetTop; watchArt(); };
const briefSum = () => `<b>${DRONES[BR.drone].name}</b><small>${kgTxt(loadKg(BR.load))}/${kgTxt(payOf(BR.drone))} ק״ג</small>`;
const restricted = card => !!(card && (card.mods || []).includes('restrict')) || (pressureLvl() >= 2 && !(card && card.type === 'fortress'));
const compatible = (did, card) => WORDER.filter(k => WEAPONS[k].cls <= DRONES[did].cls && !(restricted(card) && HEAVY.includes(k)));
const kgTxt = v => (Math.round(v * 10) / 10).toLocaleString('en-US');
const loadKg = L => Object.entries(L).reduce((a, [k, n]) => a + n * WEAPONS[k].wt, 0);
const stockOf = k => WEAPONS[k].free ? Infinity : (S.ammo[k] || 0);
function defaultLoad(did, card) { // החימוש האחרון שנבחר לרחפן הזה; אם אין — קצת מכל מה שיש במלאי, ואת השאר ברימונים
  const D = { pay: payOf(did) }, c = compatible(did, card), L = {};
  const last = S.lastLoad && S.lastLoad[did];
  if (last) { // מתאימים למלאי ולמשקל הנוכחיים
    for (const k of WORDER) { if (!last[k] || !c.includes(k)) continue; let n = Math.min(last[k], stockOf(k)); while (n > 0 && loadKg(L) + n * WEAPONS[k].wt > D.pay + 1e-9) n -= WEAPONS[k].step; if (n > 0) L[k] = n; }
    return L;
  }
  const add = (k, n) => { if (!c.includes(k)) return; n = Math.min(n, stockOf(k)); while (n > 0 && loadKg(L) + n * WEAPONS[k].wt > D.pay) n -= WEAPONS[k].step; if (n > 0) L[k] = n; };
  add('bomb', 1); add('missile', 2); add('loiter', 1); add('gun', 100);
  add('grenade', Math.min(10, Math.floor(D.pay - loadKg(L))));
  return L;
}
function maxAdd(k) { const W = WEAPONS[k], free = payOf(BR.drone) - loadKg(BR.load) + 1e-9, n = BR.load[k] || 0; return Math.max(0, Math.min(Math.floor(free / (W.wt * W.step)) * W.step, stockOf(k) - n)); }
UI.brief = i => {
  auInit();
  const card = S.boards[S.region][i], did = S.drones[S.lastDrone] ? S.lastDrone : 'wasp';
  BR = { i, card, diff: S.lastDiff[card.type] || 0, drone: did, load: defaultLoad(did, card) };
  renderBrief(false);
};
UI.briefCamp = i => {
  auInit();
  const card = campCard(S.region, i); if (!card) return; const did = S.drones[S.lastDrone] ? S.lastDrone : 'wasp';
  BR = { camp: true, card, diff: card.diff, drone: did, load: defaultLoad(did, card) };
  renderBrief(false);
};
function briefRows() {
  return compatible(BR.drone, BR.card).map(k => {
    const W = WEAPONS[k], n = BR.load[k] || 0, st = stockOf(k), can = maxAdd(k) >= W.step;
    return `<div class="slotRow wr"><span class="wico">${weaponMini(k)}</span><div class="nm">${W.name}<small>${W.free ? 'ללא הגבלה במלאי' : 'במלאי: ' + st} · ${W.step > 1 ? `${kgTxt(W.wt * W.step)} ק״ג ל־${W.step} כדורים` : `${kgTxt(W.wt)} ק״ג ליחידה`}</small></div>
      <div class="step"><button onclick="UI.load('${k}',-1)" ${n <= 0 ? 'disabled' : ''} aria-label="פחות">−</button><b style="min-width:30px">${n}</b><button onclick="UI.load('${k}',1)" ${can ? '' : 'disabled'} aria-label="עוד">+</button><button onclick="UI.load('${k}',99)" ${can ? '' : 'disabled'} style="width:auto;padding:0 8px;font-size:12px">מקס</button></div>
      <span class="note" style="min-width:52px;text-align:left">${kgTxt(n * W.wt)} ק״ג</span></div>`;
  }).join('');
}
function briefLoadUpd() { // עדכון במקום: רק השורות, המשקל וכפתור ההמראה — בלי לבנות מחדש את כל החלון
  const pay = payOf(BR.drone), used = loadKg(BR.load), r = $('brRows'); if (!r) return renderBrief(true);
  r.innerHTML = briefRows(); $('brKg').textContent = kgTxt(used);
  const f = $('brBar'); f.style.width = Math.min(100, used / pay * 100) + '%'; f.style.background = used / pay > 0.9 ? 'var(--warn)' : 'var(--acc2)';
  $('brGo').disabled = used < 1; $('brSum').innerHTML = briefSum();
  if ($('brRec')) $('brRec').innerHTML = recHTML();
}
function renderBrief(keep) {
  const { card, diff } = BR, T = MTYPES[card.type], Df = DIFFS[diff], D = Object.assign({}, DRONES[BR.drone], { pay: payOf(BR.drone) }), used = loadKg(BR.load), night = card.tod === 'night';
  for (const k of Object.keys(BR.load)) if (!compatible(BR.drone, card).includes(k)) delete BR.load[k];
  const diffs = BR.camp || BR.fixed ? `<button class="diff on" style="grid-column:span 5">${Df.name} — ${card.daily ? 'קבוע במבצע היומי' : BR.fixed ? `קבוע לפי הניסיון של ׳${nemOf(card.zone).name}׳` : 'קבוע בשלב מערכה'}</button>` : DIFFS.map((d, i) => `<button class="diff ${i === diff ? 'on' : ''}" style="--dc:${DCOL[i]}" onclick="UI.setDiff(${i})">${d.name}</button>`).join('');
  const drones = DORDER.filter(k => S.drones[k]).map(k => fleetCard(k, BR.drone, 'UI.setDrone')).join('');
  const rows = briefRows();

  const missing = WORDER.filter(k => WEAPONS[k].cls > D.cls).map(k => WEAPONS[k].short);
  const cb = cardBonus(card), best = card.camp ? S.stars[starKey(card.zone, card.stage)] || 0 : 0;
  const conds = (card.mods || []).map(k => `<div class="slotRow"><div class="nm"><b style="color:var(--warn)">${MODS[k].icon} ${MODS[k].name}</b><small>${MODS[k].desc}</small></div><span class="price">+${Math.round(MODS[k].bonus * 100)}%</span></div>`).join('')
    + (night ? `<div class="slotRow"><div class="nm"><b style="color:#a9b8ff">☾ לילה</b><small>חושך — המצלמה התרמית חיונית. טילי כתף מתקשים לאתר את הרחפן.</small></div><span class="price">+${Math.round(NIGHT_BONUS * 100)}%</span></div>` : '');
  const tab = BR.tab || 'info', warns = [
    ZONES[card.zone].strict && 'כללי פתיחה באש מחמירים: פגיעה באזרחים עולה פי שניים בתגמול ובלחץ הבינלאומי.',
    restricted(card) ? `${(card.mods || []).includes('restrict') ? 'אזור רגיש' : 'לחץ בינלאומי חמור'}: פצצות ותקיפות מטוס לא זמינות.` : pressureLvl() && 'לחץ בינלאומי: תקיפות מטוס לא זמינות.',
    night && !upv('thermal') && 'משימת לילה — בלי מצלמה תרמית כמעט לא רואים.',
    Df.aa * ZONES[card.zone].aa >= 1.5 && 'ייתכנו טילי כתף באזור — כשמופיעה התרעה, לוחצים על ״נוריות״.'].filter(Boolean);
  showModal(`<div class="art bart mc" style="--ac:${DCOL[diff]}">${missionArt(card.type, card.zone, card.seed, card.tod)}<button class="bx" onclick="hideModal()" aria-label="סגירה">✕</button><span class="badge">${pips(diff)}</span>
      <div class="mt"><span class="mi">${mIco(card.type)}</span><div><h2>${T.name}</h2><small>${card.camp ? `שלב ${card.stage + 1}: ` : 'מבצע '}׳${esc(card.name)}׳</small></div></div></div>
    <div class="scats btabs" role="tablist" style="--c:2">${[['info', 'המשימה', 'missions'], ['gear', 'רחפן וחימוש', 'drone']].map(([k, n, ic]) => `<button class="scat ${tab === k ? 'on' : ''}" role="tab" aria-selected="${tab === k}" data-k="${k}" onclick="UI.btab('${k}')">${uIco(ic)}<span>${n}</span></button>`).join('')}</div>
    <div class="bpane ${tab === 'info' ? '' : 'hidden'}" data-k="info">
      <p class="lead">${T.desc}</p>
      ${tiles([['תגמול' + (cb ? ` +${Math.round(cb * 100)}%` : ''), fmtMoney(T.base * Df.mult * (card.camp && !card.replay ? CAMP_MULT : 1)), 'price'], ['כוח אויב', Df.force], ['נ״מ באזור', aaLabel(diff, card.zone)], ['זמן', diff <= 1 ? 'נדיב' : diff <= 2 ? 'רגיל' : 'לחוץ']])}
      <div class="tags"><span class="tag">${ZONES[card.zone].name} · ${ZONES[card.zone].desc}</span>${todTag(card.tod)}${card.replay ? `<span class="tag g">משחק חוזר · שיא: ${starsTxt(best)}</span>` : ''}</div>
      ${warns.length ? `<div class="tips" style="margin-top:10px">${warns.map(t => `<div>${t}</div>`).join('')}</div>` : ''}
      <div class="sec">רמת קושי</div><div class="diffs">${diffs}</div>
      ${diffFeatures(diff).length ? `<ul class="dfl">${diffFeatures(diff).map(t => `<li>${t}</li>`).join('')}</ul>` : '<p class="note" style="margin:8px 0 0">קושי נוח: מודיעין מדויק וכל העזרים פעילים.</p>'}
      ${conds ? `<div class="sec">תנאי משימה</div><div class="card" style="padding:4px 12px">${conds}</div>` : ''}
      <div class="sec">שלושה כוכבים</div><div class="stl"><div>השלמת המשימה</div><div>בלי פגיעה באזרחים ובכוחותינו</div><div>${CHALLENGES[card.ch || 'nodmg'].text}</div></div>
      <div class="sec">מי בשטח</div>${castHTML(card, diff)}
    </div>
    <div class="bpane ${tab === 'gear' ? '' : 'hidden'}" data-k="gear">
      <div class="sec" style="margin-top:4px">רחפן <small class="note">${D.name} · ${D.type}</small></div><div class="dthumbs">${drones}</div>
      <div class="sec">חימוש <small class="note"><span id="brKg">${kgTxt(used)}</span> מתוך ${kgTxt(D.pay)} ק״ג</small></div>
      <div class="meter" style="margin-bottom:6px"><b id="brBar" style="width:${Math.min(100, used / D.pay * 100)}%;background:${used / D.pay > 0.9 ? 'var(--warn)' : 'var(--acc2)'}"></b></div><div id="brRows">${rows}</div>
      ${missing.length ? `<p class="note">לא נתמך ב״${D.name}״: ${missing.join(', ')}</p>` : ''}
      <p class="note">תחמושת שלא תנוצל תחזור למלאי. נוריות: ${upv('flares') + perk('flares')} · תקיפות מטוס: ${restricted(card) || pressureLvl() ? 'אסורות במשימה' : S.air}</p>
      <div id="brRec">${recHTML()}</div>
    </div>
    <div class="gobar"><button class="gsum" id="brSum" onclick="UI.btab('gear')" aria-label="רחפן וחימוש — שינוי">${briefSum()}</button><button class="btn pri" id="brGo" style="flex:1" ${used < 1 ? 'disabled' : ''} onclick="UI.launch()">המראה ▶</button></div>`, keep);
}
UI.briefDaily = () => { auInit(); if (S.stats.done < 3) return; const card = dailyCard(), did = S.drones[S.lastDrone] ? S.lastDrone : 'wasp'; BR = { fixed: true, card, diff: card.diff, drone: did, load: defaultLoad(did, card) }; renderBrief(false); };
UI.briefSurv = () => { auInit(); if (rankIdx(S.xp) < 2) return; const card = newCard('survival', S.region); card.tod = 'day'; const did = S.drones[S.lastDrone] ? S.lastDrone : 'wasp'; BR = { surv: true, card, diff: S.lastDiff.survival || 1, drone: did, load: defaultLoad(did, card) }; renderBrief(false); };
UI.briefBoss = () => {
  auInit(); if ((S.intel[S.region] || 0) < INTEL_PIECES.length) return;
  const card = bossCard(S.region), did = S.drones[S.lastDrone] ? S.lastDrone : 'wasp';
  BR = { fixed: true, card, diff: card.diff, drone: did, load: defaultLoad(did, card) }; renderBrief(false);
};
UI.setDiff = i => { BR.diff = i; renderBrief(true); };
/* ---------- המלצת חמ״ל לחימוש: לפי סוג המשימה, האזור והתנאים ---------- */
// לכל סוג: [נשק, כמות מומלצת, למה]
const REC = {
  strike: [['missile', 2, 'טנדרים ומשגרים'], ['bomb', 2, 'מחסנים ומבנים'], ['loiter', 1, 'מפקד שנמלט ברכב'], ['grenade', 8, 'חמושים ליד היעדים']],
  cas: [['gun', 150, 'חמושים ליד הכוח — בלי לפגוע בו'], ['hmg50', 75, 'מארבים וטנדרים קלים'], ['smoke', 2, 'חיפוי על הכוח כשהוא תחת אש'], ['loiter', 1, 'טנדר חמוש שמגיע']],
  rescue: [['gun', 150, 'שומרים ליד הבניין — בלי להרוס אותו'], ['blade', 1, 'פגיעה מדויקת ליד החטופים'], ['smoke', 2, 'חיפוי על כוח החילוץ'], ['grenade', 6, 'חמושים בשטח פתוח']],
  recon: [['loiter', 1, 'השמדת הרכב ביעד הסופי'], ['missile', 1, 'גיבוי לרכב המטרה']],
  convoy: [['missile', 3, 'משאיות וטנדרים'], ['swarm', 1, 'כמה רכבים בבת אחת'], ['loiter', 2, 'רכבים בתנועה'], ['hmg50', 75, 'טנדרי ליווי']],
  defend: [['hmg50', 100, 'חוליות שמסתערות על המוצב'], ['gun', 150, 'חמושים קרוב לכוחותינו'], ['swarm', 1, 'גל גדול'], ['grenade', 10, 'חוליות בשטח פתוח']],
  launch: [['missile', 3, 'משגרים'], ['loiter', 1, 'משגר שנחשף לרגע'], ['bomb', 1, 'כמה משגרים קרובים']],
  pol: [['blade', 1, 'חיסול מדויק — בלי לפגוע בחשודים חפים מפשע'], ['gun', 100, 'שומרי הראש'], ['grenade', 4, 'גיבוי']],
  knock: [['grenade', 4, 'ירי אזהרה ליד הבית'], ['missile', 2, 'השמדת הבית אחרי הפינוי'], ['bomb', 1, 'הבית קורס בפגיעה אחת']],
  tunnels: [['bunker', 2, 'חודרת לפירים'], ['missile', 2, 'פיר שנמצא'], ['gun', 100, 'חמושים שמגיחים']],
  scoot: [['loiter', 2, 'נעילה על משגר בנסיעה'], ['missile', 2, 'משגר שעוצר לשגר'], ['swarm', 1, 'משגר והמלווים']],
  smuggle: [['missile', 2, 'משאית הברחה'], ['loiter', 1, 'משאית בנסיעה'], ['blade', 1, 'בלי לפגוע במשאיות סמוכות']],
  downed: [['hmg50', 100, 'חוליות שרצות לשרידים'], ['gun', 150, 'חמושים ליד צוות האיסוף'], ['smoke', 2, 'חיפוי על הצוות'], ['grenade', 8, 'חמושים בשטח פתוח']],
  dual: [['missile', 3, 'יעדים מבוצרים'], ['loiter', 1, 'יעד בתנועה'], ['grenade', 8, 'שומרים']],
  survival: [['hmg50', 150, 'גלים של חמושים'], ['swarm', 1, 'גל גדול'], ['gun', 150, 'חמושים קרוב למוצב'], ['smoke', 2, 'חיפוי']],
  boats: [['hmg50', 100, 'סירות נפץ מהירות'], ['loiter', 2, 'נעילה על סירה'], ['gun', 150, 'סירות קרובות']],
  fortress: [['bunker', 2, 'רק חודרת עוברת את הבטון'], ['bomb', 1, 'גיבוי לכניסה'], ['missile', 2, 'עמדות נ״מ']],
  boss: [['bunker', 1, 'מפקדה מבוצרת'], ['missile', 3, 'הרכב המשוריין'], ['loiter', 1, 'ננעלת על הרכב בבריחה'], ['blade', 1, 'המפקד בשטח פתוח']],
};
function recFor(card, diff) {
  let r = (REC[card.type] || REC.strike).map(([w, n, why]) => ({ w, n, why }));
  const mods = card.mods || [], Z = ZONES[card.zone];
  if (card.type === 'strike') { const K = REGION_KINDS[card.zone] || []; if (K.includes('shaft')) r.splice(2, 0, { w: 'bunker', n: 1, why: 'פירי מנהרה' }); if (K.includes('factory')) r.find(x => x.w === 'bomb').n = 3; }
  if (restricted(card)) { r = r.filter(x => !HEAVY.includes(x.w)); if (!r.some(x => x.w === 'blade')) r.unshift({ w: 'blade', n: 1, why: 'אזור רגיש — פגיעה בלי נזק סביבתי' }); }
  if (card.tod === 'night' && !upv('thermal')) r.push({ w: 'illum', n: 2, why: 'לילה בלי תרמי — מאיר את האזור' });
  if (DIFFS[diff].aa * Z.aa >= 1.5) r.push({ w: 'decoyd', n: 1, why: 'הרבה נ״מ — מושך את האש' });
  if (mods.includes('gps')) r.forEach(x => { if (x.w === 'loiter' || x.w === 'blade') x.why += ' (נעילה עלולה להתנתק בשיבוש)'; });
  if (mods.includes('wind')) r.forEach(x => { if (x.w === 'grenade' || x.w === 'bomb') x.why += ' — שימו לב לחץ הרוח'; });
  const seen = new Set(); return r.filter(x => !seen.has(x.w) && seen.add(x.w));
}
function recStatus(x) { // מה מצב הנשק המומלץ לרחפן ולמלאי הנוכחיים
  const W = WEAPONS[x.w], inLoad = BR.load[x.w] || 0;
  if (!compatible(BR.drone, BR.card).includes(x.w)) return W.cls > DRONES[BR.drone].cls ? { t: `דורש ${['', '', '״בז״', '״עיט״'][W.cls]} ומעלה`, c: 'w' } : { t: 'אסור במשימה', c: 'w' };
  if (inLoad) return { t: `✔ טעון ${inLoad}`, c: 'g' };
  if (weaponLocked(x.w)) return { t: `🔒 דרגה ${rankName(W.rank)}`, c: '' };
  if (stockOf(x.w) <= 0) return { t: 'אין במלאי — בחנות', c: 'w' };
  return { t: `במלאי ${stockOf(x.w) === Infinity ? '∞' : stockOf(x.w)}`, c: '' };
}
function recHTML() {
  const r = recFor(BR.card, BR.diff), need = Math.max(...r.map(x => WEAPONS[x.w].cls)), D = DRONES[BR.drone];
  return `<div class="sec">המלצת חמ״ל<button class="btn sm pri" onclick="UI.recLoad()" style="margin-inline-start:auto">טעינת המומלץ</button></div><div class="card" style="padding:6px 10px;gap:4px">
    ${r.map(x => { const st = recStatus(x); return `<div class="slotRow wr" style="border-bottom:1px dashed var(--line);padding:5px 0"><span class="wico">${weaponMini(x.w)}</span><div class="nm"><b style="font-size:13.5px">${WEAPONS[x.w].name}</b><small>${x.why}</small></div><span class="tag ${st.c}">${st.t}</span></div>`; }).join('')}
    ${need > D.cls ? `<p class="note" style="color:var(--warn);margin:2px 0">חלק מההמלצות דורשות רחפן גדול יותר (${['', '', '״בז״', '״עיט״'][need]} ומעלה).</p>` : ''}</div>`;
}
UI.recLoad = () => { // ממלאים לפי ההמלצה — במסגרת המלאי והמשקל — ואת השאר ברימונים
  const L = {}, pay = payOf(BR.drone), c = compatible(BR.drone, BR.card); BR.load = L;
  for (const x of recFor(BR.card, BR.diff)) { if (!c.includes(x.w)) continue; const W = WEAPONS[x.w]; let n = Math.min(x.n, stockOf(x.w)); n = Math.floor(n / W.step) * W.step; while (n > 0 && loadKg(L) + n * W.wt > pay + 1e-9) n -= W.step; if (n > 0) L[x.w] = n; }
  if (c.includes('grenade')) { const n = Math.min(12, Math.floor(pay - loadKg(L))); if (n > 0) L.grenade = (L.grenade || 0) + n; }
  SFX.buy(); toast('נטען החימוש המומלץ'); renderBrief(true);
};
UI.setDrone = k => { BR.drone = k; BR.load = defaultLoad(k, BR.card); renderBrief(true); };
UI.load = (k, d) => { // d: 1 / -1 צעד אחד, 99 = כמה שנכנס
  const W = WEAPONS[k], n = BR.load[k] || 0;
  if (d < 0) BR.load[k] = Math.max(0, n - W.step); else BR.load[k] = n + (d === 99 ? maxAdd(k) : Math.min(W.step, maxAdd(k)));
  if (!BR.load[k]) delete BR.load[k]; SFX.click(); briefLoadUpd();
};
UI.launch = () => {
  const lo = []; for (const k of WORDER) { const n = Math.min(BR.load[k] || 0, stockOf(k)); if (n > 0) lo.push({ w: k, n }); }
  if (!lo.length) return;
  if (!BR.camp && !BR.fixed) S.lastDiff[BR.card.type] = BR.diff; S.lastDrone = BR.drone; S.lastLoad = S.lastLoad || {}; S.lastLoad[BR.drone] = Object.assign({}, BR.load); save();
  const lc = BR; hideModal(); hideScreen(); launchFx(lc.card, lc.drone, lc.diff);
  startMission(BR.card, BR.diff, BR.drone, lo); M.src = BR.camp ? { camp: S.region, stage: BR.card.stage } : BR.card.daily ? { daily: BR.card.daily } : BR.fixed ? { boss: S.region } : BR.surv ? { surv: S.region } : { board: S.region, i: BR.i };
};

/* ---------- סיכום משימה ---------- */
const STAR_BONUS = 250;
/* דירוג ביצועים: ציון 0–100, אות, ופירוט טעויות והזדמנויות */
function perfGrade(r) {
  const st = M.stats, acc = st.shots ? st.hits / st.shots : 1, opt = M.objs.filter(o => o.opt && !o.hidden), optD = opt.filter(o => o.done).length;
  let sc;
  if (M.win) { sc = 34 + r.sn * 11 + Math.round(acc * 14) + (M.dmgTaken ? 0 : 8) + (opt.length ? Math.round(optD / opt.length * 12) : 6); if (M.total < 5000 && !M.holdWin) sc += Math.round(clamp(M.timeLeft / M.total, 0, 0.5) * 16); else sc += 8; }
  else sc = Math.min(32, r.sn * 6 + Math.round(acc * 12) + (M.t > 60 ? 6 : 0));
  sc = clamp(Math.round(sc - st.civ * 8 - st.ff * 10 - (st.decoyHits || 0) * 3), 0, 100);
  const g = sc >= 92 ? 'S' : sc >= 80 ? 'A' : sc >= 64 ? 'B' : sc >= 45 ? 'C' : 'D';
  const bad = [], good = [], miss = (st.shots || 0) - (st.hits || 0);
  if (st.civ) bad.push(`פגעתם ב־${st.civ} אזרחים. ליד אזרחים — מקלע או טיל ״להבים״, ושימו לב לאזהרה ״קרוב ל…״.`);
  if (st.ff) bad.push(`ירי על כוחותינו (${st.ff}). לפני ירי כבד, בדקו שאין סימונים כחולים בעיגול הפגיעה.`);
  if (miss >= 3) bad.push(`${miss} יריות לא פגעו באויב (דיוק ${Math.round(acc * 100)}%). חכו לנעילה, רדו לגובה נמוך, ובדקו את חץ הרוח.`);
  if (st.decoyHits) bad.push(`ירי על פיתיון (${st.decoyHits}). סמנו בתרמי לפני שתוקפים — פיתיון קר.`);
  if (M.dmgTaken) bad.push('הרחפן נפגע. כשיש ירי נ״מ — טפסו לגובה; כשיש טיל באוויר — נוריות מיד.');
  if (M.alerts) bad.push(`תצפיתנים שמעו את הרחפן ${M.alerts > 1 ? M.alerts + ' פעמים' : ''} והחמושים התחבאו. טוסו גבוה ליד אזורי מגורים.`);
  for (const o of opt) if (!o.done && !o.id.startsWith('ch')) bad.push(`הזדמנות שפוספסה: ${o.text.replace(/^בונוס: /, '').replace(/^★ /, '')}.`);
  if (M.win && M.total < 5000 && !M.holdWin && M.timeLeft / M.total < 0.1) bad.push('סיימתם ברגע האחרון — תכננו מסלול בין היעדים מראש.');
  if (M.win && !st.civ && !st.ff) good.push('בלי פגיעה באזרחים ובכוחותינו.');
  if (st.shots >= 3 && acc >= 0.8) good.push(`דיוק גבוה: ${Math.round(acc * 100)}%.`);
  if (M.win && !M.dmgTaken) good.push('הרחפן חזר בלי שריטה.');
  if (opt.length && optD === opt.length) good.push('כל יעדי הבונוס הושלמו.');
  if (M.tw && obj('tw').done) good.push(`התמודדתם עם התפנית: ${TWIST_INFO[M.tw.id].name}.`);
  return { sc, g, acc, bad: bad.slice(0, 5), good: good.slice(0, 4) };
}
function mainDrone() { return !M.drones || M.di === 0 ? { drone, loadout } : M.drones[0]; }
function computeStars() {
  if (!M.win) return [false, false, false];
  return [true, M.stats.civ === 0 && M.stats.ff === 0, !!(M.ch && CHALLENGES[M.ch].ok())];
}
function computeResult() {
  const base = Math.round(MTYPES[M.type].base * M.Df.mult), lines = []; let total = 0;
  const stars = computeStars(), sn = stars.filter(Boolean).length;
  if (M.win) {
    lines.push([`תגמול משימה (${M.Df.name})`, base]); total += base;
    const first = M.card.camp && !M.card.replay;
    if (first) { const cb = Math.round(base * (CAMP_MULT - 1)); lines.push(['תוספת שלב מערכה', cb]); total += cb;
      if (M.card.stage === CAMPAIGN[M.zone].stages.length - 1 && S.camp[M.zone] <= M.card.stage) { lines.push([`סיום המערכה ב${ZONES[M.zone].name}`, CAMP_BONUS]); total += CAMP_BONUS; } }
    if (M.type !== 'recon') { const tb = Math.round(base * 0.25 * clamp(M.timeLeft / M.total, 0, 1)); if (tb > 0) { lines.push(['בונוס זמן', tb]); total += tb; } }
    for (const b of M.bonus) { const v = Math.round(base * b.f); lines.push([b.text, v]); total += v; }
    for (const k of M.mods) { const v = Math.round(base * MODS[k].bonus); lines.push([`תנאי משימה: ${MODS[k].name}`, v]); total += v; }
    if (M.tod === 'night') { const v = Math.round(base * NIGHT_BONUS); lines.push(['משימת לילה', v]); total += v; }
    if (M.card.camp) { const prev = S.stars[starKey(M.zone, M.card.stage)] || 0, nw = Math.max(0, sn - prev); if (nw) { const v = nw * STAR_BONUS * (M.diff + 1); lines.push([`כוכבים חדשים במערכה (${nw})`, v]); total += v; } }
    if (M.stats.civ) { const k = ZONES[M.zone].strict ? 2 : 1, p = -Math.round(base * Math.min(0.4 * k, M.stats.civ * 0.08 * k)); lines.push([`פגיעה באזרחים (${M.stats.civ})${k > 1 ? ' — כללים מחמירים' : ''}`, p]); total += p; }
    if (M.stats.ff) { const p = -Math.round(base * Math.min(0.6, M.stats.ff * 0.15)); lines.push([`ירי על כוחותינו (${M.stats.ff})`, p]); total += p; }
  } else lines.push(['המשימה נכשלה — אין תגמול', 0]);
  if (M.card.daily && M.win && S.daily && S.daily.date === M.card.daily && S.daily.done) { const pos = lines.reduce((a, l) => a + Math.max(0, l[1]), 0), cut = -Math.round(pos * 0.75); lines.push(['מבצע יומי חוזר — 25% מהתגמול', cut]); total += cut; }
  const dr = mainDrone().drone, rep = Math.round((dr.down ? dr.D.repair : dr.D.repair * (1 - dr.hp / dr.mhp)) * upv('crew') * (perk('repair') ? 0.7 : 1));
  if (rep > 0) { lines.push([dr.down ? 'שיקום הרחפן שהופל' : 'תיקון נזקים לרחפן', -rep]); total -= rep; }
  const xp = M.win ? Math.round((60 + 50 * M.diff) * (1 + 0.3 * sn) + (M.tw ? 40 : 0) + M.mods.length * 25) : 20;
  return { lines, total, stars, sn, xp };
}
function showDebrief() {
  if (!M || M.applied) return; M.applied = true;
  paused = false; hideModal();
  for (const B of M.bda || []) { const t = B.t; B.dead = t.k === 'b' ? t.b.ruined : !t.alive; B.after = snap(t.k === 'b' ? t.b.x + t.b.w / 2 : t.x, t.k === 'b' ? t.b.y + t.b.h / 2 : t.y); }
  const r = computeResult(), rk0 = rankIdx(S.xp), st = S.stats;
  S.money += r.total;
  const used = [];
  for (const s of mainDrone().loadout) { const u = s.max - s.n; if (u > 0) used.push(`${WEAPONS[s.w].short} ${u}`); if (!WEAPONS[s.w].free) S.ammo[s.w] = Math.max(0, (S.ammo[s.w] || 0) - u); }
  if (M.airUsed) used.push(`מטוס ${M.airUsed}`);
  let prevStars = 0;
  if (M.win) { st.done++; st.earned += Math.max(0, r.total); st.streak++; st.bestStreak = Math.max(st.bestStreak, st.streak); st.types[M.type] = (st.types[M.type] || 0) + 1; st.stars += r.sn;
    if (!M.stats.civ && !M.stats.ff) st.cleanWins++; if (M.tw) st.twistWins++;
    if (M.src && M.src.camp) { const z = M.src.camp, k = starKey(z, M.card.stage), before = ZORDER.filter(regionOpen); prevStars = S.stars[k] || 0; S.stars[k] = Math.max(prevStars, r.sn); S.camp[z] = Math.max(S.camp[z], M.card.stage + 1); M.newRegions = ZORDER.filter(x => regionOpen(x) && !before.includes(x)); }
    else if (M.src && M.src.board) S.boards[M.src.board][M.src.i] = newCard(M.type, M.src.board); } else { st.failed++; st.streak = 0; }
  st.kills += M.stats.kills; st.civ += M.stats.civ; st.time += M.t;
  const z = M.zone, ivBefore = S.intel[z] || 0; let ivGain = 0;
  if (M.win && M.type !== 'boss' && !M.nemDone) { ivGain = Math.min(INTEL_PIECES.length - ivBefore, 1 + (r.sn >= 3 ? 1 : 0)); S.intel[z] = ivBefore + ivGain; }
  if (!M.win && M.type === 'boss' && !M.nemDone) S.intel[z] = Math.max(2, ivBefore - 2);
  if (M.card.daily) { const sc = M.win ? r.sn * 1000 + Math.max(0, r.total) + M.stats.kills * 20 : 0, prev = S.daily && S.daily.date === M.card.daily ? S.daily : { date: M.card.daily, best: 0, done: false }; M.dailyScore = sc; M.dailyBest = sc > prev.best; S.daily = { date: M.card.daily, best: Math.max(prev.best, sc), done: prev.done || M.win }; }
  const p0 = S.pressure || 0; S.pressure = clamp(p0 + M.stats.civ * 9 * (ZONES[z].strict ? 1.5 : 1) + M.stats.ff * 5 + (M.realAmbHit ? 12 : 0) - (M.win && !M.stats.civ && !M.stats.ff ? 6 : 0) - 1, 0, 100);
  const pD = Math.round(S.pressure - p0);
  S.xp += r.xp;
  const ctx = { win: M.win, stars: r.sn }, newAch = [];
  for (const a of ACHIEVEMENTS) { if (S.ach[a.id]) continue; let ok = false; try { ok = a.test(ctx); } catch (e) { } if (ok) { S.ach[a.id] = Date.now(); S.xp += ACH_XP; newAch.push(a); } }
  const rk1 = rankIdx(S.xp);
  save();
  $('hud').classList.add('hidden');
  const CH = M.ch ? CHALLENGES[M.ch].text : '', P = perfGrade(r);
  const xpOf = x => { const i = rankIdx(x), a = RANKS[i][0], b = RANKS[i + 1] ? RANKS[i + 1][0] : a + 1; return clamp((x - a) / (b - a), 0, 1); };
  const xp1 = xpOf(S.xp), xp0 = rk1 > rk0 ? 0 : xpOf(S.xp - r.xp - newAch.length * ACH_XP), nxR = RANKS[rk1 + 1];
  const starRows = [['השלמת המשימה', r.stars[0]], ['בלי פגיעה באזרחים ובכוחותינו', r.stars[1]], ['אתגר: ' + CH, r.stars[2]]]
    .map(([t, ok]) => `<div style="color:${ok ? 'var(--gold)' : 'var(--dim)'}">${ok ? '★' : '☆'} ${esc(t)}</div>`).join('');
  showScreen(`<div class="wrap" style="max-width:560px"><div class="card ${M.win ? '' : 'lose'}" style="margin-top:2vh">
    <div class="dbh">${missionArt(M.type, M.zone, M.card.seed, M.tod)}<div class="mt"><h2 class="${M.win ? 'pos' : 'neg'}">${M.win ? '✔ המשימה הושלמה' : '✖ המשימה נכשלה'}</h2></div></div>
    ${!M.win ? `<p style="margin:2px 0">${esc(M.reason)}</p>` : ''}
    <p class="note">מבצע ׳${esc(M.card.name)}׳ · ${MTYPES[M.type].name} · ${M.Df.name}${M.mods.length ? ' · ' + M.mods.map(k => MODS[k].name).join(', ') : ''}${M.tw ? ' · תפנית: ' + TWIST_INFO[M.tw.id].name : ''}</p>
    <div class="dhead" style="margin:8px 0"><div class="gbox"><div class="grade ${P.g}">${P.g}</div><div class="note" style="text-align:center">ציון ${P.sc}/100</div></div>
      <div><div class="stars" role="img" aria-label="${r.sn} כוכבים מתוך 3">${r.stars.map((ok, i) => starSVG(ok, i)).join('')}</div>
        <div class="note" style="margin:6px 0 3px">${rankOf(S.xp)} · +${r.xp + newAch.length * ACH_XP} ניסיון${nxR ? ` · עוד ${(nxR[0] - S.xp).toLocaleString('en-US')} ל״${nxR[1]}״` : ''}</div>
        <div class="xpbar"><b id="xpb" style="width:${Math.round(xp0 * 100)}%" data-w="${Math.round(xp1 * 100)}"></b></div>
      </div></div>
    ${tiles([['דיוק', M.stats.shots ? Math.round(P.acc * 100) + '%' : '—'], ['זמן', mmss(M.t)], ['חוסלו', M.stats.kills], ['אזרחים שנפגעו', M.stats.civ, M.stats.civ ? 'neg' : '']])}
    <div style="font-size:13.5px;display:flex;flex-direction:column;gap:2px;margin:4px 0 2px">${starRows}</div>
    ${M.card.camp && M.win && r.sn > prevStars && prevStars ? `<p class="pos" style="margin:2px 0;font-weight:700">שיא חדש לשלב: ${starsTxt(r.sn)}</p>` : ''}
    <table class="res">${r.lines.map(([t, v], i) => `<tr style="--i:${i}"><td>${esc(t)}</td><td class="${v > 0 ? 'pos' : v < 0 ? 'neg' : ''}">${v > 0 ? '+' : ''}${fmtMoney(v)}</td></tr>`).join('')}
      <tr class="tot" style="--i:${r.lines.length}"><td><b>סה״כ</b></td><td class="${r.total >= 0 ? 'pos' : 'neg'}"><b id="dbTot">${r.total > 0 ? '+' : ''}${fmtMoney(r.total)}</b></td></tr></table>
    ${M.newRegions && M.newRegions.length ? `<p class="pos" style="font-weight:700">נפתח אזור חדש: ${M.newRegions.map(r => ZONES[r].name).join(', ')}!</p>` : ''}
    ${rk1 > rk0 ? `<div class="rankup"><span style="width:52px;height:52px;border-radius:12px;overflow:hidden;flex:none">${bustSVG('pilot')}</span><span>דרגה חדשה: ${rankOf(S.xp)}! קיבלתם ${rk1 - rk0 > 1 ? rk1 - rk0 + ' נקודות' : 'נקודת'} יכולת — בלשונית ״טייס״.</span></div>` : ''}
    ${M.card.daily ? `<p style="font-weight:700;color:var(--gold)">☀ ניקוד יומי: ${(M.dailyScore || 0).toLocaleString('en-US')}${M.dailyBest ? ' — שיא חדש להיום!' : ` (שיא היום: ${S.daily.best.toLocaleString('en-US')})`}</p>` : ''}
    ${M.surv ? `<p style="font-weight:700;color:var(--gold)">∞ שרדתם ${Math.max(0, M.wave - 1)} גלים${M.survBest ? ' — שיא חדש!' : ` (שיא: ${S.best.surv[M.zone] || 0})`}</p>` : ''}
    ${M.nemName ? `<p style="font-weight:700;color:var(--gold)">☠ ׳${M.nemName}׳ חוסל — הרשת שלו פורקה. מפקד חדש יתפוס את מקומו.</p>` : ''}
    ${S.intel[z] >= INTEL_PIECES.length && ivGain ? `<p style="font-weight:700;color:var(--gold)">המודיעין על ׳${nemOf(z).name}׳ הושלם — משימת ״ראש הרשת״ נפתחה!</p>` : ''}
    ${newAch.map(a => `<div class="nach">${medal(a.icon, true)}<div><b style="color:var(--gold)">הישג חדש: ${a.name}</b><div class="note">${a.desc}</div></div></div>`).join('')}
    ${P.good.length || P.bad.length ? `<div class="sec">תחקיר</div><div class="tips">${P.good.map(t => `<div class="ok">✔ ${esc(t)}</div>`).join('')}${P.bad.map(t => `<div>▲ ${esc(t)}</div>`).join('')}</div>` : ''}
    <details class="hs"><summary>פרטים נוספים</summary><div style="padding:0 12px 10px"><p class="note" style="margin:3px 0">תחמושת: ${used.join(', ') || 'לא נורתה'} · תקציב: ${fmtMoney(S.money)}</p>
    ${ivGain ? `<p class="note" style="margin:3px 0">מודיעין על הרשת של ׳${nemOf(z).name}׳: <b style="color:var(--acc)">+${ivGain}</b> (${INTEL_PIECES.slice(ivBefore, ivBefore + ivGain).join(', ')}) — ${S.intel[z]}/${INTEL_PIECES.length}${S.intel[z] >= INTEL_PIECES.length ? ' · <b style="color:var(--bad)">משימת ״ראש הרשת״ נפתחה!</b>' : ''}</p>` : ''}
    <p class="note" style="margin:3px 0">לחץ בינלאומי: ${Math.round(S.pressure)}% <b class="${pD > 0 ? 'neg' : 'pos'}">(${pD > 0 ? '+' : ''}${pD})</b>${pressureLvl() === 2 ? ' — פצצות ותקיפות מטוס אסורות' : pressureLvl() ? ' — תקיפות מטוס אסורות' : ''}</p>
    ${(M.bda || []).length ? `<div class="sec">הערכת נזק — לפני ואחרי</div><div style="display:flex;flex-direction:column;gap:8px">${M.bda.map((B, i) => `<div><div class="note" style="margin-bottom:3px">יעד ${i + 1}: ${B.name} — <b class="${B.dead ? 'pos' : 'neg'}">${B.dead ? 'הושמד' : 'לא הושמד'}</b></div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px">${[['לפני', B.before], ['אחרי', B.after]].map(([l, src]) => `<div style="position:relative">${src ? `<img src="${src}" alt="${l}" style="width:100%;aspect-ratio:1;border-radius:8px;border:1px solid var(--line2);display:block;filter:grayscale(.35) contrast(1.1)">` : ''}<span class="tag" style="position:absolute;top:5px;right:5px">${l}</span></div>`).join('')}</div></div>`).join('')}</div>` : ''}
    </div></details>
    <div class="gobar db"><button class="btn pri" style="flex:1" onclick="UI.toBase()">חזרה לבסיס</button>${M.src && (!M.win || M.src.camp) ? `<button class="btn" onclick="UI.retry()">${M.win ? 'שוב' : 'ניסיון חוזר'}</button>` : ''}${rk1 > rk0 ? '<button class="btn" onclick="UI.toPilot()">יכולות</button>' : ''}</div>
  </div></div>`);
  setTimeout(() => countUp($('dbTot'), r.total, 900, v => (v > 0 ? '+' : '') + fmtMoney(v)), 500 + r.lines.length * 70);
  if (newAch.length) setTimeout(() => SFX.buy(), 400);
  if (tutOn() && TUT.step >= 1) tutEnd();
  setTimeout(() => { const b = $('xpb'); if (b) b.style.width = b.dataset.w + '%'; }, 120);
}
UI.toBase = () => { demoInit(); showBase('missions'); };
UI.toPilot = () => { demoInit(); showBase('pilot'); };
UI.retry = () => { const src = M && M.src; demoInit(); showBase('missions'); if (!src) return; if (src.boss) { UI.briefBoss(); return; } if (src.daily) { UI.briefDaily(); return; } if (src.surv) { UI.briefSurv(); return; } if (src.camp) { if (S.region !== src.camp) S.region = src.camp; UI.briefCamp(src.stage); } else UI.brief(src.i); };

/* ---------- הגדרות, עזרה, הפסקה ---------- */
UI.settings = () => {
  const row = (t, sub, c) => `<div class="toggle"><span>${t}${sub ? `<small class="note">${sub}</small>` : ''}</span>${c}</div>`, tg = (k, t, sub, on) => row(t, sub, sw(on, `UI.tog('${k}')`, t));
  showModal(`${shHead('הגדרות')}
    <div class="sec">שמע</div>${tg('sound', 'צלילים', '', SET.sound)}${row('עוצמה', '', `<input type="range" min="0" max="1" step="0.05" value="${SET.vol}" oninput="UI.vol(this.value)" aria-label="עוצמה">`)}
    ${tg('voice', 'הקראה קולית בעברית', HE_VOICE ? '' : 'אין קול עברי במכשיר', SET.voice)}${tg('vib', 'רטט בטלפון', '', SET.vib !== false)}
    <div class="sec">תצוגה</div>${row('גרפיקה', '״אוטומטי״ מתאים את הפרטים למהירות המכשיר', `<span class="seg">${[['auto', 'אוטומטי'], ['high', 'מלאה'], ['low', 'חסכונית']].map(([k, n]) => `<button class="${(SET.gfx || 'auto') === k ? 'on' : ''}" onclick="UI.gfx('${k}')">${n}</button>`).join('')}</span>`)}
    ${tg('tele', 'נתוני טיסה מלאים', 'טווח, כיוון, קואורדינטות ושעה ליד הכוונת', !!SET.tele)}${tg('fpv', 'מצלמת FPV', 'מבט מתוך תחמושת משוטטת בצלילה', SET.fpv !== false)}
    ${S && !M ? `<div class="sec">התקדמות</div>${row('איפוס כל ההתקדמות', 'אי אפשר לבטל', '<button class="btn sm red" onclick="UI.reset()">איפוס</button>')}` : ''}`, true);
};
UI.tog = k => { SET[k] = k === 'fpv' || k === 'vib' ? SET[k] === false : !SET[k]; saveSet(); auVol(); if (k === 'sound' && !SET.sound) humStop(); else if (k === 'sound' && M && !M.over) humStart(); UI.settings(); };
UI.gfx = k => { SET.gfx = k; if (k === 'auto') { G.q = 2; G.n = 0; G.avg = 16; } saveSet(); gfxClass(); UI.settings(); };
const gfxClass = () => document.body.classList.toggle('lowfx', SET.gfx === 'low'); gfxClass();
UI.vol = v => { SET.vol = +v; saveSet(); auVol(); };
UI.reset = () => confirmBox('למחוק את כל ההתקדמות?', 'מחיקה', () => { try { localStorage.removeItem(SAVE_KEY); } catch (e) { } S = null; M = null; paused = false; humStop(); showMenu(); });
const helpify = h => { let n = 0; return h.replace(/<h3>(.*?)<\/h3><ul>([\s\S]*?)<\/ul>/g, (m, t, b) => `<details class="hs"${n++ === 0 ? ' open' : ''}><summary>${t}</summary><ul>${b}</ul></details>`); };
UI.help = () => showModal(helpify(`${shHead('איך משחקים')}<div class="help">
  <p>אתם מפעילי רחפן. הרחפן חג לבד מעל אזור המשימה, ואתם מזיזים את המצלמה, עושים זום, מזהים ויורים. הירי תמיד הולך למרכז הכוונת.</p>
  <h3>בטלפון</h3><ul>
  <li>גרירה — הזזת המצלמה. צביטה — זום. הקשה על המפה — המצלמה עוברת לשם.</li>
  <li><b>אש</b> — ירי בנשק שנבחר (במקלע מחזיקים). בוחרים נשק בשורה למטה.</li>
  <li><b>סמן</b> — זיהוי של מה שבכוונת: אדם (מזום x4), רכב או מבנה.</li>
  <li><b>מסלול</b> (״הזז מסלול״) ואז הקשה על המפה — הרחפן עובר לחוג שם. אפשר גם להקיש על המפה הקטנה.</li>
  <li><b>גובה</b> — בגובה רב מקלעי נ״מ לא מגיעים אליכם, אבל רואים פחות טוב והירי פחות מדויק.</li>
  <li><b>נוריות</b> — כשמופיע ״טיל באוויר״ לוחצים מיד, כדי להטעות את הטיל.</li>
  <li><b>לייזר</b> (אחרי שקונים מסמן לייזר) — כוונו על מטרה ולחצו: טילים ופצצות שתירו יינעלו עליה גם כשהיא בתנועה. לחיצה נוספת מכבה.</li>
  <li><b>זרזו את הכוח</b> — במשימות עם כוח בתנועה: החיילים רצים כפליים מהר ל־10 שניות, גם תחת אש.</li>
  <li><b>היעד הנוכחי</b> מופיע למעלה תמיד — הקשה עליו פותחת את רשימת היעדים. הודעות שחלפו נשמרות במסך ההפסקה.</li>
  <li><b>מקלעים</b> — לחיצה קצרה יורה צרור, החזקה יורה ברצף. באש רציפה הפיזור גדל (העיגול סביב הכוונת).</li></ul>
  <h3>במחשב</h3><ul>
  <li>גרירה בעכבר, WASD או חצים — הזזה. גלגלת או Q/E — זום. לחיצה על המפה — המצלמה עוברת לשם.</li>
  <li>רווח — ירי · 1–6 — נשק · M — סימון · L — לייזר · G — זירוז הכוח · T — תרמי · F — נוריות · H — גובה · O — הזזת מסלול · B — תקיפת מטוס · P — הפסקה.</li></ul>
  <h3>אזורים ומערכות</h3><ul>
  <li>שמונה אזורים: עזה, יהודה ושומרון, לבנון, סוריה, תימן, חודיידה (נמל עם ים), איראן ועיראק. בכל אזור מערכה של 5 שלבים, וכל אזור נפתח אחרי שלבים באזור אחר.</li>
  <li>בשלבי מערכה הקושי קבוע והתגמול גבוה יותר. במשימות הנוספות אתם בוחרים את הקושי.</li>
  <li>אם נגמרת כל התחמושת לפני שהשלמתם את היעדים — המשימה נכשלת. קחו מספיק!</li></ul>
  <h3>תנאי משימה ותפניות</h3><ul>
  <li>לכל משימה יכולים להיות תנאים קשים: גשם, ערפל, סופת חול, רוח חזקה, שיבוש GPS, זמן קצר או ״אזור רגיש״ בלי פצצות. כל תנאי מוסיף לתגמול.</li>
  <li>ברוח חזקה רימונים ופצצות נסחפים. העיגול הכחול ״נחיתה״ מראה איפה הם ייפלו בפועל — כוונו כך שהוא יהיה על המטרה.</li>
  <li>בערפל רואים רק מגובה נמוך. בלילה ובערפל טילי כתף מתקשים לאתר את הרחפן.</li>
  <li>באמצע משימה יכולה להגיע תפנית: מפקד שבורח במנהרה, אמבולנס חשוד, מטרה דחופה, כוח במארב, ילדים ליד היעד, פגיעה ברחפן או תגבורת. היא מוסיפה יעד בונוס.</li>
  <li>אמבולנס חשוד: סמנו את מי שעולה אליו. אם עלו חמושים — עצרו אותו. אם פצועים — תנו לו לעבור.</li></ul>
  <h3>תחבולות של האויב</h3><ul>
  <li><b>פיתיונות</b>: ״זוהו שני משגרים — אחד פיתיון״. סמנו אותם בתרמי — הפיתיון קר — או בזום x8.</li>
  <li><b>רשתות הסוואה</b>: יעד מוסתר ביום. בתרמי (או מקרוב מאוד) רואים אותו.</li>
  <li><b>תצפיתנים</b>: אדם עם טלפון ששומע רחפן נמוך. כשהמד ״שומעים את הרחפן״ מתמלא — החמושים מתחבאים. טפסו לגובה או חסלו את התצפיתן.</li>
  <li><b>מגן אנושי</b>: חמושים שמסתובבים עם אזרחים צמודים. מדי פעם האזרחים מתרחקים — זה הרגע.</li>
  <li><b>שיבוש אלקטרוני</b>: רעש בתמונה ואין נעילה. החץ הכתום מראה את רכב השיבוש — השמידו אותו, או השתמשו ברחפן ״סיב״.</li>
  <li><b>רחפני נפץ</b> טסים אל הכוחות שלנו — יירטו אותם במקלע, ברימון או במשוטטת. <b>בסיור</b> המטרה יכולה לעבור לרכב אחר בעצירה.</li></ul>
  <h3>ציוד מיוחד</h3><ul>
  <li><b>נחיל FPV</b> — ארבעה רחפנים שננעלים על מטרות שונות. <b>טיל ״להבים״</b> — פוגע רק במטרה הנעולה, בלי פיצוץ. <b>פצצת דאייה</b> — לא מאבדת דיוק בגובה רב.</li>
  <li><b>רימון עשן</b> — מסתיר את הכוחות שלנו מהאויב. <b>זיקוק תאורה</b> — מאיר בלילה. <b>רחפן פיתיון</b> — מושך את הנ״מ וטילי הכתף.</li>
  <li>תחמושת משוטטת עוברת לרגע למצלמת FPV מתוך הטיל (אפשר לכבות בהגדרות). הקשה על ״תרמי״ מחליפה: לבן חם ← שחור חם ← צבעוני ← כבוי.</li></ul>
  <h3>קושי, דירוג ופתיחת ציוד</h3><ul>
  <li>הקושי משנה את אופי המשימה, לא רק את כמות האויבים: מ״קשה״ האויב מגיב לפיצוצים ומתפזר, חלק מעיגולי המודיעין שגויים ומתעדכנים באיחור, והעזרים נעלמים. ב״קשה מאוד״ ומעלה הדרג המדיני עוצר את המבצע אחרי כמה נפגעים אזרחיים. בתדריך מופיעה הרשימה המלאה.</li>
  <li>בסוף כל משימה מקבלים ציון (S עד D) לפי כוכבים, דיוק, נזק לרחפן, יעדי בונוס וזמן — ותחקיר עם מה שעבד ומה כדאי לשפר.</li>
  <li>רחפנים, חימוש וחיישנים מתקדמים נפתחים לפי דרגה. המבצע היומי נפתח אחרי 3 הצלחות, וההישרדות בדרגה ״מפעיל בכיר״.</li></ul>
  <h3>משימות מיוחדות</h3><ul>
  <li><b>דפוסי חיים</b>: רק אחד מהחשודים הוא המפקד. הוא מלווה בשני שומרי ראש עם אקדחים, ומדבר בטלפון כשהמודיעין מודיע על שיחה. פגיעה בחף מפשע — כישלון.</li>
  <li><b>״הקש בגג״</b>: ירי אזהרה ליד הבית, סימון הבית כדי לספור מי בפנים, ורק כשאין אזרחים — תקיפה.</li>
  <li><b>ציד מנהרות</b>: עקבו אחרי חמושים שמגיחים מהאדמה. בתרמי הפירים חמים. <b>יורה ובורח</b>: המשגר יוצא, יורה וחוזר — תפסו אותו בחוץ.</li>
  <li><b>הברחה</b>: המשאית שפוגשת חמושים בעצירה היא המבריחה. <b>רחפן שהופל</b>: אל תתנו לאויב להגיע לשרידים, ושמרו על צוות האיסוף.</li>
  <li><b>שני רחפנים</b>: ״החלף רחפן״ (או X) עובר ביניהם. <b>סירות נפץ</b>: הן שועטות ישר לספינה — סירות הדייגים איטיות. <b>מתקן תת־קרקעי</b>: הכניסה האמיתית חמה ומשאיות נכנסות אליה; רק פצצה חודרת או כבדה.</li>
  <li><b>מבצע יומי</b> — אותה משימה לכולם היום, עם ניקוד. <b>הישרדות</b> — גלים בלי סוף, ושיא לכל אזור.</li></ul>
  <h3>הרשת, המפקד והלחץ</h3><ul>
  <li>בכל אזור יש מפקד יריב בשם קוד. אם הוא בורח — הוא חוזר עם יותר שומרים ורכב ממוגן יותר.</li>
  <li>כל משימה מוצלחת חושפת חלק ברשת שלו. כשהלוח מלא (5/5) נפתחת משימת ״ראש הרשת״.</li>
  <li>פגיעה באזרחים מעלה את הלחץ הבינלאומי: מעל 35% אין תקיפות מטוס, מעל 65% גם אין פצצות. משימות נקיות מורידות אותו.</li></ul>
  <h3>כוכבים, דרגות והישגים</h3><ul>
  <li>בכל משימה שלושה כוכבים: השלמה, בלי פגיעה באזרחים ובכוחותינו, ואתגר שמופיע בתדריך.</li>
  <li>אפשר לשחק שוב שלבי מערכה שהושלמו כדי לשפר כוכבים — כל כוכב חדש שווה בונוס.</li>
  <li>כל משימה נותנת ניסיון. דרגה חדשה נותנת נקודת יכולת (לשונית ״טייס״), והישגים נותנים עוד ניסיון.</li></ul>
  <h3>טיפים</h3><ul>
  <li>לכל נשק יש זמן מעוף, והמטרה יכולה לזוז בינתיים. לרכבים בתנועה עדיפה תחמושת משוטטת, או טיל עם מסמן לייזר.</li>
  <li>רק בזום רואים מי מחזיק נשק. פגיעה באזרחים מורידה מהתגמול.</li>
  <li>כשכוחותינו או בניין החטופים בטווח הפגיעה, הכוונת מאדימה וצריך ללחוץ פעמיים כדי לאשר.</li>
  <li>אחרי כל משימה מקבלים כסף, ובחנות קונים רחפנים, תחמושת, חיישנים ומיגון.</li>
  <li>רחפן שנפגע — משלמים על תיקון. רחפן שהופל — המשימה נכשלת ומשלמים על שיקום.</li></ul></div>
  <div class="gobar"><button class="btn pri" style="flex:1" onclick="closeModal()">הבנתי</button></div>`));
UI.pause = () => {
  if (!M || M.over) return; paused = true; firing = false; $('fireBtn').classList.remove('held');
  showModal(`${shHead('הפסקה', `${MTYPES[M.type].name} · מבצע ׳${esc(M.card.name)}׳`, 'UI.resume()')}
    <div class="menu" style="margin-top:12px"><button class="btn pri big2" onclick="UI.resume()">המשך</button><div class="two"><button class="btn" onclick="UI.help()">${uIco('help')} איך משחקים</button><button class="btn" onclick="UI.settings()">${uIco('gear')} הגדרות</button></div><button class="btn red" onclick="UI.askAbort()">נטישת המשימה</button></div>${noteLogHTML()}`);
};
UI.askAbort = () => showModal(`${shHead('לנטוש את המשימה?', 'המשימה תיחשב ככישלון.', 'UI.pause()')}<div class="two"><button class="btn red" onclick="UI.abort()">נטישה</button><button class="btn" onclick="UI.pause()">חזרה</button></div>`);
UI.resume = () => { hideModal(); paused = false; };
UI.abort = () => { hideModal(); paused = false; endMission(false, 'המשימה ננטשה'); };
