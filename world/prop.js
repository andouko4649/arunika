import * as THREE from 'three';
import { createRng } from '../math/util.js';
import { LAKE, lakeRadius, getTerrainHeight } from './terrain.js';

function getSlopeNormalY(x, z) {
  const d = 0.1;
  const nx = getTerrainHeight(x - d, z) - getTerrainHeight(x + d, z);
  const ny = 2 * d;
  const nz = getTerrainHeight(x, z - d) - getTerrainHeight(x, z + d);
  return ny / Math.hypot(nx, ny, nz);
}

// Build a single unit-height pine tree geometry with vertex colors for InstancedMesh
function createPineGeometry() {
  const positions = [];
  const colors = [];

  const pushTri = (a, b, c, col) => {
    positions.push(...a, ...b, ...c);
    colors.push(col.r, col.g, col.b, col.r, col.g, col.b, col.r, col.g, col.b);
  };

  // Trunk
  const trunkCol = new THREE.Color('#584532');
  const segs = 7;
  for (let i = 0; i < segs; i++) {
    const a = (i * Math.PI * 2) / segs;
    const b = ((i + 1) * Math.PI * 2) / segs;
    const p0 = [0.045 * Math.cos(a), 0, 0.045 * Math.sin(a)];
    const p1 = [0.045 * Math.cos(b), 0, 0.045 * Math.sin(b)];
    const u0 = [0.025 * Math.cos(a), 0.85, 0.025 * Math.sin(a)];
    const u1 = [0.025 * Math.cos(b), 0.85, 0.025 * Math.sin(b)];
    pushTri(p0, u0, p1, trunkCol);
    pushTri(p1, u0, u1, trunkCol);
  }

  // 6 tiered foliage whorls
  for (let j = 0; j < 6; j++) {
    const r = 0.24 - 0.035 * j;
    const base = 0.16 + 0.115 * j;
    const hh = 0.39 - 0.022 * j;
    const n = 9;
    const baseCol = new THREE.Color(j < 2 ? '#263e2c' : j < 4 ? '#365b36' : '#527749');
    const tip = [0, base + hh, 0];

    for (let k = 0; k < n; k++) {
      const a = (k * Math.PI * 2) / n;
      const b = ((k + 1) * Math.PI * 2) / n;
      const p = [r * Math.cos(a), base, r * Math.sin(a)];
      const q = [r * Math.cos(b), base, r * Math.sin(b)];
      const mid = [r * 0.57 * Math.cos((a + b) / 2), base + hh * 0.42, r * 0.57 * Math.sin((a + b) / 2)];

      pushTri(p, tip, mid, baseCol);
      pushTri(mid, tip, q, baseCol.clone().multiplyScalar(0.9));
      pushTri(p, mid, q, baseCol.clone().multiplyScalar(0.74));
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  return geo;
}

// Build a 3-blade grass clump geometry
function createGrassClumpGeometry(rng) {
  const positions = [];
  for (let j = 0; j < 3; j++) {
    const a = rng() * Math.PI * 2;
    const dx = 0.045 * Math.cos(a);
    const dz = 0.045 * Math.sin(a);
    const tx = (rng() - 0.5) * 0.2;
    const tz = (rng() - 0.5) * 0.2;
    positions.push(-dx, 0, -dz, dx, 0, dz, tx, 1, tz);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.computeVertexNormals();
  return geo;
}

export function createWorldProps() {
  const group = new THREE.Group();
  const rng = createRng(129128);
  const range = (a, b) => a + (b - a) * rng();
  const dummy = new THREE.Object3D();
  const tmpColor = new THREE.Color();

  // 1. Dirt Trail
  const pathPoints = [
    [-16, 3], [-16, 4], [-15.5, 5], [-15, 6], [-14.7, 7], [-14.4, 8],
    [-14, 9], [-13, 10], [-12, 11], [-11, 12], [-10, 13], [-9, 14],
    [-8, 15], [-7, 16], [-6, 17], [-5, 18],
  ];
  const pathVerts = [];
  for (let i = 0; i < pathPoints.length - 1; i++) {
    const [ax, az] = pathPoints[i];
    const [bx, bz] = pathPoints[i + 1];
    const len = Math.hypot(-(bz - az), bx - ax) || 1;
    const dx = (-(bz - az) / len) * 0.4;
    const dz = ((bx - ax) / len) * 0.4;

    const corners = [
      [ax + dx, az + dz],
      [bx + dx, bz + dz],
      [bx - dx, bz - dz],
      [ax - dx, az - dz],
    ].map(([x, z]) => [x, getTerrainHeight(x, z) + 0.035, z]);

    pathVerts.push(
      ...corners[0], ...corners[1], ...corners[2],
      ...corners[0], ...corners[2], ...corners[3]
    );
  }
  const pathGeo = new THREE.BufferGeometry();
  pathGeo.setAttribute('position', new THREE.Float32BufferAttribute(pathVerts, 3));
  pathGeo.computeVertexNormals();
  group.add(
    new THREE.Mesh(
      pathGeo,
      new THREE.MeshStandardMaterial({ color: '#a89a75', roughness: 0.95 })
    )
  );

  // 2. Wooden Dock
  const dockGroup = new THREE.Group();
  for (let i = 0; i < 22; i++) {
    const plank = new THREE.Mesh(
      new THREE.BoxGeometry(0.265, 0.12, 1.25),
      new THREE.MeshStandardMaterial({ color: i % 2 ? '#967956' : '#b09369', roughness: 0.85 })
    );
    plank.position.set(-14.6 + i * 0.28, 0.42, 4.1);
    dockGroup.add(plank);
  }
  const postMat = new THREE.MeshStandardMaterial({ color: '#5e4933', roughness: 0.9 });
  const postGeo = new THREE.BoxGeometry(0.15, 1.12, 0.15);
  for (const i of [0, 5, 10, 15, 21]) {
    for (const side of [-1, 1]) {
      const post = new THREE.Mesh(postGeo, postMat);
      post.position.set(-14.6 + i * 0.28, 0.26, 4.1 + side * 0.55);
      dockGroup.add(post);
    }
  }
  group.add(dockGroup);

  // 3. Instanced Pine Forest (up to 760 trees)
  const treeTransforms = [];
  const treeColors = [];
  for (let i = 0; i < 10000 && treeTransforms.length < 760; i++) {
    const x = range(-37, 37);
    const z = range(-30, 31);
    const y = getTerrainHeight(x, z);
    const r = lakeRadius(x, z);

    if (
      r < 1.1 ||
      y > 10.2 ||
      getSlopeNormalY(x, z) < 0.58 ||
      Math.hypot(x + 16, z - 1) < 5.5 ||
      (x < -9 && x > -19 && z > 2 && z < 10) ||
      treeTransforms.some((p) => Math.hypot(x - p.x, z - p.z) < 0.95)
    ) {
      continue;
    }

    const h = range(1.6, 4.1) * (1 - 0.025 * y);
    treeTransforms.push({ x, y, z, h, rot: range(0, Math.PI * 2) });
    const shade = range(0.78, 1.2);
    treeColors.push(new THREE.Color().setRGB(shade, shade, shade));
  }

  const pineGeo = createPineGeometry();
  const pineMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.88 });
  const pineInst = new THREE.InstancedMesh(pineGeo, pineMat, treeTransforms.length);
  pineInst.castShadow = true;
  pineInst.receiveShadow = true;
  treeTransforms.forEach((t, idx) => {
    dummy.position.set(t.x, t.y, t.z);
    dummy.rotation.set(0, t.rot, 0);
    dummy.scale.set(t.h, t.h, t.h);
    dummy.updateMatrix();
    pineInst.setMatrixAt(idx, dummy.matrix);
    pineInst.setColorAt(idx, treeColors[idx]);
  });
  group.add(pineInst);

  // 4. Instanced Shoreline Rocks (220)
  const rockData = [];
  for (let i = 0; i < 220; i++) {
    const a = range(0, Math.PI * 2);
    const r = range(1.05, 1.35);
    const x = LAKE.x + LAKE.rx * r * Math.cos(a);
    const z = LAKE.z + LAKE.rz * r * Math.sin(a);
    if (Math.hypot(x + 16, z - 1) <= 5) continue;

    const s = range(0.14, 0.85);
    rockData.push({
      x,
      y: getTerrainHeight(x, z) + s * 0.15,
      z,
      s,
      rot: range(0, Math.PI * 2),
      shade: range(0.75, 1.15),
    });
  }

  const rockGeo = new THREE.SphereGeometry(1, 8, 5);
  const rockMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.92 });
  const rockInst = new THREE.InstancedMesh(rockGeo, rockMat, rockData.length);
  rockInst.castShadow = true;
  rockInst.receiveShadow = true;
  const baseRockCol = new THREE.Color('#85887e');
  rockData.forEach((rk, idx) => {
    dummy.position.set(rk.x, rk.y, rk.z);
    dummy.rotation.set(0, rk.rot, 0);
    dummy.scale.set(rk.s * 0.68, rk.s * 0.43, rk.s * 0.49);
    dummy.updateMatrix();
    rockInst.setMatrixAt(idx, dummy.matrix);
    tmpColor.copy(baseRockCol).multiplyScalar(rk.shade);
    rockInst.setColorAt(idx, tmpColor);
  });
  group.add(rockInst);

  // 5. Instanced Grass & Wildflowers
  const grassData = [];
  const flowerData = [];
  for (let i = 0; i < 3900; i++) {
    const x = range(-27, 27);
    const z = range(-18, 25);
    const r = lakeRadius(x, z);
    const y = getTerrainHeight(x, z);
    if (r < 1.04 || y > 6 || Math.hypot(x + 16, z - 1) < 4.8) continue;

    const h = range(0.11, 0.43);
    grassData.push({ x, y, z, h, rot: range(0, Math.PI * 2), shade: range(0.7, 1.3) });

    if (i % 9 === 0 && r < 1.8) {
      flowerData.push({ x, y: y + h + 0.015, z, color: i % 2 ? '#e5c665' : '#e9dce5' });
    }
  }

  const grassGeo = createGrassClumpGeometry(rng);
  const grassMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    side: THREE.DoubleSide,
    roughness: 0.9,
  });
  const grassInst = new THREE.InstancedMesh(grassGeo, grassMat, grassData.length);
  const baseGrassCol = new THREE.Color('#607b38');
  grassData.forEach((g, idx) => {
    dummy.position.set(g.x, g.y, g.z);
    dummy.rotation.set(0, g.rot, 0);
    dummy.scale.set(1, g.h, 1);
    dummy.updateMatrix();
    grassInst.setMatrixAt(idx, dummy.matrix);
    tmpColor.copy(baseGrassCol).multiplyScalar(g.shade);
    grassInst.setColorAt(idx, tmpColor);
  });
  group.add(grassInst);

  const flowerGeo = new THREE.CircleGeometry(0.085, 5);
  flowerGeo.rotateX(-Math.PI / 2);
  const flowerMat = new THREE.MeshStandardMaterial({ color: '#ffffff', side: THREE.DoubleSide });
  const flowerInst = new THREE.InstancedMesh(flowerGeo, flowerMat, flowerData.length);
  flowerData.forEach((fl, idx) => {
    dummy.position.set(fl.x, fl.y, fl.z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    flowerInst.setMatrixAt(idx, dummy.matrix);
    tmpColor.set(fl.color);
    flowerInst.setColorAt(idx, tmpColor);
  });
  group.add(flowerInst);

  return group;
}