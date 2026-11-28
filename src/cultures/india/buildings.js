import * as THREE from 'three';
import { INDIA_TIERS } from './tiers.js';

const box = new THREE.BoxGeometry(1, 1, 1);
const cylinder = new THREE.CylinderGeometry(0.5, 0.5, 1, 12);
const cone = new THREE.ConeGeometry(0.5, 1, 10);
const sphere = new THREE.SphereGeometry(0.5, 12, 8);

function put(group, geometry, material, part, x, y, z, sx, sy, sz) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.scale.set(sx, sy, sz);
  mesh.position.set(x, y, z);
  mesh.userData.part = part;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);
  return mesh;
}

function block(group, material, part, x, base, z, sx, sy, sz) {
  return put(group, box, material, part, x, base + sy / 2, z, sx, sy, sz);
}

function finish(group, tier) {
  group.userData.tier = tier;
  group.userData.parts = INDIA_TIERS[tier - 1].parts.slice();
  return group;
}

function kalasam(group, materials, x, base, z, scale = 1) {
  const height = 0.16 * scale;
  put(group, sphere, materials.metal, 'kalasam', x, base + height / 2, z, 0.12 * scale, height, 0.12 * scale);
  return base + height;
}

function pillars(group, materials, count, span, height, base) {
  const step = count === 1 ? 0 : span / (count - 1);
  for (let index = 0; index < count; index += 1) {
    const x = -span / 2 + step * index;
    put(group, cylinder, materials.stone, 'pillars', x, base + height / 2, 0.16, 0.08, height, 0.08);
    put(group, cylinder, materials.stone, 'pillars', x, base + height / 2, -0.16, 0.08, height, 0.08);
  }
}

function storeys(group, materials, ox, oz, base, width, depth, levels, height, part) {
  let top = base;
  for (let level = 0; level < levels; level += 1) {
    const shrink = 1 - level * 0.1;
    const y = base + level * height;
    block(group, materials.stone, part, ox, y, oz, width * shrink, height * 0.7, depth * shrink);
    const px = width * shrink * 0.38;
    const pz = depth * shrink * 0.38;
    for (const [x, z] of [[-px, -pz], [px, -pz], [-px, pz], [px, pz]]) {
      block(group, materials.plaster, part, ox + x, y + height * 0.62, oz + z, 0.1, 0.12, 0.08);
    }
    top = y + height;
  }
  return top;
}

function vault(group, materials, part, x, base, z, width, radius) {
  const mesh = put(group, cylinder, materials.plaster, part, x, base + radius, z, radius * 2, width, radius * 2);
  mesh.rotation.z = Math.PI / 2;
  return base + radius * 2;
}

function wheel(group, materials, x, z) {
  const mesh = put(group, cylinder, materials.stone, 'wheels', x, 0.09, z, 0.18, 0.06, 0.18);
  mesh.rotation.x = Math.PI / 2;
}

export function buildTier(tier, materials) {
  const group = new THREE.Group();
  if (tier === 1) {
    block(group, materials.timber, 'walls', 0, 0, 0, 0.46, 0.32, 0.46);
    put(group, cone, materials.thatch, 'thatch', 0, 0.32 + 0.15, 0, 0.62, 0.3, 0.62);
  } else if (tier === 2) {
    block(group, materials.timber, 'walls', 0, 0.18, 0, 0.08, 0.18, 0.08);
    block(group, materials.timber, 'walls', 0.2, 0.18, 0.14, 0.08, 0.18, 0.08);
    block(group, materials.timber, 'walls', -0.2, 0.18, -0.14, 0.08, 0.18, 0.08);
    block(group, materials.timber, 'walls', 0, 0.36, 0, 0.58, 0.26, 0.38);
    block(group, materials.thatch, 'thatch', 0, 0.62, 0, 0.7, 0.14, 0.48);
  } else if (tier === 3) {
    block(group, materials.timber, 'walls', 0, 0, 0, 0.62, 0.34, 0.42);
    block(group, materials.roof, 'clay-tile', 0, 0.34, -0.08, 0.76, 0.08, 0.18);
    block(group, materials.roof, 'clay-tile', 0, 0.4, 0.08, 0.76, 0.08, 0.18);
    block(group, materials.roof, 'clay-tile', 0, 0.46, 0.22, 0.7, 0.08, 0.16);
  } else if (tier === 4) {
    block(group, materials.stone, 'walls', 0, 0, 0, 0.46, 0.12, 0.46);
    block(group, materials.stone, 'walls', 0, 0.12, 0, 0.32, 0.38, 0.32);
    kalasam(group, materials, 0, 0.5, 0, 1.1);
  } else if (tier === 5) {
    block(group, materials.stone, 'steps', 0, 0, 0, 0.84, 0.08, 0.84);
    block(group, materials.stone, 'steps', 0, 0.08, 0, 0.62, 0.08, 0.62);
    block(group, materials.stone, 'steps', 0, 0.16, 0, 0.4, 0.06, 0.4);
    block(group, materials.water, 'water', 0, 0.22, 0, 0.26, 0.04, 0.26);
  } else if (tier === 6) {
    block(group, materials.stone, 'wall', -0.28, 0, 0, 0.22, 0.48, 0.16);
    block(group, materials.stone, 'wall', 0.28, 0, 0, 0.22, 0.48, 0.16);
    block(group, materials.stone, 'wall', 0, 0.42, 0, 0.78, 0.12, 0.18);
    block(group, materials.plaster, 'opening', 0, 0, 0, 0.26, 0.36, 0.08);
  } else if (tier === 7) {
    block(group, materials.stone, 'plinth', 0, 0, 0, 0.7, 0.08, 0.46);
    pillars(group, materials, 3, 0.48, 0.4, 0.08);
    block(group, materials.stone, 'roof', 0, 0.48, 0, 0.74, 0.08, 0.5);
  } else if (tier === 8) {
    block(group, materials.stone, 'plinth', 0, 0, 0, 0.82, 0.1, 0.62);
    pillars(group, materials, 4, 0.64, 0.48, 0.1);
    block(group, materials.stone, 'roof', 0, 0.58, 0, 0.88, 0.1, 0.68);
  } else if (tier === 9) {
    block(group, materials.stone, 'plinth', 0, 0, 0, 0.72, 0.12, 0.52);
    pillars(group, materials, 4, 0.52, 0.44, 0.12);
    block(group, materials.stone, 'roof', 0, 0.56, 0, 0.76, 0.08, 0.56);
  } else if (tier === 10) {
    const top = storeys(group, materials, 0, 0, 0.08, 0.46, 0.46, 3, 0.32, 'square-tower');
    kalasam(group, materials, 0, top, 0, 1.15);
  } else if (tier === 11) {
    const top = storeys(group, materials, 0, 0, 0, 0.64, 0.32, 5, 0.28, 'rectangular-tower');
    vault(group, materials, 'barrel-vault', 0, top, 0, 0.5, 0.14);
  } else if (tier === 12) {
    block(group, materials.stone, 'hall', 0, 0.14, 0, 0.66, 0.28, 0.4);
    wheel(group, materials, -0.28, 0.18);
    wheel(group, materials, 0.28, 0.18);
    wheel(group, materials, -0.28, -0.18);
    wheel(group, materials, 0.28, -0.18);
  } else if (tier === 13) {
    const top = storeys(group, materials, 0, 0, 0.1, 0.52, 0.52, 6, 0.32, 'square-tower');
    put(group, sphere, materials.stone, 'round-sikhara', 0, top + 0.12, 0, 0.24, 0.24, 0.24);
    kalasam(group, materials, 0, top + 0.24, 0, 1.4);
  } else if (tier === 14) {
    block(group, materials.stone, 'enclosure', 0, 0, 0.42, 0.92, 0.26, 0.08);
    block(group, materials.stone, 'enclosure', 0, 0, -0.42, 0.92, 0.26, 0.08);
    block(group, materials.stone, 'enclosure', 0.42, 0, 0, 0.08, 0.34, 0.76);
    block(group, materials.stone, 'enclosure', -0.42, 0, 0, 0.08, 0.22, 0.76);
    block(group, materials.stone, 'square-tower', 0, 0, 0, 0.26, 0.78, 0.26);
    kalasam(group, materials, 0, 0.78, 0, 0.9);
  } else if (tier === 15) {
    block(group, materials.stone, 'enclosure', 0, 0, 0.46, 1.0, 0.2, 0.08);
    block(group, materials.stone, 'enclosure', 0, 0, -0.46, 1.0, 0.2, 0.08);
    block(group, materials.stone, 'enclosure', 0.46, 0, 0, 0.08, 0.28, 0.84);
    block(group, materials.stone, 'enclosure', -0.46, 0, 0, 0.08, 0.28, 0.84);
    storeys(group, materials, -0.12, 0.08, 0, 0.32, 0.32, 4, 0.28, 'square-tower');
    const gate = storeys(group, materials, 0.16, 0, 0, 0.36, 0.2, 5, 0.26, 'rectangular-tower');
    vault(group, materials, 'barrel-vault', 0.16, gate, 0, 0.32, 0.1);
  } else if (tier === 16) {
    const left = storeys(group, materials, -0.28, 0, 0, 0.28, 0.18, 5, 0.3, 'rectangular-tower');
    vault(group, materials, 'barrel-vault', -0.28, left, 0, 0.26, 0.1);
    const mid = storeys(group, materials, 0.02, 0.12, 0, 0.24, 0.16, 4, 0.26, 'rectangular-tower');
    vault(group, materials, 'barrel-vault', 0.02, mid, 0.12, 0.22, 0.08);
    const right = storeys(group, materials, 0.26, -0.16, 0, 0.2, 0.14, 3, 0.24, 'rectangular-tower');
    vault(group, materials, 'barrel-vault', 0.26, right, -0.16, 0.18, 0.07);
  } else if (tier === 17) {
    block(group, materials.stone, 'enclosure', 0, 0, 0.48, 1.02, 0.18, 0.08);
    block(group, materials.stone, 'enclosure', 0, 0, -0.48, 1.02, 0.18, 0.08);
    const vimanaTop = storeys(group, materials, -0.16, 0.06, 0.08, 0.34, 0.34, 7, 0.34, 'square-tower');
    put(group, sphere, materials.stone, 'round-sikhara', -0.16, vimanaTop + 0.1, 0.06, 0.18, 0.2, 0.18);
    kalasam(group, materials, -0.16, vimanaTop + 0.2, 0.06, 1.2);
    block(group, materials.stone, 'vimana', -0.16, 0.08, 0.06, 0.18, 0.22, 0.18);
    const gate = storeys(group, materials, 0.18, -0.02, 0, 0.4, 0.22, 8, 0.36, 'rectangular-tower');
    vault(group, materials, 'barrel-vault', 0.18, gate, -0.02, 0.36, 0.12);
    block(group, materials.plaster, 'gopuram', 0.18, 0.16, -0.02, 0.16, 0.28, 0.12);
    wheel(group, materials, 0.36, 0.28);
    block(group, materials.water, 'water', -0.36, 0, -0.22, 0.18, 0.04, 0.14);
  } else {
    throw new Error(`Unknown tier ${tier}`);
  }
  return finish(group, tier);
}

export function buildGround(materials) {
  const group = new THREE.Group();
  block(group, materials.stone, 'court', 0, -0.08, 0, 5.4, 0.08, 5.4);
  for (let row = 0; row < 4; row += 1) {
    for (let col = 0; col < 4; col += 1) {
      const x = (col - 1.5) * 1.15;
      const z = (row - 1.5) * 1.15;
      block(group, materials.plaster, 'plinth', x, 0, z, 1.02, 0.08, 1.02);
    }
  }
  block(group, materials.stone, 'prakara', 0, 0, 2.55, 5.2, 0.28, 0.1);
  block(group, materials.stone, 'prakara', 0, 0, -2.55, 5.2, 0.28, 0.1);
  block(group, materials.stone, 'prakara', 2.55, 0, 0, 0.1, 0.28, 5.0);
  block(group, materials.stone, 'prakara', -2.55, 0, 0, 0.1, 0.28, 5.0);
  return group;
}

export const CELL = 1.15;

export function cellOrigin(index) {
  const col = index % 4;
  const row = Math.floor(index / 4);
  return [(col - 1.5) * CELL, 0.08, (row - 1.5) * CELL];
}
