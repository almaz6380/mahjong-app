# Mahjong Royale bei CrazyGames einreichen

**Eingereicht am 01.12.2026** (Game ID 192824, Status „AWAITING REVIEW"). Diese Datei bleibt als Vorlage für
Updates („Submit new version") und für die spätere volle Freischaltung.

Alles zum Kopieren. Eingereicht wird unter **https://developer.crazygames.com/games → „Submit a game"**
(Konto dort anlegen; das geht nur von Hand). Die Feldnamen im Formular können leicht abweichen.

## Dateien

| Was | Datei |
|---|---|
| Spiel — das ZIP **entpacken** und den Inhalt (`index.html`, `pwa-192.png`, `splash.webp`, Ordner `assets`) ins Upload-Feld ziehen; ein ZIP nimmt das Formular nicht | `out/crazygames/mahjong-royale-crazygames.zip` |
| Cover quer 16:9 | `store/crazygames/cover-landscape-1920x1080.png` |
| Cover hoch 2:3 | `store/crazygames/cover-portrait-800x1200.png` |
| Cover quadratisch | `store/crazygames/cover-square-800x800.png` |
| Vorschauvideo quer | `out/crazygames/preview-landscape-1920x1080.mp4` |
| Vorschauvideo hoch | `out/crazygames/preview-portrait-1080x1620.mp4` |

Neu erzeugen: `npm run build:crazygames && node scripts/crazygames/media.mjs`
(`out/` liegt nicht im Repo — Videos und ZIP entstehen bei jedem Lauf neu).

**Zum Herunterladen liegt je eine Kopie von ZIP und Videos in diesem Ordner** (`store/crazygames/`,
Stand 30.11.2026) — Josef lädt sie von dort am Rechner herunter und bei CrazyGames hoch.
⚠ Die Kopien aktualisieren sich NICHT von selbst: Nach jeder Änderung an der Portal-Fassung
`out/crazygames/*` erneut hierher kopieren, sonst lädt er einen alten Stand hoch.

## Texte (Englisch ist Pflicht)

**Name:** Mahjong Royale: Jade Temple
(Josefs Entscheidung vom 30.11.2026. Auf CrazyGames gibt es bereits „Mahjong Royal" — ohne e, Entwickler
inlogic.sk —, und das Portal lehnt Namen ab, die sich leicht verwechseln lassen. Der Zusatz steht deshalb auch
auf den Covern, im Ladebild und auf der Startseite der Portal-Fassung. In den Stores bleibt es „Mahjong Royale".)

**Category:** Puzzle (Unterkategorie Mahjong, falls wählbar)

**Tags:** mahjong, solitaire, matching, board, puzzle, relaxing

**Description:**

> Mahjong Royale: Jade Temple is a calm, carefully crafted Mahjong Solitaire with 999 levels across 20 worlds. Match pairs of free tiles to clear boards shaped like turtles, towers, dragons and butterflies — every board starts out solvable. Earn up to three stars per level, open the world chests, fill your myth album and unlock new tile designs with the coins you win.
>
> In the mood for something else? Try Mahjong Connect, Avalanche, the rotatable 3D tile tower, Tile Match, Time Attack, Mahjong 2048, Match-3, Pairs or Sudoku with circle tiles. Relax in Zen mode without a timer, climb the 300 floors of the Pagoda — or sit down at the table for 4-player Mahjong and Japanese Riichi against the computer.
>
> A daily challenge, a daily event and seasonal festival boards give you a reason to come back. Available in 7 languages.

**Controls:**

> Mouse or touch only. Click two matching free tiles to remove them. A tile is free when no tile lies on top of it and its left or right side is open. Below the board: New (fresh board), Undo, Hint and Shuffle.

## Fragen im Formular

| Frage | Antwort |
|---|---|
| Game engine | HTML5 |
| SDK eingebaut? | Ja, HTML5 SDK v3 (gameplayStart/Stop, Anzeigen nur über das SDK) |
| Für Handys geeignet? | Ja |
| Ausrichtung am Handy | Hochformat (portrait) |
| Ausrichtung am Rechner | Querformat — das Spiel füllt den Rahmen selbst aus |
| Mehrspieler | Nein (Gegner in 4-Spieler/Riichi sind Computer) |
| Käufe im Spiel | Nein |
| Eigener Login / Konto | Nein |
| Für Kinder gemacht | Nein (für alle Altersgruppen unbedenklich, aber kein Kinderspiel) |
| Schon woanders veröffentlicht | Ja: App Store und Google Play (dort als „Mahjong Royale") |
| **Does your game save progress?** | **„Yes, using the Data Module from the CrazyGames SDK"** — genau diese Antwort. Ohne sie schaltet das Portal das Data-Modul ab (das Spiel speichert dann ersatzweise lokal, der Stand wandert aber nicht mit dem Konto mit). NICHT die vorausgewählte dritte Antwort (eigener Server) |
| Game name (max. 35 Zeichen, muss dem Titel im Spiel entsprechen) | `Mahjong Royale: Jade Temple` (27 Zeichen) |
| Game options | „The game supports mobile devices" ✓ · „… muting audio through SDK" ✓ |
| Oben rechts „Basic / Full" | Basic |

## Ablauf danach

1. CrazyGames prüft das Spiel von Hand (QA).
2. **Basic Launch:** 7–21 Tage Testlauf mit kleinem Publikum, **ohne Werbung und ohne Einnahmen**. Gemessen werden
   Spielzeit je Runde (gut: 10+ Minuten), Rückkehr am nächsten Tag (gut: 10–15 %), Anteil der Besucher, die
   mindestens 1 Minute spielen (gut: 80 %+) und Klickrate auf das Titelbild.
3. Sind die Zahlen gut, lädt CrazyGames zum **Full Launch** ein — erst dann laufen Anzeigen und es gibt Geld
   (Auszahlung ab 100 €). Dieselbe Datei reicht dafür: Die Anzeigen schalten sich von selbst ein.
