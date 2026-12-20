import * as THREE from 'three';

function addBox(parent, x, y, z, w, h, d, color, emissive = 0x000000, emissiveIntensity = 0) {
  const geo = new THREE.BoxGeometry(w, h, d);
  const mat = new THREE.MeshStandardMaterial({
    color,
    emissive,
    emissiveIntensity,
    roughness: 0.85,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function addQuad(parent, a, b, c, d, color) {
  const geo = new THREE.BufferGeometry();
  const vertices = new Float32Array([
    ...a, ...b, ...c,
    ...a, ...c, ...d,
  ]);
  geo.setAttribute('position', new THREE.BufferAttribute(vertices, 3));
  geo.computeVertexNormals();
  const mat = new THREE.MeshStandardMaterial({
    color,
    side: THREE.DoubleSide,
    roughness: 0.88,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function addTri(parent, a, b, c, color) {
  const geo = new THREE.BufferGeometry();
  const vertices = new Float32Array([...a, ...b, ...c]);
  geo.setAttribute('position', new THREE.BufferAttribute(vertices, 3));
  geo.computeVertexNormals();
  const mat = new THREE.MeshStandardMaterial({
    color,
    side: THREE.DoubleSide,
    roughness: 0.88,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

export function createCabin() {
  const group = new THREE.Group();
  const cx = -11.6;
  const cz = -0.2;

  // Stone foundation & log walls
  addBox(group, cx, 0.18, cz, 4.8, 0.36, 3.9, '#6b6555');
  addBox(group, cx, 1.55, cz, 4.1, 2.4, 3.3, '#bc8856');

  for (let i = 0; i < 7; i++) {
    const y = 0.44 + i * 0.33;
    addBox(group, cx, y, cz + 1.66, 4.15, 0.035, 0.035, '#805d40');
    addBox(group, cx + 2.06, y, cz, 0.035, 0.035, 3.3, '#805d40');
  }

  // Gable roof & slats
  const roofColor = new THREE.Color('#654b43');
  const front = cz + 1.92;
  const back = cz - 1.92;
  const a = [cx - 2.43, 2.68, front];
  const b = [cx + 2.43, 2.68, front];
  const c = [cx, 4.05, front];
  const d = [cx - 2.43, 2.68, back];
  const e = [cx + 2.43, 2.68, back];
  const f = [cx, 4.05, back];

  addQuad(group, a, c, f, d, roofColor);
  addQuad(group, c, b, e, f, roofColor.clone().multiplyScalar(1.15));
  addTri(group, a, b, c, '#ab784f');
  addTri(group, d, f, e, '#ab784f');

  for (let i = 0; i < 15; i++) {
    const z = back + ((front - back) * i) / 14;
    for (const side of [-1, 1]) {
      const p = [cx, 4.065, z];
      const q = [cx + side * 2.43, 2.695, z];
      addQuad(
        group,
        p,
        q,
        [q[0], q[1] + 0.018, z + 0.045],
        [p[0], p[1] + 0.018, z + 0.045],
        '#443b34'
      );
    }
  }

  // Chimney
  addBox(group, cx + 0.95, 3.65, cz - 0.65, 0.47, 1.35, 0.55, '#82746b');
  addBox(group, cx + 0.95, 4.35, cz - 0.65, 0.61, 0.14, 0.68, '#564942');

  // Door & knob
  addBox(group, cx - 0.1, 1.12, cz + 1.69, 0.8, 1.62, 0.1, '#57483b');
  const knob = new THREE.Mesh(
    new THREE.SphereGeometry(0.045, 8, 6),
    new THREE.MeshStandardMaterial({ color: '#e5b971', emissive: '#e5b971', emissiveIntensity: 0.3 })
  );
  knob.position.set(cx + 0.15, 1.08, cz + 1.77);
  group.add(knob);

  // Emissive windows (front & right side)
  const windowPanes = [];
  for (const x of [cx - 1.3, cx + 1.3]) {
    addBox(group, x, 1.68, cz + 1.69, 0.87, 0.84, 0.09, '#594b40');
    windowPanes.push(addBox(group, x, 1.68, cz + 1.745, 0.67, 0.65, 0.03, '#ffd88d', '#ffb84d', 0.8));
    addBox(group, x, 1.68, cz + 1.78, 0.05, 0.67, 0.03, '#785c47');
    addBox(group, x, 1.68, cz + 1.78, 0.67, 0.05, 0.03, '#785c47');
  }
  addBox(group, cx + 2.08, 1.68, cz, 0.1, 0.85, 1.1, '#594b40');
  windowPanes.push(addBox(group, cx + 2.14, 1.68, cz, 0.03, 0.66, 0.88, '#ffd88d', '#ffb84d', 0.8));

  // Porch, planks, steps, posts & railings
  addBox(group, cx, 0.24, cz + 2.14, 3.8, 0.22, 1.05, '#997454');
  for (let i = 0; i < 3; i++) {
    addBox(group, cx, 0.18 - i * 0.045, cz + 2.69 + i * 0.24, 1.75, 0.12, 0.34, '#a48966');
  }
  for (let i = 0; i < 12; i++) {
    const x = cx - 1.78 + i * 0.32;
    addBox(group, x, 0.37, cz + 2.15, 0.29, 0.055, 1.0, i % 2 ? '#ad895f' : '#99734f');
  }
  for (const x of [cx - 1.83, cx - 1.1, cx + 1.1, cx + 1.83]) {
    addBox(group, x, 0.73, cz + 2.6, 0.095, 0.82, 0.095, '#765638');
  }
  for (const side of [-1, 1]) {
    addBox(group, cx + side * 1.47, 1.1, cz + 2.6, 0.79, 0.085, 0.1, '#88613d');
    addBox(group, cx + side * 1.47, 0.64, cz + 2.6, 0.79, 0.06, 0.065, '#88613d');
  }

  // Firewood stack & porch lantern
  for (let i = 0; i < 5; i++) {
    for (let j = 0; j < 3; j++) {
      addBox(group, cx - 2.46 + i * 0.15, 0.18 + j * 0.14, cz + 0.9, 0.13, 0.13, 0.72, '#795739');
    }
  }
  const lantern = addBox(group, cx - 0.64, 1.96, cz + 1.83, 0.15, 0.28, 0.15, '#ffd49a', '#ffbe6b', 1.2);
  windowPanes.push(lantern);

  const lanternLight = new THREE.PointLight('#ffbe6b', 0, 12);
  lanternLight.position.set(cx - 0.64, 1.96, cz + 2.1);
  group.add(lanternLight);

  // Exact world offset onto the flattened cabin pad (-16.0, 0.48, 1.0)
  group.position.set(-4.4, 0.48, 1.2);

  function updateNightGlow(dayFactor) {
    const nightGlow = 1 - dayFactor;
    for (const pane of windowPanes) {
      pane.material.emissiveIntensity = 0.25 + nightGlow * 1.45;
    }
    lanternLight.intensity = nightGlow * 4.5;
  }

  return { group, updateNightGlow };
}