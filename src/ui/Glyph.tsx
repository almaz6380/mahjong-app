// Gezeichnete Symbole statt Emojis.
//
// Bis 12/2026 standen an rund 150 Stellen Emojis (Dialoge, Erfolge, Feste,
// Shop, Anleitung). Sie sehen auf jedem System anders aus (Android, iOS,
// Windows), passen nicht zum Jade-und-Gold-Bild der App — und Spieleportale
// werten „Emoji statt Symbol" als Zeichen eines unfertigen Spiels (siehe
// CLAUDE.md, Abschnitt „CrazyGames").
//
// Zwei Quellen, eine Schnittstelle:
//   - Linien-Symbole aus lucide-react (ISC-Lizenz), erben die Textfarbe
//   - 'tile:<motiv>' zeichnet einen kleinen Spielstein über Tile.tsx — für
//     alles, wofür das Spiel schon ein eigenes Bild hat (Drache, Laterne,
//     Kirschblüte, Ahorn, Kiefer, 中 …). Das ist schöner als jedes Fremdsymbol.
//
// Neues Symbol: in ICONS eintragen (Name frei wählbar), sonst nichts.
import {
  Award, Ban, Bell, CloudRain, Fish, Share2, Turtle, Bot, Calendar, CalendarDays, Castle, CircleCheck, Coins, Compass, Crown, Dices,
  Flame, Flower2, Frown, Gem, Gift, Globe, Handshake, Heart, Landmark, Layers, Lightbulb, Link, Link2,
  Lock, Map as MapIcon, Medal, Moon, Mountain, MountainSnow, Package, PartyPopper, RefreshCw, Rocket, Scroll,
  Shuffle, Snowflake, Sparkle, Sparkles, Star, Sun, Sword, Swords, Target, Timer, TowerControl,
  TriangleAlert, Trophy, Users, Wind, type LucideIcon,
} from 'lucide-react';
import { Tile } from './Tile';

const ICONS = {
  award: Award, noads: Ban, rain: CloudRain, fish: Fish, share: Share2, turtle: Turtle, bell: Bell, bot: Bot, calendar: Calendar, days: CalendarDays, castle: Castle,
  check: CircleCheck, coins: Coins, compass: Compass, crown: Crown, dice: Dices, flame: Flame,
  flower: Flower2, frown: Frown, gem: Gem, gift: Gift, globe: Globe, handshake: Handshake, heart: Heart,
  landmark: Landmark, layers: Layers, bulb: Lightbulb, link: Link, chain: Link2, lock: Lock, map: MapIcon,
  medal: Medal, moon: Moon, mountain: Mountain, snowpeak: MountainSnow, chest: Package, party: PartyPopper,
  refresh: RefreshCw, rocket: Rocket, scroll: Scroll, shuffle: Shuffle, snow: Snowflake, sparkle: Sparkle,
  sparkles: Sparkles, star: Star, sun: Sun, sword: Sword, swords: Swords, target: Target, timer: Timer,
  tower: TowerControl, warn: TriangleAlert, trophy: Trophy, users: Users, wind: Wind,
} satisfies Record<string, LucideIcon>;

export type GlyphName = keyof typeof ICONS | `tile:${string}`;

export function Glyph({ name, size = 22, className }: { name: GlyphName; size?: number; className?: string }) {
  const cls = 'glyph' + (className ? ' ' + className : '');
  if (name.startsWith('tile:')) {
    // Stein im Seitenverhältnis 3:4, Höhe = size.
    return (
      <span className={cls + ' glyph-tile'} style={{ width: Math.round(size * 0.75), height: size }} aria-hidden>
        <Tile face={name.slice(5)} />
      </span>
    );
  }
  const I = ICONS[name as keyof typeof ICONS];
  return <I className={cls} size={size} strokeWidth={2} aria-hidden />;
}
