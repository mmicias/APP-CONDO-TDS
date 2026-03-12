#!/usr/bin/env node
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');

const frontendDir = process.argv[2];

if (!frontendDir) {
  throw new Error('Uso: generate-mobile-icons.cjs <frontend_dir>');
}

const colors = {
  navy: [15, 47, 99, 255],
  navyDark: [8, 27, 58, 255],
  gold: [243, 201, 105, 255],
  ivory: [248, 250, 252, 255],
};

function ensureDir(dirPath) {
  fs.mkdirSync(dirPath, { recursive: true });
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function createCanvas(width, height) {
  return new Uint8Array(width * height * 4);
}

function blendPixel(canvas, width, height, x, y, color) {
  if (x < 0 || y < 0 || x >= width || y >= height) return;
  const index = (y * width + x) * 4;
  const srcAlpha = color[3] / 255;
  const dstAlpha = canvas[index + 3] / 255;
  const outAlpha = srcAlpha + dstAlpha * (1 - srcAlpha);

  if (outAlpha <= 0) {
    canvas[index] = 0;
    canvas[index + 1] = 0;
    canvas[index + 2] = 0;
    canvas[index + 3] = 0;
    return;
  }

  canvas[index] = Math.round((color[0] * srcAlpha + canvas[index] * dstAlpha * (1 - srcAlpha)) / outAlpha);
  canvas[index + 1] = Math.round((color[1] * srcAlpha + canvas[index + 1] * dstAlpha * (1 - srcAlpha)) / outAlpha);
  canvas[index + 2] = Math.round((color[2] * srcAlpha + canvas[index + 2] * dstAlpha * (1 - srcAlpha)) / outAlpha);
  canvas[index + 3] = Math.round(outAlpha * 255);
}

function fillRect(canvas, width, height, x, y, rectWidth, rectHeight, color) {
  const startX = Math.floor(x);
  const startY = Math.floor(y);
  const endX = Math.ceil(x + rectWidth);
  const endY = Math.ceil(y + rectHeight);

  for (let yy = startY; yy < endY; yy += 1) {
    for (let xx = startX; xx < endX; xx += 1) {
      blendPixel(canvas, width, height, xx, yy, color);
    }
  }
}

function fillRoundedRect(canvas, width, height, x, y, rectWidth, rectHeight, radius, color) {
  const startX = Math.floor(x);
  const startY = Math.floor(y);
  const endX = Math.ceil(x + rectWidth);
  const endY = Math.ceil(y + rectHeight);

  for (let yy = startY; yy < endY; yy += 1) {
    for (let xx = startX; xx < endX; xx += 1) {
      const px = xx + 0.5;
      const py = yy + 0.5;
      const rx = clamp(px, x + radius, x + rectWidth - radius);
      const ry = clamp(py, y + radius, y + rectHeight - radius);
      const dx = px - rx;
      const dy = py - ry;
      if (dx * dx + dy * dy <= radius * radius) {
        blendPixel(canvas, width, height, xx, yy, color);
      }
    }
  }
}

function fillCircle(canvas, width, height, centerX, centerY, radius, color) {
  const startX = Math.floor(centerX - radius);
  const startY = Math.floor(centerY - radius);
  const endX = Math.ceil(centerX + radius);
  const endY = Math.ceil(centerY + radius);

  for (let yy = startY; yy < endY; yy += 1) {
    for (let xx = startX; xx < endX; xx += 1) {
      const dx = xx + 0.5 - centerX;
      const dy = yy + 0.5 - centerY;
      if (dx * dx + dy * dy <= radius * radius) {
        blendPixel(canvas, width, height, xx, yy, color);
      }
    }
  }
}

function pointInTriangle(px, py, [ax, ay], [bx, by], [cx, cy]) {
  const v0x = cx - ax;
  const v0y = cy - ay;
  const v1x = bx - ax;
  const v1y = by - ay;
  const v2x = px - ax;
  const v2y = py - ay;

  const dot00 = v0x * v0x + v0y * v0y;
  const dot01 = v0x * v1x + v0y * v1y;
  const dot02 = v0x * v2x + v0y * v2y;
  const dot11 = v1x * v1x + v1y * v1y;
  const dot12 = v1x * v2x + v1y * v2y;

  const denominator = dot00 * dot11 - dot01 * dot01;
  if (denominator === 0) return false;

  const inverse = 1 / denominator;
  const u = (dot11 * dot02 - dot01 * dot12) * inverse;
  const v = (dot00 * dot12 - dot01 * dot02) * inverse;

  return u >= 0 && v >= 0 && u + v <= 1;
}

function fillTriangle(canvas, width, height, a, b, c, color) {
  const xs = [a[0], b[0], c[0]];
  const ys = [a[1], b[1], c[1]];
  const startX = Math.floor(Math.min(...xs));
  const endX = Math.ceil(Math.max(...xs));
  const startY = Math.floor(Math.min(...ys));
  const endY = Math.ceil(Math.max(...ys));

  for (let yy = startY; yy < endY; yy += 1) {
    for (let xx = startX; xx < endX; xx += 1) {
      if (pointInTriangle(xx + 0.5, yy + 0.5, a, b, c)) {
        blendPixel(canvas, width, height, xx, yy, color);
      }
    }
  }
}

function renderIcon(size, withBackground) {
  const canvas = createCanvas(size, size);

  if (withBackground) {
    fillRoundedRect(canvas, size, size, 0, 0, size, size, size * 0.24, colors.navy);
    fillCircle(canvas, size, size, size * 0.76, size * 0.24, size * 0.18, [32, 82, 156, 110]);
  }

  fillCircle(canvas, size, size, size * 0.73, size * 0.28, size * 0.11, colors.gold);
  fillTriangle(
    canvas,
    size,
    size,
    [size * 0.22, size * 0.44],
    [size * 0.5, size * 0.2],
    [size * 0.78, size * 0.44],
    colors.ivory
  );
  fillRoundedRect(canvas, size, size, size * 0.28, size * 0.4, size * 0.44, size * 0.38, size * 0.05, colors.ivory);
  fillRoundedRect(canvas, size, size, size * 0.36, size * 0.52, size * 0.07, size * 0.12, size * 0.018, colors.navyDark);
  fillRoundedRect(canvas, size, size, size * 0.565, size * 0.52, size * 0.07, size * 0.12, size * 0.018, colors.navyDark);
  fillRoundedRect(canvas, size, size, size * 0.46, size * 0.52, size * 0.08, size * 0.26, size * 0.02, colors.navyDark);
  fillRoundedRect(canvas, size, size, size * 0.28, size * 0.8, size * 0.44, size * 0.038, size * 0.019, colors.gold);

  return canvas;
}

const crcTable = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) {
      c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    }
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buffer) {
  let crc = 0xffffffff;
  for (const value of buffer) {
    crc = crcTable[(crc ^ value) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const typeBuffer = Buffer.from(type);
  const lengthBuffer = Buffer.alloc(4);
  lengthBuffer.writeUInt32BE(data.length, 0);
  const crcBuffer = Buffer.alloc(4);
  const crc = crc32(Buffer.concat([typeBuffer, data]));
  crcBuffer.writeUInt32BE(crc, 0);
  return Buffer.concat([lengthBuffer, typeBuffer, data, crcBuffer]);
}

function writePng(filePath, width, height, canvas) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y += 1) {
    raw[y * (stride + 1)] = 0;
    Buffer.from(canvas.subarray(y * stride, (y + 1) * stride)).copy(raw, y * (stride + 1) + 1);
  }

  const compressed = zlib.deflateSync(raw, { level: 9 });
  const png = Buffer.concat([
    signature,
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', compressed),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);

  fs.writeFileSync(filePath, png);
}

function writeAndroidIcons(baseDir) {
  const resDir = path.join(baseDir, 'android', 'app', 'src', 'main', 'res');
  const legacySizes = {
    'mipmap-mdpi': 48,
    'mipmap-hdpi': 72,
    'mipmap-xhdpi': 96,
    'mipmap-xxhdpi': 144,
    'mipmap-xxxhdpi': 192,
  };
  const foregroundSizes = {
    'mipmap-mdpi': 108,
    'mipmap-hdpi': 162,
    'mipmap-xhdpi': 216,
    'mipmap-xxhdpi': 324,
    'mipmap-xxxhdpi': 432,
  };

  for (const [folder, size] of Object.entries(legacySizes)) {
    const targetDir = path.join(resDir, folder);
    ensureDir(targetDir);
    const icon = renderIcon(size, true);
    writePng(path.join(targetDir, 'ic_launcher.png'), size, size, icon);
    writePng(path.join(targetDir, 'ic_launcher_round.png'), size, size, icon);
  }

  for (const [folder, size] of Object.entries(foregroundSizes)) {
    const targetDir = path.join(resDir, folder);
    ensureDir(targetDir);
    const icon = renderIcon(size, false);
    writePng(path.join(targetDir, 'ic_launcher_foreground.png'), size, size, icon);
  }

  const backgroundXmlPath = path.join(resDir, 'values', 'ic_launcher_background.xml');
  ensureDir(path.dirname(backgroundXmlPath));
  fs.writeFileSync(
    backgroundXmlPath,
    `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#0F2F63</color>\n</resources>\n`
  );
}

writeAndroidIcons(frontendDir);
console.log('[mobile] icones Android atualizados para Condo TDS');
