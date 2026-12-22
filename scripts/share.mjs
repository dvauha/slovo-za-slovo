import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import qrcode from 'qrcode-terminal';

const PORT = Number(process.env.PORT || 4173);
const HOST = '0.0.0.0';
const DIST_DIR = path.resolve('dist');
const INDEX_FILE = path.join(DIST_DIR, 'index.html');

if (!fs.existsSync(INDEX_FILE)) {
  console.error('Не найден dist/index.html. Сначала выполните: npm run build');
  process.exit(1);
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.apk': 'application/vnd.android.package-archive',
  '.txt': 'text/plain; charset=utf-8',
};

function getLanAddresses() {
  const result = [];
  for (const entries of Object.values(os.networkInterfaces())) {
    for (const entry of entries ?? []) {
      if (entry.family === 'IPv4' && !entry.internal) result.push(entry.address);
    }
  }
  return result;
}

function sendFile(res, filePath) {
  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(200, {
    'Content-Type': MIME[ext] ?? 'application/octet-stream',
    'Cache-Control': 'no-cache',
    'X-Content-Type-Options': 'nosniff',
  });
  fs.createReadStream(filePath).pipe(res);
}

const server = http.createServer((req, res) => {
  let pathname;
  try {
    pathname = decodeURIComponent(new URL(req.url ?? '/', 'http://localhost').pathname);
  } catch {
    res.writeHead(400);
    res.end('Bad request');
    return;
  }

  const relativePath = pathname.replace(/^\/+/, '') || 'index.html';
  const filePath = path.resolve(DIST_DIR, relativePath);
  if (filePath !== DIST_DIR && !filePath.startsWith(DIST_DIR + path.sep)) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }

  if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
    sendFile(res, filePath);
    return;
  }

  // Для клиентских маршрутов без расширения отдаём приложение.
  if (!path.extname(relativePath)) {
    sendFile(res, INDEX_FILE);
    return;
  }

  res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end('Файл не найден');
});

server.listen(PORT, HOST, () => {
  const localUrl = `http://localhost:${PORT}/`;
  const lanUrls = getLanAddresses().map((ip) => `http://${ip}:${PORT}/`);
  console.log('');
  console.log('  «Слово за слово» запущено.');
  console.log(`  На этом компьютере: ${localUrl}`);
  if (lanUrls.length > 0) {
    console.log('');
    console.log('  На телефоне (нужен тот же Wi-Fi):');
    for (const url of lanUrls) console.log(`  ${url}`);
    console.log('');
    qrcode.generate(lanUrls[0], { small: true });
  } else {
    console.log('  Не удалось определить адрес в локальной сети. Проверьте подключение к Wi-Fi.');
  }
  console.log('  Не закрывайте это окно, пока ребёнок занимается.');
  console.log('');
});

server.on('error', (error) => {
  if (error.code === 'EADDRINUSE') {
    console.error(`Порт ${PORT} уже занят. Закройте другое окно с приложением или запустите с другим портом:`);
    console.error('  set PORT=4174 && node scripts/share.mjs');
  } else {
    console.error(error);
  }
  process.exit(1);
});
