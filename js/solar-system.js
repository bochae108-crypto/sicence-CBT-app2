// JY의 우주과학 연구실 - 태양계 페이지
// 행성 설명은 아래 groups에서, 문제는 data/questions.csv에서 고치면 돼요.

const QUESTION_FILE = "data/questions.csv";

const groups = {
  terrestrial: {
    name: "지구형 행성",
    desc: "태양에 가까운 수성·금성·지구·화성이에요. 크기가 작고, 단단한 암석 표면을 가지고 있어요.",
    planets: [
      {
        id: "mercury", name: "수성", en: "Mercury", order: 1,
        size: "지구의 0.38배", period: "약 88일",
        sfx: "warp", // 카드를 누르면 나는 효과음 (js/sfx.js). 다른 행성에도 넣으면 소리가 나요.
        desc: "태양에 가장 가깝고 가장 작은 행성이에요. 대기가 거의 없어 낮과 밤의 온도 차가 매우 커요."
      },
      {
        id: "venus", name: "금성", en: "Venus", order: 2,
        size: "지구의 0.95배", period: "약 225일",
        desc: "두꺼운 이산화 탄소 대기가 열을 가두어 표면 온도가 가장 높은 행성이에요. 새벽이나 초저녁 하늘에서 밝게 빛나요."
      },
      {
        id: "earth", name: "지구", en: "Earth", order: 3,
        size: "약 12,700 km (기준)", period: "약 365일",
        desc: "액체 상태의 물과 생명체가 있는 행성이에요. 위성으로 달 하나를 가지고 있어요."
      },
      {
        id: "mars", name: "화성", en: "Mars", order: 4,
        size: "지구의 0.53배", period: "약 687일",
        desc: "표면의 산화 철 때문에 붉게 보여요. 태양계에서 가장 높은 화산인 올림푸스 산이 있어요."
      }
    ]
  },

  jovian: {
    name: "목성형 행성",
    desc: "태양에서 먼 목성·토성·천왕성·해왕성이에요. 크기가 크고 주로 기체로 이루어져 있으며, 모두 고리가 있어요.",
    planets: [
      {
        id: "jupiter", name: "목성", en: "Jupiter", order: 5,
        size: "지구의 약 11배", period: "약 12년",
        desc: "태양계에서 가장 큰 행성이에요. 가로 줄무늬와 거대한 폭풍인 대적점이 보여요."
      },
      {
        id: "saturn", name: "토성", en: "Saturn", order: 6,
        size: "지구의 약 9.4배", period: "약 29년",
        desc: "얼음과 암석 조각으로 된 크고 뚜렷한 고리가 있어요. 평균 밀도가 물보다 작아요."
      },
      {
        id: "uranus", name: "천왕성", en: "Uranus", order: 7,
        size: "지구의 약 4배", period: "약 84년",
        desc: "자전축이 거의 누운 채로 태양 주위를 돌아요. 대기 속 메테인 때문에 청록색으로 보여요."
      },
      {
        id: "neptune", name: "해왕성", en: "Neptune", order: 8,
        size: "지구의 약 3.9배", period: "약 165년",
        desc: "태양에서 가장 먼 행성이에요. 메테인 때문에 푸르게 보이고, 매우 강한 바람이 불어요."
      }
    ]
  }
};

const marks = ["①", "②", "③", "④"];
const grid = document.getElementById("planetGrid");
const compareCard = document.getElementById("compareCard");
const navButtons = document.querySelectorAll(".planet-nav button");

// 행성 이름 → 문제 목록  예) questionsByPlanet["수성"] = [ {...}, {...} ]
let questionsByPlanet = {};
let loadFailed = false;

// ===== CSV 읽기 (parseCSV, loadCSV, rowToQuestion은 js/csv.js에 있어요) =====
async function loadQuestions() {
  try {
    const rows = await loadCSV(QUESTION_FILE);
    rows.forEach(row => {
      const planet = row["행성"];
      const q = rowToQuestion(row);
      if (!planet || !q) return; // 잘못된 줄은 건너뛰기
      (questionsByPlanet[planet] ||= []).push(q);
    });
  } catch (e) {
    loadFailed = true;
    document.getElementById("loadNotice").hidden = false;
  }
}

// ===== 행성 무리 전환 =====
function showGroup(key) {
  const group = groups[key];

  navButtons.forEach(btn => {
    const on = btn.dataset.group === key;
    btn.classList.toggle("active", on);
    btn.setAttribute("aria-pressed", on);
  });

  document.getElementById("groupTitle").textContent = group.name;
  document.getElementById("groupDesc").textContent = group.desc;

  // 행성 카드 4개 다시 그리기 (넓은 비교 카드 앞에 넣기)
  grid.querySelectorAll(".planet-card").forEach(card => card.remove());
  group.planets.forEach(p => {
    const count = (questionsByPlanet[p.name] || []).length;
    const card = document.createElement("article");
    card.className = "planet-card";

    let badge = "";
    if (count > 0) badge = `<span class="quiz-badge">문제 ${count}개 풀기 ›</span>`;
    else if (!loadFailed) badge = `<span class="quiz-badge soon">문제 준비 중</span>`;

    card.innerHTML = `
      <div class="planet-visual"><div class="planet ${p.id}"></div></div>
      <div class="planet-info">
        <div class="planet-order">태양에서 ${p.order}번째</div>
        <h3>${p.name}<span>${p.en}</span></h3>
        <p>${p.desc}</p>
        <dl class="planet-stats">
          <div><dt>지름</dt><dd>${p.size}</dd></div>
          <div><dt>공전 주기</dt><dd>${p.period}</dd></div>
        </dl>
        ${badge}
      </div>
    `;

    // 문제가 있는 행성만 눌러서 팝업 열기
    if (count > 0) {
      card.classList.add("has-quiz");
      card.tabIndex = 0;
      card.setAttribute("role", "button");
      card.setAttribute("aria-label", `${p.name} 문제 풀기`);
      card.addEventListener("click", () => openQuiz(p));
      card.addEventListener("keydown", e => {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openQuiz(p); }
      });
    }

    grid.insertBefore(card, compareCard);
  });

  // 비교 표에서 지금 무리의 칸 강조
  document.querySelectorAll(".compare [data-col]").forEach(cell => {
    cell.classList.toggle("active", cell.dataset.col === key);
  });

  // 주소 끝에 #terrestrial / #jovian 남기기 (새로고침해도 같은 화면)
  try { history.replaceState(null, "", "#" + key); } catch (e) { /* 일부 환경에서는 무시 */ }
}

// ===== 가운데 문제 팝업 (슬라이드: 한 번에 한 문제) =====
const modal = document.getElementById("quizModal");
const closeBtn = document.getElementById("modalClose");
const slidesEl = document.getElementById("slides");
const prevBtn = document.getElementById("prevBtn");
const nextBtn = document.getElementById("nextBtn");
const dotsEl = document.getElementById("dots");
const scoreEl = document.getElementById("score");

// 지금 풀고 있는 문제 상태
const quiz = {
  questions: [],
  index: 0,      // 지금 보고 있는 슬라이드 번호 (문제 수와 같으면 결과 화면)
  answers: [],   // 문제마다 고른 보기 번호 (안 풀었으면 null)
  score: 0,
  wrong: [],     // 틀린 문제 번호 목록 (결과 화면 오답 풀이용)
  reviewIndex: 0 // 오답 풀이에서 지금 보는 순서
};
let currentPlanet = null;
let lastFocused = null;

function openQuiz(planet) {
  currentPlanet = planet;
  lastFocused = document.activeElement;

  // 효과음이 정해진 행성이면 소리 내기
  if (planet.sfx && typeof SFX !== "undefined" && SFX[planet.sfx]) SFX[planet.sfx]();

  document.getElementById("modalTitle").textContent = `${planet.name} 문제`;
  document.getElementById("modalPlanet").className = `planet ${planet.id}`;

  modal.hidden = false;
  document.body.classList.add("modal-open");
  startQuiz(questionsByPlanet[planet.name] || []);
}

function closeQuiz() {
  modal.hidden = true;
  document.body.classList.remove("modal-open");
  if (lastFocused) lastFocused.focus();
}

// 슬라이드 새로 만들기
function startQuiz(questions) {
  quiz.questions = questions;
  quiz.index = 0;
  quiz.answers = questions.map(() => null);
  quiz.score = 0;

  scoreEl.textContent = 0;
  document.getElementById("total").textContent = questions.length;

  slidesEl.innerHTML = "";
  questions.forEach((q, i) => slidesEl.appendChild(makeQuestionSlide(q, i)));
  slidesEl.appendChild(makeResultSlide());
  dotsEl.innerHTML = questions.map(() => `<span class="dot"></span>`).join("");

  goTo(0, "none");
}

// 문제 슬라이드 하나
function makeQuestionSlide(q, i) {
  const slide = document.createElement("div");
  slide.className = "q-card slide";
  slide.innerHTML = `
    <div class="q-meta">
      <span class="q-num">Q${i + 1}</span>
      <span class="tag">${currentPlanet.name}</span>
      ${q.level ? `<span class="tag">${q.level}</span>` : ""}
    </div>
    <div class="q-text">${q.text}</div>
    <div class="options">
      ${q.options.map((opt, j) =>
        `<button type="button" class="option" data-index="${j}">${marks[j]} ${opt}</button>`
      ).join("")}
    </div>
    <div class="feedback"></div>
    <div class="explain"></div>
  `;
  slide.querySelectorAll(".option").forEach(btn => {
    btn.addEventListener("click", () => answer(i, Number(btn.dataset.index)));
  });
  return slide;
}

// 마지막 결과 슬라이드 (점수 + 오답 풀이)
function makeResultSlide() {
  const slide = document.createElement("div");
  slide.className = "result-slide slide";
  slide.tabIndex = -1; // 결과 화면으로 넘어올 때 여기에 포커스 (엔터를 또 눌러도 다시 풀기가 안 되게)
  slide.innerHTML = `
    <div class="result-top">
      <div class="planet ${currentPlanet.id}"></div>
      <div>
        <h3>${currentPlanet.name} 문제를 모두 풀었어요!</h3>
        <p class="result-score"><strong id="resultScore">0</strong> / ${quiz.questions.length}</p>
        <p class="result-msg" id="resultMsg"></p>
      </div>
    </div>

    <div class="review">
      <div class="review-head">
        <h4>오답 풀이</h4>
        <div class="review-nav" id="reviewNav">
          <button type="button" class="review-btn" id="reviewPrev" aria-label="이전 오답">‹</button>
          <span id="reviewCount"></span>
          <button type="button" class="review-btn" id="reviewNext" aria-label="다음 오답">›</button>
        </div>
      </div>
      <div class="review-body" id="reviewBody"></div>
    </div>

    <div class="result-actions">
      <button type="button" class="btn" id="retryBtn">다시 풀기</button>
      <button type="button" class="ghost-btn" id="doneBtn">닫기</button>
    </div>
  `;
  slide.querySelector("#reviewPrev").addEventListener("click", () => moveReview(-1));
  slide.querySelector("#reviewNext").addEventListener("click", () => moveReview(1));
  slide.querySelector("#retryBtn").addEventListener("click", () => startQuiz(quiz.questions));
  slide.querySelector("#doneBtn").addEventListener("click", closeQuiz);
  return slide;
}

// 오답 풀이: 틀린 문제를 하나씩 보여 주기
function renderReview() {
  const body = document.getElementById("reviewBody");
  const nav = document.getElementById("reviewNav");
  const wrong = quiz.wrong;

  if (wrong.length === 0) {
    nav.hidden = true;
    body.innerHTML = `<p class="review-perfect">틀린 문제가 없어요! 모든 문제를 맞혔어요.</p>`;
    return;
  }

  const k = quiz.reviewIndex;
  const i = wrong[k];
  const q = quiz.questions[i];
  const picked = quiz.answers[i];
  const reason = q.reasons ? q.reasons[picked] : "";

  nav.hidden = wrong.length < 2; // 틀린 문제가 2개 이상일 때만 넘기기 버튼
  document.getElementById("reviewCount").textContent = `${k + 1} / ${wrong.length}`;
  document.getElementById("reviewPrev").disabled = k === 0;
  document.getElementById("reviewNext").disabled = k === wrong.length - 1;

  body.innerHTML = `
    <div class="review-q"><span class="q-num">Q${i + 1}</span>${q.text}</div>
    <div class="review-row wrong">
      <span class="review-label">내가 고른 답</span>
      <span>${marks[picked]} ${q.options[picked]}</span>
    </div>
    <div class="review-row correct">
      <span class="review-label">정답</span>
      <span>${marks[q.answer]} ${q.options[q.answer]}</span>
    </div>
    ${reason ? `<div class="review-reason"><strong>틀린 이유</strong><p>${reason}</p></div>` : ""}
    ${q.explain ? `<div class="review-explain"><strong>해설</strong><p>${q.explain}</p></div>` : ""}
  `;

  // 넘길 때 살짝 밀려 들어오는 움직임
  body.classList.remove("from-right");
  void body.offsetWidth;
  body.classList.add("from-right");
}

function moveReview(step) {
  const next = quiz.reviewIndex + step;
  if (next < 0 || next >= quiz.wrong.length) return;
  quiz.reviewIndex = next;
  renderReview();
}

// 보기 고르기 → 채점
function answer(i, picked) {
  if (quiz.answers[i] !== null) return; // 이미 푼 문제
  const q = quiz.questions[i];
  const slide = slidesEl.children[i];
  const buttons = slide.querySelectorAll(".option");
  const feedback = slide.querySelector(".feedback");

  quiz.answers[i] = picked;
  buttons.forEach(b => b.disabled = true);
  buttons[q.answer].classList.add("correct");

  if (picked === q.answer) {
    quiz.score++;
    scoreEl.textContent = quiz.score;
    feedback.textContent = "정답이에요!";
    feedback.className = "feedback correct";
  } else {
    buttons[picked].classList.add("wrong");
    feedback.textContent = `아쉬워요. 정답은 ${marks[q.answer]} ${q.options[q.answer]}이에요.`;
    feedback.className = "feedback wrong";
  }
  if (q.explain) slide.querySelector(".explain").textContent = "해설: " + q.explain;

  updateNav();
  nextBtn.focus(); // 엔터를 누르면 바로 다음 문제로
}

// 슬라이드 이동 (direction: "next" / "prev" / "none")
function goTo(index, direction) {
  const slides = [...slidesEl.children];
  slides.forEach((s, i) => {
    const on = i === index;
    s.classList.toggle("active", on);
    s.classList.remove("from-right", "from-left");
    s.inert = !on; // 안 보이는 슬라이드는 탭 키로도 못 가게
  });

  const current = slides[index];
  void current.offsetWidth; // 애니메이션 다시 시작
  if (direction === "next") current.classList.add("from-right");
  if (direction === "prev") current.classList.add("from-left");

  quiz.index = index;
  slidesEl.scrollTop = 0;

  // 결과 화면이면 점수, 한마디, 오답 풀이 채우기
  const total = quiz.questions.length;
  if (index === total) {
    document.getElementById("resultScore").textContent = quiz.score;
    let msg = "오답 풀이를 읽고 다시 도전해 봐요.";
    if (quiz.score === total) msg = "모두 맞혔어요! 완벽해요.";
    else if (quiz.score * 2 >= total) msg = "잘했어요! 아래 오답 풀이로 틀린 까닭을 확인해 보세요.";
    document.getElementById("resultMsg").textContent = msg;

    quiz.wrong = quiz.questions
      .map((q, k) => (quiz.answers[k] !== q.answer ? k : -1))
      .filter(k => k >= 0);
    quiz.reviewIndex = 0;
    renderReview();
  }

  updateNav();

  // 포커스: 안 푼 문제면 첫 보기, 결과 화면이면 결과 화면 자체
  if (index === total) current.focus({ preventScroll: true });
  else if (quiz.answers[index] === null) current.querySelector(".option").focus({ preventScroll: true });
  else nextBtn.focus();
}

// 진행 막대, 점, 이전/다음 버튼 상태
function updateNav() {
  const total = quiz.questions.length;
  const i = quiz.index;
  const onResult = i === total;

  document.getElementById("progressText").textContent = onResult ? "결과" : `${i + 1} / ${total}`;
  document.getElementById("progressFill").style.width =
    (onResult ? 100 : ((i + 1) / total) * 100) + "%";

  [...dotsEl.children].forEach((dot, k) => {
    const a = quiz.answers[k];
    dot.className = "dot";
    if (a !== null) dot.classList.add(a === quiz.questions[k].answer ? "correct" : "wrong");
    if (k === i) dot.classList.add("current");
  });

  document.getElementById("modalFoot").hidden = onResult;
  prevBtn.disabled = i === 0;
  nextBtn.disabled = onResult || quiz.answers[i] === null; // 풀어야 다음으로
  nextBtn.textContent = i === total - 1 ? "결과 보기 ›" : "다음 문제 ›";
}

prevBtn.addEventListener("click", () => {
  if (quiz.index > 0) goTo(quiz.index - 1, "prev");
});
nextBtn.addEventListener("click", () => {
  if (quiz.answers[quiz.index] !== null) goTo(quiz.index + 1, "next");
});

closeBtn.addEventListener("click", closeQuiz);
modal.addEventListener("click", e => { if (e.target === modal) closeQuiz(); }); // 바깥 누르면 닫기

// 키보드: Esc 닫기, ← → 이동 (결과 화면에서는 오답 풀이 넘기기), 1~4 보기 고르기
document.addEventListener("keydown", e => {
  if (modal.hidden) return;
  const onResult = quiz.index === quiz.questions.length;
  if (e.key === "Escape") closeQuiz();
  else if (e.key === "ArrowRight" && onResult) moveReview(1);
  else if (e.key === "ArrowLeft" && onResult) moveReview(-1);
  else if (e.key === "ArrowRight" && !nextBtn.disabled) nextBtn.click();
  else if (e.key === "ArrowLeft" && !prevBtn.disabled) prevBtn.click();
  else if (["1", "2", "3", "4"].includes(e.key) && quiz.index < quiz.questions.length) {
    answer(quiz.index, Number(e.key) - 1);
  }
});

// ===== 시작 =====
navButtons.forEach(btn => {
  btn.addEventListener("click", () => showGroup(btn.dataset.group));
});

const startKey = groups[location.hash.slice(1)] ? location.hash.slice(1) : "terrestrial";
loadQuestions().then(() => showGroup(startKey));
