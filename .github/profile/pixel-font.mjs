const GLYPHS = {
  A: '010101111101101', B: '110101110101110', C: '011100100100011', D: '110101101101110',
  E: '111100110100111', F: '111100110100100', G: '011100101101011', H: '101101111101101',
  I: '111010010010111', J: '001001001101010', K: '101101110101101', L: '100100100100111',
  M: '101111111101101', N: '110101101101101', O: '010101101101010', P: '110101110100100',
  Q: '010101101110011', R: '110101110101101', S: '011100010001110', T: '111010010010010',
  U: '101101101101111', V: '101101101101010', W: '101101111111101', X: '101101010101101',
  Y: '101101010010010', Z: '111001010100111', 0: '111101101101111', 1: '010110010010111',
  2: '110001010100111', 3: '110001010001110', 4: '101101111001001', 5: '111100110001110',
  6: '011100111101111', 7: '111001010010010', 8: '111101111101111', 9: '111101111001110',
  '+': '000010111010000', '#': '101111101111101', '.': '000000000000010', ' ': '000000000000000',
  ',': '000000000010100', '!': '010010010000010', '?': '110001010000010', "'": '010010000000000',
  '-': '000000111000000', '▼': '000111010000000', '▸': '100110111110100',
  '·': '000000010000000', '★': '010111010101000', '/': '001001010100100',
  '(': '010100100100010', ')': '010001001001010', ':': '000010000010000',
};

const ACUTE = [[1, -1], [2, -2]];
const TILDE = [[0, -1], [1, -2], [2, -2]];
const CIRCUMFLEX = [[0, -1], [1, -2], [2, -1]];

const ACCENTS = {
  Á: ['A', ACUTE], É: ['E', ACUTE], Í: ['I', ACUTE], Ó: ['O', ACUTE], Ú: ['U', ACUTE],
  Ã: ['A', TILDE], Õ: ['O', TILDE], Â: ['A', CIRCUMFLEX], Ê: ['E', CIRCUMFLEX], Ô: ['O', CIRCUMFLEX],
  Ç: ['C', [[1, 5]]],
};

const dot = (x, y, color) => `<rect x="${x}" y="${y}" width="1" height="1" fill="${color}"/>`;

export const pixelTextWidth = (value) => Math.max(0, String(value).length * 4 - 1);

export function pixelText(value, x, y, color) {
  return [...String(value).toUpperCase()].flatMap((char, index) => {
    const [baseChar, marks] = ACCENTS[char] ?? [char, []];
    const glyph = GLYPHS[baseChar] ?? GLYPHS[' '];
    const left = x + index * 4;
    const body = [...glyph].flatMap((bit, cell) => (bit === '1' ? [dot(left + (cell % 3), y + Math.floor(cell / 3), color)] : []));
    return [...body, ...marks.map(([dx, dy]) => dot(left + dx, y + dy, color))];
  }).join('');
}

export function scaledPixelText(value, x, y, color, scale, anchor = 'start') {
  const offset = anchor === 'end' ? pixelTextWidth(value) * scale : 0;
  return `<g transform="translate(${x - offset} ${y}) scale(${scale})" shape-rendering="crispEdges">${pixelText(value, 0, 0, color)}</g>`;
}
