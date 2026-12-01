// Titelbild für CrazyGames — siehe cover.html. Vorgaben des Portals:
// nur der Spielname als Text, keine Rahmen, keine Store-Logos, nichts Unscharfes,
// und alle drei Formate sollen erkennbar dasselbe Bild sein.
import { createRoot } from 'react-dom/client';
import '../../src/styles.css';
import { Tile, TileDefs } from '../../src/ui/Tile';
import tempel from '../../src/assets/home-temple.webp';

type Form = 'quer' | 'hoch' | 'quadrat';
const form = (new URLSearchParams(location.search).get('form') as Form) || 'quer';
const MASS: Record<Form, [number, number]> = { quer: [1920, 1080], hoch: [800, 1200], quadrat: [800, 800] };
const [W, H] = MASS[form];

// Der Steinhaufen: wie ein kleines Solitaire-Brett, zwei Ebenen. Positionen in
// Stein-Einheiten (Spalte, Reihe, Ebene) — dieselbe Geometrie wie Board.tsx,
// nur größer. Oben liegen die Schmuckstücke frei sichtbar, darunter der rote
// Drache: das Zeichen, das auch die Startseite trägt.
interface S { c: number; r: number; l: number; f: string }
const HAUFEN: S[] = [
  // Ebene 0 (4×3)
  { c: 0, r: 0, l: 0, f: 'm3' }, { c: 1, r: 0, l: 0, f: 'p5' }, { c: 2, r: 0, l: 0, f: 's7' }, { c: 3, r: 0, l: 0, f: 'z1' },
  { c: 0, r: 1, l: 0, f: 'treasure1' }, { c: 1, r: 1, l: 0, f: 'm8' }, { c: 2, r: 1, l: 0, f: 'p2' }, { c: 3, r: 1, l: 0, f: 'myth2' },
  { c: 0, r: 2, l: 0, f: 'p9' }, { c: 1, r: 2, l: 0, f: 's3' }, { c: 2, r: 2, l: 0, f: 'z4' }, { c: 3, r: 2, l: 0, f: 'm1' },
  // Ebene 1 (2×2, mittig)
  { c: 1, r: 0.5, l: 1, f: 'myth1' }, { c: 2, r: 0.5, l: 1, f: 'z5' },
  { c: 1, r: 1.5, l: 1, f: 'z6' }, { c: 2, r: 1.5, l: 1, f: 'treasure3' },
];

function Haufen({ tw }: { tw: number }) {
  const th = (tw * 58) / 44;
  const dx = (tw * 3.3) / 44;
  const dy = (tw * 5) / 44;
  const maxL = 1;
  return (
    <div style={{ position: 'relative', width: 4 * tw + maxL * dx, height: 3 * th + maxL * dy + th * 0.17 }}>
      {HAUFEN.map((s, i) => (
        <div
          key={i}
          className="tile solid free"
          style={{
            left: s.c * tw + s.l * dx,
            top: s.r * th - s.l * dy + maxL * dy,
            width: tw,
            height: th,
            zIndex: s.l * 100000 + Math.round(s.r * 2) * 500 + (499 - Math.round(s.c * 2)),
          }}
        >
          <Tile face={s.f} solid />
        </div>
      ))}
    </div>
  );
}

function Titel({ gross }: { gross: number }) {
  return (
    <div style={{ textAlign: form === 'quer' ? 'left' : 'center', lineHeight: 1 }}>
      <div
        style={{
          fontSize: gross * 0.42, fontWeight: 800, letterSpacing: '0.34em', color: '#6fd3a0',
          textShadow: '0 4px 18px rgba(0,0,0,.55)', marginBottom: gross * 0.1,
          // der Sperrsatz hängt hinter dem letzten Buchstaben — bei mittigem Satz ausgleichen
          marginRight: form === 'quer' ? 0 : '-0.34em',
        }}
      >
        MAHJONG
      </div>
      <div
        style={{
          fontSize: gross, fontWeight: 900, letterSpacing: '0.01em',
          background: 'linear-gradient(180deg, #fff6dc 0%, #f1dca4 52%, #c9962a 100%)',
          WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent',
          filter: 'drop-shadow(0 6px 14px rgba(0,0,0,.6))',
        }}
      >
        ROYALE
      </div>
      {/* Zusatz des Portal-Namens „Mahjong Royale: Jade Temple" — auf CrazyGames gibt es
          schon ein „Mahjong Royal"; der Zusatz gehört dort zum Titel und damit aufs Cover. */}
      <div
        style={{
          display: 'flex', alignItems: 'center', gap: gross * 0.12, marginTop: gross * 0.17,
          justifyContent: form === 'quer' ? 'flex-start' : 'center',
          fontSize: gross * 0.27, fontWeight: 700, letterSpacing: '0.3em', color: '#f4ecd8',
          textShadow: '0 3px 12px rgba(0,0,0,.7)',
        }}
      >
        <span style={{ width: gross * 0.3, height: Math.max(2, gross * 0.016), background: '#c9962a', borderRadius: 2 }} />
        <span style={{ marginRight: '-0.3em' }}>JADE TEMPLE</span>
        <span style={{ width: gross * 0.3, height: Math.max(2, gross * 0.016), background: '#c9962a', borderRadius: 2, marginLeft: '0.3em' }} />
      </div>
    </div>
  );
}

function Cover() {
  // Das Tempelbild ist hochkant (704×1520). Im Querformat steht es deshalb als
  // Streifen links und läuft weich in die Grundfarbe aus, statt auf fast das
  // Dreifache aufgeblasen zu werden.
  const maske = 'linear-gradient(90deg, #000 0%, #000 52%, transparent 100%)';
  const bg =
    form === 'quer'
      ? { right: 'auto', width: 900, backgroundImage: `url(${tempel})`, backgroundSize: 'cover', backgroundPosition: 'center 16%',
          WebkitMaskImage: maske, maskImage: maske }
      : { backgroundImage: `url(${tempel})`, backgroundSize: 'cover', backgroundPosition: 'center 22%' };
  const glow = form === 'quer' ? '68% 52%' : form === 'hoch' ? '50% 64%' : '50% 62%';
  return (
    <div style={{ position: 'relative', width: W, height: H, overflow: 'hidden', background: 'linear-gradient(160deg, #0d2a20 0%, #0b1f1a 55%, #071512 100%)', fontFamily: "'Inter var', sans-serif" }}>
      <TileDefs />
      <div style={{ position: 'absolute', inset: 0, ...bg }} />
      <div style={{ position: 'absolute', inset: 0, background: `radial-gradient(circle at ${glow}, rgba(111, 211, 160, .30), transparent 46%)` }} />
      <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(5,14,11,.55) 0%, transparent 30%, transparent 62%, rgba(5,14,11,.72) 100%)' }} />
      {form === 'quer' && (
        <>
          <div style={{ position: 'absolute', left: 116, top: 0, bottom: 0, display: 'flex', alignItems: 'center' }}>
            <Titel gross={186} />
          </div>
          <div style={{ position: 'absolute', right: 130, top: 0, bottom: 0, display: 'flex', alignItems: 'center', filter: 'drop-shadow(0 40px 50px rgba(0,0,0,.55))' }}>
            <div style={{ transform: 'rotate(-4deg)' }}><Haufen tw={190} /></div>
          </div>
        </>
      )}
      {form === 'hoch' && (
        <>
          <div style={{ position: 'absolute', left: 0, right: 0, top: 70, display: 'flex', justifyContent: 'center' }}>
            <Titel gross={160} />
          </div>
          <div style={{ position: 'absolute', left: 0, right: 0, top: 452, display: 'flex', justifyContent: 'center', filter: 'drop-shadow(0 34px 44px rgba(0,0,0,.6))' }}>
            <div style={{ transform: 'rotate(-4deg)' }}><Haufen tw={158} /></div>
          </div>
        </>
      )}
      {form === 'quadrat' && (
        <>
          <div style={{ position: 'absolute', left: 0, right: 0, top: 36, display: 'flex', justifyContent: 'center' }}>
            <Titel gross={116} />
          </div>
          <div style={{ position: 'absolute', left: 0, right: 0, top: 318, display: 'flex', justifyContent: 'center', filter: 'drop-shadow(0 28px 38px rgba(0,0,0,.6))' }}>
            <div style={{ transform: 'rotate(-4deg)' }}><Haufen tw={106} /></div>
          </div>
        </>
      )}
    </div>
  );
}

// styles.css sperrt Scrollen und setzt den Tempel als Seitenhintergrund — beides hier neutralisieren.
document.documentElement.style.background = '#000';
document.body.style.cssText = 'margin:0;overflow:auto;background:#000';
createRoot(document.getElementById('cover')!).render(<Cover />);
