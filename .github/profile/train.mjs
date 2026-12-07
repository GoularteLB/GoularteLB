import { appendFileSync } from 'node:fs';
import { STATE_PATH } from './build.mjs';
import { TOOLS, loadState, parseToolFromTitle, saveState, toolXp, train } from './state.mjs';

const output = (entries) => {
  const lines = Object.entries(entries).map(([key, value]) => `${key}=${value}`).join('\n');
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `${lines}\n`);
  console.log(lines);
};

const toolId = parseToolFromTitle(process.env.ISSUE_TITLE);
if (!toolId) {
  output({ trained: 'false' });
  process.exit(0);
}

try {
  const next = train(loadState(STATE_PATH), toolId);
  saveState(STATE_PATH, next);
  output({ trained: 'true', tool: TOOLS[toolId], xp: toolXp(next, toolId) });
} catch (error) {
  console.error(`Falha ao treinar: ${error.message}`);
  process.exit(1);
}
