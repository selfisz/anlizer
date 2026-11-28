import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import sharp from 'sharp';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const iconDir = join(root, 'public', 'icons');
const splashDir = join(root, 'public', 'splash');

const BRAND_FROM = '#6366f1';
const BRAND_TO = '#3730a3';
const LIGHT_BG = '#f6f7fb';
const DARK_BG = '#090d18';

/** Cztery słupki wykresu — znak aplikacji, rysowany proporcjonalnie do rozmiaru kafelka. */
const bars = (size, inset) => {
  const width = 1 - inset * 2;
  const barWidth = width * 0.18;
  const base = inset + width;
  return [
    { x: 0.0, h: 0.42, fill: '#ffffff', opacity: 0.95 },
    { x: 0.26, h: 0.66, fill: '#ffffff', opacity: 0.95 },
    { x: 0.52, h: 0.52, fill: '#fbbf24', opacity: 1 },
    { x: 0.78, h: 0.84, fill: '#fbbf24', opacity: 1 },
  ]
    .map(({ x, h, fill, opacity }) => {
      const px = (inset + x * width) * size;
      const ph = h * width * size;
      const py = base * size - ph;
      return `<rect x="${px.toFixed(2)}" y="${py.toFixed(2)}" width="${(barWidth * size).toFixed(2)}" height="${ph.toFixed(2)}" rx="${(barWidth * size * 0.34).toFixed(2)}" fill="${fill}" fill-opacity="${opacity}" />`;
    })
    .join('\n    ');
};

const iconSvg = (size, { radius, inset }) => `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${BRAND_FROM}" />
      <stop offset="100%" stop-color="${BRAND_TO}" />
    </linearGradient>
  </defs>
  <rect width="${size}" height="${size}" rx="${radius * size}" fill="url(#bg)" />
  ${bars(size, inset)}
</svg>`;

/**
 * Ekran startowy iOS: tło w kolorze motywu i wyśrodkowany znak aplikacji.
 * Bez tekstu, bo renderer SVG w sharp nie ma gwarantowanego dostępu do czcionek systemu.
 */
const splashSvg = (width, height, background) => {
  const tile = Math.round(Math.min(width, height) * 0.24);
  const radius = tile * 0.22;
  const x = Math.round((width - tile) / 2);
  const y = Math.round((height - tile) / 2);
  const barsMarkup = bars(tile, 0.16)
    .split('\n')
    .map((line) => line.trim())
    .join('\n    ');

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <defs>
    <linearGradient id="tile" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${BRAND_FROM}" />
      <stop offset="100%" stop-color="${BRAND_TO}" />
    </linearGradient>
  </defs>
  <rect width="${width}" height="${height}" fill="${background}" />
  <g transform="translate(${x} ${y})">
    <rect width="${tile}" height="${tile}" rx="${radius}" fill="url(#tile)" />
    ${barsMarkup}
  </g>
</svg>`;
};

/**
 * Rozmiary ekranów startowych w pikselach urządzenia, od iPhone'a SE po 16 Pro Max.
 * `width`/`height` to punkty CSS, `ratio` to gęstość — z nich powstaje zapytanie medialne w index.html.
 */
export const SPLASH_TARGETS = [
  { width: 440, height: 956, ratio: 3, devices: 'iPhone 16 Pro Max' },
  { width: 402, height: 874, ratio: 3, devices: 'iPhone 16 Pro' },
  { width: 430, height: 932, ratio: 3, devices: 'iPhone 16 Plus, 15 Pro Max, 15 Plus, 14 Pro Max' },
  { width: 393, height: 852, ratio: 3, devices: 'iPhone 16, 15 Pro, 15, 14 Pro' },
  { width: 428, height: 926, ratio: 3, devices: 'iPhone 14 Plus, 13 Pro Max, 12 Pro Max' },
  { width: 390, height: 844, ratio: 3, devices: 'iPhone 14, 13, 13 Pro, 12, 12 Pro' },
  { width: 375, height: 812, ratio: 3, devices: 'iPhone 13 mini, 12 mini, 11 Pro, XS, X' },
  { width: 414, height: 896, ratio: 3, devices: 'iPhone 11 Pro Max, XS Max' },
  { width: 414, height: 896, ratio: 2, devices: 'iPhone 11, XR' },
  { width: 414, height: 736, ratio: 3, devices: 'iPhone 8 Plus' },
  { width: 375, height: 667, ratio: 2, devices: 'iPhone SE (2. i 3. gen.), 8, 7' },
];

const run = async () => {
  await mkdir(iconDir, { recursive: true });
  await mkdir(splashDir, { recursive: true });

  const icons = [
    { name: 'icon-192.png', size: 192, radius: 0.22, inset: 0.14, opaque: false },
    { name: 'icon-512.png', size: 512, radius: 0.22, inset: 0.14, opaque: false },
    { name: 'maskable-512.png', size: 512, radius: 0, inset: 0.22, opaque: true },
    // iOS sam zaokrągla ikonę i nie akceptuje przezroczystości, więc pełny kafelek bez kanału alfa.
    { name: 'apple-touch-icon.png', size: 180, radius: 0, inset: 0.16, opaque: true },
  ];

  for (const { name, size, radius, inset, opaque } of icons) {
    let pipeline = sharp(Buffer.from(iconSvg(size, { radius, inset })));
    if (opaque) pipeline = pipeline.flatten({ background: BRAND_FROM });
    const buffer = await pipeline.png({ compressionLevel: 9 }).toBuffer();
    await writeFile(join(iconDir, name), buffer);
    console.log(`✓ icons/${name} (${size}×${size}${opaque ? ', bez kanału alfa' : ''})`);
  }

  for (const target of SPLASH_TARGETS) {
    const pixelWidth = target.width * target.ratio;
    const pixelHeight = target.height * target.ratio;
    for (const [suffix, background] of [
      ['', LIGHT_BG],
      ['-dark', DARK_BG],
    ]) {
      const name = `apple-splash-${pixelWidth}x${pixelHeight}${suffix}.png`;
      const buffer = await sharp(Buffer.from(splashSvg(pixelWidth, pixelHeight, background)))
        .flatten({ background })
        .png({ compressionLevel: 9, palette: true, quality: 90 })
        .toBuffer();
      await writeFile(join(splashDir, name), buffer);
    }
    console.log(`✓ splash ${pixelWidth}×${pixelHeight} — ${target.devices}`);
  }
};

await run();
