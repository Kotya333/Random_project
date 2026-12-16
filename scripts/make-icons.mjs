/**
 * Иконки PWA и favicon: чёрный квадрат + белый кот (контур, минимализм).
 * node scripts/make-icons.mjs
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

/** Контур кота: уши, лапы-усы — без заливок, только белый штрих. */
function catSvg({ pad = 0 } = {}) {
  const s = pad ? ` transform="translate(50 50) scale(${1 - pad}) translate(-50 -50)"` : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
  <rect width="100" height="100" fill="#000000"/>
  <g${s}>
    <g fill="none" stroke="#ffffff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">
      <path d="M30 70 V40 L38 22 L50 33 L62 22 L70 40 V70 Q70 82 58 84 L42 84 Q30 82 30 70"/>
      <path d="M50 66 v4"/>
      <path d="M50 70 Q46 75 42 72"/>
      <path d="M50 70 Q54 75 58 72"/>
      <path d="M34 60 Q20 61 13 55"/>
      <path d="M34 66 Q20 69 15 75"/>
      <path d="M66 60 Q80 61 87 55"/>
      <path d="M66 66 Q80 69 85 75"/>
    </g>
    <circle cx="41" cy="53" r="3.2" fill="#ffffff"/>
    <circle cx="59" cy="53" r="3.2" fill="#ffffff"/>
    <path d="M46.5 60.5 L53.5 60.5 L50 64.5 Z" fill="#ffffff"/>
  </g>
</svg>`;
}

async function png(svg, size) {
  return sharp(Buffer.from(svg)).resize(size, size).png().toBuffer();
}

/** Собирает .ico из PNG-буферов (корректный PNG-in-ICO). */
function makeIco(entries) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(entries.length, 4);

  const dir = [];
  const bodies = [];
  let offset = 6 + 16 * entries.length;
  for (const { size, buf } of entries) {
    const e = Buffer.alloc(16);
    e[0] = size >= 256 ? 0 : size;
    e[1] = size >= 256 ? 0 : size;
    e.writeUInt16LE(1, 4); // planes
    e.writeUInt16LE(32, 6); // bpp
    e.writeUInt32LE(buf.length, 8);
    e.writeUInt32LE(offset, 12);
    offset += buf.length;
    dir.push(e);
    bodies.push(buf);
  }
  return Buffer.concat([header, ...dir, ...bodies]);
}

mkdirSync(join(root, "public/icons"), { recursive: true });

const plain = catSvg();
const maskable = catSvg({ pad: 0.22 });

const jobs = [
  ["public/icons/icon-192.png", plain, 192],
  ["public/icons/icon-512.png", plain, 512],
  ["public/icons/icon-maskable-512.png", maskable, 512],
  ["public/icons/apple-touch-icon.png", plain, 180],
];
for (const [file, svg, size] of jobs) {
  writeFileSync(join(root, file), await png(svg, size));
  console.log("✓", file);
}

const ico = makeIco([
  { size: 16, buf: await png(plain, 16) },
  { size: 32, buf: await png(plain, 32) },
  { size: 48, buf: await png(plain, 48) },
]);
writeFileSync(join(root, "src/app/favicon.ico"), ico);
console.log("✓ src/app/favicon.ico (16/32/48)");
