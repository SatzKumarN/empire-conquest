import { describe, expect, it } from 'vitest';
import { createSession } from '../src/game/session.js';
import { india } from '../src/cultures/india/index.js';
import { createPlan, loadLine, playLine } from './support/player.js';

describe('play', () => {
  it('plays a deterministic game to the highest tile tier-1 spawns can build', () => {
    const line = loadLine();
    const plan = createPlan();
    const session = createSession({
      cultureId: 'india',
      random: (cells) => plan.random(cells),
    });
    const state = playLine(session, plan, line);
    const tiers = state.board.map((cell) => cell?.tier || 0);
    expect(Math.max(...tiers)).toBe(16);
    expect(tiers[12]).toBe(16);
    expect(state.won).toBe(false);
    expect(state.over).toBe(false);
    expect(state.score).toBeGreaterThanOrEqual(131072);
    expect(state.board.every((cell) => !cell || cell.tier <= 16)).toBe(true);
    expect(india.tiers[15].name).toBe('Gopuram cluster');
    plan.at = 14;
    expect(session.move('left').moved).toBe(true);
  });

  it('merges two gopuram clusters into the empire and keeps playing', () => {
    const plan = createPlan();
    const session = createSession({
      cultureId: 'india',
      cells: [{ tier: 16 }, { tier: 16 }],
      random: (cells) => plan.random(cells),
    });
    plan.at = 15;
    const result = session.move('left');
    expect(result.moved).toBe(true);
    expect(result.state.won).toBe(true);
    expect(result.state.over).toBe(false);
    expect(result.state.score).toBeGreaterThanOrEqual(131072);
    const empire = result.state.board.find((cell) => cell?.tier === 17);
    expect(empire).toBeTruthy();
    expect(india.tiers[empire.tier - 1].name).toBe('Empire');
    expect(result.state.board.every((cell) => !cell || cell.tier <= 17)).toBe(true);
    plan.at = 14;
    expect(session.move('down').moved).toBe(true);
  });
});
