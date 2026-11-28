export const SIZE = 4;
export const CELLS = SIZE * SIZE;
export const MAX_TIER = 17;
export const MILESTONE_TIER = 11;

const DIRECTIONS = new Set(['left', 'right', 'up', 'down']);

export function valueOf(tier) {
  return 2 ** tier;
}

export function emptiesOf(board) {
  const cells = [];
  for (let i = 0; i < CELLS; i += 1) if (!board[i]) cells.push(i);
  return cells;
}

export function highestTier(board) {
  let best = 0;
  for (const cell of board) if (cell && cell.tier > best) best = cell.tier;
  return best;
}

export function cloneBoard(board) {
  return board.map((cell) => (cell ? { id: cell.id, tier: cell.tier } : null));
}

function rollSpawn(random, empties) {
  if (random.length > 0) {
    const choice = random(empties.slice());
    const tier = choice?.tier;
    const at = choice?.at;
    if ((tier !== 1 && tier !== 2) || !empties.includes(at)) {
      throw new Error('Spawn must be tier 1 or 2 on an empty cell');
    }
    return { tier, at };
  }
  const tier = random() < 0.9 ? 1 : 2;
  const at = empties[Math.floor(random() * empties.length)];
  if ((tier !== 1 && tier !== 2) || !empties.includes(at)) {
    throw new Error('Spawn must be tier 1 or 2 on an empty cell');
  }
  return { tier, at };
}

function lineIndices(direction) {
  const lines = [];
  for (let i = 0; i < SIZE; i += 1) {
    const line = [];
    for (let step = 0; step < SIZE; step += 1) {
      if (direction === 'left') line.push(i * SIZE + step);
      else if (direction === 'right') line.push(i * SIZE + (SIZE - 1 - step));
      else if (direction === 'up') line.push(step * SIZE + i);
      else line.push((SIZE - 1 - step) * SIZE + i);
    }
    lines.push(line);
  }
  return lines;
}

function slideLine(cells, takeId) {
  const tiles = cells.filter(Boolean);
  const out = [];
  const merges = [];
  let score = 0;
  for (let i = 0; i < tiles.length; i += 1) {
    const current = tiles[i];
    const ahead = tiles[i + 1];
    if (ahead && current.tier === ahead.tier && current.tier < MAX_TIER) {
      const tier = current.tier + 1;
      const born = { id: takeId(), tier };
      out.push(born);
      score += valueOf(tier);
      merges.push({ id: born.id, tier, sources: [current.id, ahead.id] });
      i += 1;
    } else {
      out.push({ id: current.id, tier: current.tier });
    }
  }
  while (out.length < SIZE) out.push(null);
  return { out, score, merges };
}

export function isOver(board) {
  if (board.some((cell) => !cell)) return false;
  for (let row = 0; row < SIZE; row += 1) {
    for (let col = 0; col < SIZE; col += 1) {
      const tier = board[row * SIZE + col].tier;
      if (tier >= MAX_TIER) continue;
      if (col + 1 < SIZE && board[row * SIZE + col + 1].tier === tier) return false;
      if (row + 1 < SIZE && board[(row + 1) * SIZE + col].tier === tier) return false;
    }
  }
  return true;
}

function finish(board, score, serial) {
  const peak = highestTier(board);
  return {
    board,
    score,
    won: peak >= MAX_TIER,
    milestone: peak >= MILESTONE_TIER,
    over: isOver(board),
    serial,
  };
}

export function createGame(options = {}) {
  const random = options.random ?? Math.random;
  let serial = 1;
  const board = Array(CELLS).fill(null);
  if (options.cells) {
    options.cells.forEach((cell, index) => {
      if (!cell) return;
      const id = cell.id ?? serial++;
      if (id >= serial) serial = id + 1;
      board[index] = { id, tier: cell.tier };
    });
  } else {
    for (let n = 0; n < 2; n += 1) {
      const empty = emptiesOf(board);
      const spawn = rollSpawn(random, empty);
      board[spawn.at] = { id: serial++, tier: spawn.tier };
    }
  }
  return { ...finish(board, options.score ?? 0, serial), random };
}

export function snapshot(state) {
  return {
    board: cloneBoard(state.board),
    score: state.score,
    won: state.won,
    milestone: state.milestone,
    over: state.over,
    serial: state.serial,
    random: state.random,
  };
}

export function move(state, direction) {
  if (!DIRECTIONS.has(direction)) throw new Error(`Unknown direction ${direction}`);
  if (state.over) return { state, moved: false, events: [] };
  const board = Array(CELLS).fill(null);
  let score = 0;
  let serial = state.serial;
  const takeId = () => {
    const id = serial;
    serial += 1;
    return id;
  };
  const merges = [];
  const shifts = [];
  for (const line of lineIndices(direction)) {
    const slid = slideLine(line.map((index) => state.board[index]), takeId);
    score += slid.score;
    line.forEach((index, offset) => {
      board[index] = slid.out[offset];
    });
    slid.merges.forEach((merge) => {
      const at = line[slid.out.findIndex((cell) => cell && cell.id === merge.id)];
      merges.push({ ...merge, at });
    });
  }
  const shiftsOrMerges = shifts.length > 0 || merges.length > 0;
  let moved = shiftsOrMerges;
  for (let i = 0; i < CELLS; i += 1) {
    const before = state.board[i];
    if (before) {
      const at = board.findIndex((cell) => cell && cell.id === before.id);
      if (at >= 0 && at !== i) shifts.push({ id: before.id, from: i, to: at });
    }
    if ((before?.id ?? 0) !== (board[i]?.id ?? 0)) moved = true;
  }
  if (!moved) return { state, moved: false, events: [] };
  const empty = emptiesOf(board);
  const spawned = [];
  if (empty.length) {
    const spawn = rollSpawn(state.random ?? Math.random, empty);
    const tile = { id: takeId(), tier: spawn.tier };
    board[spawn.at] = tile;
    spawned.push({ id: tile.id, tier: tile.tier, at: spawn.at });
  }
  const next = finish(board, state.score + score, serial);
  next.random = state.random;
  if (state.won) next.won = true;
  if (state.milestone) next.milestone = true;
  return {
    state: next,
    moved: true,
    events: { merges, spawned, shifts, score },
  };
}
