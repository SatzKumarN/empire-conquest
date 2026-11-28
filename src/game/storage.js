export function storageKey(cultureId) {
  return `empire-conquest:${cultureId}`;
}

export function readProgress(storage, cultureId) {
  try {
    const raw = storage?.getItem?.(storageKey(cultureId));
    const data = raw ? JSON.parse(raw) : {};
    const best = Number(data.best);
    return {
      best: Number.isFinite(best) && best > 0 ? Math.floor(best) : 0,
      empire: Boolean(data.empire),
    };
  } catch {
    return { best: 0, empire: false };
  }
}

export function writeProgress(storage, cultureId, progress) {
  try {
    storage?.setItem?.(
      storageKey(cultureId),
      JSON.stringify({
        best: progress.best,
        empire: Boolean(progress.empire),
      }),
    );
  } catch {
    // Private browsing can refuse the write. The run still plays.
  }
}
