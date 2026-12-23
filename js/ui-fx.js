'use strict';
/* DroneStrike — רכיבי ממשק ואפקטים: אייקונים, כרטיסי משימה, מעברי מסך, באנרים והתראות. נטען מ־index.html לפי הסדר; כל הקבצים חולקים את אותו מרחב גלובלי. */

/* ---------- אייקונים אחידים ---------- */
const MICO = { // לכל סוג משימה סמל קווי משלו
  strike: '<circle cx="12" cy="12" r="7"/><path d="M12 2v5M12 17v5M2 12h5M17 12h5"/><circle cx="12" cy="12" r="1.6" fill="currentColor"/>',
  cas: '<path d="M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z"/><path d="M9 12l2.2 2.2L15.5 10"/>',
  rescue: '<circle cx="8" cy="7" r="2.6"/><path d="M3 20v-3a5 5 0 0 1 9-3"/><path d="M13 17h8M18 13.5l3.5 3.5-3.5 3.5"/>',
  recon: '<path d="M2 12s4-6.5 10-6.5S22 12 22 12s-4 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  convoy: '<path d="M2 8h8v7H2zM10 10h4l2.5 2.6V15H10zM18 12h4M19.5 9.5l2.5 2.5-2.5 2.5"/><circle cx="5" cy="17" r="1.7"/><circle cx="13" cy="17" r="1.7"/>',
  defend: '<path d="M3 20V9l3 2V8l3 2V7h6v3l3-2v3l3-2v11z"/><path d="M10 20v-5h4v5"/>',
  launch: '<path d="M4 20l9-9M8 21l-5-5"/><path d="M12 6l6-3-3 6-3 3-3-3z"/><path d="M17 14l3 3M19 11l2 1"/>',
  pol: '<circle cx="10" cy="8" r="3.2"/><path d="M4 20c0-4 3-6.5 6-6.5"/><circle cx="16.5" cy="16.5" r="3.5"/><path d="M19.2 19.2L22 22"/>',
  knock: '<path d="M3 12l9-8 9 8"/><path d="M6 10v10h12V10"/><path d="M12 9v5M12 17v.1"/>',
  tunnels: '<path d="M3 20v-6a9 9 0 0 1 18 0v6"/><path d="M8 20v-5a4 4 0 0 1 8 0v5"/><path d="M2 20h20"/>',
  scoot: '<path d="M3 16h12v-4H8L5 9H3z"/><circle cx="6" cy="18.5" r="1.7"/><circle cx="12" cy="18.5" r="1.7"/><path d="M9 11l7-7M18 9h4M18 13h4"/>',
  smuggle: '<path d="M4 8l8-4 8 4v8l-8 4-8-4z"/><path d="M4 8l8 4 8-4M12 12v8"/>',
  downed: '<path d="M4 5l16 5-6 2-2 6z"/><path d="M5 20l3-3M4 15l2-1M10 21l1-2"/>',
  dual: '<path d="M3 8h7M6.5 5v6M14 16h7M17.5 13v6"/><path d="M14 5h4v4M10 19H6v-4"/>',
  survival: '<path d="M7.5 8a4 4 0 1 0 0 8c4 0 5-8 9-8a4 4 0 1 1 0 8c-4 0-5-8-9-8z"/>',
  boats: '<path d="M3 14h18l-3 5H6zM12 14V4l6 7h-6"/><path d="M2 22c2-1.5 4-1.5 6 0s4 1.5 6 0 4-1.5 6 0"/>',
  fortress: '<path d="M2 20L9 7l4 6 3-4 6 11z"/><path d="M10 20v-4h4v4"/>',
  boss: '<circle cx="12" cy="6" r="2.6"/><circle cx="5" cy="18" r="2.2"/><circle cx="19" cy="18" r="2.2"/><circle cx="12" cy="18" r="2.2"/><path d="M12 9v6.5M10.5 8.5L6 16M13.5 8.5L18 16"/>',
};
const UICO = {
  missions: '<path d="M9 4L3 6.5v13L9 17l6 3 6-2.5v-13L15 7z"/><path d="M9 4v13M15 7v13"/>', hangar: '<path d="M3 20V10l9-6 9 6v10"/><path d="M7 20v-8h10v8M7 16h10"/>',
  shop: '<path d="M4 8h16l-1.5 12h-13z"/><path d="M8.5 8a3.5 3.5 0 0 1 7 0"/>', pilot: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-5 4-7 8-7s8 2 8 7"/><path d="M9 7h6"/>',
  coin: '<circle cx="12" cy="12" r="8.5"/><path d="M9 16V9h3a3 3 0 0 1 3 3v1.5M15 8v8h-3"/>', gear: '<circle cx="12" cy="12" r="3.2"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M18.7 5.3l-2.1 2.1M7.4 16.6l-2.1 2.1"/>',
  help: '<path d="M8.5 9a3.5 3.5 0 1 1 5 3.2c-1 .6-1.5 1.3-1.5 2.3M12 18.5v.1"/>', menu: '<path d="M4 7h16M4 12h16M4 17h16"/>', lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  day: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6L7 7M17 17l1.4 1.4M18.4 5.6L17 7M7 17l-1.4 1.4"/>', night: '<path d="M20 14A8.5 8.5 0 1 1 10 4a6.5 6.5 0 0 0 10 10z"/>',
  dawn: '<path d="M3 18h18M6 18a6 6 0 0 1 12 0M12 4v5M9.5 6.5L12 4l2.5 2.5M4 11l1.5 1M20 11l-1.5 1"/>', dusk: '<path d="M3 18h18M6 18a6 6 0 0 1 12 0M12 4v5M9.5 6.5L12 9l2.5-2.5M4 11l1.5 1M20 11l-1.5 1"/>',
};
const mIco = t => ICO(MICO[t] || MICO.strike), uIco = k => ICO(UICO[k]);
const LOCK = `<b class="lk">${uIco('lock')}</b>`;

/* ---------- רכיבי כרטיסים ---------- */
const DCOL = ['#5ef59a', '#b4e07a', '#ffd166', '#ff9a4f', '#ff5a4f'];
const pips = i => `<span class="pips" style="--ac:${DCOL[i]}" aria-label="קושי: ${DIFFS[i].name}">${DIFFS.map((_, k) => `<i class="${k <= i ? 'f' : ''}" style="--i:${k}"></i>`).join('')}<b>${DIFFS[i].name}</b></span>`;
const pipsAny = () => `<span class="pips any" style="--ac:#5ef59a" aria-label="קושי לבחירתכם">${DCOL.map((c, k) => `<i class="f" style="--ac:${c};--i:${k}"></i>`).join('')}<b>לבחירתכם</b></span>`;
const todTag = t => `<span class="tag td ${t}">${uIco(t)}${TOD_TXT[t]}</span>`;
/* כרטיס משימה אחיד: תמונה עם שכבות עומק, כותרת עליה, ומתחת קושי ותגמול */
const mCard = o => `<div class="card img mc ${o.click ? 'click' : ''} ${o.cls || ''}" ${o.click ? `onclick="${o.click}" role="button" tabindex="0"` : ''} style="--ac:${o.ac || 'var(--acc)'};--n:${o.n || 0}">
    <div class="art">${o.art}${o.badge ? `<span class="badge">${o.badge}</span>` : ''}${o.badgeL ? `<span class="badge l ${o.badgeC || ''}">${o.badgeL}</span>` : ''}
      <div class="mt"><span class="mi">${mIco(o.type)}</span><div><h3>${o.title}</h3><small>${o.sub || ''}</small></div></div>${o.lock ? `<div class="lockov">${LOCK}${o.lock}</div>` : ''}</div>
    <div class="cb">${o.diff !== undefined || o.price ? `<div class="mrow">${o.diff !== undefined ? `<div><small>קושי</small>${o.diff < 0 ? pipsAny() : pips(o.diff)}</div>` : ''}${o.price ? `<div class="rew"><small>${o.priceL || 'תגמול'}</small><b>${o.price}</b></div>` : ''}</div>` : ''}
      ${o.tags ? `<div class="tags">${o.tags}</div>` : ''}<p>${o.desc}</p>${o.foot ? `<div class="mf">${o.foot}</div>` : ''}</div></div>`;
const meter = (v, col, id) => `<div class="meter"><b ${id ? `id="${id}"` : ''} style="width:${Math.round(clamp(v, 0, 1) * 100)}%;background:${col}"></b></div>`;
const medal = (icon, on) => `<svg viewBox="0 0 48 52" class="medal ${on ? 'on' : ''}" aria-hidden="true"><path d="M24 2L45 14V38L24 50L3 38V14Z" fill="${on ? '#5b4716' : '#141d18'}" stroke="${on ? '#ffd166' : '#2c3f35'}" stroke-width="2"/><path d="M24 7L40.5 16.5V35.5L24 45L7.5 35.5V16.5Z" fill="${on ? '#8a6d24' : '#0f1613'}"/><path d="M24 7L40.5 16.5L24 26L7.5 16.5Z" fill="#fff" opacity="${on ? 0.16 : 0.03}"/><text x="24" y="33" text-anchor="middle" font-size="19" fill="${on ? '#fff1c4' : '#3f5449'}">${on ? icon : '•'}</text></svg>`;
const starSVG = (on, i) => `<svg viewBox="0 0 40 40" class="st ${on ? 'on' : ''}" style="--i:${i}" aria-hidden="true"><path d="M20 3l5.2 11 12 1.6-8.8 8.3 2.2 12L20 30l-10.6 5.9 2.2-12-8.8-8.3 12-1.6z" fill="${on ? '#ffd166' : '#17211c'}" stroke="${on ? '#fff0c0' : '#33483d'}" stroke-width="1.5" stroke-linejoin="round"/>${on ? '<path d="M20 3l5.2 11L20 20z" fill="#fff" opacity=".45"/>' : ''}</svg>`;

/* ---------- חיסכון: איור שלא רואים על המסך — האנימציה שלו נעצרת ---------- */
const ARTIO = 'IntersectionObserver' in window ? new IntersectionObserver(es => { for (const e of es) e.target.classList.toggle('off', !e.isIntersecting); }, { rootMargin: '60px' }) : null;
function watchArt(root) { if (!ARTIO) return; ARTIO.disconnect(); for (const a of document.querySelectorAll('.art,.cst,.wico')) ARTIO.observe(a); }
/* הטיה עדינה של כרטיסים לפי העכבר, עם שכבות עומק באיור */
addEventListener('pointermove', e => {
  if (e.pointerType !== 'mouse') return; const c = e.target.closest && e.target.closest('.mc.click'); if (tiltOf !== c && tiltOf) { tiltOf.style.removeProperty('--tx'); tiltOf.style.removeProperty('--ty'); } tiltOf = c;
  if (c) { const r = c.getBoundingClientRect(); c.style.setProperty('--tx', ((e.clientX - r.left) / r.width * 2 - 1).toFixed(2)); c.style.setProperty('--ty', ((e.clientY - r.top) / r.height * 2 - 1).toFixed(2)); }
}, { passive: true });
let tiltOf = null;
addEventListener('keydown', e => { const t = e.target; if ((e.key === 'Enter' || e.key === ' ') && t && t.matches && t.matches('.mc.click')) { e.preventDefault(); t.click(); } });
/* גל קטן בנקודת הלחיצה על כפתורים וכרטיסים */
addEventListener('pointerdown', e => {
  const b = e.target.closest && e.target.closest('.btn,.tab,.scat,.fc,.mc.click,.diff'); if (!b || b.disabled || calmMotion()) return;
  const r = b.getBoundingClientRect(), s = document.createElement('i'); s.className = 'rip'; s.style.left = e.clientX - r.left + 'px'; s.style.top = e.clientY - r.top + 'px'; b.appendChild(s); setTimeout(() => s.remove(), 520);
}, { passive: true });

/* ---------- מספר שעולה בהדרגה ---------- */
function countUp(el, to, ms, fmt) {
  if (!el) return; if (calmMotion()) { el.textContent = fmt(to); return; }
  const t0 = performance.now(), f = t => { if (!el.isConnected) return; const k = clamp((t - t0) / ms, 0, 1), e = 1 - Math.pow(1 - k, 3); el.textContent = fmt(Math.round(to * e)); if (k < 1) requestAnimationFrame(f); };
  el.textContent = fmt(0); requestAnimationFrame(f);
}

/* ---------- מעבר להמראה, ובאנר סיום ---------- */
function fxLayer(cls, html, ms) { const f = $('fx'); clearTimeout(fxLayer.t); f.className = cls; f.innerHTML = html; if (ms) fxLayer.t = setTimeout(() => { f.className = 'hidden'; f.innerHTML = ''; }, ms); }
function launchFx(card, did, diff) {
  const T = MTYPES[card.type], calm = calmMotion();
  fxLayer('launch', `<div class="shut a"></div><div class="shut b"></div><div class="lc" style="--ac:${DRONE_ACC[did]}"><svg viewBox="20 8 160 104" class="ld" aria-hidden="true"><g class="afloat">${droneBody(did)}</g></svg>
    <div class="lt"><small>${DRONE_CODE[did]} · ${ZONES[card.zone].name}</small><b>${T.name}</b><span>מבצע ׳${esc(card.name)}׳</span>${pips(diff)}</div><div class="lbar"><i></i></div></div>`, calm ? 700 : 1500);
}
function endFx(win, reason) {
  fxLayer('endb ' + (win ? 'win' : 'lose'), `<div class="bars"></div><div class="et"><div class="ei">${ICO(win ? '<path d="M4 12.5l5 5L20 6.5"/>' : '<path d="M6 6l12 12M18 6L6 18"/>')}</div><b>${win ? 'המשימה הושלמה' : 'המשימה נכשלה'}</b><span>${win ? 'חוזרים לבסיס' : esc(reason || '')}</span></div>${win && !calmMotion() ? `<div class="conf">${[...Array(26)].map((_, i) => `<i style="--x:${(i * 37) % 100};--d:${(i * 13) % 9};--r:${(i * 71) % 360};background:${['#5ef59a', '#ffd166', '#7cc8ff', '#eafff1'][i % 4]}"></i>`).join('')}</div>` : ''}`, 2700);
}
/* הודעת הישג קצרה במהלך משימה: יעד הושלם, יעד חדש, פגיעה ברחפן */
function popObj(text, cls) { const p = $('pop'); p.className = cls || ''; p.innerHTML = `<i>${cls === 'bad' ? '!' : cls === 'new' ? '＋' : '✔'}</i><span></span>`; p.lastChild.textContent = text; clearTimeout(popObj.t); void p.offsetWidth; p.classList.add('go'); popObj.t = setTimeout(() => { p.className = 'hidden'; }, 2600); }
function hurtFx() { const h = $('hurt'); h.classList.remove('go'); void h.offsetWidth; h.classList.add('go'); }
const HM = { hits: 0, kills: 0, t: 0, k: 0, lock: null, lt: 0, hp: 0 }; // סימון פגיעה, אנימציית נעילה ומעקב אחרי נזק

/* ---------- הודעות קשר עם דיוקן הדובר ---------- */
const WHO = [['מגדלור: ', 'hq', 'מגדלור'], ['עין: ', 'sop', 'עין'], ['כוח ׳', 'friend', '']];
function msgHTML(text, cls) {
  const w = WHO.find(x => text.startsWith(x[0]));
  if (w) return `<span class="mb">${bustSVG(w[1])}</span><span class="mx">${w[2] ? `<b>${w[2]}</b>` : ''}${esc(w[2] ? text.slice(w[0].length) : text)}</span>`;
  const ic = cls === 'warn' ? '▲' : cls === 'bad' ? '✖' : cls === 'good' ? '✔' : '◈'; return `<span class="mk">${ic}</span><span class="mx">${esc(text)}</span>`;
}
