'use strict';
/* DroneStrike — עולם: יצירת מפה פרוצדורלית (כבישים, בניינים, ים ונמל). נטען מ־index.html לפי הסדר; כל הקבצים חולקים את אותו מרחב גלובלי. */
/* =====================================================================
   עולם: יצירת מפה פרוצדורלית (כבישים, בניינים, מטעים, שדות, תבליט)
   ===================================================================== */
const ZONES = {
  gaza: { name: 'עזה', desc: 'צפוף, בניינים נמוכים והרבה הריסות', style: 'urban', aa: 0.3, aaAcc: 0.6, threat: 'נמוך', sp: 82, jit: 7, rem: 0.06, cores: 1, coreR: [600, 740], base: 0.18, ground: [178, 168, 146], hill: 0.12, civ: 70, cars: 10, floors: [1, 3], ruin: 0.24, craters: 45, bcol: ['#c6c0b2', '#b1ab9e', '#d2ccbe', '#9f9a8e', '#9aa1a4'], tree: '#55613f' },
  lebanon: { name: 'לבנון', desc: 'כפרים בין גבעות וסבך צמחייה', style: 'village', aa: 1, aaAcc: 1, threat: 'גבוה', sp: 128, jit: 24, rem: 0.24, cores: 3, coreR: [180, 240], base: 0.02, ground: [112, 120, 86], hill: 1.4, civ: 36, cars: 7, floors: [1, 3], ruin: 0.03, craters: 8, forest: 0.55, bcol: ['#d2c9b6', '#c2b8a2', '#9c5a4a', '#dad2c0', '#9aa1a4'], tree: '#3c4c2c' },
  yemen: { name: 'תימן', desc: 'עיירות בוץ עתיקות, הרים וואדיות', style: 'town', aa: 0.5, aaAcc: 0.75, threat: 'בינוני', sp: 150, jit: 26, rem: 0.28, cores: 2, coreR: [200, 260], base: 0, ground: [170, 140, 102], hill: 1.6, civ: 36, cars: 6, floors: [2, 5], ruin: 0.06, craters: 14, bcol: ['#a98b66', '#9a7c5a', '#b99b75', '#8d7255', '#9aa1a4'], tree: '#5c6440' },
  judea: { name: 'יהודה ושומרון', desc: 'מחנה פליטים צפוף וסמטאות צרות — כללי פתיחה באש מחמירים', style: 'urban', strict: true, aa: 0.1, aaAcc: 0.5, threat: 'נמוך', sp: 60, jit: 6, rem: 0.04, cores: 1, coreR: [520, 640], base: 0.1, ground: [170, 162, 140], hill: 0.6, civ: 95, cars: 8, floors: [2, 4], ruin: 0.05, craters: 10, bcol: ['#d8d2c4', '#c9c2b2', '#e2dccd', '#b8b2a4', '#a6aaa8'], tree: '#5a6644' },
  syria: { name: 'סוריה', desc: 'רמת הגולן: בזלת, מוצבים נטושים וכפרים קטנים', style: 'open', rocks: true, aa: 0.9, aaAcc: 0.95, threat: 'גבוה', sp: 190, jit: 22, rem: 0.3, cores: 2, coreR: [150, 200], base: 0, ground: [116, 110, 96], hill: 0.9, civ: 24, cars: 6, floors: [1, 2], ruin: 0.18, craters: 14, industry: 0.04, compound: 0.32, bcol: ['#8e8a82', '#7c7872', '#a09a90', '#6e6b66', '#9ba3a8'], tree: '#4e5a3a' },
  hodeidah: { name: 'חודיידה', desc: 'נמל בים סוף: מכולות, מנופים, ספינות וסירות', style: 'town', port: true, aa: 0.55, aaAcc: 0.8, threat: 'בינוני', sp: 140, jit: 18, rem: 0.2, cores: 2, coreR: [190, 250], base: 0.04, ground: [178, 152, 112], hill: 0.3, civ: 40, cars: 8, floors: [1, 4], ruin: 0.05, craters: 8, bcol: ['#b39674', '#a4876a', '#c4a684', '#93785a', '#9aa1a4'], tree: '#5c6440' },
  iraq: { name: 'עיראק', desc: 'מדבר פתוח, כבישים ארוכים ובסיסי מיליציות', style: 'open', aa: 0.6, aaAcc: 0.8, threat: 'בינוני', sp: 270, jit: 30, rem: 0.45, cores: 1, coreR: [160, 210], base: 0, ground: [200, 182, 142], hill: 0.35, civ: 16, cars: 9, floors: [1, 2], ruin: 0.05, craters: 6, industry: 0.08, bcol: ['#cbbd9c', '#bcae8e', '#d6c9aa', '#ab9e80', '#9ba3a8'], tree: '#6b6e4a' },
  iran: { name: 'איראן', desc: 'מדבר, מפעלים ובסיסי טילים', style: 'open', aa: 0.65, aaAcc: 0.85, threat: 'בינוני', sp: 200, jit: 18, rem: 0.3, cores: 2, coreR: [170, 220], base: 0, ground: [186, 174, 150], hill: 0.6, civ: 22, cars: 8, floors: [1, 2], ruin: 0, craters: 0, industry: 0.4, bcol: ['#c4b9a2', '#b3a88f', '#d0c6b0', '#a59a82', '#9ba3a8'], tree: '#646a48' },
};
const ZORDER = ['gaza', 'judea', 'lebanon', 'syria', 'yemen', 'hodeidah', 'iran', 'iraq'];
const REGION_TYPES = {
  gaza: ['strike', 'cas', 'rescue', 'recon', 'defend', 'launch', 'knock', 'tunnels', 'pol'], lebanon: ['strike', 'cas', 'recon', 'rescue', 'launch', 'convoy', 'defend', 'scoot', 'downed', 'tunnels', 'dual'],
  yemen: ['strike', 'recon', 'cas', 'convoy', 'launch', 'scoot', 'smuggle', 'downed', 'dual'], iran: ['strike', 'recon', 'convoy', 'launch', 'scoot', 'dual', 'fortress', 'smuggle'],
  judea: ['pol', 'knock', 'cas', 'rescue', 'recon', 'strike', 'defend'], syria: ['strike', 'scoot', 'convoy', 'downed', 'fortress', 'dual', 'cas', 'launch'],
  hodeidah: ['boats', 'strike', 'smuggle', 'convoy', 'launch', 'recon', 'scoot'], iraq: ['convoy', 'smuggle', 'recon', 'strike', 'scoot', 'downed', 'dual', 'fortress'],
};
const BOARD_N = 6;
const REGION_KINDS = { judea: ['cache', 'depot', 'shaft', 'technical', 'cache'], syria: ['launcher', 'tel', 'technical', 'cache', 'depot', 'uav'], hodeidah: ['uav', 'depot', 'cache', 'technical', 'launcher', 'tel'], iraq: ['technical', 'depot', 'uav', 'launcher', 'cache', 'tel'], gaza: ['launcher', 'launcher', 'cache', 'technical', 'shaft', 'shaft', 'depot'], lebanon: ['launcher', 'launcher', 'cache', 'technical', 'depot', 'shaft'], yemen: ['launcher', 'uav', 'uav', 'tel', 'technical', 'cache'], iran: ['tel', 'tel', 'tel', 'factory', 'factory', 'uav'] };
const CAMPAIGN = {
  gaza: { stages: [{ type: 'strike', diff: 0, name: 'מנהרות הגבול' }, { type: 'cas', diff: 1, name: 'כניסה לשכונה' }, { type: 'launch', diff: 1, name: 'ציד המשגרים' }, { type: 'rescue', diff: 2, name: 'הבית עם הדלת הכחולה' }, { type: 'defend', diff: 3, name: 'המוצב בקו' }] },
  lebanon: { need: ['gaza', 3], stages: [{ type: 'launch', diff: 1, name: 'משגרים בסבך' }, { type: 'convoy', diff: 1, name: 'שיירת הנשק' }, { type: 'cas', diff: 2, name: 'הרכס' }, { type: 'strike', diff: 3, name: 'מחסני הכפר' }, { type: 'rescue', diff: 3, name: 'חילוץ מהכפר' }] },
  yemen: { need: ['lebanon', 3], stages: [{ type: 'strike', diff: 1, name: 'אתר הכטב״מים' }, { type: 'convoy', diff: 2, name: 'המשאיות מהנמל' }, { type: 'launch', diff: 2, name: 'משגרי ההר' }, { type: 'cas', diff: 3, name: 'נחיתה בוואדי' }, { type: 'strike', diff: 3, name: 'הר המשגרים' }] },
  judea: { need: ['gaza', 3], stages: [{ type: 'pol', diff: 1, name: 'מי המפקד?' }, { type: 'knock', diff: 1, name: 'הבית בסמטה' }, { type: 'cas', diff: 2, name: 'כניסה למחנה' }, { type: 'rescue', diff: 3, name: 'חילוץ מהמחנה' }, { type: 'pol', diff: 3, name: 'המבוקש' }] },
  syria: { need: ['lebanon', 3], stages: [{ type: 'convoy', diff: 1, name: 'הכביש לדמשק' }, { type: 'strike', diff: 2, name: 'המוצב הנטוש' }, { type: 'downed', diff: 2, name: 'הרחפן שנפל ברמה' }, { type: 'fortress', diff: 3, name: 'המתקן בהר' }, { type: 'scoot', diff: 4, name: 'משגרי הבזלת' }] },
  hodeidah: { need: ['yemen', 3], stages: [{ type: 'boats', diff: 1, name: 'סירות הנפץ' }, { type: 'smuggle', diff: 2, name: 'המכולה החשודה' }, { type: 'strike', diff: 2, name: 'מחסני הנמל' }, { type: 'scoot', diff: 3, name: 'משגר בין המכולות' }, { type: 'boats', diff: 4, name: 'המטח על הספינה' }] },
  iraq: { need: ['iran', 2], stages: [{ type: 'convoy', diff: 2, name: 'הכביש המהיר' }, { type: 'smuggle', diff: 2, name: 'מעבר הגבול' }, { type: 'scoot', diff: 3, name: 'משגרי המדבר' }, { type: 'dual', diff: 3, name: 'שתי מטרות' }, { type: 'strike', diff: 4, name: 'בסיס המיליציות' }] },
  iran: { need: ['yemen', 3], stages: [{ type: 'recon', diff: 2, name: 'בעקבות המשגר' }, { type: 'strike', diff: 2, name: 'בסיס הטילים' }, { type: 'convoy', diff: 3, name: 'שיירת הטילים' }, { type: 'strike', diff: 4, name: 'מערך השיגור' }, { type: 'launch', diff: 4, name: 'המכה האחרונה' }] },
};
const CAMP_MULT = 1.5, CAMP_BONUS = 4000;
const regionOpen = r => { const n = CAMPAIGN[r].need; return !n || (S && S.camp[n[0]] >= n[1]); };
const TILE = 250, TN = Math.ceil(WORLD / TILE);
const TH_B = ['#5c5c5c', '#666666', '#545454', '#717171', '#6b6b6b'];
let WD = null;

function vnoise(n) {
  const w = n + 1, g = new Float32Array(w * w); for (let i = 0; i < g.length; i++) g[i] = R();
  return (u, v) => {
    u = clamp(u, 0, 0.99999) * n; v = clamp(v, 0, 0.99999) * n;
    const x = u | 0, y = v | 0, fx = u - x, fy = v - y, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy), i = y * w + x;
    const a = g[i], b = g[i + 1], c = g[i + w], d = g[i + w + 1];
    return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
  };
}
const tileOf = (x, y) => clamp(Math.floor(y / TILE), 0, TN - 1) * TN + clamp(Math.floor(x / TILE), 0, TN - 1);

function genWorld(seed, zk) {
  R = mulberry32(seed >>> 0);
  const Z = ZONES[zk], W = WORLD;
  /* ----- ים (בנמל): קו חוף מתפתל במערב המפה ----- */
  const port = !!Z.port, cph = rnd(TAU), coast = y => W * 0.27 + Math.sin(y / W * 5 + cph) * 30 + Math.sin(y / W * 13 + cph * 2) * 10;
  const isSea = (x, y) => port && x < coast(y);
  /* ----- צפיפות בנייה: מרכזי ישוב ----- */
  const cores = [];
  for (let i = 0; i < Z.cores; i++) {
    let c, t = 0;
    do { c = { x: rnd(port ? W * .45 : W * .2, W * .8), y: rnd(W * .2, W * .8), r: rnd(Z.coreR[0], Z.coreR[1]) }; t++; }
    while (t < 40 && cores.some(o => dist(o.x, o.y, c.x, c.y) < (o.r + c.r) * 0.7));
    cores.push(c);
  }
  if (Z.style === 'urban') { cores[0].x = rnd(W * .42, W * .58); cores[0].y = rnd(W * .42, W * .58); }
  const dens = (x, y) => { let d = Z.base; for (const c of cores) { const k = 1 - dist(x, y, c.x, c.y) / c.r; if (k > 0) d = Math.max(d, Z.base + (1 - Z.base) * Math.min(1, k * 1.7)); } return d; };

  /* ----- רשת כבישים ----- */
  const n = Math.round(W / Z.sp), sp = W / n, off = -sp * 0.4, N = n + 2;
  const nodes = [];
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const e = i === 0 || j === 0 || i === N - 1 || j === N - 1;
    const x = off + i * sp + (e ? 0 : rnd(-Z.jit, Z.jit)), y = off + j * sp + (e ? 0 : rnd(-Z.jit, Z.jit));
    nodes.push({ x, y, adj: [], inMap: x > 12 && y > 12 && x < W - 12 && y < W - 12 && !isSea(x - 14, y), comp: false });
  }
  const nid = (i, j) => j * N + i;
  const edges = [], me = Z.style === 'urban' ? 3 : 2, mo = rint(0, me - 1);
  function addE(a, b, main) {
    const A = nodes[a], B = nodes[b], d = dens((A.x + B.x) / 2, (A.y + B.y) / 2);
    if (port && (isSea(A.x - 14, A.y) || isSea(B.x - 14, B.y))) return;
    if (!main && R() < Z.rem * (1.7 - d)) return;
    edges.push({ a, b, main, dirt: !main && Z.style !== 'urban' && d < 0.3, len: dist(A.x, A.y, B.x, B.y) });
  }
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    if (i < N - 1) addE(nid(i, j), nid(i + 1, j), j % me === mo);
    if (j < N - 1) addE(nid(i, j), nid(i, j + 1), i % me === mo);
  }
  edges.forEach((e, k) => { nodes[e.a].adj.push(k); nodes[e.b].adj.push(k); });
  { // רכיב קשירות ראשי (רק צמתים בתוך המפה)
    let s = -1, bd = 1e9;
    nodes.forEach((nd, k) => { if (!nd.inMap) return; const d = dist(nd.x, nd.y, W / 2, W / 2); if (d < bd && nd.adj.some(q => edges[q].main)) { bd = d; s = k; } });
    const q = [s]; nodes[s].comp = true;
    while (q.length) { const u = q.pop(); for (const k of nodes[u].adj) { const e = edges[k], v = e.a === u ? e.b : e.a; if (!nodes[v].comp && nodes[v].inMap) { nodes[v].comp = true; q.push(v); } } }
  }

  /* ----- בלוקים ובניינים ----- */
  const B = [], trees = [], fields = [], walls = [], forests = [], tanks = [], factories = [], RH = 6.8;
  function addB(x, y, w, h, f) {
    if (w < 5 || h < 5) return null;
    const b = { id: B.length, x, y, w, h, f, s: rint(0, 3), hp: 0, mhp: 0, ruined: false, det: [] };
    b.mhp = b.hp = Math.round(90 + 45 * f + w * h * 0.25);
    const nd = Math.floor(w * h / 80 * rnd(0.2, 1.1));
    for (let k = 0; k < nd; k++) b.det.push([rnd(1, w - 2), rnd(1, h - 2), chance(0.6) ? 0 : 1]);
    B.push(b); return b;
  }
  function urbanBlock(x0, y0, x1, y1, de) {
    const lots = [];
    (function split(x, y, w, h, dep) {
      const mx = rnd(15, 24);
      if ((w < mx * 1.6 && h < mx * 1.6) || dep > 7) { lots.push([x, y, w, h]); return; }
      if (w > h) { const s = w * rnd(0.35, 0.65); split(x, y, s, h, dep + 1); split(x + s, y, w - s, h, dep + 1); }
      else { const s = h * rnd(0.35, 0.65); split(x, y, w, s, dep + 1); split(x, y + s, w, h - s, dep + 1); }
    })(x0, y0, x1 - x0, y1 - y0, 0);
    for (const [x, y, w, h] of lots) {
      if (R() < 0.5 + 0.45 * de) { const g = rnd(0.8, 2.2); addB(x + g, y + g, w - 2 * g, h - 2 * g, clamp(1 + Math.floor(de * rnd(0.5, 5.5)), Z.floors[0], Z.floors[1])); }
      else if (chance(0.35)) trees.push({ x: x + w / 2 + rnd(-2, 2), y: y + h / 2 + rnd(-2, 2), r: rnd(2.5, 4) });
    }
  }
  function orchard(x0, y0, x1, y1, avoid) {
    const s = rnd(5.5, 7.5);
    for (let y = y0 + 3; y < y1 - 2; y += s) for (let x = x0 + 3; x < x1 - 2; x += s) {
      if (avoid && avoid.some(o => x > o.x - 4 && x < o.x + o.w + 4 && y > o.y - 4 && y < o.y + o.h + 4)) continue;
      if (chance(0.9)) trees.push({ x: x + rnd(-0.6, 0.6), y: y + rnd(-0.6, 0.6), r: rnd(1.8, 2.6) });
    }
  }
  function villageBlock(x0, y0, x1, y1, de) {
    const town = Z.style === 'town', gap = town ? 2.5 : 5, area = (x1 - x0) * (y1 - y0), cnt = Math.round(area / (town ? 260 : 700) * (0.4 + de)), local = [];
    for (let k = 0; k < cnt; k++) for (let t = 0; t < 12; t++) {
      const w = rnd(8, 16), h = rnd(8, 15), x = rnd(x0, x1 - w), y = rnd(y0, y1 - h);
      if (x < x0 || y < y0 || x + w > x1 || y + h > y1) continue;
      if (local.some(o => x < o.x + o.w + gap && x + w + gap > o.x && y < o.y + o.h + gap && y + h + gap > o.y)) continue;
      const b = addB(x, y, w, h, rint(Z.floors[0], Z.floors[1])); if (b) local.push(b);
      if (!town) for (let q = rint(0, 3); q > 0; q--) trees.push({ x: x + rnd(-4, w + 4), y: y + rnd(-4, h + 4), r: rnd(2.2, 3.6) });
      break;
    }
    if (!town && chance(0.4)) orchard(x0, y0, x1, y1, local);
  }
  function forest(x0, y0, x1, y1) { // סבך: שטיח צמחייה כהה על הקרקע + עצים צפופים מעליו
    forests.push({ x: x0, y: y0, w: x1 - x0, h: y1 - y0 });
    for (let y = y0 + 3; y < y1 - 2; y += rnd(7.5, 9.5)) for (let x = x0 + 3; x < x1 - 2; x += rnd(7.5, 9.5)) if (chance(0.85)) trees.push({ x: x + rnd(-2.5, 2.5), y: y + rnd(-2.5, 2.5), r: rnd(3.4, 5.2) });
  }
  function factory(x0, y0, x1, y1) { // מתחם תעשייה: חומה, אולמות גדולים ומכלים
    const w = Math.min(x1 - x0 - 4, rnd(80, 130)), h = Math.min(y1 - y0 - 4, rnd(60, 100)); if (w < 50 || h < 40) return compound(x0, y0, x1, y1);
    const x = rnd(x0 + 2, x1 - w - 2), y = rnd(y0 + 2, y1 - h - 2); walls.push({ x, y, w, h }); factories.push({ x: x + w / 2, y: y + h / 2 });
    const local = [];
    for (let k = rint(1, 3); k > 0; k--) for (let t = 0; t < 14; t++) {
      const bw = rnd(24, Math.min(60, w - 10)), bh = rnd(14, Math.min(34, h - 10)), bx = rnd(x + 3, x + w - bw - 3), by = rnd(y + 3, y + h - bh - 3);
      if (local.some(o => bx < o.x + o.w + 5 && bx + bw + 5 > o.x && by < o.y + o.h + 5 && by + bh + 5 > o.y)) continue;
      const b = addB(bx, by, bw, bh, rint(1, 2)); if (b) { b.ind = true; b.s = 4; b.det = b.det.filter(d => d[2] === 1); local.push(b); } break;
    }
    for (let k = rint(2, 6); k > 0; k--) for (let t = 0; t < 10; t++) {
      const r = rnd(3, 6), tx = rnd(x + r + 2, x + w - r - 2), ty = rnd(y + r + 2, y + h - r - 2);
      if (local.some(o => tx > o.x - r - 2 && tx < o.x + o.w + r + 2 && ty > o.y - r - 2 && ty < o.y + o.h + r + 2) || tanks.some(o => dist(o.x, o.y, tx, ty) < o.r + r + 2)) continue;
      tanks.push({ x: tx, y: ty, r }); break;
    }
  }
  function fieldRect(x0, y0, x1, y1) { const m = rnd(2, 6); return { x: x0 + m, y: y0 + m, w: x1 - x0 - 2 * m, h: y1 - y0 - 2 * m, k: rint(0, 3), dir: chance(0.5) }; }
  function scrub(x0, y0, x1, y1, k) { const c = Math.round((x1 - x0) * (y1 - y0) / 2500 * k); for (let i = 0; i < c; i++) trees.push({ x: rnd(x0, x1), y: rnd(y0, y1), r: rnd(0.9, 1.8) }); }
  function compound(x0, y0, x1, y1) {
    const w = rnd(30, 55), h = rnd(25, 45); if (x1 - x0 < w + 4 || y1 - y0 < h + 4) return;
    const x = rnd(x0 + 2, x1 - w - 2), y = rnd(y0 + 2, y1 - h - 2); walls.push({ x, y, w, h });
    const local = [];
    for (let k = rint(1, 3); k > 0; k--) for (let t = 0; t < 10; t++) {
      const bw = rnd(8, Math.min(18, w - 6)), bh = rnd(7, Math.min(15, h - 6)), bx = rnd(x + 2, x + w - bw - 2), by = rnd(y + 2, y + h - bh - 2);
      if (local.some(o => bx < o.x + o.w + 3 && bx + bw + 3 > o.x && by < o.y + o.h + 3 && by + bh + 3 > o.y)) continue;
      const b = addB(bx, by, bw, bh, rint(1, 2)); if (b) local.push(b); break;
    }
  }
  function ruralBlock(x0, y0, x1, y1) {
    const r = R();
    if (Z.style === 'village') { if (r < Z.forest) forest(x0, y0, x1, y1); else if (r < Z.forest + 0.2) orchard(x0, y0, x1, y1, null); else if (r < Z.forest + 0.35) fields.push(fieldRect(x0, y0, x1, y1)); else scrub(x0, y0, x1, y1, 12); }
    else if (Z.style === 'town') { if (r < 0.35) fields.push(fieldRect(x0, y0, x1, y1)); else if (r < 0.5) compound(x0, y0, x1, y1); else scrub(x0, y0, x1, y1, 3); }
    else if (Z.style === 'open') { if (r < Z.industry) factory(x0, y0, x1, y1); else if (r < Z.industry + (Z.compound || 0.12)) compound(x0, y0, x1, y1); else if (r < Z.industry + 0.25) fields.push(fieldRect(x0, y0, x1, y1)); else scrub(x0, y0, x1, y1, 3); }
    else { if (r < 0.5) fields.push(fieldRect(x0, y0, x1, y1)); else if (r < 0.75) orchard(x0, y0, x1, y1, null); else scrub(x0, y0, x1, y1, 6); if (chance(0.25)) compound(x0, y0, x1, y1); }
  }
  for (let j = 0; j < N - 1; j++) for (let i = 0; i < N - 1; i++) {
    const a = nodes[nid(i, j)], b = nodes[nid(i + 1, j)], c = nodes[nid(i, j + 1)], d = nodes[nid(i + 1, j + 1)];
    let x0 = Math.max(a.x, c.x) + RH, x1 = Math.min(b.x, d.x) - RH, y0 = Math.max(a.y, b.y) + RH, y1 = Math.min(c.y, d.y) - RH;
    x0 = Math.max(x0, 4); y0 = Math.max(y0, 4); x1 = Math.min(x1, W - 4); y1 = Math.min(y1, W - 4);
    if (x1 - x0 < 14 || y1 - y0 < 14) continue;
    if (port && x0 < coast((y0 + y1) / 2) + (Math.abs((y0 + y1) / 2 - W / 2) < W * 0.25 ? 80 : 18)) continue; // חוף ורציף הנמל
    const de = dens((x0 + x1) / 2, (y0 + y1) / 2);
    if (de > 0.5) urbanBlock(x0, y0, x1, y1, de); else if (de > 0.16) villageBlock(x0, y0, x1, y1, de); else ruralBlock(x0, y0, x1, y1);
  }

  for (const b of B) if (chance(Z.ruin)) { // הריסות מסבבים קודמים
    b.ruined = true; b.hp = 0; b.rub = [];
    for (let i = Math.round(6 + b.w * b.h / 40); i > 0; i--) { const w = rnd(1, 3.5), h = rnd(1, 3); b.rub.push([b.x + rnd(-1.5, b.w - w + 1.5), b.y + rnd(-1.5, b.h - h + 1.5), w, h]); }
  }
  /* ----- אינדקסים מרחביים ----- */
  const GC = 40, GN = Math.ceil(W / GC) + 1, bgrid = Array.from({ length: GN * GN }, () => []);
  for (const b of B) {
    const i0 = clamp(Math.floor(b.x / GC), 0, GN - 1), i1 = clamp(Math.floor((b.x + b.w) / GC), 0, GN - 1), j0 = clamp(Math.floor(b.y / GC), 0, GN - 1), j1 = clamp(Math.floor((b.y + b.h) / GC), 0, GN - 1);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) bgrid[j * GN + i].push(b);
  }
  const bAt = (x, y, pad = 0) => {
    const i = Math.floor(x / GC), j = Math.floor(y / GC); if (i < 0 || j < 0 || i >= GN || j >= GN) return null;
    for (const b of bgrid[j * GN + i]) if (!b.ruined && x >= b.x - pad && x <= b.x + b.w + pad && y >= b.y - pad && y <= b.y + b.h + pad) return b;
    return null;
  };
  let stamp = 1;
  const bNear = (x, y, r) => {
    const out = [], st = ++stamp;
    const i0 = clamp(Math.floor((x - r) / GC), 0, GN - 1), i1 = clamp(Math.floor((x + r) / GC), 0, GN - 1), j0 = clamp(Math.floor((y - r) / GC), 0, GN - 1), j1 = clamp(Math.floor((y + r) / GC), 0, GN - 1);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) for (const b of bgrid[j * GN + i]) { if (b._q === st) continue; b._q = st; if (circRect(x, y, r, b)) out.push(b); }
    return out;
  };
  const EG = 60, EN = Math.ceil(W / EG) + 2, egrid = Array.from({ length: EN * EN }, () => []);
  edges.forEach((e, k) => {
    const A = nodes[e.a], Bn = nodes[e.b];
    const x0 = Math.floor((Math.min(A.x, Bn.x) - 12) / EG), x1 = Math.floor((Math.max(A.x, Bn.x) + 12) / EG), y0 = Math.floor((Math.min(A.y, Bn.y) - 12) / EG), y1 = Math.floor((Math.max(A.y, Bn.y) + 12) / EG);
    for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) if (i >= 0 && j >= 0 && i < EN && j < EN) egrid[j * EN + i].push(k);
  });
  const roadDist = (x, y) => {
    const i = Math.floor(x / EG), j = Math.floor(y / EG); let best = 1e9; if (i < 0 || j < 0 || i >= EN || j >= EN) return best;
    for (const k of egrid[j * EN + i]) { const e = edges[k], A = nodes[e.a], Bn = nodes[e.b], d = segDist(x, y, A.x, A.y, Bn.x, Bn.y).d; if (d < best) best = d; }
    return best;
  };
  // ניקוי עצים שנפלו על בניינים או כבישים
  const T3 = tanks.filter(t => !bAt(t.x, t.y, t.r));
  const T2 = trees.filter(t => t.x > 2 && t.y > 2 && t.x < W - 2 && t.y < W - 2 && !bAt(t.x, t.y, t.r * 0.4) && roadDist(t.x, t.y) > 5 + t.r * 0.4 && !(port && t.x < coast(t.y) + 10));

  /* ----- קרקע: תבליט, צבע ותרמי (מצויר פעם אחת לקנבס) ----- */
  const GS = 512, gDay = mkCanvas(GS, GS), gTh = mkCanvas(GS, GS);
  const n6 = vnoise(6), n12 = vnoise(12), n24 = vnoise(24), n48 = vnoise(48), n96 = vnoise(96), nveg = vnoise(10);
  const H = new Float32Array(GS * GS);
  for (let y = 0; y < GS; y++) for (let x = 0; x < GS; x++) { const u = (x + .5) / GS, v = (y + .5) / GS; H[y * GS + x] = 0.5 * n6(u, v) + 0.27 * n12(u, v) + 0.15 * n24(u, v) + 0.08 * n48(u, v); }
  const gd = gDay.getContext('2d'), gt = gTh.getContext('2d'), dI = gd.createImageData(GS, GS), tI = gt.createImageData(GS, GS);
  const [br, bg, bb] = Z.ground;
  for (let y = 0; y < GS; y++) for (let x = 0; x < GS; x++) {
    const i = y * GS + x, h = H[i];
    const xl = H[y * GS + Math.max(0, x - 1)], xr = H[y * GS + Math.min(GS - 1, x + 1)], yu = H[Math.max(0, y - 1) * GS + x], yd = H[Math.min(GS - 1, y + 1) * GS + x];
    const sh = clamp(((xl - xr) + (yu - yd)) * 9 * Z.hill, -0.32, 0.32);
    const u = (x + .5) / GS, v = (y + .5) / GS, fine = n96(u, v), veg = nveg(u, v);
    const k = (0.86 + 0.24 * (h - 0.5) + 0.09 * (fine - 0.5)) * (1 + sh);
    let r = br * k, g = bg * k, b = bb * k;
    if (Z.style === 'village' && veg > 0.45) { const t = Math.min(1, (veg - 0.45) * 2.2) * 0.6; r = lerp(r, 96 * k, t); g = lerp(g, 112 * k, t); b = lerp(b, 70 * k, t); }
    if ((Z.style === 'open' || Z.style === 'town') && h < 0.4) { const t = (0.4 - h) * 2; r *= 1 - t * 0.25; g *= 1 - t * 0.2; b *= 1 - t * 0.15; }
    let tv = 62 + 28 * (h - 0.5) + 10 * (fine - 0.5) + 40 * sh + (Z.style === 'urban' ? 6 : 0);
    if (port) { const wx = u * W, cd = coast(v * W) - wx; // ים: כחול עמוק, רדוד ליד החוף, ופס חול
      if (cd > 0) { const sh2 = Math.min(1, cd / 40); r = lerp(86, 30, sh2) + fine * 10; g = lerp(128, 62, sh2) + fine * 12; b = lerp(130, 84, sh2) + fine * 12; tv = 38 + fine * 6; }
      else if (cd > -7) { r = 206; g = 190; b = 150; } }
    dI.data[i * 4] = r; dI.data[i * 4 + 1] = g; dI.data[i * 4 + 2] = b; dI.data[i * 4 + 3] = 255;
    tI.data[i * 4] = tI.data[i * 4 + 1] = tI.data[i * 4 + 2] = tv; tI.data[i * 4 + 3] = 255;
  }
  gd.putImageData(dI, 0, 0); gt.putImageData(tI, 0, 0);
  const s = GS / W, FC = ['#707c4a', '#96865c', '#a49664', '#647044'], FT = ['#363636', '#464646', '#3e3e3e', '#303030'];
  for (const f of fields) {
    gd.fillStyle = FC[f.k]; gd.fillRect(f.x * s, f.y * s, f.w * s, f.h * s);
    gt.fillStyle = FT[f.k]; gt.fillRect(f.x * s, f.y * s, f.w * s, f.h * s);
    gd.fillStyle = 'rgba(0,0,0,0.09)';
    if (f.dir) for (let x = f.x; x < f.x + f.w; x += 5) gd.fillRect(x * s, f.y * s, 0.7, f.h * s);
    else for (let y = f.y; y < f.y + f.h; y += 5) gd.fillRect(f.x * s, y * s, f.w * s, 0.7);
  }

  for (const f of forests) { // שטיח הסבך
    for (let i = 0; i < f.w * f.h / 60; i++) { const x = f.x + R() * f.w, y = f.y + R() * f.h, r = rnd(4, 9) * s;
      gd.fillStyle = `rgba(${rint(48, 64)},${rint(64, 80)},${rint(36, 46)},0.55)`; gd.beginPath(); gd.arc(x * s, y * s, r, 0, TAU); gd.fill();
      gt.fillStyle = 'rgba(30,30,30,0.5)'; gt.beginPath(); gt.arc(x * s, y * s, r, 0, TAU); gt.fill(); }
  }
  if (Z.rocks) for (let i = 0; i < 2600; i++) { const x = R() * GS, y = R() * GS, r = rnd(0.4, 1.4); gd.fillStyle = `rgba(${rint(36, 52)},${rint(34, 48)},${rint(32, 44)},0.55)`; gd.beginPath(); gd.arc(x, y, r, 0, TAU); gd.fill(); gt.fillStyle = 'rgba(85,85,85,0.4)'; gt.beginPath(); gt.arc(x, y, r, 0, TAU); gt.fill(); } // אבני בזלת
  let portD = null;
  if (port) { // רציף, מכולות, מנופים וספינות עוגנות
    const y0 = W * 0.25, y1 = W * 0.75, CC = ['#b5452f', '#2f6fa0', '#c9a23a', '#4d8a4a', '#8a3d7a', '#c8c4b8'];
    portD = { cont: CC.map(c => ({ c, p: new Path2D() })), quay: new Path2D(), cranes: [], ships: new Path2D(), deck: new Path2D() };
    portD.quay.moveTo(coast(y0), y0); for (let y = y0; y <= y1; y += 10) portD.quay.lineTo(coast(y) - 3, y); for (let y = y1; y >= y0; y -= 10) portD.quay.lineTo(coast(y) + 78, y); portD.quay.closePath();
    for (let y = y0 + 6; y < y1 - 6; y += 3.1) { if ((Math.floor((y - y0) / 3.1) % 9) === 8) continue; for (let x = 18; x < 70; x += 6.6) if (R() < 0.72 && (Math.floor((x - 18) / 6.6) % 4) !== 3) portD.cont[Math.floor(R() * CC.length)].p.rect(coast(y) + x, y, 6.1, 2.5); }
    for (let y = y0 + 30; y < y1 - 20; y += rnd(70, 110)) portD.cranes.push({ x: coast(y) + 4, y });
    for (let k = 0; k < 3; k++) { const y = lerp(y0 + 40, y1 - 90, k / 2) + rnd(-10, 10), x = coast(y) - 15, L = rnd(60, 85); portD.ships.rect(x - 7, y, 14, L); portD.ships.moveTo(x - 7, y); portD.ships.lineTo(x, y - 10); portD.ships.lineTo(x + 7, y); portD.deck.rect(x - 5, y + L - 16, 10, 12); }
  }
  for (let i = 0; i < Z.craters; i++) { // מכתשים
    let x, y, t = 0; do { x = rnd(60, W - 60); y = rnd(60, W - 60); t++; } while (t < 20 && dens(x, y) < 0.3);
    const r = rnd(3, 9) * s; gd.fillStyle = 'rgba(205,195,170,0.5)'; gd.beginPath(); gd.arc(x * s, y * s, r * 1.5, 0, TAU); gd.fill();
    gd.fillStyle = 'rgba(70,58,44,0.75)'; gd.beginPath(); gd.arc(x * s, y * s, r, 0, TAU); gd.fill();
    gt.fillStyle = 'rgba(25,25,25,0.6)'; gt.beginPath(); gt.arc(x * s, y * s, r, 0, TAU); gt.fill();
  }
  /* ----- נתיבי ציור ----- */
  const pMain = new Path2D(), pSmall = new Path2D(), pDirt = new Path2D(), pWalls = new Path2D();
  for (const e of edges) { const A = nodes[e.a], Bn = nodes[e.b], p = e.main ? pMain : e.dirt ? pDirt : pSmall; p.moveTo(A.x, A.y); p.lineTo(Bn.x, Bn.y); }
  for (const w of walls) pWalls.rect(w.x, w.y, w.w, w.h);
  const tiles = [];
  for (let k = 0; k < TN * TN; k++) tiles.push({ x: (k % TN) * TILE, y: Math.floor(k / TN) * TILE, b: [], t: [], tk: [] });
  T3.forEach(t => tiles[tileOf(t.x, t.y)].tk.push(t));
  B.forEach(b => { b.tile = tileOf(b.x + b.w / 2, b.y + b.h / 2); tiles[b.tile].b.push(b); });
  T2.forEach(t => tiles[tileOf(t.x, t.y)].t.push(t));
  tiles.forEach(T => { buildTileB(T); buildTileT(T); });

  /* ----- מפה קטנה ----- */
  const mini = mkCanvas(240, 240), mc = mini.getContext('2d');
  mc.drawImage(gDay, 0, 0, 240, 240);
  mc.save(); mc.scale(240 / W, 240 / W); mc.lineCap = 'round';
  mc.strokeStyle = '#8c8574'; mc.lineWidth = 6; mc.stroke(pDirt); mc.strokeStyle = '#55534e'; mc.lineWidth = 7; mc.stroke(pSmall); mc.lineWidth = 10; mc.stroke(pMain);
  mc.fillStyle = '#ddd6c6'; for (const b of B) if (!b.ruined) mc.fillRect(b.x, b.y, b.w, b.h);
  mc.fillStyle = '#d8dad8'; for (const t of T3) { mc.beginPath(); mc.arc(t.x, t.y, t.r, 0, TAU); mc.fill(); }
  mc.restore(); mc.fillStyle = 'rgba(0,10,5,0.3)'; mc.fillRect(0, 0, 240, 240);

  /* ----- שאילתות על המפה ----- */
  const inside = (x, y, m) => x > m && y > m && x < W - m && y < W - m;
  const randNode = (margin = 100) => {
    for (let t = 0; t < 200; t++) { const k = Math.floor(R() * nodes.length), nd = nodes[k]; if (nd.comp && inside(nd.x, nd.y, margin)) return k; }
    return nodes.findIndex(nd => nd.comp);
  };
  const nodeNear = (x, y) => { let best = -1, bd = 1e9; nodes.forEach((nd, k) => { if (!nd.comp) return; const d = dist(nd.x, nd.y, x, y); if (d < bd) { bd = d; best = k; } }); return best; };
  const randEdge = (md = 0) => {
    for (let t = 0; t < 80; t++) {
      const e = edges[Math.floor(R() * edges.length)], A = nodes[e.a], Bn = nodes[e.b];
      if (!A.comp || !Bn.comp || dens((A.x + Bn.x) / 2, (A.y + Bn.y) / 2) < md) continue;
      return R() < 0.5 ? { na: e.a, nb: e.b } : { na: e.b, nb: e.a };
    }
    const e = edges.find(e => nodes[e.a].comp && nodes[e.b].comp); return e ? { na: e.a, nb: e.b } : null;
  };
  const route = (a, b) => {
    const nn = nodes.length, d = new Float64Array(nn).fill(Infinity), p = new Int32Array(nn).fill(-1), done = new Uint8Array(nn);
    d[a] = 0;
    for (; ;) {
      let u = -1, best = Infinity; for (let i = 0; i < nn; i++) if (!done[i] && d[i] < best) { best = d[i]; u = i; }
      if (u < 0 || u === b) break; done[u] = 1;
      for (const k of nodes[u].adj) { const e = edges[k], v = e.a === u ? e.b : e.a; if (!nodes[v].comp) continue; const nd = d[u] + e.len * (e.main ? 0.8 : 1); if (nd < d[v]) { d[v] = nd; p[v] = u; } }
    }
    if (d[b] === Infinity) return null;
    const path = []; for (let v = b; v >= 0; v = p[v]) path.push(v); return path.reverse();
  };
  const nearestRoad = (x, y) => {
    let best = null, bd = 1e9;
    const scan = list => { for (const k of list) { const e = edges[k], A = nodes[e.a], Bn = nodes[e.b]; if (!A.comp || !Bn.comp) continue; const r = segDist(x, y, A.x, A.y, Bn.x, Bn.y); if (r.d < bd) { bd = r.d; best = { na: e.a, nb: e.b, t: r.t, x: A.x + (Bn.x - A.x) * r.t, y: A.y + (Bn.y - A.y) * r.t, ang: Math.atan2(Bn.y - A.y, Bn.x - A.x) }; } } };
    const i = Math.floor(x / EG), j = Math.floor(y / EG); if (i >= 0 && j >= 0 && i < EN && j < EN) scan(egrid[j * EN + i]);
    if (!best || bd > EG * 0.8) scan(edges.map((_, k) => k));
    return best;
  };
  const openSpot = (x, y, r, clear = 7) => {
    for (let t = 0; t < 50; t++) {
      const px = clamp(x + rnd(-r, r), 40, W - 40), py = clamp(y + rnd(-r, r), 40, W - 40);
      if (!bAt(px, py, 2.5) && roadDist(px, py) > clear && !(port && px < coast(py) + 6)) return { x: px, y: py };
    }
    return freeSpot(x, y, r);
  };
  const freeSpot = (x, y, r) => {
    for (let t = 0; t < 80; t++) { const rr = r + t * 1.2, px = clamp(x + rnd(-rr, rr), 30, W - 30), py = clamp(y + rnd(-rr, rr), 30, W - 30); if (!bAt(px, py, 1.5) && !(port && px < coast(py) + 6)) return { x: px, y: py }; }
    return { x: clamp(x, 30, W - 30), y: clamp(y, 30, W - 30) };
  };
  const findArea = (dmin, dmax, margin = 300) => {
    for (let t = 0; t < 120; t++) { const x = rnd(margin, W - margin), y = rnd(margin, W - margin), d = dens(x, y); if (d >= dmin && d <= dmax && !(port && x < coast(y) + 90)) return { x, y }; }
    return { x: W / 2, y: W / 2 };
  };

  const out = {
    zk, Z, nodes, edges, B, trees: T2, tanks: T3, bcol: Z.bcol, factories, fields, walls, dens, gDay, gTh, mini, pMain, pSmall, pDirt, pWalls, tiles,
    baseDay: `rgb(${Z.ground.map(v => Math.round(v * 0.86)).join(',')})`,
    bAt, bNear, roadDist, randNode, nodeNear, randEdge, route, nearestRoad, openSpot, freeSpot, findArea, inside, sea: port, isSea, coast, portD,
  };
  R = Math.random;
  return out;
}

function buildTileB(T) {
  T.pwin = null;
  T.pb = [new Path2D(), new Path2D(), new Path2D(), new Path2D(), new Path2D()]; T.pall = new Path2D(); T.psh = new Path2D();
  T.ptank = new Path2D(); T.psol = new Path2D(); T.prubB = new Path2D(); T.prub = new Path2D(); T.hasRub = false;
  for (const b of T.b) {
    if (b.ruined) {
      T.hasRub = true; T.prubB.rect(b.x - 1, b.y - 1, b.w + 2, b.h + 2);
      for (const r of b.rub) T.prub.rect(r[0], r[1], r[2], r[3]);
      continue;
    }
    const o = 0.8 + b.f * 1.1; T.psh.rect(b.x + o * 0.9, b.y + o, b.w, b.h);
    T.pb[b.s].rect(b.x, b.y, b.w, b.h); T.pall.rect(b.x, b.y, b.w, b.h);
    for (const [dx, dy, k] of b.det) { if (k === 0) { T.ptank.moveTo(b.x + dx + 0.7, b.y + dy); T.ptank.arc(b.x + dx, b.y + dy, 0.7, 0, TAU); } else T.psol.rect(b.x + dx, b.y + dy, 1.5, 1); }
  }
}
function buildTileT(T) {
  T.pt = new Path2D(); T.ptsh = new Path2D(); T.pthi = new Path2D(); T.ptk = new Path2D(); T.ptksh = new Path2D();
  for (const t of T.tk) { T.ptk.moveTo(t.x + t.r, t.y); T.ptk.arc(t.x, t.y, t.r, 0, TAU); T.ptksh.moveTo(t.x + t.r + 1.5, t.y + 1.8); T.ptksh.arc(t.x + 1.5, t.y + 1.8, t.r, 0, TAU); }
  for (const t of T.t) {
    T.pt.moveTo(t.x + t.r, t.y); T.pt.arc(t.x, t.y, t.r, 0, TAU);
    T.ptsh.moveTo(t.x + t.r + 0.9, t.y + 1.1); T.ptsh.arc(t.x + 0.9, t.y + 1.1, t.r, 0, TAU);
    const hr = t.r * 0.5; T.pthi.moveTo(t.x - t.r * 0.3 + hr, t.y - t.r * 0.3); T.pthi.arc(t.x - t.r * 0.3, t.y - t.r * 0.3, hr, 0, TAU);
  }
}
function ruinBuilding(b) {
  if (b.ruined) return;
  b.ruined = true; b.hp = 0; b.rub = [];
  const n = Math.round(6 + b.w * b.h / 40);
  for (let i = 0; i < n; i++) { const w = rnd(1, 3.5), h = rnd(1, 3); b.rub.push([b.x + rnd(-1.5, b.w - w + 1.5), b.y + rnd(-1.5, b.h - h + 1.5), w, h]); }
  buildTileB(WD.tiles[b.tile]);
}

