'use strict';
/* DroneStrike — בסיס: עזרים, נתוני משחק, איורים, שמירה וצלילים. נטען מ־index.html לפי הסדר; כל הקבצים חולקים את אותו מרחב גלובלי. */
/* =====================================================================
   DroneStrike — משחק מפעיל רחפנים. קובץ יחיד, בלי ספריות ובלי build.
   ===================================================================== */
const GAME_NAME = 'DroneStrike';
const SAVE_KEY = 'dsSave', SET_KEY = 'dsSettings', SAVE_VERSION = 5;
const WORLD = 1500;          // גודל המפה ביחידות (בערך מטרים)
const VIEW_UNITS = 640;      // כמה יחידות רואים בצד הקצר של המסך בזום x1

/* ---------- עזרים ---------- */
const $ = id => document.getElementById(id);
const TAU = Math.PI * 2;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);
function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
let R = Math.random;
const rnd = (a = 1, b) => b === undefined ? R() * a : a + R() * (b - a);
const rint = (a, b) => Math.floor(a + R() * (b - a + 1));
const pick = a => a[Math.floor(R() * a.length)];
const chance = p => R() < p;
const gauss = () => (R() + R() + R() - 1.5) / 1.5;
function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function angLerp(a, b, t) { let d = ((b - a + Math.PI) % TAU + TAU) % TAU - Math.PI; return a + d * clamp(t, 0, 1); }
function segDist(px, py, ax, ay, bx, by) { const dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy || 1; const t = clamp(((px - ax) * dx + (py - ay) * dy) / L, 0, 1); return { d: Math.hypot(px - ax - dx * t, py - ay - dy * t), t }; }
function circRect(x, y, r, b) { const cx = clamp(x, b.x, b.x + b.w), cy = clamp(y, b.y, b.y + b.h); return (x - cx) ** 2 + (y - cy) ** 2 <= r * r; }
const fmtMoney = n => (n < 0 ? '-' : '') + '₪' + Math.abs(Math.round(n)).toLocaleString('en-US');
const mmss = s => { s = Math.max(0, Math.ceil(s)); return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
function mkCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

/* ---------- נתוני משחק ---------- */
// light = מכפיל נזק נגד רכבים ומבנים קלים, bdmg = מכפיל נזק נגד בניינים ומטרות מבוצרות
const WEAPONS = {
  grenade: { name: 'רימון מונחה', short: 'רימון', cls: 1, radius: 6, dmg: 170, light: 0.8, bdmg: 0.3, flight: 2.4, spread: 1.3, cd: 0.8, wt: 1, step: 1, price: 0, pack: 0, free: true,
    desc: 'נופל אנכית מהרחפן והורג מטווח של כמה מטרים. חינם וללא הגבלה במלאי.' },
  gun: { name: 'מקלע 7.62', short: 'מקלע', cls: 2, radius: 1.5, dmg: 42, light: 0.15, bdmg: 0.03, flight: 0.5, spread: 1.5, cd: 0.11, wt: 0.04, step: 50, price: 90, pack: 150, auto: true,
    desc: 'אש רציפה נגד חמושים, כמעט בלי נזק סביבתי. מצוין ליד חטופים וכוחות.' },
  missile: { name: 'טיל נ״ט מונחה', short: 'טיל', cls: 2, radius: 6.5, dmg: 260, light: 1, bdmg: 0.8, flight: 2.2, spread: 0.8, cd: 1.4, wt: 5, step: 1, price: 260, pack: 2, laser: true,
    desc: 'טיל מדויק נגד רכבים ומשגרים. עם מסמן לייזר הוא ננעל על מטרה בתנועה.' },
  loiter: { name: 'תחמושת משוטטת', short: 'משוטטת', cls: 1, radius: 4, dmg: 240, light: 1, bdmg: 0.5, flight: 3.4, spread: 0.3, cd: 1.6, wt: 4, step: 1, price: 420, pack: 2, track: true,
    desc: 'רחפן מתאבד עם מחפש משלו: ננעל על המטרה שבכוונת ורודף אחריה. מדויקת מאוד.' },
  bomb: { name: 'פצצה מונחית', short: 'פצצה', cls: 3, radius: 17, dmg: 450, light: 1.2, bdmg: 1.6, flight: 4.5, spread: 1.6, cd: 2.5, wt: 12, step: 1, price: 380, pack: 1,
    desc: 'הרס רחב: מפילה מבנים. מסוכנת לאזרחים ולכוחות שקרובים למטרה.' },
  bunker: { name: 'פצצה חודרת', short: 'חודרת', cls: 3, radius: 9, dmg: 320, light: 1, bdmg: 4, flight: 4.8, spread: 1.2, cd: 2.5, wt: 14, step: 1, price: 520, pack: 1,
    desc: 'חודרת לעומק והורסת פירי מנהרות ומחסנים, עם רדיוס פגיעה קטן יחסית.' },
};
Object.assign(WEAPONS.gun, { radius: 1.3, dmg: 45, light: 0.12, spread: 1.1, cd: 0.085 });
WEAPONS.hmg50 = { name: 'מקלע 0.5', short: '0.5', cls: 2, radius: 1.8, dmg: 95, light: 0.55, bdmg: 0.1, flight: 0.55, spread: 1.0, cd: 0.16, wt: 0.12, step: 25, price: 160, pack: 100, auto: true, big: true,
  desc: 'מקלע כבד 12.7 מ״מ: הורג בבטחה, פוגע גם ברכבים קלים ובמשגרים. כל כדור שוקל יותר.' };
Object.assign(WEAPONS, {
  smoke: { name: 'רימון עשן', short: 'עשן', cls: 1, radius: 0, dmg: 0, light: 0, bdmg: 0, flight: 2.4, spread: 1.5, cd: 1, wt: 1, step: 1, price: 120, pack: 4, smoke: true,
    desc: 'מסך עשן לחיפוי על כוחותינו: האויב לא רואה ולא פוגע דרכו כ־45 שניות. נסחף עם הרוח.' },
  illum: { name: 'זיקוק תאורה', short: 'תאורה', cls: 1, radius: 0, dmg: 0, light: 0, bdmg: 0, flight: 1.5, spread: 3, cd: 1, wt: 0.5, step: 1, price: 100, pack: 4, illum: true,
    desc: 'מאיר אזור גדול בלילה למשך 40 שניות — רואים בלי תרמי.' },
  decoyd: { name: 'רחפן פיתיון', short: 'פיתיון', cls: 1, radius: 0, dmg: 0, light: 0, bdmg: 0, flight: 0.1, spread: 0, cd: 2, wt: 2, step: 1, price: 350, pack: 1, decoyd: true,
    desc: 'רחפן קטן שחג מעל נקודת הכוונת 30 שניות ומושך אליו את ירי הנ״מ וטילי הכתף.' },
  swarm: { name: 'נחיל FPV', short: 'נחיל', cls: 2, radius: 3.5, dmg: 210, light: 1, bdmg: 0.4, flight: 3.6, spread: 0.3, cd: 3, wt: 7, step: 1, price: 900, pack: 1, track: true, swarm: 4,
    desc: 'ארבעה רחפני FPV מתאבדים בבת אחת: כל אחד ננעל על מטרה אחרת סביב הכוונת.' },
  blade: { name: 'טיל ״להבים״', short: 'להבים', cls: 2, radius: 1, dmg: 520, light: 1, bdmg: 0.15, flight: 2.4, spread: 0.2, cd: 1.6, wt: 5, step: 1, price: 700, pack: 1, track: true, blade: true,
    desc: 'בלי ראש נפץ: פוגע רק במטרה שננעל עליה, בלי פיצוץ ובלי נזק לסביבה. מצוין ליד אזרחים.' },
  glide: { name: 'פצצת דאייה', short: 'דאייה', cls: 3, radius: 13, dmg: 400, light: 1.1, bdmg: 1.4, flight: 8, spread: 1.1, cd: 3, wt: 9, step: 1, price: 450, pack: 1, glide: true,
    desc: 'קלה וזולה מפצצה רגילה ולא מאבדת דיוק מגובה רב, אבל דואה זמן רב ונסחפת עם הרוח.' },
});
const WORDER = ['grenade', 'gun', 'hmg50', 'missile', 'loiter', 'blade', 'swarm', 'bomb', 'glide', 'bunker', 'smoke', 'illum', 'decoyd'];

const DRONES = {
  wasp: { name: 'צרעה', type: 'רחפן סיור קטן', cls: 1, pay: 14, hp: 60, speed: 30, orbit: 110, sensor: 400, price: 0, repair: 250, stealth: 1,
    desc: 'רחפן קטן וזריז. נושא רימונים ותחמושת משוטטת.' },
  hawk: { name: 'בז', type: 'רחפן תקיפה', cls: 2, pay: 32, hp: 100, speed: 36, orbit: 150, sensor: 470, price: 4500, repair: 600, stealth: 1,
    desc: 'נושא טילים מונחים ומקלע, ועמיד יותר.' },
  eagle: { name: 'עיט', type: 'מזל״ט כבד', cls: 3, pay: 64, hp: 170, speed: 42, orbit: 190, sensor: 560, price: 12000, repair: 1300, stealth: 1,
    desc: 'מזל״ט כבד עם פצצות מונחות, מטען גדול וטווח חיישנים ארוך.' },
  shadow: { name: 'צל', type: 'מזל״ט חמקן', cls: 3, pay: 80, hp: 150, speed: 52, orbit: 200, sensor: 650, price: 26000, repair: 2200, stealth: 0.55, autoFlare: true,
    desc: 'קשה לגלות ולפגוע בו, נוריות אוטומטיות והמטען הגדול ביותר.' },
};
Object.assign(DRONES, {
  kite: { name: 'שחף', type: 'רחפן סיור מהיר', cls: 1, pay: 10, hp: 45, speed: 44, orbit: 120, sensor: 560, price: 1800, repair: 200, stealth: 0.85,
    desc: 'קל ומהיר עם חיישן לטווח ארוך וקשה יותר לגלות אותו. נושא מעט — מעולה למעקב ולסיור.' },
  viper: { name: 'פתן', type: 'רחפן תקיפה משוריין', cls: 2, pay: 44, hp: 140, speed: 34, orbit: 150, sensor: 480, price: 7500, repair: 850, stealth: 1,
    desc: 'מיגון כבד ומטען גדול לרחפן תקיפה. מצוין לסיוע צמוד לכוחות ולמקלעים.' },
  thunder: { name: 'רעם', type: 'מפציץ כבד', cls: 3, pay: 110, hp: 220, speed: 34, orbit: 210, sensor: 540, price: 19000, repair: 1800, stealth: 1.15,
    desc: 'נושא הרבה פצצות. גדול ואיטי, ולכן קל יותר לגלות אותו ולפגוע בו.' },
  phantom: { name: 'רפאים', type: 'מזל״ט חמקן מתקדם', cls: 3, pay: 100, hp: 200, speed: 62, orbit: 210, sensor: 760, price: 42000, repair: 3200, stealth: 0.4, autoFlare: true,
    desc: 'הטוב ביותר: כמעט בלתי נראה, מהיר, מטען גדול, חיישן לטווח ארוך ונוריות אוטומטיות.' },
});
DRONES.fiber = { name: 'סיב', type: 'רחפן סיב אופטי', cls: 2, pay: 22, hp: 80, speed: 34, orbit: 110, sensor: 440, price: 6500, repair: 500, stealth: 0.9, fiber: true, leash: 650, noise: 0.8,
  desc: 'מחובר בכבל: חסין לשיבוש אלקטרוני ולשיבוש GPS, אבל לא יכול להתרחק יותר מ־650 מ׳ מנקודת השיגור.' };
Object.assign(DRONES.kite, { noise: 0.75 }); Object.assign(DRONES.thunder, { noise: 1.4 }); Object.assign(DRONES.eagle, { noise: 1.2 });
Object.assign(DRONES.shadow, { noise: 0.6 }); Object.assign(DRONES.phantom, { noise: 0.5 });
const DORDER = ['wasp', 'kite', 'hawk', 'fiber', 'viper', 'eagle', 'thunder', 'shadow', 'phantom'];

const UPGRADES = [
  { id: 'zoom', cat: 'sensor', name: 'זום אופטי', desc: 'הגדלה מרבית של המצלמה. זום גבוה מאפשר לזהות נשק מגובה.', levels: [{ v: 8 }, { v: 12, price: 1500 }, { v: 20, price: 4500 }], show: v => 'x' + v },
  { id: 'thermal', cat: 'sensor', name: 'מצלמה תרמית', desc: 'רואים חום: אנשים מתחת לעצים ובלילה. ב־HD רואים גם אנשים בתוך מבנים בבירור. פותח משימות לילה.', levels: [{ v: 0 }, { v: 1, price: 2200 }, { v: 2, price: 4800 }], show: v => ['אין', 'רגילה', 'HD'][v] },
  { id: 'laser', cat: 'sensor', name: 'מסמן לייזר', desc: 'טילים ננעלים על מטרה בתנועה שבכוונת.', levels: [{ v: 0 }, { v: 1, price: 2600 }], show: v => v ? 'מותקן' : 'אין' },
  { id: 'ai', cat: 'sensor', name: 'זיהוי אוטומטי', desc: 'מסמן לבד חמושים ורכבי אויב שנמצאים במסך (בזום מספיק).', levels: [{ v: 0 }, { v: 1, price: 5500 }], show: v => v ? 'מותקן' : 'אין' },
  { id: 'radar', rank: 3, cat: 'sensor', name: 'מכ״ם SAR', desc: 'מכ״ם שרואה דרך ערפל, גשם וסופת חול: מזג האוויר כמעט לא מסתיר את התמונה.', levels: [{ v: 0 }, { v: 1, price: 5200 }], show: v => v ? 'מותקן' : 'אין' },
  { id: 'sigint', rank: 2, cat: 'sensor', name: 'יירוט תקשורת', desc: 'מראה מי מדבר בטלפון עכשיו: תצפיתנים, אנשי קשר ומפקדים מסומנים בגל ובסימון אוטומטי.', levels: [{ v: 0 }, { v: 1, price: 3800 }], show: v => v ? 'מותקן' : 'אין' },
  { id: 'stab', cat: 'sensor', name: 'מייצב ירי', desc: 'מקטין בחצי את הפיזור של כל הנשקים.', levels: [{ v: 1 }, { v: 0.55, price: 1800 }], show: v => v < 1 ? 'מותקן' : 'אין' },
  { id: 'armor', cat: 'support', name: 'מיגון', desc: 'הרחפן עמיד יותר לפגיעות.', levels: [{ v: 1 }, { v: 1.25, price: 2000 }, { v: 1.5, price: 5000 }], show: v => '+' + Math.round((v - 1) * 100) + '%' },
  { id: 'flares', cat: 'support', name: 'מטען נוריות', desc: 'נוריות מטעות טילי כתף. יותר נוריות בכל משימה.', levels: [{ v: 3 }, { v: 5, price: 1200 }, { v: 8, price: 3200 }], show: v => v + ' נוריות' },
  { id: 'maws', cat: 'support', name: 'התרעת טילים', desc: 'התרעה מוקדמת יותר על טיל, והנוריות מטעות כמעט תמיד.', levels: [{ v: 0 }, { v: 1, price: 3000 }], show: v => v ? 'מותקן' : 'אין' },
  { id: 'ew', cat: 'support', name: 'לוחמה אלקטרונית', desc: 'מקלעי נ״מ מתקשים לפגוע ברחפן.', levels: [{ v: 1 }, { v: 0.5, price: 4500 }], show: v => v < 1 ? 'מותקן' : 'אין' },
  { id: 'battery', cat: 'support', name: 'סוללה מוגדלת', desc: 'יותר זמן אוויר בכל משימה.', levels: [{ v: 1 }, { v: 1.2, price: 2500 }, { v: 1.4, price: 6000 }], show: v => '+' + Math.round((v - 1) * 100) + '%' },
  { id: 'quiet', cat: 'support', name: 'מנוע שקט', desc: 'קשה יותר לשמוע את הרחפן: תצפיתנים מגלים אותו רק מקרוב.', levels: [{ v: 1 }, { v: 0.55, price: 3500 }], show: v => v < 1 ? 'מותקן' : 'אין' },
  { id: 'engine', cat: 'support', name: 'מנוע משופר', desc: 'הרחפן מגיע מהר יותר למסלול חדש.', levels: [{ v: 1 }, { v: 1.4, price: 2200 }], show: v => v > 1 ? 'מותקן' : 'אין' },
  { id: 'crew', cat: 'support', name: 'צוות טכני', desc: 'תיקון הרחפן זול ב־40%.', levels: [{ v: 1 }, { v: 0.6, price: 3000 }], show: v => v < 1 ? 'מותקן' : 'אין' },
];
const AIRSTRIKE_PRICE = 900;

const MTYPES = {
  strike: { name: 'תקיפה', icon: '✸', base: 700, desc: 'השמדת משגרים, מחסנים ורכבים חמושים באזור שהמודיעין סימן. מחפשים, מזהים ותוקפים.' },
  cas: { name: 'סיוע לכוחות', icon: '⛨', base: 820, desc: 'כוח קרקעי מתקדם בציר. אתרו מארבים לפני שהוא נתקל בהם, וחפו עליו כשהוא תחת אש.' },
  rescue: { name: 'חילוץ חטופים', icon: '⚑', base: 1150, desc: 'אתרו את הבניין שבו מוחזקים החטופים, נטרלו שומרים בלי לפגוע בבניין, וליוו את הכוח למסוק.' },
  recon: { name: 'סיור ומעקב', icon: '◎', base: 650, desc: 'עקבו אחרי רכב חשוד בלי לאבד אותו, וסמנו את החמושים שהוא פוגש בדרך.' },
};
Object.assign(MTYPES, {
  convoy: { name: 'יירוט שיירה', icon: '⇶', base: 900, desc: 'שיירת נשק בדרך לגבול הגזרה. עצרו את כל הרכבים לפני שיברחו — בלי לפגוע ברכבים אזרחיים.' },
  defend: { name: 'הגנה על מוצב', icon: '⌂', base: 950, desc: 'מוצב של כוחותינו מותקף מכמה כיוונים. חסלו את החוליות לפני שהן מגיעות, והחזיקו מעמד עד שמגיעה תגבורת.' },
  launch: { name: 'ציד משגרים', icon: '⇡', base: 880, desc: 'משגרי רקטות מוסתרים יורים מדי פעם. כל שיגור חושף את האזור — מצאו והשמידו אותם לפני שיספיקו לירות שוב.' },
});
const MORDER = ['strike', 'cas', 'rescue', 'recon', 'convoy', 'defend', 'launch'];
const DIFFS = [ // הקושי בא גם ממורכבות: מודיעין שגוי, אויב שמגיב, פחות עזרים ועצירה בפגיעה באזרחים
  { name: 'קל', mult: 1, time: 1.3, en: 0.7, aa: 0, acc: 0.6, force: 'מעט', intelErr: 0, react: 0, assist: 2, civFail: 0 },
  { name: 'בינוני', mult: 1.6, time: 1.12, en: 1, aa: 1, acc: 0.8, force: 'בינוני', intelErr: 0, react: 0.25, assist: 2, civFail: 0 },
  { name: 'קשה', mult: 2.4, time: 1, en: 1.2, aa: 2, acc: 1, force: 'רב', intelErr: 0.25, react: 0.45, assist: 1, civFail: 0 },
  { name: 'קשה מאוד', mult: 3.4, time: 0.92, en: 1.4, aa: 3, acc: 1.15, force: 'רב מאוד', intelErr: 0.4, react: 0.6, assist: 0, civFail: 4 },
  { name: 'מומחה', mult: 5, time: 0.85, en: 1.6, aa: 4, acc: 1.3, force: 'מסיבי', intelErr: 0.5, react: 0.75, assist: 0, civFail: 3 },
];
function diffFeatures(i) { const D = DIFFS[i], f = [];
  if (D.react) f.push(`האויב מגיב לפיצוצים: ${D.react >= 0.6 ? 'רוב' : 'חלק'} מהחמושים מתפזרים ומתחבאים, וטנדרים בורחים`);
  if (D.intelErr) f.push(`מודיעין לא מדויק: ${Math.round(D.intelErr * 100)}% מהיעדים מחוץ לעיגול — העדכון מגיע מאוחר`);
  if (D.assist < 2) f.push(D.assist ? 'פחות עזרים: אין חיצים ליעדים שעוד לא זוהו' : 'בלי עזרים: אין חיצים ליעדים, אין עיגול ״נחיתה״, ואין חמושים במפה הקטנה');
  if (D.civFail) f.push(`הדרג המדיני עוצר את המבצע אחרי ${D.civFail} נפגעים אזרחיים`);
  return f; }
function aaLabel(diff, zone) { const v = DIFFS[diff].aa * ZONES[zone].aa; return !v ? 'אין' : v < 0.7 ? 'נמוך' : v < 1.5 ? 'בינוני' : v < 2.5 ? 'גבוה' : 'גבוה מאוד'; }
const TOD_TXT = { day: 'יום', dawn: 'שחר', dusk: 'דמדומים', night: 'לילה' };
const TNAME = { hq: 'מפקדה', tel: 'משגר טילים בליסטיים', uav: 'אתר שיגור כטב״מים', factory: 'מפעל טילים', launcher: 'משגר רקטות', technical: 'טנדר חמוש', cache: 'מצבור נשק', depot: 'מחסן אמצעי לחימה', shaft: 'פיר מנהרה' };
const OPNAMES = ['ברק שקט', 'צל ארוך', 'אבן חדה', 'שחר אדום', 'קשת ירוקה', 'רוח צפונית', 'זאב בודד', 'חול נודד', 'כוכב נופל', 'שועל לילה', 'סלע איתן', 'מים עמוקים', 'להב כחול', 'עין חדה', 'נץ אפור', 'אש קרה', 'גשר אור', 'שער ברזל', 'חוט השני', 'ענן נמוך', 'גל שקט', 'יד ארוכה', 'קו אדום', 'מגדל לבן', 'אלון', 'ברוש', 'רימון', 'תאנה', 'צבר', 'דקל'];
const OPN_A = ['ברק', 'צל', 'אבן', 'שחר', 'קשת', 'רוח', 'זאב', 'חול', 'כוכב', 'שועל', 'סלע', 'להב', 'נץ', 'אש', 'שער', 'חוט', 'ענן', 'גל', 'קו', 'מגדל', 'עין', 'חץ', 'עוגן', 'פטיש', 'מגן', 'צייד', 'נשר', 'ברד', 'סערה', 'יהלום'];
const OPN_B = ['שקט', 'ארוך', 'חדה', 'אדום', 'ירוקה', 'צפונית', 'בודד', 'נודד', 'נופל', 'לילה', 'איתן', 'כחול', 'אפור', 'קרה', 'ברזל', 'לבן', 'נמוך', 'שחור', 'עמוק', 'זהב', 'רחוק', 'מהיר', 'חם', 'סמוי', 'אחרון', 'ראשון', 'דרומי', 'שבור', 'נסתר', 'בוער'];
function opName(r) { r = r || Math.random; return r() < 0.3 ? OPNAMES[Math.floor(r() * OPNAMES.length)] : OPN_A[Math.floor(r() * OPN_A.length)] + ' ' + OPN_B[Math.floor(r() * OPN_B.length)]; }

/* ---------- תנאי משימה (מגבירים): מוגרלים לכל משימה ומוסיפים לתגמול ---------- */
// w = מזג אוויר (לכל היותר אחד), zones = רק באזורים האלה, bonus = חלק מהתגמול הבסיסי
const MODS = {
  rain: { name: 'גשם', icon: '☂', w: true, bonus: 0.2, desc: 'טיפות על העדשה וראות נמוכה. פחות אנשים ברחובות, והאויב מדייק פחות.' },
  fog: { name: 'ערפל', icon: '≋', w: true, bonus: 0.25, desc: 'בגובה רב כמעט לא רואים — צריך לרדת נמוך, לטווח של הנ״מ. התרמי חודר חלקית.' },
  sand: { name: 'סופת חול', icon: '◌', w: true, bonus: 0.3, zones: ['yemen', 'iran', 'iraq', 'hodeidah'], desc: 'תמונה חומה וראות נמוכה, גם בתרמי. רוח חזקה, ורימונים ופצצות פחות מדויקים.' },
  wind: { name: 'רוח חזקה', icon: '➶', bonus: 0.15, desc: 'רימונים ופצצות נסחפים עם הרוח — כוונו נגד הרוח לפי החץ שעל המסך. העשן נסחף מהר.' },
  gps: { name: 'שיבוש GPS', icon: '⌖', bonus: 0.2, desc: 'נשק מונחה פחות מדויק, נעילות מתנתקות לפעמים, והמפה הקטנה קופצת.' },
  battery: { name: 'זמן טיסה קצר', icon: '⏱', bonus: 0.25, desc: 'הרחפן חזר ממשימה קודמת: 25% פחות זמן.' },
  restrict: { name: 'אזור רגיש', icon: '⚠', bonus: 0.6, desc: 'הרבה אזרחים בסביבה: אסור פצצות ואסור תקיפות מטוס. רק נשק מדויק.' },
};
const MOD_ORDER = ['rain', 'fog', 'sand', 'wind', 'gps', 'battery', 'restrict'];
const HEAVY = ['bomb', 'bunker', 'glide'];
const NIGHT_BONUS = 0.2;
function rollMods(zone, type, r) {
  r = r || Math.random;
  const q = r(), n = q < 0.35 ? 0 : q < 0.8 ? 1 : 2, out = [];
  let pool = MOD_ORDER.filter(k => (!MODS[k].zones || MODS[k].zones.includes(zone)) && !(k === 'battery' && ['defend', 'survival', 'downed', 'boats'].includes(type)) && !(k === 'restrict' && ['fortress', 'knock'].includes(type)));
  for (let i = 0; i < n && pool.length; i++) {
    const k = pool[Math.floor(r() * pool.length)]; out.push(k);
    pool = pool.filter(x => x !== k && !(MODS[k].w && MODS[x].w) && !(k === 'sand' && x === 'wind') && !(x === 'sand' && k === 'wind'));
  }
  return out;
}
const hasMod = k => !!(M && M.mods && M.mods.includes(k));
const gpsOn = () => hasMod('gps') && !(drone && drone.D.fiber);
/* לחץ בינלאומי: פגיעה באזרחים מעלה אותו, ומעליו הדרג המדיני מגביל נשק */
const pressureLvl = () => S && S.pressure >= 65 ? 2 : S && S.pressure >= 35 ? 1 : 0;
const heavyBanned = () => hasMod('restrict') || (pressureLvl() >= 2 && !(M && M.type === 'fortress')); // במתקן התת־קרקעי חייבים פצצה חודרת
const airBanned = () => heavyBanned() || pressureLvl() >= 1;

/* ---------- תפניות באמצע משימה ---------- */
const TWIST_CHANCE = [0.35, 0.5, 0.6, 0.7, 0.8];
const TWIST_INFO = {
  tunnel: { name: 'בריחה במנהרה', zones: ['gaza', 'lebanon'], types: ['strike', 'cas', 'defend', 'launch', 'rescue'] },
  amb: { name: 'אמבולנס חשוד', types: ['strike', 'cas', 'defend', 'launch', 'rescue'] },
  urgent: { name: 'מטרה דחופה', types: ['strike', 'cas', 'rescue', 'recon', 'convoy', 'defend', 'launch', 'knock', 'tunnels', 'scoot', 'smuggle', 'downed', 'dual', 'fortress', 'boats'] },
  ambush: { name: 'כוח במארב', types: ['strike', 'cas', 'rescue', 'recon', 'defend', 'launch', 'tunnels', 'scoot', 'fortress'] },
  kids: { name: 'ילדים ליד היעד', types: ['strike', 'launch'] },
  hit: { name: 'הרחפן נפגע', types: ['strike', 'cas', 'rescue', 'recon', 'convoy', 'defend', 'launch', 'tunnels', 'scoot', 'smuggle', 'downed', 'dual', 'fortress', 'boats'], needAA: true },
  reinf: { name: 'תגבורת אויב', types: ['strike', 'cas', 'rescue', 'defend', 'launch', 'knock', 'tunnels', 'fortress'] },
};

/* ---------- אתגר לכוכב השלישי ---------- */
const CHALLENGES = {
  fast: { text: 'סיימו עם לפחות 35% מהזמן', types: ['strike', 'cas', 'rescue', 'convoy', 'launch'], ok: () => M.timeLeft / M.total >= 0.35 },
  nodmg: { text: 'בלי שהרחפן ייפגע', ok: () => !M.dmgTaken },
  cheap: { text: 'בלי טילים, משוטטות, פצצות ותקיפות מטוס', ok: () => !['missile', 'loiter', 'bomb', 'bunker'].some(k => M.stats.used[k]) && !M.airUsed },
  nolosses: { text: 'בלי אבדות בכוחותינו', types: ['cas', 'rescue', 'defend'], ok: () => M.stats.friendDead === 0 },
  mil: { text: 'חסלו את כל החמושים באזור', types: ['strike'], ok: () => M.milK >= M.milN },
  salvo: { text: 'לא יותר משני מטחים', types: ['launch'], ok: () => M.salvos <= 2 },
  noesc: { text: 'אף רכב לא בורח', types: ['convoy'], ok: () => !M.escaped },
  contacts: { text: 'סמנו את כל אנשי הקשר החמושים', types: ['recon'], ok: () => M.contactsArmed > 0 && M.contactsMarked >= M.contactsArmed },
  hostages: { text: 'כל החטופים חולצו בשלום', types: ['rescue'], ok: () => !!M.hostAllSafe },
};
function rollChallenge(type, r) { r = r || Math.random; const l = Object.keys(CHALLENGES).filter(k => !CHALLENGES[k].types || CHALLENGES[k].types.includes(type)); return l[Math.floor(r() * l.length)]; }

/* ---------- דרגות (לפי ניסיון), נקודות יכולת והישגים ---------- */
const RANKS = [[0, 'מפעיל מתלמד'], [300, 'מפעיל'], [800, 'מפעיל בכיר'], [1600, 'מפעיל מומחה'], [2800, 'מפקד צוות'], [4500, 'מפקד גף'], [7000, 'סגן מפקד טייסת'], [10000, 'מפקד טייסת'], [14000, 'מפקד כנף'], [20000, 'אגדת החמ״ל']];
const PERKS = [
  { id: 'payload', name: 'העמסה חכמה', max: 2, desc: '+10% משקל מטען בכל רחפן, לכל רמה.' },
  { id: 'time', name: 'ניהול סוללה', max: 2, desc: '+10% זמן בכל משימה, לכל רמה.' },
  { id: 'haggle', name: 'קשרים ברכש', max: 2, desc: '10% הנחה בחנות, לכל רמה.' },
  { id: 'flares', name: 'נוריות נוספות', max: 2, desc: 'נורית נוספת בכל משימה, לכל רמה.' },
  { id: 'steady', name: 'יד יציבה', max: 1, desc: 'המצלמה רועדת פחות, והמקלע מתחמם לאט יותר.' },
  { id: 'lockfast', name: 'נעילה מהירה', max: 1, desc: 'נעילה על מטרה מטווח גדול יותר, ותחמושת משוטטת מגיעה מהר יותר.' },
  { id: 'intel', name: 'מודיעין מדויק', max: 1, desc: 'עיגולי המודיעין קטנים ב־30%.' },
  { id: 'eye', name: 'עין חדה', max: 1, desc: 'מזהים אנשים כבר מזום x3, ומבנים מזום x1.5.' },
  { id: 'repair', name: 'טכנאי צמוד', max: 1, desc: 'תיקון ושיקום הרחפן זולים ב־30%.' },
];
const ACH_XP = 150;
const ACHIEVEMENTS = [
  { id: 'first', icon: '✈', name: 'טיסה ראשונה', desc: 'השלימו משימה ראשונה.', test: c => c.win },
  { id: 'stars3', icon: '★', name: 'מושלם', desc: 'שלושה כוכבים במשימה אחת.', test: c => c.stars >= 3 },
  { id: 'clean10', icon: '✋', name: 'יד נקייה', desc: '10 משימות בלי פגיעה באזרחים.', test: () => S.stats.cleanWins >= 10 },
  { id: 'night', icon: '☾', name: 'ינשוף', desc: 'השלימו משימת לילה.', test: c => c.win && M.tod === 'night' },
  { id: 'storm', icon: '☂', name: 'כל מזג אוויר', desc: 'השלימו משימה בגשם, בערפל או בסופת חול.', test: c => c.win && ['rain', 'fog', 'sand'].some(hasMod) },
  { id: 'extreme', icon: '⚡', name: 'בתנאי קיצון', desc: 'השלימו משימה עם שני תנאים קשים.', test: c => c.win && M.mods.length >= 2 },
  { id: 'twist5', icon: '↯', name: 'תמיד מוכן', desc: 'השלימו 5 משימות שהייתה בהן תפנית.', test: () => (S.stats.twistWins || 0) >= 5 },
  { id: 'cheap', icon: '◉', name: 'חסכן', desc: 'השלימו תקיפה רק עם רימונים ומקלעים.', test: c => c.win && M.type === 'strike' && CHALLENGES.cheap.ok() },
  { id: 'hvt', icon: '☠', name: 'ציד ראשים', desc: 'חסלו מפקד שנמלט.', test: () => !!M.hvtKilled },
  { id: 'amb', icon: '✚', name: 'עין חדה', desc: 'עצרו אמבולנס מזויף.', test: () => !!M.fakeAmbKilled },
  { id: 'patience', icon: '⌛', name: 'סבלנות', desc: 'חיכיתם שהילדים יתרחקו, והשמדתם את היעד בלי לפגוע בהם.', test: c => c.win && !!M.kidsSafe },
  { id: 'flawless', icon: '◆', name: 'בלי שריטה', desc: 'השלימו משימה ברמת ״קשה מאוד״ ומעלה בלי שהרחפן נפגע.', test: c => c.win && M.diff >= 3 && !M.dmgTaken },
  { id: 'limp', icon: '♥', name: 'נחיתה בשלום', desc: 'השלימו משימה אחרי שהרחפן נפגע קשה באמצעה.', test: c => c.win && M.tw && M.tw.id === 'hit' },
  { id: 'expert', icon: '♛', name: 'מומחה', desc: 'השלימו משימה ברמת ״מומחה״.', test: c => c.win && M.diff >= 4 },
  { id: 'camp', icon: '⚑', name: 'מערכה ראשונה', desc: 'השלימו מערכה שלמה באזור אחד.', test: () => ZORDER.some(r => S.camp[r] >= 5) },
  { id: 'allcamp', icon: '🏅', name: 'כל הגזרות', desc: 'השלימו את המערכות בכל האזורים.', test: () => ZORDER.every(r => S.camp[r] >= 5) },
  { id: 'types', icon: '✦', name: 'רב־תכליתי', desc: 'השלימו כל אחד משבעת סוגי המשימות.', test: () => MORDER.every(t => S.stats.types[t]) },
  { id: 'streak5', icon: '➹', name: 'רצף', desc: '5 הצלחות ברצף.', test: () => S.stats.streak >= 5 },
  { id: 'nemesis', icon: '☠', name: 'סוף הדרך', desc: 'חסלו מפקד יריב בשמו.', test: () => (S.stats.nemKills || 0) >= 1 },
  { id: 'network', icon: '🕸', name: 'ראש הרשת', desc: 'השלימו משימת ״ראש הרשת״.', test: c => c.win && M.type === 'boss' },
  { id: 'k100', icon: '✕', name: 'מאה', desc: '100 חמושים חוסלו בסך הכול.', test: () => S.stats.kills >= 100 },
  { id: 'rich', icon: '₪', name: 'תקציב גדול', desc: 'הגיעו לתקציב של ₪50,000.', test: () => S.money >= 50000 },
];

/* אייקונים לממשק המשימה */
const ICO = p => `<svg viewBox="0 0 24 24" class="ico" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
const ICONS = {
  th: ICO('<path d="M14 4v10a4 4 0 1 1-4 0V4a2 2 0 0 1 4 0z"/>'), mark: ICO('<path d="M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4"/><circle cx="12" cy="12" r="3"/>'),
  laser: ICO('<path d="M12 3l8 9-8 9-8-9z"/><circle cx="12" cy="12" r="1.5" fill="currentColor"/>'), flare: ICO('<circle cx="12" cy="7" r="2.5" fill="currentColor"/><path d="M12 10c-2 4-5 6-7 10M12 10c2 4 5 6 7 10M12 10v10"/>'),
  alt: ICO('<path d="M12 3v18M7 8l5-5 5 5M7 16l5 5 5-5"/>'), orbit: ICO('<path d="M20 12a8 8 0 1 1-3-6.2"/><path d="M20 4v4h-4"/><circle cx="12" cy="12" r="2" fill="currentColor"/>'),
  air: ICO('<path d="M12 2l2 6 7 4v2l-7-2-1 5 3 2v2l-4-1-4 1v-2l3-2-1-5-7 2v-2l7-4z"/>'), swap: ICO('<path d="M4 8h14l-4-4M20 16H6l4 4"/>'),
  hurry: ICO('<path d="M5 6l6 6-6 6M12 6l6 6-6 6"/>'), obj: ICO('<path d="M9 6h11M9 12h11M9 18h11"/><path d="M4 6l1 1 2-2M4 12l1 1 2-2M4 18h2"/>'),
};

/* ---------- פתיחה לפי דרגה, יתרונות וחסרונות ---------- */
Object.entries({ wasp: 0, kite: 0, hawk: 1, fiber: 2, viper: 2, eagle: 3, thunder: 4, shadow: 5, phantom: 6 }).forEach(([k, r]) => DRONES[k].rank = r);
Object.entries({ grenade: [0, 'חינם, מדויק מגובה נמוך', 'רדיוס קטן, נסחף ברוח'], gun: [0, 'כמעט בלי נזק סביבתי', 'לא פוגע ברכבים ובמבנים'], hmg50: [1, 'הורג בבטחה, פוגע ברכבים קלים', 'כבד, הפיזור גדל באש רציפה'],
  missile: [0, 'מדויק נגד רכבים, ננעל עם לייזר', 'יקר, זמן מעוף'], loiter: [0, 'ננעלת לבד ורודפת', 'יקרה, נפגעת משיבוש'], blade: [3, 'אפס נזק לסביבה', 'חייב נעילה, יקר מאוד'], swarm: [3, 'ארבע מטרות בבת אחת', 'כבד, לא עובד בשיבוש'],
  bomb: [2, 'מפילה מבנים, רדיוס גדול', 'מסוכנת לאזרחים ולכוחות'], glide: [3, 'מדויקת מגובה רב, קלה', 'דאייה ארוכה, נסחפת ברוח'], bunker: [3, 'חודרת בטון ומנהרות', 'רדיוס קטן, כבדה'],
  smoke: [1, 'מסתיר את הכוחות שלנו', 'נסחף ברוח'], illum: [1, 'מאיר בלילה בלי תרמי', 'קצר מועד'], decoyd: [2, 'מושך נ״מ וטילי כתף', '30 שניות בלבד'] }).forEach(([k, [r, pro, con]]) => Object.assign(WEAPONS[k], { rank: r, pro, con }));
const droneLocked = k => !(S && S.drones[k]) && rankIdx(S ? S.xp : 0) < (DRONES[k].rank || 0);
const weaponLocked = k => rankIdx(S ? S.xp : 0) < (WEAPONS[k].rank || 0) && !(S && S.ammo[k] > 0);
const rankName = i => RANKS[Math.min(i, RANKS.length - 1)][1];

/* ---------- שמירה ---------- */
let S = null;
function newSave() {
  return { v: SAVE_VERSION, money: 1500, drones: { wasp: 1 }, ammo: { gun: 0, missile: 0, loiter: 2, bomb: 0, bunker: 0 }, air: 0, up: {},
    stats: newStats(), boards: {}, camp: { gaza: 0, judea: 0, lebanon: 0, syria: 0, yemen: 0, hodeidah: 0, iran: 0, iraq: 0 }, region: 'gaza', lastDiff: {}, lastDrone: 'wasp',
    xp: 0, perks: {}, ach: {}, stars: {}, nem: {}, intel: {}, pressure: 0, best: {}, daily: null };
}
function newStats() { return { done: 0, failed: 0, earned: 0, kills: 0, civ: 0, time: 0, stars: 0, streak: 0, bestStreak: 0, cleanWins: 0, twistWins: 0, types: {} }; }
function save() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) { } }
function loadSave() {
  try {
    const d = JSON.parse(localStorage.getItem(SAVE_KEY)); if (!d) return null;
    if (d.v === 1) { d.v = 2; delete d.board; d.boards = {}; d.camp = { gaza: 0, lebanon: 0, yemen: 0, iran: 0 }; d.region = 'gaza'; } // שדרוג שמירה ישנה
    if (d.v === 2) { // גרסה 3: ניסיון, יכולות, הישגים, כוכבים ותנאי משימה בכרטיסים
      d.v = 3; d.xp = (d.stats.done || 0) * 150; d.perks = {}; d.ach = {}; d.stars = {}; d.stats = Object.assign(newStats(), d.stats); d.boards = {};
    }
    if (d.v === 3) { d.v = 4; d.nem = {}; d.intel = {}; d.pressure = 0; }
    if (d.v === 4) { d.v = 5; for (const r of ['judea', 'syria', 'hodeidah', 'iraq']) d.camp[r] = d.camp[r] || 0; d.best = {}; d.daily = null; d.boards = {}; } // גרסה 5: אזורים ומשימות חדשים // גרסה 4: מפקדים יריבים, לוח מודיעין ולחץ בינלאומי
    if (d.v === SAVE_VERSION) return d;
  } catch (e) { } return null;
}
function upv(id) { const u = UPGRADES.find(x => x.id === id); return u.levels[Math.min((S && S.up[id]) || 0, u.levels.length - 1)].v; }
const perk = id => (S && S.perks && S.perks[id]) || 0;
function rankIdx(xp) { let i = 0; RANKS.forEach(([n], k) => { if (xp >= n) i = k; }); return i; }
const rankOf = xp => RANKS[rankIdx(xp)][1];
const perkPts = () => rankIdx(S.xp) - Object.values(S.perks).reduce((a, b) => a + b, 0);
const priceOf = p => Math.round(p * (1 - 0.1 * perk('haggle')));
const payOf = did => Math.round(DRONES[did].pay * (1 + 0.1 * perk('payload')) * 10) / 10;
function maxOwnedCls() { return Math.max(...Object.keys(S.drones).map(k => DRONES[k].cls)); }

let SET = { sound: true, voice: true, vol: 0.8, fpv: true, vib: true, thPal: 'wh', tele: false };
try { Object.assign(SET, JSON.parse(localStorage.getItem(SET_KEY)) || {}); } catch (e) { }
function saveSet() { try { localStorage.setItem(SET_KEY, JSON.stringify(SET)); } catch (e) { } }

/* ---------- צלילים (Web Audio, הכול מסונתז) ---------- */
const AU = { ctx: null, master: null, noise: null, hum: null, gunT: 0 };
function auInit() {
  if (AU.ctx) { if (AU.ctx.state === 'suspended') AU.ctx.resume(); return; }
  try {
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    AU.ctx = new C(); AU.master = AU.ctx.createGain(); AU.master.gain.value = SET.sound ? SET.vol : 0; AU.master.connect(AU.ctx.destination);
    const len = AU.ctx.sampleRate * 2, b = AU.ctx.createBuffer(1, len, AU.ctx.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    AU.noise = b;
  } catch (e) { AU.ctx = null; }
}
function auVol() { if (AU.master) AU.master.gain.value = SET.sound ? SET.vol : 0; }
function nz(dur, f0, f1, type, vol, q, delay) {
  const c = AU.ctx; if (!c || !SET.sound) return;
  const t = c.currentTime + (delay || 0), s = c.createBufferSource(); s.buffer = AU.noise; s.loop = true;
  const f = c.createBiquadFilter(); f.type = type || 'lowpass'; f.Q.value = q || 1;
  f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
  const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f); f.connect(g); g.connect(AU.master); s.start(t, Math.random()); s.stop(t + dur + 0.05);
}
function tone(freq, dur, type, vol, delay, f1) {
  const c = AU.ctx; if (!c || !SET.sound) return;
  const t = c.currentTime + (delay || 0), o = c.createOscillator(), g = c.createGain();
  o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(AU.master); o.start(t); o.stop(t + dur + 0.05);
}
const SFX = {
  boom(r) { const s = clamp(r / 14, 0.25, 1.9); nz(0.5 + s * 1.1, 700 * s + 300, 40, 'lowpass', Math.min(1, 0.35 + s * 0.5)); tone(70, 0.4 + s * 0.6, 'sine', Math.min(0.8, 0.3 * s + 0.2), 0, 28); if (s > 1) nz(2.5 * s, 260, 30, 'lowpass', 0.35, 1, 0.15); },
  launch() { nz(0.9, 500, 2600, 'bandpass', 0.22, 2); },
  crack() { nz(0.14, 3800, 900, 'bandpass', 0.35, 1.2); },
  drop() { tone(900, 0.3, 'sine', 0.05, 0, 300); },
  gun50() { const c = AU.ctx; if (!c) return; if (c.currentTime - AU.gunT < 0.08) return; AU.gunT = c.currentTime; nz(0.14, 1500, 250, 'lowpass', 0.45, 1); tone(85, 0.1, 'sine', 0.25, 0, 50); },
  gun() { const c = AU.ctx; if (!c) return; if (c.currentTime - AU.gunT < 0.05) return; AU.gunT = c.currentTime; nz(0.07, 3200, 900, 'bandpass', 0.22, 1.4); },
  far() { const c = AU.ctx; if (!c) return; if (c.currentTime - AU.gunT < 0.12) return; AU.gunT = c.currentTime; nz(0.05, 1800, 700, 'bandpass', 0.06, 1.2); },
  click() { tone(1300, 0.05, 'square', 0.05); },
  radio() { nz(0.1, 2600, 1800, 'bandpass', 0.1, 3); tone(1500, 0.06, 'sine', 0.06, 0.11); },
  alarm() { tone(950, 0.11, 'square', 0.1); tone(700, 0.11, 'square', 0.1, 0.13); },
  hit() { nz(0.3, 2000, 200, 'lowpass', 0.5); tone(180, 0.2, 'sawtooth', 0.15, 0, 60); },
  lock() { tone(1800, 0.06, 'sine', 0.09); tone(2300, 0.07, 'sine', 0.09, 0.07); },
  flare() { nz(0.5, 4500, 1300, 'highpass', 0.18); },
  buy() { tone(880, 0.08, 'triangle', 0.1); tone(1320, 0.12, 'triangle', 0.1, 0.08); },
  win() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.28, 'triangle', 0.13, i * 0.12)); },
  fail() { [392, 330, 262].forEach((f, i) => tone(f, 0.4, 'sawtooth', 0.07, i * 0.2)); },
};
function humStart() {
  const c = AU.ctx; if (!c || AU.hum) return;
  const o = c.createOscillator(), o2 = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain();
  o.type = 'sawtooth'; o.frequency.value = 92; o2.type = 'sawtooth'; o2.frequency.value = 93.5;
  f.type = 'lowpass'; f.frequency.value = 380; g.gain.value = 0.022;
  o.connect(f); o2.connect(f); f.connect(g); g.connect(AU.master); o.start(); o2.start();
  AU.hum = { o, o2, g };
}
function humStop() { if (!AU.hum) return; try { AU.hum.o.stop(); AU.hum.o2.stop(); } catch (e) { } AU.hum = null; }
let HE_VOICE = null;
function pickVoice() { try { HE_VOICE = speechSynthesis.getVoices().find(v => /^he|^iw/i.test(v.lang)) || null; } catch (e) { } }
if (window.speechSynthesis) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }
function say(text) {
  if (!SET.voice || !SET.sound || !window.speechSynthesis || !HE_VOICE) return;
  try { const u = new SpeechSynthesisUtterance(text); u.lang = HE_VOICE.lang; u.voice = HE_VOICE; u.rate = 1.12; u.volume = SET.vol; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch (e) { }
}

