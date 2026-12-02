import { Capacitor } from '@capacitor/core';
import tapUrl from '../assets/audio/tap.mp3';
import buttonUrl from '../assets/audio/button.mp3';
import matchUrl from '../assets/audio/match.mp3';
import invalidUrl from '../assets/audio/invalid.mp3';
import winUrl from '../assets/audio/win.mp3';
import startUrl from '../assets/audio/start.mp3';
import coinsUrl from '../assets/audio/coins.mp3';
import starUrl from '../assets/audio/star.mp3';
import shuffleUrl from '../assets/audio/shuffle.mp3';
import hintUrl from '../assets/audio/hint.mp3';
import musikMenueUrl from '../assets/audio/musik-menue.mp3';
import musikSpielUrl from '../assets/audio/musik-spiel.mp3';

// ===========================================================================
//  Ton: Klangdateien + Hintergrundmusik + Haptik.
// ===========================================================================
// Bis 12/2026 kam jeder Ton aus Oszillatoren (WebAudio-Synth, keine Dateien).
// Das klang nach Piepsen, und Spieleportale lehnen es ausdrücklich ab (siehe
// CLAUDE.md, Abschnitt „CrazyGames"). Jetzt:
//
//   Klänge  src/assets/audio/<name>.mp3, einmal geladen, über WebAudio gespielt
//           (kurze Latenz, viele gleichzeitig). Lautstärke je Klang: GAIN.
//   Musik   zwei Stücke (Menü, Spiel) über <audio>-Elemente in Schleife —
//           NICHT über WebAudio: Zwei Minuten Stereo wären entpackt ~40 MB je
//           Stück im Speicher.
//
// Herkunft der Dateien: scripts/klaenge-erzeugen.mjs (kie.ai) und
// scripts/klaenge-fertigen.mjs (Schnitt, Pegel). MP3, weil es als einziges
// Format überall läuft, auch in der iOS-WebView.
//
// ⚠ Die Lautstärke der Musik ist in die DATEI eingebrannt. iOS lässt `volume`
// eines <audio>-Elements nicht per Skript ändern — dort zählt allein der Pegel
// der Datei. Wer die Musik lauter oder leiser will, ändert `lufs` in
// scripts/klaenge-fertigen.mjs, nicht hier.
// ===========================================================================

const KLANG = {
  tap: tapUrl, button: buttonUrl, match: matchUrl, invalid: invalidUrl, win: winUrl,
  start: startUrl, coins: coinsUrl, star: starUrl, shuffle: shuffleUrl, hint: hintUrl,
} as const;
type Klang = keyof typeof KLANG;

// Wie laut jeder Klang im Spiel ist (die Dateien selbst haben alle denselben
// Spitzenpegel). Der Tipp ist bewusst leise: Er kommt bei jedem Stein.
const GAIN: Record<Klang, number> = {
  tap: 0.5, button: 0.3, match: 0.7, invalid: 0.45, win: 0.8,
  start: 0.55, coins: 0.55, star: 0.45, shuffle: 0.6, hint: 0.5,
};

let enabled = true;
export function setSoundEnabled(on: boolean) {
  enabled = on;
  musikAbgleichen();
}

// Vibration getrennt schaltbar: Wer ohne Ton spielt, will oft trotzdem spüren,
// dass der Tipp angekommen ist — und umgekehrt.
let hapticsOn = true;
export function setHapticsEnabled(on: boolean) {
  hapticsOn = on;
}

let ctx: AudioContext | null = null;

// Stummschaltung von außen (Portal-Fassung): die Ton-Einstellung des Portals
// und laufende Anzeigen. Hat Vorrang vor dem Tonschalter im Spiel — der darf
// den Ton nicht wieder einschalten, solange das Portal ihn abgestellt hat.
let forcedMute = false;
export function setForcedMute(on: boolean) {
  forcedMute = on;
  // Lange Klänge (Sieg-Fanfare) sofort abschneiden, nicht in die Anzeige hinein.
  if (on && ctx && ctx.state === 'running') ctx.suspend().catch(() => {});
  musikAbgleichen();
}

function ac(): AudioContext | null {
  if (!enabled || forcedMute) return null;
  try {
    if (!ctx) ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

// --- Klänge ------------------------------------------------------------------
// Die Dateien (zusammen ~180 KB) werden gleich beim Start geholt; entpackt wird
// erst beim ersten Abspielen, denn ein AudioContext vor der ersten Berührung
// löst in jedem Browser eine Warnung aus.
const roh = new Map<Klang, Promise<ArrayBuffer | null>>();
const fertig = new Map<Klang, AudioBuffer>();
const inArbeit = new Map<Klang, Promise<AudioBuffer | null>>();

function holen(name: Klang): Promise<ArrayBuffer | null> {
  let p = roh.get(name);
  if (!p) {
    p = fetch(KLANG[name]).then((r) => (r.ok ? r.arrayBuffer() : null)).catch(() => null);
    roh.set(name, p);
  }
  return p;
}
if (typeof window !== 'undefined' && typeof fetch === 'function') (Object.keys(KLANG) as Klang[]).forEach(holen);

function entpacken(c: AudioContext, name: Klang): Promise<AudioBuffer | null> {
  let p = inArbeit.get(name);
  if (!p) {
    p = holen(name)
      // slice(): decodeAudioData übernimmt den Puffer — ohne Kopie wäre er für
      // einen zweiten Versuch (anderer AudioContext) leer.
      .then((buf) => (buf ? c.decodeAudioData(buf.slice(0)) : null))
      .then((b) => {
        if (b) fertig.set(name, b);
        return b;
      })
      .catch(() => null);
    inArbeit.set(name, p);
  }
  return p;
}

/** Spielt einen Klang; `delay` in Sekunden. Fehlt die Datei, bleibt es still. */
function play(name: Klang, delay = 0, gain = 1) {
  const c = ac();
  if (!c) return;
  const los = (b: AudioBuffer) => {
    // Zwischen Anfrage und Entpacken kann stummgeschaltet worden sein.
    if (!enabled || forcedMute) return;
    const src = c.createBufferSource();
    const g = c.createGain();
    src.buffer = b;
    g.gain.value = GAIN[name] * gain;
    src.connect(g).connect(c.destination);
    src.start(c.currentTime + delay);
  };
  const b = fertig.get(name);
  if (b) los(b);
  else void entpacken(c, name).then((x) => x && los(x));
}

// `self` = false für Züge, die der Computer macht (4-Spieler/Riichi): Der Klang
// gehört dazu, aber das Handy soll nicht bei jedem KI-Abwurf brummen.
export function playTap(self = true) {
  play('tap');
  if (self) haptic('tap');
}
export function playMatch() {
  play('match');
  haptic('match');
}
export function playInvalid() {
  play('invalid');
}
export function playWin() {
  play('win');
  haptic('win');
}
/** Gezupfter Akzent beim Levelstart (der Name stammt aus der Synth-Zeit). */
export function playKoto() {
  play('start');
}
export function playHint() {
  play('hint');
}
export function playShuffle() {
  play('shuffle');
}
export function playCoins(delay = 0) {
  play('coins', delay);
}
/** Glöckchen für einen freigeschalteten Erfolg. */
export function playStar() {
  play('star');
}

// Leiser Klick für Menü-Knöpfe — an EINER Stelle statt in jedem Bildschirm.
// Bewusst eine Liste von Klassen: Spielsteine und Spielfelder sind auch
// <button>, haben aber ihren eigenen Klang (playTap).
const KNOPF =
  '.big-btn, .text-btn, .small-btn, .icon-btn, .play-btn, .side, .home-rbtn, .coin-pill, .game-row, ' +
  '.allgames-btn, .world-chip, .toggle, .set-nav button, .segment button, .fest-banner, .mode-card, ' +
  '.design-pick, .album-claim, .link, .world-toggle, .level-cell';
export function installButtonSound() {
  document.addEventListener(
    'click',
    (e) => {
      const b = (e.target as Element | null)?.closest?.('button');
      if (b && !(b as HTMLButtonElement).disabled && b.matches(KNOPF)) play('button');
    },
    true,
  );
}

// --- Musik -------------------------------------------------------------------
// Zwei Stücke, je nach Bildschirm (App.tsx ruft setMusicScene). Läuft nur, wenn
// Ton UND Musik an sind, nichts von außen stummschaltet und die Seite sichtbar
// ist (im Hintergrund weiterzuspielen wäre ein Fehler — Portale prüfen das).
// Browser erlauben Ton erst nach der ersten Berührung; bis dahin wartet sie.
export type MusikSzene = 'menue' | 'spiel';
const MUSIK: Record<MusikSzene, string> = { menue: musikMenueUrl, spiel: musikSpielUrl };
const spieler: Partial<Record<MusikSzene, HTMLAudioElement>> = {};
let musikAn = false;
let szene: MusikSzene = 'menue';
let beruehrt = false;

export function setMusicEnabled(on: boolean) {
  musikAn = on;
  musikAbgleichen();
}
export function setMusicScene(s: MusikSzene) {
  if (s === szene) return;
  szene = s;
  musikAbgleichen();
}

function musikAbgleichen() {
  if (typeof document === 'undefined') return;
  const soll = musikAn && enabled && !forcedMute && beruehrt && !document.hidden;
  for (const s of Object.keys(MUSIK) as MusikSzene[]) {
    const el = spieler[s];
    if (soll && s === szene) {
      const a = el ?? (spieler[s] = neu(s));
      if (a.paused) a.play().catch(() => {}); // z. B. noch keine Berührung — der nächste Abgleich versucht es wieder
    } else if (el && !el.paused) {
      el.pause();
    }
  }
}
function neu(s: MusikSzene): HTMLAudioElement {
  const a = new Audio(MUSIK[s]);
  a.loop = true;
  a.preload = 'auto';
  return a;
}

if (typeof document !== 'undefined') {
  const ersteBeruehrung = () => {
    beruehrt = true;
    document.removeEventListener('pointerdown', ersteBeruehrung, true);
    document.removeEventListener('keydown', ersteBeruehrung, true);
    musikAbgleichen();
  };
  document.addEventListener('pointerdown', ersteBeruehrung, true);
  document.addEventListener('keydown', ersteBeruehrung, true);
  document.addEventListener('visibilitychange', musikAbgleichen);
}

// --- Haptik ----------------------------------------------------------------
// Nativ über den Taptic Engine / Vibrator (Capacitor), im Web über die
// Vibration-API. **iOS/Safari kennt navigator.vibrate NICHT** — in der Web-App
// auf dem iPhone bleibt es deshalb still; dort gibt es Haptik nur in der
// nativen App. Android vibriert in beiden Fällen (die VIBRATE-Berechtigung
// bringt das Haptics-Plugin über sein eigenes Manifest mit).
type Buzz = 'tap' | 'match' | 'win';
const WEB_PATTERN: Record<Buzz, number | number[]> = {
  tap: 8, // nur ein Tick — es wird sehr oft getippt
  match: 18,
  win: [14, 60, 22],
};

async function haptic(kind: Buzz) {
  if (!hapticsOn) return;
  if (Capacitor.isNativePlatform()) {
    try {
      const { Haptics, ImpactStyle, NotificationType } = await import('@capacitor/haptics');
      if (kind === 'win') await Haptics.notification({ type: NotificationType.Success });
      else await Haptics.impact({ style: kind === 'tap' ? ImpactStyle.Light : ImpactStyle.Medium });
    } catch {
      /* ignore */
    }
    return;
  }
  try {
    if (typeof navigator.vibrate === 'function') navigator.vibrate(WEB_PATTERN[kind]);
  } catch {
    /* ignore */
  }
}
