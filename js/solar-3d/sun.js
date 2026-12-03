// 태양계 3D - 태양 (움직이는 표면 + 빛무리 + 행성을 비추는 빛)

import * as THREE from "three";
import { SUN_VERTEX, SUN_FRAGMENT } from "./shaders.js";
import { glowTexture } from "./textures.js";

export function createSun(data) {
  const group = new THREE.Group();

  // 표면
  const uniforms = { time: { value: 0 } };
  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: SUN_VERTEX,
    fragmentShader: SUN_FRAGMENT
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(data.radius, 96, 64), material);
  mesh.userData.id = data.id;
  group.add(mesh);

  // 빛무리 (코로나) 두 겹
  const glowMap = glowTexture();
  const makeGlow = (scale, color, opacity) => {
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
      map: glowMap,
      color,
      opacity,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    }));
    sprite.scale.setScalar(data.radius * scale);
    group.add(sprite);
    return sprite;
  };
  const innerGlow = makeGlow(3.2, 0xffb060, 0.85);
  const outerGlow = makeGlow(8, 0xff7a30, 0.18);

  // 행성을 비추는 빛 (거리에 따라 약해지지 않게)
  const light = new THREE.PointLight(0xfff1dd, Math.PI, 0, 0);
  group.add(light);

  return {
    data,
    group,
    mesh,
    worldPosition: target => target.set(0, 0, 0),
    update(time, spin) {
      uniforms.time.value = time;
      mesh.rotation.y += spin * 0.05;
      // 빛무리가 천천히 숨 쉬듯 커졌다 작아지기
      const pulse = 1 + Math.sin(time * 0.8) * 0.03;
      innerGlow.scale.setScalar(data.radius * 3.2 * pulse);
      outerGlow.scale.setScalar(data.radius * 8 * (2 - pulse));
    }
  };
}
