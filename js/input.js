'use strict';
/* DroneStrike — הדרכה, קלט ולולאה ראשית. נטען מ־index.html לפי הסדר; כל הקבצים חולקים את אותו מרחב גלובלי. */
/* =====================================================================
   הדרכה אינטראקטיבית: ״עין״, מפעילת החיישנים, מלווה את המשימה הראשונה
   עם בועת דיבור וחץ שמצביע על הכפתור הנכון. מתקדמת לפי מה שהשחקן עושה.
   ===================================================================== */
const AVATAR = `<svg viewBox="0 0 64 64" aria-hidden="true"><defs><linearGradient id="avg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1f3a2b"/><stop offset="1" stop-color="#0b1510"/></linearGradient></defs>
<rect width="64" height="64" rx="14" fill="url(#avg)"/><path d="M14 64c2-13 9-19 18-19s16 6 18 19z" fill="#4b5a37"/><path d="M26 45l6 7 6-7" fill="#3c4a2c"/>
<circle cx="32" cy="29" r="12" fill="#c9a27e"/><path d="M19 28c0-10 6-15 13-15s13 5 13 15c-3-5-7-7-13-7s-10 2-13 7z" fill="#2b2018"/>
<path d="M18 30a14 14 0 0 1 28 0" fill="none" stroke="#1a1f1c" stroke-width="3"/><rect x="15" y="27" width="6" height="9" rx="3" fill="#1a1f1c"/><rect x="43" y="27" width="6" height="9" rx="3" fill="#1a1f1c"/>
<path d="M46 34q0 8-9 8" fill="none" stroke="#1a1f1c" stroke-width="2"/><circle cx="36" cy="42" r="2" fill="#5ef59a"/><circle cx="28" cy="29" r="1.4" fill="#1a1f1c"/><circle cx="36" cy="29" r="1.4" fill="#1a1f1c"/><path d="M29 35q3 2 6 0" fill="none" stroke="#8a5a40" stroke-width="1.3" stroke-linecap="round"/></svg>`;
const TUT = {
  step: -1, t: 0, steps: [
    { k: 'brief', txt: 'זה התדריך. כאן בוחרים רחפן וחימוש — הרימונים המונחים חינמיים ומספיקים למשימה הזו. לחצו <b>המראה</b>.', el: () => $('brGo'), done: () => !!M },
    { k: 'look', txt: 'אני <b>עין</b>, מפעילת החיישנים. <b>גררו את המסך</b> כדי להסתכל סביב (במחשב: עכבר או WASD).', done: () => TUT.moved > 45 },
    { k: 'zoom', txt: 'יופי! עכשיו <b>הגדילו</b> — צביטה, גלגלת, או הכפתור ＋.', el: () => $('zIn'), done: () => cam.zt >= 3 },
    { k: 'find', txt: 'העיגול הכתום הוא אזור המודיעין. הזיזו אליו את המצלמה עד שהיעד <b>יסומן בצהוב</b>. החיצים בקצה המסך מראים לאן.', done: () => M && M.targets && M.targets.some(t => t.revealed) },
    { k: 'fire', txt: 'מצוין! שימו את <b>הכוונת</b> על היעד ולחצו <b>אש</b>. לרימון יש זמן נפילה — חכו לפיצוץ.', el: () => $('fireBtn'), done: () => M && (M.stats.shots > 0 || shots.length > 0) },
    { k: 'orbit', txt: 'הרחפן חג לבד. <b>הזז מסלול</b> מעביר אותו למקום אחר — וגם הקשה על המפה הקטנה.', el: () => $('orbitBtn'), btn: true },
    { k: 'mark', txt: '<b>סמן</b> מזהה מי חמוש ומי אזרח (מזום x4). את השאר כבר תגלו לבד — השמידו את כל היעדים!', el: () => $('markBtn'), btn: true },
  ],
};
function tutOn() { return S && S.tut === 0; }
function tutStart(at) { if (!tutOn()) return; TUT.step = at; TUT.t = 0; TUT.moved = 0; TUT.cx = cam.x; TUT.cy = cam.y; tutShow(); }
function tutEnd(skip) { if (S) { S.tut = 9; save(); } TUT.step = -1; $('tut').classList.add('hidden'); if (skip) toast('ההדרכה דולגה — אפשר תמיד לפתוח את ״איך משחקים״'); }
function tutShow() {
  const st = TUT.steps[TUT.step]; if (!st) return tutEnd();
  const box = $('tut'); box.classList.remove('hidden');
  box.querySelector('.tb').innerHTML = `<div class="tav">${AVATAR}</div><div class="tt"><div class="tn">עין · מפעילת חיישנים <small>${TUT.step + 1}/${TUT.steps.length}</small></div><div>${st.txt}</div>
    <div class="tbtns">${st.btn ? '<button class="btn sm pri" onclick="tutNext()">הבנתי ▸</button>' : ''}<button class="btn sm" onclick="tutEnd(true)">דלגו על ההדרכה</button></div></div>`;
  box.querySelector('.tb').style.animation = 'none'; void box.offsetWidth; box.querySelector('.tb').style.animation = '';
  const el = st.el && st.el(); if (el && st.k === 'brief') setTimeout(() => { try { el.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (e) { } }, 350);
}
function tutNext() { TUT.step++; TUT.t = 0; if (TUT.step >= TUT.steps.length) return tutEnd(); SFX.click(); tutShow(); }
function tutTick(dt) {
  if (TUT.step < 0 || !tutOn()) return;
  const st = TUT.steps[TUT.step]; if (!st) return;
  const box = $('tut');
  if (st.k !== 'brief' && (!M || M.over)) { box.classList.add('hidden'); return; }
  if (st.k === 'brief' && $('modal').classList.contains('hidden') && !M) { box.classList.add('hidden'); return; }
  box.classList.remove('hidden');
  if (M && TUT.cx !== undefined) { TUT.moved += Math.hypot(cam.x - TUT.cx, cam.y - TUT.cy); TUT.cx = cam.x; TUT.cy = cam.y; }
  TUT.t += dt;
  if (!st.btn && TUT.t > 0.6 && st.done()) { if (st.k === 'brief') { TUT.step++; TUT.moved = 0; TUT.cx = cam.x; TUT.cy = cam.y; TUT.t = 0; tutShow(); } else tutNext(); return; }
  const ar = box.querySelector('.tar'), el = st.el && st.el();
  if (el && el.offsetParent !== null) {
    const r = el.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, up = y > innerHeight * 0.55;
    ar.style.display = 'block'; ar.style.left = (x - 22) + 'px'; ar.style.top = (up ? r.top - 58 : r.bottom + 8) + 'px'; ar.classList.toggle('up', up);
    const ring = box.querySelector('.tring'); ring.style.display = 'block'; ring.style.left = (r.left - 6) + 'px'; ring.style.top = (r.top - 6) + 'px'; ring.style.width = (r.width + 12) + 'px'; ring.style.height = (r.height + 12) + 'px';
  } else { ar.style.display = 'none'; box.querySelector('.tring').style.display = 'none'; }
}
UI.welcome = () => showModal(`<div class="art" style="margin-bottom:12px">${droneArt('hawk')}</div>
  <div style="display:flex;gap:12px;align-items:center"><div class="tav" style="width:64px;height:64px">${AVATAR}</div><div><h2 style="margin:0">ברוכים הבאים לחמ״ל</h2>
  <p class="note" style="font-size:14px;margin:4px 0 0">אתם מפעילי רחפן: מזהים, מחליטים ויורים — בלי לפגוע באזרחים. אני אלווה אתכם בטיסה הראשונה.</p></div></div>
  <div style="display:flex;flex-direction:column;gap:8px;margin-top:16px"><button class="btn pri" onclick="UI.tutGo()">טיסה ראשונה עם הדרכה ▶</button><button class="btn" onclick="tutEnd(true);hideModal()">אני יודע לשחק — דלגו</button></div>`);
UI.tutGo = () => { hideModal(); UI.briefCamp(0); tutStart(0); };

/* ---------- קלט ---------- */
function bindInput() {
  hudIcons();
  const on = (id, fn) => $(id).addEventListener('click', e => { e.stopPropagation(); auInit(); if (!M || M.over || paused) { if (id === 'pauseBtn') fn(); return; } fn(); });
  on('pauseBtn', UI.pause);
  on('objBtn', () => $('objBox').classList.toggle('hidden'));
  $('objBox').addEventListener('click', () => $('objBox').classList.add('hidden'));
  on('zIn', () => { cam.zt = clamp(cam.zt * 1.6, 1, maxZoom()); });
  on('zOut', () => { cam.zt = clamp(cam.zt / 1.6, 1, maxZoom()); });
  on('thBtn', toggleThermal); on('markBtn', doMark); on('flareBtn', () => deployFlares(false));
  on('swapBtn', swapDrone); on('altBtn', toggleAlt); on('orbitBtn', toggleOrbit); on('airBtn', callAir); on('laserBtn', toggleLaser); on('hurryBtn', hurry);
  const fb = $('fireBtn');
  fb.addEventListener('pointerdown', e => { e.preventDefault(); auInit(); if (!M || paused) return; firing = true; fb.classList.add('held'); fire(false); });
  const up = () => { firing = false; fb.classList.remove('held'); };
  fb.addEventListener('pointerup', up); fb.addEventListener('pointercancel', up); fb.addEventListener('pointerleave', up);
  miniCv.addEventListener('pointerdown', e => {
    e.preventDefault(); e.stopPropagation(); if (!M || M.over || paused || !drone) return;
    const r = miniCv.getBoundingClientRect(); setOrbit((e.clientX - r.left) / r.width * WORLD, (e.clientY - r.top) / r.height * WORLD);
  });
  const ptrs = new Map(); let pinch = null;
  const panBy = (dx, dy) => { const sc = scaleNow(); cam.x -= dx * DPR / sc; cam.y -= dy * DPR / sc; cam.slew = null; };
  cv.addEventListener('pointerdown', e => {
    auInit(); if (!M || paused) return;
    try { cv.setPointerCapture(e.pointerId); } catch (er) { }
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, t: performance.now(), moved: false });
    if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, z: cam.z, mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 }; a.moved = b.moved = true; }
  });
  cv.addEventListener('pointermove', e => {
    const p = ptrs.get(e.pointerId); if (!p) return;
    const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
    if (ptrs.size === 1) { if (!p.moved && Math.hypot(p.x - p.sx, p.y - p.sy) > 7) p.moved = true; if (p.moved) panBy(dx, dy); }
    else if (ptrs.size === 2 && pinch) {
      const [a, b] = [...ptrs.values()], d = Math.hypot(a.x - b.x, a.y - b.y);
      cam.zt = cam.z = clamp(pinch.z * d / pinch.d, 1, maxZoom());
      const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2; panBy(mx - pinch.mx, my - pinch.my); pinch.mx = mx; pinch.my = my;
    }
  });
  const endPtr = e => {
    const p = ptrs.get(e.pointerId); if (!p) return; ptrs.delete(e.pointerId); if (ptrs.size < 2) pinch = null;
    if (e.type === 'pointerup' && !p.moved && ptrs.size === 0 && performance.now() - p.t < 400 && M && !M.over) {
      const w = s2w(p.x * DPR, p.y * DPR); if (orbitMode) setOrbit(w.x, w.y); else cam.slew = { x: w.x, y: w.y };
    }
  };
  cv.addEventListener('pointerup', endPtr); cv.addEventListener('pointercancel', endPtr);
  cv.addEventListener('wheel', e => { e.preventDefault(); if (!M) return; cam.zt = clamp(cam.zt * Math.exp(-e.deltaY * 0.0016), 1, maxZoom()); }, { passive: false });
  cv.addEventListener('contextmenu', e => e.preventDefault());
  document.addEventListener('gesturestart', e => e.preventDefault());
  addEventListener('keydown', e => {
    if (!M || M.over || (e.target && e.target.tagName === 'INPUT')) return;
    if (paused) { if (e.code === 'KeyP' || e.code === 'Escape') UI.resume(); return; }
    keys[e.code] = true; auInit();
    switch (e.code) {
      case 'Space': e.preventDefault(); if (!e.repeat) { firing = true; fire(false); } break;
      case 'KeyX': swapDrone(); break; case 'KeyM': doMark(); break; case 'KeyT': toggleThermal(); break; case 'KeyF': deployFlares(false); break;
      case 'KeyH': toggleAlt(); break; case 'KeyO': toggleOrbit(); break; case 'KeyB': callAir(); break; case 'KeyL': toggleLaser(); break; case 'KeyG': hurry(); break;
      case 'KeyP': case 'Escape': UI.pause(); break;
      default: if (/^Digit[1-9]$/.test(e.code)) { const i = +e.code.slice(5) - 1; if (loadout[i]) { selW = i; updWeapRow(); } }
    }
  });
  addEventListener('keyup', e => { keys[e.code] = false; if (e.code === 'Space') firing = false; });
  addEventListener('blur', () => { for (const k in keys) keys[k] = false; firing = false; });
  document.addEventListener('visibilitychange', () => { if (document.hidden && M && !M.over && !paused) UI.pause(); });
}

/* ---------- לולאה ראשית ---------- */
let lastT = performance.now();
function frame(t) {
  let dt = Math.min(0.05, Math.max(0, (t - lastT) / 1000)); lastT = t; frameN++;
  if (M && M.slowT > 0) dt *= 0.3; // הילוך איטי לרגע אחרי חיסול מפקד
  try { update(dt); render(); tutTick(dt); } catch (err) { console.error(err); }
  requestAnimationFrame(frame);
}
addEventListener('resize', resize);
resize(); bindInput(); showMenu(); requestAnimationFrame(frame);
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => { });
