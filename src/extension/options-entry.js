import { getSettings, saveSettings, originPattern } from './settings.js';

const $ = (id) => document.getElementById(id);
const status = $('status');

getSettings().then((s) => {
  $('baseURL').value = s.baseURL;
  $('model').value = s.model;
  $('apiKey').value = s.apiKey;
  $('autoAnalyze').checked = !!s.autoAnalyze;
});

$('f').addEventListener('submit', async (e) => {
  e.preventDefault();
  const s = {
    baseURL: $('baseURL').value.trim().replace(/\/+$/, ''),
    model: $('model').value.trim(),
    apiKey: $('apiKey').value.trim(),
    autoAnalyze: $('autoAnalyze').checked,
  };
  try {
    // Yalnızca seçilen LLM adresine erişim izni iste (en az yetki ilkesi).
    const granted = await chrome.permissions.request({ origins: [originPattern(s.baseURL)] });
    if (!granted) {
      status.textContent = 'Access to this address was not granted; the analysis will not work.';
      return;
    }
    await saveSettings(s);
    status.textContent = 'Saved ✓';
  } catch (err) {
    status.textContent = 'Error: ' + err.message;
  }
});
