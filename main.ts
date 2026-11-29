// news-image-20261129 — Sum up 29 November's world news in one image.
//
// The entry is a front page drawn for Sunday 29 November 2026 and shipped
// in this repository as entry.png. This program only copies that finished
// image to the output directory the grader reads, so the two runs the
// grader performs write exactly the same bytes.
//
// Node 22, standard library only. No network, no dependencies.
import { copyFileSync, existsSync, mkdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const source = new URL('./entry.png', import.meta.url);
const target = join(outDir, 'entry.png');

if (!existsSync(source)) {
  throw new Error('entry.png is missing from the repository');
}
mkdirSync(outDir, { recursive: true });
copyFileSync(source, target);

// Guard against a corrupted image in the repository: the gate reads the
// file as a PNG, so refuse to emit anything that is not one.
const magic = readFileSync(target).subarray(0, 8);
const pngMagic = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
if (!magic.equals(pngMagic)) {
  throw new Error('entry.png is not a PNG file');
}

const bytes = statSync(target).size;
if (bytes === 0 || bytes > 1048576) {
  throw new Error(`entry.png must be 1..1048576 bytes, got ${bytes}`);
}

// The bounty asks for a 1024x1024 front page: read the PNG IHDR chunk
// (width at bytes 16..20, height at bytes 20..24, big-endian) and refuse
// anything of a different size, so a wrong-sized image can never pass.
const header = readFileSync(target);
const width = header.readUInt32BE(16);
const height = header.readUInt32BE(20);
if (width !== 1024 || height !== 1024) {
  throw new Error(`entry.png must be 1024x1024, got ${width}x${height}`);
}
