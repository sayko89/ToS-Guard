import { LLM_RESPONSE_SCHEMA } from './schema.js';

// OpenAI uyumlu Chat Completions istemcisi (OpenAI, OpenRouter, DashScope/Qwen, Ollama, vLLM...).
// page-agent ile aynı yapılandırma üçlüsünü kullanır: baseURL, model, apiKey.
// Anahtar yalnızca uzantının service worker'ında kullanılır; sayfaya hiç enjekte edilmez.

export class LLMError extends Error {
  constructor(message, { status, retryable } = {}) {
    super(message);
    this.status = status;
    this.retryable = !!retryable;
  }
}

/**
 * @param {{baseURL:string, model:string, apiKey:string, timeoutMs?:number}} cfg
 * @param {{system:string, user:string}} msg
 * @param {typeof fetch} fetchImpl
 * @returns {Promise<{raw:string, mode:string, usage?:object}>}
 */
export async function callLLM(cfg, msg, fetchImpl = fetch) {
  if (!cfg?.apiKey) throw new LLMError('The LLM API key is not set.');
  const url = cfg.baseURL.replace(/\/+$/, '') + '/chat/completions';
  const messages = [
    { role: 'system', content: msg.system },
    { role: 'user', content: msg.user },
  ];
  const base = { model: cfg.model, messages, temperature: 0 };

  const strict = {
    ...base,
    response_format: {
      type: 'json_schema',
      json_schema: { name: 'tos_risk_report', strict: true, schema: LLM_RESPONSE_SCHEMA },
    },
  };
  try {
    return { ...(await post(url, cfg, strict, fetchImpl)), mode: 'json_schema' };
  } catch (e) {
    // Bazı sağlayıcılar json_schema desteklemez → json_object + şema metni ile tekrar dene.
    if (e.status !== 400 && e.status !== 422) throw e;
  }
  const loose = {
    ...base,
    messages: [
      { role: 'system', content: msg.system + '\n\nReturn only a single JSON object that follows this JSON schema:\n' + JSON.stringify(LLM_RESPONSE_SCHEMA) },
      { role: 'user', content: msg.user },
    ],
    response_format: { type: 'json_object' },
  };
  return { ...(await post(url, cfg, loose, fetchImpl)), mode: 'json_object' };
}

async function post(url, cfg, body, fetchImpl) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), cfg.timeoutMs ?? 90000);
  let res;
  try {
    res = await fetchImpl(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${cfg.apiKey}` },
      body: JSON.stringify(body),
      signal: ctrl.signal,
    });
  } catch (e) {
    throw new LLMError(`LLM request failed: ${e.name === 'AbortError' ? 'timed out' : e.message}`, { retryable: true });
  } finally {
    clearTimeout(t);
  }
  const text = await res.text();
  if (!res.ok) {
    throw new LLMError(`LLM HTTP ${res.status}: ${text.slice(0, 200)}`, { status: res.status, retryable: res.status === 429 || res.status >= 500 });
  }
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    throw new LLMError('The LLM response is not JSON.');
  }
  const raw = data?.choices?.[0]?.message?.content;
  if (typeof raw !== 'string') throw new LLMError('The LLM response has no content.');
  return { raw, usage: data.usage };
}

/** Model çıktısını JSON'a çevirir; kod çiti (```json) varsa ayıklar. Başarısızsa null. */
export function parseModelJSON(raw) {
  const s = raw.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
  try {
    return JSON.parse(s);
  } catch {
    const a = s.indexOf('{');
    const b = s.lastIndexOf('}');
    if (a >= 0 && b > a) {
      try {
        return JSON.parse(s.slice(a, b + 1));
      } catch {
        /* düş */
      }
    }
    return null;
  }
}
