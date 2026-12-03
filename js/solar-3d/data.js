// 태양계 3D - 천체 정보
// 거리와 크기는 화면에서 잘 보이도록 줄이고 키웠어요. (실제 비율과 달라요)
//
// radius   : 화면 속 반지름
// distance : 태양에서의 화면 속 거리
// period   : 공전 주기 (지구의 날 수)
// rotation : 자전 주기 (지구의 날 수)
// tilt     : 자전축 기울기 (도)
// incline  : 궤도면 기울기 (도),  node: 궤도가 기울어진 방향 (도)
// start    : 처음 위치 (도)

export const DAYS_PER_SECOND = 18; // 속도 1배일 때 1초에 흐르는 날 수 (지구 1년 ≈ 20초)

export const OVERVIEW = {
  camera: [0, 55, 115], // 전체 보기 카메라 위치
  target: [0, 0, 0]
};

export const SUN = {
  id: "sun", name: "태양", en: "Sun", color: "#ffb347",
  radius: 5,
  orderText: "태양계의 중심에 있는 별",
  desc: "스스로 빛과 열을 내는 별이에요. 태양계 전체 질량의 99% 이상을 차지하고, 그 중력으로 여덟 행성을 붙잡고 있어요.",
  stats: [
    ["지름", "지구의 약 109배"],
    ["표면 온도", "약 5,500℃"],
    ["자전 주기", "약 25일 (적도)"],
    ["종류", "스스로 빛나는 별"]
  ]
};

export const ASTEROID_BELT = { inner: 28.5, outer: 33.5, count: 2600, period: 1680 };

export const PLANETS = [
  {
    id: "mercury", name: "수성", en: "Mercury", order: 1, color: "#b5afa8",
    radius: 0.5, distance: 10, period: 87.97, rotation: 58.65,
    tilt: 0.03, incline: 7.0, node: 48, start: 40,
    desc: "태양에 가장 가깝고 가장 작은 행성이에요. 대기가 거의 없어 낮과 밤의 온도 차가 매우 커요.",
    stats: [["지름", "지구의 0.38배"], ["공전 주기", "약 88일"], ["자전 주기", "약 59일"], ["자전축 기울기", "약 0°"]]
  },
  {
    id: "venus", name: "금성", en: "Venus", order: 2, color: "#e8c98a",
    radius: 0.95, distance: 14, period: 224.7, rotation: 243.0,
    tilt: 177.4, incline: 3.39, node: 76, start: 160,
    atmosphere: { color: "#ffd9a0", intensity: 0.9 },
    desc: "두꺼운 이산화 탄소 대기가 열을 가두어 표면 온도가 가장 높은 행성이에요. 다른 행성과 반대 방향으로 자전해요.",
    stats: [["지름", "지구의 0.95배"], ["공전 주기", "약 225일"], ["자전 주기", "약 243일 (반대 방향)"], ["자전축 기울기", "약 177°"]]
  },
  {
    id: "earth", name: "지구", en: "Earth", order: 3, color: "#4f8fe0",
    radius: 1.0, distance: 19, period: 365.26, rotation: 0.997,
    tilt: 23.4, incline: 0, node: 0, start: 250,
    atmosphere: { color: "#5aa8ff", intensity: 1.3 },
    moon: { radius: 0.27, distance: 2.4, period: 27.32, incline: 5.1 },
    desc: "액체 상태의 물과 생명체가 있는 행성이에요. 자전축이 기울어진 채 공전해서 계절이 바뀌어요.",
    stats: [["지름", "약 12,700 km"], ["공전 주기", "약 365일"], ["자전 주기", "약 24시간"], ["자전축 기울기", "약 23.4°"]]
  },
  {
    id: "mars", name: "화성", en: "Mars", order: 4, color: "#d2643a",
    radius: 0.7, distance: 24, period: 686.98, rotation: 1.026,
    tilt: 25.2, incline: 1.85, node: 49, start: 320,
    atmosphere: { color: "#ff9a6a", intensity: 0.35 },
    desc: "표면의 산화 철 때문에 붉게 보여요. 태양계에서 가장 높은 화산인 올림푸스 산과 하얀 극관이 있어요.",
    stats: [["지름", "지구의 0.53배"], ["공전 주기", "약 687일"], ["자전 주기", "약 24시간 37분"], ["자전축 기울기", "약 25°"]]
  },
  {
    id: "jupiter", name: "목성", en: "Jupiter", order: 5, color: "#d8b48a",
    radius: 3.2, distance: 40, period: 4332.6, rotation: 0.414,
    tilt: 3.1, incline: 1.3, node: 100, start: 80,
    atmosphere: { color: "#f0d8b0", intensity: 0.35 },
    desc: "태양계에서 가장 큰 행성이에요. 가로 줄무늬와 지구보다 큰 거대한 폭풍인 대적점이 보여요.",
    stats: [["지름", "지구의 약 11배"], ["공전 주기", "약 12년"], ["자전 주기", "약 10시간"], ["자전축 기울기", "약 3°"]]
  },
  {
    id: "saturn", name: "토성", en: "Saturn", order: 6, color: "#e6cf98",
    radius: 2.7, distance: 54, period: 10759, rotation: 0.444,
    tilt: 26.7, incline: 2.49, node: 113, start: 200,
    atmosphere: { color: "#f3e2b8", intensity: 0.35 },
    ring: { inner: 1.24, outer: 2.27, kind: "saturn" },
    desc: "얼음과 암석 조각으로 된 크고 뚜렷한 고리가 있어요. 평균 밀도가 물보다 작아요.",
    stats: [["지름", "지구의 약 9.4배"], ["공전 주기", "약 29년"], ["자전 주기", "약 10시간 30분"], ["자전축 기울기", "약 27°"]]
  },
  {
    id: "uranus", name: "천왕성", en: "Uranus", order: 7, color: "#8fdce6",
    radius: 1.8, distance: 68, period: 30687, rotation: 0.718,
    tilt: 97.8, incline: 0.77, node: 74, start: 290,
    atmosphere: { color: "#9fe8ff", intensity: 0.8 },
    ring: { inner: 1.6, outer: 2.05, kind: "faint" },
    desc: "자전축이 거의 누운 채로 태양 주위를 돌아요. 대기 속 메테인 때문에 청록색으로 보여요.",
    stats: [["지름", "지구의 약 4배"], ["공전 주기", "약 84년"], ["자전 주기", "약 17시간"], ["자전축 기울기", "약 98°"]]
  },
  {
    id: "neptune", name: "해왕성", en: "Neptune", order: 8, color: "#4a6fe0",
    radius: 1.75, distance: 80, period: 60190, rotation: 0.671,
    tilt: 28.3, incline: 1.77, node: 131, start: 20,
    atmosphere: { color: "#6f9bff", intensity: 0.8 },
    desc: "태양에서 가장 먼 행성이에요. 메테인 때문에 푸르게 보이고, 태양계에서 가장 강한 바람이 불어요.",
    stats: [["지름", "지구의 약 3.9배"], ["공전 주기", "약 165년"], ["자전 주기", "약 16시간"], ["자전축 기울기", "약 28°"]]
  }
];
