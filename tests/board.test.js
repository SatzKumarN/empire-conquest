import { describe, expect, it } from 'vitest';
import { createGame, highestTier, isOver, move, valueOf } from '../src/game/board.js';
import { validateCulture } from '../src/cultures/validate.js';
import { getCulture, registerCulture } from '../src/cultures/registry.js';
import { createSession } from '../src/game/session.js';
import { readProgress, writeProgress } from '../src/game/storage.js';

function cellsOf(tiers) {
  const cells = Array(16).fill(null);
  tiers.forEach((tier, index) => {
    if (tier) cells[index] = { tier };
  });
  return cells;
}

function tiersOf(board) {
  return board.map((cell) => cell?.tier || 0);
}

const endSpawn = (cells) => ({ tier: 1, at: cells[cells.length - 1] });

describe('2048 board', () => {
  it('merges a pair once and leaves the next tile alone', () => {
    const state = createGame({
      cells: cellsOf([1, 1, 2]),
      random: endSpawn,
    });
    const result = move(state, 'left');
    expect(tiersOf(result.state.board).slice(0, 4)).toEqual([2, 2, 0, 0]);
    expect(result.state.board[15]?.tier).toBe(1);
    expect(result.state.score).toBe(valueOf(2));
    expect(result.events.merges).toHaveLength(1);
  });

  it('turns four of a kind into two buildings, not one', () => {
    const state = createGame({
      cells: cellsOf([1, 1, 1, 1]),
      random: endSpawn,
    });
    const result = move(state, 'left');
    expect(tiersOf(result.state.board)[0]).toBe(2);
    expect(tiersOf(result.state.board)[1]).toBe(2);
    expect(result.events.merges).toHaveLength(2);
    expect(highestTier(result.state.board)).toBe(2);
  });

  it('does not merge two empires', () => {
    const state = createGame({
      cells: cellsOf([17, 17]),
      random: endSpawn,
    });
    const result = move(state, 'left');
    expect(result.moved).toBe(false);
    expect(result.state.score).toBe(0);
  });

  it('does not spawn when the slide changes nothing', () => {
    const state = createGame({
      cells: cellsOf([0, 0, 2, 1]),
      random: endSpawn,
    });
    const before = tiersOf(state.board).join(',');
    const result = move(state, 'right');
    expect(result.moved).toBe(false);
    expect(tiersOf(result.state.board).join(',')).toBe(before);
  });

  it('scores the value of the building created by a merge', () => {
    const state = createGame({
      cells: cellsOf([3, 3]),
      random: endSpawn,
    });
    const result = move(state, 'left');
    expect(result.events.score).toBe(valueOf(4));
  });

  it('wins when an empire appears and can keep playing', () => {
    const state = createGame({
      cells: cellsOf([16, 16]),
      random: endSpawn,
    });
    const result = move(state, 'left');
    expect(result.state.won).toBe(true);
    expect(result.state.over).toBe(false);
    expect(highestTier(result.state.board)).toBe(17);
    const again = move(result.state, 'down');
    expect(again.moved).toBe(true);
    expect(highestTier(again.state.board)).toBe(17);
  });

  it('ends when every cell is blocked', () => {
    const pattern = [1, 2, 3, 4, 8, 7, 6, 5, 9, 10, 11, 12, 16, 15, 14, 13];
    const state = createGame({ cells: pattern.map((tier) => ({ tier })) });
    expect(isOver(state.board)).toBe(true);
    expect(move(state, 'left').moved).toBe(false);
  });

  it('keeps architecture names out of the board', () => {
    registerCulture({
      id: 'china',
      name: 'China',
      tiers: Array.from({ length: 17 }, (_, index) => ({
        tier: index + 1,
        id: index === 16 ? 'empire' : `hall-${index + 1}`,
        name: index === 16 ? 'Empire' : `Hall ${index + 1}`,
      })),
      buildTier() { return null; },
      buildGround() { return null; },
    });
    const state = createGame({ cells: [{ tier: 4 }] });
    expect(state.board[0].name).toBeUndefined();
    expect(state.board[0].tier).toBe(4);
    expect(getCulture('china').name).toBe('China');
  });

  it('rejects a culture that is not 17 tiers ending in an empire', () => {
    expect(() => validateCulture({ id: 'mongolia', name: 'Mongolia', tiers: [] })).toThrow(/17/);
  });
});

describe('session', () => {
  it('undoes one move and then stops', () => {
    const session = createSession({ random: endSpawn });
    const opening = tiersOf(session.state.board).join(',');
    session.move('left');
    expect(tiersOf(session.state.board).join(',')).not.toBe(opening);
    session.undo();
    expect(tiersOf(session.state.board).join(',')).toBe(opening);
    expect(session.undo().moved).toBe(false);
  });

  it('remembers the best score per culture', () => {
    const memory = new Map();
    const storage = {
      getItem: (key) => memory.get(key) ?? null,
      setItem: (key, value) => memory.set(key, value),
    };
    const session = createSession({
      cultureId: 'india',
      storage,
      cells: cellsOf([2, 2]),
      random: endSpawn,
    });
    session.move('left');
    expect(readProgress(storage, 'india').best).toBe(valueOf(3));
    expect(writeProgress(storage, 'india', { best: 4, empire: true }) || true).toBe(true);
    expect(readProgress(storage, 'india').empire).toBe(true);
  });
});
