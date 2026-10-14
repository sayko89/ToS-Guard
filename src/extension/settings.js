// Ayarlar chrome.storage.local'da tutulur (sync DEĞİL: API anahtarı cihazlar arası senkronlanmaz).
export const DEFAULTS = {
  baseURL: 'https://api.openai.com/v1',
  model: 'gpt-4.1-mini',
  apiKey: '',
  autoAnalyze: false,
};

export async function getSettings() {
  const s = await chrome.storage.local.get(DEFAULTS);
  return { ...DEFAULTS, ...s };
}

export async function saveSettings(s) {
  await chrome.storage.local.set(s);
}

export function originPattern(baseURL) {
  const u = new URL(baseURL);
  return `${u.protocol}//${u.hostname}/*`;
}
