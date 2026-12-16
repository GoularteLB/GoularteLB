import { appendFileSync } from 'node:fs';
import { STATE_PATH } from './build.mjs';
import { TOOLS, loadState, parsePetFromTitle, parseToolFromTitle, pet, saveState, toolXp, train } from './state.mjs';

const output = (entries) => {
  const lines = Object.entries(entries).map(([key, value]) => `${key}=${value}`).join('\n');
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `${lines}\n`);
  console.log(lines);
};

function apply(title, state, now) {
  const toolId = parseToolFromTitle(title);
  if (toolId) {
    const next = train(state, toolId);
    return { next, result: { trained: 'true', kind: 'xp', tool: TOOLS[toolId], xp: toolXp(next, toolId) } };
  }
  const mood = parsePetFromTitle(title);
  if (mood) return { next: pet(state, mood, now), result: { trained: 'true', kind: 'bubu', mood } };
  return null;
}

try {
  const applied = apply(process.env.ISSUE_TITLE, loadState(STATE_PATH), new Date());
  if (!applied) {
    output({ trained: 'false' });
    process.exit(0);
  }
  saveState(STATE_PATH, applied.next);
  output(applied.result);
} catch (error) {
  console.error(`Falha ao processar a issue: ${error.message}`);
  process.exit(1);
}
