// Nachbildung des CrazyGames-SDK (v3) für scripts/check-crazygames.mjs.
//
// Läuft im BROWSER, nicht in Node: Das Prüfskript liefert diese Datei anstelle
// von https://sdk.crazygames.com/crazygames-sdk-v3.js aus. Nachgebildet ist nur,
// was das Spiel benutzt (src/portal/index.ts) — samt der Eigenheit, über die
// man sonst erst im Portal stolpert: gameplayStart/Stop sind auf 1 Aufruf je
// Sekunde gedrosselt; zu frühe Aufrufe verwirft das echte SDK.
//
// Gesteuert über window.__cgConfig (vor dem Laden gesetzt):
//   ads         'ok' | 'disabled' | 'adblock' | 'unfilled'
//   launchFlow  'full' | 'basic' | null   (null = SDK verrät es nicht vorab)
//   muteAudio   Ton-Einstellung des Portals beim Start
//   locale      z. B. 'en-US'
//   environment 'crazygames' | 'disabled'
// Protokoll aller Aufrufe: window.__cg (Array von Zeichenketten).
(() => {
  const cfg = Object.assign(
    { ads: 'ok', launchFlow: 'full', muteAudio: false, locale: 'en-US', environment: 'crazygames', adMs: 250 },
    window.__cgConfig || {},
  );
  const log = (window.__cg = []);
  const say = (e) => log.push(e);
  const listeners = [];
  let inited = false;
  const need = () => {
    if (!inited) throw new Error('CrazySDK is not initialized yet');
    if (cfg.environment === 'disabled') throw new Error('sdkDisabled');
  };
  const drossel = (name, ms) => {
    let last = 0;
    return () => {
      need();
      const now = Date.now();
      if (now - last < ms) return say('VERWORFEN:' + name);
      last = now;
      say(name);
    };
  };

  window.CrazyGames = {
    SDK: {
      init: async () => {
        await new Promise((r) => setTimeout(r, 30));
        inited = true;
        say('init');
      },
      get environment() {
        return cfg.environment;
      },
      game: {
        settings: { muteAudio: cfg.muteAudio, disableChat: false },
        addSettingsChangeListener: (l) => listeners.push(l),
        removeSettingsChangeListener: () => {},
        gameplayStart: drossel('gameplayStart', 1000),
        gameplayStop: drossel('gameplayStop', 1000),
        loadingStart: () => (need(), say('loadingStart')),
        loadingStop: () => (need(), say('loadingStop')),
        happytime: () => say('happytime'),
      },
      user: { systemInfo: { locale: cfg.locale, countryCode: 'US', device: { type: 'desktop' } } },
      ad: {
        initInfo: cfg.launchFlow ? { launchFlow: cfg.launchFlow } : undefined,
        hasAdblock: async () => cfg.ads === 'adblock',
        requestAd: async (type, cb) => {
          need();
          say('requestAd:' + type);
          const fehler = (code) => setTimeout(() => cb.adError({ code, message: code }), 40);
          if (cfg.ads === 'disabled') return cb.adError({ code: 'adsDisabled', message: 'Ads are not allowed in basic launch flow' });
          if (cfg.ads === 'adblock') return fehler('adblock');
          if (cfg.ads === 'unfilled') return fehler('unfilled');
          setTimeout(() => {
            say('adStarted:' + type);
            cb.adStarted();
            setTimeout(() => {
              say('adFinished:' + type);
              cb.adFinished();
            }, cfg.adMs);
          }, 40);
        },
      },
    },
  };

  // Für den Test: Ton-Einstellung des Portals während des Spiels umschalten.
  window.__cgSetMute = (m) => {
    window.CrazyGames.SDK.game.settings.muteAudio = m;
    listeners.forEach((l) => l({ muteAudio: m, disableChat: false }));
  };
})();
