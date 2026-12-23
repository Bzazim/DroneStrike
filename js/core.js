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

/* =====================================================================
   איורים מקוריים (SVG שנוצר בקוד): רחפנים, חימוש, ציוד, משימות ואייקונים.
   הכול בתוך הקובץ — עובד בלי רשת, בלי נכסים חיצוניים ובלי רישוי.
   ===================================================================== */
let ARTN = 0;
const ART_BODY = '#c9d0cb', ART_SHADE = '#8f9893', ART_DARK = '#262c29';
function artFrame(inner, accent, code, vb) { // רקע אחיד: הדרגה כהה, רשת, פינות ותווית
  const k = 'a' + (++ARTN), [w, h] = vb || [200, 120];
  return `<svg viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg" role="img" preserveAspectRatio="xMidYMid slice"><defs>
<radialGradient id="g${k}" cx="50%" cy="42%" r="75%"><stop offset="0" stop-color="#22332a"/><stop offset=".6" stop-color="#111a15"/><stop offset="1" stop-color="#060907"/></radialGradient>
<pattern id="p${k}" width="16" height="16" patternUnits="userSpaceOnUse"><path d="M16 0H0V16" fill="none" stroke="#1d3027" stroke-width=".7"/></pattern>
<radialGradient id="l${k}" cx="50%" cy="35%" r="60%"><stop offset="0" stop-color="${accent}" stop-opacity=".18"/><stop offset="1" stop-color="${accent}" stop-opacity="0"/></radialGradient>
<filter id="s${k}" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="2.5" dy="4" stdDeviation="2.5" flood-color="#000" flood-opacity=".55"/></filter></defs>
<rect width="${w}" height="${h}" fill="url(#g${k})"/><rect width="${w}" height="${h}" fill="url(#p${k})"/><rect width="${w}" height="${h}" fill="url(#l${k})"/>
<g filter="url(#s${k})">${inner}</g>
<g stroke="${accent}" stroke-width="1.4" fill="none" opacity=".75"><path d="M6 16V6H16M${w - 16} 6H${w - 6}V16M${w - 6} ${h - 16}V${h - 6}H${w - 16}M16 ${h - 6}H6V${h - 16}"/></g>
 ${code ? `<text x="${w - 10}" y="${h - 9}" direction="ltr" unicode-bidi="embed" text-anchor="end" font-family="ui-monospace,Menlo,Consolas,monospace" font-size="8" fill="${accent}" opacity=".8" letter-spacing="1">${code}</text>` : ''}</svg>`;
}
const rotor = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#dfe6e2" fill-opacity=".10" stroke="#dfe6e2" stroke-opacity=".35" stroke-width=".8"/><path d="M${x - r * 0.9} ${y}L${x + r * 0.9} ${y}" stroke="#dfe6e2" stroke-opacity=".5" stroke-width="1.4"/><circle cx="${x}" cy="${y}" r="3.2" fill="${ART_DARK}" stroke="${ART_SHADE}"/>`;
const DRONE_ART = {
  wasp: a => { let s = ''; for (const [x, y] of [[-30, -20], [30, -20], [-30, 22], [30, 22]]) s += `<path d="M100 62L${100 + x} ${62 + y}" stroke="${ART_DARK}" stroke-width="4.5" stroke-linecap="round"/>`; for (const [x, y] of [[-30, -20], [30, -20], [-30, 22], [30, 22]]) s += rotor(100 + x, 62 + y, 15);
    return s + `<rect x="88" y="52" width="24" height="22" rx="7" fill="${ART_BODY}" stroke="${ART_SHADE}"/><rect x="93" y="47" width="14" height="8" rx="3" fill="${a}"/><circle cx="100" cy="50" r="2.4" fill="#0b0f0d"/><rect x="95" y="66" width="10" height="4" rx="1" fill="${ART_SHADE}"/>`; },
  fiber: a => { let s = '<path d="M100 76C96 92 120 98 112 118" fill="none" stroke="#d9c77a" stroke-width="1.2" stroke-dasharray="3 2"/>'; for (let i = 0; i < 6; i++) { const t = i / 6 * Math.PI * 2 + Math.PI / 6, x = 100 + Math.cos(t) * 34, y = 62 + Math.sin(t) * 28; s += `<path d="M100 62L${x.toFixed(1)} ${y.toFixed(1)}" stroke="${ART_DARK}" stroke-width="3.5" stroke-linecap="round"/>`; }
    for (let i = 0; i < 6; i++) { const t = i / 6 * Math.PI * 2 + Math.PI / 6; s += rotor(100 + Math.cos(t) * 34, 62 + Math.sin(t) * 28, 11); }
    return s + `<circle cx="100" cy="62" r="13" fill="${ART_BODY}" stroke="${ART_SHADE}"/><circle cx="100" cy="74" r="6" fill="#b89a3c" stroke="#6b5a22"/><circle cx="100" cy="74" r="2" fill="#6b5a22"/><path d="M95 52h10l-2 -5h-6z" fill="${a}"/>`; },
  viper: a => { let s = ''; for (const [x, y] of [[-34, -22], [34, -22], [-34, 24], [34, 24]]) s += `<path d="M100 62L${100 + x} ${62 + y}" stroke="${ART_DARK}" stroke-width="6" stroke-linecap="round"/>`; for (const [x, y] of [[-34, -22], [34, -22], [-34, 24], [34, 24]]) s += rotor(100 + x, 62 + y, 15) + `<circle cx="${100 + x}" cy="${62 + y}" r="9" fill="none" stroke="#dfe6e2" stroke-opacity=".25"/>`;
    return s + `<path d="M84 50L116 50L122 64L116 78L84 78L78 64Z" fill="#7d8a72" stroke="#4d5746"/><path d="M88 54L112 54L116 64L112 74L88 74L84 64Z" fill="#94a184"/><rect x="97" y="30" width="6" height="22" rx="1.5" fill="${ART_DARK}"/><rect x="95" y="46" width="10" height="8" rx="2" fill="#3a4036"/><rect x="92" y="60" width="16" height="6" rx="1" fill="${a}" opacity=".85"/>`; },
  kite: a => `<path d="M24 60L176 60L176 66L24 66Z" fill="${ART_BODY}" stroke="${ART_SHADE}"/><path d="M96 24L104 24L106 100L94 100Z" fill="${ART_BODY}" stroke="${ART_SHADE}"/><path d="M94 96L80 108L82 110L97 102M106 96L120 108L118 110L103 102" fill="${ART_SHADE}" stroke="${ART_DARK}" stroke-width=".6"/><ellipse cx="100" cy="30" rx="4" ry="6" fill="${a}"/><path d="M92 112L108 112" stroke="#dfe6e2" stroke-opacity=".6" stroke-width="2"/><rect x="40" y="60.5" width="12" height="5" fill="${a}" opacity=".6"/><rect x="148" y="60.5" width="12" height="5" fill="${a}" opacity=".6"/>`,
  hawk: a => `<path d="M14 58L186 58L180 68L20 68Z" fill="${ART_BODY}" stroke="${ART_SHADE}"/><path d="M92 20Q100 10 108 20L110 96L90 96Z" fill="${ART_BODY}" stroke="${ART_SHADE}"/><ellipse cx="100" cy="22" rx="7" ry="9" fill="#e6ebe8" stroke="${ART_SHADE}"/><path d="M90 92L74 106L78 108L96 100M110 92L126 106L122 108L104 100" fill="${ART_SHADE}" stroke="${ART_DARK}" stroke-width=".6"/>
    <rect x="52" y="68" width="5" height="22" rx="2.5" fill="#4b5244"/><path d="M52 90l2.5 5 2.5-5" fill="${a}"/><rect x="143" y="68" width="5" height="22" rx="2.5" fill="#4b5244"/><path d="M143 90l2.5 5 2.5-5" fill="${a}"/><circle cx="100" cy="40" r="4" fill="#0b0f0d" stroke="${a}"/>`,
  eagle: a => `<path d="M6 54L194 54L190 64L10 64Z" fill="${ART_BODY}" stroke="${ART_SHADE}"/><path d="M93 14Q100 4 107 14L109 74L91 74Z" fill="${ART_BODY}" stroke="${ART_SHADE}"/><path d="M76 60L80 108M124 60L120 108" stroke="${ART_SHADE}" stroke-width="5" stroke-linecap="round"/><path d="M74 104L126 104L126 110L74 110Z" fill="${ART_SHADE}" stroke="${ART_DARK}" stroke-width=".6"/>
    ${[38, 58, 142, 162].map(x => `<rect x="${x - 4}" y="64" width="8" height="18" rx="4" fill="#59604f"/><path d="M${x - 4} 66h8" stroke="${a}" stroke-width="1.5"/>`).join('')}<circle cx="100" cy="30" r="4.5" fill="#0b0f0d" stroke="${a}"/><path d="M96 76L104 76L100 84Z" fill="#dfe6e2" opacity=".5"/>`,
  thunder: a => `<path d="M100 12L190 72L182 80L100 56L18 80L10 72Z" fill="${ART_BODY}" stroke="${ART_SHADE}"/><path d="M88 18Q100 2 112 18L116 104L84 104Z" fill="#b9c1bc" stroke="${ART_SHADE}"/>${[40, 64, 136, 160].map(x => `<rect x="${x - 4}" y="${72 - Math.abs(x - 100) * 0.55}" width="8" height="16" rx="3" fill="${ART_DARK}"/>`).join('')}
    ${[[70, 60], [80, 66], [120, 66], [130, 60]].map(([x, y]) => `<rect x="${x - 3}" y="${y}" width="6" height="14" rx="3" fill="#59604f"/><path d="M${x - 3} ${y + 2}h6" stroke="${a}" stroke-width="1.5"/>`).join('')}<path d="M84 100L116 100L122 112L78 112Z" fill="${ART_SHADE}"/><circle cx="100" cy="24" r="4.5" fill="#0b0f0d" stroke="${a}"/>`,
  shadow: a => `<path d="M100 14L184 92L150 88L126 100L100 90L74 100L50 88L16 92Z" fill="#59625d" stroke="#2f3532"/><path d="M100 22L160 80L100 70L40 80Z" fill="#6d7771" opacity=".7"/><path d="M92 40L108 40L104 52L96 52Z" fill="#1b201e"/><path d="M92 94L108 94" stroke="${a}" stroke-width="3" stroke-linecap="round" opacity=".9"/><path d="M100 14L184 92" stroke="${a}" stroke-width=".8" opacity=".5"/><path d="M100 14L16 92" stroke="${a}" stroke-width=".8" opacity=".5"/>`,
  phantom: a => `<path d="M100 10L188 84L170 88L160 82L150 92L136 86L124 98L112 90L100 100L88 90L76 98L64 86L50 92L40 82L30 88L12 84Z" fill="#3e4642" stroke="#1e2321"/><path d="M100 20L166 78L100 66L34 78Z" fill="#4c5651" opacity=".8"/><path d="M93 34L107 34L103 46L97 46Z" fill="#0f1211"/><path d="M100 10L188 84M100 10L12 84" stroke="${a}" stroke-width="1" opacity=".8"/><path d="M90 96Q100 104 110 96" stroke="${a}" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="100" cy="56" r="3" fill="${a}" opacity=".7"/>`,
};
const DRONE_ACC = { wasp: '#5ef59a', kite: '#7cc8ff', hawk: '#ffd166', fiber: '#e8c95a', viper: '#9ccf6a', eagle: '#ffb347', thunder: '#ff8a5c', shadow: '#b48cff', phantom: '#5cf0ff' };
const DRONE_CODE = { wasp: 'UAV-Q1', kite: 'UAV-R2', hawk: 'UAV-S3', fiber: 'FPV-F4', viper: 'UAV-A5', eagle: 'MALE-6', thunder: 'HVY-B7', shadow: 'LO-W8', phantom: 'LO-X9' };
const droneArt = id => artFrame((DRONE_ART[id] || DRONE_ART.wasp)(DRONE_ACC[id] || '#5ef59a'), DRONE_ACC[id] || '#5ef59a', DRONE_CODE[id]);

const WEAPON_ART = {
  grenade: a => `<g transform="translate(100 60)"><ellipse rx="22" ry="11" fill="#4e5a3c" stroke="#2c3322"/><path d="M-22 0H22" stroke="#2c3322"/><rect x="-36" y="-4" width="14" height="8" fill="#3a4030"/><path d="M-36 -4l-8 -8h6l6 8zM-36 4l-8 8h6l6 -8z" fill="#3a4030"/><circle cx="22" cy="0" r="4" fill="${a}"/></g>`,
  gun: a => { let s = ''; for (let i = 0; i < 9; i++) { const x = 30 + i * 16; s += `<rect x="${x}" y="52" width="12" height="16" rx="1" fill="#a07a3a" stroke="#5a4320"/><path d="M${x} 52h12l-6 -14z" fill="#c9a25a" stroke="#6b5226"/><rect x="${x - 2}" y="67" width="16" height="4" fill="#3a3e3a"/>`; } return s + `<rect x="24" y="70" width="152" height="3" fill="${a}" opacity=".5"/>`; },
  hmg50: a => { let s = ''; for (let i = 0; i < 6; i++) { const x = 30 + i * 24; s += `<rect x="${x}" y="54" width="18" height="22" rx="1.5" fill="#a07a3a" stroke="#5a4320"/><path d="M${x} 54h18l-9 -24z" fill="#c9a25a" stroke="#6b5226"/><path d="M${x + 4} 40h10" stroke="#1d1d1d" stroke-width="3"/><rect x="${x - 3}" y="75" width="24" height="5" fill="#3a3e3a"/>`; } return s + `<rect x="22" y="80" width="156" height="3" fill="${a}" opacity=".5"/>`; },
  missile: a => `<g transform="translate(100 60)"><rect x="-62" y="-6" width="104" height="12" rx="2" fill="#c3c9c2" stroke="#6f766f"/><path d="M42 -6Q62 0 42 6Z" fill="#3a3f3b"/><circle cx="54" cy="0" r="2.6" fill="${a}"/><path d="M-62 -6L-76 -18L-66 -6M-62 6L-76 18L-66 6" fill="#8e958e" stroke="#5d635d"/><path d="M10 -6L4 -14L18 -6M10 6L4 14L18 6" fill="#8e958e"/><rect x="-40" y="-6" width="6" height="12" fill="${a}" opacity=".8"/><path d="M-70 0h-18" stroke="#ffb347" stroke-width="4" stroke-linecap="round" opacity=".6"/></g>`,
  loiter: a => `<g transform="translate(100 60)"><rect x="-54" y="-7" width="96" height="14" rx="6" fill="#9aa39a" stroke="#5d635d"/><path d="M-6 -7L-30 -42L-20 -42L8 -7M-6 7L-30 42L-20 42L8 7" fill="#b9c1b9" stroke="#6f766f"/><path d="M-50 -7L-62 -22L-56 -7M-50 7L-62 22L-56 7" fill="#7d857d"/><circle cx="44" cy="0" r="7" fill="#1a1f1c" stroke="${a}" stroke-width="1.5"/><circle cx="44" cy="0" r="2.5" fill="${a}"/><path d="M-58 -9v18" stroke="#dfe6e2" stroke-opacity=".6" stroke-width="2"/></g>`,
  blade: a => `<g transform="translate(96 60)"><rect x="-62" y="-6" width="104" height="12" rx="2" fill="#aeb6af" stroke="#6f766f"/><path d="M42 -6Q62 0 42 6Z" fill="#3a3f3b"/><path d="M-62 -6L-76 -18L-66 -6M-62 6L-76 18L-66 6" fill="#8e958e"/>${[-30, -10, 10].map(x => `<path d="M${x} -6L${x + 10} -26L${x + 14} -24L${x + 6} -6M${x} 6L${x + 10} 26L${x + 14} 24L${x + 6} 6" fill="#e6ece8" stroke="#8e958e" stroke-width=".6"/>`).join('')}<circle cx="54" cy="0" r="2.6" fill="${a}"/></g>`,
  swarm: a => [[60, 42], [140, 42], [80, 82], [124, 80]].map(([x, y]) => `<g transform="translate(${x} ${y}) scale(.72)">${[[-14, -10], [14, -10], [-14, 10], [14, 10]].map(([dx, dy]) => `<path d="M0 0L${dx} ${dy}" stroke="${ART_DARK}" stroke-width="3"/><circle cx="${dx}" cy="${dy}" r="8" fill="#dfe6e2" fill-opacity=".12" stroke="#dfe6e2" stroke-opacity=".4"/>`).join('')}<rect x="-6" y="-6" width="12" height="12" rx="3" fill="${ART_BODY}"/><circle r="2.5" fill="${a}"/></g>`).join('') + `<path d="M60 42L140 42L124 80L80 82Z" fill="none" stroke="${a}" stroke-dasharray="3 3" opacity=".5"/>`,
  bomb: a => `<g transform="translate(96 60)"><path d="M-46 -14Q-30 -18 30 -14Q58 0 30 14Q-30 18 -46 14Z" fill="#59604f" stroke="#353a2f"/><path d="M-46 -14L-66 -26L-62 -14M-46 14L-66 26L-62 14M-50 0H-70" stroke="#353a2f" fill="#454b3d" stroke-width="2"/><rect x="0" y="-15" width="6" height="30" fill="${a}" opacity=".85"/><circle cx="46" cy="0" r="3" fill="#1a1f1c"/></g>`,
  glide: a => `<g transform="translate(96 60)"><path d="M-44 -11Q-30 -14 28 -11Q52 0 28 11Q-30 14 -44 11Z" fill="#5f6655" stroke="#353a2f"/><path d="M-8 -11L-26 -50L-16 -50L8 -11M-8 11L-26 50L-16 50L8 11" fill="#aab2a5" stroke="#6b7266"/><path d="M-44 -11L-60 -22L-56 -11M-44 11L-60 22L-56 11" fill="#454b3d"/><rect x="14" y="-12" width="5" height="24" fill="${a}" opacity=".85"/></g>`,
  bunker: a => `<g transform="translate(92 60)"><path d="M-58 -10L36 -10L70 0L36 10L-58 10Z" fill="#6b6f66" stroke="#3a3d37"/><path d="M36 -10L70 0L36 10Z" fill="#9aa093"/><path d="M-58 -10L-74 -22L-70 -10M-58 10L-74 22L-70 10" fill="#4a4e45"/><rect x="-20" y="-11" width="5" height="22" fill="${a}"/><rect x="-10" y="-11" width="5" height="22" fill="${a}" opacity=".6"/></g>`,
  smoke: a => `<g><circle cx="128" cy="44" r="18" fill="#cfd3cd" opacity=".35"/><circle cx="146" cy="34" r="14" fill="#cfd3cd" opacity=".28"/><circle cx="112" cy="30" r="12" fill="#cfd3cd" opacity=".22"/><rect x="78" y="48" width="26" height="44" rx="4" fill="#5a6a4a" stroke="#34402a"/><rect x="78" y="58" width="26" height="6" fill="${a}" opacity=".7"/><rect x="84" y="40" width="14" height="9" rx="2" fill="#3a4030"/><path d="M98 42Q112 40 118 46" stroke="#cfd3cd" stroke-width="4" fill="none" opacity=".5"/></g>`,
  illum: a => `<g><path d="M70 30Q100 4 130 30Z" fill="#e8e2c8" stroke="#a8a28a"/><path d="M70 30L96 70M130 30L104 70M100 18L100 70" stroke="#a8a28a" stroke-width=".8"/><rect x="94" y="68" width="12" height="20" rx="2" fill="#7a6e4a"/><circle cx="100" cy="94" r="8" fill="#fff6c8"/><circle cx="100" cy="94" r="20" fill="#ffe28a" opacity=".25"/><circle cx="100" cy="94" r="34" fill="#ffd166" opacity=".1"/></g>`,
  decoyd: a => `<g><path d="M100 36L136 84L100 74L64 84Z" fill="${ART_BODY}" stroke="${ART_SHADE}"/><path d="M96 78h8" stroke="${a}" stroke-width="3"/>${[18, 30, 42].map(r => `<path d="M${100 - r} ${54 - r * 0.6}Q100 ${54 - r * 1.3} ${100 + r} ${54 - r * 0.6}" fill="none" stroke="${a}" stroke-width="1.6" opacity="${(1 - r / 54).toFixed(2)}"/>`).join('')}</g>`,
  air: a => `<g transform="translate(100 62)"><path d="M0 -40L8 -10L60 14L60 22L8 12L6 32L18 42L18 46L0 42L-18 46L-18 42L-6 32L-8 12L-60 22L-60 14L-8 -10Z" fill="#9aa3a8" stroke="#5c6468"/><path d="M-3 -30h6v8h-6z" fill="#2a3036"/><path d="M-4 46h8" stroke="#ffb347" stroke-width="3" opacity=".7"/>${[-34, 34].map(x => `<rect x="${x - 2}" y="10" width="4" height="14" rx="2" fill="${a}"/>`).join('')}</g>`,
};
const WEAPON_ACC = { grenade: '#5ef59a', gun: '#ffd166', hmg50: '#ffb347', missile: '#ff5a4f', loiter: '#ff8a5c', blade: '#e6ece8', swarm: '#ff5a4f', bomb: '#ffb347', glide: '#7cc8ff', bunker: '#ff8a5c', smoke: '#cfd3cd', illum: '#ffd166', decoyd: '#b48cff', air: '#ffb347' };
const weaponArt = id => artFrame((WEAPON_ART[id] || WEAPON_ART.grenade)(WEAPON_ACC[id] || '#5ef59a'), WEAPON_ACC[id] || '#5ef59a', (id || '').toUpperCase());
/* אייקונים קטנים לחימוש (בכפתורי הנשק בזמן משחק) */
const weaponMini = id => `<svg viewBox="0 0 200 120" class="wmini" aria-hidden="true">${(WEAPON_ART[id] || WEAPON_ART.grenade)(WEAPON_ACC[id] || '#5ef59a')}</svg>`;

/* ציוד ושדרוגים: סמל אחיד בקו */
const UP_GLYPH = {
  zoom: '<circle cx="28" cy="28" r="14"/><path d="M38 38l14 14M22 28h12M28 22v12"/>', thermal: '<path d="M32 10v28a8 8 0 1 1-8 0V10a4 4 0 0 1 8 0z"/><circle cx="28" cy="46" r="4" fill="currentColor"/>',
  laser: '<path d="M32 8L54 32L32 56L10 32Z"/><path d="M32 32L58 6" stroke-dasharray="3 3"/><circle cx="32" cy="32" r="3" fill="currentColor"/>', ai: '<rect x="12" y="12" width="40" height="40" rx="3" stroke-dasharray="6 4"/><circle cx="32" cy="28" r="6"/><path d="M22 46q10-10 20 0"/>',
  stab: '<circle cx="32" cy="32" r="20"/><circle cx="32" cy="32" r="8"/><path d="M32 6v10M32 48v10M6 32h10M48 32h10"/>', radar: '<path d="M14 46a24 24 0 0 1 36-30"/><path d="M22 46a14 14 0 0 1 20-18"/><circle cx="32" cy="40" r="3" fill="currentColor"/><path d="M32 40L50 22M20 56h24"/>',
  sigint: '<path d="M32 30v26M24 56h16"/><circle cx="32" cy="24" r="4"/><path d="M20 14a16 16 0 0 0 0 20M44 14a16 16 0 0 1 0 20M14 8a24 24 0 0 0 0 32M50 8a24 24 0 0 1 0 32"/>', armor: '<path d="M32 6L52 14V30C52 44 42 52 32 58C22 52 12 44 12 30V14Z"/><path d="M32 16V48"/>',
  flares: '<circle cx="32" cy="22" r="5" fill="currentColor"/><path d="M32 30C26 40 18 44 12 56M32 30C38 40 46 44 52 56M32 30V58"/>', maws: '<path d="M32 8L58 54H6Z"/><path d="M32 24v14M32 44v3"/>',
  ew: '<path d="M36 6L18 34H30L26 58L46 28H34Z"/>', battery: '<rect x="10" y="20" width="40" height="24" rx="3"/><path d="M50 28h4v8h-4"/><rect x="15" y="25" width="10" height="14" fill="currentColor"/><rect x="28" y="25" width="10" height="14" fill="currentColor" opacity=".6"/>',
  quiet: '<path d="M10 26h10l12-10v32L20 38H10z"/><path d="M42 24l14 16M56 24L42 40"/>', engine: '<circle cx="32" cy="32" r="18"/><path d="M32 14v36M14 32h36M19 19l26 26M45 19L19 45"/>', crew: '<path d="M44 10a10 10 0 0 0-12 13L12 43l9 9 20-20a10 10 0 0 0 13-12l-6 6-7-2-2-7z"/>',
};
const upgradeArt = id => artFrame(`<g transform="translate(68 28) scale(1)" fill="none" stroke="${'#5ef59a'}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" style="color:#5ef59a">${UP_GLYPH[id] || UP_GLYPH.zoom}</g>`, '#5ef59a', id.toUpperCase());

/* כרטיסי משימה: מפה טקטית קטנה עם סמלים לפי סוג המשימה */
function missionArt(type, zone, seed) {
  const Z = ZONES[zone] || ZONES.gaza, r = mulberry32((seed || 7) >>> 0), g = Z.ground.map(v => Math.round(v * 0.55)), gc = `rgb(${g.join(',')})`;
  let s = `<rect width="200" height="120" fill="${gc}"/>`;
  if (Z.port || type === 'boats') s += '<path d="M0 0H62Q54 40 66 70T58 120H0Z" fill="#1d3a4a"/><path d="M62 0Q54 40 66 70T58 120" stroke="#cdbb8a" stroke-width="3" fill="none" opacity=".6"/>';
  s += `<path d="M0 ${30 + r() * 20}H200M${70 + r() * 30} 0V120M0 ${86 + r() * 14}H200" stroke="#5c5a54" stroke-width="5" opacity=".75"/>`;
  const B = []; for (let i = 0; i < 26; i++) { const x = r() * 190, y = r() * 112, w = 6 + r() * 12, h = 5 + r() * 10; if ((Z.port || type === 'boats') && x < 75) continue; B.push([x, y, w, h]); s += `<rect x="${x.toFixed(0)}" y="${y.toFixed(0)}" width="${w.toFixed(0)}" height="${h.toFixed(0)}" fill="${Z.bcol[i % 4]}" opacity=".55"/>`; }
  const R = '#ff5a4f', Bl = '#5cc2ff', Y = '#ffd166', O = '#ffb347', tgt = (x, y, c = R) => `<g stroke="${c}" stroke-width="1.6" fill="none"><circle cx="${x}" cy="${y}" r="7"/><path d="M${x - 11} ${y}h6M${x + 5} ${y}h6M${x} ${y - 11}v6M${x} ${y + 5}v6"/></g>`;
  const sym = {
    strike: () => `<circle cx="120" cy="58" r="30" fill="none" stroke="${O}" stroke-dasharray="4 3" stroke-width="1.4"/>` + tgt(112, 52) + tgt(138, 70),
    cas: () => `<path d="M20 100L80 70L130 64L180 30" fill="none" stroke="${Bl}" stroke-width="2.2" stroke-dasharray="5 3"/><circle cx="20" cy="100" r="4" fill="${Bl}"/>` + tgt(108, 50) + tgt(150, 80),
    rescue: () => `<rect x="96" y="44" width="26" height="20" fill="none" stroke="${Y}" stroke-width="2"/><text x="160" y="96" font-size="18" font-weight="700" fill="#5ef59a" font-family="system-ui">H</text><path d="M122 60L156 88" stroke="${Bl}" stroke-dasharray="4 3" stroke-width="2"/>`,
    recon: () => `<path d="M24 92Q70 40 120 70T186 34" fill="none" stroke="${Y}" stroke-dasharray="2 4" stroke-width="2"/><rect x="114" y="64" width="12" height="7" rx="1" fill="${Y}"/><circle cx="120" cy="68" r="14" fill="none" stroke="${O}" stroke-width="1.4"/>`,
    convoy: () => [0, 1, 2, 3].map(i => `<rect x="${40 + i * 24}" y="${48 + i * 2}" width="16" height="7" rx="1.5" fill="${i ? '#c9c0a4' : R}"/>`).join('') + `<path d="M140 56L186 62" stroke="${R}" stroke-width="2" stroke-dasharray="4 3"/>`,
    defend: () => `<circle cx="100" cy="60" r="12" fill="none" stroke="${Bl}" stroke-width="2.4"/>` + [[30, 20], [180, 40], [60, 110], [170, 100]].map(([x, y]) => `<path d="M${x} ${y}L${100 + (x - 100) * 0.3} ${60 + (y - 60) * 0.3}" stroke="${R}" stroke-width="2" marker-end=""/>`).join(''),
    launch: () => [[70, 80], [120, 70], [150, 88]].map(([x, y]) => `<path d="M${x} ${y}Q${x + 10} ${y - 50} ${x + 40} ${y - 76}" stroke="#e9e6dc" stroke-width="2" fill="none" opacity=".7"/><circle cx="${x}" cy="${y}" r="3" fill="${R}"/>`).join('') + `<circle cx="120" cy="70" r="20" fill="none" stroke="${O}" stroke-dasharray="4 3"/>`,
    pol: () => [[60, 60], [90, 40], [120, 76], [150, 50], [176, 84]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="5" fill="${i === 2 ? Y : '#d8e8dc'}"/><text x="${x}" y="${y - 9}" font-size="10" text-anchor="middle" fill="${Y}" font-family="system-ui">?</text>`).join(''),
    knock: () => `<rect x="94" y="48" width="30" height="24" fill="none" stroke="${Y}" stroke-width="2"/><path d="M109 14V40M102 33l7 8 7-8" stroke="${O}" stroke-width="2.2" fill="none"/>${[0, 1, 2].map(i => `<circle cx="${132 + i * 10}" cy="${80 + i * 6}" r="3" fill="#a6f0bf"/>`).join('')}`,
    tunnels: () => [[70, 50], [120, 84], [160, 40]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5" fill="#111"/><circle cx="${x}" cy="${y}" r="9" fill="none" stroke="${O}" stroke-dasharray="2 2"/>`).join('') + `<path d="M70 50Q100 70 120 84Q140 60 160 40" fill="none" stroke="${R}" stroke-dasharray="1 4" stroke-width="2"/>`,
    scoot: () => `<rect x="62" y="70" width="22" height="7" fill="${R}"/><path d="M84 73Q110 70 120 52" stroke="${R}" stroke-width="2" stroke-dasharray="4 3" fill="none"/><path d="M120 52Q130 20 170 10" stroke="#e9e6dc" stroke-width="2" fill="none"/><rect x="50" y="62" width="30" height="24" fill="none" stroke="#d8e8dc" opacity=".6"/>`,
    smuggle: () => `<path d="M0 22H200" stroke="${O}" stroke-width="2" stroke-dasharray="8 4"/>` + [[40, 40], [90, 56], [140, 72], [176, 92]].map(([x, y], i) => `<rect x="${x}" y="${y}" width="16" height="7" rx="1.5" fill="${i === 2 ? R : '#c9c0a4'}"/>`).join(''),
    downed: () => `<path d="M96 54L118 66M108 50L104 72" stroke="#c9d0cb" stroke-width="3.5"/><circle cx="108" cy="60" r="16" fill="none" stroke="${Y}" stroke-width="1.6"/><text x="150" y="40" font-size="16" font-weight="700" fill="#5ef59a" font-family="system-ui">H</text>` + [[50, 30], [170, 96], [40, 100]].map(([x, y]) => `<path d="M${x} ${y}L${108 + (x - 108) * 0.45} ${60 + (y - 60) * 0.45}" stroke="${R}" stroke-width="1.6"/>`).join(''),
    dual: () => `<circle cx="64" cy="54" r="26" fill="none" stroke="#fff" stroke-dasharray="3 3" opacity=".7"/><circle cx="146" cy="70" r="26" fill="none" stroke="#fff" stroke-dasharray="3 3" opacity=".7"/>` + tgt(64, 54) + tgt(146, 70),
    survival: () => `<circle cx="100" cy="60" r="12" fill="none" stroke="${Bl}" stroke-width="2.4"/>` + Array.from({ length: 10 }, (_, i) => { const a = i / 10 * 6.28; return `<path d="M${100 + Math.cos(a) * 58} ${60 + Math.sin(a) * 50}L${100 + Math.cos(a) * 22} ${60 + Math.sin(a) * 19}" stroke="${R}" stroke-width="1.6"/>`; }).join(''),
    boats: () => `<path d="M30 60h30l6 -4H24z" fill="#9aa3aa"/>` + [[8, 20], [10, 96], [44, 108]].map(([x, y]) => `<path d="M${x} ${y}L${x + 8} ${y + 2}" stroke="#fff" stroke-width="3"/><path d="M${x + 8} ${y + 2}L${40} 58" stroke="${R}" stroke-dasharray="3 3"/>`).join(''),
    fortress: () => `<path d="M40 110L100 30L160 110Z" fill="#4a4740" opacity=".8"/>` + [[78, 86], [100, 74], [124, 88]].map(([x, y], i) => `<rect x="${x - 5}" y="${y - 4}" width="10" height="8" fill="${i === 1 ? Y : '#111'}" stroke="#b7b2a6"/>`).join(''),
    boss: () => `<rect x="92" y="44" width="34" height="26" fill="none" stroke="${R}" stroke-width="2.2"/>` + tgt(109, 57, Y) + `<path d="M130 66L170 96" stroke="${R}" stroke-dasharray="3 3" stroke-width="2"/><rect x="166" y="92" width="14" height="7" fill="#2a2d30" stroke="${R}"/>`,
  };
  s += (sym[type] || sym.strike)();
  return artFrame(s, MTYPES[type] ? '#5ef59a' : '#5ef59a', (zone || '').toUpperCase());
}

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

let SET = { sound: true, voice: true, vol: 0.8, fpv: true, vib: true, thPal: 'wh' };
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

