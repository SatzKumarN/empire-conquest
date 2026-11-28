import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { buildTier } from '../src/cultures/india/buildings.js';
import { createIndiaMaterials } from '../src/cultures/india/index.js';
import { INDIA_TIERS } from '../src/cultures/india/tiers.js';

const materials = createIndiaMaterials();
const models = INDIA_TIERS.map((tier) => buildTier(tier.tier, materials));

function boxOf(group, part) {
  const box = new THREE.Box3();
  let found = false;
  group.traverse((object) => {
    if (object.userData.part !== part) return;
    found = true;
    box.expandByObject(object);
  });
  return found ? box : null;
}

function measured(group) {
  const box = new THREE.Box3().setFromObject(group);
  return { box, size: box.getSize(new THREE.Vector3()) };
}

function triangles(group) {
  let count = 0;
  group.traverse((object) => {
    if (!object.geometry) return;
    const index = object.geometry.getIndex();
    const base = index ? index.count : object.geometry.getAttribute('position').count;
    count += Math.floor(base / 3);
  });
  return count;
}

describe('India buildings', () => {
  it('builds seventeen finite models that sit on the ground', () => {
    expect(models).toHaveLength(17);
    for (const model of models) {
      const { box, size } = measured(model);
      expect(Number.isFinite(size.x + size.y + size.z)).toBe(true);
      expect(size.y).toBeGreaterThan(0.15);
      expect(box.min.y).toBeGreaterThanOrEqual(-0.02);
      expect(Math.max(size.x, size.z)).toBeLessThanOrEqual(1.2);
      const count = triangles(model);
      expect(count).toBeGreaterThan(8);
      expect(count).toBeLessThan(6000);
    }
  });

  it('gives every tier the parts that define it', () => {
    INDIA_TIERS.forEach((tier, index) => {
      for (const part of tier.parts) {
        const box = boxOf(models[index], part);
        expect(box, `${tier.name} ${part}`).not.toBeNull();
        const size = box.getSize(new THREE.Vector3());
        expect(size.x + size.y + size.z).toBeGreaterThan(0.05);
      }
    });
  });

  it('keeps the Chola crown square and the Pandya gate rectangular', () => {
    const gopuram = boxOf(models[10], 'rectangular-tower').getSize(new THREE.Vector3());
    const vimana = boxOf(models[12], 'square-tower').getSize(new THREE.Vector3());
    const ratio = (size) => Math.max(size.x, size.z) / Math.min(size.x, size.z);
    expect(ratio(gopuram)).toBeGreaterThan(1.35);
    expect(ratio(vimana)).toBeLessThan(1.25);
    const dome = boxOf(models[12], 'round-sikhara').getSize(new THREE.Vector3());
    expect(Math.abs(dome.x - dome.z)).toBeLessThan(0.08);
  });

  it('makes the empire the tallest model and taller than the great vimana', () => {
    const heights = models.map((model) => measured(model).size.y);
    expect(heights[16]).toBe(Math.max(...heights));
    expect(heights[12]).toBeGreaterThan(heights[9]);
    expect(heights[16]).toBeGreaterThan(heights[12]);
  });
});
