import * as THREE from 'three';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import { LAKE } from './terrain.js';

export function createLakeWater() {
  const geo = new THREE.CircleGeometry(1, 96);
  geo.scale(LAKE.rx * 1.08, LAKE.rz * 1.08, 1);

  const reflector = new Reflector(geo, {
    clipBias: 0.003,
    textureWidth: Math.floor(window.innerWidth * 0.75),
    textureHeight: Math.floor(window.innerHeight * 0.75),
    color: 0x3b7375,
  });
  reflector.position.set(LAKE.x, LAKE.y, LAKE.z);
  reflector.rotation.x = -Math.PI / 2
  reflector.material.uniforms.uTime = { value: 0 };
  reflector.material.uniforms.uSunDir = { value: new THREE.Vector3(0, 1, -1).normalize() };
  reflector.material.uniforms.uDay = { value: 1.0 };

  reflector.material.vertexShader = reflector.material.vertexShader
    .replace(
      'varying vec4 vUv;',
      `varying vec4 vUv;
      varying vec3 vWorldPos;`
    )
    .replace(
      'gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );',
      `vec4 worldPos = modelMatrix * vec4( position, 1.0 );
      vWorldPos = worldPos.xyz;
      gl_Position = projectionMatrix * viewMatrix * worldPos;`
    );

  reflector.material.fragmentShader = reflector.material.fragmentShader
    .replace(
      `varying vec4 vUv;
      varying vec3 vWorldPos;
      uniform float uTime;
      uniform vec3 uSunDir;
      uniform float uDay;

     float wHash(vec2 p) {
      return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
    }
    float wNoise(vec2 p) {
      vec2 i = floor(p);
      vec2 f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      return mix(
      mix(wHash(i), wHash(i + vec2(1.0, 0.0)), f.x),
      mix(wHash(i + vec2(0.0, 1.0)), wHash(i + vec2(1.0, 1.0)), f.x),
      f.y
      );
    }
    float wFbm(vec2 p) {
      return 0.53 * wNoise(p)
        + 0.27 * wNoise(p * 2.03)
        + 0.13 * wNoise(p * 4.17)
        + 0.07 * wNoise(p * 8.33);
    }`
    )
    .replace(
      'vec4 base = texture2DProj( tDiffuse, vUv );',
      `vec2 wp = vWorldPos.xz;
      float n1 = wFbm(wp * 3.1 + vec2(uTime * 0.28, -uTime * 0.16));
      float n2 = wNoise(wp * 5.2 - uTime * 0.20);
      vec2 ripple = vec2(
        sin(wp.y * 5.1 + uTime * 1.2) + (n1 - 0.5) * 0.45,
        cos(wp.x * 4.3 + uTime * 0.9) + (n2 - 0.5) * 0.45
      ) * 0.0032 * vUv.w;
      vec4 distortedUv = vUv;
    distortedUv.xy += ripple;
 vec4 base = texture2DProj( tDiffuse, distortedUv );`
    )
    .replace(
      `float r = length((wp - vec2(1.5, 3.0)) / vec2(13.5, 10.2));
      vec3 deepTeal = vec3(0.055, 0.235, 0.275);
      vec3 shoreTeal = vec3(0.125, 0.355, 0.315);
      vec3 waterLinear = mix(deepTeal, shoreTeal, pow(clamp(r, 0.0, 1.0), 4.0)) * mix(0.22, 0.95, uDay);

      vec3 reflectedLinear = pow(max(base.rgb, vec3(0.0)), vec3(2.2));
      vec3 viewDir = normalize(cameraPosition - vWorldPos);
      vec3 waveNorm = normalize(vec3(
        -0.0552 * cos(wp.x * 2.4 + uTime * 1.6) + (n1 - 0.5) * 0.11,
        1.0,
        0.0532 * sin(wp.y * 2.8 - uTime * 1.3) + (n2 - 0.5) * 0.10
      ));
      float fresnel = pow(1.0 - max(0.0, dot(waveNorm, viewDir)), 3.0);

      vec3 col = mix(waterLinear, reflectedLinear, 0.34 + 0.58 * fresnel);

      float spec = pow(max(0.0, dot(waveNorm, normalize(uSunDir + viewDir))), 90.0);
      col += vec3(1.0, 0.89, 0.66) * spec * 0.85 * uDay;
      col += vec3(0.10, 0.17, 0.15) * pow(n1, 5.0) * uDay;

      gl_FragColor = vec4(col, 1.0);`
    )

  // Fallback flat surface when Reflection toggle is disabled
  const flatMat = new THREE.MeshStandardMaterial({
    color: 0x3b7375,
    roughness: 0.25,
    metalness: 0.1,
  });
  const flatWater = new THREE.Mesh(geo, flatMat);
  flatWater.position.copy(reflector.position);
  flatWater.visible = false;
  flatWater.receiveShadow = true;
  flatWater.rotation.x = -Math.PI / 2

  function update(motionTime, sunPosition, dayFactor) {
    reflector.material.uniforms.uTime.value = motionTime;
    reflector.material.uniforms.uSunDir.value.copy(sunPosition).normalize();
    reflector.material.uniforms.uDay.value = dayFactor;
    flatWater.position.y = LAKE.y + Math.sin(motionTime * 1.8) * 0.015;
  }

  return { reflector, flatWater, update };
}