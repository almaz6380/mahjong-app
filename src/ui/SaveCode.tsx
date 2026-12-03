import { useEffect, useState } from 'react';
import { Glyph } from './Glyph';
import { showToast } from './ToastHost';
import { t, currentLang } from '../i18n';
import type { Progress } from '../game/progress';
import { clearSession } from '../game/session';
import { laden, letzteSicherung, sichern } from '../game/cloudSave';
import { SAVE_LEN, normalizeSaveCode, type SaveError } from '../save/protocol';

// Spielstand-Code in den Einstellungen (seit 1.12): „Sichern“ zeigt den Code,
// „Laden“ holt einen Stand per Code und fragt vor dem Ersetzen nach.
// Nicht in der Portal-Fassung — dort speichert das Portal den Spielstand.

interface Props {
  progress: Progress;
  replaceProgress: (data: Partial<Progress>) => void;
}

type Ansicht =
  | { k: 'zu' }
  | { k: 'code'; code: string }
  | { k: 'eingabe' }
  | { k: 'frage'; data: Partial<Progress> };

const fehlerText = (e: SaveError) => t(`save.err.${e === 'forbidden' || e === 'bad' ? 'net' : e}`);

export function SaveCodeSection({ progress, replaceProgress }: Props) {
  const [ansicht, setAnsicht] = useState<Ansicht>({ k: 'zu' });
  const [busy, setBusy] = useState(false);
  const [eingabe, setEingabe] = useState('');
  const [letzte, setLetzte] = useState<{ code: string; at: number } | null>(null);

  useEffect(() => {
    void letzteSicherung().then(setLetzte);
  }, [ansicht.k]);

  const sichernJetzt = async () => {
    if (busy) return;
    setBusy(true);
    const r = await sichern(progress);
    setBusy(false);
    if ('error' in r) return showToast(fehlerText(r.error));
    setAnsicht({ k: 'code', code: r.code });
  };

  const holen = async () => {
    if (busy || !normalizeSaveCode(eingabe)) return;
    setBusy(true);
    const r = await laden(eingabe);
    setBusy(false);
    if ('error' in r) return showToast(fehlerText(r.error));
    setAnsicht({ k: 'frage', data: r.data });
  };

  const ersetzen = (data: Partial<Progress>) => {
    void clearSession(); // ein angefangenes Brett gehört zum alten Stand
    replaceProgress(data);
    setAnsicht({ k: 'zu' });
    setEingabe('');
    showToast(t('save.done'));
  };

  const kopieren = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      showToast(t('save.copied'));
    } catch {
      /* Zwischenablage gesperrt — der Code steht ja groß da */
    }
  };

  const schliessen = () => setAnsicht({ k: 'zu' });

  return (
    <>
      <div className="stats-section">{t('save.title')}</div>
      <div className="row row-stack save-row">
        <span className="save-sub">{t('save.sub')}</span>
        <div className="save-btns">
          <button className="small-btn gold" onClick={sichernJetzt} disabled={busy}>
            {busy && ansicht.k === 'zu' ? t('save.busy') : t('save.backup')}
          </button>
          <button className="small-btn" onClick={() => setAnsicht({ k: 'eingabe' })} disabled={busy}>
            {t('save.restore')}
          </button>
        </div>
        {letzte && <small className="save-last">{t('save.last', { code: letzte.code, date: new Date(letzte.at).toLocaleDateString(currentLang()) })}</small>}
      </div>

      {ansicht.k === 'code' && (
        <div className="overlay" onClick={schliessen}>
          <div className="card" onClick={(e) => e.stopPropagation()}>
            <div className="logo"><Glyph name="chest" size={46} /></div>
            <h2>{t('save.yourCode')}</h2>
            <div className="save-code">{ansicht.code}</div>
            <p>{t('save.note')}</p>
            <button className="big-btn ghost solid" onClick={() => kopieren(ansicht.code)}>
              <span className="btn-ico"><Glyph name="link" size={18} /> {t('save.copy')}</span>
            </button>
            <button className="big-btn" onClick={schliessen}>{t('common.ok')}</button>
          </div>
        </div>
      )}

      {ansicht.k === 'eingabe' && (
        <div className="overlay" onClick={schliessen}>
          <div className="card" onClick={(e) => e.stopPropagation()}>
            <div className="logo"><Glyph name="refresh" size={46} /></div>
            <h2>{t('save.enter')}</h2>
            <input
              className="duel-input save-input"
              value={eingabe}
              maxLength={SAVE_LEN + 4}
              autoCapitalize="characters"
              autoCorrect="off"
              autoComplete="off"
              spellCheck={false}
              inputMode="text"
              placeholder="ABC-DEF-GHJ"
              onChange={(e) => setEingabe(e.target.value.toUpperCase())}
              onKeyDown={(e) => e.key === 'Enter' && holen()}
            />
            <button className="big-btn" onClick={holen} disabled={busy || !normalizeSaveCode(eingabe)}>
              {busy ? t('save.busy') : t('save.load')}
            </button>
            <button className="text-btn" onClick={schliessen}>{t('common.cancel')}</button>
          </div>
        </div>
      )}

      {ansicht.k === 'frage' && (
        <div className="overlay" onClick={schliessen}>
          <div className="card" onClick={(e) => e.stopPropagation()}>
            <div className="logo"><Glyph name="warn" size={46} /></div>
            <h2>{t('save.confirmQ')}</h2>
            <p>{t('save.confirm', { level: ansicht.data.level ?? 1, coins: ansicht.data.coins ?? 0 })}</p>
            <button className="big-btn" onClick={() => ersetzen(ansicht.data)}>{t('save.replace')}</button>
            <button className="text-btn" onClick={schliessen}>{t('common.cancel')}</button>
          </div>
        </div>
      )}
    </>
  );
}
