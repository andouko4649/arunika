import * as THREE from 'three';
import { fbm, smoothstep } from '../math/util.js';

export const LAKE = { x: 1.5, z: 3.0, rx: 13.5, rz: 10.2, y: 0.12 };

const PEAKS = [
  [-22, -20, 15, 16],
  [-10, -29, 21, 17],
  [4, -35, 27, 18],
  [21, -27, 20, 16],
  [32, -14, 15, 17],
  [-36, -7, 13, 16],
  [39, 7, 10, 17],
  [-32, 24, 9, 17],
  [22, 34, 10, 18],
];

export function lakeRadius(x, z) {
  const a = Math.atan2((z - LAKE.z) / LAKE.rz, (x - LAKE.x) / LAKE.rx);
  return (
    Math.hypot((x - LAKE.x) / LAKE.rx, (z - LAKE.z) / LAKE.rz) /
    (1 + 0.05 * Math.sin(5 * a) + 0.035 * Math.cos(9 * a))
  );
}

export function getTerrainHeight(x, z) {
  const r = lakeRadius(x, z);
  let hill = 0;
  for (const [px, pz, h, w] of PEAKS) {
    const d = Math.hypot((x - px) / w, (z - pz) / w);
    hill = Math.max(hill, h * Math.pow(Math.max(0, 1 - d), 1.08));
  }

  const ridge = 1 - Math.abs(2 * fbm(x * 0.19, z * 0.19) - 1);
  const h =
    0.35 +
    1.15 * fbm(x * 0.12, z * 0.12) +
    hill * (0.72 + 0.42 * ridge) +
    hill * 0.28 * (fbm(x * 0.55, z * 0.55) - 0.42) +
    hill * 0.075 * (fbm(x * 1.45, z * 1.45) - 0.45);

  const bank = smoothstep(0.98, 1.65, r);
  let y = -1.8 + 2.06 * smoothstep(0.69, 1.025, r) + bank * (h - 0.26);

  // Flatten cabin pad around (-16, 1)
  const flat = 1 - smoothstep(3.6, 5.8, Math.hypot(x + 16, z - 1));
  y = y * (1 - flat) + 0.48 * flat;
  return y;
}

export function createTerrainMesh() {
  const size = 104; // extent = 52 -> [-52, 52]
  const segments = 180;
  const geo = new THREE.PlaneGeometry(size, size, segments, segments);
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    pos.setY(i, getTerrainHeight(x, z));
  }
  geo.computeVertexNormals();

  const norm = geo.attributes.normal;
  const colors = new Float32Array(pos.count * 3);

  const cGrassA = new THREE.Color('#294e32');
  const cGrassB = new THREE.Color('#6e9255');
  const cRockA = new THREE.Color('#4e5960');
  const cRockB = new THREE.Color('#8b9397');
  const cSnow = new THREE.Color('#e8eeea');
  const cShore = new THREE.Color('#a99b73');
  const cLakeBed = new THREE.Color('#536c55');
  const tmp = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const slope = 1 - norm.getY(i);
    const t = fbm(x * 0.24 + 7, z * 0.24 - 5);
    const r = lakeRadius(x, z);

    const grass = cGrassA.clone().lerp(cGrassB, t);
    const rock = cRockA.clone().lerp(cRockB, t);
    tmp.copy(grass).lerp(rock, Math.max(smoothstep(0.17, 0.59, slope), smoothstep(7, 14, y)));

    const snow = smoothstep(12.0 + 3 * t, 16.8 + 2 * t, y) * (1 - 0.65 * smoothstep(0.36, 0.8, slope));
    tmp.lerp(cSnow, snow);

    tmp.lerp(cShore, 1 - smoothstep(1.005, 1.14, r));
    if (y < 0.1) tmp.copy(cLakeBed);

    colors[i * 3] = tmp.r;
    colors[i * 3 + 1] = tmp.g;
    colors[i * 3 + 2] = tmp.b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.92,
    metalness: 0.02,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  return mesh;
}