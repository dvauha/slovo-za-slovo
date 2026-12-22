import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import qrcode from 'qrcode-terminal';

const PORT = Number(process.env.PORT || 4173);
const HOST = '0.0.0.0';
const DIST_FILE = path.resolve('dist/index.html');

if (!fs.existsSync(DIST_FILE)) {
  console.error('Не найден dist/index.html. Сначала выполните: npm run build');
  process.exit(1);
}

function getLanAddresses() {
  const result = [];
  for (const entries of Object.values(os.networkInterfaces())) {
    for (const entry of entries ?? []) {
      if (entry.family === 'IPv4' && !entry.internal) result.push(entry.address);
    }
  }
  return result;
}

const html = fs.readFileSync(DIST_FILE);

const server = http.createServer((req, res) => {
  if (req.url === '/favicon.ico') {
    res.writeHead(204);
    res.end();
    return;
  }
  res.writeHead(200, {
    'Content-Type': 'text/html; charset=utf-8',
    'Cache-Control': 'no-cache',
    'X-Content-Type-Options': 'nosniff',
  });
  res.end(html);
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
