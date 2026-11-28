import { createGame, move, snapshot } from './board.js';
import { readProgress, writeProgress } from './storage.js';

export function createSession(options = {}) {
  const cultureId = options.cultureId ?? 'india';
  const storage = options.storage ?? null;
  let saved = readProgress(storage, cultureId);
  let game = createGame({ random: options.random, cells: options.cells, score: options.score });
  let history = null;

  function persist() {
    const next = {
      best: Math.max(saved.best, game.score),
      empire: saved.empire || game.won,
    };
    if (next.best !== saved.best || next.empire !== saved.empire) {
      saved = next;
      writeProgress(storage, cultureId, saved);
    }
  }

  function view() {
    persist();
    return {
      cultureId,
      board: game.board.map((cell) => (cell ? { id: cell.id, tier: cell.tier } : null)),
      score: game.score,
      best: Math.max(saved.best, game.score),
      won: game.won,
      milestone: game.milestone,
      over: game.over,
      empire: saved.empire || game.won,
      canUndo: history !== null,
    };
  }

  persist();

  return {
    get state() {
      return view();
    },
    move(direction) {
      const before = snapshot(game);
      const result = move(game, direction);
      if (!result.moved) return { state: view(), moved: false, events: [] };
      history = before;
      game = result.state;
      return { state: view(), moved: true, events: result.events };
    },
    undo() {
      if (!history) return { state: view(), moved: false };
      game = history;
      history = null;
      return { state: view(), moved: true };
    },
    restart() {
      history = null;
      game = createGame({ random: options.random });
      return { state: view(), moved: true };
    },
  };
}
