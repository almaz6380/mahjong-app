import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { rmSync } from 'node:fs'
import { resolve } from 'node:path'

// ---------------------------------------------------------------------------
//  Portal-Fassung für CrazyGames: `npm run build:crazygames` → dist-crazygames/
//  (Einzelheiten in CLAUDE.md, Abschnitt „CrazyGames"). Der normale Web-Build
//  und die Store-Apps laufen unverändert über `npm run build` → dist/.
// ---------------------------------------------------------------------------
const PORTAL_OUT = 'dist-crazygames'

// Dateien aus public/, die im Portal nichts verloren haben: eigene Werbe- und
// Link-Seiten (das Portal verbietet Querverweise und fremde Anzeigen), PWA und
// Service Worker (das Spiel läuft im Rahmen der Portalseite, nicht als App).
const PORTAL_WEG = [
  '_redirects', 'ads.txt', 'app-ads.txt',
  'links.html', 'links-bg.webp', 'privacy.html', 'impressum.html', 'terms.html',
  'sw.js', 'manifest.webmanifest', 'apple-touch-icon.png', 'pwa-512.png', 'icons',
]

function portalPlugin(): Plugin {
  return {
    name: 'portal-crazygames',
    transformIndexHtml(html) {
      return html
        .replace('<html lang="de">', '<html lang="en">')
        .replace(/\s*<meta name="google-adsense-account"[^>]*>/, '')
        .replace(/\s*<link rel="manifest"[^>]*>/, '')
        .replace(/\s*<link rel="apple-touch-icon"[^>]*>/, '')
        .replace(/\s*<meta name="apple-mobile-web-app-[^>]*>/g, '')
        .replace('Steinepracht im Nebel', 'Jade Temple')
        .replace('<title>Mahjong Royale</title>', '<title>Mahjong Royale: Jade Temple</title>')
        // Das SDK MUSS von der Adresse des Portals kommen und vor dem Spiel laden.
        .replace('</title>', '</title>\n    <script src="https://sdk.crazygames.com/crazygames-sdk-v3.js"></script>')
    },
    closeBundle() {
      for (const f of PORTAL_WEG) rmSync(resolve(PORTAL_OUT, f), { recursive: true, force: true })
    },
  }
}

// base: './' ist wichtig, damit die App im Capacitor-WebView (file://) lädt —
// und damit sie im Portal unter einem beliebigen Unterordner läuft.
export default defineConfig(({ mode }) => {
  const portal = mode === 'crazygames'
  return {
    plugins: portal ? [react(), portalPlugin()] : [react()],
    base: './',
    build: {
      outDir: portal ? PORTAL_OUT : 'dist',
      // Klänge immer als echte Dateien ausliefern. Vite würde die zwei kleinsten
      // (unter 4 KB) sonst als data:-Adresse ins Skript schreiben — Portale
      // prüfen aber, ob Klangdateien im Paket liegen.
      assetsInlineLimit: (datei: string) => (datei.endsWith('.mp3') ? false : undefined),
    },
    server: { host: true },
    // Der Schalter, an dem alles hängt (src/portal/index.ts liest ihn). Im
    // normalen Build ist er leer, der Portal-Code fällt dort komplett weg.
    define: { 'import.meta.env.VITE_PORTAL': JSON.stringify(portal ? 'crazygames' : '') },
  }
})
