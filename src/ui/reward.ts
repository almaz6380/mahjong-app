// Belohntes Video anbieten und dabei IMMER Rückmeldung geben.
//
// Vorher riefen die Modi `showRewarded()` direkt auf und stiegen bei `false`
// wortlos aus — für den Spieler sah jeder Fehlschlag so aus, als hätte die App
// die Belohnung geschluckt (genau der gemeldete Fehler beim Mischen).
// Rückgabe true = Belohnung verdient, der Aufrufer darf gutschreiben.

import { requestReward, type RewardOutcome } from '../ads/admob';
import { showToast } from './ToastHost';
import { t } from '../i18n';
import { IS_PORTAL, lastRewardFail } from '../portal';
import { pt } from '../portal/texts';

/** Meldung, wenn die Belohnung ausbleibt — im Portal mit eigenem Hinweis bei Werbeblocker. */
export function rewardFailText(outcome: RewardOutcome): string {
  if (IS_PORTAL && lastRewardFail() === 'adblock') return pt('adblock');
  return t(outcome === 'aborted' ? 'game.rewardAborted' : 'game.rewardUnavailable');
}

export async function watchRewardedAd(): Promise<boolean> {
  const outcome = await requestReward();
  if (outcome === 'earned') return true;
  showToast(rewardFailText(outcome));
  return false;
}
