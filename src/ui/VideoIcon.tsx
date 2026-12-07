// Symbol für „Belohnung per Video". In der Portal-Fassung kann das Portal die
// Anzeigen abgeschaltet haben (Testlauf) — dann gibt es die Belohnung ohne
// Video, und ein Kamera-Symbol wäre gelogen. Siehe src/portal/index.ts.
import { useSyncExternalStore } from 'react';
import { Icon } from './Icon';
import { IS_PORTAL, rewardIsFree, subscribeRewardFree } from '../portal';

const nie = () => () => {};

/** true = Belohnungen gibt es gerade ohne Video (Portal-Fassung, WELLapps). */
export function useRewardFree(): boolean {
  return useSyncExternalStore(IS_PORTAL ? subscribeRewardFree : nie, rewardIsFree, rewardIsFree);
}

export function VideoIcon({ size }: { size?: number }) {
  const free = useRewardFree();
  return <Icon name={free ? 'sparkle' : 'video'} size={size} />;
}
