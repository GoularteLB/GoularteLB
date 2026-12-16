import { readFileSync, writeFileSync } from 'node:fs';

export const TOOLS = Object.freeze({
  java: 'Java', spring: 'Spring', kotlin: 'Kotlin', cs: 'C#', dotnet: '.NET', react: 'React',
  vue: 'Vue', flutter: 'Flutter', dart: 'Dart', postgres: 'PostgreSQL', mysql: 'MySQL',
  mongodb: 'MongoDB', kafka: 'Kafka', docker: 'Docker', aws: 'AWS', git: 'Git',
});

export const LEVEL = 27;
export const XP_PER_TRAIN = 10;
export const XP_PER_LEVEL = 300;
export const TIME_ZONE = 'America/Sao_Paulo';
export const NIGHT_START = 23;
export const NIGHT_END = 7;
export const BUBU_MOODS = Object.freeze(['pet', 'treat']);
export const BUBU_MOOD_MS = 60 * 60 * 1000;

const isToolId = (value) => typeof value === 'string' && Object.hasOwn(TOOLS, value);
const isMood = (value) => BUBU_MOODS.includes(value);
const NO_MOOD = Object.freeze({ mood: null, until: null });

function normalizeBubu(raw) {
  if (!raw || typeof raw !== 'object' || !isMood(raw.mood) || typeof raw.until !== 'string') return NO_MOOD;
  const until = new Date(raw.until);
  return Number.isNaN(until.getTime()) ? NO_MOOD : Object.freeze({ mood: raw.mood, until: until.toISOString() });
}

export function normalizeState(raw) {
  const source = raw && typeof raw === 'object' ? raw : {};
  const xpSource = source.xp && typeof source.xp === 'object' ? source.xp : {};
  const xp = Object.fromEntries(
    Object.keys(TOOLS).map((id) => {
      const value = Number(xpSource[id]);
      return [id, Number.isFinite(value) && value >= 0 ? Math.floor(value) : 0];
    }),
  );
  return Object.freeze({
    current: isToolId(source.current) ? source.current : 'java',
    xp: Object.freeze(xp),
    bubu: normalizeBubu(source.bubu),
  });
}

export const loadState = (path) => normalizeState(JSON.parse(readFileSync(path, 'utf8')));

export const saveState = (path, state) =>
  writeFileSync(path, `${JSON.stringify({ current: state.current, xp: state.xp, bubu: state.bubu }, null, 2)}\n`);

export function parseToolFromTitle(title) {
  const match = /^xp:([a-z]+)$/.exec(String(title ?? '').trim().toLowerCase());
  return match && isToolId(match[1]) ? match[1] : null;
}

export function train(state, toolId) {
  if (!isToolId(toolId)) throw new Error(`Ferramenta desconhecida: ${toolId}`);
  return normalizeState({ ...state, current: toolId, xp: { ...state.xp, [toolId]: state.xp[toolId] + XP_PER_TRAIN } });
}

export function parsePetFromTitle(title) {
  const match = /^bubu:([a-z]+)$/.exec(String(title ?? '').trim().toLowerCase());
  return match && isMood(match[1]) ? match[1] : null;
}

export function pet(state, mood, now) {
  if (!isMood(mood)) throw new Error(`Humor desconhecido: ${mood}`);
  const until = new Date(now.getTime() + BUBU_MOOD_MS).toISOString();
  return normalizeState({ ...state, bubu: { mood, until } });
}

export function moodAt(state, now) {
  const { mood, until } = state.bubu;
  return mood && new Date(until).getTime() > now.getTime() ? mood : null;
}

export const totalXp = (state) => Object.values(state.xp).reduce((sum, value) => sum + value, 0);
export const progressOf = (state) => (totalXp(state) % XP_PER_LEVEL) / XP_PER_LEVEL;
export const xpToNext = (state) => XP_PER_LEVEL - (totalXp(state) % XP_PER_LEVEL);
export const toolXp = (state, toolId) => state.xp[toolId];

export function hourIn(date, timeZone = TIME_ZONE) {
  const formatted = new Intl.DateTimeFormat('en-US', { timeZone, hour: 'numeric', hourCycle: 'h23' }).format(date);
  return Number(formatted);
}

export function isNight(date) {
  const hour = hourIn(date);
  return hour >= NIGHT_START || hour < NIGHT_END;
}
