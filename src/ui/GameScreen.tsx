import { Glyph } from './Glyph';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { istMeister } from '../game/meister';
import { Board } from './Board';
import { CountUp } from './CountUp';
import { Icon } from './Icon';
import { useGame } from '../game/useGame';
import { starsFor, coinsFor } from '../game/scoring';
import { modsForLevel, KEINE_MODS } from '../game/modifiers';
import { getLayout } from '../game/layouts';
import { BOOSTER_COST, doubleAvailable as canDouble, type BoosterType, type Progress } from '../game/progress';
import { isPair } from '../game/tiles';
import { DAILY_REWARD } from '../game/daily';
import { saveSession, clearSession } from '../game/session';
import { maybeShowInterstitial, requestReward, type RewardOutcome } from '../ads/admob';
import { presentFact } from './FactHost';
import { maybeAskForReview } from '../review';
import { showToast } from './ToastHost';
import { WinCeremony } from './WinCeremony';
import { Sakura } from './Sakura';
import { setAmbientLevel } from './SumiE';
import { playTap, playMatch, playInvalid, playWin, playKoto, playHint, playShuffle, playCoins } from '../audio/sound';
import { t } from '../i18n';
import type { PlacedTile } from '../game/engine';
import { AUF_WELLAPPS, IS_PORTAL, setGameplay } from '../portal';
import { pt } from '../portal/texts';
import { rewardFailText } from './reward';
import { VideoIcon, useRewardFree } from './VideoIcon';

interface Api {
  useBooster: (t: BoosterType) => boolean;
  refillBooster: (t: BoosterType, amount?: number) => void;
  spendCoins: (n: number) => boolean;
  addCoins: (n: number) => void;
  markDoubleUsed: () => void;
  recordWin: (level: number, stars: number, coins: number, elapsedMs?: number) => void;
  recordReplay: (level: number, stars: number, coins: number) => void;
  progressQuest: (kind: 'pairs', n: number) => void;
  advanceLevel: () => void;
  completeDailyChallenge: (coins: number) => void;
  bumpAlbum: (ids: string[]) => void;
}

interface Props {
  // 'replay' = ein schon gelöstes Level noch einmal (seit 1.9, aus der Welten-Übersicht)
  mode: 'level' | 'daily' | 'replay';
  level: number;
  layoutName: string;
  layoutLabel: string;
  initial?: { tiles: PlacedTile[]; elapsedMs: number; helpUsed: number };
  progress: Progress;
  api: Api;
  onExit: () => void;
  onNewRound: () => void;
}

const BOOSTER_LABEL: Record<BoosterType, string> = {
  hint: 'game.hint',
  shuffle: 'game.shuffle',
  undo: 'game.undo',
};

export function GameScreen({ mode, level, layoutName, layoutLabel, initial, progress, api, onExit, onNewRound }: Props) {
  // Modifikatoren nur für die Level-Kampagne. Die Tages-Challenge bekommt ihr
  // Brett fertig übergeben (`initial`, deterministisch aus dem Datum) — dort
  // greift `mods` ohnehin nicht, siehe useGame.
  //
  // ⚠ `useMemo` mit leerer Abhängigkeit ist Absicht: Die Modifikatoren dürfen
  // sich während einer laufenden Partie nicht ändern, sonst würde ein Rerender
  // (z. B. Münzstand) das Brett neu würfeln.
  const mods = useMemo(
    () => (mode !== 'daily' ? modsForLevel(level, getLayout(layoutName).cells.length, { rated: true, kampagne: true }) : KEINE_MODS),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  // Gefundene Paare für die Tagesaufgabe „Paare finden“. Gesammelt und erst
  // beim Sieg bzw. beim Verlassen des Bretts verbucht — nicht bei jedem Paar,
  // sonst schriebe jedes Paar den ganzen Spielstand (im Portal: übers Netz).
  const paareRef = useRef(0);
  const paareVerbuchen = useRef(() => {});
  paareVerbuchen.current = () => {
    if (paareRef.current > 0) api.progressQuest('pairs', paareRef.current);
    paareRef.current = 0;
  };
  useEffect(() => () => paareVerbuchen.current(), []);

  const game = useGame(layoutName, {
    mods,
    onSelect: playTap,
    onMatch: (a, b) => {
      playMatch();
      paareRef.current++;
      // Mythen/Schätze-Paare fürs Album zählen.
      const ids = [a, b]
        .map((x) => x?.face.id ?? '')
        .filter((id) => id.startsWith('myth') || id.startsWith('treasure'));
      if (ids.length) api.bumpAlbum(ids);
    },
    onInvalid: playInvalid,
    onWin: playWin,
    // Der Zeitbonus wirkt hier ueber die Sternwertung, nicht ueber eine Uhr:
    // Level und Tages-Challenge haben keinen Countdown, werden aber gegen
    // `parTimeMs` bewertet. Das Mischen erledigt useGame selbst.
    onSpecial: (kind) => {
      if (kind === 'time') gameRef.current?.grantTimeBonus(8000);
      showToast(t(`special.${kind}`));
    },
    initial,
  });

  // `game` ist beim Bauen der Optionen noch nicht definiert — der Umweg ueber
  // eine Ref haelt den Zugriff gueltig, ohne die Optionen neu zu erzeugen.
  const gameRef = useRef<typeof game | null>(null);
  gameRef.current = game;

  const [purchase, setPurchase] = useState<BoosterType | null>(null);
  const [adBusy, setAdBusy] = useState(false); // Video läuft/lädt gerade
  const [noShuffle, setNoShuffle] = useState(false); // Mischen kann nicht mehr helfen
  // `prev` nur bei Wiederholungen: die bisher besten Sterne dieses Levels.
  const [win, setWin] = useState<{ stars: number; coins: number; doubled: boolean; prev?: number } | null>(null);
  const winHandled = useRef(false);
  // Portal ohne Anzeigen bzw. WELLapps: Belohnung ohne Video. `IS_PORTAL ?` vor
  // pt(…) steht vorn, damit die Portal-Texte aus allen anderen Builds herausfallen.
  // Beide Schalter stehen ab dem Start fest — der bedingte Hook ist kein Verstoß.
  const rewardFree = (IS_PORTAL || AUF_WELLAPPS) && useRewardFree();

  // Levelstart: Sumi-e-Motiv aktualisieren + Koto-Akzent (nicht beim Fortsetzen).
  useEffect(() => {
    if (mode === 'level') setAmbientLevel(level);
    if (!initial) playKoto();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // --- Einführung: die ersten Züge im allerersten Level ---------------------
  // Wer noch kein Level gewonnen hat, bekommt in Level 1 zwei Paare gezeigt
  // (derselbe Rahmen wie beim Tipp, aber ohne Booster-Verbrauch und ohne Abzug
  // in der Sternwertung) und drei kurze Sätze dazu. Danach spielt er allein.
  // Bewusst im Spiel statt als Textseite davor: Die Anleitung in den
  // Einstellungen liest am Anfang niemand, und Portale lehnen Spiele ohne
  // Einführung ab (siehe CLAUDE.md, Abschnitt „CrazyGames").
  const einfuehrung = mode === 'level' && level === 1 && progress.totalWins === 0;
  const geraeumt = (game.tileCount - game.remaining) / 2;
  const tutSchritt = !einfuehrung || game.won ? 0 : geraeumt === 0 ? 1 : geraeumt === 1 ? 2 : geraeumt <= 3 ? 3 : 0;
  const tutPaar = useMemo<[number, number] | null>(() => {
    if (tutSchritt !== 1 && tutSchritt !== 2) return null;
    const frei = game.tiles.filter((x) => !x.removed && game.freeSet.has(x.key));
    // Ist schon ein Stein gewählt, dessen Partner zeigen — sonst das erste freie Paar.
    const gewaehlt = frei.find((x) => x.key === game.selected);
    if (gewaehlt) {
      const partner = frei.find((x) => x.key !== gewaehlt.key && isPair(gewaehlt, x));
      if (partner) return [gewaehlt.key, partner.key];
    }
    for (let i = 0; i < frei.length; i++)
      for (let j = i + 1; j < frei.length; j++) if (isPair(frei[i], frei[j])) return [frei[i].key, frei[j].key];
    return null;
  }, [tutSchritt, game.tiles, game.freeSet, game.selected]);

  // false = die Aktion hat nichts bewirkt (Mischen ohne lösbare Verteilung).
  const doAction = useCallback(
    (t: BoosterType): boolean => {
      if (t === 'hint') {
        game.hint();
        playHint();
      } else if (t === 'shuffle') {
        const ok = game.shuffle();
        if (ok) playShuffle();
        return ok;
      } else {
        game.undo();
        playTap();
      }
      return true;
    },
    [game],
  );

  const handleBooster = useCallback(
    (t: BoosterType) => {
      if (win) return;
      if (t === 'undo' && !game.canUndo) return;
      if (progress.boosters[t] > 0) {
        // Erst handeln, dann abbuchen: Ein wirkungsloses Mischen kostet nichts.
        if (doAction(t)) api.useBooster(t);
        else setNoShuffle(true);
      } else {
        setPurchase(t);
      }
    },
    [win, game.canUndo, progress.boosters, api, doAction],
  );

  const buyWithCoins = useCallback(() => {
    if (!purchase) return;
    if (api.spendCoins(BOOSTER_COST[purchase])) {
      if (!doAction(purchase)) setNoShuffle(true);
    }
    setPurchase(null);
  }, [purchase, api, doAction]);

  // Video schreibt den Booster GUT (Zähler +1) statt ihn unsichtbar sofort zu
  // verbrauchen — sonst blieb das Abzeichen nach dem Video auf 0 und es sah aus,
  // als wäre nichts passiert. Bleibt die Belohnung aus, sagt der Toast warum.
  const buyWithVideo = useCallback(async () => {
    if (!purchase || adBusy) return;
    const type = purchase;
    setAdBusy(true);
    let outcome: RewardOutcome;
    try {
      outcome = await requestReward();
    } finally {
      setAdBusy(false); // sonst blieben die Knöpfe für immer gesperrt
    }
    setPurchase(null);
    if (outcome === 'earned') {
      api.refillBooster(type, 1);
      showToast(t('game.rewardGranted', { b: t(BOOSTER_LABEL[type]) }));
    } else {
      showToast(rewardFailText(outcome));
    }
  }, [purchase, adBusy, api]);

  // Laufendes Spiel sichern (nur normale Level, nicht Daily).
  useEffect(() => {
    if (mode !== 'level' || game.won) return;
    const snap = game.snapshot();
    const id = setTimeout(
      () => saveSession({ level, tiles: game.tiles, elapsedMs: snap.elapsedMs, helpUsed: snap.helpUsed }),
      300,
    );
    return () => clearTimeout(id);
  }, [game.tiles, game.won, mode, level, game]);

  // Sieg
  useEffect(() => {
    if (game.won && !winHandled.current) {
      winHandled.current = true;
      const snap = game.snapshot();
      const stars = starsFor({
        tileCount: game.tileCount,
        elapsedMs: snap.elapsedMs,
        helpUsed: snap.helpUsed,
        // Verdeckte Steine verlaengern die Par-Zeit — sonst faellt in genau
        // diesen Leveln die Drei-Sterne-Quote, ohne dass jemand schlechter
        // gespielt haette.
        hiddenCount: game.tiles.filter((x) => x.hidden).length,
        vierer: mods.vierer ?? 0,
      });
      paareVerbuchen.current();
      if (mode === 'daily') {
        const coins = DAILY_REWARD + stars * 10;
        api.completeDailyChallenge(coins);
        setWin({ stars, coins, doubled: false });
      } else if (mode === 'replay') {
        // Münzen nur für den Unterschied zum bisherigen Bestwert — sonst ließe
        // sich ein leichtes Level endlos für Münzen wiederholen.
        const prev = progress.bestStars[level] ?? 0;
        const coins = stars > prev ? coinsFor(stars) - coinsFor(prev) : 0;
        api.recordReplay(level, stars, coins);
        setWin({ stars, coins, doubled: false, prev });
      } else {
        const coins = coinsFor(stars);
        api.recordWin(level, stars, coins, snap.elapsedMs);
        clearSession();
        setWin({ stars, coins, doubled: false });
      }
    }
  }, [game.won, game, api, level, mode]);

  // „Münzen verdoppeln“: seit 1.2.0 gedeckelt, seit 1.10 dreimal pro Kalendertag
  // (DOUBLES_PER_DAY) — sonst wäre jedes Level ein Video und die Ökonomie ausgehebelt.
  const doubleAvailable = canDouble(progress);

  const doubleCoins = useCallback(async () => {
    if (!win || win.doubled || adBusy || !doubleAvailable) return;
    setAdBusy(true);
    let outcome: RewardOutcome;
    try {
      outcome = await requestReward();
    } finally {
      setAdBusy(false);
    }
    if (outcome === 'earned') {
      api.addCoins(win.coins);
      playCoins();
      api.markDoubleUsed();
      setWin({ ...win, doubled: true });
    } else {
      showToast(rewardFailText(outcome));
    }
  }, [win, api, adBusy, doubleAvailable]);

  const nextLevel = useCallback(async () => {
    const adShown = await maybeShowInterstitial(level, progress.totalWins);
    // Infokarte zeigen UND das nächste Level schon dahinter aufbauen. Würde erst
    // nach dem Schließen der Karte gewechselt, blitzt dazwischen für ein Bild
    // wieder die Sieg-Karte auf ("Belohnung, die sofort verschwindet").
    const shown = presentFact();
    api.advanceLevel(); // Parent remountet mit Level+1
    await shown;
    // Bewertungsanfrage erst nach der Infokarte und nur, wenn in diesem Ablauf
    // keine Werbung kam (Regeln in src/review.ts).
    void maybeAskForReview(progress.totalWins, adShown);
  }, [level, progress.totalWins, api]);

  // Wiederholung beendet: zurück in die Welten (Werbung wie nach einem Level).
  const replayDone = useCallback(async () => {
    await maybeShowInterstitial(level, progress.totalWins);
    onExit();
  }, [level, progress.totalWins, onExit]);

  // Gewonnene Runde per Zurück-Pfeil verlassen: Level trotzdem gutschreiben,
  // sonst startet das Menü immer wieder dasselbe (bereits gelöste) Level.
  const exitRound = useCallback(() => {
    if (win && mode === 'level') api.advanceLevel();
    onExit();
  }, [win, mode, api, onExit]);

  const deadlock = !game.hasMoves && game.remaining > 0 && !game.won;
  // Merker zurücksetzen, sobald es wieder Züge gibt (z. B. nach „Zurück").
  useEffect(() => {
    if (!deadlock) setNoShuffle(false);
  }, [deadlock]);

  // Portal-Fassung: Sieg-Karte und „Keine Züge" sind Pause, das Brett ist Spiel.
  const pausiert = !!win || deadlock;
  useEffect(() => {
    setGameplay(!pausiert);
  }, [pausiert]);

  const title = mode === 'daily' ? t('game.daily') : istMeister(level) ? t('level.master', { n: level }) : t('game.level', { n: level });

  return (
    <div className="app">
      <header className="hud">
        <button className="icon-btn" onClick={exitRound} aria-label={t('a11y.menu')}>
          <Icon name="chevron" />
        </button>
        <div className="hud-center">
          <div className="level">
            {mode !== 'daily' && <span className="hanko-chip">{level}</span>}
            {mode === 'daily' ? title : t('game.levelWord')}
          </div>
          <div className="sub">
            {mode === 'replay' && <span className="replay-tag">{t('replay.tag')}</span>}
            {t('game.pairs', { layout: t(layoutLabel), n: game.remaining / 2 })}
          </div>
        </div>
        <div className="coins"><Icon name="coin" /> {progress.coins}</div>
      </header>

      {tutSchritt > 0 && (
        <div className="tut-zeile" role="status">
          <span className="tut-nr">{tutSchritt}/3</span>
          <span key={tutSchritt} className="tut-text">{t(`intro.${tutSchritt}`)}</span>
        </div>
      )}

      <Board
        tiles={game.tiles}
        fading={game.fading}
        freeSet={game.freeSet}
        revealed={game.revealed}
        selected={game.selected}
        hintPair={tutPaar ?? game.hintPair}
        onTile={game.clickTile}
      />

      <nav className="controls">
        <button onClick={onNewRound}>{t('game.new')}</button>
        <button className="booster" onClick={() => handleBooster('undo')} disabled={!game.canUndo}>
          {t('game.undo')}<span className="badge">{progress.boosters.undo}</span>
        </button>
        <button className="booster" onClick={() => handleBooster('hint')}>
          {t('game.hint')}<span className="badge">{progress.boosters.hint}</span>
        </button>
        <button className="booster" onClick={() => handleBooster('shuffle')}>
          {t('game.shuffle')}<span className="badge">{progress.boosters.shuffle}</span>
        </button>
      </nav>

      {deadlock && (
        <div className="overlay">
          <div className="card">
            <div className="logo"><Glyph name="shuffle" size={46} /></div>
            <h2>{t('game.noMoves')}</h2>
            <p>{noShuffle ? t('game.noShuffleText') : t('game.noMovesText')}</p>
            {!noShuffle && (
              <button className="big-btn" onClick={() => handleBooster('shuffle')}>
                {t('game.shuffle')}{progress.boosters.shuffle > 0 ? ` (${progress.boosters.shuffle})` : ''}
              </button>
            )}
            {/* Immer ein Ausweg: Für den Rest kann es Verteilungen geben, die
                sich nicht mehr lösen lassen (letztes Paar gestapelt). */}
            <button className={noShuffle ? 'big-btn' : 'big-btn ghost solid'} onClick={onNewRound}>
              {t('game.new')}
            </button>
          </div>
        </div>
      )}

      {purchase && (
        // Solange das Video lädt/läuft nicht wegtippen können — sonst wirkt die
        // Belohnung ins Leere und der Dialog wäre schon zu.
        <div className="overlay" onClick={() => !adBusy && setPurchase(null)}>
          <div className="card" onClick={(e) => e.stopPropagation()}>
            <div className="logo"><Glyph name="sparkles" size={46} /></div>
            <h2>{t('game.boosterEmpty', { b: t(BOOSTER_LABEL[purchase]) })}</h2>
            <p>{t('game.refill')}</p>
            <button
              className="big-btn"
              onClick={buyWithCoins}
              disabled={adBusy || progress.coins < BOOSTER_COST[purchase]}
            >
              <span className="btn-ico"><Icon name="coin" /> {t('game.coinsBtn', { n: BOOSTER_COST[purchase] })}</span>
            </button>
            <button className="big-btn ghost solid" onClick={buyWithVideo} disabled={adBusy}>
              <span className="btn-ico">
                <VideoIcon /> {adBusy ? t('game.videoLoading') : rewardFree ? (IS_PORTAL ? pt('free') : t('shop.videoClaim')) : t('game.watchVideo')}
              </span>
            </button>
            <button className="text-btn" onClick={() => setPurchase(null)} disabled={adBusy}>
              {t('common.cancel')}
            </button>
          </div>
        </div>
      )}


      {win && (
        <div className="overlay">
          <Sakura />
          <div className="card">
            <WinCeremony level={mode === 'level' ? level : undefined} />
            <div className="stars">
              {[1, 2, 3].map((s) => (
                <span key={s} className={s <= win.stars ? 'star on' : 'star'}>
                  ★
                </span>
              ))}
            </div>
            <h2>{mode === 'daily' ? t('game.dailyDone') : t('game.levelDone', { n: level })}</h2>
            {mode === 'replay' && (
              <p className="replay-result">
                {win.stars > (win.prev ?? 0) ? t('replay.newBest') : t('replay.noBetter', { n: win.prev ?? 0 })}
              </p>
            )}
            {win.coins > 0 && (
              <p className="coins-won">
                <Icon name="coin" size={24} /> +<CountUp value={win.doubled ? win.coins * 2 : win.coins} />
                {win.doubled && <span className="doubled"> ×2!</span>}
              </p>
            )}
            {win.coins > 0 && !win.doubled && doubleAvailable && (
              <button className="big-btn ghost solid" onClick={doubleCoins} disabled={adBusy}>
                <span className="btn-ico">
                  <VideoIcon /> {adBusy ? t('game.videoLoading') : rewardFree && IS_PORTAL ? pt('doubleFree') : t('game.doubleCoins')}
                </span>
              </button>
            )}
            {mode === 'daily' ? (
              <button className="big-btn" onClick={onExit}>
                {t('common.toMenu')}
              </button>
            ) : mode === 'replay' ? (
              <button className="big-btn" onClick={replayDone}>
                {t('replay.back')}
              </button>
            ) : (
              <button className="big-btn" onClick={nextLevel}>
                {t('game.nextLevel')}
              </button>
            )}
          </div>
        </div>
      )}

    </div>
  );
}
