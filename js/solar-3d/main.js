// JY의 우주과학 연구실 - 태양계 3D (Three.js)
// 파일 나눔: data.js(천체 정보) · textures.js(행성 무늬) · shaders.js(셰이더)
//           space.js(배경·별·소행성대) · sun.js(태양) · planets.js(행성) · main.js(화면·조작)

import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { SMAAPass } from "three/addons/postprocessing/SMAAPass.js";
import { CSS2DRenderer } from "three/addons/renderers/CSS2DRenderer.js";

import { SUN, PLANETS, ASTEROID_BELT, DAYS_PER_SECOND, OVERVIEW } from "./data.js";
import { createNebulaBackground, createStars, createAsteroidBelt } from "./space.js";
import { createSun } from "./sun.js";
import { createPlanet } from "./planets.js";

const stage = document.getElementById("stage");
const loadingEl = document.getElementById("loading");

// ===== 상태 =====
const state = {
  paused: false,
  speed: 1,
  simDays: 0,   // 흐른 날 수
  elapsed: 0    // 실제로 흐른 초
};

let renderer, labelRenderer, scene, camera, controls, composer, stars, sun, belt;
const bodies = [];      // 태양 + 행성
const bodyById = {};
const pickables = [];   // 클릭할 수 있는 3D 물체

// ===== 카메라 이동 (선택한 천체로 날아가서 따라가기) =====
let focus = null;
let fly = null;
const lastFocusPos = new THREE.Vector3();
const tmpTarget = new THREE.Vector3();
const tmpPos = new THREE.Vector3();
const tmpDelta = new THREE.Vector3();
const OVERVIEW_POS = new THREE.Vector3(...OVERVIEW.camera);
const OVERVIEW_TARGET = new THREE.Vector3(...OVERVIEW.target);

const easeInOut = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

function focusOn(id) {
  const body = bodyById[id];
  if (!body) return;
  focus = body;

  const r = body.data.radius;
  const p = body.worldPosition(new THREE.Vector3());
  let offset;
  if (id === "sun") {
    offset = new THREE.Vector3(0, 0.45, 1).normalize().multiplyScalar(30);
  } else {
    // 태양 쪽에서 비스듬히 바라봐서 낮과 밤의 경계가 보이게
    const toSun = p.clone().setY(0).negate().normalize();
    const side = new THREE.Vector3(-toSun.z, 0, toSun.x);
    const extra = body.data.ring ? r * 2.5 : 0;
    offset = toSun.multiplyScalar(0.35).add(side.multiplyScalar(0.85)).add(new THREE.Vector3(0, 0.4, 0))
      .normalize().multiplyScalar(r * 5 + 3 + extra);
  }

  fly = { t: 0, duration: 1.6, fromPos: camera.position.clone(), fromTarget: controls.target.clone(), offset };
  lastFocusPos.copy(p);
  controls.minDistance = Math.max(r * 1.6, 1.5);
  showInfo(body.data);
  markSelected(id);
}

function overview() {
  focus = null;
  fly = { t: 0, duration: 1.6, fromPos: camera.position.clone(), fromTarget: controls.target.clone() };
  controls.minDistance = 8;
  hideInfo();
  markSelected(null);
}

function updateCamera(dt) {
  if (fly) {
    fly.t = Math.min(1, fly.t + dt / fly.duration);
    const e = easeInOut(fly.t);
    let toTarget, toPos;
    if (focus) {
      toTarget = focus.worldPosition(tmpTarget);
      toPos = tmpPos.copy(toTarget).add(fly.offset);
    } else {
      toTarget = OVERVIEW_TARGET;
      toPos = OVERVIEW_POS;
    }
    camera.position.lerpVectors(fly.fromPos, toPos, e);
    controls.target.lerpVectors(fly.fromTarget, toTarget, e);
    if (fly.t >= 1) {
      fly = null;
      if (focus) lastFocusPos.copy(toTarget);
    }
  } else if (focus) {
    // 천체가 움직인 만큼 카메라도 같이 움직이기 (마우스로 돌려 보기는 그대로 가능)
    const p = focus.worldPosition(tmpTarget);
    tmpDelta.subVectors(p, lastFocusPos);
    camera.position.add(tmpDelta);
    controls.target.add(tmpDelta);
    lastFocusPos.copy(p);
  }
}

// ===== 화면 오른쪽 정보판 =====
const infoPanel = document.getElementById("infoPanel");

function showInfo(data) {
  document.getElementById("infoOrder").textContent = data.order ? `태양에서 ${data.order}번째 행성` : data.orderText;
  document.getElementById("infoName").innerHTML = `${data.name}<span>${data.en}</span>`;
  document.getElementById("infoDesc").textContent = data.desc;
  document.getElementById("infoStats").innerHTML = data.stats
    .map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`)
    .join("");
  infoPanel.hidden = false;
  // 다시 나타날 때 움직임 효과 다시 주기
  infoPanel.style.animation = "none";
  void infoPanel.offsetWidth;
  infoPanel.style.animation = "";
  updateViewShift();
}

function hideInfo() {
  infoPanel.hidden = true;
  updateViewShift();
}

// 좁은 화면에서는 정보판이 아래를 가리므로, 가려진 높이의 절반만큼 장면을 위로 올려 보여 주기
const narrowScreen = window.matchMedia("(max-width: 900px)");
function updateViewShift() {
  const w = stage.clientWidth, h = stage.clientHeight;
  let shift = 0;
  if (!infoPanel.hidden && narrowScreen.matches) {
    const covered = stage.getBoundingClientRect().bottom - infoPanel.getBoundingClientRect().top;
    shift = Math.max(0, Math.round(covered / 2));
  }
  if (shift) camera.setViewOffset(w, h, 0, shift, w, h);
  else camera.clearViewOffset();
}

function markSelected(id) {
  document.querySelectorAll("#bodyList button").forEach(btn => {
    btn.classList.toggle("active", btn.dataset.id === id);
  });
  bodies.forEach(b => b.setSelected && b.setSelected(b.data.id === id));
}

// ===== 마우스로 천체 고르기 =====
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
const downAt = new THREE.Vector2();

function pick(event) {
  const rect = renderer.domElement.getBoundingClientRect();
  pointer.set(((event.clientX - rect.left) / rect.width) * 2 - 1, -((event.clientY - rect.top) / rect.height) * 2 + 1);
  raycaster.setFromCamera(pointer, camera);
  const hit = raycaster.intersectObjects(pickables, false)[0];
  return hit ? hit.object.userData.id : null;
}

function setupPointer() {
  const canvas = renderer.domElement;
  canvas.addEventListener("pointerdown", e => downAt.set(e.clientX, e.clientY));
  canvas.addEventListener("pointerup", e => {
    if (downAt.distanceTo(new THREE.Vector2(e.clientX, e.clientY)) > 5) return; // 끌기는 클릭이 아님
    const id = pick(e);
    if (id) focusOn(id);
  });
  canvas.addEventListener("pointermove", e => {
    if (e.buttons) return;
    canvas.style.cursor = pick(e) ? "pointer" : "";
  });
}

// ===== 조작판 =====
function setupUI() {
  // 왼쪽 천체 목록
  const list = document.getElementById("bodyList");
  [SUN, ...PLANETS].forEach(data => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.dataset.id = data.id;
    btn.innerHTML = `<span class="swatch" style="background:${data.color}"></span>${data.name}`;
    btn.addEventListener("click", () => focusOn(data.id));
    list.appendChild(btn);
  });

  // 이름표 클릭
  bodies.forEach(b => {
    if (b.labelEl) b.labelEl.addEventListener("click", () => focusOn(b.data.id));
  });

  const playBtn = document.getElementById("playBtn");
  const togglePlay = () => {
    state.paused = !state.paused;
    playBtn.textContent = state.paused ? "▶ 재생" : "⏸ 일시정지";
  };
  playBtn.addEventListener("click", togglePlay);

  const speed = document.getElementById("speed");
  const speedText = document.getElementById("speedText");
  speed.addEventListener("input", () => {
    state.speed = Number(speed.value);
    speedText.textContent = `${state.speed}×`;
  });

  document.getElementById("orbitToggle").addEventListener("change", e => {
    bodies.forEach(b => { if (b.orbitLine) b.orbitLine.visible = e.target.checked; });
  });
  document.getElementById("labelToggle").addEventListener("change", e => {
    labelRenderer.domElement.classList.toggle("hidden", !e.target.checked);
  });

  document.getElementById("resetBtn").addEventListener("click", overview);
  document.getElementById("infoClose").addEventListener("click", overview);

  // 키보드: Esc 전체 보기, 스페이스 일시정지
  document.addEventListener("keydown", e => {
    if (e.key === "Escape") overview();
    if (e.key === " " && !["BUTTON", "INPUT"].includes(e.target.tagName)) {
      e.preventDefault();
      togglePlay();
    }
  });
}

const timeText = document.getElementById("timeText");
function updateTimeText() {
  const years = Math.floor(state.simDays / 365.25);
  const days = Math.floor(state.simDays - years * 365.25);
  timeText.textContent = `경과 ${years}년 ${days}일`;
}

// ===== 화면 크기 맞추기 =====
function resize() {
  const w = stage.clientWidth, h = stage.clientHeight;
  if (!w || !h) return;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
  composer.setSize(w, h);
  labelRenderer.setSize(w, h);
  updateViewShift();
}

// ===== 장면 만들기 =====
function init() {
  const w = stage.clientWidth, h = stage.clientHeight;
  const pixelRatio = Math.min(window.devicePixelRatio, 2);

  renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(pixelRatio);
  renderer.setSize(w, h);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  stage.prepend(renderer.domElement);

  labelRenderer = new CSS2DRenderer();
  labelRenderer.setSize(w, h);
  labelRenderer.domElement.className = "label-layer";
  stage.appendChild(labelRenderer.domElement);

  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(45, w / h, 0.1, 5000);
  camera.position.copy(OVERVIEW_POS);

  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.minDistance = 8;
  controls.maxDistance = 400;
  controls.target.copy(OVERVIEW_TARGET);

  // 빛 번짐(블룸) 효과 + 계단 현상 줄이기(SMAA)
  // (멀티샘플 버퍼와 블룸을 함께 쓰면 일부 그래픽 카드에서 화면이 까맣게 나와서 SMAA를 써요)
  composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType }));
  composer.setPixelRatio(pixelRatio);
  composer.setSize(w, h);
  composer.addPass(new RenderPass(scene, camera));
  composer.addPass(new UnrealBloomPass(new THREE.Vector2(w, h), 0.75, 0.5, 0.9));
  composer.addPass(new OutputPass());
  composer.addPass(new SMAAPass(w * pixelRatio, h * pixelRatio));

  // 우주 배경
  scene.background = createNebulaBackground(renderer);
  stars = createStars();
  scene.add(stars);
  scene.add(new THREE.AmbientLight(0x8890b0, 0.4)); // 밤쪽도 아주 살짝 보이게

  // 태양
  sun = createSun(SUN);
  scene.add(sun.group);
  bodies.push(sun);
  bodyById.sun = sun;
  pickables.push(sun.mesh);

  // 소행성대
  belt = createAsteroidBelt(ASTEROID_BELT);
  scene.add(belt);

  // 행성
  PLANETS.forEach(data => {
    const planet = createPlanet(data);
    scene.add(planet.pivot);
    bodies.push(planet);
    bodyById[data.id] = planet;
    pickables.push(planet.mesh);
  });

  setupUI();
  setupPointer();
  new ResizeObserver(resize).observe(stage);

  const clock = new THREE.Clock();
  renderer.setAnimationLoop(() => {
    const dt = Math.min(clock.getDelta(), 0.1);
    const rate = state.paused ? 0 : state.speed;
    state.elapsed += dt;
    state.simDays += dt * DAYS_PER_SECOND * rate;

    sun.update(state.elapsed, dt * rate);
    bodies.forEach(b => { if (b !== sun) b.update(state.simDays, dt * rate); });
    belt.rotation.y = (state.simDays / ASTEROID_BELT.period) * Math.PI * 2;
    stars.update(state.elapsed);
    stars.position.copy(camera.position); // 별은 늘 아주 멀리 있게

    updateCamera(dt);
    controls.update();

    composer.render();
    labelRenderer.render(scene, camera);
    updateTimeText();
  });

  loadingEl.classList.add("done");
}

// 글자가 먼저 보이도록 한 박자 쉬었다가 만들기
requestAnimationFrame(() => requestAnimationFrame(() => {
  try {
    init();
  } catch (error) {
    console.error(error);
    loadingEl.textContent = "이 컴퓨터에서는 3D 화면을 표시할 수 없어요. (WebGL을 지원하는 크롬에서 열어 주세요)";
  }
}));

// 확인·디버깅용
window.solar3d = {
  state, focusOn, overview,
  get camera() { return camera; }, get scene() { return scene; },
  get renderer() { return renderer; }, get composer() { return composer; }
};
