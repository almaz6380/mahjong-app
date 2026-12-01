#!/usr/bin/env node
// Erzeugt alles, was CrazyGames beim Einreichen außer dem Spiel selbst verlangt:
//
//   store/crazygames/cover-landscape-1920x1080.png
//   store/crazygames/cover-portrait-800x1200.png
//   store/crazygames/cover-square-800x800.png
//   out/crazygames/preview-landscape-1920x1080.mp4   (16:9)
//   out/crazygames/preview-portrait-1080x1620.mp4    (2:3)
//   out/crazygames/mahjong-royale-crazygames.zip     (das Spiel zum Hochladen)
//
// Aufruf:  npm run build:crazygames && node scripts/crazygames/media.mjs [cover|video|zip]
//          (ohne Angabe: alle drei)
//
// Vorgaben des Portals (docs.crazygames.com/requirements/game-covers, 30.11.2026):
//   Cover:  nur der Spielname als Text, keine Rahmen, keine Store-Logos.
//   Video:  15–20 s, ohne Ton, keine schwarzen Balken, kein Mauszeiger, kein
//           „Play now", nicht beschleunigt, erstes Bild = das Cover.
//
// Die Cover entstehen aus scripts/crazygames/cover.html (echte Spielsteine),
// die Videos aus echtem Spiel: Die Portal-Fassung läuft in Chromium, ein
// Skript räumt Paare ab, aufgenommen wird über CDP-Screencast (wie
// scripts/reel/record-solitaire.mjs — Playwrights recordVideo wäre matschig).
// Videos und ZIP liegen unter out/ und damit NICHT im Repo.

import { createServer as httpServer } from 'node:http';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { spawn, spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { dirname, extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright-core');
const HIER = dirname(fileURLToPath(import.meta.url));
const WURZEL = join(HIER, '..', '..');
const DIST = join(WURZEL, 'dist-crazygames') + '/';
const COVER_OUT = join(WURZEL, 'store', 'crazygames');
const OUT = join(WURZEL, 'out', 'crazygames');
const TMP = join(OUT, '.tmp');
const FPS = 30;
const was = process.argv[2] || 'alles';

const CHROME = [process.env.CHROMIUM_PFAD, process.env.CHROME, '/opt/pw-browsers/chromium', '/usr/bin/chromium', '/usr/bin/google-chrome',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find((p) => p && existsSync(p));
if (!CHROME) throw new Error('Kein Chromium gefunden — CHROME=<pfad> setzen.');
const FFMPEG = process.env.FFMPEG || (() => {
  try { const p = require('ffmpeg-static'); if (p && existsSync(p)) return p; } catch { /* unten */ }
  return 'ffmpeg';
})();

mkdirSync(COVER_OUT, { recursive: true });
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: CHROME, args: process.getuid?.() === 0 ? ['--no-sandbox'] : [] });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const COVER = {
  quer: ['cover-landscape-1920x1080.png', 1920, 1080],
  hoch: ['cover-portrait-800x1200.png', 800, 1200],
  quadrat: ['cover-square-800x800.png', 800, 800],
};

// ---------------------------------------------------------------------------
//  Cover
// ---------------------------------------------------------------------------
if (was === 'alles' || was === 'cover') {
  const { createServer } = await import('vite');
  const vite = await createServer({ root: WURZEL, logLevel: 'error', server: { port: 0, host: '127.0.0.1' } });
  await vite.listen();
  const port = vite.httpServer.address().port;
  for (const [form, [datei, w, h]] of Object.entries(COVER)) {
    const page = await (await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 })).newPage();
    await page.goto(`http://127.0.0.1:${port}/scripts/crazygames/cover.html?form=${form}`, { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts.ready);
    await sleep(600);
    await page.screenshot({ path: join(COVER_OUT, datei), clip: { x: 0, y: 0, width: w, height: h } });
    await page.context().close();
    console.log(`✓ store/crazygames/${datei}`);
  }
  await vite.close();
}

// ---------------------------------------------------------------------------
//  Videos
// ---------------------------------------------------------------------------
function ffmpeg(args) {
  return new Promise((res, rej) => {
    const p = spawn(FFMPEG, ['-y', ...args], { stdio: ['ignore', 'ignore', 'pipe'] });
    let err = '';
    p.stderr.on('data', (d) => (err += d));
    p.on('close', (c) => (c === 0 ? res() : rej(new Error(err.slice(-1500)))));
  });
}

if (was === 'alles' || was === 'video') {
  if (!existsSync(join(DIST, 'index.html'))) throw new Error('dist-crazygames/ fehlt — erst `npm run build:crazygames`.');
  for (const [d] of Object.values(COVER)) if (!existsSync(join(COVER_OUT, d))) throw new Error(`Cover fehlt (${d}) — erst \`media.mjs cover\`.`);
  const MOCK = readFileSync(join(WURZEL, 'scripts/crazygames-sdk-mock.js'), 'utf8');
  const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png' };
  const server = httpServer((req, res) => {
    const file = join(DIST, decodeURIComponent(req.url.split('?')[0]).replace(/^\/$/, '/index.html'));
    if (!file.startsWith(DIST) || !existsSync(file)) return res.writeHead(404).end();
    res.writeHead(200, { 'content-type': TYPES[extname(file)] || 'application/octet-stream' });
    res.end(readFileSync(file));
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const BASE = `http://127.0.0.1:${server.address().port}/`;

  // Zwei Formate. Aufgenommen wird in halber Größe bei doppelter Pixeldichte:
  // So stehen die Steine groß im Bild (das Video läuft im Portal als kleine
  // Vorschau) und das Ergebnis hat trotzdem volle 1080p.
  const FORMATE = [
    { name: 'preview-landscape-1920x1080.mp4', w: 960, h: 540, cover: COVER.quer[0] },
    { name: 'preview-portrait-1080x1620.mp4', w: 540, h: 810, cover: COVER.hoch[0] },
  ];

  for (const F of FORMATE) {
    rmSync(TMP, { recursive: true, force: true });
    mkdirSync(TMP, { recursive: true });
    const DSF = 2;
    const [PW, PH] = [F.w * DSF, F.h * DSF];

    /** Frisches Profil auf einem bestimmten Level; kein Touch (sonst entfällt das Ausblenden der Steine). */
    async function oeffne(level) {
      const ctx = await browser.newContext({ viewport: { width: F.w, height: F.h }, deviceScaleFactor: DSF, locale: 'en-US' });
      await ctx.route('https://sdk.crazygames.com/**', (r) => r.fulfill({ status: 200, contentType: 'text/javascript', body: MOCK }));
      await ctx.addInitScript((level) => {
        // Der Spielstand liegt in der Portal-Fassung im Data-Modul des SDK (src/game/storage.ts).
        window.__cgConfig = {
          ads: 'ok',
          data: { 'mahjong.progress.v1': JSON.stringify({ level, totalWins: level - 1, coins: 480, lang: 'en', showFacts: false }) },
        };
      }, level);
      const page = await ctx.newPage();
      await page.goto(BASE, { waitUntil: 'load' });
      await page.waitForFunction(() => !document.getElementById('splash'), null, { timeout: 15000 });
      // Erfolgs-Hinweise und Kurzmeldungen gehören nicht ins Vorschauvideo.
      await page.addStyleTag({ content: '.ach-toast, .toast { display: none !important; }' });
      await sleep(3200); // Erfolge, die das gesetzte Level nachträglich auslöst, abklingen lassen
      return { ctx, page };
    }

    /** Nimmt auf, solange `fn` läuft. Rückgabe: Bilder mit Anzeigedauer. */
    async function aufnehmen(page, ctx, tag, fn) {
      const cdp = await ctx.newCDPSession(page);
      const bilder = [];
      cdp.on('Page.screencastFrame', async (f) => {
        const datei = join(TMP, `${tag}-${String(bilder.length).padStart(5, '0')}.jpg`);
        writeFileSync(datei, Buffer.from(f.data, 'base64'));
        bilder.push({ datei, t: f.metadata.timestamp, wand: Date.now() / 1000 });
        await cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {});
      });
      await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 94, maxWidth: PW, maxHeight: PH, everyNthFrame: 1 });
      await sleep(250);
      await fn();
      const ende = Date.now() / 1000;
      await cdp.send('Page.stopScreencast').catch(() => {});
      await sleep(150);
      if (!bilder.length) throw new Error(`${tag}: keine Bilder aufgenommen`);
      // Der Screencast liefert nur bei Bildänderung — das letzte Bild steht bis zum Stopp.
      const zeilen = [];
      bilder.forEach((b, i) => {
        const dauer = i + 1 < bilder.length ? bilder[i + 1].t - b.t : Math.max(1 / FPS, ende - b.wand);
        zeilen.push(`file '${b.datei}'`, `duration ${Math.max(1 / 120, dauer).toFixed(4)}`);
      });
      zeilen.push(`file '${bilder[bilder.length - 1].datei}'`);
      const liste = join(TMP, `${tag}.txt`);
      writeFileSync(liste, zeilen.join('\n'));
      const clip = join(TMP, `${tag}.mp4`);
      await ffmpeg(['-f', 'concat', '-safe', '0', '-i', liste, '-vf', `fps=${FPS},scale=${PW}:${PH}:flags=lanczos`,
        '-c:v', 'libx264', '-preset', 'medium', '-crf', '16', '-pix_fmt', 'yuv420p', '-an', clip]);
      return clip;
    }

    const paar = (page) =>
      page.evaluate(() => {
        const key = (id) => (id || '').replace(/^(flower|season)\d+$/, '$1');
        const seen = new Map();
        for (const t of document.querySelectorAll('.board .tile.free')) {
          const f = key(t.getAttribute('aria-label'));
          if (seen.has(f)) return [seen.get(f), t].map((e) => { const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; });
          seen.set(f, t);
        }
        return null;
      });
    /** Räumt bis zu `max` Paare ab — mit echten Mausklicks, in ruhigem Takt. */
    async function spiele(page, max) {
      for (let i = 0; i < max; i++) {
        if (await page.$('.overlay .stars')) return true;
        const p = await paar(page);
        if (!p) return false;
        await page.mouse.click(p[0][0], p[0][1]);
        await sleep(190);
        await page.mouse.click(p[1][0], p[1][1]);
        await sleep(300);
      }
      return !!(await page.$('.overlay .stars'));
    }

    // Teil 1: ein kleines Brett ganz abräumen, bis zur Sieg-Karte.
    // Liegt einmal kein Paar frei (kommt vor), neues Brett und noch einmal.
    let teil1 = null;
    for (let versuch = 0; versuch < 6 && !teil1; versuch++) {
      const a = await oeffne(7);
      await a.page.click('.play-btn');
      await sleep(1300);
      let sieg = false;
      const clip = await aufnehmen(a.page, a.ctx, `a${versuch}`, async () => {
        sieg = await spiele(a.page, 40);
        if (sieg) await sleep(2300); // Sterne und Münzen einlaufen lassen
      });
      await a.ctx.close();
      if (sieg) teil1 = clip;
    }
    if (!teil1) throw new Error('Kein Brett ließ sich ohne Mischen leer spielen.');

    // Teil 2: ein großes, spätes Brett (Mythen- und Schatz-Steine) — ein paar Züge.
    const b = await oeffne(240);
    await b.page.click('.play-btn');
    await sleep(1300);
    const teil2 = await aufnehmen(b.page, b.ctx, 'b', async () => {
      await spiele(b.page, 6);
      await sleep(200);
    });
    // Teil 3: die Auswahl aller Spielarten.
    await b.page.click('.hud .icon-btn');
    await sleep(900);
    const teil3 = await aufnehmen(b.page, b.ctx, 'c', async () => {
      await b.page.click('.allgames-btn');
      await sleep(1700);
    });
    await b.ctx.close();

    // Erstes Bild = das Cover (kurz stehen lassen), dann die drei Teile.
    const titel = join(TMP, 'titel.mp4');
    await ffmpeg(['-loop', '1', '-t', '0.9', '-i', join(COVER_OUT, F.cover), '-vf', `fps=${FPS},scale=${PW}:${PH}:flags=lanczos`,
      '-c:v', 'libx264', '-preset', 'medium', '-crf', '16', '-pix_fmt', 'yuv420p', '-an', titel]);
    const ziel = join(OUT, F.name);
    await ffmpeg(['-i', titel, '-i', teil1, '-i', teil2, '-i', teil3,
      '-filter_complex', '[0:v][1:v][2:v][3:v]concat=n=4:v=1:a=0[v]', '-map', '[v]',
      '-c:v', 'libx264', '-profile:v', 'high', '-preset', 'slow', '-crf', '19', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-an', ziel]);
    const probe = spawnSync(FFMPEG, ['-i', ziel], { encoding: 'utf8' }).stderr;
    const dauer = (probe.match(/Duration: (\d+):(\d+):([\d.]+)/) || []).slice(1).reduce((s, x) => s * 60 + Number(x), 0);
    const mbGroesse = (statSync(ziel).size / 1024 / 1024).toFixed(1);
    console.log(`${dauer >= 15 && dauer <= 20 ? '✓' : '✗'} out/crazygames/${F.name} — ${dauer.toFixed(1)} s (Vorgabe 15–20), ${mbGroesse} MB`);
    if (dauer < 15 || dauer > 20) process.exitCode = 1;
  }
  rmSync(TMP, { recursive: true, force: true });
  server.close();
}

// ---------------------------------------------------------------------------
//  ZIP zum Hochladen (index.html muss in der obersten Ebene liegen)
// ---------------------------------------------------------------------------
if (was === 'alles' || was === 'zip') {
  if (!existsSync(join(DIST, 'index.html'))) throw new Error('dist-crazygames/ fehlt — erst `npm run build:crazygames`.');
  const ziel = join(OUT, 'mahjong-royale-crazygames.zip');
  rmSync(ziel, { force: true });
  const r = spawnSync('zip', ['-r', '-q', '-X', ziel, '.'], { cwd: DIST, encoding: 'utf8' });
  if (r.status !== 0) throw new Error('zip fehlgeschlagen: ' + (r.stderr || r.error));
  console.log(`✓ out/crazygames/mahjong-royale-crazygames.zip — ${(statSync(ziel).size / 1024 / 1024).toFixed(1)} MB, ${readdirSync(join(DIST, 'assets')).length + 3} Dateien`);
}

await browser.close();
