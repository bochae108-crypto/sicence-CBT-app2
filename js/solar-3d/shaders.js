// 태양계 3D - 셰이더 모음 (그래픽 카드가 직접 그리는 그림 코드, GLSL)

// ===== 3D 잡음 (값 노이즈 + fbm) =====
export const NOISE = /* glsl */ `
float hash3(vec3 p) {
  p = fract(p * 0.3183099 + 0.1);
  p *= 17.0;
  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}
float noise3(vec3 x) {
  vec3 i = floor(x);
  vec3 f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(hash3(i + vec3(0.0, 0.0, 0.0)), hash3(i + vec3(1.0, 0.0, 0.0)), f.x),
        mix(hash3(i + vec3(0.0, 1.0, 0.0)), hash3(i + vec3(1.0, 1.0, 0.0)), f.x), f.y),
    mix(mix(hash3(i + vec3(0.0, 0.0, 1.0)), hash3(i + vec3(1.0, 0.0, 1.0)), f.x),
        mix(hash3(i + vec3(0.0, 1.0, 1.0)), hash3(i + vec3(1.0, 1.0, 1.0)), f.x), f.y), f.z);
}
// 겹칠 때마다 방향을 비틀어서 네모난 무늬(격자 자국)가 보이지 않게 해요
const mat3 ROT = mat3(0.00, 0.80, 0.60, -0.80, 0.36, -0.48, -0.60, -0.48, 0.64);
float fbm(vec3 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 5; i++) {
    v += a * noise3(p);
    p = ROT * p * 2.03 + vec3(1.7, 9.2, 5.3);
    a *= 0.5;
  }
  return v;
}

// 그래디언트 노이즈: 값 노이즈보다 매끄러워서 넓게 펼쳐지는 성운·은하수에 써요
vec3 hash33(vec3 p3) {
  p3 = fract(p3 * vec3(0.1031, 0.1030, 0.0973));
  p3 += dot(p3, p3.yxz + 33.33);
  return -1.0 + 2.0 * fract((p3.xxy + p3.yxx) * p3.zyx);
}
float gnoise(vec3 p) {
  vec3 i = floor(p);
  vec3 f = fract(p);
  vec3 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  return mix(
    mix(mix(dot(hash33(i + vec3(0.0, 0.0, 0.0)), f - vec3(0.0, 0.0, 0.0)), dot(hash33(i + vec3(1.0, 0.0, 0.0)), f - vec3(1.0, 0.0, 0.0)), u.x),
        mix(dot(hash33(i + vec3(0.0, 1.0, 0.0)), f - vec3(0.0, 1.0, 0.0)), dot(hash33(i + vec3(1.0, 1.0, 0.0)), f - vec3(1.0, 1.0, 0.0)), u.x), u.y),
    mix(mix(dot(hash33(i + vec3(0.0, 0.0, 1.0)), f - vec3(0.0, 0.0, 1.0)), dot(hash33(i + vec3(1.0, 0.0, 1.0)), f - vec3(1.0, 0.0, 1.0)), u.x),
        mix(dot(hash33(i + vec3(0.0, 1.0, 1.0)), f - vec3(0.0, 1.0, 1.0)), dot(hash33(i + vec3(1.0, 1.0, 1.0)), f - vec3(1.0, 1.0, 1.0)), u.x), u.y), u.z);
}
// fbm과 비슷한 범위(평균 약 0.47)가 나오게 맞춤
float gfbm(vec3 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 5; i++) {
    v += a * gnoise(p);
    p = ROT * p * 2.03 + vec3(1.7, 9.2, 5.3);
    a *= 0.5;
  }
  return 0.47 + v;
}
`;

// ===== 태양 표면 (끓어오르는 듯 움직이는 무늬) =====
export const SUN_VERTEX = /* glsl */ `
varying vec3 vPos;
varying vec3 vNormal;
varying vec3 vViewDir;
void main() {
  vPos = position;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vNormal = normalize(normalMatrix * normal);
  vViewDir = normalize(-mv.xyz);
  gl_Position = projectionMatrix * mv;
}
`;

export const SUN_FRAGMENT = NOISE + /* glsl */ `
uniform float time;
varying vec3 vPos;
varying vec3 vNormal;
varying vec3 vViewDir;
void main() {
  vec3 p = normalize(vPos);
  float n1 = fbm(p * 4.0 + vec3(time * 0.04, time * 0.03, -time * 0.05));
  float n2 = fbm(p * 14.0 - vec3(time * 0.12));
  float heat = n1 * 0.6 + n2 * 0.4;
  vec3 color = mix(vec3(1.0, 0.32, 0.04), vec3(1.0, 0.85, 0.45), smoothstep(0.32, 0.68, heat));

  // 흑점
  float spots = smoothstep(0.68, 0.76, fbm(p * 2.2 + vec3(40.0)));
  color *= 1.0 - spots * 0.55;

  // 가장자리가 조금 어두워 보이는 효과 (주연 감광)
  float facing = max(dot(vNormal, vViewDir), 0.0);
  color *= 0.55 + 0.45 * sqrt(facing);

  gl_FragColor = vec4(color * 2.6, 1.0); // 1보다 밝게 → 빛 번짐(블룸)
}
`;

// ===== 행성 대기 (가장자리가 빛나는 막) =====
export const ATMOSPHERE_VERTEX = /* glsl */ `
varying vec3 vNormal;
varying vec3 vViewDir;
varying vec3 vWorldNormal;
varying vec3 vWorldPos;
void main() {
  vec4 world = modelMatrix * vec4(position, 1.0);
  vWorldPos = world.xyz;
  vWorldNormal = normalize(mat3(modelMatrix) * normal);
  vec4 mv = viewMatrix * world;
  vNormal = normalize(normalMatrix * normal);
  vViewDir = normalize(-mv.xyz);
  gl_Position = projectionMatrix * mv;
}
`;

export const ATMOSPHERE_FRAGMENT = /* glsl */ `
uniform vec3 glowColor;
uniform float intensity;
varying vec3 vNormal;
varying vec3 vViewDir;
varying vec3 vWorldNormal;
varying vec3 vWorldPos;
void main() {
  float rim = 1.0 - max(dot(vNormal, vViewDir), 0.0);
  float glow = pow(rim, 2.5) * intensity;
  // 태양(원점)을 바라보는 쪽이 더 밝게
  float lit = dot(vWorldNormal, normalize(-vWorldPos));
  glow *= 0.15 + 0.85 * smoothstep(-0.25, 0.5, lit);
  gl_FragColor = vec4(glowColor * glow, glow);
}
`;

// ===== 은하수 · 성운 배경 =====
export const NEBULA_VERTEX = /* glsl */ `
varying vec3 vDir;
void main() {
  vDir = position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

export const NEBULA_FRAGMENT = NOISE + /* glsl */ `
varying vec3 vDir;
void main() {
  vec3 d = normalize(vDir);

  // 은하수 띠
  vec3 galaxyNormal = normalize(vec3(0.35, 1.0, 0.25));
  float g = dot(d, galaxyNormal);
  float band = exp(-g * g * 22.0);
  float n1 = gfbm(d * 3.0);
  float n2 = gfbm(d * 7.0 + vec3(7.0));
  float dust = smoothstep(0.45, 0.75, gfbm(d * 10.0 + vec3(3.0)));
  vec3 milky = mix(vec3(0.07, 0.06, 0.12), vec3(0.32, 0.27, 0.38), n2) * band * (0.25 + 0.9 * n1);
  milky *= 1.0 - dust * 0.65 * band;

  // 은하 중심 쪽은 더 밝고 따뜻한 색
  vec3 coreDir = normalize(vec3(1.0, -0.35, 0.0));
  float core = exp(-pow(length(d - coreDir) * 2.2, 2.0));
  milky += vec3(0.35, 0.26, 0.18) * core * band * n1 * 0.8;

  // 여기저기 흩어진 성운
  float neb = smoothstep(0.55, 0.85, gfbm(d * 2.0 + vec3(13.0)));
  vec3 nebColor = mix(vec3(0.22, 0.05, 0.28), vec3(0.04, 0.12, 0.32), gfbm(d * 4.0 + vec3(21.0)));

  vec3 color = (milky + nebColor * neb * 0.4) * 0.55;
  gl_FragColor = vec4(color, 1.0);
}
`;

// ===== 별 (반짝이는 점) =====
export const STAR_VERTEX = /* glsl */ `
attribute float size;
attribute vec3 starColor;
attribute float phase;
uniform float time;
uniform float pixelRatio;
varying vec3 vColor;
varying float vTwinkle;
void main() {
  vColor = starColor;
  vTwinkle = 0.7 + 0.3 * sin(time * (0.8 + fract(phase) * 2.0) + phase);
  gl_PointSize = size * pixelRatio;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

export const STAR_FRAGMENT = /* glsl */ `
varying vec3 vColor;
varying float vTwinkle;
void main() {
  float d = length(gl_PointCoord - vec2(0.5));
  float a = 1.0 - smoothstep(0.0, 0.5, d);
  a = a * a;
  gl_FragColor = vec4(vColor * vTwinkle * 1.6 * a, a);
}
`;
