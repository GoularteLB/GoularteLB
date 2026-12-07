import { MONO, PALETTES, SANS, esc, svgDoc, textWidth } from './theme.mjs';

const WIDTH = 440;
const HEIGHT = 406;
const PAD = 28;
const CHIPS = ['4+ years', 'Remote', 'PT-BR · EN'];

const text = (x, y, value, { size, color, weight = 400, mono = false, spacing = 0, anchor = 'start' }) =>
  `<text x="${x}" y="${y}" font-family="${esc(mono ? MONO : SANS)}" font-size="${size}" font-weight="${weight}" fill="${color}"` +
  `${spacing ? ` letter-spacing="${spacing}"` : ''}${anchor === 'start' ? '' : ` text-anchor="${anchor}"`}>${esc(value)}</text>`;

const rect = (x, y, width, height, { fill, stroke, radius = 0 }) =>
  `<rect x="${x}" y="${y}" width="${width}" height="${height}" rx="${radius}" fill="${fill}"${stroke ? ` stroke="${stroke}"` : ''}/>`;

function levelBadge(level, palette) {
  const label = `LV ${level}`;
  const width = Math.round(textWidth(label, 13, true) + 20);
  const x = WIDTH - PAD - width;
  return rect(x, PAD - 4, width, 24, { fill: palette.badge, radius: 6 }) +
    text(x + width / 2, PAD + 13, label, { size: 13, color: palette.badgeText, weight: 700, mono: true, anchor: 'middle' });
}

function statusPill(night, palette) {
  const label = night ? 'Sleeping · back at 7am' : 'Available for freelance';
  const width = Math.round(textWidth(label, 15) + 44);
  const y = 170;
  const style = night
    ? { fill: palette.inner, stroke: palette.border, dot: palette.idle, color: palette.text }
    : { fill: palette.accentBg, stroke: palette.accentBorder, dot: palette.accent, color: palette.accentText };
  return rect(PAD + 0.5, y + 0.5, width, 34, { fill: style.fill, stroke: style.stroke, radius: 17 }) +
    `<circle cx="${PAD + 19}" cy="${y + 17.5}" r="4" fill="${style.dot}"/>` +
    text(PAD + 32, y + 23, label, { size: 15, color: style.color, weight: 500 });
}

function chips(palette) {
  const y = 222;
  return CHIPS.reduce(({ x, svg }, label) => {
    const width = Math.round(textWidth(label, 13, true) + 18);
    const chip = rect(x + 0.5, y + 0.5, width, 27, { fill: palette.inner, stroke: palette.border, radius: 6 }) +
      text(x + 9, y + 18, label, { size: 13, color: palette.text, weight: 500, mono: true });
    return { x: x + width + 6, svg: svg + chip };
  }, { x: PAD, svg: '' }).svg;
}

function experience({ xp, progress, toolLabel, night }, palette) {
  const top = 290;
  const barWidth = WIDTH - PAD * 2;
  const filled = Math.max(8, Math.round(barWidth * progress));
  const practice = night
    ? text(PAD, top + 82, 'Back to practice at 7am', { size: 15, color: palette.muted })
    : `<text x="${PAD}" y="${top + 82}" font-family="${esc(SANS)}" font-size="15" fill="${palette.muted}">Practicing now · <tspan fill="${palette.title}" font-weight="600">${esc(toolLabel)}</tspan></text>`;
  return `<line x1="${PAD}" y1="${top}" x2="${WIDTH - PAD}" y2="${top}" stroke="${palette.border}"/>` +
    text(PAD, top + 32, 'EXPERIENCE', { size: 13, color: palette.muted, weight: 700, mono: true, spacing: 1 }) +
    text(WIDTH - PAD, top + 32, `${xp.toLocaleString('en-US')} XP`, { size: 15, color: palette.title, weight: 700, mono: true, anchor: 'end' }) +
    rect(PAD, top + 46, barWidth, 8, { fill: palette.track, radius: 4 }) +
    rect(PAD, top + 46, filled, 8, { fill: palette.accent, radius: 4 }) +
    practice;
}

export function buildCard({ theme, level, xp, progress, toolLabel, night }) {
  const palette = PALETTES[theme];
  if (!palette) throw new Error(`Tema desconhecido: ${theme}`);
  const body = [
    rect(0.5, 0.5, WIDTH - 1, HEIGHT - 1, { fill: palette.card, stroke: palette.border, radius: 12 }),
    text(PAD, PAD + 13, 'SOFTWARE ENGINEER', { size: 13, color: palette.muted, weight: 700, mono: true, spacing: 1.5 }),
    levelBadge(level, palette),
    text(PAD, 104, 'Lucas Goularte', { size: 40, color: palette.title, weight: 700, spacing: -0.4 }),
    text(PAD, 143, 'Java and C# backends, driven by DDD and tests.', { size: 16, color: palette.text }),
    statusPill(night, palette),
    chips(palette),
    experience({ xp, progress, toolLabel, night }, palette),
  ].join('');
  const status = night ? 'sleeping, back at 7am' : `available for freelance, practicing ${toolLabel}`;
  return svgDoc({
    width: WIDTH,
    height: HEIGHT,
    label: `Lucas Goularte, Software Engineer, level ${level}, ${xp} XP, ${status}`,
    body,
  });
}
