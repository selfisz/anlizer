import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import sharp from 'sharp';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const outDir = join(root, 'public', 'icons');

const bars = (scale, maskable) => {
  const inset = maskable ? 0.22 : 0.14;
  const w = 1 - inset * 2;
  const geometry = [
    { x: 0.0, h: 0.42, fill: '#ffffff', opacity: 0.95 },
    { x: 0.26, h: 0.66, fill: '#ffffff', opacity: 0.95 },
    { x: 0.52, h: 0.52, fill: '#fbbf24', opacity: 1 },
    { x: 0.78, h: 0.84, fill: '#fbbf24', opacity: 1 },
  ];
  const barW = w * 0.18;
  const base = inset + w;
  return geometry
    .map(({ x, h, fill, opacity }) => {
      const px = (inset + x * w) * scale;
      const ph = h * w * scale;
      const py = (base * scale) - ph;
      return `<rect x="${px.toFixed(2)}" y="${py.toFixed(2)}" width="${(barW * scale).toFixed(2)}" height="${ph.toFixed(2)}" rx="${(barW * scale * 0.34).toFixed(2)}" fill="${fill}" fill-opacity="${opacity}" />`;
    })
    .join('\n    ');
};

const svg = (size, { maskable = false } = {}) => `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#6366f1" />
      <stop offset="100%" stop-color="#3730a3" />
    </linearGradient>
  </defs>
  <rect width="${size}" height="${size}" rx="${maskable ? 0 : size * 0.22}" fill="url(#bg)" />
  ${bars(size, maskable)}
</svg>`;

await mkdir(outDir, { recursive: true });

const targets = [
  { name: 'icon-192.png', size: 192, maskable: false },
  { name: 'icon-512.png', size: 512, maskable: false },
  { name: 'maskable-512.png', size: 512, maskable: true },
  { name: 'apple-touch-icon.png', size: 180, maskable: false },
];

for (const { name, size, maskable } of targets) {
  const buffer = await sharp(Buffer.from(svg(size, { maskable }))).png({ compressionLevel: 9 }).toBuffer();
  await writeFile(join(outDir, name), buffer);
  console.log(`✓ ${name} (${size}×${size})`);
}
