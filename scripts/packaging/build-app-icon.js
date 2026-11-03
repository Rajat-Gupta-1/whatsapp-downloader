import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";

// Self-contained PNG-in-ICO artwork; no downloaded brand assets or image tools.
function checksum(bytes) {
  let crc = 0xffffffff;
  for (const byte of bytes) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
  }
  return (crc ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const body = Buffer.concat([Buffer.from(type), data]);
  const size = Buffer.alloc(4); size.writeUInt32BE(data.length);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(checksum(body));
  return Buffer.concat([size, body, crc]);
}
const size = 64;
const pixels = Buffer.alloc(size * (size * 4 + 1));
for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
  let colour = [18, 61, 53, 255];
  const edgeX = Math.max(16 - x, 0, x - 47), edgeY = Math.max(16 - y, 0, y - 47);
  if (edgeX * edgeX + edgeY * edgeY > 256) colour = [0, 0, 0, 0];
  if (x >= 22 && x <= 44 && y >= 12 && y <= 42) colour = [255, 248, 232, 255];
  if (x >= 38 && y >= 12 && y <= 20 && x <= 44) colour = [184, 217, 200, 255];
  if (x >= 27 && x <= 39 && (y === 26 || y === 27 || y === 31 || y === 32)) colour = [57, 124, 100, 255];
  if (x >= 12 && x <= 51 && y >= 37 && y <= 51 && !(x > 24 && x < 39 && y < 43)) colour = [105, 207, 155, 255];
  if ((x >= 27 && x <= 31 && Math.abs(y - (x + 21)) <= 1) || (x >= 31 && x <= 39 && Math.abs(y - (83 - x)) <= 1)) colour = [18, 61, 53, 255];
  Buffer.from(colour).copy(pixels, y * (size * 4 + 1) + 1 + x * 4);
}
const header = Buffer.alloc(13);
header.writeUInt32BE(size, 0); header.writeUInt32BE(size, 4); header[8] = 8; header[9] = 6;
const png = Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]), chunk("IHDR", header), chunk("IDAT", zlib.deflateSync(pixels)), chunk("IEND", Buffer.alloc(0))]);
const icon = Buffer.alloc(22); icon.writeUInt16LE(1, 2); icon.writeUInt16LE(1, 4);
icon[6] = size; icon[7] = size; icon.writeUInt16LE(1, 10); icon.writeUInt16LE(32, 12);
icon.writeUInt32LE(png.length, 14); icon.writeUInt32LE(icon.length, 18);
fs.writeFileSync(path.resolve(import.meta.dirname, "../../public/logo.ico"), Buffer.concat([icon, png]));
console.log("Application icon prepared.");
