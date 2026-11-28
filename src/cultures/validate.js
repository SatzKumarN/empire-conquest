import { MAX_TIER } from '../game/board.js';

export function validateCulture(pack) {
  if (!pack || typeof pack.id !== 'string' || !pack.id) {
    throw new Error('A culture pack needs an id');
  }
  if (typeof pack.name !== 'string' || !pack.name) {
    throw new Error('A culture pack needs a name');
  }
  if (!Array.isArray(pack.tiers) || pack.tiers.length !== MAX_TIER) {
    throw new Error('A culture pack needs 17 tiers');
  }
  const seen = new Set();
  pack.tiers.forEach((tier, index) => {
    const expected = index + 1;
    if (!tier || tier.tier !== expected) throw new Error(`Tier ${expected} is missing`);
    if (typeof tier.id !== 'string' || !tier.id || seen.has(tier.id)) {
      throw new Error(`Tier ${expected} needs a unique id`);
    }
    if (typeof tier.name !== 'string' || !tier.name) throw new Error(`Tier ${expected} needs a name`);
    seen.add(tier.id);
  });
  if (pack.tiers[MAX_TIER - 1].id !== 'empire') {
    throw new Error('Tier 17 is the empire');
  }
  if (typeof pack.buildTier !== 'function' || typeof pack.buildGround !== 'function') {
    throw new Error('A culture pack builds its own tiers and ground');
  }
  return pack;
}
