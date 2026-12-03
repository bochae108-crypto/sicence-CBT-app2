// JY의 우주과학 연구실 - 홈 페이지
// 문제는 data/home-questions.csv에서 고치면 돼요. (CSV 읽기는 js/csv.js)

const QUESTION_FILE = "data/home-questions.csv";

const marks = ["①", "②", "③", "④"];
const list = document.getElementById("questionList");
const scoreEl = document.getElementById("score");
let score = 0;

function renderQuestions(questions) {
  document.getElementById("total").textContent = questions.length;

  questions.forEach((q, i) => {
    const card = document.createElement("div");
    card.className = "q-card";
    card.innerHTML = `
      <div class="q-meta">
        <span class="q-num">Q${i + 1}</span>
        ${q.unit ? `<span class="tag">${q.unit}</span>` : ""}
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

    const buttons = card.querySelectorAll(".option");
    const feedback = card.querySelector(".feedback");
    const explain = card.querySelector(".explain");

    buttons.forEach(btn => {
      btn.addEventListener("click", () => {
        const picked = Number(btn.dataset.index);
        buttons.forEach(b => b.disabled = true);
        buttons[q.answer].classList.add("correct");

        if (picked === q.answer) {
          score++;
          scoreEl.textContent = score;
          feedback.textContent = "정답이에요!";
          feedback.className = "feedback correct";
        } else {
          btn.classList.add("wrong");
          feedback.textContent = `아쉬워요. 정답은 ${marks[q.answer]} ${q.options[q.answer]}이에요.`;
          feedback.className = "feedback wrong";
        }
        if (q.explain) explain.textContent = "해설: " + q.explain;
      });
    });

    list.appendChild(card);
  });
}

// "문제 풀기 시작" 버튼 → 첫 번째 문제 카드로 이동
document.getElementById("startBtn").addEventListener("click", () => {
  const first = document.querySelector(".q-card") || document.getElementById("sidebar");
  first.scrollIntoView({ behavior: "smooth", block: "start" });
  const firstOption = first.querySelector(".option");
  if (firstOption) firstOption.focus({ preventScroll: true });
});

// ===== 시작: CSV 읽어서 문제 카드 만들기 =====
loadCSV(QUESTION_FILE)
  .then(rows => {
    const questions = rows
      .map(row => {
        const q = rowToQuestion(row);
        if (q) q.unit = row["단원"] || "";
        return q;
      })
      .filter(q => q); // 잘못된 줄은 건너뛰기
    renderQuestions(questions);
  })
  .catch(() => {
    document.getElementById("loadNotice").hidden = false;
  });
