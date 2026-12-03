// 태양계 3D - 행성 (공전, 자전, 기울기, 대기, 고리, 달, 궤도선, 이름표)

import * as THREE from "three";
import { CSS2DObject } from "three/addons/renderers/CSS2DRenderer.js";
import { planetTexture, earthTextures, cloudTexture, ringTexture } from "./textures.js";
import { ATMOSPHERE_VERTEX, ATMOSPHERE_FRAGMENT } from "./shaders.js";

const DEG = Math.PI / 180;
const MAX_SPIN = 4; // 자전이 너무 빨라 보이지 않게 (라디안/초)

function atmosphereMaterial({ color, intensity }) {
  return new THREE.ShaderMaterial({
    uniforms: {
      glowColor: { value: new THREE.Color(color) },
      intensity: { value: intensity }
    },
    vertexShader: ATMOSPHERE_VERTEX,
    fragmentShader: ATMOSPHERE_FRAGMENT,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });
}

// 고리: 안쪽 → 바깥쪽으로 고리 그림이 펴지도록 UV를 다시 정하기
function createRing(planetRadius, { inner, outer, kind }) {
  const rIn = planetRadius * inner, rOut = planetRadius * outer;
  const geometry = new THREE.RingGeometry(rIn, rOut, 160, 1);
  const pos = geometry.attributes.position;
  const uv = geometry.attributes.uv;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    uv.setXY(i, (v.length() - rIn) / (rOut - rIn), 0.5);
  }
  const material = new THREE.MeshStandardMaterial({
    map: ringTexture(kind),
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: false,
    roughness: 1,
    metalness: 0
  });
  const ring = new THREE.Mesh(geometry, material);
  ring.rotation.x = -Math.PI / 2; // 적도면에 눕히기
  return ring;
}

export function createPlanet(data) {
  // 궤도면 → 공전 위치 → 자전축 기울기 순서로 묶기
  const pivot = new THREE.Group();
  pivot.rotation.order = "YXZ";
  pivot.rotation.y = data.node * DEG;
  pivot.rotation.x = data.incline * DEG;

  const anchor = new THREE.Group(); // 공전하며 움직이는 자리
  pivot.add(anchor);

  const tilt = new THREE.Group(); // 자전축 기울기 (공전해도 방향이 그대로라 계절이 생겨요)
  tilt.rotation.z = data.tilt * DEG;
  anchor.add(tilt);

  // 행성 본체
  let material;
  if (data.id === "earth") {
    const t = earthTextures();
    material = new THREE.MeshStandardMaterial({ map: t.map, roughnessMap: t.roughnessMap, roughness: 1, metalness: 0 });
  } else {
    material = new THREE.MeshStandardMaterial({ map: planetTexture(data.id), roughness: 0.95, metalness: 0 });
  }
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(data.radius, 64, 48), material);
  mesh.userData.id = data.id;
  tilt.add(mesh);

  // 지구 구름
  let clouds = null;
  if (data.id === "earth") {
    clouds = new THREE.Mesh(
      new THREE.SphereGeometry(data.radius * 1.015, 64, 48),
      new THREE.MeshStandardMaterial({ map: cloudTexture(), transparent: true, depthWrite: false, roughness: 1 })
    );
    tilt.add(clouds);
  }

  // 대기
  if (data.atmosphere) {
    const atmosphere = new THREE.Mesh(new THREE.SphereGeometry(data.radius * 1.08, 48, 32), atmosphereMaterial(data.atmosphere));
    tilt.add(atmosphere);
  }

  // 고리
  if (data.ring) tilt.add(createRing(data.radius, data.ring));

  // 달
  let moonPivot = null;
  if (data.moon) {
    const moonPlane = new THREE.Group();
    moonPlane.rotation.x = data.moon.incline * DEG;
    anchor.add(moonPlane);
    moonPivot = new THREE.Group();
    moonPlane.add(moonPivot);
    const moon = new THREE.Mesh(
      new THREE.SphereGeometry(data.moon.radius, 32, 24),
      new THREE.MeshStandardMaterial({ map: planetTexture("moon"), roughness: 1, metalness: 0 })
    );
    moon.position.x = data.moon.distance;
    moonPivot.add(moon);
  }

  // 궤도선
  const points = [];
  for (let k = 0; k < 256; k++) {
    const a = (k / 256) * Math.PI * 2;
    points.push(new THREE.Vector3(Math.cos(a) * data.distance, 0, -Math.sin(a) * data.distance));
  }
  const orbitMaterial = new THREE.LineBasicMaterial({ color: 0x9db8ff, transparent: true, opacity: 0.16, depthWrite: false });
  const orbitLine = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(points), orbitMaterial);
  pivot.add(orbitLine);

  // 이름표
  const labelEl = document.createElement("button");
  labelEl.type = "button";
  labelEl.className = "planet-label";
  labelEl.textContent = data.name;
  const label = new CSS2DObject(labelEl);
  label.position.set(0, data.radius + 0.9, 0);
  anchor.add(label);

  const startAngle = data.start * DEG;

  return {
    data,
    pivot,
    mesh,
    orbitLine,
    labelEl,

    // 행성의 현재 우주 속 위치
    worldPosition(target) {
      mesh.updateWorldMatrix(true, false);
      return mesh.getWorldPosition(target);
    },

    setSelected(on) {
      orbitMaterial.opacity = on ? 0.6 : 0.16;
      orbitMaterial.color.set(on ? 0xffffff : 0x9db8ff);
      labelEl.classList.toggle("active", on);
    },

    // simDays: 흐른 날 수,  spin: 이번 순간에 돌릴 양(초 × 속도)
    update(simDays, spin) {
      const a = startAngle + (simDays / data.period) * Math.PI * 2;
      anchor.position.set(Math.cos(a) * data.distance, 0, -Math.sin(a) * data.distance);

      const spinStep = Math.min(MAX_SPIN, 1.2 / data.rotation) * spin;
      mesh.rotation.y += spinStep;
      if (clouds) clouds.rotation.y += spinStep * 1.15;
      if (moonPivot) moonPivot.rotation.y = (simDays / data.moon.period) * Math.PI * 2;
    }
  };
}
