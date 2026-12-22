import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const ORANGE = '#ff6b2c';
const INK = '#18213a';
const CREAM = '#fff8ee';
const TEAL = '#2a9d8f';

/**
 * Рисует фирменный значок: оранжевый фон, кремовый круг-жетон,
 * буква «С» в виде дуги и бирюзовая точка. Без шрифтов, поэтому
 * одинаково выглядит на любом устройстве.
 */
function badgeSvg({
  size = 1024,
  background = true,
  radius = 330,
  stroke = 48,
  shadow = true,
  sparkles = true,
} = {}) {
  const k = radius / 330;
  const r = Math.round(330 * k);
  const sw = Math.round(48 * k);
  const shadowDx = Math.round(18 * k);
  const shadowDy = Math.round(22 * k);
  const letterR = Math.round(183 * k);
  const letterStroke = Math.round(108 * k);
  const startX = 512 + Math.round(164 * k);
  const startY = 512 - Math.round(82 * k);
  const endY = 512 + Math.round(82 * k);
  const dotX = 512 + Math.round(216 * k);
  const dotY = 512;
  const dotR = Math.round(30 * k);
  const dotStroke = Math.round(18 * k);

  const backdrop = shadow
    ? `<circle cx="${512 + shadowDx}" cy="${512 + shadowDy}" r="${r}" fill="${INK}"/>`
    : '';

  const decor = sparkles
    ? `
      <circle cx="${512 + Math.round(262 * k)}" cy="${512 - Math.round(262 * k)}" r="${Math.round(18 * k)}" fill="${ORANGE}" stroke="${INK}" stroke-width="${Math.round(12 * k)}"/>
      <circle cx="${512 - Math.round(280 * k)}" cy="${512 + Math.round(258 * k)}" r="${Math.round(12 * k)}" fill="${TEAL}" stroke="${INK}" stroke-width="${Math.round(10 * k)}"/>
    `
    : '';

  const content = `
    ${backdrop}
    <circle cx="512" cy="512" r="${r}" fill="${CREAM}" stroke="${INK}" stroke-width="${sw}"/>
    <path d="M ${startX} ${startY} A ${letterR} ${letterR} 0 1 0 ${startX} ${endY}" fill="none" stroke="${INK}" stroke-width="${letterStroke}" stroke-linecap="round"/>
    <circle cx="${dotX}" cy="${dotY}" r="${dotR}" fill="${TEAL}" stroke="${INK}" stroke-width="${dotStroke}"/>
    ${decor}
  `;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 1024 1024">
    ${background ? `<rect width="1024" height="1024" fill="${ORANGE}"/>` : ''}
    ${content}
  </svg>`;
}

function splashSvg(size = 2732) {
  const scale = 1.02;
  const offset = (size - 1024 * scale) / 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
    <rect width="${size}" height="${size}" fill="${ORANGE}"/>
    <g transform="translate(${offset} ${offset}) scale(${scale})">
      ${badgeSvg({ size: 1024, background: false, radius: 330, stroke: 48, shadow: true, sparkles: true })
        .replace(/^<svg[^>]*>/, '')
        .replace(/<\/svg>$/, '')}
    </g>
  </svg>`;
}

async function render(svg, outPath, size) {
  await mkdir(path.dirname(outPath), { recursive: true });
  await sharp(Buffer.from(svg), { density: 144 })
    .resize(size, size, { fit: 'cover' })
    .png()
    .toFile(outPath);
  console.log('icon:', outPath, `${size}x${size}`);
}

const pwaMaster = badgeSvg({ size: 1024, background: true, radius: 330, stroke: 48, shadow: true, sparkles: true });
const foregroundMaster = badgeSvg({ size: 1024, background: false, radius: 286, stroke: 44, shadow: true, sparkles: false });
const backgroundMaster = `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024"><rect width="1024" height="1024" fill="${ORANGE}"/></svg>`;

await render(pwaMaster, 'public/icons/icon-192.png', 192);
await render(pwaMaster, 'public/icons/icon-512.png', 512);
await render(pwaMaster, 'public/icons/icon-maskable-512.png', 512);
await render(pwaMaster, 'public/icons/apple-touch-icon.png', 180);
await render(pwaMaster, 'public/icons/favicon-32.png', 32);

await render(pwaMaster, 'assets/icon-only.png', 1024);
await render(foregroundMaster, 'assets/icon-foreground.png', 1024);
await render(backgroundMaster, 'assets/icon-background.png', 1024);
await render(splashSvg(2732), 'assets/splash.png', 2732);
await render(splashSvg(2732), 'assets/splash-dark.png', 2732);

console.log('Готово.');
