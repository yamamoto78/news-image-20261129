import { copyFileSync, mkdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

// The entry image this program ships: a 1024x1024 PNG that sits next to
// this file. The output folder comes from the environment, default /output.
const SOURCE_NAME = "entry.png";
const SOURCE_PATH = fileURLToPath(new URL("./entry.png", import.meta.url));
const DEFAULT_OUT_DIR = "/output";
const PNG_MAGIC = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const MAX_FILE_BYTES = 1048576;
const EXPECTED_SIDE = 1024;

function fail(reason: string): never {
  throw new Error(`entry image is not usable: ${reason}`);
}

// Read entry.png from beside this file and check it end to end:
// present, in the allowed size range, a real PNG, and exactly 1024x1024.
function loadEntryImage(): Buffer {
  const sourcePath = SOURCE_PATH;
  const info = statSync(sourcePath, { throwIfNoEntry: false });
  if (info === undefined) {
    fail(`no file named ${SOURCE_NAME} next to this script (${SOURCE_PATH})`);
  }
  if (info.size < 1 || info.size > MAX_FILE_BYTES) {
    fail(
      `${SOURCE_NAME} is ${info.size} bytes, outside the allowed range of 1 to ${MAX_FILE_BYTES} bytes`,
    );
  }
  const bytes = readFileSync(sourcePath);
  if (bytes.length < 24) {
    fail(`${SOURCE_NAME} is only ${bytes.length} bytes, too short for a PNG header and IHDR chunk`);
  }
  if (!bytes.subarray(0, 8).equals(PNG_MAGIC)) {
    fail(`${SOURCE_NAME} does not start with the PNG signature bytes 89 50 4E 47 0D 0A 1A 0A`);
  }
  const width = bytes.readUInt32BE(16);
  const height = bytes.readUInt32BE(20);
  if (width !== EXPECTED_SIDE || height !== EXPECTED_SIDE) {
    fail(
      `${SOURCE_NAME} is ${width}x${height} pixels, but the entry must be exactly ${EXPECTED_SIDE}x${EXPECTED_SIDE}`,
    );
  }
  return bytes;
}

function main(): void {
  const bytes = loadEntryImage();
  const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? DEFAULT_OUT_DIR;
  mkdirSync(outDir, { recursive: true });
  const destPath = join(outDir, SOURCE_NAME);
  copyFileSync(SOURCE_PATH, destPath);
  // Confirm the copy landed intact before reporting success: same bytes
  // as the validated source, so a truncated or partial write cannot slip
  // through silently.
  const landed = readFileSync(destPath);
  if (!landed.equals(bytes)) {
    throw new Error(
      `copied file at ${destPath} does not match ${SOURCE_NAME} (${landed.length} bytes vs ${bytes.length})`,
    );
  }
  console.log(
    `copied ${SOURCE_NAME} (${bytes.length} bytes, ${EXPECTED_SIDE}x${EXPECTED_SIDE}) to ${destPath}`,
  );
}

main();
