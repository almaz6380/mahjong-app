// Saison-Feste: datumsbasierte Events mit passenden Figuren-Sets aus dem
// Generator. Während eines Fests zeigt die Startseite ein Banner; der erste
// Fest-Sieg pro Tag bringt einen Münz-Bonus (progress.lastFestival).

import type { GlyphName } from '../ui/Glyph';
import { allFigures, type Figure } from './figures';

export interface Festival {
  id: string;
  titleKey: string; // fest.<id>
  glyph: GlyphName; // Symbol aus src/ui/Glyph.tsx (früher ein Emoji)
  shapePrefix: string; // Grundformen-Filter (figures.shape.startsWith)
  bonus: number;
  from: [number, number]; // [Monat, Tag] inklusive
  to: [number, number];
}

export const FESTIVALS: Festival[] = [
  { id: 'laterne', titleKey: 'fest.laterne', glyph: 'tile:treasure1', shapePrefix: 'laterne', bonus: 50, from: [2, 10], to: [2, 24] },
  { id: 'sakura', titleKey: 'fest.sakura', glyph: 'tile:season1', shapePrefix: 'bluete', bonus: 50, from: [3, 20], to: [4, 10] },
  { id: 'drache', titleKey: 'fest.drache', glyph: 'tile:myth1', shapePrefix: 'drache', bonus: 50, from: [5, 28], to: [6, 10] },
  { id: 'mond', titleKey: 'fest.mond', glyph: 'moon', shapePrefix: 'ring', bonus: 50, from: [9, 15], to: [10, 1] },
  // Seit 1.7.0 für die Lücken im Jahr. Nur vorhandene Grundformen — der
  // Figuren-Generator bleibt unverändert (sonst levelOrder/DUEL_PROTOCOL).
  // Tanabata: Orihime und Hikoboshi treffen sich auf der Elsterbrücke.
  { id: 'tanabata', titleKey: 'fest.tanabata', glyph: 'star', shapePrefix: 'bruecke', bonus: 50, from: [7, 1], to: [8, 31] },
  // Momiji: Ahornblätter im Herbst (Raute als Blattform).
  { id: 'momiji', titleKey: 'fest.momiji', glyph: 'tile:season3', shapePrefix: 'raute', bonus: 50, from: [10, 5], to: [11, 30] },
  // Neujahr (Hatsumōde): der erste Schreinbesuch des Jahres — durchs Torii.
  { id: 'neujahr', titleKey: 'fest.neujahr', glyph: 'tile:season4', shapePrefix: 'tor', bonus: 50, from: [12, 10], to: [1, 20] },
  // Seit 1.14 die letzten Lücken. Wieder nur vorhandene Grundformen (Generator unverändert).
  // Schneefest (Yuki-matsuri): Sechseck als Schneeflocke, schließt an Neujahr an.
  { id: 'schnee', titleKey: 'fest.schnee', glyph: 'snow', shapePrefix: 'sechseck', bonus: 50, from: [1, 21], to: [2, 9] },
  // Karpfenfest (Kodomo no Hi, 5. Mai): Karpfen-Fahnen.
  { id: 'karpfen', titleKey: 'fest.karpfen', glyph: 'fish', shapePrefix: 'fisch', bonus: 50, from: [4, 25], to: [5, 10] },
  // Regenzeit (Tsuyu): Hortensienknospen im Juni.
  { id: 'regen', titleKey: 'fest.regen', glyph: 'rain', shapePrefix: 'knospe', bonus: 50, from: [6, 11], to: [6, 30] },
  // Schildkrötenfest: kurz zwischen Mond- und Ahornfest, die Schildkröte steht für ein langes Leben.
  { id: 'kame', titleKey: 'fest.kame', glyph: 'turtle', shapePrefix: 'schildkroete', bonus: 50, from: [10, 2], to: [10, 4] },
];

const key = (m: number, d: number) => m * 100 + d;

export function activeFestival(date: Date = new Date()): Festival | null {
  const now = key(date.getMonth() + 1, date.getDate());
  return (
    FESTIVALS.find((f) => {
      const a = key(f.from[0], f.from[1]);
      const b = key(f.to[0], f.to[1]);
      return a <= b ? now >= a && now <= b : now >= a || now <= b; // über Jahreswechsel
    }) ?? null
  );
}

// Fest-Figur des Tages: rotiert deterministisch durch die passenden Boards.
export function festivalFigure(fest: Festival, date: Date = new Date()): Figure {
  const figs = allFigures().filter((f) => f.shape.startsWith(fest.shapePrefix));
  const start = new Date(date.getFullYear(), 0, 0);
  const dayOfYear = Math.floor((date.getTime() - start.getTime()) / 86400000);
  return figs[dayOfYear % figs.length] ?? allFigures()[0];
}
