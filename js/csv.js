// JY의 우주과학 연구실 - CSV 읽기 도우미 (홈, 태양계 페이지가 같이 써요)
// 문제 CSV 칸: 난이도, 문제, 보기1, 보기2, 보기3, 보기4, 정답(1~4), 해설, 오답풀이1~4
// 오답풀이1~4: 그 보기를 고르면 왜 틀렸는지 알려 주는 글 (정답 보기 칸은 비워 둬요)

// CSV 글자를 줄·칸으로 나누기
// 쉼표가 들어간 칸은 "큰따옴표"로 감싸면 돼요. (엑셀에서 저장하면 자동으로 감싸 줘요)
function parseCSV(text) {
  const rows = [];
  let row = [];
  let cell = "";
  let inQuotes = false;

  text = text.replace(/^﻿/, ""); // 엑셀용 BOM 제거

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (ch === '"') { inQuotes = false; }
      else { cell += ch; }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(cell); cell = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(cell); rows.push(row);
      row = []; cell = "";
    } else {
      cell += ch;
    }
  }
  if (cell !== "" || row.length > 0) { row.push(cell); rows.push(row); }

  // 빈 줄 빼기
  return rows.filter(r => r.some(c => c.trim() !== ""));
}

// CSV 파일을 읽어 { 제목: 값 } 목록으로 돌려주기
// 예) [ { 행성: "수성", 문제: "...", ... }, ... ]
async function loadCSV(url) {
  const res = await fetch(url, { cache: "no-store" });
  if (!res.ok) throw new Error(`${url} 읽기 실패 (${res.status})`);
  const rows = parseCSV(await res.text());
  const header = rows.shift().map(h => h.trim());
  return rows.map(r => {
    const item = {};
    header.forEach((h, i) => { item[h] = (r[i] || "").trim(); });
    return item;
  });
}

// CSV 한 줄 → 문제 하나. 잘못된 줄이면 null
function rowToQuestion(row) {
  const q = {
    level: row["난이도"] || "",
    text: row["문제"] || "",
    options: [row["보기1"], row["보기2"], row["보기3"], row["보기4"]].map(o => o || ""),
    answer: Number(row["정답"]) - 1, // CSV는 1~4, 코드는 0~3
    explain: row["해설"] || "",
    reasons: [row["오답풀이1"], row["오답풀이2"], row["오답풀이3"], row["오답풀이4"]].map(r => r || "")
  };
  if (!q.text || !(q.answer >= 0 && q.answer <= 3)) return null;
  return q;
}
