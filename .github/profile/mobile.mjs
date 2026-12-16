import { STRINGS } from './i18n.mjs';
import { MONO, SANS, esc, svgDoc, textWidth } from './theme.mjs';

export const SECTION_IDS = Object.freeze(['about', 'now', 'work', 'certs', 'activity', 'contact']);

const WIDTH = 360;
const HEIGHT = 48;
const NAME_X = 40;
const NAME_SIZE = 22;
const RULE_Y = 26;
const ACCENT = 36;

const TITLE_COLORS = Object.freeze({
  dark: { slash: '#64748B', name: '#F8FAFC', rule: '#1E293B' },
  light: { slash: '#94A3B8', name: '#0F172A', rule: '#E2E8F0' },
});

const STYLE = '<style>.rise{animation:rise .9s cubic-bezier(.2,.7,.2,1) both}@keyframes rise{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}' +
  '.grow{transform-box:fill-box;transform-origin:left;animation:grow 1.1s .25s cubic-bezier(.6,0,.2,1) both}@keyframes grow{from{transform:scaleX(0)}to{transform:scaleX(1)}}' +
  '@media (prefers-reduced-motion:reduce){*{animation:none!important}}</style>';

export function buildMobileTitle(id, theme, lang) {
  const index = SECTION_IDS.indexOf(id);
  if (index < 0) throw new Error(`Seção desconhecida: ${id}`);
  const colors = TITLE_COLORS[theme];
  const name = STRINGS[lang].sections[id];
  const number = String(index + 1).padStart(2, '0');
  const ruleX = Math.ceil(NAME_X + textWidth(name, NAME_SIZE) + 14);
  const body = [
    '<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#34D399"/><stop offset=".5" stop-color="#22D3EE"/><stop offset="1" stop-color="#2563EB"/></linearGradient></defs>',
    STYLE,
    '<g class="rise">',
    `<text x="2" y="${RULE_Y + 6}" font-family="${esc(MONO)}" font-size="13" font-weight="600" fill="#34D399">${number}</text>`,
    `<text x="24" y="${RULE_Y + 6}" font-family="${esc(MONO)}" font-size="13" fill="${colors.slash}">/</text>`,
    `<text x="${NAME_X}" y="${RULE_Y + 8}" font-family="${esc(SANS)}" font-size="${NAME_SIZE}" font-weight="700" letter-spacing="-.4" fill="${colors.name}">${esc(name)}</text>`,
    '</g>',
    `<rect class="grow" x="${ruleX}" y="${RULE_Y + 0.5}" width="${WIDTH - ruleX}" height="1.5" fill="${colors.rule}"/>`,
    `<rect class="grow" x="${ruleX}" y="${RULE_Y}" width="${ACCENT}" height="2.5" rx="1" fill="url(#g)"/>`,
  ].join('');
  return svgDoc({ width: WIDTH, height: HEIGHT, label: `${number} ${name}`, body });
}
