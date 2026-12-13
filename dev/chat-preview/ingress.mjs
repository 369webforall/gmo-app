import { createServer, request } from 'node:http';

function proxy(hostname, port, listenPort) {
  const server = createServer((req, res) => {
    const upstream = request(
      { hostname, port, method: req.method, path: req.url, headers: req.headers },
      (response) => {
        res.writeHead(response.statusCode ?? 502, response.headers);
        response.pipe(res);
      }
    );
    upstream.on('error', (error) => {
      console.error(`Preview proxy to ${hostname} failed:`, error.message);
      if (!res.headersSent) res.writeHead(502);
      res.end();
    });
    req.pipe(upstream);
  });

  server.on('upgrade', (req, socket, head) => {
    const upstream = request({ hostname, port, method: req.method, path: req.url, headers: req.headers });
    upstream.on('upgrade', (response, upstreamSocket, upstreamHead) => {
      socket.write(`HTTP/1.1 ${response.statusCode} ${response.statusMessage}\r\n`);
      for (let i = 0; i < response.rawHeaders.length; i += 2) {
        socket.write(`${response.rawHeaders[i]}: ${response.rawHeaders[i + 1]}\r\n`);
      }
      socket.write('\r\n');
      if (upstreamHead.length) socket.write(upstreamHead);
      if (head.length) upstreamSocket.write(head);
      socket.pipe(upstreamSocket).pipe(socket);
    });
    upstream.on('response', () => socket.destroy());
    upstream.on('error', (error) => {
      console.error(`Preview upgrade to ${hostname} failed:`, error.message);
      socket.destroy();
    });
    upstream.end();
  });

  server.listen(listenPort, '0.0.0.0');
}

proxy('web', 3000, 8090);
proxy('n8n', 5678, 8091);
