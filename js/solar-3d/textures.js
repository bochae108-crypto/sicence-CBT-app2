// 태양계 3D - 행성 겉모습(텍스처) 만들기
// 사진 파일을 쓰지 않고, 잡음(노이즈)으로 행성 무늬를 직접 그려요.

import * as THREE from "three";

// ===== 잡음 (노이즈) =====
function hash3(x, y, z, seed) {
  let h = seed ^ Math.imul(x, 0x27d4eb2d) ^ Math.imul(y, 0x165667b1) ^ Math.imul(z, 0x9e3779b1);
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967295;
}

function noise3(x, y, z, seed) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const xf = x - xi, yf = y - yi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);
  const w = zf * zf * (3 - 2 * zf);
  const c000 = hash3(xi, yi, zi, seed), c100 = hash3(xi + 1, yi, zi, seed);
  const c010 = hash3(xi, yi + 1, zi, seed), c110 = hash3(xi + 1, yi + 1, zi, seed);
  const c001 = hash3(xi, yi, zi + 1, seed), c101 = hash3(xi + 1, yi, zi + 1, seed);
  const c011 = hash3(xi, yi + 1, zi + 1, seed), c111 = hash3(xi + 1, yi + 1, zi + 1, seed);
  const x00 = c000 + (c100 - c000) * u, x10 = c010 + (c110 - c010) * u;
  const x01 = c001 + (c101 - c001) * u, x11 = c011 + (c111 - c011) * u;
  const y0 = x00 + (x10 - x00) * v, y1 = x01 + (x11 - x01) * v;
  return y0 + (y1 - y0) * w;
}

// 여러 크기의 잡음을 겹쳐서 자연스러운 무늬 만들기
function fbm(x, y, z, seed, octaves = 5) {
  let sum = 0, amp = 0.5, freq = 1, norm = 0;
  for (let i = 0; i < octaves; i++) {
    sum += amp * noise3(x * freq, y * freq, z * freq, seed + i * 101);
    norm += amp;
    amp *= 0.5;
    freq *= 2.02;
  }
  return sum / norm;
}

// ===== 작은 도우미 =====
const clamp01 = t => Math.min(1, Math.max(0, t));
const smoothstep = (e0, e1, x) => {
  const t = clamp01((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
};
const hex = h => {
  const n = parseInt(h.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const mixColor = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

// 구 표면을 세계 지도처럼 펼친 그림(가로:세로 = 2:1)을 한 점씩 칠하기
function paintSphere(width, height, colorAt) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  const img = ctx.createImageData(width, height);
  const data = img.data;

  for (let y = 0; y < height; y++) {
    const lat = Math.PI / 2 - ((y + 0.5) / height) * Math.PI; // 위도 (위가 북극)
    const cosLat = Math.cos(lat), sinLat = Math.sin(lat);
    for (let x = 0; x < width; x++) {
      const lon = ((x + 0.5) / width) * Math.PI * 2; // 경도
      const px = cosLat * Math.cos(lon), py = sinLat, pz = cosLat * Math.sin(lon);
      const c = colorAt(px, py, pz, lat, lon);
      const i = (y * width + x) * 4;
      data[i] = c[0];
      data[i + 1] = c[1];
      data[i + 2] = c[2];
      data[i + 3] = c.length > 3 ? c[3] : 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return canvas;
}

function toTexture(canvas, isColor = true) {
  const texture = new THREE.CanvasTexture(canvas);
  if (isColor) texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.anisotropy = 8;
  return texture;
}

// 두 경도 사이의 차이 (-π ~ π)
function lonDiff(a, b) {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

// ===== 행성별 무늬 =====
const painters = {
  mercury: (x, y, z) => {
    const n = fbm(x * 4, y * 4, z * 4, 11);
    const crater = fbm(x * 14, y * 14, z * 14, 12, 3);
    const c = mixColor(hex("#4f4b47"), hex("#bdb7af"), smoothstep(0.3, 0.75, n));
    const dark = smoothstep(0.6, 0.72, crater) * 0.4;
    return c.map(v => v * (1 - dark));
  },

  venus: (x, y, z) => {
    const warp = fbm(x * 3, y * 3, z * 3, 21, 3) * 1.6;
    const swirl = fbm(x * 2 + warp, y * 6, z * 2 + warp, 22);
    return mixColor(hex("#b5843c"), hex("#f4e2ad"), smoothstep(0.25, 0.8, swirl));
  },

  mars: (x, y, z, lat) => {
    const n = fbm(x * 3, y * 3, z * 3, 41);
    const d = fbm(x * 6 + 3, y * 6, z * 6, 42, 4);
    let c = mixColor(hex("#8a3517"), hex("#dc7b4c"), smoothstep(0.3, 0.7, n));
    c = mixColor(c, hex("#5a2412"), smoothstep(0.55, 0.75, d) * 0.6);
    const polar = Math.abs(lat) / (Math.PI / 2);
    const cap = smoothstep(0.86, 0.92, polar + (n - 0.5) * 0.12);
    return mixColor(c, [240, 236, 230], cap);
  },

  jupiter: (x, y, z, lat, lon) => {
    const turb = fbm(x * 3, y * 3, z * 3, 51, 4);
    const t = y * 9 + (turb - 0.5) * 1.6;
    const band = 0.5 + 0.5 * Math.sin(t * Math.PI);
    const band2 = 0.5 + 0.5 * Math.sin(t * 2.3 + 1.0);
    let c = mixColor(hex("#9a6a44"), hex("#f0e4cc"), band);
    c = mixColor(c, hex("#c9a27a"), band2 * 0.35);
    // 대적점 (남위 약 22°)
    const dx = (lonDiff(lon, 1.2) * Math.cos(lat)) / 0.2;
    const dy = (lat - (-22 * Math.PI) / 180) / 0.09;
    const spot = 1 - smoothstep(0.5, 1.0, Math.sqrt(dx * dx + dy * dy));
    return mixColor(c, hex("#c0573a"), spot * 0.85);
  },

  saturn: (x, y, z) => {
    const turb = fbm(x * 3, y * 3, z * 3, 61, 3);
    const t = y * 7 + (turb - 0.5) * 0.8;
    const band = 0.5 + 0.5 * Math.sin(t * Math.PI);
    return mixColor(hex("#c5a464"), hex("#f2e2b6"), band);
  },

  uranus: (x, y, z) => {
    const n = fbm(x * 2, y * 2, z * 2, 71, 3);
    const band = 0.5 + 0.5 * Math.sin((y * 4 + (n - 0.5) * 0.4) * Math.PI);
    return mixColor(hex("#79c9d6"), hex("#a9e7ef"), 0.35 + band * 0.4);
  },

  neptune: (x, y, z, lat, lon) => {
    const n = fbm(x * 3, y * 3, z * 3, 81, 4);
    const band = 0.5 + 0.5 * Math.sin((y * 6 + (n - 0.5) * 1.0) * Math.PI);
    let c = mixColor(hex("#22409e"), hex("#4f7be2"), band);
    // 어두운 점 (남위 약 20°)
    const dx = (lonDiff(lon, 3.5) * Math.cos(lat)) / 0.16;
    const dy = (lat - (-20 * Math.PI) / 180) / 0.08;
    const spot = 1 - smoothstep(0.5, 1.0, Math.sqrt(dx * dx + dy * dy));
    return mixColor(c, hex("#14245e"), spot * 0.8);
  },

  moon: (x, y, z) => {
    const n = fbm(x * 3, y * 3, z * 3, 91);
    const maria = smoothstep(0.5, 0.62, fbm(x * 1.5, y * 1.5, z * 1.5, 92, 3));
    const c = mixColor(hex("#77736e"), hex("#cdc9c3"), smoothstep(0.3, 0.75, n));
    return c.map(v => v * (1 - maria * 0.35));
  }
};

const SIZES = { jupiter: 1024, saturn: 1024 }; // 큰 행성은 더 선명하게

export function planetTexture(id) {
  const w = SIZES[id] || (id === "moon" ? 256 : 512);
  return toTexture(paintSphere(w, w / 2, painters[id]));
}

// 지구: 색 그림 + 바다를 반짝이게 하는 거칠기 그림
export function earthTextures() {
  const W = 1024, H = 512;
  const colorCanvas = document.createElement("canvas");
  const roughCanvas = document.createElement("canvas");
  colorCanvas.width = roughCanvas.width = W;
  colorCanvas.height = roughCanvas.height = H;
  const cctx = colorCanvas.getContext("2d"), rctx = roughCanvas.getContext("2d");
  const cimg = cctx.createImageData(W, H), rimg = rctx.createImageData(W, H);

  for (let py = 0; py < H; py++) {
    const lat = Math.PI / 2 - ((py + 0.5) / H) * Math.PI;
    const cosLat = Math.cos(lat), sinLat = Math.sin(lat);
    const polar = Math.abs(lat) / (Math.PI / 2);
    for (let px = 0; px < W; px++) {
      const lon = ((px + 0.5) / W) * Math.PI * 2;
      const x = cosLat * Math.cos(lon), y = sinLat, z = cosLat * Math.sin(lon);
      const n = fbm(x * 2.2, y * 2.2, z * 2.2, 31, 6);
      const detail = fbm(x * 8, y * 8, z * 8, 32, 3);
      const land = n > 0.53;

      let c;
      if (land) {
        const height = smoothstep(0.53, 0.72, n);
        c = mixColor(hex("#2f6b2f"), hex("#7c8a48"), height);
        const dry = smoothstep(0.45, 0.7, detail) * (1 - smoothstep(0.2, 0.55, polar));
        c = mixColor(c, hex("#c4a46c"), dry * 0.7);
      } else {
        c = mixColor(hex("#0a2350"), hex("#1f5fa8"), smoothstep(0.25, 0.53, n));
      }
      const ice = smoothstep(0.8, 0.9, polar + (detail - 0.5) * 0.15);
      c = mixColor(c, [236, 242, 250], ice);

      const i = (py * W + px) * 4;
      cimg.data[i] = c[0]; cimg.data[i + 1] = c[1]; cimg.data[i + 2] = c[2]; cimg.data[i + 3] = 255;
      const rough = land || ice > 0.5 ? 235 : 105; // 바다는 매끈하게
      rimg.data[i] = rimg.data[i + 1] = rimg.data[i + 2] = rough; rimg.data[i + 3] = 255;
    }
  }
  cctx.putImageData(cimg, 0, 0);
  rctx.putImageData(rimg, 0, 0);
  return { map: toTexture(colorCanvas), roughnessMap: toTexture(roughCanvas, false) };
}

// 지구 구름 (하얀색 + 투명도)
export function cloudTexture() {
  return toTexture(paintSphere(1024, 512, (x, y, z) => {
    const warp = fbm(x * 2, y * 2, z * 2, 33, 3);
    const n = fbm(x * 3 + warp, y * 5, z * 3 + warp, 34);
    const alpha = smoothstep(0.5, 0.72, n) * 230;
    return [255, 255, 255, alpha];
  }));
}

// 고리 (안쪽 → 바깥쪽 한 줄 그림)
export function ringTexture(kind) {
  const W = 1024;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = 4;
  const ctx = canvas.getContext("2d");
  const img = ctx.createImageData(W, 4);

  for (let x = 0; x < W; x++) {
    const t = x / (W - 1); // 0 = 안쪽, 1 = 바깥쪽
    let a, c;
    if (kind === "saturn") {
      // C고리(흐림) → B고리(밝음) → 카시니 간극 → A고리 (엥케 간극)
      if (t < 0.28) a = 0.22 + t * 0.6;
      else if (t < 0.69) a = 0.92;
      else if (t < 0.77) a = 0.06;
      else a = 0.7;
      if (t > 0.935 && t < 0.945) a *= 0.15;
      a *= 0.8 + 0.2 * Math.sin(t * 190) * Math.sin(t * 47);
      a *= smoothstep(0, 0.02, t) * (1 - smoothstep(0.97, 1, t));
      c = mixColor(hex("#a8916a"), hex("#efe1c0"), smoothstep(0.2, 0.6, t));
    } else {
      // 가늘고 흐린 고리 여러 줄
      a = 0;
      for (const r of [0.15, 0.32, 0.48, 0.6, 0.92]) a += Math.exp(-(((t - r) / 0.012) ** 2));
      a = Math.min(1, a) * 0.55;
      c = hex("#a9bccf");
    }
    for (let y = 0; y < 4; y++) {
      const i = (y * W + x) * 4;
      img.data[i] = c[0]; img.data[i + 1] = c[1]; img.data[i + 2] = c[2];
      img.data[i + 3] = a * 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

// 태양 빛무리(코로나)용 둥근 빛 그림
export function glowTexture() {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d");
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0.0, "rgba(255, 244, 214, 1)");
  g.addColorStop(0.2, "rgba(255, 200, 110, 0.55)");
  g.addColorStop(0.45, "rgba(255, 130, 50, 0.16)");
  g.addColorStop(1.0, "rgba(255, 90, 20, 0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}
