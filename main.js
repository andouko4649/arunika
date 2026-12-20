import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { params } from './state.js';
import { clamp } from './math/util.js';
import { createTerrainMesh } from './world/terrain.js';
import { createLakeWater } from './world/water.js';
import { createSidePanel } from './ui.js';
import { createCabin } from './world/cabin.js';
import { createBoat } from './world/boat.js';
import { createWorldProps } from './world/prop.js';
import { createLangitObjects } from './world/langit.js';

const TARGET = new THREE.Vector3(-2, 6.0, -4);

// Renderer
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
document.body.appendChild(renderer.domElement);

// Scene & Fog
const scene = new THREE.Scene();
scene.background = new THREE.Color('#84bfd4');
scene.fog = new THREE.FogExp2('#d9e9db', 0.011);

// Cameras (Perspective + Orthographic)
const aspect = window.innerWidth / window.innerHeight;
const perspCam = new THREE.PerspectiveCamera(54, aspect, 0.1, 250);
const orthoCam = new THREE.OrthographicCamera(-20 * aspect, 20 * aspect, 20, -20, 0.1, 250);
let activeCam = perspCam;

const controls = new OrbitControls(activeCam, renderer.domElement);
controls.target.copy(TARGET);
controls.enableDamping = true;
controls.minDistance = 26;
controls.maxDistance = 105;
controls.minPolarAngle = THREE.MathUtils.degToRad(90 - 82);
controls.maxPolarAngle = THREE.MathUtils.degToRad(90 - 7);

// Lighting
const hemiLight = new THREE.HemisphereLight('#b9dcff', '#3a4f38', 0.8);
const sunLight = new THREE.DirectionalLight('#fff2d4', 1.8);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(2048, 2048);
sunLight.shadow.camera.near = 10;
sunLight.shadow.camera.far = 140;
sunLight.shadow.camera.left = -45;
sunLight.shadow.camera.right = 45;
sunLight.shadow.camera.top = 45;
sunLight.shadow.camera.bottom = -45;
sunLight.shadow.bias = -0.0005;
sunLight.shadow.normalBias = 0.04;
scene.add(hemiLight, sunLight);

// World Meshes
const terrain = createTerrainMesh();
const { reflector, flatWater, update: updateWater } = createLakeWater();
const axesHelper = new THREE.AxesHelper(6);
const cabin = createCabin();
const boat = createBoat();
const prop = createWorldProps();
const langit = createLangitObjects();
axesHelper.position.y = 0.16;
axesHelper.visible = params.showAxes;
scene.add(terrain, reflector, cabin.group, boat.group, prop, langit.group, flatWater, axesHelper);

// Sync spherical sliders -> camera
function syncCameraFromParams() {
  const az = THREE.MathUtils.degToRad(params.azimuth);
  const el = THREE.MathUtils.degToRad(params.elevation);
  const d = params.distance;

  activeCam.position.set(
    TARGET.x + d * Math.sin(az) * Math.cos(el),
    TARGET.y + d * Math.sin(el),
    TARGET.z + d * Math.cos(az) * Math.cos(el)
  );
  activeCam.lookAt(TARGET);
  controls.target.copy(TARGET);
  controls.update();

  if (activeCam === orthoCam) {
    const a = window.innerWidth / window.innerHeight;
    const half = d * 0.365;
    orthoCam.left = -half * a;
    orthoCam.right = half * a;
    orthoCam.top = half;
    orthoCam.bottom = -half;
    orthoCam.updateProjectionMatrix();
  }
}

// Sync OrbitControls drag -> sliders
controls.addEventListener('change', () => {
  const offset = activeCam.position.clone().sub(controls.target);
  const d = offset.length();
  params.distance = Math.round(clamp(d, 26, 105));
  params.elevation = Math.round(clamp(THREE.MathUtils.radToDeg(Math.asin(offset.y / d)), 7, 82));
  params.azimuth = Math.round(THREE.MathUtils.radToDeg(Math.atan2(offset.x, offset.z)));
});

controls.addEventListener('start', () => {
  params.autoOrbit = false;
});

function switchProjection() {
  const prevPos = activeCam.position.clone();
  activeCam = params.projection === 'ortho' ? orthoCam : perspCam;
  activeCam.position.copy(prevPos);
  controls.object = activeCam;
  syncCameraFromParams();
}

function setWireFrameScene(enabled) {
  scene.traverse((obj) => {
    if (obj.isMesh && obj.material && 'wireframe' in obj.material) {
      obj.material.wireframe = enabled;
    }
  })
}

createSidePanel({
  onCameraSlider: syncCameraFromParams,
  onProjectionChange: switchProjection,
  onWireframeChange: setWireFrameScene,
  onReflectionChange: (v) => {
    reflector.visible = v;
    flatWater.visible = !v;
  },
  onAxesChange: (v) => {
    axesHelper.visible = v;
  },
  onReset: () => {
    switchProjection();
    setWireFrameScene(params.wireframe);
    reflector.visible = params.reflection;
    flatWater.visible = !params.reflection;
    axesHelper.visible = params.showAxes;
  },
  onExportPNG: () => {
    const a = document.createElement('a');
    a.download = 'Arunika_Alpine_3D.png';
    a.href = renderer.domElement.toDataURL('image/png');
    a.click();
  },
});

syncCameraFromParams();

// Day/Night cycle lighting update
const cNightSky = new THREE.Color('#101d3e');
const cDaySky = new THREE.Color('#84bfd4');
const cHorizonDay = new THREE.Color('#d9e9db');
const cHorizonNight = new THREE.Color('#33425e');
const cTwilight = new THREE.Color('#e6ac85');

function updateLighting(hour, motionTime) {
  const elev = Math.sin(((hour - 6) * Math.PI * 2) / 24);
  const day = clamp((elev + 0.08) / 0.65, 0, 1);
  const twilight = clamp(1 - Math.abs(elev) * 4, 0, 1);

  const sky = cNightSky.clone().lerp(cDaySky, day);
  const fogCol = cHorizonNight.clone().lerp(cHorizonDay, day).lerp(cTwilight, twilight * 0.74);

  scene.background.copy(sky);
  scene.fog.color.copy(fogCol);

  const sunAngle = ((hour - 6) * Math.PI * 2) / 24;
  sunLight.position.set(35 * Math.cos(sunAngle), 12 + 28 * Math.max(0.14, elev), -48);
  sunLight.intensity = 0.25 + 1.65 * day;
  hemiLight.intensity = 0.25 + 0.65 * day;
  cabin.updateNightGlow(day);
  langit.update(day, sunAngle, elev, motionTime)
  updateWater(motionTime, sunLight.position, day);
}

window.addEventListener('resize', () => {
  const a = window.innerWidth / window.innerHeight;
  perspCam.aspect = a;
  perspCam.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  syncCameraFromParams();
});

const hudEl = document.querySelector('.hud');
const hudTitle = hudEl ? hudEl.textContent.trim() : 'Fajar Pegunungan 3D';
let frameCount = 0;
let lastFpsTime = performance.now();
let prevTime = performance.now();
let motionTime = 0;

function animate(now = performance.now()) {
  requestAnimationFrame(animate);

  const dt = Math.min((now - prevTime) / 1000, 0.25);
  prevTime = now;

  if (params.animate) {
    motionTime += dt;
  }

  if (params.autoOrbit) {
    params.azimuth = ((((params.azimuth + dt * 8 + 180) % 360) + 360) % 360) - 180;
    syncCameraFromParams();
  }

  updateLighting(params.timeOfDay, motionTime);
  boat.update(motionTime, params);
  controls.update();
  renderer.render(scene, activeCam);

  frameCount++;
  if (hudEl && now - lastFpsTime >= 600) {
    const fps = Math.round((frameCount * 1000) / (now - lastFpsTime));
    const tris = renderer.info.render.triangles.toLocaleString('id-ID');
    hudEl.textContent = `${hudTitle} · ${fps} FPS · ${tris} tris`;
    frameCount = 0;
    lastFpsTime = now;
  }
}

animate();