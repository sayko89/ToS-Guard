// Anahtarsız deneme/CI için OpenAI uyumlu SAHTE LLM sunucusu (gerçek model değildir).
// Kullanım: node scripts/mock-llm-server.mjs [port]  → uzantı ayarlarında baseURL = http://localhost:8788/v1
import { createServer } from 'node:http';
import { mockLLMResponse } from '../demo/mock-llm.js';

const port = +(process.argv[2] || 8788);
createServer((req, res) => {
  const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*', 'Access-Control-Allow-Methods': 'POST, OPTIONS' };
  if (req.method === 'OPTIONS') return res.writeHead(204, cors).end();
  if (req.method !== 'POST' || !req.url.endsWith('/chat/completions')) return res.writeHead(404, cors).end();
  let body = '';
  req.on('data', (c) => (body += c));
  req.on('end', () => {
    try {
      const out = mockLLMResponse(JSON.parse(body));
      res.writeHead(200, { ...cors, 'Content-Type': 'application/json' }).end(JSON.stringify(out));
    } catch (e) {
      res.writeHead(400, cors).end(String(e));
    }
  });
}).listen(port, () => console.log(`mock LLM: http://localhost:${port}/v1`));
