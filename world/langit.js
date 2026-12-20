import * as THREE from 'three';
import { createRng } from '../math/util.js';

export function createLangitObjects() {
  const group = new THREE.Group();
  const rng = createRng(99812);
  const range = (a, b) => a + (b - a) * rng();

  // Sun & Moon
  const sun = new THREE.Mesh(
    new THREE.SphereGeometry(1.25, 20, 12),
    new THREE.MeshBasicMaterial({ color: '#ffe4a3', fog: false })
  );
  const moon = new THREE.Mesh(
    new THREE.SphereGeometry(0.84, 16, 10),
    new THREE.MeshBasicMaterial({ color: '#d5e6f1', fog: false })
  );
  moon.position.set(-27, 25, -38);
  group.add(sun, moon);

  // Night Stars (InstancedMesh)
  const starCount = 90;
  const starInst = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.045, 4, 3),
    new THREE.MeshBasicMaterial({ color: '#d4e5f4', fog: false }),
    starCount
  );
  const dummy = new THREE.Object3D();
  for (let i = 0; i < starCount; i++) {
    const a = range(0, Math.PI * 2);
    const e = range(0.3, 1.4);
    const r = 42;
    dummy.position.set(
      r * Math.cos(e) * Math.cos(a),
      r * Math.sin(e),
      r * Math.cos(e) * Math.sin(a)
    );
    dummy.updateMatrix();
    starInst.setMatrixAt(i, dummy.matrix);
  }
  group.add(starInst);

  // 3 Drifting Cloud Clusters
  const clouds = [];
  const cloudMat = new THREE.MeshStandardMaterial({
    color: '#ecf0e8',
    emissive: '#ecf0e8',
    emissiveIntensity: 0.45,
    roughness: 1,
  });
  for (let c = 0; c < 3; c++) {
    const cluster = new THREE.Group();
    for (let i = 0; i < 5; i++) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 6), cloudMat);
      puff.position.set((i - 2) * 0.92, range(-0.2, 0.3), range(-0.4, 0.4));
      puff.scale.set(1.25, range(0.5, 0.85), 0.72);
      cluster.add(puff);
    }
    cluster.userData = {
      baseX: -22 + c * 20,
      y: 16 + c * 2.2,
      z: -24 - c * 4,
      speed: 0.35 + c * 0.1,
    };
    group.add(cluster);
    clouds.push(cluster);
  }

  function update(dayFactor, sunAngle, elev, motionTime) {
    const isNight = dayFactor < 0.23;
    stars.visible = isNight;
    moon.visible = isNight;
    sun.visible = !isNight;
    sun.position.set(35 * Math.cos(sunAngle), 12 + 28 * Math.max(0, elev), -48);

    for (const cluster of clouds) {
      const { baseX, y, z, speed } = cluster.userData;
      const wrappedX = ((((baseX + motionTime * speed + 45) % 90) + 90) % 90) - 45;
      cluster.position.set(wrappedX, y, z);
    }
  }

  const stars = starInst;
  return { group, update };
}