#!/usr/bin/env node
// Erzeugt die Rohklänge und die Musik des Spiels über fal.ai.
//
//   FAL_KEY=… node scripts/klaenge-erzeugen.mjs            # nur was noch fehlt
//   FAL_KEY=… node scripts/klaenge-erzeugen.mjs --nur tap,win
//   node scripts/klaenge-erzeugen.mjs --kosten             # nur rechnen, nichts erzeugen
//
// ⚠ KOSTET GELD — nur mit Josefs ausdrücklichem Ja (Modell, Anzahl, Kosten
// vorher nennen). Erster Lauf am 02.12.2026: 10 Klänge × 2 Varianten + 2
// Musikstücke à 60 s, zusammen rund 0,36 $.
//
// Warum es das gibt: Bis 12/2026 kam jeder Ton aus Oszillatoren in
// src/audio/sound.ts. Spieleportale nehmen das nicht an („sound synthesized in
// code … is not accepted", Playgama 3.3.2), und es klang auch so.
//
// Ablage: Die Rohdateien landen in out/audio/roh/ (nicht im Repo). Fertig
// geschnitten und ausgewählt werden sie von scripts/klaenge-fertigen.mjs nach
// src/assets/audio/*.mp3 — DIE liegen im Repo, das Spiel braucht fal.ai nicht.
// Ein zweiter Lauf erzeugt andere Klänge als der erste (kein fester Startwert).

import { existsSync, mkdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const WURZEL = join(dirname(fileURLToPath(import.meta.url)), '..');
export const ROH = join(WURZEL, 'out', 'audio', 'roh');
const SFX_MODELL = 'sonilo/v1.1/text-to-sound-effects'; // 0,0018 $ je Sekunde
const MUSIK_MODELL = 'sonilo/v1.1/text-to-music'; //        0,0025 $ je Sekunde und Stück
const VARIANTEN = ['a', 'b'];
const OHNE = 'no music, no voice';

// Kurz und trocken: Die Klänge liegen im Spiel dicht hintereinander (jeder
// Stein ein Tipp), Hall und lange Ausklänge würden zu Brei.
export const KLAENGE = {
  tap: { sek: 1, prompt: `single mahjong tile tapped on a wooden table, short crisp ceramic click, close microphone, dry, no reverb, ${OHNE}` },
  match: { sek: 1.5, prompt: `two mahjong tiles clacking together followed by a soft bright chime, short and clean, ${OHNE}` },
  invalid: { sek: 1, prompt: `soft dull wooden thud, gentle low error knock, short, dry, ${OHNE}` },
  win: { sek: 3.5, prompt: 'short triumphant flourish on guzheng with small bells, bright rising pentatonic phrase, joyful, ends cleanly, no voice' },
  start: { sek: 2.5, prompt: 'gentle koto pluck phrase, four ascending pentatonic notes, calm and clean, no voice' },
  button: { sek: 1, prompt: `soft subtle interface click, light wooden tick, very short, dry, ${OHNE}` },
  coins: { sek: 1.5, prompt: `a handful of small metal coins dropping into a wooden bowl, bright short jingle, ${OHNE}` },
  star: { sek: 1.2, prompt: 'single small bright bell ding with a light sparkle, short and clean, no voice' },
  shuffle: { sek: 2, prompt: `mahjong tiles being shuffled and mixed on a table, rattling ceramic tiles, short, ${OHNE}` },
  hint: { sek: 1.2, prompt: 'soft magical glass chime, two gentle rising notes, short and clean, no voice' },
};

// Ruhig und unaufdringlich: Die Musik läuft unter dem Spiel in Schleife.
export const MUSIK = {
  'musik-menue': { sek: 60, prompt: 'calm traditional Chinese instrumental, slow guzheng melody with soft bamboo flute and gentle pads, peaceful misty mountain temple mood, slow tempo, no drums, no vocals, ambient loop' },
  'musik-spiel': { sek: 60, prompt: 'relaxing ambient puzzle game background music, sparse guzheng notes and soft marimba over a warm pad, very calm and unobtrusive, slow tempo, no drums, no vocals, loopable' },
};

const arg = (n) => {
  const i = process.argv.indexOf(`--${n}`);
  return i === -1 ? null : process.argv[i + 1] ?? '';
};
const nur = arg('nur')?.split(',').filter(Boolean);
const will = (id) => !nur || nur.includes(id);
const da = (p) => existsSync(p) && statSync(p).size > 1000;

const plan = [];
for (const [id, k] of Object.entries(KLAENGE))
  for (const v of VARIANTEN) {
    const ziel = join(ROH, `${id}-${v}.wav`);
    if (will(id) && !da(ziel)) plan.push({ id, ziel, modell: SFX_MODELL, sek: k.sek, usd: k.sek * 0.0018, body: { prompt: k.prompt, duration: k.sek, audio_format: 'wav' } });
  }
for (const [id, k] of Object.entries(MUSIK)) {
  const ziel = join(ROH, `${id}.m4a`);
  if (will(id) && !da(ziel)) plan.push({ id, ziel, modell: MUSIK_MODELL, sek: k.sek, usd: k.sek * 0.0025, body: { prompt: k.prompt, duration: k.sek, num_samples: 1 } });
}

const summe = plan.reduce((a, p) => a + p.usd, 0);
console.log(`${plan.length} Aufrufe, ${plan.reduce((a, p) => a + p.sek, 0).toFixed(1)} s, rund ${summe.toFixed(2)} $`);
if (process.argv.includes('--kosten') || !plan.length) process.exit(0);

const key = process.env.FAL_KEY;
if (!key) {
  console.error('FAL_KEY ist in der Umgebung nicht gesetzt — ohne den Schlüssel geht es nicht.');
  process.exit(1);
}
mkdirSync(ROH, { recursive: true });
let fehler = 0;
for (const p of plan) {
  try {
    const res = await fetch(`https://fal.run/${p.modell}`, {
      method: 'POST',
      headers: { Authorization: `Key ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(p.body),
    });
    if (!res.ok) throw new Error(`fal ${res.status}: ${(await res.text()).slice(0, 300)}`);
    const daten = await res.json();
    const url = daten?.audio?.url ?? daten?.audios?.[0]?.url;
    if (!url) throw new Error(`Antwort ohne Audio-Adresse: ${JSON.stringify(daten).slice(0, 300)}`);
    const bytes = Buffer.from(await (await fetch(url)).arrayBuffer());
    writeFileSync(p.ziel, bytes);
    console.log(`✓ ${p.ziel.replace(WURZEL + '/', '')} (${(bytes.length / 1024).toFixed(0)} KB)`);
  } catch (e) {
    fehler++;
    console.error(`✗ ${p.id}: ${e.message}`);
  }
}
process.exit(fehler ? 1 : 0);
