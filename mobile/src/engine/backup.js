// OTOMATİK KOPYA: engine/backup.mjs. Elle düzenleme; `npm run sync-engine` ile yenile.
/**
 * Bulut yedeğinin karar kuralı: hiçbir taraftaki veri sormadan ezilmez.
 * `lastStamp`: bu cihazın buluttan en son gördüğü/yazdığı zaman; hesap bağlı değilse null.
 */
export function hasUserData(state) {
  if (!state) return false;
  return !!(state.onboarded || state.pantry?.length || state.saved?.length || state.cookLog?.length || Object.keys(state.plan ?? {}).length || state.extras?.length || state.gatherings?.length || state.ownRecipes?.length || state.collections?.length || Object.keys(state.prices ?? {}).length);
}

/** 'upload' | 'restore' | 'none' | 'ask' */
export function backupAction({ local, remoteStamp, lastStamp }) {
  const has = hasUserData(local);
  if (!remoteStamp) return has ? 'upload' : 'none';
  if (lastStamp) return lastStamp !== remoteStamp ? 'ask' : has ? 'upload' : 'ask';
  return has ? 'ask' : 'restore';
}
