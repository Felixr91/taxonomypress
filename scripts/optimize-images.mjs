// Resizes and converts the full-size originals in images/ to WebP in public/img/.
// Originals live outside public/ so they are never shipped to the site.
//
//   npm run images
//
// Add a new image: drop the original in images/, add a size below if it is
// shown small, run the script, and reference /img/<name>.webp in the code.
import { readdir, mkdir, stat, copyFile } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const SRC = 'images';
const OUT = 'public/img';

// Longest edge in pixels. About 2x the largest size the image is shown at.
const DEFAULT_MAX = 1200;
const MAX = {
  // Section-head illustrations, shown at 200px or less
  moth: 400,
  hawkflying: 400,
  goldfinch: 400,
  butterflysolo: 400,
  toad: 400,
};

const QUALITY = 80;
const RASTER = /\.(png|jpe?g|webp|tiff?)$/i;

await mkdir(OUT, { recursive: true });
const files = (await readdir(SRC)).filter((f) => RASTER.test(f));

let before = 0;
let after = 0;
for (const file of files) {
  const name = path.parse(file).name;
  const src = path.join(SRC, file);
  const out = path.join(OUT, `${name}.webp`);
  const max = MAX[name] ?? DEFAULT_MAX;

  const info = await sharp(src)
    .rotate() // apply EXIF orientation
    .resize({ width: max, height: max, fit: 'inside', withoutEnlargement: true })
    .webp({ quality: QUALITY, alphaQuality: 90, effort: 6 })
    .toFile(out);

  const inSize = (await stat(src)).size;
  // An original that is already a small enough WebP is better left alone.
  if (/\.webp$/i.test(file) && info.size >= inSize) {
    const meta = await sharp(src).metadata();
    if (Math.max(meta.width, meta.height) <= max) {
      await copyFile(src, out);
      info.size = inSize;
    }
  }
  before += inSize;
  after += info.size;
  console.log(
    `${file.padEnd(36)} ${kb(inSize).padStart(9)} -> ${kb(info.size).padStart(8)}  ${info.width}x${info.height}`,
  );
}
console.log(`\nTotal ${kb(before)} -> ${kb(after)}`);

function kb(bytes) {
  return `${Math.round(bytes / 1024)} KB`;
}
