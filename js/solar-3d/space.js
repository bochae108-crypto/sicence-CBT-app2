// 태양계 3D - 우주 배경 (은하수·성운, 별, 소행성대)

import * as THREE from "three";
import { NEBULA_VERTEX, NEBULA_FRAGMENT, STAR_VERTEX, STAR_FRAGMENT } from "./shaders.js";

// 은하수와 성운 배경: 처음에 한 번만 그려서 배경 그림(큐브맵)으로 써요 → 매 순간 다시 그리지 않아 가벼워요
export function createNebulaBackground(renderer) {
  const material = new THREE.ShaderMaterial({
    vertexShader: NEBULA_VERTEX,
    fragmentShader: NEBULA_FRAGMENT,
    side: THREE.BackSide,
    depthWrite: false
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(100, 64, 32), material);
  const bgScene = new THREE.Scene();
  bgScene.add(sky);

  const target = new THREE.WebGLCubeRenderTarget(1024, { type: THREE.HalfFloatType });
  const cubeCamera = new THREE.CubeCamera(1, 1000, target);
  cubeCamera.update(renderer, bgScene);

  sky.geometry.dispose();
  material.dispose();
  return target.texture;
}

// 별 7,000개: 색과 크기가 다르고, 일부는 은하수 띠에 몰려 있어요
export function createStars(count = 7000) {
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const phases = new Float32Array(count);

  // 별 색: 파란 별 ~ 하얀 별 ~ 노란 별 ~ 붉은 별
  const palette = [
    [0.66, 0.76, 1.0], [0.82, 0.88, 1.0], [1.0, 1.0, 1.0],
    [1.0, 0.95, 0.84], [1.0, 0.84, 0.62], [1.0, 0.68, 0.5]
  ];
  const galaxyNormal = new THREE.Vector3(0.35, 1.0, 0.25).normalize();
  const dir = new THREE.Vector3();

  for (let i = 0; i < count; i++) {
    // 고르게 흩어진 방향
    const u = Math.random() * 2 - 1;
    const theta = Math.random() * Math.PI * 2;
    const s = Math.sqrt(1 - u * u);
    dir.set(s * Math.cos(theta), u, s * Math.sin(theta));

    // 40%는 은하수 띠 쪽으로 모으기
    if (Math.random() < 0.4) {
      dir.addScaledVector(galaxyNormal, -dir.dot(galaxyNormal) * 0.85).normalize();
    }

    const r = 900 + Math.random() * 500;
    positions[i * 3] = dir.x * r;
    positions[i * 3 + 1] = dir.y * r;
    positions[i * 3 + 2] = dir.z * r;

    const c = palette[Math.floor(Math.random() * palette.length)];
    colors.set(c, i * 3);

    const k = Math.random();
    sizes[i] = k > 0.995 ? 4.5 + Math.random() * 2 : k > 0.95 ? 2.4 + Math.random() * 1.5 : 1.0 + Math.random() * 1.3;
    phases[i] = Math.random() * Math.PI * 2;
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute("starColor", new THREE.BufferAttribute(colors, 3));
  geometry.setAttribute("size", new THREE.BufferAttribute(sizes, 1));
  geometry.setAttribute("phase", new THREE.BufferAttribute(phases, 1));

  const material = new THREE.ShaderMaterial({
    uniforms: {
      time: { value: 0 },
      pixelRatio: { value: Math.min(window.devicePixelRatio, 2) }
    },
    vertexShader: STAR_VERTEX,
    fragmentShader: STAR_FRAGMENT,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });

  const stars = new THREE.Points(geometry, material);
  stars.frustumCulled = false;
  stars.update = time => { material.uniforms.time.value = time; };
  return stars;
}

// 소행성대: 화성과 목성 사이에 작은 바위 수천 개 (한 번에 그리는 인스턴스 방식)
export function createAsteroidBelt({ inner, outer, count }) {
  const geometry = new THREE.DodecahedronGeometry(1, 0);
  const material = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0, flatShading: true });
  const belt = new THREE.InstancedMesh(geometry, material, count);

  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  for (let i = 0; i < count; i++) {
    const r = inner + ((Math.random() + Math.random()) / 2) * (outer - inner); // 가운데에 더 많이
    const a = Math.random() * Math.PI * 2;
    dummy.position.set(Math.cos(a) * r, (Math.random() - 0.5) * 1.4, -Math.sin(a) * r);
    dummy.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
    const s = 0.05 + Math.pow(Math.random(), 4) * 0.2;
    dummy.scale.set(s * (0.7 + Math.random() * 0.6), s * (0.7 + Math.random() * 0.6), s);
    dummy.updateMatrix();
    belt.setMatrixAt(i, dummy.matrix);

    color.setHSL(0.07 + Math.random() * 0.03, 0.12 + Math.random() * 0.15, 0.32 + Math.random() * 0.25);
    belt.setColorAt(i, color);
  }
  belt.instanceMatrix.needsUpdate = true;
  if (belt.instanceColor) belt.instanceColor.needsUpdate = true;
  return belt;
}
