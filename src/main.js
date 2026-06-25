import * as THREE from 'three';
import { FBXLoader } from 'three/addons/loaders/FBXLoader.js';

clearTimeout(window.__cosmicBootTimer);
const bootError = document.getElementById('boot-error');
if (bootError) bootError.hidden = true;

// ─── Config ───────────────────────────────────────────────────────────────
const JOURNEY_LENGTH = 420;
const MODEL_PATHS = {
  earth: new URL('../Models/Earth.fbx', import.meta.url).href,
  mars: new URL('../Models/Mars.fbx', import.meta.url).href,
  venus: new URL('../Models/Venus.fbx', import.meta.url).href,
};
const PLANET_DATA = [
  { name: 'projects', z: -90, model: 'earth', color: 0x4a90d9, emissive: 0x1a4a8a, size: 9 },
  { name: 'blogs', z: -195, model: 'mars', color: 0xe85d75, emissive: 0x8a2030, size: 7.5 },
  { name: 'achievements', z: -300, model: 'venus', color: 0xf0b429, emissive: 0x8a6010, size: 8.5 },
];
const BLACK_HOLE_Z = -390;

// ─── Scene setup ──────────────────────────────────────────────────────────
const canvas = document.getElementById('space-canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
renderer.setClearColor(0x030014, 1);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.1;

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x030014, 0.0022);

const camera = new THREE.PerspectiveCamera(
  60,
  window.innerWidth / window.innerHeight,
  0.1,
  800
);
camera.position.set(0, 2, 8);

// ─── Lights ───────────────────────────────────────────────────────────────
scene.add(new THREE.AmbientLight(0x404080, 0.6));
const sunLight = new THREE.DirectionalLight(0xffffff, 1.4);
sunLight.position.set(30, 20, 50);
scene.add(sunLight);
const rimLight = new THREE.DirectionalLight(0x8866ff, 0.5);
rimLight.position.set(-20, -10, -30);
scene.add(rimLight);

// ─── Starfield ────────────────────────────────────────────────────────────
function createStarfield(count, spread, size) {
  const geo = new THREE.BufferGeometry();
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    positions[i * 3] = (Math.random() - 0.5) * spread;
    positions[i * 3 + 1] = (Math.random() - 0.5) * spread * 0.6;
    positions[i * 3 + 2] = -Math.random() * spread - 20;
    const tint = 0.6 + Math.random() * 0.4;
    colors[i * 3] = tint;
    colors[i * 3 + 1] = tint;
    colors[i * 3 + 2] = tint + Math.random() * 0.2;
  }
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const mat = new THREE.PointsMaterial({
    size,
    vertexColors: true,
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
  });
  return new THREE.Points(geo, mat);
}

const starsNear = createStarfield(1200, 400, 0.35);
const starsFar = createStarfield(800, 600, 0.2);
scene.add(starsNear, starsFar);

// ─── Spaceship ────────────────────────────────────────────────────────────
function buildSpaceship() {
  const ship = new THREE.Group();

  const bodyGeo = new THREE.ConeGeometry(0.55, 2.2, 6);
  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0xc8d0e8,
    metalness: 0.85,
    roughness: 0.25,
    emissive: 0x1a2040,
    emissiveIntensity: 0.3,
  });
  const body = new THREE.Mesh(bodyGeo, bodyMat);
  body.rotation.x = Math.PI / 2;
  ship.add(body);

  const wingGeo = new THREE.BoxGeometry(2.4, 0.06, 0.7);
  const wingMat = new THREE.MeshStandardMaterial({
    color: 0x8899cc,
    metalness: 0.7,
    roughness: 0.35,
  });
  const wings = new THREE.Mesh(wingGeo, wingMat);
  wings.position.set(0, 0, 0.3);
  ship.add(wings);

  const cockpitGeo = new THREE.SphereGeometry(0.35, 12, 12);
  const cockpitMat = new THREE.MeshStandardMaterial({
    color: 0x66ccff,
    metalness: 0.2,
    roughness: 0.1,
    emissive: 0x224466,
    emissiveIntensity: 0.8,
    transparent: true,
    opacity: 0.85,
  });
  const cockpit = new THREE.Mesh(cockpitGeo, cockpitMat);
  cockpit.position.set(0, 0.15, -0.55);
  ship.add(cockpit);

  // Engine glow
  const engineGeo = new THREE.SphereGeometry(0.18, 8, 8);
  const engineMat = new THREE.MeshBasicMaterial({ color: 0x7c5cff });
  const engineL = new THREE.Mesh(engineGeo, engineMat);
  engineL.position.set(-0.35, 0, 1.1);
  const engineR = engineL.clone();
  engineR.position.x = 0.35;
  ship.add(engineL, engineR);

  ship.userData.engines = [engineL, engineR];
  return ship;
}

const spaceship = buildSpaceship();
scene.add(spaceship);

// Engine trail particles
const trailCount = 80;
const trailGeo = new THREE.BufferGeometry();
const trailPositions = new Float32Array(trailCount * 3);
const trailAlphas = new Float32Array(trailCount);
for (let i = 0; i < trailCount; i++) {
  trailPositions[i * 3] = 0;
  trailPositions[i * 3 + 1] = 0;
  trailPositions[i * 3 + 2] = 0;
  trailAlphas[i] = 0;
}
trailGeo.setAttribute('position', new THREE.BufferAttribute(trailPositions, 3));
const trailMat = new THREE.PointsMaterial({
  color: 0x9966ff,
  size: 0.25,
  transparent: true,
  opacity: 0.7,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
});
const engineTrail = new THREE.Points(trailGeo, trailMat);
scene.add(engineTrail);

let trailIndex = 0;

function emitTrail(x, y, z) {
  trailPositions[trailIndex * 3] = x + (Math.random() - 0.5) * 0.3;
  trailPositions[trailIndex * 3 + 1] = y + (Math.random() - 0.5) * 0.15;
  trailPositions[trailIndex * 3 + 2] = z + Math.random() * 0.4;
  trailGeo.attributes.position.needsUpdate = true;
  trailIndex = (trailIndex + 1) % trailCount;
}

// ─── Planets ──────────────────────────────────────────────────────────────
function normalizeModelToSize(object, targetSize) {
  const box = new THREE.Box3().setFromObject(object);
  const size = box.getSize(new THREE.Vector3());
  const maxDim = Math.max(size.x, size.y, size.z) || 1;
  object.scale.multiplyScalar(targetSize / maxDim);
  box.setFromObject(object);
  object.position.sub(box.getCenter(new THREE.Vector3()));
}

function collectMaterials(object, emissive) {
  const materials = [];
  object.traverse((child) => {
    if (!child.isMesh) return;
    const mats = Array.isArray(child.material) ? child.material : [child.material];
    mats.forEach((mat) => {
      if (!mat) return;
      if (mat.emissive) mat.emissive.set(emissive);
      mat.emissiveIntensity = 0.15;
      materials.push(mat);
    });
  });
  return materials;
}

function createPlanetFromModel(model, { color, emissive, size }) {
  const group = new THREE.Group();
  normalizeModelToSize(model, size);
  group.add(model);

  const atmo = new THREE.Mesh(
    new THREE.SphereGeometry(size * 1.05, 32, 32),
    new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.08,
      side: THREE.BackSide,
    })
  );
  group.add(atmo);

  const beacon = new THREE.Mesh(
    new THREE.SphereGeometry(0.25, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 1 })
  );
  beacon.position.y = size + 2;
  group.add(beacon);

  group.userData.mesh = model;
  group.userData.beacon = beacon;
  group.userData.materials = collectMaterials(model, emissive);
  return group;
}

function getPlanetPosition(data) {
  return new THREE.Vector3(
    data.name === 'projects' ? -14 : data.name === 'blogs' ? 16 : -10,
    data.name === 'achievements' ? -4 : 2,
    data.z
  );
}

const fbxLoader = new FBXLoader();
const planets = [];

async function loadPlanets() {
  await Promise.all(
    PLANET_DATA.map(
      (data) =>
        new Promise((resolve, reject) => {
          fbxLoader.load(
            MODEL_PATHS[data.model],
            (fbx) => {
              const planet = createPlanetFromModel(fbx, data);
              planet.position.copy(getPlanetPosition(data));
              scene.add(planet);
              planets.push({ ...data, mesh: planet });
              resolve();
            },
            undefined,
            reject
          );
        })
    )
  );
}

// ─── Black hole ───────────────────────────────────────────────────────────
function createBlackHole() {
  const group = new THREE.Group();
  group.position.set(0, 0, BLACK_HOLE_Z);

  const coreGeo = new THREE.SphereGeometry(6, 32, 32);
  const coreMat = new THREE.MeshBasicMaterial({ color: 0x000000 });
  group.add(new THREE.Mesh(coreGeo, coreMat));

  // Accretion disk
  const diskGeo = new THREE.RingGeometry(7, 18, 64);
  const diskMat = new THREE.MeshBasicMaterial({
    color: 0xff44aa,
    transparent: true,
    opacity: 0.55,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });
  const disk = new THREE.Mesh(diskGeo, diskMat);
  disk.rotation.x = Math.PI / 2.2;
  group.add(disk);

  const disk2Geo = new THREE.RingGeometry(8, 14, 64);
  const disk2Mat = new THREE.MeshBasicMaterial({
    color: 0x7744ff,
    transparent: true,
    opacity: 0.35,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });
  const disk2 = new THREE.Mesh(disk2Geo, disk2Mat);
  disk2.rotation.x = Math.PI / 2.5;
  disk2.rotation.z = 0.4;
  group.add(disk2);

  // Gravitational lens ring
  const lensGeo = new THREE.TorusGeometry(10, 0.15, 8, 64);
  const lensMat = new THREE.MeshBasicMaterial({
    color: 0xaa88ff,
    transparent: true,
    opacity: 0.4,
  });
  const lens = new THREE.Mesh(lensGeo, lensMat);
  lens.rotation.x = Math.PI / 2;
  group.add(lens);

  group.userData.disk = disk;
  group.userData.disk2 = disk2;
  group.userData.lens = lens;
  return group;
}

const blackHole = createBlackHole();
scene.add(blackHole);

// ─── Scroll & UI ──────────────────────────────────────────────────────────
const panels = document.querySelectorAll('.panel');
const hudDistance = document.querySelector('.hud-distance');
const hudBarFill = document.querySelector('.hud-bar-fill');

function getScrollProgress() {
  const scrollTop = window.scrollY;
  const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
  return maxScroll > 0 ? scrollTop / maxScroll : 0;
}

function getCameraZ(progress) {
  return 8 - progress * (8 + JOURNEY_LENGTH);
}

function updatePanels(progress) {
  panels.forEach((panel, i) => {
    const sectionProgress = i / (panels.length - 1);
    const dist = Math.abs(progress - sectionProgress);
    panel.classList.toggle('visible', dist < 0.14 || (i === 0 && progress < 0.08));
  });
}

function updatePlanetHighlights(camZ) {
  planets.forEach(({ mesh, z }) => {
    const intensity = Math.max(0, 1 - Math.abs(camZ - z) / 40);
    mesh.userData.materials.forEach((mat) => {
      mat.emissiveIntensity = 0.15 + intensity * 0.5;
    });
    mesh.userData.beacon.material.opacity = 0.3 + intensity * 0.7;
    mesh.userData.beacon.scale.setScalar(1 + intensity * 0.5);
    mesh.scale.setScalar(1 + intensity * 0.06);
  });
}

// ─── Animation loop ───────────────────────────────────────────────────────
const clock = new THREE.Clock();
let targetCamZ = 8;
let currentCamZ = 8;
let scrollProgress = 0;

function animate() {
  requestAnimationFrame(animate);
  const t = clock.getElapsedTime();

  scrollProgress = getScrollProgress();
  targetCamZ = getCameraZ(scrollProgress);

  // Smooth camera
  currentCamZ += (targetCamZ - currentCamZ) * 0.08;
  camera.position.z = currentCamZ;

  // Gentle sway
  const sway = Math.sin(t * 0.5) * 0.15;
  camera.position.x = sway;
  camera.position.y = 2 + Math.sin(t * 0.7) * 0.2;

  // Ship follows camera
  spaceship.position.copy(camera.position);
  spaceship.position.z += 1.8;
  spaceship.rotation.z = sway * 0.3;
  spaceship.rotation.x = Math.sin(t * 1.2) * 0.04 - 0.05;

  // Engine pulse
  spaceship.userData.engines.forEach((eng, i) => {
    const pulse = 0.8 + Math.sin(t * 8 + i) * 0.2;
    eng.scale.setScalar(pulse);
    eng.material.color.setHSL(0.72 + Math.sin(t * 3) * 0.05, 0.8, 0.5 + scrollProgress * 0.2);
  });

  if (scrollProgress > 0.02) {
    emitTrail(
      spaceship.position.x,
      spaceship.position.y - 0.1,
      spaceship.position.z + 1.2
    );
  }

  // Rotate planets
  planets.forEach(({ mesh }) => {
    mesh.rotation.y += 0.003;
    mesh.rotation.x = Math.sin(t * 0.3) * 0.05;
  });

  // Black hole animation
  blackHole.userData.disk.rotation.z += 0.006;
  blackHole.userData.disk2.rotation.z -= 0.009;
  blackHole.userData.lens.rotation.z += 0.003;
  blackHole.scale.setScalar(1 + Math.sin(t * 0.8) * 0.03);

  // Parallax stars
  starsNear.rotation.z = t * 0.008;
  starsFar.rotation.z = -t * 0.004;

  updatePanels(scrollProgress);
  updatePlanetHighlights(currentCamZ);

  // HUD
  const ly = (scrollProgress * JOURNEY_LENGTH * 0.1).toFixed(1);
  hudDistance.textContent = `${ly} ly traveled`;
  hudBarFill.style.width = `${scrollProgress * 100}%`;

  renderer.render(scene, camera);
}

// ─── Resize ───────────────────────────────────────────────────────────────
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

window.addEventListener('scroll', () => {}, { passive: true });

panels[0]?.classList.add('visible');

try {
  await loadPlanets();
  animate();
} catch (err) {
  console.error('Cosmic Portfolio failed to start:', err);
  if (bootError) {
    bootError.hidden = false;
    bootError.querySelector('h2').textContent = '3D engine crashed';
    bootError.querySelector('p').textContent = String(err.message || err);
  }
}
