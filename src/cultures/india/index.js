import * as THREE from 'three';
import { buildGround, buildTier } from './buildings.js';
import { PALETTE } from './palette.js';
import { INDIA_TIERS } from './tiers.js';

function material(color, extra = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: 0.84,
    metalness: 0,
    ...extra,
  });
}

export function createIndiaMaterials() {
  return {
    stone: material(PALETTE.stone),
    timber: material(PALETTE.timber),
    roof: material(PALETTE.roof),
    plaster: material(PALETTE.plaster, { roughness: 0.72 }),
    thatch: material(PALETTE.thatch),
    water: material(PALETTE.water, { roughness: 0.18, metalness: 0.08 }),
    metal: material(PALETTE.metal, { roughness: 0.32, metalness: 0.72 }),
  };
}

export const india = {
  id: 'india',
  name: 'India',
  palette: PALETTE,
  tiers: INDIA_TIERS,
  buildTier,
  buildGround,
};
