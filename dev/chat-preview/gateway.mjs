import { createServer as createHttpServer, request } from 'node:http';
import { createServer as createHttpsServer } from 'node:https';
import { readFileSync } from 'node:fs';

const webhookSecret = process.env.CHAT_N8N_WEBHOOK_SECRET;
if (!webhookSecret) throw new Error('Preview webhook secret is required.');

const ai = createHttpServer((req, res) => {
  if (req.method !== 'POST' || req.url !== '/v1/responses') {
    res.writeHead(404).end();
    return;
  }
  let input = '';
  req.setEncoding('utf8');
  req.on('data', (chunk) => {
    input += chunk;
    if (input.length > 200_000) req.destroy();
  });
  req.on('end', () => {
    const text = input.toLowerCase();
    const answer = text.includes('supplier')
      ? 'Local preview: what services does your business supply?'
      : text.includes('website') || text.includes('online presence')
        ? 'Local preview: what kind of website does your business need?'
        : 'Local preview: what kind of customers would you like to reach?';
    const events = [
      { type: 'response.created', response: { id: 'resp_preview', created_at: 1, model: 'gpt-4o-mini' } },
      { type: 'response.output_item.added', output_index: 0, item: { type: 'message', id: 'msg_preview' } },
      { type: 'response.output_text.delta', item_id: 'msg_preview', output_index: 0, delta: answer },
      { type: 'response.output_item.done', output_index: 0, item: { type: 'message', id: 'msg_preview' } },
      { type: 'response.completed', response: {} }
    ];
    res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store' });
    for (const event of events) res.write(`data: ${JSON.stringify(event)}\n\n`);
    res.end('data: [DONE]\n\n');
  });
});

const webhook = createHttpsServer(
  {
    key: readFileSync('/opt/chat-preview/key.pem'),
    cert: readFileSync('/opt/chat-preview/cert.pem')
  },
  (req, res) => {
    if (
      req.method !== 'POST' ||
      req.url !== '/webhook/gmo-chat-preview' ||
      req.headers.authorization !== `Bearer ${webhookSecret}` ||
      !req.headers['idempotency-key']
    ) {
      res.writeHead(403).end();
      return;
    }
    const upstream = request(
      {
        hostname: 'n8n',
        port: 5678,
        method: req.method,
        path: req.url,
        headers: req.headers
      },
      (response) => {
        res.writeHead(response.statusCode ?? 502, response.headers);
        response.pipe(res);
      }
    );
    upstream.on('error', (error) => {
      console.error('Preview n8n webhook failed:', error.message);
      if (!res.headersSent) res.writeHead(502);
      res.end();
    });
    req.pipe(upstream);
  }
);

ai.listen(8080, '0.0.0.0');
webhook.listen(8443, '0.0.0.0');
