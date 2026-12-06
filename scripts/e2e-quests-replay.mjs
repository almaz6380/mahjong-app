// Prüft die beiden Neuerungen aus 1.9 im Browser:
//   A) Tagesaufgaben: Karte öffnet, drei Aufgaben, Abholen schreibt Münzen gut
//      (+ Extra für alle drei), roter Punkt nur bei Abholbarem.
//   B) Level wiederholen: Welten → Level aufklappen → gelöstes Level spielen.
//   C) Freiwillige Videos (1.10): Aufgabe ×2, Tagesbelohnung ×2, Shop-Münzen 5×/Tag,
//      Verdoppeln 5×/Tag (bis 1.12: je 3×). Im Browser ohne AdMob gilt jedes Video als gesehen.
//   D) Alle-Sterne-Truhe (1.11): erst bei allen 150 Sternen einer Welt, +200, einmal.
//      Kampagnen-Level bleibt, Sterne nur nach oben, Münzen nur für die
//      Verbesserung, Paare/Level zählen für die Aufgaben.
// Voraussetzung: `npx vite --port 5199` läuft (vorher einmal aufrufen — der
// kalte Server ist langsamer als die festen Wartezeiten).
// Aufruf: CHROME=/opt/pw-browsers/chromium node scripts/e2e-quests-replay.mjs
import puppeteer from 'puppeteer-core';

const URL = 'http://127.0.0.1:5199/';
const CHROME = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const KEY = 'CapacitorStorage.mahjong.progress.v1';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const fails = [];
const check = (ok, msg) => {
  console.log(`   ${ok ? '✓' : '✗'} ${msg}`);
  if (!ok) fails.push(msg);
};

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: 'new',
  args: ['--lang=de-DE', ...(process.getuid?.() === 0 ? ['--no-sandbox'] : [])],
});

// Gleiche Rechnung wie src/game/progress.ts (todayStr) und quests.ts.
const heute = () => {
  const d = new Date();
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
};

async function oeffne(stand) {
  const page = await browser.newPage();
  await page.setViewport({ width: 430, height: 930, deviceScaleFactor: 1 });
  await page.evaluateOnNewDocument(
    (k, v) => {
      if (!sessionStorage.getItem('gesetzt')) {
        localStorage.clear();
        localStorage.setItem(k, v);
        sessionStorage.setItem('gesetzt', '1');
      }
    },
    KEY,
    JSON.stringify(stand),
  );
  await page.goto(URL, { waitUntil: 'networkidle0' });
  await page.waitForFunction(() => !document.getElementById('splash')?.isConnected, { timeout: 20000 }).catch(() => {});
  await sleep(700);
  return page;
}
const lesen = (page) => page.evaluate((k) => JSON.parse(localStorage.getItem(k)), KEY);
const text = (page) => page.evaluate(() => document.body.innerText);
const klick = (page, re) =>
  page.evaluate((src) => {
    const r = new RegExp(src);
    const b = [...document.querySelectorAll('button')].find((x) => r.test(x.textContent || x.getAttribute('aria-label') || ''));
    b?.click();
    return !!b;
  }, re.source);

const clickPair = (page) =>
  page.evaluate(() => {
    const key = (id) => (id || '').replace(/^(flower|season)\d+$/, '$1');
    const seen = new Map();
    for (const t of document.querySelectorAll('.board .tile.free')) {
      const f = key(t.getAttribute('aria-label'));
      if (seen.has(f)) { seen.get(f).click(); t.click(); return true; }
      seen.set(f, t);
    }
    return false;
  });
// Wahllos Paare zu nehmen führt manchmal in eine Sackgasse. Höchstens zweimal
// mischen (die Gratis-Mischungen), danach lieber ein neues Brett („Neu“) —
// sonst kauft der Test Mischungen und verfälscht den Münzstand.
async function loese(page) {
  let gemischt = 0;
  for (let i = 0; i < 400; i++) {
    if (await page.$('.overlay .stars')) return true;
    if (!(await clickPair(page))) {
      await klick(page, /^Abbrechen$/);
      if (gemischt < 2 && (await klick(page, /Misch/))) gemischt++;
      else if (await klick(page, /^Neu$/)) gemischt = 0;
      else return false;
      await sleep(400);
      continue;
    }
    await sleep(90);
  }
  return false;
}

const BASIS = {
  level: 4, coins: 500, lang: 'de', totalWins: 3, bestStars: { 1: 1, 2: 3, 3: 2 },
  lastPlayedDate: heute(), lastRewardClaim: heute(), notifyAsked: true, musicOn: false,
};

// --- A) Tagesaufgaben --------------------------------------------------------
console.log('\nA) Tagesaufgaben');
{
  const page = await oeffne(BASIS);
  check(!(await page.$('.home-actions .side-dot')), 'kein roter Punkt, solange nichts abholbar ist');
  check(await klick(page, /Tagesaufgaben/), 'Knopf „Tagesaufgaben" oben auf der Startseite');
  await sleep(300);
  const zeilen = await page.$$eval('.quest-row', (r) => r.map((x) => x.textContent));
  check(zeilen.length === 3, `drei Aufgaben (${zeilen.length})`);
  check(/Finde 40 Paare/.test(zeilen[0] ?? ''), '„Finde 40 Paare" ist immer dabei');
  check((await page.$$eval('.quest-row .small-btn:disabled', (b) => b.length)) === 3, 'nichts abholbar am Anfang');
  await page.close();

  // Alle drei erledigt (Zähler direkt gesetzt) → Abholen, Extra beim dritten.
  const voll = { pairs: 40, levels: 3, stars3: 1, daily: 1, bonus: 1, replay: 1 };
  const p2 = await oeffne({ ...BASIS, quests: { date: heute(), counts: voll, claimed: [], bonus: false } });
  check(!!(await p2.$('.home-actions .side-dot')), 'roter Punkt, wenn etwas abholbar ist');
  await klick(p2, /Tagesaufgaben/);
  await sleep(300);
  for (let i = 0; i < 3; i++) {
    await p2.evaluate(() => document.querySelector('.quest-row .small-btn:not(:disabled)')?.click());
    await sleep(250);
  }
  const s = await lesen(p2);
  check(s.coins === 500 + 3 * 20 + 40, `Münzen 500 → ${s.coins} (3 × 20 + 40 extra)`);
  check(s.stats.questDays === 1, 'Tag zählt für den Erfolg „alle drei"');
  check(s.achievements.includes('quests_1'), 'Erfolg „Pflichtbewusst" freigeschaltet');
  check((await p2.$$eval('.quest-ok', (x) => x.length)) === 3, 'alle drei abgehakt');
  await p2.evaluate(() => document.querySelector('.quest-row .small-btn')?.click());
  check((await lesen(p2)).coins === s.coins, 'zweimal abholen geht nicht');
  await p2.close();

  // Gestriger Stand zählt heute nicht mehr.
  const p3 = await oeffne({ ...BASIS, quests: { date: '2000-1-1', counts: voll, claimed: [], bonus: false } });
  check(!(await p3.$('.home-actions .side-dot')), 'Aufgaben von gestern verfallen');
  await p3.close();
}

// --- B) Level wiederholen ----------------------------------------------------
console.log('\nB) Level wiederholen');
{
  const page = await oeffne(BASIS);
  await page.click('.world-chip');
  await sleep(400);
  check(await klick(page, /^Level ›$|^Level\s*›/), 'Welt 1 lässt ihre Level aufklappen');
  await sleep(300);
  const zellen = await page.$$eval('.level-cell', (c) => c.slice(0, 5).map((x) => ({ n: x.querySelector('.lc-n')?.textContent, zu: x.disabled, st: x.querySelector('.lc-st')?.textContent })));
  check(zellen.length === 5 && !zellen[0].zu && !zellen[2].zu && zellen[3].zu, 'Level 1–3 spielbar, ab dem aktuellen Level 4 gesperrt');
  check(zellen[1].st === '★★★' && zellen[0].st === '★☆☆', 'Sterne je Level stehen in der Zelle');
  await page.evaluate(() => document.querySelector('.level-cell')?.click());
  await sleep(800);
  check(!!(await page.$('.replay-tag')), 'Brett trägt den Hinweis „Wiederholung"');
  check(!(await page.$('.tut-zeile')), 'keine Einführung bei einer Wiederholung von Level 1');
  check(await loese(page), 'Level 1 lässt sich wiederholen und lösen');
  await sleep(1500);
  const nach = await lesen(page);
  const sterne = nach.bestStars[1];
  const t1 = await text(page);
  check(nach.level === 4, `Kampagne bleibt auf Level 4 (${nach.level})`);
  check(nach.totalWins === 3, 'zählt nicht als neuer Sieg');
  check(sterne >= 1, `Sterne nur nach oben (${sterne})`);
  check(nach.coins === 500 + (sterne - 1) * 5, `Münzen nur für die Verbesserung (+${nach.coins - 500})`);
  check(sterne > 1 ? /Neuer Bestwert/.test(t1) : /Bestwert bleibt/.test(t1), 'Sieg-Karte sagt, ob es ein neuer Bestwert ist');
  check((nach.quests?.counts?.pairs ?? 0) >= 19, `Paare zählen für die Tagesaufgabe (${nach.quests?.counts?.pairs})`);
  check(await klick(page, /Zurück zu den Welten/), 'Knopf „Zurück zu den Welten"');
  await sleep(600);
  check(!!(await page.$('.world-list')), 'zurück in der Welten-Übersicht');
  await page.close();

  // Ein Level mit 3 Sternen wiederholen: höchstens gleich gut → keine Münzen.
  const p2 = await oeffne(BASIS);
  await p2.click('.world-chip');
  await sleep(400);
  await klick(p2, /^Level\s*›/);
  await sleep(300);
  await p2.evaluate(() => document.querySelectorAll('.level-cell')[1]?.click());
  await sleep(800);
  await loese(p2);
  await sleep(1500);
  const s2 = await lesen(p2);
  check(s2.coins === 500 && s2.bestStars[2] === 3, 'schon 3 Sterne: keine Münzen, Bestwert bleibt 3');
  check(!/verdoppeln/i.test(await text(p2)), 'ohne Münzen kein „Münzen verdoppeln"');
  // Zurück-Pfeil mitten im nächsten Versuch: Kampagne unberührt.
  await p2.close();
}

// --- C) Freiwillige Videos (1.10) ---------------------------------------------
console.log('\nC) Freiwillige Videos');
{
  const gestern = (() => { const d = new Date(); d.setDate(d.getDate() - 1); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; })();
  // Tagesaufgabe per Video: 40 statt 20.
  const voll = { pairs: 40, levels: 3, stars3: 1, daily: 1, bonus: 1, replay: 1 };
  const p1 = await oeffne({ ...BASIS, quests: { date: heute(), counts: voll, claimed: [], bonus: false } });
  await klick(p1, /Tagesaufgaben/);
  await sleep(300);
  check((await p1.$$eval('.quest-btns', (x) => x.length)) === 3, 'jede erledigte Aufgabe bietet „per Video doppelt" an');
  await p1.evaluate(() => document.querySelector('.quest-btns .small-btn:not(.gold)')?.click());
  await sleep(400);
  check((await lesen(p1)).coins === 540, `Aufgabe per Video: +40 (${(await lesen(p1)).coins - 500})`);
  await p1.close();

  // Tagesbelohnung per Video doppelt.
  const p2 = await oeffne({ ...BASIS, lastRewardClaim: gestern, lastPlayedDate: gestern });
  await p2.evaluate(() => document.querySelectorAll('.home-sides .side')[1]?.click());
  await sleep(400);
  const plus = Number((await p2.$eval('.overlay .coins-won', (e) => e.textContent).catch(() => '')).replace(/\D/g, ''));
  check(plus > 0, `Tagesbelohnung angeboten (+${plus})`);
  check(await klick(p2, /Per Video verdoppeln/), 'Knopf „Per Video verdoppeln"');
  await sleep(500);
  const s2 = await lesen(p2);
  check(s2.coins === 500 + 2 * plus, `Tagesbelohnung doppelt: +${s2.coins - 500} (erwartet ${2 * plus})`);
  check(!(await p2.$('.overlay .coins-won')), 'Karte schließt sich danach');
  await p2.close();

  // Gratis-Münzen im Shop: 5× 50, dann „Morgen wieder".
  const p3 = await oeffne(BASIS);
  await p3.click('.coin-pill');
  await sleep(500);
  for (let i = 0; i < 5; i++) {
    await klick(p3, /Video ansehen/);
    await sleep(400);
  }
  check((await lesen(p3)).coins === 750, `Shop: 5 Videos → +250 (${(await lesen(p3)).coins - 500})`);
  check(/Morgen wieder/.test(await text(p3)) && !(await klick(p3, /Video ansehen/)), 'danach „Morgen wieder", kein sechstes Video');
  await p3.close();

  // Verdoppeln: 5× am Tag. Mit 4 verbrauchten gibt es noch eins, danach nicht mehr.
  const p4 = await oeffne({ ...BASIS, lastDoubleDate: heute(), doublesToday: 4 });
  await p4.click('.play-btn');
  await sleep(900);
  await loese(p4);
  await sleep(1500);
  check(/Münzen verdoppeln/.test(await text(p4)), 'nach 4 von 5 Verdopplungen wird noch einmal angeboten');
  const vor = (await lesen(p4)).coins;
  await klick(p4, /Münzen verdoppeln/);
  await sleep(600);
  const s4 = await lesen(p4);
  check(s4.doublesToday === 5 && s4.coins > vor, `verdoppelt (${vor} → ${s4.coins}), Zähler 5`);
  await klick(p4, /Nächstes Level|Weiter/);
  await sleep(1200);
  await p4.evaluate(() => document.querySelector('.fact-overlay')?.click());
  await sleep(800);
  await loese(p4);
  await sleep(1500);
  check(!/Münzen verdoppeln/.test(await text(p4)), 'nach 5 Verdopplungen am Tag kein weiteres Angebot');
  await p4.close();
}

// --- D) Alle-Sterne-Truhe (1.11) ---------------------------------------------
console.log('\nD) Alle-Sterne-Truhe');
{
  const welt1 = (sterne) => Object.fromEntries(Array.from({ length: 50 }, (_, i) => [i + 1, sterne(i + 1)]));
  // 149 Sterne: drei Truhen bereit, die vierte noch nicht.
  const fast = { ...BASIS, level: 51, totalWins: 50, bestStars: welt1((n) => (n === 50 ? 2 : 3)) };
  const p1 = await oeffne(fast);
  await p1.click('.world-chip');
  await sleep(500);
  const t1 = await p1.$$eval('.world-card:first-child .world-chest', (b) => b.map((x) => ({ t: x.textContent, ok: !x.disabled })));
  check(t1.length === 4, `vier Truhen je Welt (${t1.length})`);
  check(/Alle Sterne/.test(t1[3]?.t ?? '') && !t1[3]?.ok, 'bei 149/150 Sternen ist „Alle Sterne" noch zu');
  await p1.close();

  // 150 Sterne: vierte Truhe bereit → +200, danach erledigt.
  const p2 = await oeffne({ ...fast, bestStars: welt1(() => 3), worldChests: ['w1.half', 'w1.clear', 'w1.most'] });
  check(!!(await p2.$('.world-chip-dot')), 'Startseite zeigt die offene Truhe an');
  await p2.click('.world-chip');
  await sleep(500);
  await p2.evaluate(() => document.querySelectorAll('.world-card:first-child .world-chest')[3]?.click());
  await sleep(500);
  const s2 = await lesen(p2);
  check(s2.coins === 700 && s2.worldChests.includes('w1.all'), `Alle-Sterne-Truhe: +${s2.coins - 500}`);
  check(s2.achievements.includes('chest_all'), 'Erfolg „Sternensammler" freigeschaltet');
  await p2.evaluate(() => document.querySelectorAll('.world-card:first-child .world-chest')[3]?.click());
  await sleep(300);
  check((await lesen(p2)).coins === s2.coins, 'zweimal öffnen geht nicht');
  await p2.close();
}

await browser.close();
console.log(fails.length ? `\n❌ ${fails.length} Fehler` : '\n✅ alles grün');
process.exit(fails.length ? 1 : 0);
