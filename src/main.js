import { createChime } from './audio.js';
import { getCulture, listCultures } from './cultures/registry.js';
import { createSession } from './game/session.js';
import { createScene } from './render/scene.js';

const culture = getCulture('india');
const body = document.body;
const canvas = document.querySelector('#view');
const hint = document.querySelector('#hint');
const scoreNode = document.querySelector('#score');
const bestNode = document.querySelector('#best');
const cultureNode = document.querySelector('#culture');
const banner = document.querySelector('#banner');
const track = document.querySelector('#track');
const highest = document.querySelector('#highest');
const status = document.querySelector('#status');

cultureNode.textContent = culture.name;
if (listCultures().length > 1) {
  document.querySelector('#cultures').hidden = false;
}

function webglAvailable() {
  try {
    const probe = document.createElement('canvas');
    return Boolean(probe.getContext('webgl2') || probe.getContext('webgl'));
  } catch {
    return false;
  }
}

if (!webglAvailable()) {
  hint.textContent = 'This game needs WebGL. Try a current Chrome, Edge, or Firefox.';
  status.textContent = 'WebGL is unavailable.';
} else {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const narrowQuery = window.matchMedia('(max-width: 760px)');
  const session = createSession({ cultureId: culture.id, storage: window.localStorage });
  const view = createScene(canvas, culture);
  const chime = createChime(window);
  let previous = session.state.board.map((cell) => (cell ? { ...cell } : null));
  let busy = false;

  function highestName() {
    let tier = 0;
    for (const cell of session.state.board) if (cell && cell.tier > tier) tier = cell.tier;
    return tier ? culture.tiers[tier - 1].name : 'Empty court';
  }

  function paintTrack() {
    const reached = session.state.board.reduce((max, cell) => Math.max(max, cell?.tier || 0), 0);
    track.replaceChildren();
    culture.tiers.forEach((tier) => {
      const item = document.createElement('li');
      item.className = tier.tier <= reached ? 'lit' : '';
      const mark = document.createElement('i');
      const name = document.createElement('span');
      name.className = 'name';
      name.textContent = tier.name;
      item.append(mark, name);
      track.append(item);
    });
    highest.textContent = highestName();
  }

  function paintHud() {
    const state = session.state;
    scoreNode.textContent = String(state.score);
    bestNode.textContent = String(state.best);
    document.querySelector('#undo').disabled = !state.canUndo;
    paintTrack();
    if (state.won) {
      banner.hidden = false;
      banner.textContent = 'Empire. The capital stands.';
    } else if (state.milestone) {
      banner.hidden = false;
      banner.textContent = 'Gopuram. The classic 2048 milestone.';
    } else {
      banner.hidden = true;
    }
    if (state.over) status.textContent = 'The court is full.';
    else if (state.won) status.textContent = 'The empire is built. Keep sliding.';
    else status.textContent = '';
  }

  function resize() {
    view.resize(canvas.clientWidth, canvas.clientHeight, narrowQuery.matches);
  }

  function show(snap) {
    view.sync(session.state.board, previous, snap || reduced);
    previous = session.state.board.map((cell) => (cell ? { ...cell } : null));
    paintHud();
  }

  function play(direction) {
    if (busy || session.state.over) return;
    chime.unlock();
    const result = session.move(direction);
    if (!result.moved) return;
    hint.hidden = true;
    if (result.events.merges?.length) chime.tick();
    busy = !reduced;
    show(reduced);
    if (reduced) busy = false;
    else setTimeout(() => { busy = false; }, 180);
  }

  document.querySelector('#restart').onclick = () => {
    session.restart();
    hint.hidden = false;
    show(true);
  };
  document.querySelector('#undo').onclick = () => {
    session.undo();
    show(true);
  };

  window.addEventListener('keydown', (event) => {
    const map = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', KeyA: 'left', KeyD: 'right', KeyW: 'up', KeyS: 'down' };
    const direction = map[event.code];
    if (!direction) return;
    event.preventDefault();
    play(direction);
  });

  let startX = 0;
  let startY = 0;
  canvas.addEventListener('pointerdown', (event) => {
    startX = event.clientX;
    startY = event.clientY;
  });
  canvas.addEventListener('pointerup', (event) => {
    const dx = event.clientX - startX;
    const dy = event.clientY - startY;
    if (Math.hypot(dx, dy) < 24) return;
    if (Math.abs(dx) > Math.abs(dy)) play(dx > 0 ? 'right' : 'left');
    else play(dy > 0 ? 'down' : 'up');
  });

  narrowQuery.addEventListener('change', resize);
  window.addEventListener('resize', resize);
  resize();
  show(true);

  function frame() {
    view.animate(reduced);
    view.render();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  body.dataset.ready = 'true';
}
