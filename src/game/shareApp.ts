// „App teilen“ (seit 1.14): öffnet das Teilen-Menü mit einem Link auf die Seite mit beiden
// Store-Knöpfen. /links ist von der WELLapps-Weiterleitung ausgenommen (public/_redirects).
import { Capacitor } from '@capacitor/core';
import { Share } from '@capacitor/share';
import { t } from '../i18n';

export const APP_LINK = 'https://mahjong.almaz6380.workers.dev/links';

/** 'shared' = Teilen-Menü abgeschlossen, 'copied' = Link in die Zwischenablage (kein Teilen-Menü),
 *  'cancelled' = abgebrochen. Ob der Empfänger etwas tut, erfährt die App nie – und soll es auch nicht. */
export async function shareApp(): Promise<'shared' | 'copied' | 'cancelled'> {
  const text = t('share.text');
  try {
    if (Capacitor.isNativePlatform()) {
      await Share.share({ title: 'Mahjong Royale', text, url: APP_LINK, dialogTitle: t('share.row') });
      return 'shared';
    }
    if (navigator.share) {
      await navigator.share({ title: 'Mahjong Royale', text, url: APP_LINK });
      return 'shared';
    }
  } catch {
    return 'cancelled';
  }
  try {
    await navigator.clipboard.writeText(`${text} ${APP_LINK}`);
    return 'copied';
  } catch {
    return 'cancelled';
  }
}
