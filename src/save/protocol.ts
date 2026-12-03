// Spielstand-Code (seit 1.12): gemeinsame Regeln für App und Server (worker/index.ts).
//
// Ablauf: Die App lädt den Spielstand hoch und bekommt einen 9-stelligen Code
// (angezeigt als ABC-DEF-GHJ). Auf einem anderen Gerät holt der Code den Stand
// zurück. Kein Konto, keine persönlichen Daten — nur der Spielstand selbst.
// Das Alphabet ist das des Duell-Codes (ohne 0/O/1/I/L), damit sich nichts
// verwechseln lässt.
import { CODE_ALPHABET } from '../duel/protocol';

export const SAVE_ALPHABET = CODE_ALPHABET;
export const SAVE_LEN = 9;
/** Größter Spielstand in Bytes (ein normaler liegt bei 5–15 KB). */
export const SAVE_MAX_BYTES = 64 * 1024;
/** So oft lässt sich eine Sicherung abrufen — sonst würde ein weitergegebener Code zum Münz-Geschenk für alle. */
export const SAVE_MAX_LOADS = 5;
/** Ohne neue Sicherung verfällt der Code nach so vielen Tagen. */
export const SAVE_TTL_DAYS = 365;

export function normalizeSaveCode(raw: string): string | null {
  const c = raw.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (c.length !== SAVE_LEN) return null;
  for (const ch of c) if (!SAVE_ALPHABET.includes(ch)) return null;
  return c;
}

/** ABCDEFGHJ → ABC-DEF-GHJ */
export function formatSaveCode(code: string): string {
  return code.replace(/(.{3})(?=.)/g, '$1-');
}

export type SaveError = 'notfound' | 'limit' | 'big' | 'bad' | 'forbidden' | 'net';
