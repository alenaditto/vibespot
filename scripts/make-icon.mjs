import { deflateSync } from "node:zlib";
import { writeFileSync } from "node:fs";

function crc(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
  }
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const t = Buffer.from(type);
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([t, data]);
  const c = Buffer.alloc(4);
  c.writeUInt32BE(crc(body));
  return Buffer.concat([len, body, c]);
}

function create(size) {
  const rows = [];
  const margin = size * 0.16;
  for (let y = 0; y < size; y++) {
    const row = Buffer.alloc(1 + size * 4);
    for (let x = 0; x < size; x++) {
      const nx = x / (size - 1);
      const ny = y / (size - 1);
      let r = 255 * (1 - nx) * (1 - ny) + 201 * nx * (1 - ny) + 183 * ny;
      let g = 183 * (1 - ny) + 212 * nx * (1 - ny) + 239 * ny;
      let b = 204 * (1 - nx) + 255 * nx * (1 - ny) + 212 * ny;
      const dx = Math.max(margin - x, 0, x - (size - 1 - margin));
      const dy = Math.max(margin - y, 0, y - (size - 1 - margin));
      const inside = dx * dx + dy * dy <= margin * margin;
      const c1 = Math.hypot(x - size * 0.4, y - size * 0.54);
      const c2 = Math.hypot(x - size * 0.62, y - size * 0.54);
      const rad = size * 0.16;
      let R = r;
      let G = g;
      let B = b;
      let A = inside ? 255 : 0;
      if (inside && c1 < rad) {
        R = 255;
        G = 255;
        B = 255;
        A = 230;
      } else if (inside && c2 < rad) {
        R = 255;
        G = 255;
        B = 255;
        A = 170;
      }
      const o = 1 + x * 4;
      row[o] = Math.max(0, Math.min(255, Math.round(R)));
      row[o + 1] = Math.max(0, Math.min(255, Math.round(G)));
      row[o + 2] = Math.max(0, Math.min(255, Math.round(B)));
      row[o + 3] = A;
    }
    rows.push(row);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(Buffer.concat(rows))),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

writeFileSync(new URL("../public/icon-192.png", import.meta.url), create(192));
writeFileSync(new URL("../public/icon-512.png", import.meta.url), create(512));
