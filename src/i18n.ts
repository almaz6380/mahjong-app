// Leichtes i18n. App setzt die Sprache vor dem Rendern der Kinder
// (setLanguage in App.tsx); t() liest synchron. Platzhalter: {name}.
// de/en leben vollständig in D unten; die weiteren Sprachen sind
// Schlüssel→Text-Overrides in src/locales/* mit Fallback auf Englisch.

import es from './locales/es';
import pt from './locales/pt';
import fr from './locales/fr';
import it from './locales/it';
import ja from './locales/ja';
import { FACTS, type Fact } from './game/facts';
import { IS_PORTAL, portalLocale } from './portal';

export type Lang = 'de' | 'en' | 'es' | 'pt' | 'fr' | 'it' | 'ja';
export const LANGS: Lang[] = ['de', 'en', 'es', 'pt', 'fr', 'it', 'ja'];

// Gestalt der Locale-Module: ui = Schlüssel→Text, facts = 34 Texte in
// Original-Reihenfolge, notify = Text der Tages-Erinnerung.
export interface LocalePack {
  ui: Record<string, string>;
  facts: string[];
  notify: { title: string; body: string };
}

const EXTRA: Partial<Record<Lang, LocalePack>> = { es, pt, fr, it, ja };

// Text einer „Wusstest du?"-Karte in der aktiven Sprache (Fallback en).
export function factText(f: Fact): string {
  if (lang === 'de') return f.de;
  if (lang === 'en') return f.en;
  return EXTRA[lang]?.facts[FACTS.indexOf(f)] ?? f.en;
}

// Text der Tages-Erinnerung in einer gegebenen Sprache (Fallback en).
// Seit 1.11 nennt er auch die Tagesaufgaben (3 × 20 + 40 extra = 100 Münzen).
export function notifyText(l: Lang): { title: string; body: string } {
  if (l === 'de') return { title: 'Mahjong Royale', body: 'Deine Tagesaufgaben und die Tages-Challenge warten – heute bis zu 100 Münzen! 🀄' };
  return EXTRA[l]?.notify ?? { title: 'Mahjong Royale', body: 'Your daily quests and daily challenge are waiting – up to 100 coins today! 🀄' };
}

let lang: Lang = 'de';

export function detectLang(): Lang {
  // Portal-Fassung: Das Portal kennt die Sprache des Spielers; erst danach der Browser.
  const portal = IS_PORTAL ? portalLocale() : null;
  const nav = (portal || (typeof navigator !== 'undefined' && navigator.language) || 'de').toLowerCase();
  for (const l of LANGS) if (nav.startsWith(l)) return l;
  return 'en';
}

export function setLanguage(l: Lang) {
  lang = l;
}
export function currentLang(): Lang {
  return lang;
}

type Entry = { de: string; en: string };
const D: Record<string, Entry> = {
  // Allgemein
  'common.ok': { de: 'OK', en: 'OK' },
  'common.cancel': { de: 'Abbrechen', en: 'Cancel' },
  'common.next': { de: 'Weiter', en: 'Continue' },
  'common.toMenu': { de: 'Zum Menü', en: 'Back to menu' },
  'common.active': { de: 'Aktiv', en: 'Active' },
  'common.choose': { de: 'Wählen', en: 'Select' },
  'common.you': { de: 'Du', en: 'You' },

  // Menü
  'menu.subtitle': { de: 'Finde alle Paare und leere das Board.', en: 'Match all pairs and clear the board.' },
  'menu.play': { de: 'Level {n} spielen', en: 'Play level {n}' },
  'menu.resume': { de: 'Fortsetzen · Level {n}', en: 'Resume · Level {n}' },
  'menu.restart': { de: 'Neu starten', en: 'Start over' },
  'menu.daily': { de: 'Tages-Challenge', en: 'Daily challenge' },
  'menu.m4': { de: '4 Spieler · Ostrunde', en: '4 players · East round' },
  'menu.riichi': { de: 'Riichi Mahjong', en: 'Riichi Mahjong' },
  'home.play': { de: 'Spielen', en: 'Play' },
  'home.resume': { de: 'Weiterspielen', en: 'Resume' },
  'home.level': { de: 'Level {n}', en: 'Level {n}' },
  'home.daily': { de: 'Täglich', en: 'Daily' },
  'home.allGames': { de: 'Alle Spiele', en: 'All games' },
  'menu.shop': { de: 'Shop', en: 'Shop' },
  'menu.themes': { de: 'Designs', en: 'Themes' },
  'menu.achievements': { de: 'Erfolge', en: 'Awards' },
  'menu.stats': { de: 'Statistik', en: 'Stats' },
  'menu.settings': { de: 'Optionen', en: 'Settings' },
  'menu.help': { de: 'Hilfe', en: 'Help' },

  // Tages-Belohnung
  'menu.reward': { de: 'Belohnung', en: 'Reward' },
  'daily.title': { de: 'Tägliche Belohnung', en: 'Daily reward' },
  'daily.streak': { de: 'Tag {n} in Folge!', en: 'Day {n} in a row!' },
  'daily.claim': { de: 'Abholen', en: 'Claim' },

  // Solitaire / GameScreen
  'game.level': { de: 'Level {n}', en: 'Level {n}' },
  'level.master': { de: 'Meister-Level {n}', en: 'Master level {n}' },
  'hub.lv': { de: 'Lv {n}', en: 'Lv {n}' },
  'a11y.menu': { de: 'Menü', en: 'Menu' },
  'a11y.back': { de: 'Zurück', en: 'Back' },
  'a11y.sound': { de: 'Sound umschalten', en: 'Toggle sound' },
  'game.daily': { de: 'Tages-Challenge', en: 'Daily challenge' },
  'game.pairs': { de: '{layout} · {n} Paare', en: '{layout} · {n} pairs' },
  'game.new': { de: 'Neu', en: 'New' },
  'game.undo': { de: 'Zurück', en: 'Undo' },
  'game.hint': { de: 'Tipp', en: 'Hint' },
  // Einführung im ersten Level (GameScreen, nur solange noch kein Level gewonnen ist).
  // Bewusst „wähle" statt „tippe/klicke": derselbe Text läuft am Handy und am Rechner.
  'intro.1': { de: 'Wähle die beiden markierten Steine – gleiche Steine verschwinden als Paar.', en: 'Select the two highlighted tiles – matching tiles disappear as a pair.' },
  'intro.2': { de: 'Gut! Abräumen kannst du nur freie Steine: Nichts liegt darauf, und links oder rechts ist Platz.', en: 'Nice! You can only remove free tiles: nothing on top, and the left or right side open.' },
  'intro.3': { de: 'Jetzt du: Finde die Paare selbst. Wenn du festhängst, helfen „Tipp“ und „Mischen“.', en: 'Your turn: find the pairs yourself. Stuck? “Hint” and “Shuffle” will help.' },
  'game.shuffle': { de: 'Mischen', en: 'Shuffle' },
  'game.noMoves': { de: 'Keine Züge mehr', en: 'No moves left' },
  'game.noMovesText': { de: 'Misch die Steine neu, um weiterzuspielen.', en: 'Shuffle the tiles to keep playing.' },
  'game.noShuffleText': {
    de: 'Für die restlichen Steine gibt es keine lösbare Verteilung mehr. Starte das Level mit einem neuen Brett.',
    en: 'The remaining tiles cannot be arranged into a solvable board. Start the level with a fresh board.',
  },
  'game.boosterEmpty': { de: '{b} aufgebraucht', en: 'Out of {b}' },
  'game.refill': { de: 'Hol dir Nachschub:', en: 'Get a refill:' },
  'game.coinsBtn': { de: '{n} Münzen', en: '{n} coins' },
  'game.watchVideo': { de: 'Video ansehen', en: 'Watch video' },
  'buy.how': { de: 'Wie möchtest du bezahlen?', en: 'How do you want to pay?' },
  'game.videoLoading': { de: 'Video wird geladen …', en: 'Loading video …' },
  'game.rewardGranted': { de: '+1 {b} gutgeschrieben', en: '+1 {b} added' },
  'game.rewardAborted': {
    de: 'Video nicht zu Ende gesehen – keine Belohnung.',
    en: 'Video not finished – no reward.',
  },
  'game.rewardUnavailable': {
    de: 'Gerade kein Video verfügbar. Bitte später nochmal.',
    en: 'No video available right now. Please try again later.',
  },
  'game.levelDone': { de: 'Level {n} geschafft!', en: 'Level {n} complete!' },
  'game.levelWord': { de: 'Level', en: 'Level' },
  'game.dailyDone': { de: 'Tages-Challenge geschafft!', en: 'Daily challenge complete!' },
  'game.doubleCoins': { de: 'Münzen verdoppeln', en: 'Double coins' },
  'game.nextLevel': { de: 'Weiter →', en: 'Next →' },

  // Layouts
  'layout.mini': { de: 'Mini', en: 'Mini' },
  'layout.classic': { de: 'Klassisch', en: 'Classic' },
  'layout.pyramid': { de: 'Pyramide', en: 'Pyramid' },
  'layout.turtle': { de: 'Schildkröte', en: 'Turtle' },
  'layout.dailyBoard': { de: 'Tages-Schildkröte', en: 'Daily Turtle' },
  'layout.blitzBoard': { de: 'Blitz-Hügel', en: 'Blitz Hill' },
  'layout.daily': { de: 'Tages-Board', en: 'Daily board' },
  // Grundformen des Figuren-Generators (figures.ts)
  'fig.herz': { de: 'Herz', en: 'Heart' },
  'fig.raute': { de: 'Raute', en: 'Diamond' },
  'fig.ring': { de: 'Ring', en: 'Ring' },
  'fig.sanduhr': { de: 'Sanduhr', en: 'Hourglass' },
  'fig.kreuz': { de: 'Kreuz', en: 'Cross' },
  'fig.halbmond': { de: 'Halbmond', en: 'Crescent' },
  'fig.sechseck': { de: 'Sechseck', en: 'Hexagon' },
  'fig.auge': { de: 'Auge', en: 'Eye' },
  'fig.pfeil': { de: 'Pfeil', en: 'Arrow' },
  'fig.stern4': { de: 'Stern', en: 'Star' },
  'fig.stern5': { de: 'Stern', en: 'Star' },
  'fig.stern6': { de: 'Stern', en: 'Star' },
  'fig.stern8': { de: 'Stern', en: 'Star' },
  'fig.bluete4': { de: 'Blüte', en: 'Blossom' },
  'fig.bluete5': { de: 'Blüte', en: 'Blossom' },
  'fig.bluete6': { de: 'Blüte', en: 'Blossom' },
  'fig.drache': { de: 'Drache', en: 'Dragon' },
  'fig.tor': { de: 'Tor', en: 'Gate' },
  'fig.krone': { de: 'Krone', en: 'Crown' },
  'fig.fisch': { de: 'Koi', en: 'Koi' },
  'fig.krabbe': { de: 'Krabbe', en: 'Crab' },
  'fig.fledermaus': { de: 'Fledermaus', en: 'Bat' },
  'fig.laterne': { de: 'Laterne', en: 'Lantern' },
  'fig.bruecke': { de: 'Brücke', en: 'Bridge' },
  'fig.schmetterling': { de: 'Schmetterling', en: 'Butterfly' },
  'fig.rahmen': { de: 'Rahmen', en: 'Frame' },
  'fig.schildkroete': { de: 'Schildkröte', en: 'Turtle' },
  'fig.knospe': { de: 'Knospe', en: 'Bud' },
  'fig.turm': { de: 'Turm', en: 'Tower' },

  // Zen-Modus
  'menu.zen': { de: 'Zen-Modus', en: 'Zen Mode' },
  'hub.zen.sub': { de: 'Ohne Zeit, ohne Druck', en: 'No timer, no pressure' },
  'zen.title': { de: 'Zen', en: 'Zen' },
  'zen.done': { de: 'Im Gleichgewicht', en: 'In balance' },
  'zen.quote': { de: 'Ein leerer Tisch, ein klarer Geist.', en: 'An empty table, a clear mind.' },
  'zen.next': { de: 'Nächste Figur', en: 'Next figure' },

  // Pagoden-Aufstieg
  'menu.pagoda': { de: 'Pagoden-Aufstieg', en: 'Pagoda Climb' },
  'hub.pagoda.sub': { de: '300 Etagen bis zur Spitze', en: '300 floors to the top' },
  'pagoda.title': { de: 'Pagoden-Aufstieg', en: 'Pagoda Climb' },
  'pagoda.floor': { de: 'Etage', en: 'Floor' },
  'pagoda.progress': { de: 'Etage {n} von {max}', en: 'Floor {n} of {max}' },
  'pagoda.allDone': { de: 'Spitze erreicht!', en: 'Top reached!' },
  'pagoda.cleared': { de: 'Etage {n} geschafft!', en: 'Floor {n} cleared!' },
  'pagoda.top': { de: 'Die Spitze der Pagode!', en: 'The top of the pagoda!' },
  'pagoda.nextFloor': { de: 'Nächste Etage →', en: 'Next floor →' },
  'pagoda.toTower': { de: 'Zum Turm', en: 'To the tower' },

  // Mythen-Album
  'menu.album': { de: 'Mythen-Album', en: 'Myth Album' },
  'hub.album.sub': { de: 'Mythen & Schätze sammeln', en: 'Collect myths & treasures' },
  'album.title': { de: 'Mythen-Album', en: 'Myth Album' },
  'album.progress': { de: '{n} von {max} komplett', en: '{n} of {max} complete' },
  'album.hint': { de: 'Mythen- und Schätze-Steine erscheinen auf großen Boards. Entferne ihre Paare, um das Album zu füllen.', en: 'Myth and treasure tiles appear on large boards. Match their pairs to fill the album.' },
  'album.locked': { de: 'Noch nicht entdeckt …', en: 'Not discovered yet …' },
  'album.pairs': { de: '{n}/{max} Paare', en: '{n}/{max} pairs' },
  'album.myth1': { de: 'Drache 龍', en: 'Dragon 龍' },
  'album.myth1.text': { de: 'Der Drache steht für Kraft, Glück und den Segen des Regens — der König der Symbole.', en: 'The dragon stands for strength, fortune and the blessing of rain — the king of symbols.' },
  'album.myth2': { de: 'Phönix 鳳', en: 'Phoenix 鳳' },
  'album.myth2.text': { de: 'Der Phönix verkörpert Erneuerung und Harmonie — mit dem Drachen ein Glückspaar.', en: 'The phoenix embodies renewal and harmony — a lucky pair with the dragon.' },
  'album.myth3': { de: 'Qilin 麒', en: 'Qilin 麒' },
  'album.myth3.text': { de: 'Das sanfte Qilin kündigt Weisheit und glückliche Ereignisse an.', en: 'The gentle qilin heralds wisdom and joyful events.' },
  'album.myth4': { de: 'Schildkröte 龜', en: 'Turtle 龜' },
  'album.myth4.text': { de: 'Die Schildkröte trägt das Zeichen des langen Lebens und der Beständigkeit.', en: 'The turtle carries the sign of long life and steadiness.' },
  'album.treasure1': { de: 'Laterne', en: 'Lantern' },
  'album.treasure1.text': { de: 'Rote Laternen leuchten zu Festen — Zeichen für Freude und Zusammenkunft.', en: 'Red lanterns glow at festivals — a sign of joy and gathering.' },
  'album.treasure2': { de: 'Fächer', en: 'Fan' },
  'album.treasure2.text': { de: 'Der Fächer wedelt Gutes herbei — sein Schriftzeichen klingt wie „Güte".', en: 'The fan waves in good things — its character sounds like "kindness".' },
  'album.treasure3': { de: 'Glücksmünze', en: 'Lucky Coin' },
  'album.treasure3.text': { de: 'Alte Münzen mit quadratischem Loch stehen für Wohlstand und Fülle.', en: 'Old coins with a square hole stand for wealth and plenty.' },
  'album.treasure4': { de: 'Glücksknoten', en: 'Lucky Knot' },
  'album.treasure4.text': { de: 'Der endlose Knoten hat weder Anfang noch Ende — wie das Glück selbst.', en: 'The endless knot has no beginning and no end — like luck itself.' },

  // Saison-Feste
  'fest.laterne': { de: 'Laternenfest', en: 'Lantern Festival' },
  'fest.sakura': { de: 'Sakura-Saison', en: 'Sakura Season' },
  'fest.drache': { de: 'Drachenfest', en: 'Dragon Festival' },
  'fest.mond': { de: 'Mondfest', en: 'Moon Festival' },
  'fest.sub': { de: 'Fest-Board · heute +{n} Münzen', en: 'Festival board · +{n} coins today' },
  'fest.sub.done': { de: 'Bonus geholt — weiterspielen?', en: 'Bonus claimed — keep playing?' },
  'fest.done': { de: '{fest}: Board geschafft!', en: '{fest}: board cleared!' },
  'fest.bonusUsed': { de: 'Der Tagesbonus ist schon abgeholt.', en: "Today's bonus is already claimed." },

  // Einstellungen
  'set.title': { de: 'Einstellungen', en: 'Settings' },
  'set.sound': { de: 'Sound', en: 'Sound' },
  'set.vibrate': { de: 'Vibration', en: 'Vibration' },
  'set.music': { de: 'Musik', en: 'Music' },
  'set.notify': { de: 'Tägliche Erinnerung', en: 'Daily reminder' },
  // Karte nach dem ersten gewonnenen Level — erst dann fragt die App nach der
  // Mitteilungs-Erlaubnis (1.1.2).
  'remind.title': { de: 'Morgen weiterspielen?', en: 'Play again tomorrow?' },
  'remind.body': { de: 'Eine kurze Erinnerung am Abend – jeden Tag wartet ein neues Brett.', en: 'A short reminder in the evening – a new board is waiting every day.' },
  'remind.yes': { de: 'Ja, erinnern', en: 'Yes, remind me' },
  'remind.later': { de: 'Jetzt nicht', en: 'Not now' },
  'set.facts': { de: 'Infokarten zwischen Runden', en: 'Info cards between rounds' },
  'fact.cat.culture': { de: 'Wusstest du?', en: 'Did you know?' },
  'fact.cat.mind': { de: 'Gut für dich', en: 'Good for you' },
  'fact.cat.tip': { de: 'Tipp', en: 'Tip' },
  'set.ai': { de: 'KI-Stärke (4 Spieler)', en: 'AI strength (4 players)' },
  'set.easy': { de: 'Leicht', en: 'Easy' },
  'set.normal': { de: 'Mittel', en: 'Normal' },
  'set.hard': { de: 'Schwer', en: 'Hard' },
  'set.lang': { de: 'Sprache', en: 'Language' },
  'set.langAuto': { de: 'Auto', en: 'Auto' },
  'set.reset': { de: 'Fortschritt zurücksetzen', en: 'Reset progress' },
  'set.resetBtn': { de: 'Reset', en: 'Reset' },
  'set.resetQ': { de: 'Wirklich zurücksetzen?', en: 'Really reset?' },
  'set.resetText': { de: 'Level, Münzen und alle Erfolge gehen verloren.', en: 'Levels, coins and all awards will be lost.' },
  'set.resetYes': { de: 'Ja, zurücksetzen', en: 'Yes, reset' },
  'set.adConsent': { de: 'Werbe-Einwilligung (DSGVO)', en: 'Ad consent (GDPR)' },
  'set.adConsentBtn': { de: 'Ändern', en: 'Change' },
  // „Mehr von WellApps" (src/ui/WellApps.tsx) — „WellApps" wird nie übersetzt
  'wa.title': { de: 'Mehr von WellApps', en: 'More from WellApps' },
  'wa.wellapps': { de: 'Alle unsere Spiele gratis im Browser', en: 'All our games free in your browser' },
  'wa.fixthemix': { de: 'Farben sortieren in der Saftbar', en: 'Colour sorting at the juice bar' },
  'wa.anigosha': { de: 'Anime-Quiz & Duelle', en: 'Anime quiz & duels' },
  'wa.swaply': { de: 'Schlechte Gewohnheiten tauschen', en: 'Swap bad habits for good ones' },
  'wa.weltgeschichte.name': { de: 'Weltgeschichte', en: 'World History' },
  'wa.weltgeschichte': { de: 'Epochen, Zeitleiste & Quiz', en: 'Eras, timeline & quiz' },
  'wa.watten': { de: 'Kartenspiele mit dem doppeldeutschen Blatt', en: 'Classic Alpine card games' },
  'wa.fullrep': { de: 'Training & Ernährung tracken', en: 'Workout & nutrition tracker' },
  'wa.schach.name': { de: "Schach Universität", en: "Chess University" },
  'wa.batak': { de: "Türkisches Kartenspiel im Kaffeehaus", en: "Turkish card game in the coffee house" },
  'wa.schach': { de: "Schach lernen, Rätsel & Online-Partien", en: "Learn chess, puzzles & online games" },
  'wa.wormattack': { de: "Wurm-Duelle in der Arena", en: "Worm duels in the arena" },
  'wa.loonpop': { de: "Ballon-Abenteuer mit dem Laubgebläse", en: "Balloon adventure with a leaf blower" },
  'wa.calcumeter': { de: "Rechner, Währungen & Einheiten", en: "Calculator, currencies & units" },
  'wa.tagebuch': { de: "Privates Tagebuch mit Zeitkapsel", en: "Private diary with time capsule" },
  'set.legal': { de: 'Rechtliches', en: 'Legal' },
  'set.privacy': { de: 'Datenschutzerklärung', en: 'Privacy policy' },
  'set.imprint': { de: 'Impressum', en: 'Imprint' },
  'set.terms': { de: 'Nutzungsbedingungen', en: 'Terms of use' },
  'bonus.capReached': { de: 'Tageslimit erreicht: Bonus-Spiele bringen höchstens {n} Münzen pro Tag.', en: 'Daily limit reached: bonus games pay at most {n} coins per day.' },

  // Anleitung (Solitaire)
  'howto.title': { de: "So geht's", en: 'How to play' },
  'howto.1': { de: 'Ziel: Räume alle Steine vom Board, indem du gleiche Paare entfernst.', en: 'Goal: clear the board by removing matching pairs.' },
  'howto.2': { de: 'Frei ist ein Stein, wenn nichts darauf liegt und links oder rechts frei ist. Nur freie Steine (hell) sind anklickbar.', en: 'A tile is free when nothing lies on top and its left or right side is open. Only free (bright) tiles can be tapped.' },
  'howto.3': { de: 'Paare: Zwei gleiche Steine. Blumen passen zu allen Blumen, Jahreszeiten zu allen Jahreszeiten.', en: 'Pairs: two identical tiles. Flowers match any flower, seasons match any season.' },
  'howto.4': { de: 'Tipp/Mischen/Zurück sind begrenzte Booster – nachfüllbar mit Münzen oder Video.', en: 'Hint/Shuffle/Undo are limited boosters – refill with coins or a video.' },
  'howto.5': { de: 'Schnell und ohne Hilfen = 3 Sterne und mehr Münzen.', en: 'Fast and without helpers = 3 stars and more coins.' },
  'howto.6': { de: 'Jeden Tag: Tages-Belohnung + eigene Tages-Challenge.', en: 'Every day: daily reward + a special daily challenge.' },

  // Shop
  'shop.title': { de: 'Shop', en: 'Shop' },
  'shop.support': { de: 'Käufe unterstützen die Weiterentwicklung', en: 'Purchases support development' },
  'shop.thanks': { de: 'Danke für deinen Kauf!', en: 'Thanks for your purchase!' },
  'shop.failed': { de: 'Kauf fehlgeschlagen.', en: 'Purchase failed.' },
  'shop.removeAds': { de: 'Werbung entfernen', en: 'Remove ads' },
  'shop.coinsSmall': { de: '500 Münzen', en: '500 coins' },
  'shop.coinsMedium': { de: '1.500 Münzen', en: '1,500 coins' },
  'shop.coinsLarge': { de: '5.000 Münzen', en: '5,000 coins' },
  'shop.restore': { de: 'Frühere Käufe', en: 'Previous purchases' },
  'shop.restoreBtn': { de: 'Wiederherstellen', en: 'Restore' },
  'shop.restored': { de: 'Käufe wiederhergestellt!', en: 'Purchases restored!' },
  'shop.restoreNone': { de: 'Keine früheren Käufe gefunden.', en: 'No previous purchases found.' },

  // Themes
  'theme.classic': { de: 'Klassisch', en: 'Classic' },
  'theme.midnight': { de: 'Mitternacht', en: 'Midnight' },
  'theme.sakura': { de: 'Sakura', en: 'Sakura' },
  'theme.sunset': { de: 'Sonnenuntergang', en: 'Sunset' },
  'theme.jade': { de: 'Jade', en: 'Jade' },
  'theme.lackrot': { de: 'Lack & Gold', en: 'Lacquer & Gold' },
  'theme.seide': { de: 'Seidenpapier', en: 'Silk Paper' },
  'theme.lampion': { de: 'Lampion-Nacht', en: 'Lantern Night' },

  // Erfolge
  'ach.title': { de: 'Erfolge', en: 'Awards' },
  'ach.unlocked': { de: 'Erfolg freigeschaltet', en: 'Award unlocked' },
  'ach.first_win': { de: 'Erster Sieg', en: 'First win' },
  'ach.first_win.d': { de: 'Gewinne dein erstes Level', en: 'Win your first level' },
  'ach.wins_10': { de: 'Aufwärmen', en: 'Warming up' },
  'ach.wins_10.d': { de: 'Gewinne 10 Level', en: 'Win 10 levels' },
  'ach.wins_50': { de: 'Profi', en: 'Pro' },
  'ach.wins_50.d': { de: 'Gewinne 50 Level', en: 'Win 50 levels' },
  'ach.level_10': { de: 'Aufstieg', en: 'Climbing' },
  'ach.level_10.d': { de: 'Erreiche Level 10', en: 'Reach level 10' },
  'ach.level_25': { de: 'Kletterer', en: 'High climber' },
  'ach.level_25.d': { de: 'Erreiche Level 25', en: 'Reach level 25' },
  'ach.three_star': { de: 'Makellos', en: 'Flawless' },
  'ach.three_star.d': { de: 'Hol 3 Sterne in einem Level', en: 'Get 3 stars in a level' },
  'ach.streak_7': { de: 'Treuer Spieler', en: 'Loyal player' },
  'ach.streak_7.d': { de: '7 Tage in Folge', en: '7 days in a row' },
  'ach.level_100': { de: 'Gipfelstürmer', en: 'Summit seeker' },
  'ach.level_100.d': { de: 'Erreiche Level 100', en: 'Reach level 100' },
  'ach.level_500': { de: 'Drachenpfad', en: 'Dragon path' },
  'ach.level_500.d': { de: 'Erreiche Level 500', en: 'Reach level 500' },
  'ach.meister': { de: 'Meister', en: 'Master' },
  'ach.meister.d': { de: 'Schaffe alle 999 Level', en: 'Clear all 999 levels' },
  'ach.duel_win': { de: 'Duellant', en: 'Duelist' },
  'ach.duel_win.d': { de: 'Gewinne ein Duell', en: 'Win a duel' },
  'ach.riichi_win': { de: 'Riichi!', en: 'Riichi!' },
  'ach.riichi_win.d': { de: 'Gewinne eine Riichi-Hand', en: 'Win a riichi hand' },
  'ach.connect_25': { de: 'Verbinder', en: 'Connector' },
  'ach.connect_25.d': { de: 'Erreiche Connect-Level 25', en: 'Reach Connect level 25' },
  'ach.lawine_25': { de: 'Lawinenreiter', en: 'Avalanche rider' },
  'ach.lawine_25.d': { de: 'Erreiche Lawine-Level 25', en: 'Reach Avalanche level 25' },
  'ach.rich': { de: 'Reich', en: 'Rich' },
  'ach.rich.d': { de: 'Besitze 1000 Münzen', en: 'Own 1,000 coins' },

  // Statistik
  'stats.title': { de: 'Statistik', en: 'Statistics' },
  'stats.level': { de: 'Aktuelles Level', en: 'Current level' },
  'stats.wins': { de: 'Gewonnene Level', en: 'Levels won' },
  'stats.threeStars': { de: '3★-Level', en: '3★ levels' },
  'stats.bestTime': { de: 'Bestzeit', en: 'Best time' },
  'stats.dailies': { de: 'Tages-Challenges', en: 'Daily challenges' },
  'stats.streak': { de: 'Aktuelle Serie', en: 'Current streak' },
  'stats.days': { de: '{n} Tage', en: '{n} days' },
  'stats.coins': { de: 'Münzen', en: 'Coins' },
  'stats.m4': { de: '4-Spieler-Modus', en: '4-player mode' },
  'stats.m4Hands': { de: 'Gespielte Hände', en: 'Hands played' },
  'stats.m4Wins': { de: 'Gewonnene Hände', en: 'Hands won' },
  'stats.m4Rate': { de: 'Siegquote', en: 'Win rate' },
  'stats.m4Faan': { de: 'Beste Hand', en: 'Best hand' },
  'stats.solitaire': { de: 'Solitär', en: 'Solitaire' },
  'stats.best': { de: 'Bestwerte', en: 'Best scores' },
  'stats.duelGames': { de: 'Gespielte Duelle', en: 'Duels played' },
  'stats.duelWins': { de: 'Gewonnene Duelle', en: 'Duels won' },
  'stats.faanN': { de: '{n} Faan', en: '{n} faan' },

  // 4-Spieler-Tisch
  'm4.title': { de: 'Ostrunde · Hand {n}', en: 'East round · Hand {n}' },
  'm4.wall': { de: 'Wand: {n}', en: 'Wall: {n}' },
  'm4.dealer': { de: 'Geber', en: 'Dealer' },
  'm4.roundYou': { de: 'Runde {r} · du: {s}', en: 'Round {r} · you: {s}' },
  'm4.discard': { de: 'Abwurf', en: 'Discard' },
  'm4.yourTurn': { de: 'Du bist dran', en: 'Your turn' },
  'm4.draws': { de: '{w} zieht…', en: '{w} draws…' },
  'm4.thinks': { de: '{w} denkt…', en: '{w} is thinking…' },
  'm4.tapDiscard': { de: 'Tippe einen Stein zum Abwerfen', en: 'Tap a tile to discard' },
  'm4.tenpai': { de: 'Bereit – ein Stein fehlt zum Sieg!', en: 'Ready – one tile from winning!' },
  'm4.win': { de: 'Gewinn', en: 'Win' },
  'm4.pass': { de: 'Weiter', en: 'Pass' },
  'm4.whichChow': { de: 'Welche Straße?', en: 'Which run?' },
  'm4.youWin': { de: 'Du gewinnst!', en: 'You win!' },
  'm4.wallEmpty': { de: 'Abbruch (Wand leer)', en: 'Draw (wall empty)' },
  // Riichi: Diese vier standen bis 1.1.0 fest auf Deutsch im Code und tauchten
  // deshalb auch in den englischen Store-Screenshots deutsch auf.
  'riichi.discardHint': { de: 'Zum Abwerfen antippen', en: 'Tap a tile to discard' },
  'riichi.riichiHint': { de: 'Riichi angesagt – Stein antippen', en: 'Riichi declared – tap a tile' },
  'riichi.winTsumo': { de: 'Tsumo – du gewinnst!', en: 'Tsumo – you win!' },
  'riichi.winRon': { de: 'Ron – du gewinnst!', en: 'Ron – you win!' },
  'riichi.points': { de: '{n} Pkt.', en: '{n} pts' },
  'm4.someoneWins': { de: '{w} gewinnt', en: '{w} wins' },
  'm4.matchOver': { de: 'Runde beendet', en: 'Round finished' },
  'm4.east': { de: 'Ost', en: 'East' },
  'm4.south': { de: 'Süd', en: 'South' },
  'm4.west': { de: 'West', en: 'West' },
  'm4.north': { de: 'Nord', en: 'North' },

  // 4-Spieler-Tutorial
  'tut.title': { de: 'So spielst du Mahjong', en: 'How to play Mahjong' },
  'tut.1': { de: 'Ziel: Sammle 4 Sätze + 1 Paar. Ein Satz ist ein Drilling (Pung), Vierling (Kong) oder eine Straße (Chow, z. B. 3-4-5 einer Farbe).', en: 'Goal: collect 4 sets + 1 pair. A set is a triplet (pung), quad (kong) or a run (chow, e.g. 3-4-5 of one suit).' },
  'tut.2': { de: 'Ablauf: Reihum ziehen und einen Stein abwerfen. Wirft ein Gegner etwas Passendes ab, kannst du es beanspruchen (Pung/Kong – Chow nur vom linken Spieler).', en: 'Flow: take turns drawing and discarding. If an opponent discards a tile you need, you can claim it (pung/kong – chow only from the player to your left).' },
  'tut.3': { de: 'Blumen & Jahreszeiten zählen nicht zur Hand – sie geben Bonus und du ziehst nach.', en: 'Flowers & seasons are not part of your hand – they give a bonus and you draw a replacement.' },
  'tut.4': { de: 'Mehr Faan = mehr Punkte: z. B. alle Pungs, eine Farbe, Drachen-Drillinge oder Selbstzug.', en: 'More faan = more points: e.g. all pungs, one suit, dragon triplets or self-draw.' },
  'tut.start': { de: "Los geht's!", en: "Let's go!" },

  // Faan-Muster (scoring4)
  'faan.win': { de: 'Gewinn', en: 'Win' },
  'faan.selfDraw': { de: 'Selbstzug', en: 'Self-draw' },
  'faan.allPungs': { de: 'Alle Pungs', en: 'All pungs' },
  'faan.allChows': { de: 'Alle Chows', en: 'All chows' },
  'faan.fullFlush': { de: 'Farbrein', en: 'Full flush' },
  'faan.halfFlush': { de: 'Halbrein', en: 'Half flush' },
  'faan.dragonPung': { de: 'Drachen-Pung', en: 'Dragon pung' },
  'faan.roundWindPung': { de: 'Rundenwind-Pung', en: 'Round wind pung' },
  'faan.seatWindPung': { de: 'Sitzwind-Pung', en: 'Seat wind pung' },
  'faan.seatFlower': { de: 'Sitz-Blume', en: 'Seat flower' },

  // Modi-Menü + gemeinsame Modus-Strings
  'menu.moreGames': { de: 'Weitere Spiele', en: 'More games' },
  'mode.title': { de: 'Weitere Spiele', en: 'More games' },
  'mode.best': { de: 'Bestwert: {n}', en: 'Best: {n}' },
  'mode.bestLabel': { de: 'Best', en: 'Best' },
  'mode.score': { de: 'Punkte', en: 'Score' },
  'mode.newBest': { de: 'Neuer Bestwert!', en: 'New best!' },
  'mode.gameOver': { de: 'Vorbei', en: 'Game over' },
  // Screenreader-Text für verdeckte Steine. Muss neutral bleiben — hier stand
  // vorher die Motiv-ID und hätte das Versteckte verraten.
  'a11y.hidden': { de: 'Verdeckter Stein', en: 'Face-down tile' },
  // Spezialsteine — kurze Rueckmeldung, sobald einer ausloest.
  'special.shuffle': { de: 'Neu gemischt!', en: 'Reshuffled!' },
  'special.joker': { de: 'Joker! Der zweite nimmt seine Gestalt an.', en: 'Joker! The other one takes its shape.' },
  'special.bomb': { de: 'Bumm! Nachbarn mitgerissen.', en: 'Boom! Neighbours cleared.' },
  'special.time': { de: 'Zeitbonus!', en: 'Time bonus!' },
  'mode.won': { de: 'Geschafft!', en: 'Solved!' },
  'mode.again': { de: 'Nochmal', en: 'Play again' },
  'mode.moves': { de: 'Züge', en: 'Moves' },
  'mode.undo': { de: 'Zurück', en: 'Undo' },
  'mode.hint': { de: 'Tipp', en: 'Hint' },
  'mode.extraMoves': { de: 'Extra-Züge', en: 'Extra moves' },
  'mode.merge': { de: 'Mahjong 2048', en: 'Mahjong 2048' },
  'mode.merge.sub': { de: 'Verschmelzen & wachsen', en: 'Merge & grow' },
  'mode.match3': { de: 'Match-3', en: 'Match-3' },
  'mode.match3.sub': { de: '3 gleiche in einer Reihe', en: 'Line up 3 alike' },
  'mode.tilematch': { de: 'Tile Match', en: 'Tile Match' },
  'mode.tilematch.sub': { de: 'Finde 3 gleiche Steine', en: 'Find 3 matching tiles' },
  'mode.blitz': { de: 'Zeit-Blitz', en: 'Time Attack' },
  'mode.blitz.sub': { de: 'So viele Paare wie möglich', en: 'As many pairs as you can' },
  'mode.dimensions': { de: 'Dimensions 3D', en: 'Dimensions 3D' },
  'mode.dimensions.sub': { de: 'Drehbarer 3D-Steinturm', en: 'Rotatable 3D tile tower' },
  'mode.memory': { de: 'Paare', en: 'Pairs' },
  'mode.memory.sub': { de: 'Gedächtnis-Spiel', en: 'Memory game' },
  'mode.sudoku': { de: 'Sudoku', en: 'Sudoku' },
  'mode.sudoku.sub': { de: 'Mit Kreis-Steinen', en: 'With circle tiles' },

  // Merge (2048)
  'merge.swipe': { de: 'Wische, um Steine zu verschmelzen', en: 'Swipe to merge tiles' },

  // Memory
  'memory.size': { de: 'Größe', en: 'Size' },

  // Match-3
  'match3.goal': { de: 'Ziel: {n} in {m} Zügen', en: 'Goal: {n} in {m} moves' },
  'match3.left': { de: 'Züge übrig: {n}', en: 'Moves left: {n}' },

  // Sudoku
  'sudoku.pick': { de: 'Zelle wählen, dann Stein tippen', en: 'Pick a cell, then a tile' },

  // Mahjong Connect
  'menu.connect': { de: 'Mahjong Connect', en: 'Mahjong Connect' },
  'menu.lawine': { de: 'Lawine', en: 'Avalanche' },
  'connect.title': { de: 'Mahjong Connect', en: 'Mahjong Connect' },
  'connect.level': { de: 'Level {n}', en: 'Level {n}' },
  'connect.cleared': { de: 'Brett geschafft!', en: 'Board cleared!' },
  'connect.next': { de: 'Weiter', en: 'Continue' },
  'connect.hint': { de: 'Tipp', en: 'Hint' },
  'connect.shuffle': { de: 'Mischen', en: 'Shuffle' },
  'connect.reshuffled': { de: 'Kein Zug – neu gemischt', en: 'No move – reshuffled' },

  // Tile Match
  'tm.level': { de: 'Level {n}', en: 'Level {n}' },
  'tm.undo': { de: 'Zurück', en: 'Undo' },
  'tm.shuffle': { de: 'Mischen', en: 'Shuffle' },
  'tm.cleared': { de: 'Brett geschafft!', en: 'Board cleared!' },
  'tm.next': { de: 'Weiter', en: 'Continue' },
  'tm.full': { de: 'Ablage voll', en: 'Tray full' },
  'tm.fullText': { de: 'Die Ablage ist voll. Mach 3 Slots frei oder starte neu.', en: 'The tray is full. Free 3 slots or start over.' },
  'tm.free3': { de: '3 Slots frei machen', en: 'Free 3 slots' },

  // Zeit-Blitz
  'blitz.title': { de: 'Zeit-Blitz', en: 'Time Attack' },
  'blitz.score': { de: '{n} Paare', en: '{n} pairs' },
  'blitz.boards': { de: 'Bretter: {n}', en: 'Boards: {n}' },
  'blitz.over': { de: 'Zeit abgelaufen!', en: 'Time up!' },

  // Mahjong Dimensions
  'dim.level': { de: 'Level {n}', en: 'Level {n}' },
  'dim.hint': { de: 'Tipp', en: 'Hint' },
  'dim.shuffle': { de: 'Mischen', en: 'Shuffle' },
  'dim.cleared': { de: 'Turm geschafft!', en: 'Tower cleared!' },

  // Event des Tages
  'event.title': { de: 'Event des Tages', en: 'Daily event' },
  'event.sub': { de: '{game} spielen → +{n} Münzen', en: 'Play {game} → +{n} coins' },

  // Stein-Designs (Skins)
  'menu.design': { de: 'Design', en: 'Design' },
  'design.title': { de: 'Design', en: 'Design' },
  'design.bg': { de: 'Hintergrund', en: 'Background' },
  'design.tiles': { de: 'Stein-Design', en: 'Tile design' },
  'skin.ivory': { de: 'Elfenbein', en: 'Ivory' },
  'skin.sakura': { de: 'Sakura', en: 'Sakura' },
  'skin.minimal': { de: 'Modern', en: 'Modern' },
  'skin.neon': { de: 'Neon-Nacht', en: 'Neon night' },
  'skin.contrast': { de: 'Hoher Kontrast', en: 'High contrast' },

  // Spiele-Hub
  'hub.solitaire': { de: 'Solitaire', en: 'Solitaire' },
  'hub.solitaire.sub': { de: 'Der Klassiker · Level {n}', en: 'The classic · level {n}' },
  'hub.resume': { de: 'Fortsetzen · Level {n}', en: 'Resume · level {n}' },
  'hub.daily': { de: 'Tages-Challenge', en: 'Daily challenge' },
  'hub.daily.sub': { de: 'Jeden Tag neu', en: 'New every day' },
  'hub.connect.sub': { de: 'Gleiche Steine verbinden', en: 'Connect matching tiles' },
  'hub.lawine.sub': { de: 'Paare räumen, Steine rutschen nach', en: 'Clear pairs, tiles slide down' },
  'hub.m4.sub': { de: '1 gegen 3 KI', en: 'You vs 3 AI' },
  'hub.riichi.sub': { de: 'Japanisch · Riichi/Dora', en: 'Japanese · riichi/dora' },
  'hub.more': { de: 'Mehr Spiele', en: 'More games' },
  'hub.more.sub': { de: '2048 · Paare · Sudoku', en: '2048 · pairs · sudoku' },
  'hub.duel.sub': { de: 'Gegen Freunde · Solitaire & Riichi', en: 'Play friends · solitaire & riichi' },

  // Duell
  'duel.title': { de: 'Duell', en: 'Duel' },
  'duel.riichiTitle': { de: 'Riichi-Duell', en: 'Riichi duel' },
  'duel.gameSolitaire': { de: 'Solitaire-Rennen', en: 'Solitaire race' },
  'duel.gameRiichi': { de: 'Riichi 1 gegen 1', en: 'Riichi 1 vs 1' },
  'duel.rulesSolitaire': {
    de: 'Ihr bekommt beide dasselbe Brett. Wer zuerst alle Steine räumt, gewinnt. Tipp und Mischen sind gratis, sperren aber 5 Sekunden. Nach 10 Minuten gewinnt, wer weniger Steine übrig hat.',
    en: 'You both get the same board. Whoever clears it first wins. Hint and shuffle are free but lock you out for 5 seconds. After 10 minutes, fewer tiles left wins.',
  },
  'duel.rulesRiichi': {
    de: 'Ihr sitzt euch gegenüber, die KI spielt die anderen beiden Plätze. 4 Hände, Start mit 25.000 Punkten — wer am Ende mehr hat, gewinnt. 15 Sekunden pro Zug.',
    en: 'You sit across from each other, the AI plays the other two seats. 4 hands, 25,000 starting points — more points at the end wins. 15 seconds per move.',
  },
  'duel.invite': { de: 'Freund einladen', en: 'Invite a friend' },
  'duel.enterCode': { de: 'Code eingeben', en: 'Enter code' },
  'duel.enterCodeHint': { de: 'Den 5-stelligen Code aus der Einladung eintippen', en: 'Type the 5-character code from the invite' },
  'duel.join': { de: 'Beitreten', en: 'Join' },
  'duel.random': { de: 'Zufälliger Gegner', en: 'Random opponent' },
  'duel.searching': { de: 'Suche Gegner …', en: 'Looking for an opponent …' },
  'duel.nobody': { de: 'Gerade ist niemand frei.', en: 'Nobody is free right now.' },
  'duel.keepWaiting': { de: 'Oder weiter warten — die Suche läuft.', en: 'Or keep waiting — still searching.' },
  'duel.playAi': { de: 'Gegen KI spielen', en: 'Play the AI' },
  'duel.playRiichiAi': { de: 'Normales Riichi spielen', en: 'Play regular riichi' },
  'duel.yourName': { de: 'Dein Name im Duell', en: 'Your duel name' },
  'duel.codeLabel': { de: 'Code für deinen Freund', en: 'Code for your friend' },
  'duel.share': { de: 'Einladung teilen', en: 'Share invite' },
  'duel.shareText': { de: 'Spiel gegen mich in Mahjong Royale ({game})! Code: {code}', en: 'Play me in Mahjong Royale ({game})! Code: {code}' },
  'duel.copied': { de: 'Link kopiert', en: 'Link copied' },
  'duel.waitingFriend': { de: 'Warte auf deinen Freund …', en: 'Waiting for your friend …' },
  'duel.connecting': { de: 'Verbinde …', en: 'Connecting …' },
  'duel.reconnecting': { de: 'Verbindung weg — verbinde neu …', en: 'Connection lost — reconnecting …' },
  'duel.you': { de: 'Du', en: 'You' },
  'duel.ai': { de: 'KI', en: 'AI' },
  'duel.vs': { de: 'gegen {name}', en: 'vs {name}' },
  'duel.vsAi': { de: 'gegen die KI', en: 'vs the AI' },
  'duel.offline': { de: 'weg', en: 'away' },
  'duel.oppAway': { de: 'Dein Gegner ist kurz weg …', en: 'Your opponent is away …' },
  'duel.stuck': { de: 'Sackgasse — der Rest wird abgeräumt, +{n} s', en: 'Dead end — the rest is cleared, +{n} s' },
  'duel.won': { de: 'Gewonnen!', en: 'You won!' },
  'duel.lost': { de: 'Knapp verloren', en: 'You lost' },
  'duel.draw': { de: 'Unentschieden', en: 'Draw' },
  'duel.reason.clear': { de: 'Brett zuerst geräumt', en: 'First to clear the board' },
  'duel.reason.time': { de: 'Zeit um — weniger Steine übrig', en: 'Time up — fewer tiles left' },
  'duel.reason.forfeit': { de: 'Gegner hat aufgegeben', en: 'Opponent left the duel' },
  'duel.reason.stuck': { de: 'Mit Strafzeit geräumt', en: 'Cleared with penalty time' },
  'duel.reason.points': { de: 'Nach 4 Händen', en: 'After 4 hands' },
  'duel.points': { de: '{n} Punkte', en: '{n} points' },
  'duel.tilesLeft': { de: 'noch {n} Steine', en: '{n} tiles left' },
  'duel.rematch': { de: 'Revanche', en: 'Rematch' },
  'duel.rematchAccept': { de: 'Revanche annehmen', en: 'Accept rematch' },
  'duel.rematchWaiting': { de: 'Warte auf Gegner …', en: 'Waiting for opponent …' },
  'duel.oppLeft': { de: 'Dein Gegner ist gegangen.', en: 'Your opponent has left.' },
  'duel.confirmLeave': { de: 'Duell verlassen? Das zählt als Aufgabe.', en: 'Leave the duel? That counts as giving up.' },
  'duel.hand': { de: 'Hand {n}/{of}', en: 'Hand {n}/{of}' },
  'duel.handWonBy': { de: '{name} gewinnt die Hand', en: '{name} wins the hand' },
  'duel.nextHand': { de: 'Nächste Hand', en: 'Next hand' },
  'duel.toResult': { de: 'Zum Ergebnis', en: 'See result' },
  'duel.waitingOpp': { de: 'Warte auf Gegner …', en: 'Waiting for opponent …' },
  'duel.err.notfound': { de: 'Diesen Code gibt es nicht (mehr).', en: 'That code does not exist (anymore).' },
  'duel.err.full': { de: 'Dieses Duell ist schon voll.', en: 'This duel is already full.' },
  'duel.err.version': { de: 'Bitte die App aktualisieren — dein Gegner hat eine neuere Version.', en: 'Please update the app — your opponent has a newer version.' },
  'duel.err.bad': { de: 'Das hat nicht geklappt.', en: 'That did not work.' },
  'duel.err.net': { de: 'Keine Verbindung zum Duell-Server.', en: 'Cannot reach the duel server.' },
  // 1.7.0: Welten, neue Feste, Erfolge
  'world.bambus': { de: 'Bambushain', en: 'Bamboo Grove' },
  'world.lotus': { de: 'Lotusteich', en: 'Lotus Pond' },
  'world.jade': { de: 'Jadetempel', en: 'Jade Temple' },
  'world.nebel': { de: 'Nebelberge', en: 'Misty Mountains' },
  'world.kirsch': { de: 'Kirschblütental', en: 'Cherry Blossom Valley' },
  'world.seide': { de: 'Seidenstraße', en: 'Silk Road' },
  'world.kranich': { de: 'Kranichsee', en: 'Crane Lake' },
  'world.laterne': { de: 'Laternenmarkt', en: 'Lantern Market' },
  'world.tee': { de: 'Teeterrassen', en: 'Tea Terraces' },
  'world.koi': { de: 'Koi-Garten', en: 'Koi Garden' },
  'world.mond': { de: 'Mondpavillon', en: 'Moon Pavilion' },
  'world.drache': { de: 'Drachenfluss', en: 'Dragon River' },
  'world.phoenix': { de: 'Phönixhof', en: 'Phoenix Court' },
  'world.mauer': { de: 'Große Mauer', en: 'Great Wall' },
  'world.porzellan': { de: 'Porzellanturm', en: 'Porcelain Tower' },
  'world.tiger': { de: 'Tigerschlucht', en: 'Tiger Gorge' },
  'world.wolken': { de: 'Wolkenpalast', en: 'Cloud Palace' },
  'world.gold': { de: 'Goldener Pavillon', en: 'Golden Pavilion' },
  'world.kaiser': { de: 'Kaiserstadt', en: 'Imperial City' },
  'world.himmel': { de: 'Himmelstor', en: 'Gate of Heaven' },
  'world.meister': { de: 'Meisterhalle', en: 'Master Hall' },
  'worlds.title': { de: 'Welten', en: 'Worlds' },
  'worlds.sub': { de: '{n} von {max} Welten abgeschlossen', en: '{n} of {max} worlds completed' },
  'worlds.levels': { de: 'Level {from}–{to}', en: 'Levels {from}–{to}' },
  'worlds.chest.stars': { de: '{n} Sterne', en: '{n} stars' },
  'worlds.chest.clear': { de: 'Welt geschafft', en: 'World cleared' },
  'worlds.opened': { de: 'Truhe geöffnet! +{n} Münzen', en: 'Chest opened! +{n} coins' },
  'worlds.chestReady': { de: 'Truhe bereit', en: 'Chest ready' },
  'worlds.meisterSub': { de: 'Endlose Meister-Level ab Level {n}', en: 'Endless master levels from level {n}' },
  'worlds.meisterDone': { de: '{n} geschafft', en: '{n} cleared' },
  'home.world': { de: 'Welt {n} · {name}', en: 'World {n} · {name}' },
  // 1.12: Spielstand-Code
  'save.title': { de: 'Spielstand-Code', en: 'Save code' },
  'save.sub': { de: 'Für ein neues Handy: hier sichern, Code aufschreiben und auf dem neuen Gerät laden.', en: 'For a new phone: save here, write down the code and load it on the new device.' },
  'save.backup': { de: 'Sichern', en: 'Save' },
  'save.restore': { de: 'Laden', en: 'Load' },
  'save.busy': { de: 'Einen Moment …', en: 'One moment …' },
  'save.yourCode': { de: 'Dein Spielstand-Code', en: 'Your save code' },
  'save.note': { de: 'Schreib dir den Code auf. Damit holst du deinen Spielstand auf ein anderes Gerät – auch zwischen iPhone und Android. Gültig 1 Jahr nach der letzten Sicherung. „Werbung entfernen“ holst du dort über „Käufe wiederherstellen“.', en: 'Write the code down. Use it to move your progress to another device – even between iPhone and Android. Valid for 1 year after your last save. To get “Remove ads” back there, use “Restore purchases”.' },
  'save.copy': { de: 'Kopieren', en: 'Copy' },
  'save.copied': { de: 'Code kopiert', en: 'Code copied' },
  'save.last': { de: 'Zuletzt gesichert: {code} am {date}', en: 'Last saved: {code} on {date}' },
  'save.enter': { de: 'Code eingeben', en: 'Enter code' },
  'save.load': { de: 'Spielstand holen', en: 'Get progress' },
  'save.confirmQ': { de: 'Spielstand ersetzen?', en: 'Replace progress?' },
  'save.confirm': { de: 'Gefunden: Level {level} · {coins} Münzen. Dein jetziger Spielstand auf diesem Gerät wird dabei ersetzt.', en: 'Found: level {level} · {coins} coins. Your current progress on this device will be replaced.' },
  'save.replace': { de: 'Ersetzen', en: 'Replace' },
  'save.done': { de: 'Spielstand geladen', en: 'Progress loaded' },
  'save.err.notfound': { de: 'Diesen Code gibt es nicht (oder er ist abgelaufen).', en: 'This code does not exist (or has expired).' },
  'save.err.limit': { de: 'Dieser Code wurde schon zu oft geladen. Sichere auf dem alten Gerät neu.', en: 'This code has been loaded too often. Save again on your old device.' },
  'save.err.big': { de: 'Der Spielstand ist zu groß zum Sichern.', en: 'The progress is too large to save.' },
  'save.err.net': { de: 'Keine Verbindung. Bitte später noch einmal versuchen.', en: 'No connection. Please try again later.' },
  // 1.11: Alle-Sterne-Truhe
  'worlds.chest.all': { de: 'Alle Sterne', en: 'All stars' },
  'ach.chest_all': { de: 'Sternensammler', en: 'Star collector' },
  'ach.chest_all.d': { de: 'Eine Alle-Sterne-Truhe geöffnet', en: 'Opened an all-stars chest' },
  // 1.10: freiwillige Videos
  'shop.videoCoins': { de: 'Gratis-Münzen', en: 'Free coins' },
  'shop.videoBtn': { de: 'Video ansehen', en: 'Watch video' },
  'shop.videoClaim': { de: 'Abholen', en: 'Claim' },
  'shop.tomorrow': { de: 'Morgen wieder', en: 'Back tomorrow' },
  'daily.claimDouble': { de: 'Per Video verdoppeln: {n}', en: 'Double with a video: {n}' },
  'quests.double': { de: 'Per Video doppelt abholen: {n} Münzen', en: 'Claim double with a video: {n} coins' },
  // 1.9: Tagesaufgaben, Level wiederholen
  'quests.title': { de: 'Tagesaufgaben', en: 'Daily quests' },
  'quests.pairs': { de: 'Finde {n} Paare', en: 'Match {n} pairs' },
  'quests.levels': { de: 'Gewinne {n} Level', en: 'Win {n} levels' },
  'quests.stars3': { de: 'Schaffe ein Level mit 3 Sternen', en: 'Win a level with 3 stars' },
  'quests.daily': { de: 'Spiele die Tages-Challenge', en: 'Play the daily challenge' },
  'quests.bonus': { de: 'Spiele ein Bonus-Spiel zu Ende', en: 'Finish a bonus game' },
  'quests.replay': { de: 'Wiederhole ein gelöstes Level (Welten)', en: 'Replay a solved level (Worlds)' },
  'quests.bonusLine': { de: 'Alle drei erledigt: +{n} Münzen extra', en: 'All three done: +{n} bonus coins' },
  'quests.done': { de: 'Tagesaufgabe erledigt – Belohnung abholen!', en: 'Daily quest done – claim your reward!' },
  'quests.reset': { de: 'Morgen gibt es neue Aufgaben.', en: 'New quests tomorrow.' },
  'worlds.showLevels': { de: 'Level', en: 'Levels' },
  'worlds.replayHint': { de: 'Tippe ein gelöstes Level an, um es für mehr Sterne noch einmal zu spielen.', en: 'Tap a solved level to replay it for more stars.' },
  'replay.tag': { de: 'Wiederholung', en: 'Replay' },
  'replay.newBest': { de: 'Neuer Bestwert!', en: 'New best!' },
  'replay.noBetter': { de: 'Dein Bestwert bleibt: {n} Sterne', en: 'Your best stays at {n} stars' },
  'replay.back': { de: 'Zurück zu den Welten', en: 'Back to worlds' },
  'ach.quests_1': { de: 'Pflichtbewusst', en: 'Dutiful' },
  'ach.quests_1.d': { de: 'Alle drei Tagesaufgaben an einem Tag erledigt', en: 'Completed all three daily quests in one day' },
  'ach.quests_30': { de: 'Unermüdlich', en: 'Tireless' },
  'ach.quests_30.d': { de: 'An 30 Tagen alle Tagesaufgaben erledigt', en: 'Completed all daily quests on 30 days' },
  'fest.tanabata': { de: 'Tanabata-Sternenfest', en: 'Tanabata Star Festival' },
  'fest.momiji': { de: 'Ahornfest', en: 'Maple Festival' },
  'share.row': { de: "App teilen", en: "Share the app" },
  'share.btn': { de: "Teilen", en: "Share" },
  'share.text': { de: "Ich spiele gerade Mahjong Royale – Solitaire, Duelle und 999 Level. Probier es auch aus:", en: "I’m playing Mahjong Royale – solitaire, duels and 999 levels. Give it a try:" },
  'share.copied': { de: "Link kopiert", en: "Link copied" },
  'share.thanks': { de: "+{n} Münzen – danke fürs Teilen!", en: "+{n} coins – thanks for sharing!" },
  'fest.neujahr': { de: 'Neujahrsfest', en: 'New Year Festival' },
  'fest.schnee': { de: "Schneefest", en: "Snow Festival" },
  'fest.karpfen': { de: "Karpfenfest", en: "Carp Festival" },
  'fest.regen': { de: "Regenzeit-Fest", en: "Rainy Season Festival" },
  'fest.kame': { de: "Schildkrötenfest", en: "Turtle Festival" },
  'ach.wins_100': { de: 'Hundert Siege', en: 'A hundred wins' },
  'ach.wins_100.d': { de: 'Gewinne 100 Level', en: 'Win 100 levels' },
  'ach.wins_250': { de: 'Laternenträger', en: 'Lantern bearer' },
  'ach.wins_250.d': { de: 'Gewinne 250 Level', en: 'Win 250 levels' },
  'ach.wins_500': { de: 'Großmeister', en: 'Grandmaster' },
  'ach.wins_500.d': { de: 'Gewinne 500 Level', en: 'Win 500 levels' },
  'ach.stars_25': { de: 'Sternensammler', en: 'Star collector' },
  'ach.stars_25.d': { de: 'Hol in 25 Leveln 3 Sterne', en: 'Get 3 stars in 25 levels' },
  'ach.stars_100': { de: 'Sternenhimmel', en: 'Starry sky' },
  'ach.stars_100.d': { de: 'Hol in 100 Leveln 3 Sterne', en: 'Get 3 stars in 100 levels' },
  'ach.world_1': { de: 'Weltenbummler', en: 'Explorer' },
  'ach.world_1.d': { de: 'Schließe eine Welt ab', en: 'Complete a world' },
  'ach.world_5': { de: 'Reisender', en: 'Traveller' },
  'ach.world_5.d': { de: 'Schließe 5 Welten ab', en: 'Complete 5 worlds' },
  'ach.world_10': { de: 'Weltenwanderer', en: 'World walker' },
  'ach.world_10.d': { de: 'Schließe 10 Welten ab', en: 'Complete 10 worlds' },
  'ach.world_all': { de: 'Himmelstor', en: 'Gate of Heaven' },
  'ach.world_all.d': { de: 'Schließe alle 20 Welten ab', en: 'Complete all 20 worlds' },
  'ach.chest_1': { de: 'Schatzsucher', en: 'Treasure hunter' },
  'ach.chest_1.d': { de: 'Öffne eine Sterne-Truhe', en: 'Open a star chest' },
  'ach.chest_10': { de: 'Schatzkammer', en: 'Treasure vault' },
  'ach.chest_10.d': { de: 'Öffne 10 Sterne-Truhen', en: 'Open 10 star chests' },
  'ach.fest_1': { de: 'Festgast', en: 'Festival guest' },
  'ach.fest_1.d': { de: 'Hol einen Fest-Bonus', en: 'Claim a festival bonus' },
  'ach.fest_4': { de: 'Festkalender', en: 'Festival calendar' },
  'ach.fest_4.d': { de: 'Feiere 4 verschiedene Feste', en: 'Celebrate 4 different festivals' },
  'ach.fest_all': { de: 'Ein ganzes Jahr', en: 'A whole year' },
  'ach.fest_all.d': { de: 'Feiere alle 11 Feste', en: 'Celebrate all 11 festivals' },
  'ach.pagoda_150': { de: 'Halber Himmel', en: 'Halfway to heaven' },
  'ach.pagoda_150.d': { de: 'Schaffe 150 Pagoden-Etagen', en: 'Clear 150 pagoda floors' },
  'ach.pagoda_200': { de: 'Wolkenstürmer', en: 'Cloud climber' },
  'ach.pagoda_200.d': { de: 'Schaffe 200 Pagoden-Etagen', en: 'Clear 200 pagoda floors' },
  'ach.pagoda_300': { de: 'Herr der Pagode', en: 'Lord of the pagoda' },
  'ach.pagoda_300.d': { de: 'Schaffe alle 300 Pagoden-Etagen', en: 'Clear all 300 pagoda floors' },
  'ach.connect_100': { de: 'Meisterverbinder', en: 'Master connector' },
  'ach.connect_100.d': { de: 'Erreiche Connect-Level 100', en: 'Reach Connect level 100' },
  'ach.lawine_100': { de: 'Gletscher', en: 'Glacier' },
  'ach.lawine_100.d': { de: 'Erreiche Lawine-Level 100', en: 'Reach Avalanche level 100' },
  'ach.duel_10': { de: 'Schwertmeister', en: 'Sword master' },
  'ach.duel_10.d': { de: 'Gewinne 10 Duelle', en: 'Win 10 duels' },
  'ach.riichi_10': { de: 'Riichi-Profi', en: 'Riichi pro' },
  'ach.riichi_10.d': { de: 'Gewinne 10 Riichi-Hände', en: 'Win 10 riichi hands' },
  'ach.m4_win': { de: 'Am Tisch', en: 'At the table' },
  'ach.m4_win.d': { de: 'Gewinne eine 4-Spieler-Hand', en: 'Win a 4-player hand' },
  'ach.album_all': { de: 'Chronist', en: 'Chronicler' },
  'ach.album_all.d': { de: 'Vervollständige alle 8 Album-Seiten', en: 'Complete all 8 album pages' },
  'ach.streak_30': { de: 'Eiserne Treue', en: 'Iron loyalty' },
  'ach.streak_30.d': { de: '30 Tage in Folge', en: '30 days in a row' },
  'ach.daily_30': { de: 'Tagesritual', en: 'Daily ritual' },
  'ach.daily_30.d': { de: 'Schaffe 30 Tages-Challenges', en: 'Complete 30 daily challenges' },
};

export function t(key: string, vars?: Record<string, string | number>): string {
  const entry = D[key];
  let s: string;
  if (lang === 'de' || lang === 'en') s = entry ? entry[lang] : key;
  else s = EXTRA[lang]?.ui[key] ?? (entry ? entry.en : key);
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.replace(`{${k}}`, String(v));
  return s;
}
