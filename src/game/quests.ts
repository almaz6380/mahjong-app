import type { GlyphName } from '../ui/Glyph';

// ===========================================================================
//  Tagesaufgaben (seit 1.9)
// ===========================================================================
// Jeden Tag drei kleine Aufgaben. Die Auswahl hängt NUR am Datum — alle
// Spieler haben am selben Tag dieselben, und sie ändert sich nicht, wenn der
// Spieler im Laufe des Tages aufsteigt. „Paare finden“ ist immer dabei (geht
// in jedem Spiel voran), dazu zwei aus dem übrigen Pool.
//
// Zähler und Abholstatus stehen in `Progress.quests` und gelten nur für den
// Tag in `quests.date`; ein neuer Tag fängt bei null an (`questsFor`).
// Belohnung direkt aufs Konto (wie Level-Siege), NICHT über bonusCoins —
// sonst fräße der Tagesdeckel der Bonus-Spiele die Aufgaben auf.
// ===========================================================================

export type QuestKind = 'pairs' | 'levels' | 'stars3' | 'daily' | 'bonus' | 'replay';

export interface QuestDef {
  kind: QuestKind;
  target: number;
  glyph: GlyphName;
}

export const QUEST_DEFS: Record<QuestKind, QuestDef> = {
  pairs: { kind: 'pairs', target: 40, glyph: 'tile:z6' },
  levels: { kind: 'levels', target: 3, glyph: 'trophy' },
  stars3: { kind: 'stars3', target: 1, glyph: 'star' },
  daily: { kind: 'daily', target: 1, glyph: 'calendar' },
  bonus: { kind: 'bonus', target: 1, glyph: 'dice' },
  replay: { kind: 'replay', target: 1, glyph: 'refresh' },
};

const POOL: QuestKind[] = ['levels', 'stars3', 'daily', 'bonus', 'replay'];

/** Münzen je abgeholter Aufgabe und extra, wenn alle drei abgeholt sind. */
export const QUEST_COINS = 20;
export const QUEST_BONUS = 40;

export interface QuestState {
  date: string; // 'YYYY-M-D' (todayStr), für den counts/claimed gelten
  counts: Partial<Record<QuestKind, number>>;
  claimed: QuestKind[];
  bonus: boolean; // Extra für alle drei schon gutgeschrieben
}

export const EMPTY_QUESTS: QuestState = { date: '', counts: {}, claimed: [], bonus: false };

// Kleiner, fester Hash (FNV-1a) — reproduzierbar, damit Tests und alle Geräte
// am selben Tag dieselben Aufgaben sehen.
function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Die drei Aufgaben des Tages, in Anzeige-Reihenfolge. */
export function questKindsFor(date: string): QuestKind[] {
  const rest = [...POOL];
  let h = hash('quests:' + date);
  const out: QuestKind[] = ['pairs'];
  for (let i = 0; i < 2; i++) {
    const j = h % rest.length;
    out.push(rest.splice(j, 1)[0]);
    h = Math.floor(h / 7) + 13;
  }
  return out;
}

/** Stand für `date` — ein Stand von gestern gilt als leer. */
export function questsFor(state: QuestState | undefined, date: string): QuestState {
  return state && state.date === date ? state : { ...EMPTY_QUESTS, date };
}

/** Zähler erhöhen; nur Aufgaben, die heute dran sind, und höchstens bis zum Ziel. */
export function bumpQuest(state: QuestState | undefined, date: string, kind: QuestKind, n = 1): QuestState {
  const q = questsFor(state, date);
  if (n <= 0 || !questKindsFor(date).includes(kind)) return q;
  const now = q.counts[kind] ?? 0;
  const target = QUEST_DEFS[kind].target;
  if (now >= target) return q;
  return { ...q, counts: { ...q.counts, [kind]: Math.min(target, now + n) } };
}

export function questDone(q: QuestState, kind: QuestKind): boolean {
  return (q.counts[kind] ?? 0) >= QUEST_DEFS[kind].target;
}

/** Wie viele Aufgaben erledigt, aber noch nicht abgeholt sind. */
export function questsClaimable(q: QuestState, date: string): number {
  return questKindsFor(date).filter((k) => questDone(q, k) && !q.claimed.includes(k)).length;
}
