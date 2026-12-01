import { mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import sharp from "sharp";

const projectRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  ".."
);
const source = path.join(projectRoot, "public", "icons", "crypto.svg");
const publicDirectory = path.join(projectRoot, "public");
const iconDirectory = path.join(publicDirectory, "icons");

const outputs = [
  { size: 32, destination: path.join(publicDirectory, "favicon.png") },
  { size: 192, destination: path.join(iconDirectory, "crypto-192.png") },
  { size: 512, destination: path.join(iconDirectory, "crypto-512.png") },
];

await mkdir(iconDirectory, { recursive: true });

await Promise.all(
  outputs.map(({ size, destination }) =>
    sharp(source)
      .resize(size, size)
      .png({ compressionLevel: 9 })
      .toFile(destination)
  )
);
