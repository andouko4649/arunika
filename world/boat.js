import * as THREE from 'three';
import { LAKE } from './terrain.js';

export function createBoat() {
  const group = new THREE.Group();

  const outline = [
    [-0.62, -0.85],
    [0, -1.55],
    [0.62, -0.85],
    [0.66, 0.82],
    [0.34, 1.14],
    [-0.34, 1.14],
    [-0.66, 0.82],
  ];

  // Hull sides & deck floor
  const hullVerts = [];
  const deckVerts = [];
  for (let i = 0; i < outline.length; i++) {
    const a = outline[i];
    const b = outline[(i + 1) % outline.length];

    const b0 = [a[0] * 0.74, -0.12, a[1] * 0.84];
    const t0 = [a[0], 0.3, a[1]];
    const t1 = [b[0], 0.3, b[1]];
    const b1 = [b[0] * 0.74, -0.12, b[1] * 0.84];

    hullVerts.push(...b0, ...t0, ...t1, ...b0, ...t1, ...b1);
    deckVerts.push(0, 0.08, 0, b[0], 0.26, b[1], a[0], 0.26, a[1]);
  }

  const hullGeo = new THREE.BufferGeometry();
  hullGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(hullVerts), 3));
  hullGeo.computeVertexNormals();
  group.add(
    new THREE.Mesh(
      hullGeo,
      new THREE.MeshStandardMaterial({ color: '#a95e43', side: THREE.DoubleSide, roughness: 0.75 })
    )
  );

  const deckGeo = new THREE.BufferGeometry();
  deckGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(deckVerts), 3));
  deckGeo.computeVertexNormals();
  group.add(
    new THREE.Mesh(
      deckGeo,
      new THREE.MeshStandardMaterial({ color: '#d0a775', roughness: 0.85 })
    )
  );

  // Bench & mast
  const bench = new THREE.Mesh(
    new THREE.BoxGeometry(1.12, 0.13, 0.29),
    new THREE.MeshStandardMaterial({ color: '#795239', roughness: 0.85 })
  );
  bench.position.set(0, 0.37, 0.5);
  group.add(bench);

  const mast = new THREE.Mesh(
    new THREE.CylinderGeometry(0.035, 0.045, 2.35, 8),
    new THREE.MeshStandardMaterial({ color: '#6b5544', roughness: 0.85 })
  );
  mast.position.set(0, 0.32 + 2.35 / 2, 0);
  group.add(mast);

  // Main sail & jib sail
  const mainSailGeo = new THREE.BufferGeometry();
  mainSailGeo.setAttribute(
    'position',
    new THREE.BufferAttribute(new Float32Array([0.05, 2.55, 0, 0.05, 0.68, 0, 1.1, 0.68, 0]), 3)
  );
  mainSailGeo.computeVertexNormals();
  group.add(
    new THREE.Mesh(
      mainSailGeo,
      new THREE.MeshStandardMaterial({
        color: '#f4e3b7',
        emissive: '#f4e3b7',
        emissiveIntensity: 0.12,
        side: THREE.DoubleSide,
        roughness: 0.7,
      })
    )
  );

  const jibSailGeo = new THREE.BufferGeometry();
  jibSailGeo.setAttribute(
    'position',
    new THREE.BufferAttribute(new Float32Array([-0.05, 2.45, 0.03, -0.8, 0.86, 0.03, -0.05, 0.86, 0.03]), 3)
  );
  jibSailGeo.computeVertexNormals();
  group.add(
    new THREE.Mesh(
      jibSailGeo,
      new THREE.MeshStandardMaterial({
        color: '#cf774b',
        emissive: '#cf774b',
        emissiveIntensity: 0.1,
        side: THREE.DoubleSide,
        roughness: 0.7,
      })
    )
  );

  function update(motionTime, params) {
    const t = motionTime * 0.22;
    group.position.set(
      LAKE.x + params.boatTransX + Math.sin(t) * 2.4,
      0.17 + Math.sin(motionTime * 1.8) * 0.025,
      LAKE.z + Math.cos(t) * 2.2
    );
    group.rotation.y = THREE.MathUtils.degToRad(params.boatRotY) + Math.sin(t) * 0.5;
    group.scale.setScalar(params.boatScale);
  }

  group.traverse((child) => {
    if (child.isMesh) {
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });
  return { group, update };
}