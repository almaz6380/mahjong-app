// Spielstand-Code (1.12) Ende zu Ende: zwei getrennte Browser, echter Worker.
//   Gerät A (Level 37, 820 Münzen, Werbung entfernt) sichert → Code.
//   Nochmal sichern → derselbe Code.
//   Gerät B (Level 3) lädt den Code → Level 37 / 820 Münzen, „Werbung entfernen“ NICHT übertragen.
//   Falscher Code → Fehlermeldung, nichts ersetzt.
//   Server direkt: fremdes Token, Abruf-Grenze, zu große und ungültige Daten.
// Voraussetzung: `npx wrangler dev --port 8787` läuft (liefert App UND Server).
// Aufruf: CHROME=/opt/pw-browsers/chromium node scripts/e2e-cloudsave.mjs [http://127.0.0.1:8787]
import puppeteer from 'puppeteer-core';

const BASE = process.argv[2] ?? 'http://127.0.0.1:8787';
const CHROME = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const KEY = 'CapacitorStorage.mahjong.progress.v1';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const fails = [];
const check = (ok, msg) => {
  console.log(`   ${ok ? '✓' : '✗'} ${msg}`);
  if (!ok) fails.push(msg);
};
const heute = () => {
  const d = new Date();
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
};

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: 'new',
  args: ['--lang=de-DE', ...(process.getuid?.() === 0 ? ['--no-sandbox'] : [])],
});

async function geraet(stand) {
  const ctx = await browser.createBrowserContext(); // eigenes Gerät: eigener Speicher
  const page = await ctx.newPage();
  await page.setViewport({ width: 390, height: 844 });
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
  await page.goto(BASE, { waitUntil: 'networkidle0' });
  await page.waitForFunction(() => !document.getElementById('splash')?.isConnected, { timeout: 20000 }).catch(() => {});
  await sleep(600);
  await page.click('[aria-label="Optionen"]');
  await sleep(500);
  return { ctx, page };
}
const lesen = (page) => page.evaluate((k) => JSON.parse(localStorage.getItem(k)), KEY);
const klick = (page, re) =>
  page.evaluate((src) => {
    const b = [...document.querySelectorAll('button')].find((x) => new RegExp(src).test(x.textContent || ''));
    b?.click();
    return !!b;
  }, re.source);
const text = (page) => page.evaluate(() => document.body.innerText);

const BASIS = { lang: 'de', lastPlayedDate: heute(), lastRewardClaim: heute(), notifyAsked: true, musicOn: false };

console.log('\nA) Sichern');
const A = await geraet({ ...BASIS, level: 37, coins: 820, totalWins: 36, removeAds: true, bestStars: { 1: 3, 2: 2 } });
check(!!(await A.page.$('.save-row')), 'Einstellungen zeigen „Spielstand-Code"');
await klick(A.page, /^Sichern$/);
await A.page.waitForSelector('.save-code', { timeout: 15000 }).catch(() => {});
const code = (await A.page.$eval('.save-code', (e) => e.textContent).catch(() => '')).trim();
check(/^[A-Z2-9]{3}-[A-Z2-9]{3}-[A-Z2-9]{3}$/.test(code), `Code wird angezeigt (${code})`);
await klick(A.page, /^OK$/);
await sleep(300);
check(/Zuletzt gesichert: /.test(await text(A.page)), 'Zeile „Zuletzt gesichert" erscheint');
await klick(A.page, /^Sichern$/);
await A.page.waitForSelector('.save-code', { timeout: 15000 }).catch(() => {});
const code2 = (await A.page.$eval('.save-code', (e) => e.textContent).catch(() => '')).trim();
check(code2 === code, `erneutes Sichern behält den Code (${code2})`);
await A.ctx.close();

console.log('\nB) Laden auf einem anderen Gerät');
const B = await geraet({ ...BASIS, level: 3, coins: 100, totalWins: 2, removeAds: false });
await klick(B.page, /^Laden$/);
await sleep(300);
await B.page.type('.save-input', 'ZZZ-ZZZ-ZZZ');
await klick(B.page, /Spielstand holen/);
await sleep(1500);
check(/gibt es nicht/.test(await text(B.page)), 'falscher Code → „Diesen Code gibt es nicht"');
check((await lesen(B.page)).level === 3, 'falscher Code ersetzt nichts');
await B.page.$eval('.save-input', (e) => (e.value = ''));
await B.page.click('.save-input', { clickCount: 3 });
await B.page.keyboard.press('Backspace');
await B.page.type('.save-input', code.toLowerCase().replace(/-/g, ' '));
await klick(B.page, /Spielstand holen/);
await B.page.waitForFunction(() => /ersetzen\?/i.test(document.body.innerText), { timeout: 15000 }).catch(() => {});
check(/Level 37 · 820 Münzen/.test(await text(B.page)), 'Rückfrage zeigt, was geladen wird (Level 37 · 820 Münzen)');
await klick(B.page, /^Ersetzen$/);
await sleep(600);
const s = await lesen(B.page);
check(s.level === 37 && s.coins === 820 && s.bestStars?.['2'] === 2, `Spielstand übernommen (Level ${s.level}, ${s.coins} Münzen)`);
check(s.removeAds === false, '„Werbung entfernen" wird nicht übertragen');
await B.ctx.close();

console.log('\nC) Server-Grenzen');
{
  const post = (body) => fetch(`${BASE}/api/save`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body });
  const r = await (await post(JSON.stringify({ data: { level: 5 } }))).json();
  const put = await fetch(`${BASE}/api/save/${r.code}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token: 'falsch', data: { level: 1 } }) });
  check(put.status === 403, `fremdes Token darf nicht überschreiben (${put.status})`);
  const st = [];
  for (let i = 0; i < 6; i++) st.push((await fetch(`${BASE}/api/save/${r.code}`)).status);
  check(st.join() === '200,200,200,200,200,429', `höchstens 5 Abrufe je Sicherung (${st.join(' ')})`);
  check((await post(JSON.stringify({ data: { level: 1, pad: 'x'.repeat(70000) } }))).status === 413, 'zu große Daten → 413');
  check((await post(JSON.stringify({ data: { kein: 'spielstand' } }))).status === 400, 'kein Spielstand → 400');
}

await browser.close();
console.log(fails.length ? `\n❌ ${fails.length} Fehler` : '\n✅ alles grün');
process.exit(fails.length ? 1 : 0);
