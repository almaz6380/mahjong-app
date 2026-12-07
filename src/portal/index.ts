// ===========================================================================
//  Portal-Fassung (CrazyGames) — Schalter und Anbindung an das Portal-SDK.
// ===========================================================================
// Gebaut mit `npm run build:crazygames` (vite --mode crazygames → dist-crazygames/).
// Im normalen Web-Build und in den Store-Apps ist IS_PORTAL fest `false`; alles
// hier ist dann toter Code und fällt beim Bündeln weg.
//
// Was das Portal verlangt (docs.crazygames.com/requirements, gelesen 30.11.2026):
//   - keine fremde Werbung, keine eigenen Käufe, keine Store-/Querverweise,
//     kein eigener Vollbildknopf, kein eigener Login
//   - Anzeigen NUR über das SDK (midgame zwischen Runden, rewarded auf Wunsch),
//     Spiel währenddessen angehalten, stumm und nicht bedienbar
//   - gameplayStart/Stop melden, muteAudio des Portals achten
//
// Zwei Stufen: Im „Basic Launch" (Testlauf, 7–21 Tage) sind Anzeigen
// abgeschaltet — jede Anfrage endet mit dem Fehler `adsDisabled`. Ein Knopf
// „Video ansehen", der dann nichts tut, ist ein Ablehnungsgrund. Deshalb gilt
// hier: Sind Anzeigen abgeschaltet, gibt es die Belohnung OHNE Video, und der
// Knopf heißt „Gratis" (rewardIsFree). Schaltet CrazyGames die Anzeigen frei
// („Full Launch"), läuft derselbe Build ohne Änderung mit echten Videos.
//
// ⚠ Die SDK-Methoden drosseln sich selbst (gameplayStart/Stop: 1 s). Darum
// geht der Spielzustand nie direkt hinaus, sondern über `abgleichen()`.
// ===========================================================================

export const IS_PORTAL: boolean = import.meta.env.VITE_PORTAL === 'crazygames';

// WELLapps (wellapps.app, Josefs eigenes Spieleportal): läuft im iframe auf
// g<ID>.wellapps.app mit strenger CSP (`default-src 'self' …`) — keine fremden
// Server, keine nativen Plugins. Anders als IS_PORTAL ein LAUFZEIT-Schalter:
// Hochgeladen wird der normale Web-Build (`npm run build`, dist/), Store-Apps
// und die eigene Web-Fassung bleiben unverändert. Was er abschaltet: Duell und
// Einladungslinks, Spielstand-Code (beides braucht den eigenen Worker), Käufe
// (im Web nur simuliert), Mitteilungs-Schalter, Cloudflare-Zähler, Service
// Worker. Belohnungsvideos gibt es im Web nicht — die Belohnung kommt wie im
// Portal ohne Anzeigen sofort, Knöpfe sagen dann „Abholen" statt „Video ansehen".
export const AUF_WELLAPPS: boolean =
  !IS_PORTAL && typeof location !== 'undefined' && /(^|\.)wellapps\.app$/.test(location.hostname);

export type PortalReward = 'earned' | 'aborted' | 'unavailable';

let sdk: any = null; // window.CrazyGames.SDK, sobald init() durch ist
let adsOff = false; // Anzeigen abgeschaltet (Basic Launch, Kids-Modus)
let lastFail: 'adblock' | null = null;

// --- Stummschaltung --------------------------------------------------------
// Zwei Quellen: die Einstellung des Portals (hat Vorrang vor dem Tonschalter
// im Spiel) und eine laufende Anzeige. sound.ts hängt sich per onPortalMute ein.
let sdkMute = false;
let adMute = false;
let muteCb: (muted: boolean) => void = () => {};
const applyMute = () => muteCb(sdkMute || adMute);
export function onPortalMute(cb: (muted: boolean) => void) {
  muteCb = cb;
  applyMute();
}

// --- „Belohnung gratis"-Zustand für die Oberfläche --------------------------
const freeListeners = new Set<() => void>();
export function rewardIsFree(): boolean {
  return AUF_WELLAPPS || (IS_PORTAL && (adsOff || !sdk));
}
export function subscribeRewardFree(cb: () => void): () => void {
  freeListeners.add(cb);
  return () => {
    freeListeners.delete(cb);
  };
}
function markAdsOff() {
  if (adsOff) return;
  adsOff = true;
  freeListeners.forEach((l) => l());
}

/** Grund des letzten Fehlschlags, falls er eine eigene Meldung braucht. */
export function lastRewardFail(): 'adblock' | null {
  return lastFail;
}

// --- Start -----------------------------------------------------------------
function anbinden(cg: any) {
  if (cg.environment === 'disabled') return; // fremde Adresse: SDK wirft bei jedem Aufruf
  sdk = cg;
  try {
    sdkMute = !!sdk.game.settings?.muteAudio;
    sdk.game.addSettingsChangeListener((s: any) => {
      sdkMute = !!s?.muteAudio;
      applyMute();
    });
  } catch {
    /* ältere SDK-Fassung ohne Einstellungen – egal */
  }
  applyMute();
  try {
    // Nicht dokumentiert, aber vorhanden: Im Testlauf steht hier 'basic'. Damit
    // heißt der Knopf von Anfang an „Gratis" statt erst nach dem ersten Tippen.
    if (sdk.ad?.initInfo?.launchFlow === 'basic') adsOff = true;
  } catch {
    /* dann lernen wir es aus der ersten Anfrage (adsDisabled) */
  }
  freeListeners.forEach((l) => l());
  if (loadingOpen) melde(() => sdk.game.loadingStart());
  abgleichen();
}

// --- Spielstand: Data-Modul des SDK -------------------------------------------
// Gleiche Schnittstelle wie localStorage. Ob es benutzt wird, entscheidet sich
// beim ERSTEN Zugriff und gilt dann für die ganze Sitzung — ein Wechsel mitten
// im Spiel würde zwei Stände erzeugen. Die Probe schreibt und liest einen Wert:
// Hat man im Einreich-Formular nicht „Data Module" gewählt, ist das Modul
// abgeschaltet, und nur so fällt das auf.
interface DataModul {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}
let speicher: DataModul | null | undefined; // undefined = noch nicht entschieden
export function portalData(): DataModul | null {
  if (speicher !== undefined) return speicher;
  speicher = null;
  if (!IS_PORTAL || !sdk) return null;
  try {
    const d = sdk.data;
    d.setItem('mahjong.probe', '1');
    const ok = String(d.getItem('mahjong.probe')) === '1';
    d.removeItem('mahjong.probe');
    if (!ok) throw new Error('Probe nicht zurückgelesen');
    const still = <T>(fn: () => T, sonst: T): T => {
      try {
        return fn();
      } catch (e) {
        console.warn('CrazyGames-Data-Modul:', e);
        return sonst;
      }
    };
    speicher = {
      getItem: (k) => still(() => { const v = d.getItem(k); return v == null ? null : String(v); }, null),
      setItem: (k, v) => still(() => d.setItem(k, v), undefined),
      removeItem: (k) => still(() => d.removeItem(k), undefined),
    };
  } catch (e) {
    console.warn('CrazyGames-Data-Modul nicht nutzbar, Spielstand bleibt lokal:', e);
  }
  return speicher;
}

/**
 * SDK starten. Wartet höchstens `maxMs` — hängt das Portal, läuft das Spiel
 * trotzdem los und bindet sich an, sobald das SDK doch noch antwortet.
 * Die Frist ist großzügig: Beim Start lädt das SDK den Spielstand vor, und der
 * erste Speicherzugriff legt fest, wo in dieser Sitzung gespeichert wird.
 */
export async function initPortal(maxMs = 8000): Promise<void> {
  if (!IS_PORTAL) return;
  const cg = (window as any).CrazyGames?.SDK;
  if (!cg) return; // Skript blockiert oder offline: Spiel läuft ohne Portal-Funktionen
  const fertig = Promise.resolve()
    .then(() => cg.init())
    .then(() => anbinden(cg))
    .catch((e: unknown) => console.warn('CrazyGames-SDK nicht verfügbar:', e));
  await Promise.race([fertig, new Promise((r) => setTimeout(r, maxMs))]);
}

/** Sprache laut Portal (z. B. „en-US"), sonst null. */
export function portalLocale(): string | null {
  try {
    return sdk?.user?.systemInfo?.locale ?? null;
  } catch {
    return null;
  }
}

function melde(fn: () => void) {
  try {
    fn();
  } catch (e) {
    console.warn('CrazyGames-SDK:', e);
  }
}

// --- Laden -----------------------------------------------------------------
let loadingOpen = false;
export function portalLoadingStart() {
  if (!IS_PORTAL || loadingOpen) return;
  loadingOpen = true;
  if (sdk) melde(() => sdk.game.loadingStart());
}
export function portalLoadingStop() {
  if (!IS_PORTAL || !loadingOpen) return;
  loadingOpen = false;
  if (sdk) melde(() => sdk.game.loadingStop());
}

// --- Spielzustand (gameplayStart/Stop) --------------------------------------
// `wanted` = was das Spiel gerade ist; `sent` = was das Portal zuletzt gehört
// hat. Der Abgleich läuft verzögert, damit kurzes Hin und Her (Sieg-Karte →
// nächstes Level) nicht in die 1-Sekunden-Drossel des SDK läuft.
let wanted = false;
let sent = false;
let adBusy = false;
let timer: ReturnType<typeof setTimeout> | null = null;
const lastCall = { start: 0, stop: 0 };
const DROSSEL_MS = 1100;

function abgleichen(delay = 250) {
  if (!sdk) return;
  if (timer) clearTimeout(timer);
  timer = setTimeout(() => {
    timer = null;
    const target = wanted && !adBusy;
    if (target === sent) return;
    const key = target ? 'start' : 'stop';
    const rest = DROSSEL_MS - (Date.now() - lastCall[key]);
    if (rest > 0) return abgleichen(rest);
    sent = target;
    lastCall[key] = Date.now();
    melde(() => (target ? sdk.game.gameplayStart() : sdk.game.gameplayStop()));
  }, delay);
}

/** true = der Spieler spielt gerade; false = Menü, Sieg-Karte, Pause. */
export function setGameplay(on: boolean) {
  if (!IS_PORTAL) return;
  wanted = on;
  abgleichen();
}

/** Seltener Jubel des Portals (Konfetti) — nur für besondere Momente. */
export function portalHappytime() {
  if (!IS_PORTAL || !sdk) return;
  melde(() => sdk.game.happytime());
}

// --- Anzeigen ---------------------------------------------------------------
// Solange eine Anzeige angefragt wird oder läuft, liegt eine Sperrfläche über
// dem Spiel: Das Portal verlangt, dass währenddessen nichts bedienbar ist. Die
// Antwort auf eine Anfrage kommt nicht sofort (Auktionen), ein zweiter Tipp
// auf „Weiter" würde sonst schon das nächste Level starten.
let sperre: HTMLDivElement | null = null;
function sperren(on: boolean) {
  if (on && !sperre) {
    sperre = document.createElement('div');
    sperre.setAttribute('aria-hidden', 'true');
    sperre.style.cssText =
      'position:fixed;inset:0;z-index:99999;background:rgba(6,18,14,.45);cursor:wait;touch-action:none';
    document.body.appendChild(sperre);
  } else if (!on && sperre) {
    sperre.remove();
    sperre = null;
  }
}

interface AdEnde {
  ok: boolean; // Anzeige vollständig gelaufen
  started: boolean;
  code?: string; // adsDisabled | unfilled | adblock | adCooldown | other | timeout
}

const WARTE_AUF_START_MS = 20_000; // keine Antwort → weiter im Spiel
const WARTE_AUF_ENDE_MS = 180_000; // Notbremse, falls das Ende nie gemeldet wird

function requestAd(type: 'midgame' | 'rewarded'): Promise<AdEnde> {
  return new Promise((resolve) => {
    if (!sdk || adBusy) return resolve({ ok: false, started: false, code: 'other' });
    adBusy = true;
    sperren(true);
    abgleichen(0);
    let started = false;
    let done = false;
    let wd = setTimeout(() => ende({ ok: false, started, code: 'timeout' }), WARTE_AUF_START_MS);
    const ende = (r: AdEnde) => {
      if (done) return;
      done = true;
      clearTimeout(wd);
      adBusy = false;
      adMute = false;
      applyMute();
      sperren(false);
      abgleichen();
      resolve(r);
    };
    const callbacks = {
      adStarted: () => {
        started = true;
        // Erst JETZT stumm: Kommt gar keine Anzeige, soll der Ton nicht grundlos aussetzen.
        adMute = true;
        applyMute();
        clearTimeout(wd);
        wd = setTimeout(() => ende({ ok: false, started, code: 'timeout' }), WARTE_AUF_ENDE_MS);
      },
      adFinished: () => ende({ ok: true, started: true }),
      adError: (err: any) => ende({ ok: false, started, code: String(err?.code ?? err ?? 'other') }),
    };
    try {
      Promise.resolve(sdk.ad.requestAd(type, callbacks)).catch(() => ende({ ok: false, started, code: 'other' }));
    } catch {
      ende({ ok: false, started, code: 'other' });
    }
  });
}

/**
 * Anzeige zwischen zwei Runden. Wie oft wirklich eine kommt, entscheidet das
 * Portal (höchstens alle 3 Minuten) — zu frühe Anfragen verwirft es selbst.
 * Rückgabe: true, wenn eine Anzeige lief.
 */
export async function portalMidgame(): Promise<boolean> {
  if (!IS_PORTAL || !sdk || adsOff) return false;
  const r = await requestAd('midgame');
  if (r.code === 'adsDisabled') markAdsOff();
  return r.started;
}

/** Belohntes Video. Ohne SDK oder mit abgeschalteten Anzeigen: gratis. */
export async function portalRewarded(): Promise<PortalReward> {
  lastFail = null;
  if (!sdk || adsOff) return 'earned';
  const r = await requestAd('rewarded');
  if (r.ok) return 'earned';
  if (r.code === 'adsDisabled') {
    markAdsOff();
    return 'earned';
  }
  if (r.code === 'adblock') lastFail = 'adblock';
  return r.started ? 'aborted' : 'unavailable';
}

// --- Bühne: flache Querformat-Rahmen ------------------------------------------
// Das Spiel ist für Hochkant-Handys gebaut; etliche Bildschirme richten sich
// nach der Breite und brauchen dann eine Mindesthöhe. Das Portal zeigt Spiele
// aber in flachen 16:9-Rahmen (kleinster: 821×462). Statt jede der ~25 Ansichten
// einzeln umzubauen, wird dort ALLES gemeinsam verkleinert: #root bekommt eine
// gedachte Größe mit STAGE_MIN_H Höhe und wird per transform auf den Rahmen
// eingepasst. Bei 640 px Höhe passt nachweislich jede Ansicht (Rundgang über
// alle Bildschirme, 30.11.2026).
//
// Zwei Folgen, die man kennen muss:
// - `position: fixed` unterhalb von #root bezieht sich damit auf die Bühne —
//   gewollt, Dialoge decken so weiter den ganzen Rahmen ab.
// - getBoundingClientRect() liefert verkleinerte Maße. Board.tsx rechnet seine
//   Skalierung daraus und teilt deshalb durch stageScale(); wer sonst so misst,
//   muss dasselbe tun (clientWidth/clientHeight sind nicht betroffen).
//
// Nach oben dasselbe Prinzip: Im Vollbild am Rechner (1920×1080) blieben Knöpfe
// und Schrift in Handygröße und wirkten verloren. Ab STAGE_MAX_H Höhe wird die
// Bühne deshalb vergrößert. Hochkant (Handy, Tablet) bleibt unangetastet.
const STAGE_MIN_H = 640;
const STAGE_MAX_H = 800;
let stage = 1;
export function stageScale(): number {
  return stage;
}
function buehneEinpassen() {
  const root = document.getElementById('root');
  if (!root) return;
  const w = window.innerWidth;
  const h = window.innerHeight;
  const quer = w > h;
  stage = !quer ? 1 : h < STAGE_MIN_H ? h / STAGE_MIN_H : h > STAGE_MAX_H ? h / STAGE_MAX_H : 1;
  // Für styles.css: Rahmen ist flach (Startseite rückt dort enger zusammen).
  document.documentElement.classList.toggle('portal-flach', quer && h < 720);
  if (stage === 1) {
    root.style.cssText = '';
  } else {
    root.style.width = `${w / stage}px`;
    root.style.height = `${h / stage}px`;
    root.style.transformOrigin = '0 0';
    root.style.transform = `scale(${stage})`;
  }
}

// --- Seite nicht mitscrollen -------------------------------------------------
// Das Spiel sitzt in einem Rahmen auf der Portalseite. Ohne das hier scrollt
// die ganze Seite mit, sobald das Mausrad oder die Pfeiltasten benutzt werden.
// Listen IM Spiel (Einstellungen, Alle Spiele) sollen aber weiter scrollen.
function kannScrollen(start: EventTarget | null, dy: number): boolean {
  let el = start instanceof Element ? start : null;
  while (el && el !== document.documentElement) {
    const oy = getComputedStyle(el).overflowY;
    if ((oy === 'auto' || oy === 'scroll') && el.scrollHeight > el.clientHeight + 1) {
      if (dy < 0 && el.scrollTop > 0) return true;
      if (dy > 0 && el.scrollTop + el.clientHeight < el.scrollHeight - 1) return true;
    }
    el = el.parentElement;
  }
  return false;
}

export function installPortalGuards() {
  if (!IS_PORTAL) return;
  document.documentElement.classList.add('portal');
  buehneEinpassen();
  window.addEventListener('resize', buehneEinpassen);
  window.addEventListener(
    'wheel',
    (e) => {
      if (!kannScrollen(e.target, e.deltaY)) e.preventDefault();
    },
    { passive: false },
  );
  window.addEventListener('keydown', (e) => {
    const t = e.target as HTMLElement | null;
    if (t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return;
    if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End'].includes(e.key)) e.preventDefault();
    // Leertaste: auf einem Knopf löst sie ihn aus (soll bleiben), sonst scrollt sie die Seite.
    if (e.key === ' ' && !(t && t.tagName === 'BUTTON')) e.preventDefault();
  });
  // Rechtsklick-Menü und Markieren stören im Spiel (Vorgabe des Portals für Tablets).
  document.body.style.userSelect = 'none';
  (document.body.style as any).webkitUserSelect = 'none';
}
