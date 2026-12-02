#!/usr/bin/env node
// Schneidet die Rohklänge aus out/audio/roh/ zurecht und legt die fertigen
// Dateien nach src/assets/audio/*.mp3 — DIE liegen im Repo und im Spiel.
//
//   node scripts/klaenge-fertigen.mjs            # alles
//   node scripts/klaenge-fertigen.mjs tap win    # nur diese
//
// Kostet nichts (nur ffmpeg). Die Rohdateien entstehen mit
// scripts/klaenge-erzeugen.mjs (kie.ai, kostet Geld) und liegen NICHT im Repo.
//
// Warum geschnitten wird: Suno liefert für „ein Klick" mehrere Sekunden mit
// zwei, drei Klicks und Pausen. Gebraucht wird genau ein Ereignis. Die Stellen
// unten stammen aus einer Stille-Messung (ffmpeg silencedetect, −38 dB) der
// Rohdateien vom 02.12.2026 — nach einem neuen Erzeugungslauf stimmen sie nicht
// mehr und müssen neu gemessen werden.
//
// Lautstärke: Jeder Klang wird auf denselben Spitzenpegel gebracht; wie laut er
// im Spiel ist, regelt GAIN in src/audio/sound.ts. Die Musik wird dagegen LEISE
// eingebrannt (LUFS unten): iOS lässt die Lautstärke eines <audio>-Elements
// nicht per Skript ändern, dort zählt allein der Pegel der Datei.

import { execFileSync, spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { existsSync, mkdirSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const WURZEL = join(dirname(fileURLToPath(import.meta.url)), '..');
const ROH = join(WURZEL, 'out', 'audio', 'roh');
const ZIEL = join(WURZEL, 'src', 'assets', 'audio');
const FFMPEG = process.env.FFMPEG || (() => { try { const p = require('ffmpeg-static'); if (p && existsSync(p)) return p; } catch { /* unten */ } return 'ffmpeg'; })();

// quelle = Rohdatei, von/bis in Sekunden, aus = Länge der Ausblende.
const KLAENGE = {
  tap: { quelle: 'tap-b', von: 0.07, bis: 0.26, aus: 0.05 },
  button: { quelle: 'button-a', von: 0.07, bis: 0.2, aus: 0.04 },
  match: { quelle: 'match-a', von: 0, bis: 1.3, aus: 0.25 },
  invalid: { quelle: 'invalid-b', von: 0.07, bis: 0.56, aus: 0.1 },
  win: { quelle: 'win-a', von: 0, bis: 4.4, aus: 1.0 },
  start: { quelle: 'start-b', von: 0.1, bis: 3.3, aus: 0.9 },
  coins: { quelle: 'coins-a', von: 0, bis: 1.2, aus: 0.15 },
  star: { quelle: 'star-a', von: 0, bis: 1.4, aus: 0.45 },
  shuffle: { quelle: 'shuffle-a', von: 0, bis: 0.68, aus: 0.08 },
  hint: { quelle: 'hint-b', von: 0, bis: 1.6, aus: 0.5 },
};
// Musik: zwei Minuten genügen als Schleife; Ein- und Ausblende sind eingebrannt,
// der Neustart der Schleife fällt dadurch in eine leise Stelle.
const MUSIK = {
  'musik-menue': { quelle: 'musik-menue-a', von: 0, bis: 120, lufs: -27 },
  'musik-spiel': { quelle: 'musik-spiel-a', von: 0, bis: 120, lufs: -29 },
};

const nur = process.argv.slice(2);
const will = (id) => !nur.length || nur.includes(id);
const ff = (args) => execFileSync(FFMPEG, ['-y', '-hide_banner', '-loglevel', 'error', ...args]);
const spitze = (datei, filter) => {
  const r = spawnSync(FFMPEG, ['-hide_banner', '-i', datei, '-af', `${filter},volumedetect`, '-f', 'null', '-'], { encoding: 'utf8' });
  return Number((r.stderr.match(/max_volume: (-?[\d.]+) dB/) || [])[1] ?? 0);
};

mkdirSync(ZIEL, { recursive: true });
for (const [id, k] of Object.entries(KLAENGE)) {
  if (!will(id)) continue;
  const quelle = join(ROH, `${k.quelle}.mp3`);
  if (!existsSync(quelle)) { console.error(`✗ ${id}: ${k.quelle}.mp3 fehlt in out/audio/roh/`); process.exitCode = 1; continue; }
  const dauer = k.bis - k.von;
  const schnitt = `atrim=${k.von}:${k.bis},asetpts=PTS-STARTPTS,afade=t=in:d=0.004,afade=t=out:st=${(dauer - k.aus).toFixed(3)}:d=${k.aus}`;
  const hub = (-2 - spitze(quelle, schnitt)).toFixed(1); // alle auf −2 dB Spitze
  const ziel = join(ZIEL, `${id}.mp3`);
  ff(['-i', quelle, '-af', `${schnitt},volume=${hub}dB`, '-ac', '1', '-ar', '44100', '-c:a', 'libmp3lame', '-b:a', '96k', ziel]);
  console.log(`✓ src/assets/audio/${id}.mp3 — ${dauer.toFixed(2)} s, ${(statSync(ziel).size / 1024).toFixed(0)} KB (aus ${k.quelle}, ${hub >= 0 ? '+' : ''}${hub} dB)`);
}
for (const [id, m] of Object.entries(MUSIK)) {
  if (!will(id)) continue;
  const quelle = join(ROH, `${m.quelle}.mp3`);
  if (!existsSync(quelle)) { console.error(`✗ ${id}: ${m.quelle}.mp3 fehlt in out/audio/roh/`); process.exitCode = 1; continue; }
  const dauer = m.bis - m.von;
  const ziel = join(ZIEL, `${id}.mp3`);
  ff(['-i', quelle, '-af', `atrim=${m.von}:${m.bis},asetpts=PTS-STARTPTS,loudnorm=I=${m.lufs}:TP=-3:LRA=11,afade=t=in:d=2,afade=t=out:st=${dauer - 5}:d=5`,
    '-ac', '2', '-ar', '44100', '-c:a', 'libmp3lame', '-b:a', '96k', ziel]);
  console.log(`✓ src/assets/audio/${id}.mp3 — ${dauer} s, ${(statSync(ziel).size / 1024).toFixed(0)} KB (aus ${m.quelle}, ${m.lufs} LUFS)`);
}
