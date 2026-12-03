import { Glyph } from './Glyph';
import { useMemo, useState } from 'react';
import { Icon } from './Icon';
import { showToast } from './ToastHost';
import { playCoins } from '../audio/sound';
import { t } from '../i18n';
import type { Progress } from '../game/progress';
import { allWorlds, worldChests, worldIndexOf, type ChestInfo } from '../game/worlds';
import { MEISTER_AB } from '../game/meister';

// Welten-Übersicht (seit 1.7.0): 20 Welten à 50 Level + Meister-Bereich.
// Anzeige plus Sterne-Truhen; die Kampagne läuft weiter über „Spielen“.
// Seit 1.9 klappt jede Welt ihre Level auf: Ein schon gelöstes Level lässt
// sich dort noch einmal spielen (`onReplay`), um mehr Sterne zu holen.
// Bewusst keine Bewegung auf den Karten — nur Farbe/Rahmen (iOS-Regeln).

interface Props {
  progress: Progress;
  claimWorldChest: (id: string) => number;
  onReplay: (level: number) => void;
  onBack: () => void;
}

const CHEST_LABEL: Record<ChestInfo['tier'], string> = {
  half: 'worlds.chest.stars',
  clear: 'worlds.chest.clear',
  most: 'worlds.chest.stars',
  all: 'worlds.chest.all',
};

export function WorldsScreen({ progress, claimWorldChest, onReplay, onBack }: Props) {
  // Aufgeklappte Welt (Index) — höchstens eine, sonst wird die Liste endlos.
  const [offen, setOffen] = useState<number | null>(null);
  const worlds = useMemo(() => allWorlds(progress.bestStars, progress.level), [progress.bestStars, progress.level]);
  const current = worldIndexOf(progress.level);
  const meisterDone = Object.keys(progress.bestStars).filter((k) => Number(k) >= MEISTER_AB).length;

  const open = (c: ChestInfo) => {
    const coins = claimWorldChest(c.id);
    if (coins > 0) {
      playCoins();
      showToast(t('worlds.opened', { n: coins }));
    }
  };

  return (
    <div className="app screen">
      <header className="hud">
        <button className="icon-btn" onClick={onBack} aria-label={t('common.toMenu')}>
          <Icon name="chevron" />
        </button>
        <div className="hud-center">
          <div className="level">{t('worlds.title')}</div>
          <div className="sub">{t('worlds.sub', { n: worlds.filter((w) => w.complete).length, max: worlds.length })}</div>
        </div>
        <div style={{ width: 40 }} />
      </header>
      <div className="screen-body">
        <div className="world-list">
          {worlds.map((w) => {
            const chests = worldChests(w, progress.worldChests);
            const pct = Math.round((w.stars / w.maxStars) * 100);
            return (
              <div
                key={w.id}
                className={'world-card' + (w.unlocked ? '' : ' locked') + (w.index === current ? ' current' : '') + (w.complete ? ' complete' : '')}
              >
                <div className="world-head">
                  <span className="hanko-chip">{w.index + 1}</span>
                  <span className="world-name">
                    <span className="row-ico" style={{ gap: 5 }}>{!w.unlocked && <Glyph name="lock" size={14} />}{t(`world.${w.id}`)}</span>
                    <small>{t('worlds.levels', { from: w.from, to: w.to })}</small>
                  </span>
                  <span className="world-stars">★ {w.stars}/{w.maxStars}</span>
                </div>
                {w.unlocked && (
                  <button className="world-toggle" onClick={() => setOffen(offen === w.index ? null : w.index)} aria-expanded={offen === w.index}>
                    {t('worlds.showLevels')} <span className={'world-toggle-chev' + (offen === w.index ? ' auf' : '')}>›</span>
                  </button>
                )}
                {offen === w.index && (
                  <>
                    <p className="world-replay-hint">{t('worlds.replayHint')}</p>
                    <div className="level-grid">
                      {Array.from({ length: w.to - w.from + 1 }, (_, i) => w.from + i).map((n) => {
                        const geloest = n < progress.level;
                        const sterne = progress.bestStars[n] ?? 0;
                        return (
                          <button
                            key={n}
                            className={'level-cell' + (geloest ? '' : ' zu') + (n === progress.level ? ' jetzt' : '') + (sterne >= 3 ? ' voll' : '')}
                            disabled={!geloest}
                            onClick={() => onReplay(n)}
                            aria-label={t('game.level', { n })}
                          >
                            <span className="lc-n">{n}</span>
                            <span className="lc-st">{geloest ? '★'.repeat(sterne) + '☆'.repeat(3 - sterne) : ''}</span>
                          </button>
                        );
                      })}
                    </div>
                  </>
                )}
                <div className="album-meter">
                  <div className="album-meter-fill" style={{ width: `${pct}%` }} />
                </div>
                <div className="world-chests">
                  {chests.map((c) => (
                    <button
                      key={c.id}
                      className={'world-chest' + (c.claimed ? ' claimed' : c.reached ? ' ready' : '')}
                      disabled={!c.reached || c.claimed}
                      onClick={() => open(c)}
                    >
                      <span className="wc-ico">{c.claimed ? '✓' : <Glyph name={c.reached ? 'gift' : 'chest'} size={16} />}</span>
                      <span className="wc-tx">
                        {t(CHEST_LABEL[c.tier], { n: c.need })}
                        <small>
                          <Icon name="coin" size={12} /> {c.coins}
                        </small>
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
          <div className={'world-card meister' + (current === null ? ' current' : '') + (progress.level >= MEISTER_AB ? '' : ' locked')}>
            <div className="world-head">
              <span className="hanko-chip"><Glyph name="crown" size={15} /></span>
              <span className="world-name">
                {t('world.meister')}
                <small>{t('worlds.meisterSub', { n: MEISTER_AB })}</small>
              </span>
              <span className="world-stars">{t('worlds.meisterDone', { n: meisterDone })}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
