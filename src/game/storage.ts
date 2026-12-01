// Speicher für Fortschritt und laufendes Spiel.
//
// Überall ist das @capacitor/preferences (nativ der App-Speicher, im Web
// localStorage) — unverändert. Nur die Portal-Fassung weicht ab: CrazyGames
// verlangt für Spielstände das Data-Modul seines SDK. Es hängt den Stand an das
// Konto des Spielers (gleicher Stand auf Handy und Rechner) und legt ihn für
// Gäste im Browser ab. Im Einreich-Formular ist dafür „Yes, using the Data
// Module" gewählt; ohne diese Angabe schaltet das Portal das Modul ab.
//
// Ist das Data-Modul nicht nutzbar (SDK nicht geladen, Modul abgeschaltet),
// bleibt es beim lokalen Speicher — siehe portalData() in src/portal/index.ts.
// Liegt dort ein Stand, das Data-Modul ist aber leer, wird er einmal
// hinübergetragen: sonst wäre der Fortschritt weg, sobald das SDK nach einer
// Sitzung ohne SDK wieder da ist.
import { Preferences as Cap } from '@capacitor/preferences';
import { IS_PORTAL, portalData } from '../portal';

interface Speicher {
  get(o: { key: string }): Promise<{ value: string | null }>;
  set(o: { key: string; value: string }): Promise<void>;
  remove(o: { key: string }): Promise<void>;
}

const portal: Speicher = {
  async get({ key }) {
    const d = portalData();
    if (!d) return Cap.get({ key });
    const wert = d.getItem(key);
    if (wert != null) return { value: wert };
    const lokal = (await Cap.get({ key }).catch(() => ({ value: null }))).value;
    if (lokal != null) d.setItem(key, lokal);
    return { value: lokal };
  },
  async set({ key, value }) {
    const d = portalData();
    if (d) d.setItem(key, value);
    else await Cap.set({ key, value });
  },
  async remove({ key }) {
    const d = portalData();
    if (d) d.removeItem(key);
    // Lokal immer mit löschen — sonst trüge get() den alten Stand wieder hinüber.
    await Cap.remove({ key }).catch(() => {});
  },
};

// ⚠ `Cap` ist ein Capacitor-Plugin-Proxy: nie awaiten, nie aus einer
// async-Funktion zurückgeben (er sähe wie ein Thenable aus und hinge für immer).
// Hier wird er nur zugewiesen.
export const Preferences: Speicher = IS_PORTAL ? portal : Cap;
