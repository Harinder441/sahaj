let lock = null;
let onChange = () => {};

export async function keepAwake() {
  try {
    if ('wakeLock' in navigator && !lock && document.visibilityState === 'visible') {
      lock = await navigator.wakeLock.request('screen');
      lock.addEventListener('release', () => { lock = null; onChange(false); });
    }
  } catch {
    lock = null;
  }
  onChange(!!lock);
}

export function keepAwakeWhileOpen(cb) {
  if (cb) onChange = cb;
  document.addEventListener('visibilitychange', keepAwake);
  keepAwake();
}

export const wakeLockHeld = () => !!lock;
