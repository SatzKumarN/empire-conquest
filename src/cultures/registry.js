import { india } from './india/index.js';
import { validateCulture } from './validate.js';

const packs = [validateCulture(india)];

export function listCultures() {
  return packs.map((pack) => ({ id: pack.id, name: pack.name }));
}

export function getCulture(id) {
  return packs.find((pack) => pack.id === id) || packs[0];
}

export function registerCulture(pack) {
  const valid = validateCulture(pack);
  const existing = packs.findIndex((item) => item.id === valid.id);
  if (existing >= 0) packs.splice(existing, 1, valid);
  else packs.push(valid);
  return valid;
}
