import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";

// Match the simple vector geometry in public/logo.svg. Supersampling preserves
// the silhouette at Windows taskbar and shortcut sizes without a build browser.
const colours = {
  background: [18, 61, 53, 255],
  paper: [255, 248, 232, 255],
  folder: [105, 207, 155, 255],
  transparent: [0, 0, 0, 0],
};
const bubbleTail = [[17, 33], [14, 45], [29, 37]];
const folder = [[9, 39], [26, 39], [31, 43], [55, 43], [51, 55], [13, 55]];
const downloadArrow = [[30, 18], [34, 18], [34, 31], [40, 31], [32, 40], [24, 31], [30, 31]];

function insideRoundedRectangle(x, y, left, top, width, height, radius) {
  if (x < left || x > left + width || y < top || y > top + height) return false;
  const centreX = Math.max(left + radius, Math.min(x, left + width - radius));
  const centreY = Math.max(top + radius, Math.min(y, top + height - radius));
  return (x - centreX) ** 2 + (y - centreY) ** 2 <= radius ** 2;
}

function insidePolygon(x, y, points) {
  let inside = false;
  for (let current = 0, previous = points.length - 1; current < points.length; previous = current++) {
    const [x1, y1] = points[current];
    const [x2, y2] = points[previous];
    if ((y1 > y) !== (y2 > y) && x < (x2 - x1) * (y - y1) / (y2 - y1) + x1)
      inside = !inside;
  }
  return inside;
}

function colourAt(x, y) {
  if (!insideRoundedRectangle(x, y, 0, 0, 64, 64, 16)) return colours.transparent;
  let colour = colours.background;
  if (insideRoundedRectangle(x, y, 12, 10, 40, 30, 9) || insidePolygon(x, y, bubbleTail))
    colour = colours.paper;
  if (insidePolygon(x, y, folder)) colour = colours.folder;
  if (insidePolygon(x, y, downloadArrow)) colour = colours.background;
  return colour;
}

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
  const size = Buffer.alloc(4);
  size.writeUInt32BE(data.length);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(checksum(body));
  return Buffer.concat([size, body, crc]);
}

function renderPng(size) {
  const pixels = Buffer.alloc(size * (size * 4 + 1));
  const samples = 4;
  for (let row = 0; row < size; row++) {
    for (let column = 0; column < size; column++) {
      const total = [0, 0, 0, 0];
      for (let sampleY = 0; sampleY < samples; sampleY++) {
        for (let sampleX = 0; sampleX < samples; sampleX++) {
          const colour = colourAt((column + (sampleX + 0.5) / samples) * 64 / size,
            (row + (sampleY + 0.5) / samples) * 64 / size);
          for (let channel = 0; channel < 3; channel++) total[channel] += colour[channel] * colour[3] / 255;
          total[3] += colour[3];
        }
      }
      const offset = row * (size * 4 + 1) + 1 + column * 4;
      for (let channel = 0; channel < 3; channel++)
        pixels[offset + channel] = total[3] ? Math.round(total[channel] * 255 / total[3]) : 0;
      pixels[offset + 3] = Math.round(total[3] / (samples * samples));
    }
  }
  const header = Buffer.alloc(13);
  header.writeUInt32BE(size, 0);
  header.writeUInt32BE(size, 4);
  header[8] = 8;
  header[9] = 6;
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", header), chunk("IDAT", zlib.deflateSync(pixels)), chunk("IEND", Buffer.alloc(0)),
  ]);
}

const images = [16, 24, 32, 48, 64, 128, 256].map(size => ({ size, png: renderPng(size) }));
const directory = Buffer.alloc(6 + images.length * 16);
directory.writeUInt16LE(1, 2);
directory.writeUInt16LE(images.length, 4);
let imageOffset = directory.length;
for (const [index, { size, png }] of images.entries()) {
  const entry = 6 + index * 16;
  directory[entry] = size === 256 ? 0 : size;
  directory[entry + 1] = size === 256 ? 0 : size;
  directory.writeUInt16LE(1, entry + 4);
  directory.writeUInt16LE(32, entry + 6);
  directory.writeUInt32LE(png.length, entry + 8);
  directory.writeUInt32LE(imageOffset, entry + 12);
  imageOffset += png.length;
}
const root = path.resolve(import.meta.dirname, "../..");
fs.writeFileSync(path.join(root, "public/logo.ico"), Buffer.concat([directory, ...images.map(image => image.png)]));
fs.mkdirSync(path.join(root, "docs/ui"), { recursive: true });
fs.writeFileSync(path.join(root, "docs/ui/downloader-logo.png"), images.at(-1).png);
console.log("Prepared seven Windows icon sizes and the logo preview.");
