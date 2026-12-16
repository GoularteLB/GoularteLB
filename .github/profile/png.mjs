import { inflateSync } from 'node:zlib';

const SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const RGBA = 6;
const CHANNELS = 4;

function chunks(bytes) {
  const found = [];
  let offset = SIGNATURE.length;
  while (offset < bytes.length) {
    const length = bytes.readUInt32BE(offset);
    const type = bytes.toString('ascii', offset + 4, offset + 8);
    found.push({ type, data: bytes.subarray(offset + 8, offset + 8 + length) });
    offset += length + 12;
  }
  return found;
}

const paeth = (left, up, upLeft) => {
  const estimate = left + up - upLeft;
  const toLeft = Math.abs(estimate - left);
  const toUp = Math.abs(estimate - up);
  const toUpLeft = Math.abs(estimate - upLeft);
  if (toLeft <= toUp && toLeft <= toUpLeft) return left;
  return toUp <= toUpLeft ? up : upLeft;
};

function predict(filter, left, up, upLeft) {
  switch (filter) {
    case 0: return 0;
    case 1: return left;
    case 2: return up;
    case 3: return Math.floor((left + up) / 2);
    case 4: return paeth(left, up, upLeft);
    default: throw new Error(`Filtro PNG desconhecido: ${filter}`);
  }
}

function unfilter(raw, width, height) {
  const stride = width * CHANNELS;
  const pixels = Buffer.alloc(stride * height);
  for (let row = 0; row < height; row += 1) {
    const filter = raw[row * (stride + 1)];
    const source = row * (stride + 1) + 1;
    const target = row * stride;
    for (let col = 0; col < stride; col += 1) {
      const left = col >= CHANNELS ? pixels[target + col - CHANNELS] : 0;
      const up = row > 0 ? pixels[target - stride + col] : 0;
      const upLeft = row > 0 && col >= CHANNELS ? pixels[target - stride + col - CHANNELS] : 0;
      pixels[target + col] = (raw[source + col] + predict(filter, left, up, upLeft)) & 0xff;
    }
  }
  return pixels;
}

export function decodePng(bytes) {
  if (!bytes.subarray(0, SIGNATURE.length).equals(SIGNATURE)) throw new Error('Arquivo não é PNG');
  const parts = chunks(bytes);
  const header = parts.find((part) => part.type === 'IHDR').data;
  const width = header.readUInt32BE(0);
  const height = header.readUInt32BE(4);
  if (header[8] !== 8 || header[9] !== RGBA || header[12] !== 0) {
    throw new Error('PNG precisa ser RGBA de 8 bits sem entrelaçamento');
  }
  const compressed = Buffer.concat(parts.filter((part) => part.type === 'IDAT').map((part) => part.data));
  return { width, height, pixels: unfilter(inflateSync(compressed), width, height) };
}

const hex = (value) => value.toString(16).padStart(2, '0');

function pixelAt({ width, pixels }, x, y) {
  const index = (y * width + x) * CHANNELS;
  if (pixels[index + 3] < 128) return null;
  return `#${hex(pixels[index])}${hex(pixels[index + 1])}${hex(pixels[index + 2])}`;
}

export function pngToRects(image) {
  const runsByColor = new Map();
  for (let y = 0; y < image.height; y += 1) {
    let x = 0;
    while (x < image.width) {
      const color = pixelAt(image, x, y);
      let run = 1;
      while (x + run < image.width && pixelAt(image, x + run, y) === color) run += 1;
      if (color) runsByColor.set(color, [...(runsByColor.get(color) ?? []), `M${x} ${y}h${run}v1h-${run}z`]);
      x += run;
    }
  }
  return [...runsByColor].map(([color, runs]) => `<path fill="${color}" d="${runs.join('')}"/>`).join('');
}
