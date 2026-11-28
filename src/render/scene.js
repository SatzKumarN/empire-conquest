import * as THREE from 'three';
import { cellOrigin } from '../cultures/india/buildings.js';
import { createIndiaMaterials } from '../cultures/india/index.js';
import { valueOf } from '../game/board.js';

const ELEVATION = Math.atan(1 / Math.sqrt(2));
const YAW = Math.PI / 4;

function plaqueTexture(value) {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 64;
  const pen = canvas.getContext('2d');
  pen.fillStyle = '#2c241c';
  pen.fillRect(0, 0, 128, 64);
  pen.fillStyle = '#f6edd9';
  pen.font = '700 36px Palatino, Georgia, serif';
  pen.textAlign = 'center';
  pen.textBaseline = 'middle';
  pen.fillText(String(value), 64, 34);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function createScene(canvas, culture) {
  const materials = createIndiaMaterials();
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
  renderer.setClearColor(culture.palette.sky);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(culture.palette.sky, 18, 32);
  scene.add(culture.buildGround(materials));

  const hemi = new THREE.HemisphereLight(culture.palette.sun, '#8d6b45', 0.7);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(culture.palette.sun, 1.45);
  sun.position.set(-8, 14, 6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  const shadow = sun.shadow.camera;
  shadow.near = 2;
  shadow.far = 32;
  shadow.left = -8;
  shadow.right = 8;
  shadow.top = 8;
  shadow.bottom = -8;
  scene.add(sun);

  const camera = new THREE.OrthographicCamera(-5, 5, 5, -5, 0.1, 80);
  const distance = 16;
  camera.position.set(
    distance * Math.cos(ELEVATION) * Math.sin(YAW),
    distance * Math.sin(ELEVATION),
    distance * Math.cos(ELEVATION) * Math.cos(YAW),
  );
  camera.lookAt(0, 0.9, 0);

  const meshes = new Map();
  const plaques = new Map();
  const plaqueMaterial = new Map();

  function plaqueFor(value) {
    if (!plaqueMaterial.has(value)) {
      plaqueMaterial.set(value, new THREE.MeshBasicMaterial({ map: plaqueTexture(value), transparent: true }));
    }
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.21), plaqueMaterial.get(value));
    mesh.rotation.x = -ELEVATION;
    mesh.rotation.y = YAW;
    return mesh;
  }

  function place(id, tier, index, born) {
    const model = culture.buildTier(tier, materials);
    const [x, y, z] = cellOrigin(index);
    model.position.set(x, y, z);
    if (born) model.scale.setScalar(0.01);
    scene.add(model);
    meshes.set(id, model);
    const plaque = plaqueFor(valueOf(tier));
    plaque.position.set(x, 0.22, z + 0.42);
    scene.add(plaque);
    plaques.set(id, plaque);
  }

  function resize(width, height, narrow) {
    const view = narrow ? 4.6 : 5.2;
    const aspect = width / Math.max(height, 1);
    camera.left = -view * aspect;
    camera.right = view * aspect;
    camera.top = view;
    camera.bottom = -view;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height, false);
  }

  function sync(board, previous, snap) {
    const live = new Set();
    board.forEach((cell, index) => {
      if (!cell) return;
      live.add(cell.id);
      const [x, y, z] = cellOrigin(index);
      let model = meshes.get(cell.id);
      if (!model) {
        place(cell.id, cell.tier, index, !snap);
        model = meshes.get(cell.id);
      }
      const plaque = plaques.get(cell.id);
      if (snap) {
        model.position.set(x, y, z);
        model.scale.setScalar(1);
        plaque.position.set(x, 0.22, z + 0.42);
      } else {
        model.userData.to = { x, y, z };
        plaque.userData.to = { x, y: 0.22, z: z + 0.42 };
      }
    });
    if (previous) {
      previous.forEach((cell, index) => {
        if (!cell || live.has(cell.id)) return;
        const model = meshes.get(cell.id);
        const plaque = plaques.get(cell.id);
        if (!model) return;
        const target = board.find((next) => next && next.tier === cell.tier + 1);
        const at = target ? board.indexOf(target) : index;
        const [x, y, z] = cellOrigin(at);
        if (snap) {
          scene.remove(model);
          scene.remove(plaque);
          meshes.delete(cell.id);
          plaques.delete(cell.id);
        } else {
          model.userData.to = { x, y, z };
          model.userData.drop = true;
          plaque.userData.to = { x, y: 0.22, z: z + 0.42 };
          plaque.userData.drop = true;
        }
      });
    }
  }

  function animate(snap) {
    const step = snap ? 1 : 0.18;
    for (const [id, model] of meshes) {
      const to = model.userData.to;
      if (to) {
        model.position.x += (to.x - model.position.x) * step;
        model.position.y += (to.y - model.position.y) * step;
        model.position.z += (to.z - model.position.z) * step;
      }
      const scale = model.scale.x;
      if (scale < 1) model.scale.setScalar(Math.min(1, scale + (snap ? 1 : 0.2)));
      const plaque = plaques.get(id);
      const plaqueTo = plaque?.userData.to;
      if (plaque && plaqueTo) {
        plaque.position.x += (plaqueTo.x - plaque.position.x) * step;
        plaque.position.y += (plaqueTo.y - plaque.position.y) * step;
        plaque.position.z += (plaqueTo.z - plaque.position.z) * step;
      }
      const arrived = model.userData.drop && to
        && Math.abs(model.position.x - to.x) < 0.05
        && Math.abs(model.position.z - to.z) < 0.05;
      if (model.userData.drop && (snap || arrived)) {
        scene.remove(model);
        if (plaque) scene.remove(plaque);
        meshes.delete(id);
        plaques.delete(id);
      }
    }
  }

  function render() {
    renderer.render(scene, camera);
  }

  return { resize, sync, animate, render, dispose: () => renderer.dispose() };
}
