import { siteRoot } from './site.js';

export async function startOffline() {
  if (import.meta.env.DEV || !('serviceWorker' in navigator)) return null;
  const root = siteRoot();
  try {
    const reg = await navigator.serviceWorker.register(new URL('sw.js', root), { scope: root.href, updateViaCache: 'none' });
    // a version that finished installing during an earlier visit applies now, at open, never mid-use
    if (reg.waiting && navigator.serviceWorker.controller && performance.now() < 5000) {
      navigator.serviceWorker.addEventListener('controllerchange', () => location.reload(), { once: true });
      reg.waiting.postMessage('skip-waiting');
    }
    return reg;
  } catch {
    return null;
  }
}
