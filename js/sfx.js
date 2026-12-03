// JY의 우주과학 연구실 - 효과음 (SFX)
// 소리 파일 없이 브라우저 기능(Web Audio)으로 소리를 직접 만들어요.
// 쓰는 법: SFX.warp();

const SFX = (() => {
  let ctx = null;
  const VOLUME = 0.5; // 전체 소리 크기 (0 ~ 1)

  // 소리 장치 준비 (처음 클릭할 때 한 번 만들어요)
  function getCtx() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null; // 소리를 지원하지 않는 브라우저
      ctx = new AC();
    }
    if (ctx.state === "suspended") ctx.resume();
    return ctx;
  }

  // 소리 크기를 부드럽게 올렸다 내리기
  function envelope(gain, start, peak, attack, release) {
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(peak, start + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + attack + release);
  }

  // 우주 워프: 위로 솟는 소리 + 바람 소리 + 반짝이는 소리
  function warp() {
    const ac = getCtx();
    if (!ac) return;
    const now = ac.currentTime;

    const master = ac.createGain();
    master.gain.value = VOLUME;
    master.connect(ac.destination);

    // 1) 낮은 음에서 높은 음으로 솟는 소리
    const rise = ac.createOscillator();
    const riseGain = ac.createGain();
    rise.type = "sine";
    rise.frequency.setValueAtTime(180, now);
    rise.frequency.exponentialRampToValueAtTime(1400, now + 0.45);
    envelope(riseGain, now, 0.5, 0.05, 0.45);
    rise.connect(riseGain).connect(master);
    rise.start(now);
    rise.stop(now + 0.55);

    // 2) 휘익- 지나가는 바람 소리 (잡음을 필터로 깎아서 만들어요)
    const length = Math.floor(ac.sampleRate * 0.6);
    const buffer = ac.createBuffer(1, length, ac.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;

    const noise = ac.createBufferSource();
    const filter = ac.createBiquadFilter();
    const noiseGain = ac.createGain();
    noise.buffer = buffer;
    filter.type = "bandpass";
    filter.Q.value = 2;
    filter.frequency.setValueAtTime(400, now);
    filter.frequency.exponentialRampToValueAtTime(3000, now + 0.5);
    envelope(noiseGain, now, 0.25, 0.15, 0.45);
    noise.connect(filter).connect(noiseGain).connect(master);
    noise.start(now);
    noise.stop(now + 0.6);

    // 3) 마지막에 반짝이는 높은 음 세 개 (솔-도-미)
    [1568, 2093, 2637].forEach((freq, i) => {
      const t = now + 0.38 + i * 0.07;
      const sparkle = ac.createOscillator();
      const sparkleGain = ac.createGain();
      sparkle.type = "triangle";
      sparkle.frequency.value = freq;
      envelope(sparkleGain, t, 0.18, 0.01, 0.34);
      sparkle.connect(sparkleGain).connect(master);
      sparkle.start(t);
      sparkle.stop(t + 0.4);
    });
  }

  return { warp };
})();
