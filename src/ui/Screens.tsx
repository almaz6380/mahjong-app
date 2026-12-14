import { Glyph, type GlyphName } from './Glyph';
import { useEffect, useState } from 'react';
import type { Progress } from '../game/progress';
import { THEMES, TILE_SKINS, type Theme } from '../game/themes';
import homeTemple from '../assets/home-temple.webp';
import { Tile } from './Tile';
import { ACHIEVEMENTS } from '../game/achievements';
import { PRODUCTS, purchase, displayPrice, canRestore, restorePurchases, type Product } from '../store/iap';
import { setAdsRemoved, canChangeAdConsent, changeAdConsent } from '../ads/admob';
import { Icon } from './Icon';
import { t, LANGS, type Lang } from '../i18n';
import { appVersionLabel } from '../appVersion';
import { openExternal } from './external';
import { WellApps } from './WellApps';
import { AUF_WELLAPPS, IS_PORTAL } from '../portal';
import { pt } from '../portal/texts';
import { requestReward, type RewardOutcome } from '../ads/admob';
import { rewardFailText } from './reward';
import { VideoIcon, useRewardFree } from './VideoIcon';
import { showToast } from './ToastHost';
import { shareRewardAvailable, shopVideosLeft, SHARE_COINS, SHOP_VIDEO_COINS } from '../game/progress';
import { shareApp } from '../game/shareApp';
import { playCoins } from '../audio/sound';
import { SaveCodeSection } from './SaveCode';

export function ScreenHeader({ title, onBack }: { title: string; onBack: () => void }) {
  return (
    <header className="hud">
      <button className="icon-btn" onClick={onBack} aria-label={t('a11y.back')}>
        <Icon name="chevron" />
      </button>
      <div className="hud-center">
        <div className="level">{title}</div>
      </div>
      <div style={{ width: 40 }} />
    </header>
  );
}

// Rechtstexte liegen auf GitHub Pages (Repo almaz6380.github.io), damit sie
// ohne App und ohne Konto erreichbar sind — Apple, Google und das ECG wollen
// das so. Geöffnet wird extern über openExternal (./external).
const LEGAL_LINKS: [string, string][] = [
  ['set.privacy', 'https://almaz6380.github.io/mahjong/datenschutz.html'],
  ['set.imprint', 'https://almaz6380.github.io/mahjong/impressum.html'],
  ['set.terms', 'https://almaz6380.github.io/mahjong/nutzungsbedingungen.html'],
];

// --- Einstellungen ---------------------------------------------------------
export function SettingsScreen({
  progress,
  setSoundOn,
  setVibrate,
  setMusicOn,
  setNotify,
  setShowFacts,
  setAiLevel,
  setLang,
  resetProgress,
  replaceProgress,
  go,
  onBack,
}: {
  progress: Progress;
  setSoundOn: (on: boolean) => void;
  setVibrate: (on: boolean) => void;
  setMusicOn: (on: boolean) => void;
  setNotify: (on: boolean) => void;
  setShowFacts: (on: boolean) => void;
  setAiLevel: (l: 'easy' | 'normal' | 'hard') => void;
  setLang: (l: Lang | '') => void;
  resetProgress: () => void;
  replaceProgress: (data: Partial<Progress>) => void;
  go: (screen: string) => void;
  onBack: () => void;
}) {
  const [confirm, setConfirm] = useState(false);
  const [version, setVersion] = useState('');
  useEffect(() => {
    let live = true;
    appVersionLabel().then((v) => live && setVersion(v));
    return () => {
      live = false;
    };
  }, []);
  const levels: [('easy' | 'normal' | 'hard'), string][] = [
    ['easy', t('set.easy')],
    ['normal', t('set.normal')],
    ['hard', t('set.hard')],
  ];
  const langs: [(Lang | ''), string][] = [
    ['', t('set.langAuto')],
    ...LANGS.map((l): [Lang, string] => [l, l.toUpperCase()]),
  ];
  return (
    <div className="app screen">
      <ScreenHeader title={t('set.title')} onBack={onBack} />
      <div className="screen-body">
        <div className="set-nav">
          <button onClick={() => go('stats')}><Icon name="chart" size={20} /><span>{t('menu.stats')}</span><i className="chev">›</i></button>
          <button onClick={() => go('achievements')}><Icon name="trophy" size={20} /><span>{t('menu.achievements')}</span><i className="chev">›</i></button>
          <button onClick={() => go('shop')}><Icon name="cart" size={20} /><span>{t('menu.shop')}</span><i className="chev">›</i></button>
          <button onClick={() => go('howto')}><Icon name="help" size={20} /><span>{t('menu.help')}</span><i className="chev">›</i></button>
        </div>
        <div className="row">
          <span>{t('set.sound')}</span>
          <button
            className={'toggle' + (progress.soundOn ? ' on' : '')}
            onClick={() => setSoundOn(!progress.soundOn)}
            aria-label={t('a11y.sound')}
          >
            <span className="knob" />
          </button>
        </div>
        {/* Musik hängt am Sound: ist der aus, ist auch sie still — der Schalter wird dann blass. */}
        <div className={'row' + (progress.soundOn ? '' : ' row-aus')}>
          <span>{t('set.music')}</span>
          <button
            className={'toggle' + (progress.musicOn ? ' on' : '')}
            onClick={() => setMusicOn(!progress.musicOn)}
            aria-label={t('set.music')}
          >
            <span className="knob" />
          </button>
        </div>
        <div className="row">
          <span>{t('set.vibrate')}</span>
          <button
            className={'toggle' + (progress.vibrate ? ' on' : '')}
            onClick={() => setVibrate(!progress.vibrate)}
            aria-label={t('set.vibrate')}
          >
            <span className="knob" />
          </button>
        </div>
        {/* Mitteilungen gibt es nur in der installierten App — im Portal wäre der Schalter wirkungslos. */}
        {!IS_PORTAL && !AUF_WELLAPPS && (
        <div className="row">
          <span>{t('set.notify')}</span>
          <button
            className={'toggle' + (progress.notify ? ' on' : '')}
            onClick={() => setNotify(!progress.notify)}
            aria-label={t('set.notify')}
          >
            <span className="knob" />
          </button>
        </div>
        )}
        <div className="row">
          <span>{t('set.facts')}</span>
          <button
            className={'toggle' + (progress.showFacts ? ' on' : '')}
            onClick={() => setShowFacts(!progress.showFacts)}
            aria-label={t('set.facts')}
          >
            <span className="knob" />
          </button>
        </div>
        <div className="row row-stack">
          <span>{t('set.lang')}</span>
          <div className="segment segment-lang">
            {langs.map(([id, label]) => (
              <button key={id || 'auto'} className={progress.lang === id ? 'on' : ''} onClick={() => setLang(id)}>
                {label}
              </button>
            ))}
          </div>
        </div>
        <div className="row row-stack">
          <span>{t('set.ai')}</span>
          <div className="segment">
            {levels.map(([id, label]) => (
              <button key={id} className={progress.aiLevel === id ? 'on' : ''} onClick={() => setAiLevel(id)}>
                {label}
              </button>
            ))}
          </div>
        </div>
        {canChangeAdConsent() && (
          <div className="row">
            <span>{t('set.adConsent')}</span>
            <button className="small-btn" onClick={() => changeAdConsent()}>
              {t('set.adConsentBtn')}
            </button>
          </div>
        )}
        {/* Spielstand-Code (seit 1.12) — im Portal nicht: dort speichert das Portal.
            Auf WELLapps nicht: braucht den eigenen Worker (fremder Server). */}
        {!IS_PORTAL && !AUF_WELLAPPS && <SaveCodeSection progress={progress} replaceProgress={replaceProgress} />}
        <div className="row">
          <span>{t('set.reset')}</span>
          <button className="small-btn danger" onClick={() => setConfirm(true)}>
            {t('set.resetBtn')}
          </button>
        </div>
        {/* Portal-Fassung: keine Querverweise auf andere Apps und keine Links nach
            draußen (beides dort untersagt). Die verlinkten Rechtstexte beschreiben
            außerdem die Store-Apps (AdMob, Käufe) — hier gilt nur der kurze Hinweis. */}
        {IS_PORTAL ? (
          <p className="credit">{pt('privacy')}</p>
        ) : (
          <>
        <WellApps />
        <div className="stats-section">{t('set.legal')}</div>
        <div className="set-nav">
          {LEGAL_LINKS.map(([key, url]) => (
            <button key={key} onClick={() => openExternal(url)}>
              <Icon name="help" size={20} /><span>{t(key)}</span><i className="chev">↗</i>
            </button>
          ))}
        </div>
          </>
        )}
        <div className="credit">{version ? `${version} · ` : ''}Mahjong Royale</div>
      </div>

      {confirm && (
        <div className="overlay" onClick={() => setConfirm(false)}>
          <div className="card" onClick={(e) => e.stopPropagation()}>
            <div className="logo"><Glyph name="warn" size={46} /></div>
            <h2>{t('set.resetQ')}</h2>
            <p>{t('set.resetText')}</p>
            <button
              className="big-btn"
              onClick={() => {
                resetProgress();
                setConfirm(false);
                onBack();
              }}
            >
              {t('set.resetYes')}
            </button>
            <button className="text-btn" onClick={() => setConfirm(false)}>
              {t('common.cancel')}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// --- Kurzanleitung ---------------------------------------------------------
// Symbol je Absatz (howto.1 … howto.6) — früher stand ein Emoji vorn im Text.
const HOWTO_GLYPHS: GlyphName[] = ['target', 'check', 'layers', 'bulb', 'star', 'gift'];
export function HowToScreen({ onBack }: { onBack: () => void }) {
  return (
    <div className="app screen">
      <ScreenHeader title={t('howto.title')} onBack={onBack} />
      <div className="screen-body howto">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <p key={i} className="howto-zeile"><Glyph name={HOWTO_GLYPHS[i - 1]} size={20} /><span>{t(`howto.${i}`)}</span></p>
        ))}
      </div>
    </div>
  );
}

// --- Design (Hintergrund-Welten + Stein-Designs) ---------------------------
// Vorschau-Steine: Zahl mit 萬, roter Drache, Bild-Motiv — genau die Teile, die
// die Skins umfärben (Bambus-1 allein zeigte nur ein Bild und keinen Unterschied).
const PREVIEW_FACES = ['m8', 'z5', 'myth1'];
const BOARD_FACES = ['m3', 'p5', 'z1', 's7', 'z6', 'myth2', 'f1', 'treasure1'];

/** Der Farbfleck einer Welt: dieselbe Tönung wie im Spiel, über dem Tempelfoto. */
function themeBg(th: Theme): string {
  const w = th.vars['--wash'] ?? 'transparent';
  const top = th.vars['--wash-top'] ?? w;
  return `linear-gradient(0deg, ${w}, ${top}), url(${homeTemple})`;
}

type DesignPick = { kind: 'skin' | 'theme'; id: string } | null;

export function ThemesScreen({
  progress,
  purchaseTheme,
  selectTheme,
  purchaseSkin,
  selectSkin,
  onBack,
}: {
  progress: Progress;
  purchaseTheme: (id: string, cost: number) => boolean;
  selectTheme: (id: string) => void;
  purchaseSkin: (id: string, cost: number) => boolean;
  selectSkin: (id: string) => void;
  onBack: () => void;
}) {
  // Ansehen vor dem Kauf: Antippen eines noch nicht gekauften Designs zeigt es
  // groß, gekauft wird erst im Dialog. Vorher wurde sofort abgebucht.
  const [pick, setPick] = useState<DesignPick>(null);
  const skins = [...TILE_SKINS].sort((a, b) => a.cost - b.cost);
  const themes = [...THEMES].sort((a, b) => a.cost - b.cost);
  const pickedSkin = pick?.kind === 'skin' ? skins.find((s) => s.id === pick.id) : undefined;
  const pickedTheme = pick?.kind === 'theme' ? themes.find((x) => x.id === pick.id) : undefined;
  const picked = pickedSkin ?? pickedTheme;
  const buy = () => {
    if (pickedSkin && purchaseSkin(pickedSkin.id, pickedSkin.cost)) setPick(null);
    if (pickedTheme && purchaseTheme(pickedTheme.id, pickedTheme.cost)) setPick(null);
  };

  return (
    <div className="app screen">
      <ScreenHeader title={t('design.title')} onBack={onBack} />
      <div className="screen-body">
        <div className="menu-stats" style={{ justifyContent: 'center' }}>
          <span><Icon name="coin" /> {progress.coins}</span>
        </div>

        <div className="stats-section">{t('design.tiles')}</div>
        {skins.map((sk) => {
          const owned = progress.ownedSkins.includes(sk.id);
          const active = progress.tileSkin === sk.id;
          return (
            <div className="row" key={sk.id}>
              <button className="design-pick" onClick={() => setPick({ kind: 'skin', id: sk.id })}>
                {/* Eigenes data-skin: die Vorschau zeigt IHREN Skin, nicht den aktiven. */}
                <span className="skin-preview" data-skin={sk.id}>
                  {PREVIEW_FACES.map((f) => <Tile key={f} face={f} />)}
                </span>
                <span>{t(sk.label)}</span>
              </button>
              {active ? (
                <span className="tag">{t('common.active')}</span>
              ) : owned ? (
                <button className="small-btn" onClick={() => selectSkin(sk.id)}>
                  {t('common.choose')}
                </button>
              ) : (
                <button className="small-btn gold" onClick={() => setPick({ kind: 'skin', id: sk.id })}>
                  <span className="btn-ico"><Icon name="coin" size={16} /> {sk.cost}</span>
                </button>
              )}
            </div>
          );
        })}

        <div className="stats-section">{t('design.bg')}</div>
        {themes.map((th) => {
          const owned = progress.ownedThemes.includes(th.id);
          const active = progress.theme === th.id;
          return (
            <div className="row" key={th.id}>
              <button className="design-pick" onClick={() => setPick({ kind: 'theme', id: th.id })}>
                <span className="swatch theme-swatch" style={{ backgroundImage: themeBg(th) }} />
                <span>{t(th.label)}</span>
              </button>
              {active ? (
                <span className="tag">{t('common.active')}</span>
              ) : owned ? (
                <button className="small-btn" onClick={() => selectTheme(th.id)}>
                  {t('common.choose')}
                </button>
              ) : (
                <button className="small-btn gold" onClick={() => setPick({ kind: 'theme', id: th.id })}>
                  <span className="btn-ico"><Icon name="coin" size={16} /> {th.cost}</span>
                </button>
              )}
            </div>
          );
        })}
      </div>

      {picked && (
        <div className="overlay" onClick={() => setPick(null)}>
          <div className="card design-card" onClick={(e) => e.stopPropagation()}>
            <h2>{t(picked.label)}</h2>
            {pickedSkin ? (
              <div className="design-stage" style={{ backgroundImage: themeBg(themes.find((x) => x.id === progress.theme) ?? themes[0]) }}>
                <div className="design-board" data-skin={pickedSkin.id}>
                  {BOARD_FACES.map((f) => <Tile key={f} face={f} solid />)}
                </div>
              </div>
            ) : pickedTheme ? (
              <div className="design-stage" style={{ backgroundImage: themeBg(pickedTheme) }}>
                <div className="design-board" data-skin={progress.tileSkin}>
                  {BOARD_FACES.slice(0, 4).map((f) => <Tile key={f} face={f} solid />)}
                </div>
                <span className="design-accent" style={{ background: pickedTheme.vars['--accent'] }}>
                  {t('common.choose')}
                </span>
              </div>
            ) : null}
            {(() => {
              const owned = pickedSkin
                ? progress.ownedSkins.includes(pickedSkin.id)
                : progress.ownedThemes.includes(pickedTheme!.id);
              const active = pickedSkin ? progress.tileSkin === pickedSkin.id : progress.theme === pickedTheme!.id;
              if (active) return <p className="tag">{t('common.active')}</p>;
              if (owned)
                return (
                  <button
                    className="big-btn"
                    onClick={() => {
                      if (pickedSkin) selectSkin(pickedSkin.id);
                      else selectTheme(pickedTheme!.id);
                      setPick(null);
                    }}
                  >
                    {t('common.choose')}
                  </button>
                );
              return (
                <button className="big-btn gold" disabled={progress.coins < picked.cost} onClick={buy}>
                  <span className="btn-ico"><Icon name="coin" size={18} /> {picked.cost}</span>
                </button>
              );
            })()}
            <button className="text-btn" onClick={() => setPick(null)}>{t('common.cancel')}</button>
          </div>
        </div>
      )}
    </div>
  );
}

// --- Erfolge ---------------------------------------------------------------
export function AchievementsScreen({ progress, onBack }: { progress: Progress; onBack: () => void }) {
  const done = progress.achievements.length;
  return (
    <div className="app screen">
      <ScreenHeader title={`${t('ach.title')} (${done}/${ACHIEVEMENTS.length})`} onBack={onBack} />
      <div className="screen-body">
        {ACHIEVEMENTS.map((a) => {
          const unlocked = progress.achievements.includes(a.id);
          return (
            <div className={'ach' + (unlocked ? ' unlocked' : '')} key={a.id}>
              <span className="ach-icon"><Glyph name={unlocked ? a.icon : 'lock'} size={26} /></span>
              <span className="ach-text">
                <b>{t(a.label)}</b>
                <small>{t(a.desc)}</small>
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// --- Statistik --------------------------------------------------------------
function fmtTime(ms: number): string {
  if (!ms) return '–';
  const s = Math.round(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export function StatsScreen({ progress, onBack }: { progress: Progress; onBack: () => void }) {
  const threeStars = Object.values(progress.bestStars).filter((s) => s >= 3).length;
  const st = progress.stats;
  const rate = st.m4Hands > 0 ? Math.round((st.m4Wins / st.m4Hands) * 100) + ' %' : '–';
  const rows: [string, string | number][] = [
    [t('stats.level'), progress.level],
    [t('stats.wins'), progress.totalWins],
    [t('stats.threeStars'), threeStars],
    [t('stats.bestTime'), fmtTime(st.bestTimeMs)],
    [t('stats.dailies'), st.dailies],
    [t('stats.streak'), t('stats.days', { n: progress.streak })],
    [t('stats.coins'), progress.coins],
  ];
  const pct = (w: number, n: number) => (n > 0 ? Math.round((w / n) * 100) + ' %' : '–');
  const rowsDuel: [string, string | number][] = [
    [t('stats.duelGames'), st.duelGames],
    [t('stats.duelWins'), st.duelWins],
    [t('stats.m4Rate'), pct(st.duelWins, st.duelGames)],
  ];
  const rowsRiichi: [string, string | number][] = [
    [t('stats.m4Hands'), st.riichiHands],
    [t('stats.m4Wins'), st.riichiWins],
    [t('stats.m4Rate'), pct(st.riichiWins, st.riichiHands)],
  ];
  const rowsM4: [string, string | number][] = [
    [t('stats.m4Hands'), st.m4Hands],
    [t('stats.m4Wins'), st.m4Wins],
    [t('stats.m4Rate'), rate],
    [t('stats.m4Faan'), st.m4BestFaan > 0 ? t('stats.faanN', { n: st.m4BestFaan }) : '–'],
  ];
  // Lokale Bestenliste: Bestwerte je Modus.
  const mb = st.modeBest;
  const dash = (v: number | undefined) => (v === undefined ? '–' : v);
  const rowsBest: [string, string | number][] = [
    [t('menu.connect'), progress.connectLevel > 1 ? t('home.level', { n: progress.connectLevel }) : '–'],
    [t('menu.lawine'), progress.lawineLevel > 1 ? t('home.level', { n: progress.lawineLevel }) : '–'],
    [t('mode.tilematch'), mb['tilematch'] ? t('home.level', { n: mb['tilematch'] }) : '–'],
    [t('mode.blitz'), mb['blitz'] ? t('blitz.score', { n: mb['blitz'] }) : '–'],
    [t('mode.match3'), dash(mb['match3'])],
    [t('mode.merge'), dash(mb['merge'])],
    // Memory zählt seit 11.08.2026 GESCHAFFTE LEVEL, nicht mehr Züge — die alten
    // Schlüssel `memory-easy/normal/hard` gab es hier zwar, nur schrieb sie
    // niemand mehr, und ein Zug-Bestwert wäre neben einem Level auch nicht
    // vergleichbar. Alte Werte bleiben im Speicher liegen und stören nicht.
    [t('mode.memory'), mb['memory'] ? t('home.level', { n: mb['memory'] }) : '–'],
    [t('mode.sudoku'), dash(mb['sudoku'])],
    [t('mode.dimensions'), mb['dimensions'] ? t('home.level', { n: mb['dimensions'] }) : '–'],
  ];
  return (
    <div className="app screen">
      <ScreenHeader title={t('stats.title')} onBack={onBack} />
      <div className="screen-body">
        <div className="stats-section">{t('stats.solitaire')}</div>
        {rows.map(([k, v]) => (
          <div className="row" key={k}>
            <span>{k}</span>
            <span className="stat-val">{v}</span>
          </div>
        ))}
        <div className="stats-section">{t('stats.best')}</div>
        {rowsBest.map(([k, v]) => (
          <div className="row" key={k}>
            <span>{k}</span>
            <span className="stat-val">{v}</span>
          </div>
        ))}
        <div className="stats-section">{t('duel.title')}</div>
        {rowsDuel.map(([k, v]) => (
          <div className="row" key={k}>
            <span>{k}</span>
            <span className="stat-val">{v}</span>
          </div>
        ))}
        <div className="stats-section">{t('menu.riichi')}</div>
        {rowsRiichi.map(([k, v]) => (
          <div className="row" key={k}>
            <span>{k}</span>
            <span className="stat-val">{v}</span>
          </div>
        ))}
        <div className="stats-section">{t('stats.m4')}</div>
        {rowsM4.map(([k, v]) => (
          <div className="row" key={k}>
            <span>{k}</span>
            <span className="stat-val">{v}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// --- Shop der Portal-Fassung -------------------------------------------------
// Im Portal gibt es keine Käufe (nur auf Einladung und über den Bezahldienst des
// Portals). Statt Preisen steht hier das, was das Portal ausdrücklich empfiehlt:
// Gratis-Münzen gegen ein freiwilliges Video (seit 1.10 auch in den Store-Apps,
// vorher nur im Portal). Höchstens SHOP_VIDEOS_PER_DAY am Tag, danach sagt die
// Zeile „Morgen wieder" (nicht zu oft anbieten und das dem Spieler zeigen).
// Zähler und Gutschrift: claimShopVideo() im Fortschritt.
// „App teilen“ (seit 1.14): 50 Münzen einmal am Tag, nur fürs Teilen selbst (shareApp.ts).
function ShareRow({ progress, claimShareReward }: { progress: Progress; claimShareReward: () => number }) {
  const [busy, setBusy] = useState(false);
  const open = shareRewardAvailable(progress);
  const run = async () => {
    if (busy) return;
    setBusy(true);
    const res = await shareApp().finally(() => setBusy(false));
    if (res === 'cancelled') return;
    if (res === 'copied') showToast(t('share.copied'));
    const n = claimShareReward();
    if (n > 0) {
      playCoins();
      showToast(t('share.thanks', { n }));
    }
  };
  return (
    <div className="row">
      <span className="row-ico"><Glyph name="share" size={20} /> {t('share.row')}{open ? ` · +${SHARE_COINS}` : ''}</span>
      <button className={'small-btn' + (open ? ' gold' : '')} onClick={run} disabled={busy}>
        {t('share.btn')}
      </button>
    </div>
  );
}

function FreeCoinsRow({ progress, claimShopVideo }: { progress: Progress; claimShopVideo: () => number }) {
  const [busy, setBusy] = useState(false);
  const free = useRewardFree();
  const left = shopVideosLeft(progress);

  const claim = async () => {
    if (busy || left <= 0) return;
    setBusy(true);
    let outcome: RewardOutcome;
    try {
      outcome = await requestReward();
    } finally {
      setBusy(false);
    }
    if (outcome !== 'earned') return showToast(rewardFailText(outcome));
    const n = claimShopVideo();
    if (n > 0) {
      playCoins();
      showToast(`+${n}`);
    }
  };

  return (
    <div className="row">
      <span className="row-ico"><Icon name="coin" /> {t('shop.videoCoins')} · +{SHOP_VIDEO_COINS}</span>
      {left > 0 ? (
        <button className="small-btn gold" onClick={claim} disabled={busy}>
          <span className="btn-ico"><VideoIcon size={16} /> {free ? t('shop.videoClaim') : t('shop.videoBtn')} ({left})</span>
        </button>
      ) : (
        <span className="tag">{t('shop.tomorrow')}</span>
      )}
    </div>
  );
}

function PortalShop({ progress, claimShopVideo, onBack }: { progress: Progress; claimShopVideo: () => number; onBack: () => void }) {
  return (
    <div className="app screen">
      <ScreenHeader title={t('shop.title')} onBack={onBack} />
      <div className="screen-body">
        <div className="menu-stats" style={{ justifyContent: 'center' }}>
          <span><Icon name="coin" /> {progress.coins}</span>
        </div>
        <FreeCoinsRow progress={progress} claimShopVideo={claimShopVideo} />
        <p className="credit">{pt('shopInfo')}</p>
      </div>
    </div>
  );
}

// --- Shop (IAP) ------------------------------------------------------------
export function ShopScreen(props: {
  progress: Progress;
  setRemoveAds: () => void;
  claimShopVideo: () => number;
  claimShareReward: () => number;
  onBack: () => void;
}) {
  // IS_PORTAL steht zur Bauzeit fest — die Verzweigung ist kein Hook-Verstoß.
  return IS_PORTAL ? <PortalShop {...props} /> : <StoreShop {...props} />;
}

function StoreShop({
  progress,
  setRemoveAds,
  claimShopVideo,
  claimShareReward,
  onBack,
}: {
  progress: Progress;
  setRemoveAds: () => void;
  claimShopVideo: () => number;
  claimShareReward: () => number;
  onBack: () => void;
}) {
  const [msg, setMsg] = useState<string | null>(null);

  const buy = async (p: Product) => {
    const res = await purchase(p.id);
    if (res.ok) {
      // Münzen schreibt NICHT mehr die Oberfläche gut, sondern die
      // IAP-Warteschlange (store/iap.ts → useProgress) — auch für Käufe, die
      // erst in einer späteren Sitzung bestätigt werden.
      if (p.removesAds) {
        setRemoveAds();
        setAdsRemoved(true);
      }
      setMsg(t('shop.thanks'));
    } else {
      setMsg(res.error ?? t('shop.failed'));
    }
  };

  return (
    <div className="app screen">
      <ScreenHeader title={t('shop.title')} onBack={onBack} />
      <div className="screen-body">
        <div className="menu-stats" style={{ justifyContent: 'center' }}>
          <span><Icon name="coin" /> {progress.coins}</span>
        </div>
        <FreeCoinsRow progress={progress} claimShopVideo={claimShopVideo} />
        <ShareRow progress={progress} claimShareReward={claimShareReward} />
        {/* WELLapps: keine Käufe (im Browser wären sie nur simuliert). */}
        {!AUF_WELLAPPS && PRODUCTS.map((p) => {
          const already = p.removesAds && progress.removeAds;
          return (
            <div className="row" key={p.id}>
              <span>
                <span className="row-ico"><Glyph name={p.icon} size={20} /> {t(p.label)}</span>
              </span>
              {already ? (
                <span className="tag">{t('common.active')}</span>
              ) : (
                <button className="small-btn gold" onClick={() => buy(p)}>
                  {displayPrice(p)}
                </button>
              )}
            </div>
          );
        })}
        {canRestore() && (
          <div className="row">
            <span>{t('shop.restore')}</span>
            <button
              className="small-btn"
              onClick={async () => {
                const ownsRemoveAds = await restorePurchases();
                if (ownsRemoveAds) {
                  setRemoveAds();
                  setAdsRemoved(true);
                  setMsg(t('shop.restored'));
                } else {
                  setMsg(t('shop.restoreNone'));
                }
              }}
            >
              {t('shop.restoreBtn')}
            </button>
          </div>
        )}
        {!AUF_WELLAPPS && <p className="credit">{t('shop.support')}</p>}
      </div>

      {msg && (
        <div className="overlay" onClick={() => setMsg(null)}>
          <div className="card" onClick={(e) => e.stopPropagation()}>
            <p style={{ margin: '8px 0 16px' }}>{msg}</p>
            <button className="big-btn" onClick={() => setMsg(null)}>
              {t('common.ok')}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
