import * as THREE from 'three';
import { buildTier } from '../cultures/india/buildings.js';
import { createIndiaMaterials, india } from '../cultures/india/index.js';

const ELEVATION = Math.atan(1 / Math.sqrt(2));
const YAW = Math.PI / 4;
const SPACING = 2.15;

export function mountGallery(canvas) {
  const materials = createIndiaMaterials();
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setClearColor(india.palette.sky);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  const scene = new THREE.Scene();
  const look = new THREE.Vector3(
    Math.cos(ELEVATION) * Math.sin(YAW),
    Math.sin(ELEVATION),
    Math.cos(ELEVATION) * Math.cos(YAW),
  ).normalize();
  const right = new THREE.Vector3().crossVectors(look, new THREE.Vector3(0, 1, 0)).normalize();
  const span = (india.tiers.length - 1) * SPACING;
  const ground = new THREE.Mesh(
    new THREE.BoxGeometry(span + 3.2, 0.08, 2.6),
    materials.stone,
  );
  ground.position.y = -0.04;
  ground.rotation.y = Math.atan2(-right.z, right.x);
  ground.receiveShadow = true;
  scene.add(ground);

  india.tiers.forEach((tier, index) => {
    const model = buildTier(tier.tier, materials);
    const offset = (index - (india.tiers.length - 1) / 2) * SPACING;
    model.position.copy(right).multiplyScalar(-offset);
    scene.add(model);
  });

  scene.add(new THREE.HemisphereLight(india.palette.sun, '#8d6b45', 0.75));
  const sun = new THREE.DirectionalLight(india.palette.sun, 1.4);
  sun.position.set(-8, 14, 6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  scene.add(sun);

  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 80);
  const distance = 18;
  camera.position.set(
    distance * Math.cos(ELEVATION) * Math.sin(YAW),
    distance * Math.sin(ELEVATION) + 1.2,
    distance * Math.cos(ELEVATION) * Math.cos(YAW),
  );
  camera.lookAt(0, 0.7, 0);

  function resize() {
    const w = canvas.clientWidth || 1200;
    const h = canvas.clientHeight || 640;
    const aspect = w / Math.max(h, 1);
    const halfW = span / 2 + 2.2;
    const halfH = Math.max(3.4, halfW / aspect);
    camera.left = -halfH * aspect;
    camera.right = halfH * aspect;
    camera.top = halfH * 0.62;
    camera.bottom = -halfH * 0.38;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h, false);
  }

  function frame() {
    resize();
    renderer.render(scene, camera);
    requestAnimationFrame(frame);
  }

  frame();
}
