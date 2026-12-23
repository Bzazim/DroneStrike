'use strict';
/* DroneStrike — איורים (1): מנוע SVG תלת־ממדי קטן, מסגרות ורקעים, וכל הרחפנים. נטען מ־index.html לפי הסדר; כל הקבצים חולקים את אותו מרחב גלובלי. */
/* =====================================================================
   הכול נוצר בקוד: מודל פשוט (צינורות, לוחות, מנסרות, רוטורים) מוטל ל־SVG
   עם הצללה לפי כיוון האור. לכן אותו רחפן נראה מכל זווית, וגם מסתובב בהאנגר.
   ===================================================================== */
let ARTN = 0;
const hexRgb = h => { const n = parseInt(h.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; };
const f1 = v => (Math.round(v * 10) / 10).toString();
function tint(col, i) { // i<1 מכהה, i>1 מבהיר
  const c = hexRgb(col), q = i <= 1 ? c.map(v => v * Math.max(0, i)) : c.map(v => v + (255 - v) * Math.min(1, i - 1));
  return '#' + q.map(v => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, '0')).join('');
}
function hull(pts) { // מעטפת קמורה — קו המתאר של קטע צינור
  const p = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]), cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), h = [];
  for (const q of p) { while (h.length > 1 && cr(h[h.length - 2], h[h.length - 1], q) <= 0) h.pop(); h.push(q); }
  const t = h.length + 1;
  for (let i = p.length - 2; i >= 0; i--) { while (h.length >= t && cr(h[h.length - 2], h[h.length - 1], p[i]) <= 0) h.pop(); h.push(p[i]); }
  h.pop(); return h;
}
const pathOf = pts => 'M' + pts.map(p => f1(p[0]) + ' ' + f1(p[1])).join('L') + 'Z';
const LIGHT = (() => { const v = [-0.45, -0.42, 0.79], l = Math.hypot(...v); return v.map(x => x / l); })();

/* o: yaw, pitch (רדיאנים), s = פיקסלים ליחידה, x,y = מרכז, ang = זווית הרוטורים (אם אין — אנימציית CSS) */
function Scene3(o) {
  const cy = Math.cos(o.yaw), sy = Math.sin(o.yaw), cp = Math.cos(o.pitch), sp = Math.sin(o.pitch), k = o.s, uid = 'z' + (++ARTN) + '_';
  const items = []; let gid = 0;
  const P = (x, y, z) => { const X = x * cy - y * sy, Y = x * sy + y * cy; return [o.x + X * k, o.y - (z * cp + Y * sp) * k, Y * cp - z * sp]; };
  const rotN = n => [n[0] * cy - n[1] * sy, n[0] * sy + n[1] * cy, n[2]];
  const facing = n => -(n[1] * cp - n[2] * sp); // חיובי = פונה אל הצופה
  const add = (d, svg, b) => items.push([d - (b || 0), svg]);
  const grad = (x1, y1, x2, y2, st) => { const id = uid + (gid++); return [`url(#${id})`, `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${f1(x1)}" y1="${f1(y1)}" x2="${f1(x2)}" y2="${f1(y2)}">${st.map(([q, c, a]) => `<stop offset="${q}" stop-color="${c}"${a !== undefined ? ` stop-opacity="${a}"` : ''}/>`).join('')}</linearGradient>`]; };
  function faceS(pts, col, op = {}) {
    const a = pts[0], b = pts[1], c = pts[2], u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; const l = Math.hypot(...n) || 1; n = rotN(n.map(q => q / l));
    if (facing(n) < 0) { if (op.cull) return ''; n = n.map(q => -q); }
    const i = 0.42 + 0.78 * Math.max(0, n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2]), q = pts.map(p => P(...p));
    let fill = tint(col, i), d = '';
    if (op.g) { const m = q[Math.floor(q.length / 2)], G = grad(q[0][0], q[0][1], m[0], m[1], [[0, tint(col, i * 1.18)], [1, tint(col, i * (1 - op.g))]]); fill = G[0]; d = G[1]; }
    let s = d + `<path d="${pathOf(q)}" fill="${fill}" stroke="${tint(col, i * 0.62)}" stroke-width="${op.w || 0.5}" stroke-linejoin="round"/>`;
    for (const [pl, c2, w] of op.lines || []) s += `<path d="M${pl.map(p => { const z = P(...p); return f1(z[0]) + ' ' + f1(z[1]); }).join('L')}" fill="none" stroke="${c2}" stroke-width="${w || 0.6}" stroke-linecap="round" stroke-linejoin="round"/>`;
    for (const [pl, c2, cls] of op.marks || []) s += `<path d="${pathOf(pl.map(p => P(...p)))}" fill="${c2}"${cls ? ` class="${cls}"` : ''}/>`;
    return s;
  }
  const mid = pts => pts.reduce((a, p) => a + P(...p)[2], 0) / pts.length;
  const face = (pts, col, op = {}) => add(mid(pts), faceS(pts, col, op), op.b);
  function prism(poly, z0, z1, col, op = {}) { // מנסרה עם גג מוצר (שיפוע)
    const c = poly.reduce((a, p) => [a[0] + p[0] / poly.length, a[1] + p[1] / poly.length], [0, 0]), q = op.in || 1, n = poly.length;
    const lo = poly.map(p => [p[0], p[1], z0]), hi = poly.map(p => [c[0] + (p[0] - c[0]) * q, c[1] + (p[1] - c[1]) * q, z1]); let s = '';
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; s += faceS([lo[i], lo[j], hi[j], hi[i]], op.side || col, { cull: true }); }
    s += faceS(hi, col, { g: op.g === undefined ? 0.18 : op.g, lines: op.lines, marks: op.marks }); add(P(c[0], c[1], (z0 + z1) / 2)[2], s, op.b);
  }
  const box = (x, y, z, w, d, h, col, op) => prism([[x - w / 2, y - d / 2], [x + w / 2, y - d / 2], [x + w / 2, y + d / 2], [x - w / 2, y + d / 2]], z, z + h, col, op);
  function slab(pts, t, col, op = {}) { // כנף: לוח דק עם שפה
    let A = 0; pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; A += p[0] * q[1] - q[0] * p[1]; }); if (A < 0) pts = pts.slice().reverse();
    let s = ''; const n = pts.length, lo = pts.map(p => [p[0], p[1], p[2] - t]);
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; s += faceS([lo[i], lo[j], pts[j], pts[i]], tint(col, 0.8), { cull: true }); }
    s += faceS(pts, col, Object.assign({ g: 0.22 }, op)); add(mid(pts), s, op.b);
  }
  function tube(p0, p1, prof, col, op = {}) { // גוף סיבוב: פרופיל [[t, רדיוס]...] לאורך הציר, עם ברק מתכתי
    const ax = [p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]], L = Math.hypot(...ax) || 1, a = ax.map(v => v / L);
    const h = Math.abs(a[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0]; let e1 = [a[1] * h[2] - a[2] * h[1], a[2] * h[0] - a[0] * h[2], a[0] * h[1] - a[1] * h[0]]; const l1 = Math.hypot(...e1); e1 = e1.map(v => v / l1);
    const e2 = [a[1] * e1[2] - a[2] * e1[1], a[2] * e1[0] - a[0] * e1[2], a[0] * e1[1] - a[1] * e1[0]];
    const ring = (t, r) => { const out = [], N = r < 0.02 ? 1 : op.n || (r * k < 5 ? 10 : 16); for (let i = 0; i < N; i++) { const q = i / N * TAU, c = Math.cos(q) * r, s = Math.sin(q) * r; out.push(P(p0[0] + ax[0] * t + e1[0] * c + e2[0] * s, p0[1] + ax[1] * t + e1[1] * c + e2[1] * s, p0[2] + ax[2] * t + e1[2] * c + e2[2] * s)); } return out; };
    const A = P(...p0), B = P(...p1), C = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2], R = Math.max(...prof.map(p => p[1])) * k;
    let nx = -(B[1] - A[1]), ny = B[0] - A[0]; const nl = Math.hypot(nx, ny); if (nl < R * 0.5) { nx = -0.4; ny = -0.9; } else { nx /= nl; ny /= nl; } if (ny > 0 || (Math.abs(ny) < 0.05 && nx > 0)) { nx = -nx; ny = -ny; }
    const G = (c, z = 1) => grad(C[0] + nx * R, C[1] + ny * R, C[0] - nx * R, C[1] - ny * R, [[0, tint(c, 1.02 * z)], [0.26, tint(c, 1.38 * z)], [0.52, tint(c, 0.92 * z)], [0.86, tint(c, 0.46 * z)], [1, tint(c, 0.6 * z)]]);
    const rAt = t => { for (let i = 1; i < prof.length; i++) if (t <= prof[i][0]) { const [t0, r0] = prof[i - 1], [t1, r1] = prof[i]; return lerp(r0, r1, (t - t0) / ((t1 - t0) || 1)); } return prof[prof.length - 1][1]; };
    const seg = pr => { let d = ''; for (let i = 1; i < pr.length; i++) { const H = hull(ring(...pr[i - 1]).concat(ring(...pr[i]))); if (H.length > 2) d += pathOf(H); } return d; };
    const g0 = G(col); let s = g0[1] + `<path d="${seg(prof)}" fill="${g0[0]}"/>`;
    for (const [t0, t1, c] of op.bands || []) { const g = G(c); s += g[1] + `<path d="${seg([[t0, rAt(t0) * 1.015], [t1, rAt(t1) * 1.015]])}" fill="${g[0]}"/>`; }
    const fa = facing(rotN(a)), e = fa > 0.02 ? [1, prof[prof.length - 1][1]] : fa < -0.02 ? [0, prof[0][1]] : null; // הבסיס שפונה אלינו
    if (e && e[1] > 0.03) { const c = (e[0] ? op.cap1 : op.cap0) || tint(col, 0.55); s += `<path d="${pathOf(ring(e[0], e[1]))}" fill="${c}" stroke="${tint(col, 0.4)}" stroke-width=".5"/>`; const inn = e[0] ? op.in1 : op.in0; if (inn) s += `<path d="${pathOf(ring(e[0], e[1] * 0.62))}" fill="${inn}"${op.glow ? ' class="agl"' : ''}/>`; }
    add((A[2] + B[2]) / 2, s, op.b);
  }
  const cyl = (p0, p1, r, col, op) => tube(p0, p1, [[0, r], [1, r]], col, op);
  function ball(x, y, z, r, col, op = {}) {
    const p = P(x, y, z), id = uid + (gid++);
    add(p[2], `<radialGradient id="${id}" cx=".36" cy=".3" r=".75"><stop offset="0" stop-color="${tint(col, 1.6)}"/><stop offset=".45" stop-color="${col}"/><stop offset="1" stop-color="${tint(col, 0.35)}"/></radialGradient><circle cx="${f1(p[0])}" cy="${f1(p[1])}" r="${f1(r * k)}" fill="url(#${id})" stroke="${tint(col, 0.3)}" stroke-width=".4"/>${op.lens ? `<circle cx="${f1(p[0] + r * k * 0.1)}" cy="${f1(p[1] + r * k * 0.12)}" r="${f1(r * k * 0.5)}" fill="#05080a" stroke="${op.lens}" stroke-width=".8"/><circle cx="${f1(p[0] - r * k * 0.08)}" cy="${f1(p[1] - r * k * 0.06)}" r="${f1(r * k * 0.15)}" fill="#fff" opacity=".85"/>` : ''}`, op.b);
  }
  function disc(c, ux, uy, R0, op = {}) { // רוטור/מדחף במישור כלשהו: מטריצה אפינית + סיבוב בתוך המישור
    const O = P(...c), X = P(c[0] + ux[0], c[1] + ux[1], c[2] + ux[2]), Y = P(c[0] + uy[0], c[1] + uy[1], c[2] + uy[2]), q = R0 / 20, n = op.n || 2, col = op.col || '#d5ddd8';
    const m = [(X[0] - O[0]) * q, (X[1] - O[1]) * q, (Y[0] - O[0]) * q, (Y[1] - O[1]) * q].map(v => v.toFixed(3)).join(' ') + ' ' + f1(O[0]) + ' ' + f1(O[1]);
    let bl = ''; for (let i = 0; i < n; i++) bl += `<g transform="rotate(${360 / n * i})"><path d="M0 0L20 0A20 20 0 0 1 13 15.2Z" fill="${col}" opacity=".13"/><path d="M1 -1.3L18 -2.2Q20.5 -.6 19.6 .8L1 1.5Z" fill="${op.blade || '#2b312e'}" stroke="${col}" stroke-opacity=".45" stroke-width=".4"/>${op.tip ? `<path d="M16.6 -2.1L18 -2.2Q20.5 -.6 19.6 .8L16.4 1Z" fill="${op.tip}"/>` : ''}</g>`;
    const spin = o.ang === undefined ? `<g class="rot${op.rev ? ' rev' : ''}">` : `<g transform="rotate(${f1((op.rev ? -1 : 1) * o.ang * (op.sp || 1) % 360)})">`;
    add(O[2], `<g transform="matrix(${m})"><circle r="20" fill="${col}" opacity=".07"/><circle r="20" fill="none" stroke="${col}" stroke-opacity=".35" stroke-width=".7"/>${spin}${bl}</g><circle r="2.6" fill="#1b201d" stroke="${tint(col, 0.6)}" stroke-width=".7"/></g>`, op.b);
  }
  const rotor = (x, y, z, r, op = {}) => { cyl([x, y, z - 1], [x, y, z - 0.05], op.m || 0.62, op.mc || '#4b5450', { cap1: '#6b7570', b: -0.2 }); disc([x, y, z], [1, 0, 0], [0, 1, 0], r, Object.assign({ b: 0.6 }, op)); };
  const prop = (x, y, z, r, op = {}) => disc([x, y, z], [0, 1, 0], [0, 0, 1], r, Object.assign({ b: 0 }, op));
  const led = (x, y, z, c, r = 1.1, cls = 'abl') => { const p = P(x, y, z); add(p[2], `<g class="${cls}"><circle cx="${f1(p[0])}" cy="${f1(p[1])}" r="${r * 2.8}" fill="${c}" opacity=".22"/><circle cx="${f1(p[0])}" cy="${f1(p[1])}" r="${r}" fill="${c}"/><circle cx="${f1(p[0])}" cy="${f1(p[1])}" r="${r * 0.4}" fill="#fff"/></g>`, 1.5); };
  const wire = (pts, c, w, op = {}) => add(mid(pts), `<path d="M${pts.map(p => { const q = P(...p); return f1(q[0]) + ' ' + f1(q[1]); }).join('L')}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${op.a || ''}/>`, op.b);
  const out = () => items.sort((a, b) => b[0] - a[0]).map(i => i[1]).join('');
  return { P, face, prism, box, slab, tube, cyl, ball, disc, rotor, prop, led, wire, add, out, k };
}
const ngon = (cx, cy, rx, ry, n, r0 = 0) => Array.from({ length: n }, (_, i) => { const a = r0 + i / n * TAU; return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]; });

/* ---------- רחפנים: +x = קדימה, y = לצדדים, z = למעלה ---------- */
const DARK = '#2c3330', MID = '#56605b';
function storeMissile(T, x, y, z, len, r, col, a) { // חימוש מתחת לכנף
  T.tube([x - len / 2, y, z], [x + len / 2, y, z], [[0, r * 0.8], [0.06, r], [0.76, r], [0.92, r * 0.7], [1, 0.03]], col, { bands: [[0.6, 0.66, a]], b: -0.6 });
  for (const s of [-1, 1]) T.face([[x - len / 2, y, z], [x - len * 0.32, y, z], [x - len * 0.42, y + s * r * 2.6, z + r * 1.6], [x - len * 0.54, y + s * r * 2.6, z + r * 1.6]], tint(col, 0.8), { b: -0.5 });
  T.box(x, y, z + r * 0.6, len * 0.3, r * 0.7, r * 1.6, MID, { b: -0.4 });
}
const DRONE_MODEL = {
  wasp: (T, a) => { // קוואד סיור קטן: קליפה פחמית, פסי אור וגימבל קדמי
    for (const [x, y] of [[5.2, 5.4], [5.2, -5.4], [-5, 5.6], [-5, -5.6]]) { T.tube([x * 0.2, y * 0.2, 0.7], [x, y, 0.7], [[0, 0.72], [1, 0.42]], '#3b4440', { bands: [[0.52, 0.6, a]] }); T.rotor(x, y, 1.9, 3.7, { rev: x * y > 0, tip: a }); T.cyl([x, y, -0.4], [x, y, 0.9], 0.62, DARK); T.wire([[x, y, -0.4], [x * 1.04, y * 1.04, -2.3]], '#4b5450', 1.8); }
    T.prism(ngon(0, 0, 3.7, 2.5, 8, TAU / 16), -0.9, 0.5, '#7d8a83', { in: 1 }); T.prism(ngon(0, 0, 3.7, 2.5, 8, TAU / 16), 0.5, 1.7, '#49544e', { in: 0.66, b: 0.5, marks: [[[[1.7, -0.6, 1.72], [2.2, 0, 1.72], [1.7, 0.6, 1.72], [1.2, 0, 1.72]], a]], lines: [[[[-1.6, -0.8, 1.72], [0.6, -0.8, 1.72]], '#93a199', 0.6], [[[-1.6, 0.8, 1.72], [0.6, 0.8, 1.72]], '#93a199', 0.6]] });
    T.ball(3.7, 0, -0.9, 1.05, '#39423e', { lens: a, b: 0.8 }); T.wire([[-2.6, 0.8, 1.2], [-3.2, 0.9, 3.9]], '#8b968f', 1); T.led(-3.6, 0, 0.3, '#ff5a4f', 0.9); T.led(3.2, 1.6, 0.4, a, 0.8, 'ag');
  },
  fiber: (T, a) => { // הקסה צהוב־גרפיט עם סליל סיב אופטי מתחת
    for (let i = 0; i < 6; i++) { const t = i / 6 * TAU + TAU / 12, x = Math.cos(t) * 6.6, y = Math.sin(t) * 6.6; T.tube([x * 0.2, y * 0.2, 0.6], [x, y, 0.6], [[0, 0.55], [1, 0.36]], i % 3 ? '#363d3a' : '#d0a93a'); T.rotor(x, y, 1.7, 2.75, { rev: i % 2 === 0, n: 3 }); }
    T.prism(ngon(0, 0, 2.9, 2.9, 6), -0.5, 1, '#d8b24a', { in: 0.92 }); T.prism(ngon(0, 0, 2.3, 2.3, 6), 1, 2.1, '#3a413e', { in: 0.7, b: 0.5, marks: [[ngon(0, 0, 0.8, 0.8, 6).map(p => [p[0], p[1], 2.12]), a, 'agl']] });
    T.cyl([0, -2, -2.4], [0, 2, -2.4], 1.6, '#c98a35', { b: -1.2, cap0: '#5d4a22', cap1: '#5d4a22', in0: '#e9cf86', in1: '#e9cf86' }); T.cyl([0, -2.3, -2.4], [0, -2, -2.4], 1.95, '#3a413e', { b: -1 }); T.cyl([0, 2, -2.4], [0, 2.3, -2.4], 1.95, '#3a413e', { b: -1 });
    const q = [[-1, 0, -3.6], [-3.6, 1.6, -4.7], [-7.5, 1, -5.1], [-12, 3, -5.8]].map(p => T.P(...p)); T.add(40, `<path d="M${f1(q[0][0])} ${f1(q[0][1])}C${f1(q[1][0])} ${f1(q[1][1])} ${f1(q[2][0])} ${f1(q[2][1])} ${f1(q[3][0])} ${f1(q[3][1])}" fill="none" stroke="#ffe9a0" stroke-width="1" class="adash" stroke-dasharray="7 3"/>`);
    T.ball(2.9, 0, 0.1, 0.95, '#2f3633', { lens: a, b: 0.9 }); T.led(-2.8, 0, 0.6, '#ff5a4f', 0.9);
  },
  viper: (T, a) => { // קוואד משוריין: תעלות מגן סביב הרוטורים, שריון זוויתי ותותח קדמי
    for (const [x, y] of [[5.4, 5.8], [5.4, -5.8], [-5.4, 5.8], [-5.4, -5.8]]) { T.tube([x * 0.25, y * 0.25, 0.3], [x, y, 0.3], [[0, 1.15], [1, 0.8]], '#59664a'); T.cyl([x, y, -0.3], [x, y, 1], 3.75, '#4a5540', { cap1: '#1a1f1b', n: 24, b: -0.6 }); T.disc([x, y, 1.05], [1, 0, 0], [0, 1, 0], 3.3, { n: 4, rev: x * y > 0, b: 0.4 }); }
    T.prism([[5.2, -1.1], [5.2, 1.1], [2.8, 3], [-3.6, 3], [-5, 1.4], [-5, -1.4], [-3.6, -3], [2.8, -3]], -1.3, 0.7, '#5f6d4e'); T.prism([[5.2, -1.1], [5.2, 1.1], [2.8, 3], [-3.6, 3], [-5, 1.4], [-5, -1.4], [-3.6, -3], [2.8, -3]], 0.7, 2.3, '#7c8b66', { in: 0.62, b: 0.7, lines: [[[[2, -1.6, 2.32], [2, 1.6, 2.32]], '#3f4a34', 0.8], [[[-1.6, -1.7, 2.32], [-1.6, 1.7, 2.32]], '#3f4a34', 0.8]], marks: [[[[1.3, -0.35, 2.34], [1.3, 0.35, 2.34], [-1, 0.35, 2.34], [-1, -0.35, 2.34]], a, 'agl']] });
    T.box(3.6, 0, -2.3, 2.2, 1.5, 1.1, '#39423a', { b: -0.4 }); T.cyl([4.4, 0, -1.8], [9.4, 0, -1.8], 0.3, '#2a2f2c', { in1: '#0a0c0b', b: 0.2 }); T.cyl([8.6, 0, -1.8], [9.6, 0, -1.8], 0.5, '#39403c', { in1: '#050706', b: 0.3 });
    T.ball(4.9, 1.9, -0.7, 0.8, '#2f3633', { lens: a, b: 1 }); for (const y of [-2.7, 2.7]) T.wire([[3, y, -1.3], [3.6, y * 1.3, -3.4], [-3, y * 1.3, -3.4], [-2.6, y, -1.3]], '#39423a', 2); T.led(-4.9, 0, 0.5, '#ff5a4f', 1);
  },
  kite: (T, a) => { // דאון סיור לבן־תכלת: כנפיים ארוכות וצרות וזנב V
    for (const s of [-1, 1]) {
      T.slab([[1.1, s * 0.4, 0.9], [0.6, s * 7.5, 1.3], [-0.2, s * 13.2, 2], [-1, s * 13.2, 2], [-1.2, s * 7.5, 1.3], [-1.5, s * 0.4, 0.9]], 0.22, '#dfe9ee', { lines: [[[[-0.7, s * 1, 0.95], [-0.65, s * 7.4, 1.33]], '#8ea3ae', 0.5]], marks: [[[[0.72, s * 5.6, 1.18], [0.65, s * 6.8, 1.27], [-1.15, s * 6.8, 1.27], [-1.2, s * 5.6, 1.18]], a]] });
      T.slab([[-0.2, s * 13.2, 2], [-0.7, s * 13.9, 3.6], [-1.3, s * 13.9, 3.6], [-1.1, s * 13.2, 2]], 0.1, a); T.led(-0.4, s * 13.3, 2.1, s > 0 ? '#5ef59a' : '#ff5a4f', 0.9);
      T.slab([[-6.2, s * 0.2, 0.7], [-7.4, s * 2.8, 2.9], [-8.4, s * 2.8, 2.9], [-7.9, s * 0.2, 0.7]], 0.15, '#c4d3db', { marks: [[[[-7.2, s * 2.35, 2.55], [-7.4, s * 2.8, 2.92], [-8.4, s * 2.8, 2.92], [-8.35, s * 2.35, 2.55]], a]] });
    }
    T.tube([-8.6, 0, 0.6], [5.4, 0, 0.6], [[0, 0.24], [0.4, 0.42], [0.62, 0.95], [0.85, 1], [0.95, 0.7], [1, 0.1]], '#e9f1f4', { bands: [[0.55, 0.58, a]], b: 0.5 }); T.prop(-8.8, 0, 0.6, 2.1, { tip: a }); T.ball(3.4, 0, -0.5, 0.72, '#3b4a53', { lens: a, b: 0.4 }); T.led(1.6, 0, 1.8, '#ffffff', 0.7);
  },
  hawk: (T, a) => { // מזל״ט תקיפה חולי: חרטום תפוח, כנף ישרה, שני טילים
    for (const s of [-1, 1]) {
      T.slab([[1.8, s * 0.8, 0.2], [0.6, s * 10.6, 0.8], [-0.9, s * 10.6, 0.8], [-1.6, s * 0.8, 0.2]], 0.3, '#c9bd98', { lines: [[[[-0.8, s * 1.4, 0.24], [-0.4, s * 10.3, 0.82]], '#8f8462', 0.5], [[[1.3, s * 4.6, 0.48], [-1.2, s * 4.6, 0.48]], '#8f8462', 0.4]], marks: [[[[0.8, s * 9, 0.74], [0.65, s * 10.1, 0.8], [-0.9, s * 10.1, 0.8], [-0.95, s * 9, 0.74]], a]] });
      storeMissile(T, 0.7, s * 4.4, -1.2, 5, 0.42, '#e4e6df', a); T.led(-0.2, s * 10.6, 0.9, s > 0 ? '#5ef59a' : '#ff5a4f', 0.9);
      T.slab([[-6.4, s * 0.3, 0.3], [-7.9, s * 3.2, 2.7], [-9.3, s * 3.2, 2.7], [-8.6, s * 0.3, 0.3]], 0.2, '#b5a980', { lines: [[[[-7.9, s * 0.6, 0.6], [-8.9, s * 3, 2.55]], '#8f8462', 0.5]] });
    }
    T.tube([-9, 0, 0], [7.6, 0, 0.3], [[0, 0.42], [0.18, 0.8], [0.55, 1.1], [0.72, 1.15], [0.86, 1.55], [0.94, 1.35], [0.99, 0.6], [1, 0.05]], '#d6caa6', { bands: [[0.4, 0.425, a], [0.7, 0.71, '#8f8462']], b: 0.4 }); T.prop(-9.2, 0, 0, 2.5, { n: 3, tip: a });
    T.ball(5.6, 0, -1.5, 1, '#3b3f39', { lens: a, b: 0.4 }); T.wire([[0.5, 0, 1.2], [0, 0, 2.3]], '#8f8462', 1.2); T.led(-3, 0, 1.2, '#ff5a4f', 0.8);
  },
  eagle: (T, a) => { // מזל״ט כבד: זנב כפול, מוט גדול ופצצות
    for (const s of [-1, 1]) {
      T.slab([[2.2, s * 0.9, 0.6], [1.6, s * 7, 0.9], [0.4, s * 13.4, 1.6], [-0.9, s * 13.4, 1.6], [-1.4, s * 7, 0.9], [-1.7, s * 0.9, 0.6]], 0.36, '#b9c3c6', { lines: [[[[-0.7, s * 1.4, 0.64], [-0.7, s * 7, 0.93], [-0.35, s * 13, 1.58]], '#7a878b', 0.5], [[[1.9, s * 4, 0.78], [-1.5, s * 4, 0.78]], '#7a878b', 0.4], [[[1.4, s * 8.5, 1.1], [-1.2, s * 8.5, 1.1]], '#7a878b', 0.4]], marks: [[[[0.75, s * 11.6, 1.42], [0.55, s * 12.6, 1.53], [-1, s * 12.6, 1.53], [-1.05, s * 11.6, 1.42]], a]] });
      T.tube([-9.6, s * 3.6, 0.7], [1.4, s * 3.6, 0.5], [[0, 0.3], [0.6, 0.46], [0.9, 0.6], [1, 0.1]], '#98a5a8', { b: 0.1 }); T.slab([[-7.8, s * 3.6, 0.9], [-9, s * 3.9, 4], [-10.3, s * 3.9, 4], [-10, s * 3.6, 0.9]], 0.18, '#a9b5b8', { marks: [[[[-8.8, s * 3.86, 3.4], [-9, s * 3.9, 4.02], [-10.3, s * 3.9, 4.02], [-10.25, s * 3.86, 3.4]], a]] });
      storeMissile(T, 0.6, s * 5.8, -0.9, 3.8, 0.62, '#66705a', a); storeMissile(T, 0.4, s * 8.6, -0.4, 3.4, 0.5, '#66705a', a); T.led(-0.2, s * 13.4, 1.7, s > 0 ? '#5ef59a' : '#ff5a4f', 1);
    }
    T.slab([[-9, -3.6, 1], [-9, 3.6, 1], [-10.1, 3.6, 1], [-10.1, -3.6, 1]], 0.18, '#a9b5b8'); T.tube([-4.6, 0, 0.5], [7.4, 0, 0.6], [[0, 0.8], [0.2, 1.3], [0.6, 1.4], [0.82, 1.75], [0.93, 1.4], [0.99, 0.5], [1, 0.05]], '#cfd8da', { bands: [[0.3, 0.33, a], [0.66, 0.675, '#7a878b']], b: 0.6 });
    T.prop(-4.9, 0, 0.5, 2.8, { n: 4, tip: a }); T.ball(4.6, 0, -1.5, 1.15, '#39413f', { lens: a, b: 0.4 }); T.box(0.6, 0, 1.7, 2.2, 0.9, 0.5, '#7a878b', { b: 0.9 }); T.led(-1.5, 0, 2, '#ff5a4f', 0.9);
  },
  thunder: (T, a) => { // מפציץ כבד: גוף רחב, ארבעה מנועי סילון וכנף משוכה
    for (const s of [-1, 1]) {
      T.slab([[4.2, s * 1.6, 0.8], [-0.6, s * 7.6, 1.1], [-4.2, s * 13, 1.5], [-6, s * 13, 1.5], [-4.6, s * 7, 1.1], [-3.8, s * 1.6, 0.8]], 0.5, '#6f6a62', { lines: [[[[-3, s * 2, 0.85], [-5, s * 12.8, 1.48]], '#403c37', 0.6], [[[1.4, s * 5, 1], [-4.1, s * 5, 1]], '#403c37', 0.5], [[[-1.4, s * 8.6, 1.2], [-4.9, s * 8.6, 1.2]], '#403c37', 0.5]], marks: [[[[-3.1, s * 11.2, 1.36], [-3.8, s * 12.3, 1.45], [-5.75, s * 12.3, 1.45], [-5.45, s * 11.2, 1.36]], a]] });
      for (const [x, y] of [[0.4, 4.4], [-2, 8]]) { T.tube([x - 2.6, s * y, -0.5], [x + 2.4, s * y, -0.5], [[0, 0.62], [0.3, 0.95], [0.85, 1.05], [1, 0.92]], '#8a847a', { cap1: '#2a2724', in1: '#0c0b0a', cap0: '#2a2724', in0: '#ffb27a', glow: true, bands: [[0.88, 1, a]], b: -0.5 }); T.box(x, s * y, 0.2, 1.8, 0.4, 0.7, '#57524b', { b: -0.3 }); }
      T.slab([[-7.2, s * 0.6, 1.4], [-9.4, s * 4.2, 1.9], [-10.8, s * 4.2, 1.9], [-10, s * 0.6, 1.4]], 0.25, '#7b756b'); storeMissile(T, 0.6, s * 2.3, -1.5, 4.2, 0.66, '#59604f', a); T.led(-4.9, s * 13, 1.6, s > 0 ? '#5ef59a' : '#ff5a4f', 1);
    }
    T.tube([-10.5, 0, 1], [8.4, 0, 0.5], [[0, 0.5], [0.2, 1.4], [0.45, 2], [0.75, 2.1], [0.9, 1.5], [0.98, 0.5], [1, 0.05]], '#8d867a', { bands: [[0.32, 0.345, a], [0.62, 0.63, '#57524b'], [0.8, 0.81, '#57524b']], b: 0.8 });
    T.slab([[-6.6, 0, 2], [-9.8, 0.05, 6], [-11.3, 0.05, 6], [-10.6, 0, 1.6]], 0.3, '#7b756b', { b: 1, marks: [[[[-9.3, 0.04, 5.2], [-9.8, 0.05, 6.02], [-11.3, 0.05, 6.02], [-11.2, 0.04, 5.2]], a]] });
    T.slab([[6.6, -0.75, 1.65], [7.2, 0, 1.3], [6.6, 0.75, 1.65], [5.1, 0.9, 2.25], [5.1, -0.9, 2.25]], 0.05, '#1c2a33', { b: 2 }); T.ball(5.2, 0, -1.6, 1, '#35322e', { lens: a, b: 0.4 }); T.led(-1, 0, 2.7, '#ff5a4f', 1);
  },
  shadow: (T, a) => { // כנף מעופפת: משטחים שבורים, שחור־סגול ופתחי פליטה מוסתרים
    const c = '#474b58', N = [8.6, 0, 0.1], T0 = [0.6, 0, 2.3], R = [-4.6, 0, 1];
    for (const s of [-1, 1]) {
      const W = [-6.6, s * 14, 0.5], K = [-3.4, s * 5.4, 0.5], M1 = [2, s * 4.2, 1.1];
      T.face([N, M1, T0], c, { g: 0.12, b: 0.7 }); T.face([T0, M1, K, R], tint(c, 0.92), { g: 0.2, b: 0.6, lines: [[[[-0.4, s * 1.4, 1.95], [-3, s * 1.9, 1.05]], '#2a2d37', 0.7]] });
      T.face([N, W, [-7.8, s * 13.4, 0.5], M1], tint(c, 1.06), { g: 0.35, lines: [[[N, W], a, 0.8]] }); T.face([M1, [-7.8, s * 13.4, 0.5], [-5.6, s * 9.4, 0.5], K], tint(c, 0.85), { g: 0.25, lines: [[[[-2, s * 6.6, 0.75], [-5.8, s * 9.2, 0.55]], '#2a2d37', 0.6]] });
      T.face([R, K, [-5, s * 2.8, 0.3]], tint(c, 0.7)); T.face([[2.6, s * 1.3, 1.98], [1, s * 2.9, 1.62], [-0.2, s * 2.5, 1.7], [0.6, s * 1.2, 2.18]], '#15171d', { b: 1.4 }); // כונסי אוויר
      T.face([[-4.1, s * 0.8, 1.05], [-3.7, s * 2.6, 0.86], [-4.3, s * 2.6, 0.7], [-4.7, s * 0.8, 0.9]], a, { b: 1.6 }); T.led(-7.2, s * 13.7, 0.6, a, 0.8, 'ag');
    }
    T.face([[5.6, -0.7, 1.05], [5.6, 0.7, 1.05], [3.8, 1, 1.72], [3.8, -1, 1.72]], '#12141a', { b: 1.6, lines: [[[[5.5, -0.6, 1.1], [5.5, 0.6, 1.1]], a, 0.9]] }); T.led(-0.4, 0, 2.35, '#ff5a4f', 0.7);
  },
  phantom: (T, a) => { // חמקן מתקדם: גוף ממוזג, זנבות נטויים וקווי אור טורקיז
    const c = '#33474c', N = [11, 0, 0.1], T0 = [3, 0, 2], T1 = [-4.4, 0, 1.7], tail = [-8.2, 0, 0.8];
    for (const s of [-1, 1]) {
      const L = [3.4, s * 2.7, 0.7], W0 = [0.6, s * 4.2, 0.6], W1 = [-6.4, s * 12, 0.5], W2 = [-8.4, s * 11.6, 0.5], W3 = [-5.4, s * 4.6, 0.6], E = [-8.8, s * 2.6, 0.6];
      T.face([N, L, T0], tint(c, 1.1), { g: 0.1, b: 0.9 }); T.face([T0, L, W0, T1], c, { g: 0.14, b: 0.8 }); T.face([T1, W0, W3, E, tail], tint(c, 0.86), { g: 0.2, b: 0.5, lines: [[[[-4.4, s * 1.2, 1.4], [-8.2, s * 1.4, 0.75]], '#18262a', 0.7]] });
      T.face([L, W1, W2, W3, W0], tint(c, 1.05), { g: 0.3, lines: [[[L, W1], a, 1], [[[-1.2, s * 5.2, 0.62], [-6.6, s * 10.8, 0.52]], '#18262a', 0.6], [[[-4.6, s * 5, 0.62], [-7.6, s * 11, 0.52]], a, 0.5]] });
      T.slab([[-4.8, s * 2.4, 1], [-8, s * 4.6, 4.2], [-9.6, s * 4.6, 4.2], [-8.6, s * 2.6, 0.9]], 0.16, '#3d555b', { b: 0.9, lines: [[[[-7.7, s * 4.4, 3.9], [-9.4, s * 4.4, 3.9]], a, 1]] });
      T.tube([-9.8, s * 1.2, 0.6], [-7, s * 1.2, 0.8], [[0, 0.62], [1, 0.85]], '#1e2b2f', { cap0: '#0c1416', in0: a, glow: true, b: -0.2 }); T.face([[3.2, s * 1.5, 1.3], [2.2, s * 2.9, 0.86], [0.6, s * 2.7, 0.98], [1.6, s * 1.4, 1.5]], '#0d1618', { b: 1.5 }); T.led(-7.4, s * 11.9, 0.6, a, 0.8, 'ag');
    }
    T.face([[7.8, 0, 1], [6, 0.85, 1.12], [3.4, 0.8, 1.85], [2.8, 0, 2.05], [3.4, -0.8, 1.85], [6, -0.85, 1.12]], '#0b1719', { b: 2, g: 0.1, lines: [[[[6, -0.8, 1.15], [7.7, 0, 1.03], [6, 0.8, 1.15]], a, 0.9]] }); T.led(-1.5, 0, 2, '#ff5a4f', 0.7);
  },
};
const DRONE_ACC = { wasp: '#5ef59a', kite: '#7cc8ff', hawk: '#ffd166', fiber: '#ffe08a', viper: '#b4e07a', eagle: '#ffb347', thunder: '#ff8a5c', shadow: '#b48cff', phantom: '#5cf0ff' };
const DRONE_CODE = { wasp: 'UAV-Q1', kite: 'UAV-R2', hawk: 'UAV-S3', fiber: 'FPV-F4', viper: 'UAV-A5', eagle: 'MALE-6', thunder: 'HVY-B7', shadow: 'LO-W8', phantom: 'LO-X9' };
const DRONE_S = { wasp: 6.2, fiber: 6.3, viper: 6.1, kite: 5.7, hawk: 6.1, eagle: 5.35, thunder: 5.2, shadow: 5.7, phantom: 6 };
const DRONE_YAW = { wasp: -0.75, fiber: -0.6, viper: -0.62, kite: -1.05, hawk: -0.95, eagle: -1.02, thunder: -1.02, shadow: -1.12, phantom: -1 };
function droneBody(id, o = {}) { // הגוף בלבד, בלי רקע
  const m = DRONE_MODEL[id] ? id : 'wasp', T = Scene3(Object.assign({ yaw: DRONE_YAW[m], pitch: 0.62, s: DRONE_S[m], x: 100, y: 58 }, o)); DRONE_MODEL[m](T, DRONE_ACC[m]); return T.out();
}

/* ---------- מסגרות ורקעים ---------- */
const BACKDROP = { // כל סוג פריט יושב בסביבה משלו
  pad: (k, a) => `<path d="M0 78H200V120H0Z" fill="#0c1310"/><path d="M0 78H200" stroke="${a}" stroke-opacity=".25"/><g stroke="#24382e" stroke-width=".7">${[...Array(11)].map((_, i) => `<path d="M${100 + (i - 5) * 13} 78L${100 + (i - 5) * 44} 120"/>`).join('')}<path d="M0 86H200M0 97H200M0 111H200"/></g><path d="M72 0L38 100Q100 118 162 100L128 0Z" fill="${a}" opacity=".055"/><ellipse cx="100" cy="98" rx="62" ry="14" fill="none" stroke="${a}" stroke-opacity=".5" stroke-width="1"/><ellipse cx="100" cy="98" rx="50" ry="11" fill="${a}" fill-opacity=".06" stroke="${a}" stroke-opacity=".3" stroke-dasharray="6 5" class="adash"/>`,
  rack: (k, a) => `<path d="M0 0H200V120H0Z" fill="#141c18"/>${[14, 52, 90, 128, 166].map(x => `<rect x="${x}" y="-4" width="32" height="92" rx="2" fill="#19231e" stroke="#24322b"/>`).join('')}<path d="M0 88H200V120H0Z" fill="#1d2823"/><path d="M0 88H200" stroke="#3d5548" stroke-width="1.6"/><path d="M58 92H142L150 108H50Z" fill="#0f1613" stroke="#33483d"/><path d="M60 0L40 90H160L140 0Z" fill="${a}" opacity=".06"/>`,
  blueprint: (k, a) => `<path d="M0 0H200V120H0Z" fill="#0c1a1d"/><path d="${[...Array(12)].map((_, i) => `M${i * 18} 0V120`).join('')}${[...Array(8)].map((_, i) => `M0 ${i * 18}H200`).join('')}" stroke="#17343a" stroke-width=".7"/><g stroke="${a}" stroke-opacity=".35" stroke-width=".7" fill="none"><circle cx="100" cy="60" r="46"/><path d="M100 4V116M20 60H180" stroke-dasharray="5 4"/><path d="M26 100H174M26 96V104M174 96V104"/></g>`,
  sky: (k, a) => `<linearGradient id="s${k}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#13232c"/><stop offset="1" stop-color="#46606a"/></linearGradient><path d="M0 0H200V120H0Z" fill="url(#s${k})"/><g fill="#a9bcc2" class="adrift"><ellipse cx="40" cy="92" rx="46" ry="8" opacity=".25"/><ellipse cx="160" cy="28" rx="40" ry="6" opacity=".18"/><ellipse cx="150" cy="104" rx="60" ry="10" opacity=".28"/><ellipse cx="60" cy="20" rx="30" ry="4" opacity=".14"/></g>`,
  night: (k, a) => `<radialGradient id="s${k}" cx=".5" cy=".62" r=".7"><stop offset="0" stop-color="#4a3f1e"/><stop offset=".5" stop-color="#141b1f"/><stop offset="1" stop-color="#05080b"/></radialGradient><path d="M0 0H200V120H0Z" fill="url(#s${k})"/>${[...Array(26)].map((_, i) => `<circle cx="${(i * 53) % 200}" cy="${(i * 29) % 74}" r="${0.4 + (i % 3) * 0.3}" fill="#dfe8f5" opacity="${0.3 + (i % 4) * 0.15}"/>`).join('')}<path d="M0 108L20 104V98H34V104L60 106V96H76V106L120 104L128 94H142V105L200 102V120H0Z" fill="#0a0e0c"/>`,
  field: (k, a) => `<linearGradient id="s${k}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1b2723"/><stop offset=".62" stop-color="#4c5a48"/><stop offset=".64" stop-color="#3a3f2e"/><stop offset="1" stop-color="#171a12"/></linearGradient><path d="M0 0H200V120H0Z" fill="url(#s${k})"/><path d="M0 76L26 66L58 74L92 62L130 73L166 64L200 74V80H0Z" fill="#26302a"/>`,
  tech: (k, a) => `<path d="M0 0H200V120H0Z" fill="#0b1210"/><g fill="none" stroke="#1d3329" stroke-width="1">${[...Array(7)].map((_, i) => `<path d="M${i * 34 - 10} 0V${20 + i * 9 % 30}L${i * 34 + 6} ${36 + i * 9 % 30}V120"/><circle cx="${i * 34 + 6}" cy="${44 + i * 9 % 30}" r="1.8" fill="#1d3329"/>`).join('')}</g><ellipse cx="100" cy="100" rx="58" ry="11" fill="#101b16" stroke="${a}" stroke-opacity=".4"/>`,
};
function artFrame(inner, accent, code, op) { // רקע לפי סוג, תאורה, פינות ותווית
  const k = 'a' + (++ARTN), bg = (op && op.bg) || 'pad', w = 200, h = 120;
  return `<svg viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg" role="img" preserveAspectRatio="xMidYMid slice"><defs>
<radialGradient id="g${k}" cx="50%" cy="38%" r="75%"><stop offset="0" stop-color="#2c3f35"/><stop offset=".55" stop-color="#131c18"/><stop offset="1" stop-color="#060907"/></radialGradient>
<radialGradient id="l${k}" cx="50%" cy="42%" r="55%"><stop offset="0" stop-color="${accent}" stop-opacity=".22"/><stop offset="1" stop-color="${accent}" stop-opacity="0"/></radialGradient>
<radialGradient id="v${k}" cx="50%" cy="50%" r="72%"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".55"/></radialGradient></defs>
<rect width="${w}" height="${h}" fill="url(#g${k})"/>${BACKDROP[bg](k, accent)}<rect width="${w}" height="${h}" fill="url(#l${k})"/>
${inner}<rect width="${w}" height="${h}" fill="url(#v${k})" pointer-events="none"/>
<path d="M6 14V6H14M${w - 14} 6H${w - 6}V14M${w - 6} ${h - 14}V${h - 6}H${w - 14}M14 ${h - 6}H6V${h - 14}" stroke="${accent}" stroke-width="1.2" fill="none" opacity=".6"/>
${code ? `<text x="${w - 11}" y="${h - 10}" direction="ltr" unicode-bidi="embed" text-anchor="end" font-family="ui-monospace,Menlo,Consolas,monospace" font-size="6.5" fill="${accent}" opacity=".75" letter-spacing="1">${code}</text>` : ''}</svg>`;
}
const shadowE = (x, y, rx, ry, o = 0.5) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="#000" opacity="${o}"/>`;
const droneArt = id => artFrame(`<g class="ashadow">${shadowE(100, 98, 40, 8, 0.45)}</g><g class="afloat">${droneBody(id)}</g>`, DRONE_ACC[id] || '#5ef59a', DRONE_CODE[id]);

/* ---------- הבמה של ההאנגר: הרחפן הנבחר מסתובב, ואפשר לגרור אותו ---------- */
const HERO = { id: null, yaw: 0, off: 0, v: 0, drag: null, t: 0, last: 0, pitch: 0.55 };
const heroArt = id => `<div class="stage" id="stage" style="--ac:${DRONE_ACC[id]}">
  <svg viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" role="img"><defs>
    <linearGradient id="hw" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1b2621"/><stop offset="1" stop-color="#0b110e"/></linearGradient><linearGradient id="hf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1a2520"/><stop offset="1" stop-color="#070b09"/></linearGradient>
    <linearGradient id="hb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eafff2" stop-opacity=".32"/><stop offset="1" stop-color="#eafff2" stop-opacity="0"/></linearGradient><radialGradient id="hp"><stop offset="0" stop-color="${DRONE_ACC[id]}" stop-opacity=".3"/><stop offset="1" stop-color="${DRONE_ACC[id]}" stop-opacity="0"/></radialGradient></defs>
    <path d="M0 0H320V132H0Z" fill="url(#hw)"/>${[...Array(9)].map((_, i) => `<path d="M${i * 40} 0V132" stroke="#26352d"/><path d="M${i * 40 + 2} 0V132" stroke="#0a0f0c"/>`).join('')}
    <path d="M84 30H236V132H84Z" fill="#0a100d" stroke="#2c3f35"/><path d="M84 47H236M84 64H236M84 81H236M84 98H236M84 115H236" stroke="#1a2620" stroke-width="2"/><path d="M84 30L92 22H228L236 30Z" fill="#2a3b32"/>
    <g opacity=".9"><path d="M18 74H64V132H18Z" fill="#141d18" stroke="#2c3f35"/><path d="M18 92H64M18 111H64" stroke="#2c3f35"/><rect x="23" y="80" width="14" height="11" fill="#3b4a34"/><rect x="42" y="83" width="16" height="8" fill="#4d4632"/><rect x="24" y="99" width="24" height="11" fill="#39443f"/><rect x="25" y="118" width="12" height="12" fill="#5a3d2a"/><rect x="42" y="116" width="17" height="14" fill="#33413a"/></g>
    <g opacity=".95"><rect x="258" y="66" width="46" height="32" rx="2" fill="#08110d" stroke="#355043"/><path d="M262 88l7-9 6 5 8-12 7 8 9-6" fill="none" stroke="var(--ac)" stroke-width="1.4" class="adash" stroke-dasharray="30 6"/><path d="M279 98v34M266 132h28" stroke="#2c3f35" stroke-width="3"/></g>
    <path d="M0 132H320V200H0Z" fill="url(#hf)"/><g stroke="#2a3d33" stroke-width=".7" opacity=".8">${[...Array(15)].map((_, i) => `<path d="M${160 + (i - 7) * 26} 132L${160 + (i - 7) * 70} 200"/>`).join('')}<path d="M0 141H320M0 155H320M0 176H320"/></g>
    ${[70, 160, 250].map(x => `<rect x="${x - 17}" y="6" width="34" height="4" rx="2" fill="#eafff2" class="alamp"/><path d="M${x - 16} 10L${x - 46} 170H${x + 46}L${x + 16} 10Z" fill="url(#hb)" opacity=".32"/>`).join('')}
    <ellipse cx="160" cy="164" rx="116" ry="25" fill="#0b120f" stroke="#3a5447" stroke-width="1.6"/><ellipse cx="160" cy="161" rx="112" ry="23" fill="#141f1a" stroke="var(--ac)" stroke-opacity=".7"/><ellipse cx="160" cy="161" rx="98" ry="19.5" fill="none" stroke="var(--ac)" stroke-opacity=".35" stroke-dasharray="3 7" stroke-width="3" class="adash"/><ellipse cx="160" cy="161" rx="112" ry="23" fill="url(#hp)"/>
    <g class="ashadow"><ellipse cx="160" cy="161" rx="66" ry="12" fill="#000" opacity=".5"/></g><g class="afloat" id="heroG"></g>
    <g fill="#eafff2">${[...Array(12)].map((_, i) => `<circle cx="${30 + i * 23}" cy="${40 + (i * 37) % 100}" r=".8" opacity=".3" class="amote" style="animation-delay:-${i * 0.9}s"/>`).join('')}</g></svg>
  <div class="scan"></div><div class="hint">↔ גררו לסיבוב</div></div>`;
const calmMotion = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
function heroStart(id) { // נקרא אחרי שהמסך נבנה
  const st = $('stage'); if (!st) return; if (HERO.id !== id) { HERO.id = id; HERO.off = 0; HERO.t = 0; HERO.v = calmMotion() ? 0 : 2.4; HERO.pop = 1; } HERO.last = 0; HERO.drag = null; heroTick(performance.now());
  st.onpointerdown = e => { HERO.drag = e.clientX; HERO.v = 0; try { st.setPointerCapture(e.pointerId); } catch (er) { } };
  st.onpointermove = e => { if (HERO.drag === null) return; const d = (e.clientX - HERO.drag) * 0.013; HERO.off += d; HERO.v = d * 18; HERO.drag = e.clientX; HERO.last = 0; };
  st.onpointerup = st.onpointercancel = () => { HERO.drag = null; };
}
function heroTick(t) { // עד 30 פריימים בשנייה, ורק כשהבמה על המסך
  const g = $('heroG'); if (!g || !HERO.id || document.hidden || $('screen').classList.contains('hidden')) return; if (HERO.last && t - HERO.last < 32) return;
  const calm = calmMotion(), dt = HERO.last ? Math.min(0.1, (t - HERO.last) / 1000) : 0.016; if (HERO.last && $('screen').scrollTop > 620) { HERO.last = t; return; }
  if (calm && HERO.last && HERO.drag === null && Math.abs(HERO.v) < 0.02) return; HERO.last = t; HERO.t += dt;
  if (HERO.drag === null) { HERO.off += HERO.v * dt; HERO.v *= Math.exp(-dt * 2.4); }
  const sway = calm ? 0 : Math.sin(HERO.t * 0.45) * 0.3, y = (DRONE_YAW[HERO.id] || 0) + HERO.off + sway; HERO.pop = Math.max(0, (HERO.pop || 0) - dt * 2.2); const e = HERO.pop * HERO.pop;
  g.innerHTML = droneBody(HERO.id, { yaw: y, pitch: 0.5 + (calm ? 0 : Math.sin(HERO.t * 0.6) * 0.06), s: DRONE_S[HERO.id] * 1.72 * (1 - e * 0.35), x: 160, y: 96 - e * 26, ang: HERO.t * 900 }); g.style.opacity = 1 - e;
}
