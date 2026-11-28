import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const linePath = join(dirname(fileURLToPath(import.meta.url)), 'winning-line.json');

export function loadLine() {
  return JSON.parse(readFileSync(linePath, 'utf8'));
}

export function createPlan() {
  let at = null;
  let tier = 1;
  return {
    set at(value) { at = value; },
    set tier(value) { tier = value; },
    random(cells) {
      const spot = at != null && cells.includes(at) ? at : cells[cells.length - 1];
      return { tier: tier === 2 ? 2 : 1, at: spot };
    },
  };
}

export function playLine(session, plan, line) {
  if (line.length > 250000) throw new Error('Climb exceeded 250000 moves');
  for (const step of line) {
    plan.at = step.at;
    plan.tier = step.tier;
    const result = session.move(step.direction);
    if (!result.moved) throw new Error(`Replay diverged on ${step.direction}`);
  }
  return session.state;
}
