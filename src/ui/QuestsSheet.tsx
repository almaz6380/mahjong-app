import { Glyph } from './Glyph';
import { Icon } from './Icon';
import { VideoIcon } from './VideoIcon';
import { t } from '../i18n';
import { QUEST_BONUS, QUEST_COINS, QUEST_DEFS, questDone, questKindsFor, questsFor, type QuestKind, type QuestState } from '../game/quests';
import { todayStr } from '../game/progress';

// Tagesaufgaben (seit 1.9): Karte über der Startseite, geöffnet über das
// Schriftrollen-Symbol oben rechts. Abholen schreibt die Münzen gut.

interface Props {
  quests: QuestState;
  busy: boolean; // ein Video läuft gerade
  onClaim: (kind: QuestKind, video: boolean) => void;
  onClose: () => void;
}

export function QuestsSheet({ quests, busy, onClaim, onClose }: Props) {
  const today = todayStr();
  const q = questsFor(quests, today);
  const kinds = questKindsFor(today);
  return (
    <div className="overlay" onClick={onClose}>
      <div className="card quests-card" onClick={(e) => e.stopPropagation()}>
        <div className="logo"><Glyph name="scroll" size={46} /></div>
        <h2>{t('quests.title')}</h2>
        <div className="quest-list">
          {kinds.map((k) => {
            const def = QUEST_DEFS[k];
            const n = q.counts[k] ?? 0;
            const done = questDone(q, k);
            const claimed = q.claimed.includes(k);
            return (
              <div key={k} className={'quest-row' + (claimed ? ' claimed' : done ? ' ready' : '')}>
                <span className="quest-ico"><Glyph name={def.glyph} size={22} /></span>
                <span className="quest-tx">
                  {t(`quests.${k}`, { n: def.target })}
                  <span className="quest-bar">
                    <span className="quest-bar-fill" style={{ width: `${Math.round((Math.min(n, def.target) / def.target) * 100)}%` }} />
                  </span>
                  <small>
                    {Math.min(n, def.target)}/{def.target}
                  </small>
                </span>
                {claimed ? (
                  <span className="quest-ok">✓</span>
                ) : (
                  <span className="quest-btns">
                    <button className="small-btn gold" disabled={!done || busy} onClick={() => onClaim(k, false)}>
                      <span className="btn-ico"><Icon name="coin" size={14} /> {QUEST_COINS}</span>
                    </button>
                    {/* Seit 1.10: dieselbe Aufgabe per Video doppelt abholen. */}
                    {done && (
                      <button className="small-btn" disabled={busy} onClick={() => onClaim(k, true)} aria-label={t('quests.double', { n: QUEST_COINS * 2 })}>
                        <span className="btn-ico"><VideoIcon size={14} /> {QUEST_COINS * 2}</span>
                      </button>
                    )}
                  </span>
                )}
              </div>
            );
          })}
        </div>
        <p className="quest-bonus">
          {q.bonus ? '✓ ' : ''}
          {t('quests.bonusLine', { n: QUEST_BONUS })}
        </p>
        <p className="quest-reset">{t('quests.reset')}</p>
        <button className="big-btn" onClick={onClose}>
          {t('common.ok')}
        </button>
      </div>
    </div>
  );
}
