/* Генерирует иконки PWA в public/icons/ из одного SVG-дизайна.
   Запуск: node scripts/make-icons.mjs                                   */

import sharp from "sharp";
import { mkdir } from "node:fs/promises";

const OUT = new URL("../public/icons/", import.meta.url).pathname;

const GRADIENT = `
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#0A84FF"/>
      <stop offset="0.55" stop-color="#5E5CE6"/>
      <stop offset="1" stop-color="#BF5AF2"/>
    </linearGradient>
  </defs>`;

/** Белый глиф </> внутри квадрата 512×512. scale — для maskable-зона безопасности. */
function glyph(scale = 1) {
  const cx = 256,
    cy = 256;
  const t = `translate(${cx} ${cy}) scale(${scale}) translate(${-cx} ${-cy})`;
  return `
    <g transform="${t}" fill="none" stroke="#fff" stroke-width="38"
       stroke-linecap="round" stroke-linejoin="round">
      <polyline points="198,178 138,256 198,334"/>
      <polyline points="314,178 374,256 314,334"/>
      <line x1="286" y1="160" x2="226" y2="352"/>
    </g>`;
}

/** Обычная иконка: скруглённый квадрат (iOS-сквиркл) + глиф. */
function squircle(size, rx) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 512 512">
    ${GRADIENT}
    <rect width="512" height="512" rx="${rx}" fill="url(#g)"/>
    ${glyph(1)}
  </svg>`;
}

/** Maskable: фон на весь край, глиф меньше (зона 80%). */
function maskable(size) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 512 512">
    ${GRADIENT}
    <rect width="512" height="512" fill="url(#g)"/>
    ${glyph(0.72)}
  </svg>`;
}

/** Apple touch: квадрат без прозрачности, iOS сам скруглит. */
function apple(size) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 512 512">
    ${GRADIENT}
    <rect width="512" height="512" fill="url(#g)"/>
    ${glyph(0.92)}
  </svg>`;
}

await mkdir(OUT, { recursive: true });

const targets = [
  ["icon-192.png", squircle(192, 44)],
  ["icon-512.png", squircle(512, 112)],
  ["icon-maskable-512.png", maskable(512)],
  ["apple-touch-icon.png", apple(180)],
];

for (const [name, svg] of targets) {
  await sharp(Buffer.from(svg)).png().toFile(OUT + name);
  console.log("✓", name);
}
