import { Glyph } from './Glyph';
import { Icon } from './Icon';
import { t } from '../i18n';
import { QUEST_BONUS, QUEST_COINS, QUEST_DEFS, questDone, questKindsFor, questsFor, type QuestKind, type QuestState } from '../game/quests';
import { todayStr } from '../game/progress';

// Tagesaufgaben (seit 1.9): Karte über der Startseite, geöffnet über das
// Schriftrollen-Symbol oben rechts. Abholen schreibt die Münzen gut.

interface Props {
  quests: QuestState;
  onClaim: (kind: QuestKind) => void;
  onClose: () => void;
}

export function QuestsSheet({ quests, onClaim, onClose }: Props) {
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
                  <button className="small-btn gold" disabled={!done} onClick={() => onClaim(k)}>
                    <span className="btn-ico"><Icon name="coin" size={14} /> {QUEST_COINS}</span>
                  </button>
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
