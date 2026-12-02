#!/usr/bin/env node
// Erzeugt die Rohklänge und die Musik des Spiels über kie.ai (Suno).
//
//   KIE_API_KEY=… node scripts/klaenge-erzeugen.mjs               # nur was noch fehlt
//   KIE_API_KEY=… node scripts/klaenge-erzeugen.mjs --nur tap,win
//   node scripts/klaenge-erzeugen.mjs --plan                      # nur zeigen, nichts erzeugen
//
// ⚠ KOSTET GELD — nur mit Josefs ausdrücklichem Ja. Jede Anfrage liefert zwei
// Fassungen zur Auswahl. Was ein Lauf gekostet hat, druckt das Skript am Ende
// (Guthaben vorher/nachher; 1 Credit ≈ 0,005 $).
//
// Warum es das gibt: Bis 12/2026 kam jeder Ton aus Oszillatoren in
// src/audio/sound.ts. Spieleportale nehmen das nicht an („sound synthesized in
// code … is not accepted", Playgama 3.3.2), und es klang auch so.
//
// Warum kie.ai und nicht fal.ai: Der erste Versuch am 02.12.2026 lief über
// fal.ai (sonilo) und scheiterte an „Exhausted balance". Josef: „nimm kie.ai".
// Für reine Klänge gibt es dort Suno „Sounds" (ai-music-api/sounds); das
// Bytedance-Modell Seed Audio verlangt gesprochene Worte und scheidet aus.
//
// Zwei Regeln aus wellapps-social (tools/social/musik-erzeugen.mjs):
//   - KEINE Genre- oder Künstlernamen im Text, nur Instrumente und Stimmung.
//   - NICHT reproduzierbar: Jeder Lauf klingt anders. Was gefällt, wird
//     eingecheckt (src/assets/audio/), der Text hier genügt nicht.
//
// Ablage: Rohdateien nach out/audio/roh/ (nicht im Repo). Geschnitten und
// ausgewählt werden sie von scripts/klaenge-fertigen.mjs.

import { existsSync, mkdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const WURZEL = join(dirname(fileURLToPath(import.meta.url)), '..');
export const ROH = join(WURZEL, 'out', 'audio', 'roh');
const BASIS = 'https://api.kie.ai/api/v1';
// Pflichtfeld bei kie.ai; das Skript fragt den Stand selbst ab, ein Rückruf
// dorthin läuft ins Leere und stört nichts.
const RUECKRUF = 'https://freigabe.almaz6380.workers.dev/';
const OHNE = 'no music, no voice';

// Kurz und trocken: Die Klänge liegen im Spiel dicht hintereinander (jeder
// Stein ein Tipp), Hall und lange Ausklänge würden zu Brei.
export const KLAENGE = {
  tap: `single mahjong tile tapped on a wooden table, short crisp ceramic click, close microphone, dry, no reverb, ${OHNE}`,
  match: `two mahjong tiles clacking together followed by a soft bright chime, short and clean, ${OHNE}`,
  invalid: `soft dull wooden thud, gentle low error knock, short, dry, ${OHNE}`,
  win: 'short triumphant flourish on guzheng with small bells, bright rising pentatonic phrase, joyful, ends cleanly, no voice',
  start: 'gentle koto pluck phrase, four ascending pentatonic notes, calm and clean, no voice',
  button: `soft subtle interface click, light wooden tick, very short, dry, ${OHNE}`,
  coins: `a handful of small metal coins dropping into a wooden bowl, bright short jingle, ${OHNE}`,
  star: 'single small bright bell ding with a light sparkle, short and clean, no voice',
  shuffle: `mahjong tiles being shuffled and mixed on a table, rattling ceramic tiles, short, ${OHNE}`,
  hint: 'soft magical glass chime, two gentle rising notes, short and clean, no voice',
};

// Ruhig und unaufdringlich: Die Musik läuft unter dem Spiel in Schleife.
export const MUSIK = {
  'musik-menue': { titel: 'Jade Temple Morning', stil: 'slow guzheng melody, soft bamboo flute, gentle warm pads, peaceful, misty mountain temple, calm, unhurried, spacious, instrumental' },
  'musik-spiel': { titel: 'Quiet Tiles', stil: 'sparse guzheng notes, soft marimba, warm sustained pad, very calm, unobtrusive, slow, meditative, gentle, instrumental' },
};

const arg = (n) => {
  const i = process.argv.indexOf(`--${n}`);
  return i === -1 ? null : process.argv[i + 1] ?? '';
};
const nur = arg('nur')?.split(',').filter(Boolean);
const will = (id) => !nur || nur.includes(id);
const da = (id) => ['mp3', 'wav', 'm4a'].some((e) => { const p = join(ROH, `${id}-a.${e}`); return existsSync(p) && statSync(p).size > 1000; });

const plan = [
  ...Object.keys(KLAENGE).filter((id) => will(id) && !da(id)).map((id) => ({ id, art: 'klang' })),
  ...Object.keys(MUSIK).filter((id) => will(id) && !da(id)).map((id) => ({ id, art: 'musik' })),
];
console.log(`${plan.length} Anfragen (je zwei Fassungen): ${plan.map((p) => p.id).join(', ') || '—'}`);
if (process.argv.includes('--plan') || !plan.length) process.exit(0);

if (!process.env.KIE_API_KEY) {
  console.error('KIE_API_KEY fehlt — er gehört in die Umgebungsvariablen, nicht ins Repo.');
  process.exit(1);
}
const KOPF = { Authorization: `Bearer ${process.env.KIE_API_KEY}`, 'Content-Type': 'application/json' };
const schlafen = (ms) => new Promise((r) => setTimeout(r, ms));
const guthaben = async () => (await (await fetch(`${BASIS}/chat/credit`, { headers: KOPF })).json().catch(() => ({})))?.data ?? null;
const json = async (res) => res.json().catch(() => ({}));

async function starte(p) {
  const res = p.art === 'klang'
    ? await fetch(`${BASIS}/jobs/createTask`, { method: 'POST', headers: KOPF,
        body: JSON.stringify({ model: 'ai-music-api/sounds', callBackUrl: RUECKRUF, input: { prompt: KLAENGE[p.id], model: 'V6', sound_loop: false } }) })
    : await fetch(`${BASIS}/generate`, { method: 'POST', headers: KOPF,
        body: JSON.stringify({ customMode: true, instrumental: true, model: 'V5', style: MUSIK[p.id].stil, title: MUSIK[p.id].titel, callBackUrl: RUECKRUF }) });
  const d = await json(res);
  if (!res.ok || d.code !== 200 || !d?.data?.taskId) throw new Error(`Start fehlgeschlagen (${res.status}): ${JSON.stringify(d).slice(0, 300)}`);
  return d.data.taskId;
}

async function warte(p, taskId) {
  const pfad = p.art === 'klang' ? `jobs/recordInfo?taskId=${taskId}` : `generate/record-info?taskId=${taskId}`;
  for (let i = 0; i < 90; i++) {
    await schlafen(8000);
    const j = await json(await fetch(`${BASIS}/${pfad}`, { headers: KOPF }));
    const status = String(j?.data?.status ?? j?.data?.state ?? '');
    if (/FAIL|ERROR|SENSITIVE/i.test(status)) throw new Error(`${status}: ${JSON.stringify(j?.data?.errorMessage ?? j?.data?.failMsg ?? j).slice(0, 300)}`);
    const r = j?.data?.response ?? {};
    const clips = (r.sunoData ?? r.data ?? []).filter((s) => s?.audioUrl || s?.audio_url);
    if (/SUCCESS/i.test(status) && clips.length) return clips;
  }
  throw new Error('kein Ergebnis nach 12 Minuten');
}

mkdirSync(ROH, { recursive: true });
const vorher = await guthaben();
let fehler = 0;
for (const p of plan) {
  try {
    const taskId = await starte(p);
    const clips = await warte(p, taskId);
    for (const [i, c] of clips.slice(0, 2).entries()) {
      const url = c.audioUrl ?? c.audio_url;
      const endung = (url.split('?')[0].match(/\.(mp3|wav|m4a)$/i)?.[1] ?? 'mp3').toLowerCase();
      const ziel = join(ROH, `${p.id}-${'ab'[i]}.${endung}`);
      const bytes = Buffer.from(await (await fetch(url)).arrayBuffer());
      writeFileSync(ziel, bytes);
      console.log(`✓ ${ziel.replace(WURZEL + '/', '')} (${(bytes.length / 1024).toFixed(0)} KB, ${c.duration ?? '?'} s)`);
    }
  } catch (e) {
    fehler++;
    console.error(`✗ ${p.id}: ${e.message}`);
  }
}
const nachher = await guthaben();
if (vorher != null && nachher != null) console.log(`\nGuthaben: ${vorher} → ${nachher} Credits (verbraucht ${(vorher - nachher).toFixed(2)} ≈ ${((vorher - nachher) * 0.005).toFixed(2)} $)`);
process.exit(fehler ? 1 : 0);
