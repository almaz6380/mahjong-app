// Spielstand-Code (seit 1.12) — App-Seite. Server: worker/index.ts, Regeln: src/save/protocol.ts.
//
// „Sichern“ lädt den Spielstand hoch. Beim ersten Mal vergibt der Server einen
// Code und ein geheimes Token; beides merkt sich DIESES Gerät (eigener Schlüssel,
// nicht im Spielstand). Spätere Sicherungen erneuern denselben Code. „Laden“
// holt einen Stand per Code — auf jedem Gerät, auch zwischen iPhone und Android.
//
// Nicht übertragen wird „Werbung entfernen“: Das ist ein Kauf und läuft über
// „Käufe wiederherstellen“ — sonst ließe sich der Kauf per Code verschenken.
import { Preferences } from './storage';
import { serverBase } from '../duel/net';
import { formatSaveCode, normalizeSaveCode, type SaveError } from '../save/protocol';
import type { Progress } from './progress';

const KEY = 'mahjong.saveCode.v1';
const TIMEOUT_MS = 12_000;

interface Merker {
  code: string;
  token: string;
  at: number; // letzte erfolgreiche Sicherung (ms)
}

export async function letzteSicherung(): Promise<{ code: string; at: number } | null> {
  try {
    const v = (await Preferences.get({ key: KEY })).value;
    const m = v ? (JSON.parse(v) as Merker) : null;
    return m?.code ? { code: formatSaveCode(m.code), at: m.at } : null;
  } catch {
    return null;
  }
}

async function anfrage(pfad: string, init?: RequestInit): Promise<{ status: number; body: any } | null> {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), TIMEOUT_MS);
  try {
    const r = await fetch(serverBase() + pfad, {
      ...init,
      signal: ctl.signal,
      headers: { 'Content-Type': 'application/json' },
    });
    let body: any = null;
    try {
      body = await r.json();
    } catch {
      /* leer */
    }
    return { status: r.status, body };
  } catch {
    return null;
  } finally {
    clearTimeout(t);
  }
}

function fehler(status: number, body: any): SaveError {
  const e = body?.error;
  if (e === 'limit' || e === 'big' || e === 'bad' || e === 'forbidden' || e === 'notfound') return e;
  if (status === 413) return 'big';
  return 'net';
}

/** Spielstand hochladen. Liefert den Code (formatiert, z. B. ABC-DEF-GHJ). */
export async function sichern(p: Progress): Promise<{ code: string } | { error: SaveError }> {
  const data: Partial<Progress> = { ...p };
  delete data.removeAds;
  let m: Merker | null = null;
  try {
    const v = (await Preferences.get({ key: KEY })).value;
    m = v ? (JSON.parse(v) as Merker) : null;
  } catch {
    m = null;
  }
  // Schon einmal gesichert: denselben Code erneuern.
  if (m?.code && m.token) {
    const r = await anfrage(`/api/save/${m.code}`, { method: 'PUT', body: JSON.stringify({ token: m.token, data }) });
    if (!r) return { error: 'net' };
    if (r.status === 200) {
      await Preferences.set({ key: KEY, value: JSON.stringify({ ...m, at: Date.now() }) });
      return { code: formatSaveCode(m.code) };
    }
    // Abgelaufen (365 Tage) oder Token passt nicht mehr: neue Sicherung anlegen.
    if (r.status !== 404 && r.status !== 403) return { error: fehler(r.status, r.body) };
  }
  const r = await anfrage('/api/save', { method: 'POST', body: JSON.stringify({ data }) });
  if (!r) return { error: 'net' };
  if (r.status !== 200 || !r.body?.code || !r.body?.token) return { error: fehler(r.status, r.body) };
  await Preferences.set({ key: KEY, value: JSON.stringify({ code: r.body.code, token: r.body.token, at: Date.now() }) });
  return { code: formatSaveCode(r.body.code) };
}

/** Spielstand per Code holen (ersetzt noch nichts — das entscheidet der Spieler danach). */
export async function laden(raw: string): Promise<{ data: Partial<Progress> } | { error: SaveError }> {
  const code = normalizeSaveCode(raw);
  if (!code) return { error: 'notfound' };
  const r = await anfrage(`/api/save/${code}`);
  if (!r) return { error: 'net' };
  if (r.status !== 200 || !r.body?.data) return { error: fehler(r.status, r.body) };
  return { data: r.body.data as Partial<Progress> };
}
