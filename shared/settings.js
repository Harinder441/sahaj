// Family settings live only in this device's local storage, one key per app.
const key = (app) => `sahaj.${app}`;

export function loadSettings(app, defaults) {
  try {
    const saved = JSON.parse(localStorage.getItem(key(app)) || '{}');
    return { ...defaults, ...(saved && typeof saved === 'object' ? saved : {}) };
  } catch {
    return { ...defaults };
  }
}

export function saveSettings(app, value) {
  try { localStorage.setItem(key(app), JSON.stringify(value)); return true; } catch { return false; }
}
