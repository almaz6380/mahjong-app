// Prüft die Portal-Fassung für CrazyGames — das FERTIGE Paket (dist-crazygames/),
// nicht den Quelltext. Läuft automatisch am Ende von `npm run build:crazygames`.
//
// Teil 1 (ohne Browser): Größe, Dateizahl, verbotene Adressen, SDK-Einbindung.
// Teil 2 (Chromium): spielt gegen eine Nachbildung des Portal-SDK
//   (scripts/crazygames-sdk-mock.js) und prüft das Verhalten, an dem die
//   Freigabe hängt: direkt ins Spiel, gameplayStart/Stop, Anzeigen nur übers
//   SDK, abgeschaltete Anzeigen im Testlauf („Basic Launch"), Werbeblocker,
//   Ton-Einstellung des Portals, keine Verweise nach draußen.
//
// Es geht nichts ins Netz: Die SDK-Adresse wird abgefangen, jede andere fremde
// Anfrage zählt als Fehler.
//
// Aufruf: npm run build:crazygames   (oder: node scripts/check-crazygames.mjs)
//         NUR_STATISCH=1 überspringt Teil 2 (z. B. ohne Chromium).

import { createServer } from 'node:http'
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join, extname } from 'node:path'

const ROOT = new URL('../', import.meta.url).pathname
// Tageslimit der Shop-Videos direkt aus dem Spielcode lesen (Test bleibt aktuell, wenn es sich ändert).
const SHOP_VIDEOS_PER_DAY = Number(
  readFileSync(join(ROOT, 'src/game/progress.ts'), 'utf8').match(/SHOP_VIDEOS_PER_DAY = (\d+)/)[1],
)
const DIST = join(ROOT, 'dist-crazygames') + '/'
const MOCK = readFileSync(join(ROOT, 'scripts/crazygames-sdk-mock.js'), 'utf8')

let failed = 0
const check = (ok, msg) => {
  console.log(`${ok ? '✓' : '✗'} ${msg}`)
  if (!ok) failed++
}

if (!existsSync(join(DIST, 'index.html'))) {
  console.error('dist-crazygames/ fehlt — vorher `npx vite build --mode crazygames` laufen lassen.')
  process.exit(1)
}

// ---------------------------------------------------------------------------
//  Teil 1: das Paket selbst
// ---------------------------------------------------------------------------
console.log('— Paket —')
const files = []
;(function walk(dir) {
  for (const n of readdirSync(dir)) {
    const p = join(dir, n)
    statSync(p).isDirectory() ? walk(p) : files.push(p)
  }
})(DIST)
const bytes = files.reduce((s, f) => s + statSync(f).size, 0)
const mb = (bytes / 1024 / 1024).toFixed(1)
// Vorgabe: höchstens 50 MB bis zum Spielstart, 20 MB für die Handy-Startseite, 1500 Dateien.
check(bytes <= 20 * 1024 * 1024, `Größe ${mb} MB (Grenze 20 MB für die Handy-Startseite)`)
check(files.length <= 1500, `${files.length} Dateien (Grenze 1500)`)
// Klänge und Musik müssen als Dateien im Paket liegen (10 Klänge + 2 Musikstücke).
const klangdateien = files.filter((f) => /\.mp3$/.test(f))
check(klangdateien.length === 12, `${klangdateien.length} Klangdateien im Paket (erwartet 12)`)

const html = readFileSync(join(DIST, 'index.html'), 'utf8')
check(html.includes('<script src="https://sdk.crazygames.com/crazygames-sdk-v3.js"></script>'), 'SDK des Portals ist eingebunden')
check(html.indexOf('crazygames-sdk-v3.js') < html.indexOf('type="module"'), 'SDK lädt vor dem Spiel')
check(!/(src|href)="\//.test(html), 'nur relative Pfade in index.html')

// Was im Portal nicht vorkommen darf: fremde Werbung, eigene Zählung, Verweise
// auf Stores, die eigene Seite oder andere eigene Apps, Service Worker.
const VERBOTEN = [
  'googlesyndication', 'google-adsense', 'ca-app-pub-', 'cloudflareinsights',
  'apps.apple.com', 'play.google.com', 'almaz6380', 'workers.dev', 'github.io',
  'serviceWorker', 'manifest.webmanifest', 'CdvPurchase',
]
const text = files.filter((f) => /\.(js|html|css)$/.test(f)).map((f) => readFileSync(f, 'utf8')).join('\n')
for (const wort of VERBOTEN) check(!text.includes(wort), `kommt nicht vor: ${wort}`)
for (const datei of ['ads.txt', 'app-ads.txt', 'links.html', 'privacy.html', 'sw.js', '_redirects'])
  check(!existsSync(join(DIST, datei)), `nicht im Paket: ${datei}`)
const fremd = [...new Set(text.match(/https:\/\/[a-z0-9.-]+/gi) || [])].filter(
  (u) => !/sdk\.crazygames\.com|capacitorjs\.com|reactjs\.org/.test(u),
)
check(fremd.length === 0, `keine weiteren fremden Adressen${fremd.length ? ': ' + fremd.join(', ') : ''}`)

// Der normale Build darf vom Portal nichts wissen (falls er gerade daliegt).
const normal = join(ROOT, 'dist/assets')
if (existsSync(normal)) {
  const js = readdirSync(normal).filter((f) => f.endsWith('.js')).map((f) => readFileSync(join(normal, f), 'utf8')).join('\n')
  check(!/crazygames|gameplayStart/i.test(js), 'normaler Build (dist/) enthält keinen Portal-Code')
}

if (process.env.NUR_STATISCH) fertig()

// ---------------------------------------------------------------------------
//  Teil 2: Verhalten im Browser
// ---------------------------------------------------------------------------
const { chromium } = await import('playwright-core')

function findChrome() {
  if (process.env.CHROME) return process.env.CHROME
  const root = process.env.PLAYWRIGHT_BROWSERS_PATH || '/opt/pw-browsers'
  if (existsSync(join(root, 'chromium'))) return join(root, 'chromium')
  if (existsSync(root)) {
    for (const dir of readdirSync(root).filter((d) => d.startsWith('chromium'))) {
      for (const bin of ['chrome-linux/chrome', 'chrome-linux/headless_shell']) {
        const p = join(root, dir, bin)
        if (existsSync(p)) return p
      }
    }
  }
  for (const p of ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser']) if (existsSync(p)) return p
  throw new Error('Kein Chromium gefunden — CHROME=<pfad> setzen oder NUR_STATISCH=1.')
}

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml' }
const server = createServer((req, res) => {
  const path = decodeURIComponent(req.url.split('?')[0])
  const file = join(DIST, path === '/' ? 'index.html' : path)
  if (!file.startsWith(DIST) || !existsSync(file)) return res.writeHead(404).end('not found')
  res.writeHead(200, { 'content-type': TYPES[extname(file)] || 'application/octet-stream' })
  res.end(readFileSync(file))
})
await new Promise((r) => server.listen(0, '127.0.0.1', r))
const BASE = `http://127.0.0.1:${server.address().port}/`
const browser = await chromium.launch({ executablePath: findChrome(), args: process.getuid?.() === 0 ? ['--no-sandbox'] : [] })
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

/**
 * Öffnet das Spiel in einem frischen Browserprofil. cfg → window.__cgConfig.
 * `progress` = Spielstand im Speicher des Portals (Data-Modul),
 * `lokal`    = Spielstand im localStorage (wie in der normalen Web-Fassung).
 */
async function oeffne({ cfg = {}, sdk = 'mock', progress = null, lokal = null, size = [907, 510] } = {}) {
  if (progress) cfg = { ...cfg, data: { 'mahjong.progress.v1': JSON.stringify(progress) } };
  const ctx = await browser.newContext({ viewport: { width: size[0], height: size[1] }, locale: 'en-US' })
  const fremde = []
  await ctx.route('**/*', (route) => {
    const url = route.request().url()
    if (url.startsWith(BASE) || url.startsWith('data:') || url.startsWith('blob:')) return route.continue()
    if (url.startsWith('https://sdk.crazygames.com/')) {
      return sdk === 'mock' ? route.fulfill({ status: 200, contentType: 'text/javascript', body: MOCK }) : route.abort()
    }
    fremde.push(url)
    return route.abort()
  })
  await ctx.addInitScript(
    ({ cfg, lokal }) => {
      window.__cgConfig = cfg
      // Töne zählen: Die Stummschaltung des Portals ist nur so von außen messbar.
      //   __toene  abgespielte Klangdateien (src/audio/sound.ts legt je Klang eine Quelle an)
      //   __synth  Oszillatoren — die darf es nicht mehr geben (Portale lehnen erzeugte Töne ab)
      //   __musik  welche Musikstücke gerade wirklich laufen ('menue' / 'spiel')
      window.__toene = 0
      window.__synth = 0
      window.__musik = []
      const AC = window.AudioContext || window.webkitAudioContext
      if (AC) {
        const quelle = AC.prototype.createBufferSource
        AC.prototype.createBufferSource = function () {
          window.__toene++
          return quelle.call(this)
        }
        const osz = AC.prototype.createOscillator
        AC.prototype.createOscillator = function () {
          window.__synth++
          return osz.call(this)
        }
      }
      const stueck = (el) => (/musik-menue/.test(el.src) ? 'menue' : /musik-spiel/.test(el.src) ? 'spiel' : 'fremd')
      const weg = (el) => (window.__musik = window.__musik.filter((x) => x !== stueck(el)))
      const play = HTMLMediaElement.prototype.play
      HTMLMediaElement.prototype.play = function () {
        const p = play.call(this)
        // Erst zählen, wenn der Browser wirklich abspielt (ohne Berührung lehnt er ab).
        Promise.resolve(p).then(() => !this.paused && !window.__musik.includes(stueck(this)) && window.__musik.push(stueck(this)), () => {})
        return p
      }
      const pause = HTMLMediaElement.prototype.pause
      HTMLMediaElement.prototype.pause = function () {
        weg(this)
        return pause.call(this)
      }
      if (lokal && !localStorage.getItem('CapacitorStorage.mahjong.progress.v1'))
        localStorage.setItem('CapacitorStorage.mahjong.progress.v1', JSON.stringify(lokal))
    },
    { cfg, lokal },
  )
  const page = await ctx.newPage()
  const fehler = []
  page.on('pageerror', (e) => fehler.push(String(e)))
  await page.goto(BASE, { waitUntil: 'load' })
  await page.waitForFunction(() => !document.getElementById('splash'), null, { timeout: 15000 }).catch(() => {})
  await sleep(500)
  return { ctx, page, fremde, fehler, log: () => page.evaluate(() => window.__cg || []) }
}

const clickPair = (page) =>
  page.evaluate(() => {
    const key = (id) => (id || '').replace(/^(flower|season)\d+$/, '$1')
    const seen = new Map()
    for (const t of document.querySelectorAll('.board .tile.free')) {
      const f = key(t.getAttribute('aria-label'))
      if (seen.has(f)) return seen.get(f).click(), t.click(), true
      seen.set(f, t)
    }
    return false
  })

/** Räumt das Brett ab, bis die Sieg-Karte steht. */
async function loese(page) {
  for (let i = 0; i < 400; i++) {
    if (await page.$('.overlay .stars')) return true
    if (!(await clickPair(page))) {
      const half = await page.evaluate(() => {
        const b = [...document.querySelectorAll('.overlay button, .controls button')].find((x) => /shuffle|new/i.test(x.textContent || ''))
        return b ? (b.click(), true) : false
      })
      if (!half) return false
      await sleep(300)
      continue
    }
    await sleep(60)
  }
  return false
}

const knopf = (page, re) =>
  page.evaluate((src) => {
    const b = [...document.querySelectorAll('button')].find((x) => new RegExp(src, 'i').test(x.textContent || ''))
    return b ? (b.click(), true) : false
  }, re.source)
const sichtbar = (page, re) => page.evaluate((src) => new RegExp(src, 'i').test(document.body.innerText), re.source)
const anzahl = (log, e) => log.filter((x) => x === e).length

/** Sieg-Karte → „Next": Infokarte wegtippen, auf das nächste Brett warten. */
async function weiter(page) {
  await knopf(page, /^Next/)
  for (let i = 0; i < 60; i++) {
    await sleep(200)
    if (await page.$('.fact-overlay')) await page.click('.fact-overlay').catch(() => {})
    if (!(await page.$('.overlay .stars')) && !(await page.$('.fact-overlay')) && (await page.$('.board .tile'))) return true
  }
  return false
}

// --- Fall A: neuer Spieler, Anzeigen freigeschaltet („Full Launch") ---------
console.log('\n— A: neuer Spieler, Anzeigen an —')
{
  const s = await oeffne()
  let log = await s.log()
  check(log[0] === 'init', 'SDK wird als Erstes gestartet')
  check(log.includes('loadingStart') && log.includes('loadingStop'), 'Laden gemeldet (loadingStart/Stop)')
  check(!!(await s.page.$('.board .tile')) && !(await s.page.$('.home')), 'neuer Spieler landet direkt im Spiel (0 Klicks)')
  await sleep(1300)
  check(await sichtbar(s.page, /Select the two highlighted tiles/), 'die Einführung erklärt den ersten Zug')
  log = await s.log()
  check(anzahl(log, 'gameplayStart') === 1, 'gameplayStart beim Spielbeginn')

  // Ton: an → Töne; Portal schaltet stumm → keine; wieder an → Töne.
  const tippe = () => s.page.evaluate(() => document.querySelector('.board .tile.free')?.click())
  const toene = () => s.page.evaluate(() => window.__toene)
  const musik = () => s.page.evaluate(() => window.__musik.join(','))
  let vorher = await toene()
  await tippe()
  await sleep(400) // der erste Klang wird erst entpackt
  check((await toene()) > vorher, 'Ton an: Antippen klingt (Klangdatei)')
  // Musik: braucht eine echte Berührung (der Tipp oben war nur ein Skript-Klick).
  await s.page.mouse.click(4, 4)
  await sleep(400)
  check((await musik()) === 'spiel', 'Musik: im Level läuft das Spiel-Stück')
  await s.page.evaluate(() => window.__cgSetMute(true))
  vorher = await toene()
  await tippe()
  await sleep(250)
  check((await toene()) === vorher, 'Portal schaltet stumm: kein Ton mehr')
  check((await musik()) === '', 'Portal schaltet stumm: Musik hält an')
  await s.page.evaluate(() => window.__cgSetMute(false))
  await tippe() // Auswahl wieder aufheben bzw. neu setzen — egal, loese() räumt ab
  await sleep(250)
  check((await musik()) === 'spiel', 'Ton wieder an: Musik läuft weiter')
  // Seite im Hintergrund (anderer Tab): Musik muss schweigen.
  const verstecken = (h) =>
    s.page.evaluate((h) => {
      Object.defineProperty(document, 'hidden', { configurable: true, get: () => h })
      document.dispatchEvent(new Event('visibilitychange'))
    }, h)
  await verstecken(true)
  await sleep(150)
  check((await musik()) === '', 'Seite im Hintergrund: Musik hält an')
  await verstecken(false)
  await sleep(250)
  check((await musik()) === 'spiel', 'Seite wieder vorn: Musik läuft weiter')
  check((await s.page.evaluate(() => window.__synth)) === 0, 'kein einziger im Code erzeugter Ton (Oszillator)')

  check(await loese(s.page), 'Level 1 lässt sich lösen')
  await sleep(1700)
  log = await s.log()
  check(anzahl(log, 'gameplayStop') === 1, 'gameplayStop auf der Sieg-Karte')
  check(await sichtbar(s.page, /Double coins/), 'Sieg-Karte bietet „Münzen verdoppeln" an')
  check(!(await sichtbar(s.page, /Double coins \(free\)/)), '… als Video, nicht als „gratis"')
  await knopf(s.page, /Double coins/)
  await sleep(120)
  check(await s.page.evaluate(() => [...document.body.children].some((e) => e.getAttribute('aria-hidden') === 'true' && getComputedStyle(e).position === 'fixed')), 'während der Anzeige ist das Spiel gesperrt')
  await sleep(700)
  log = await s.log()
  check(log.includes('adFinished:rewarded') && (await sichtbar(s.page, /×2/)), 'belohntes Video → Münzen verdoppelt')
  check(await weiter(s.page), 'weiter zu Level 2')
  log = await s.log()
  check(!log.includes('requestAd:midgame'), 'nach Level 1 noch keine Zwischenanzeige')
  await sleep(1400)
  check(await loese(s.page), 'Level 2 lässt sich lösen')
  await sleep(1300)
  check(await weiter(s.page), 'weiter zu Level 3')
  await sleep(1500)
  log = await s.log()
  check(log.includes('adFinished:midgame'), 'nach Level 2: Zwischenanzeige über das SDK')
  check(!log.some((x) => x.startsWith('VERWORFEN')), 'kein SDK-Aufruf lief in die Drossel')
  check(log.lastIndexOf('gameplayStart') > log.lastIndexOf('gameplayStop'), 'nach der Anzeige läuft das Spiel wieder (gameplayStart)')

  // Menüs: nichts, was das Portal verbietet.
  await s.page.click('.hud .icon-btn')
  await sleep(1500)
  check(!!(await s.page.$('.home')), 'zurück auf der Startseite')
  log = await s.log()
  check(log.lastIndexOf('gameplayStop') > log.lastIndexOf('gameplayStart'), 'Startseite zählt als Pause (gameplayStop)')
  await knopf(s.page, /All games/)
  await sleep(300)
  check(!(await sichtbar(s.page, /Duel\b/)), 'kein Duell in „Alle Spiele"')
  await s.page.mouse.click(5, 5)
  await sleep(300)
  await s.page.click('.home-rbtn[aria-label="Settings"]')
  await sleep(300)
  check(!(await sichtbar(s.page, /WellApps|Privacy policy|Imprint|Notifications/)), 'Einstellungen: keine Querverweise, keine Links nach draußen, kein Mitteilungs-Schalter')
  check(!(await sichtbar(s.page, /Save code/)) && !(await s.page.$('.save-row')), 'Einstellungen: kein Spielstand-Code (das Portal speichert selbst)')
  check(await sichtbar(s.page, /collects no personal data/), 'Einstellungen: kurzer Datenschutz-Hinweis')
  const rad = (sel) =>
    s.page.evaluate((sel) => {
      const el = document.querySelector(sel)
      const ev = new WheelEvent('wheel', { deltaY: 80, bubbles: true, cancelable: true })
      el.dispatchEvent(ev)
      return ev.defaultPrevented
    }, sel)
  check((await rad('.screen-body')) === false, 'Mausrad scrollt Listen im Spiel')
  check((await rad('.hud')) === true, 'Mausrad scrollt sonst nicht die Portalseite mit')
  await knopf(s.page, /^Shop/)
  await sleep(300)
  check(!(await sichtbar(s.page, /€|\$|Remove ads|Restore/)), 'Shop: keine Preise, keine Käufe')
  check(await sichtbar(s.page, /Free coins/), 'Shop: Gratis-Münzen per Video')
  const muenzen = () => s.page.evaluate(() => parseInt(document.querySelector('.menu-stats')?.textContent.replace(/\D/g, '') || '0', 10))
  const davor = await muenzen()
  await knopf(s.page, /Watch video/)
  await sleep(800)
  check((await muenzen()) === davor + 50, 'Shop-Video schreibt 50 Münzen gut')
  // Grenze kommt aus dem Spiel (SHOP_VIDEOS_PER_DAY), damit der Test nicht veraltet.
  for (let i = 1; i < SHOP_VIDEOS_PER_DAY; i++) {
    await knopf(s.page, /Watch video/)
    await sleep(800)
  }
  check(await sichtbar(s.page, /Back tomorrow/), `nach ${SHOP_VIDEOS_PER_DAY} Videos am Tag: „Morgen wieder"`)
  // Spielstand: muss im Speicher des Portals liegen, nicht im Browser nebenher.
  log = await s.log()
  check(log.includes('data.set:mahjong.progress.v1'), 'Spielstand geht ins Data-Modul des Portals')
  check(
    (await s.page.evaluate(() => localStorage.getItem('CapacitorStorage.mahjong.progress.v1'))) === null,
    'kein zweiter Spielstand im localStorage',
  )
  await s.page.reload({ waitUntil: 'load' })
  await s.page.waitForFunction(() => !document.getElementById('splash'), null, { timeout: 15000 }).catch(() => {})
  await sleep(600)
  check(!!(await s.page.$('.home')) && (await sichtbar(s.page, /Level 3/)), 'nach Neuladen ist der Stand noch da (Level 3)')
  check(s.fremde.length === 0, `keine Anfrage an fremde Adressen${s.fremde.length ? ': ' + s.fremde.join(', ') : ''}`)
  check(s.fehler.length === 0, `keine Skriptfehler${s.fehler.length ? ': ' + s.fehler[0] : ''}`)
  await s.ctx.close()
}

// --- Fall B: Testlauf („Basic Launch") — Anzeigen abgeschaltet ----------------
console.log('\n— B: Testlauf, Anzeigen abgeschaltet —')
{
  const s = await oeffne({ cfg: { ads: 'disabled', launchFlow: 'basic' } })
  check(await loese(s.page), 'Level 1 lässt sich lösen')
  await sleep(600)
  check(await sichtbar(s.page, /Double coins \(free\)/), 'Knopf heißt „gratis" — kein Video-Versprechen ohne Video')
  await knopf(s.page, /Double coins/)
  await sleep(400)
  check(await sichtbar(s.page, /×2/), 'Belohnung kommt ohne Video')
  check(await weiter(s.page), 'weiter zu Level 2')
  await sleep(1200)
  check(await loese(s.page), 'Level 2 lässt sich lösen')
  await sleep(1200)
  check(await weiter(s.page), 'weiter zu Level 3 — nichts hängt')
  const log = await s.log()
  check(!log.some((x) => x.startsWith('requestAd')), 'es wird gar keine Anzeige angefragt')
  check(s.fehler.length === 0, 'keine Skriptfehler')
  await s.ctx.close()
}

// --- Fall C: SDK verrät den Testlauf nicht vorab → aus der ersten Antwort lernen
console.log('\n— C: abgeschaltete Anzeigen erst an der Antwort erkannt —')
{
  const s = await oeffne({ cfg: { ads: 'disabled', launchFlow: null } })
  await loese(s.page)
  await sleep(600)
  await knopf(s.page, /Double coins/)
  await sleep(500)
  const log = await s.log()
  check(log.includes('requestAd:rewarded') && (await sichtbar(s.page, /×2/)), 'adsDisabled → Belohnung trotzdem, Knopf nicht wirkungslos')
  await s.ctx.close()
}

// --- Fall D: Werbeblocker -----------------------------------------------------
console.log('\n— D: Werbeblocker —')
{
  const s = await oeffne({ cfg: { ads: 'adblock' } })
  await loese(s.page)
  await sleep(600)
  await knopf(s.page, /Double coins/)
  await sleep(500)
  check(await sichtbar(s.page, /turn off your ad blocker/), 'Hinweis auf den Werbeblocker')
  check(!(await sichtbar(s.page, /×2/)), 'keine Belohnung ohne Anzeige')
  check(await weiter(s.page), 'das Spiel selbst läuft normal weiter')
  await s.ctx.close()
}

// --- Fall E: SDK-Skript lädt nicht / fremde Adresse ----------------------------
console.log('\n— E: SDK nicht erreichbar —')
{
  const s = await oeffne({ sdk: 'blockiert' })
  check(!!(await s.page.$('.board .tile')), 'ohne SDK startet das Spiel trotzdem')
  check(s.fehler.length === 0, 'keine Skriptfehler')
  await s.ctx.close()
  const d = await oeffne({ cfg: { environment: 'disabled' } })
  const log = await d.log()
  check(!!(await d.page.$('.board .tile')) && log.join() === 'init', 'auf fremder Adresse (SDK „disabled"): Spiel läuft, kein weiterer SDK-Aufruf')
  check(d.fehler.length === 0, 'keine Skriptfehler')
  await d.ctx.close()
}

// --- Fall F: wiederkehrender Spieler, Sprache vom Portal -----------------------
console.log('\n— F: wiederkehrender Spieler, Sprache —')
{
  const s = await oeffne({ cfg: { locale: 'de-DE' }, progress: { level: 5, totalWins: 4, coins: 300 } })
  check(!!(await s.page.$('.home')), 'wer schon gespielt hat, sieht die Startseite')
  check(await sichtbar(s.page, /Alle Spiele/), 'Sprache kommt vom Portal (de-DE → Deutsch)')
  let log = await s.log()
  check(!log.includes('gameplayStart'), 'Startseite: noch kein gameplayStart')
  await s.page.mouse.click(4, 4)
  await sleep(400)
  check((await s.page.evaluate(() => window.__musik.join(','))) === 'menue', 'Musik: auf der Startseite läuft das Menü-Stück')
  const klicks = await s.page.evaluate(() => window.__toene)
  await s.page.click('.play-btn')
  await sleep(900)
  log = await s.log()
  check(log.includes('gameplayStart'), 'ein Klick auf „Spielen" → gameplayStart')
  check((await s.page.evaluate(() => window.__toene)) > klicks, 'Knöpfe klicken hörbar')
  check((await s.page.evaluate(() => window.__musik.join(','))) === 'spiel', 'Musik: wechselt im Level auf das Spiel-Stück')
  await s.ctx.close()
  const m = await oeffne({ cfg: { muteAudio: true } })
  const vorher = await m.page.evaluate(() => window.__toene)
  await m.page.evaluate(() => document.querySelector('.board .tile.free')?.click())
  await m.page.mouse.click(4, 4)
  await sleep(400)
  check((await m.page.evaluate(() => window.__toene)) === vorher, 'Portal startet stumm: Spiel bleibt stumm')
  check((await m.page.evaluate(() => window.__musik.join(','))) === '', 'Portal startet stumm: auch keine Musik')
  await m.ctx.close()
}

// --- Fall G: Spielstand, wenn das Data-Modul fehlt oder leer ist ---------------
console.log('\n— G: Spielstand ohne bzw. mit leerem Data-Modul —')
{
  // Data-Modul abgeschaltet (z. B. Formular falsch ausgefüllt): lokal weiterspeichern statt Stand verlieren.
  const s = await oeffne({ cfg: { dataOff: true } })
  check(await loese(s.page), 'Data-Modul abgeschaltet: Spiel läuft')
  await sleep(600)
  check(
    /"totalWins":1/.test((await s.page.evaluate(() => localStorage.getItem('CapacitorStorage.mahjong.progress.v1'))) || ''),
    '… und der Stand wird ersatzweise lokal gespeichert',
  )
  check(s.fehler.length === 0, 'keine Skriptfehler')
  await s.ctx.close()
  // Lokaler Stand vorhanden, Data-Modul leer: einmal hinübertragen.
  const m = await oeffne({ lokal: { level: 9, totalWins: 8, coins: 200 } })
  check(!!(await m.page.$('.home')) && (await sichtbar(m.page, /Level 9/)), 'lokaler Stand wird übernommen (Level 9)')
  const log = await m.log()
  check(log.includes('data.set:mahjong.progress.v1'), '… und ins Data-Modul übertragen')
  await m.ctx.close()
}

await browser.close()
server.close()
fertig()

function fertig() {
  if (failed) {
    console.error(`\n${failed} Prüfung(en) fehlgeschlagen.`)
    process.exit(1)
  }
  console.log('\nAlles in Ordnung: Die Portal-Fassung hält die geprüften Vorgaben von CrazyGames ein.')
  process.exit(0)
}
