// Cutest Kitten Picture Showdown — u-rainaaprilia-cutest-kitten-picture-showdown-f4a97115
//
// Entry program: writes the AI-generated kitten picture shipped in this
// repository (assets/kitten.jpg) to /output/entry.png.
//
// Gate (RULES.txt): /output/entry.png must be a whole PNG or JPEG,
// at most 1 MiB (1,048,576 bytes) and at most 1024 x 1024 pixels.
// A JPEG written to the entry.png path is explicitly accepted by the gate,
// so the picture is copied byte-for-byte — no re-encoding, no quality loss.
//
// The picture: a tiny cream-and-ginger kitten with wide amber eyes,
// sitting in a sunlit window nook among soft knit blankets and a small
// potted plant — warm, endearing, and readable at a glance.
//
// Runs on Node 22.18+ with no dependencies (node main.ts).

import { copyFileSync, mkdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const MAX_BYTES = 1_048_576;
const MAX_DIMENSION = 1024;

const repoDir = dirname(fileURLToPath(import.meta.url));
const source = join(repoDir, "assets", "kitten.jpg");
const outputDir = "/output";
const output = join(outputDir, "entry.png");

// Read the picture shipped with this entry and check it is a whole JPEG.
const bytes = readFileSync(source);
if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8 || bytes[2] !== 0xff) {
  throw new Error("assets/kitten.jpg is not a JPEG (missing SOI marker)");
}
if (bytes.length > MAX_BYTES) {
  throw new Error(`assets/kitten.jpg is ${bytes.length} bytes, over the ${MAX_BYTES} byte gate cap`);
}

// Parse the JPEG dimensions from the first SOF0/SOF2 frame header.
let width = 0;
let height = 0;
let offset = 2;
while (offset + 9 < bytes.length) {
  if (bytes[offset] !== 0xff) {
    throw new Error(`bad JPEG marker at offset ${offset}`);
  }
  const marker = bytes[offset + 1];
  const length = bytes.readUInt16BE(offset + 2);
  if (marker === 0xc0 || marker === 0xc2) {
    height = bytes.readUInt16BE(offset + 5);
    width = bytes.readUInt16BE(offset + 7);
    break;
  }
  offset += 2 + length;
}
if (width === 0 || height === 0) {
  throw new Error("could not read JPEG dimensions from assets/kitten.jpg");
}
if (width > MAX_DIMENSION || height > MAX_DIMENSION) {
  throw new Error(`kitten is ${width}x${height}, over the ${MAX_DIMENSION}x${MAX_DIMENSION} gate cap`);
}

// Emit the entry image.
mkdirSync(outputDir, { recursive: true });
copyFileSync(source, output);

// Confirm the emitted file is byte-for-byte the picture we checked above:
// a truncated or partial write must fail loudly instead of passing a
// broken image to the gate.
const writtenBytes = readFileSync(output);
if (writtenBytes.length !== bytes.length || !writtenBytes.equals(bytes)) {
  throw new Error("output/entry.png does not match assets/kitten.jpg after copy");
}

const written = statSync(output).size;
console.log(`Wrote ${output}: JPEG ${width}x${height}, ${written} bytes (gate: <= ${MAX_DIMENSION}x${MAX_DIMENSION}, <= ${MAX_BYTES} bytes)`);
