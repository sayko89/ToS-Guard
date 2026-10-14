// Test yardımcıları: sahte (mock) OpenAI uyumlu sunucu yanıtları.

export const CFG = { baseURL: 'https://llm.test/v1', model: 'test-model', apiKey: 'sk-test' };

export function llmReply(obj) {
  return { choices: [{ message: { content: typeof obj === 'string' ? obj : JSON.stringify(obj) } }] };
}

/** Sıralı yanıt veren sahte fetch. Her çağrının gövdesini calls dizisine kaydeder. */
export function mockFetch(responses) {
  const calls = [];
  let i = 0;
  const fn = async (url, init) => {
    calls.push({ url, body: JSON.parse(init.body) });
    const r = typeof responses === 'function' ? responses(calls.at(-1), calls.length - 1) : responses[Math.min(i++, responses.length - 1)];
    const status = r.status || 200;
    const body = r.status ? r.body : r;
    return { ok: status < 400, status, text: async () => (typeof body === 'string' ? body : JSON.stringify(body)) };
  };
  fn.calls = calls;
  return fn;
}

export const PARAGRAPHS = [
  'Akış+ Abonelik Koşulları',
  'Aboneliğiniz, siz iptal edene kadar her ay otomatik olarak yenilenir ve kayıtlı kartınızdan ücret tahsil edilir.',
  'Akış+ abonelik ücretlerini önceden bildirimde bulunarak dilediği zaman değiştirme hakkını saklı tutar.',
  'Ödenen ücretler, yürürlükteki mevzuatın zorunlu kıldığı haller dışında iade edilmez.',
  'Hesabınızı herhangi bir zamanda ve herhangi bir sebeple, önceden bildirimde bulunmaksızın askıya alabilir veya kapatabiliriz.',
  'Yüklediğiniz içerikler için bize dünya çapında, telifsiz, alt lisanslanabilir ve devredilebilir bir kullanım lisansı vermiş olursunuz.',
  'Bize ulaşmak için destek@akis.example adresine yazabilirsiniz.',
];
