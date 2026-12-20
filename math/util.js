export const clamp = (x, a, b) => Math.max(a, Math.min(b, x))

export function smoothstep(edge0, edge1, x) {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

export function createRng(seed = 129128) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function hash2(x, z) {
  const n = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
  return n - Math.floor(n);
}

export function noise2(x, z) {
  const i = Math.floor(x);
  const j = Math.floor(z);
  const a = x - i;
  const b = z - j;
  const u = a * a * (3 - 2 * a);
  const v = b * b * (3 - 2 * b);
  return (
    (hash2(i, j) * (1 - u) + hash2(i + 1, j) * u) * (1 - v) +
    (hash2(i, j + 1) * (1 - u) + hash2(i + 1, j + 1) * u) * v
  );
}

export function fbm(x, z, octaves = 5) {
  let value = 0;
  let weight = 0.53;
  for (let i = 0; i < octaves; i++) {
    value += weight * noise2(x, z);
    x *= 2.04;
    z *= 2.04;
    weight *= 0.5;
  }
  return value;
}