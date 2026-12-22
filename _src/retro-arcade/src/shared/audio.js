// ---------- Web Audio 신디사이저 ----------
export const sfx = {
  ctx: null,
  muted: false,
  init() {
    try {
      if (!this.ctx) {
        const C = window.AudioContext || window.webkitAudioContext;
        if (C) this.ctx = new C();
      }
      if (this.ctx && this.ctx.state === "suspended") this.ctx.resume();
    } catch (e) {
      /* 무음 */
    }
  },
  tone(freq, dur, { type = "square", vol = 0.07, when = 0, slide = null } = {}) {
    if (this.muted || !this.ctx) return;
    const t = this.ctx.currentTime + when;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(this.ctx.destination);
    o.start(t);
    o.stop(t + dur + 0.02);
  },
  noise(dur, { vol = 0.12, when = 0, hp = 800 } = {}) {
    if (this.muted || !this.ctx) return;
    const t = this.ctx.currentTime + when;
    const len = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const f = this.ctx.createBiquadFilter();
    f.type = "highpass";
    f.frequency.value = hp;
    const g = this.ctx.createGain();
    g.gain.value = vol;
    src.connect(f).connect(g).connect(this.ctx.destination);
    src.start(t);
  },
  coin() {
    this.tone(988, 0.08, { vol: 0.08 });
    this.tone(1319, 0.35, { vol: 0.08, when: 0.08 });
  },
  bet() {
    this.tone(660, 0.05, { vol: 0.06 });
    this.tone(880, 0.06, { vol: 0.05, when: 0.05 });
  },
  tick() {
    this.tone(240 + Math.random() * 420, 0.025, { type: "triangle", vol: 0.035 });
  },
  stop() {
    this.noise(0.045, { vol: 0.22, hp: 1500 });
    this.tone(150, 0.07, { vol: 0.09, slide: 60 });
  },
  start() {
    this.tone(330, 0.06, { vol: 0.06 });
    this.tone(495, 0.06, { vol: 0.06, when: 0.06 });
    this.tone(660, 0.1, { vol: 0.06, when: 0.12 });
  },
  win(big = false) {
    const notes = big ? [523, 659, 784, 1047, 784, 1047, 1319, 1568] : [523, 659, 784, 1047];
    notes.forEach((n, i) => this.tone(n, 0.1, { vol: 0.07, when: i * 0.09 }));
    const end = notes.length * 0.09;
    [1047, 1319, 1568].forEach((n) => this.tone(n, big ? 0.7 : 0.4, { vol: 0.04, when: end, type: "square" }));
  },
  bonus() {
    for (let i = 0; i < 16; i++) this.tone(400 + i * 90, 0.06, { vol: 0.05, when: i * 0.05 });
    [784, 988, 1175, 1568].forEach((n) => this.tone(n, 0.8, { vol: 0.035, when: 0.85 }));
  },
  lose() {
    this.tone(440, 0.55, { type: "sawtooth", vol: 0.06, slide: 90 });
  },
  flip() {
    this.noise(0.06, { vol: 0.15, hp: 2500 });
  },
  takeTick() {
    this.tone(1400, 0.02, { vol: 0.03 });
  },
  denied() {
    this.tone(120, 0.18, { type: "square", vol: 0.07 });
  },
};


// ---------- 오락실 공통 효과음 추가 ----------
Object.assign(sfx, {
  click() {
    this.init();
    this.tone(880, 0.04, { vol: 0.05 });
    this.tone(1320, 0.05, { vol: 0.04, when: 0.04 });
  },
  enter() {
    this.init();
    [392, 523, 659, 784].forEach((n, i) => this.tone(n, 0.08, { vol: 0.05, when: i * 0.06 }));
  },
  pitchWhoosh(dur = 0.6) {
    if (this.muted || !this.ctx) return;
    const t = this.ctx.currentTime;
    const len = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const f = this.ctx.createBiquadFilter();
    f.type = "bandpass";
    f.Q.value = 2.5;
    f.frequency.setValueAtTime(500, t);
    f.frequency.exponentialRampToValueAtTime(2600, t + dur);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.12, t + dur * 0.85);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f).connect(g).connect(this.ctx.destination);
    src.start(t);
  },
  // 배트 타격음 '카앙!'
  batHit(power = 1) {
    this.noise(0.05, { vol: 0.35 * power, hp: 2500 });
    this.tone(1950, 0.28, { type: "square", vol: 0.07 * power, slide: 1500 });
    this.tone(2930, 0.22, { type: "triangle", vol: 0.06 * power, slide: 2200 });
    this.tone(980, 0.12, { type: "triangle", vol: 0.08 * power, slide: 600 });
  },
  foulTick() {
    this.noise(0.04, { vol: 0.2, hp: 1800 });
    this.tone(700, 0.08, { type: "square", vol: 0.05, slide: 400 });
  },
  mitt() {
    this.noise(0.07, { vol: 0.3, hp: 200 });
    this.tone(90, 0.1, { vol: 0.1, slide: 50 });
  },
  swingWhiff() {
    this.pitchWhoosh(0.18);
  },
  crowd(dur = 2.2, vol = 0.1) {
    if (this.muted || !this.ctx) return;
    const t = this.ctx.currentTime;
    const len = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const f = this.ctx.createBiquadFilter();
    f.type = "bandpass";
    f.frequency.value = 900;
    f.Q.value = 0.6;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.3);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f).connect(g).connect(this.ctx.destination);
    src.start(t);
  },
  homerun() {
    const seq = [523, 523, 523, 659, 784, 659, 784, 1047];
    const dur = [0.12, 0.12, 0.12, 0.24, 0.12, 0.12, 0.24, 0.6];
    let w = 0;
    seq.forEach((n, i) => {
      this.tone(n, dur[i], { vol: 0.07, when: w });
      this.tone(n / 2, dur[i], { type: "triangle", vol: 0.05, when: w });
      w += dur[i] * 0.95;
    });
    [1047, 1319, 1568, 2093].forEach((n) => this.tone(n, 0.9, { vol: 0.03, when: w }));
    this.crowd(3, 0.16);
  },
  hitJingle(level = 1) {
    const base = [659, 784, 988, 1175];
    base.slice(0, 2 + level).forEach((n, i) => this.tone(n, 0.09, { vol: 0.06, when: i * 0.07 }));
    this.crowd(1.4, 0.08);
  },
  strike() {
    this.tone(220, 0.18, { type: "square", vol: 0.06 });
    this.tone(165, 0.25, { type: "square", vol: 0.06, when: 0.15 });
  },
  gameOver() {
    [784, 659, 523, 392].forEach((n, i) => this.tone(n, 0.18, { vol: 0.06, when: i * 0.16 }));
  },
});

// ---------- 3·4·5호기 효과음 ----------
Object.assign(sfx, {
  // 배구
  bump() {
    this.tone(520, 0.06, { type: "square", vol: 0.07, slide: 780 });
    this.noise(0.03, { vol: 0.12, hp: 1200 });
  },
  spike() {
    this.noise(0.12, { vol: 0.35, hp: 300 });
    this.tone(1200, 0.25, { type: "sawtooth", vol: 0.06, slide: 180 });
    this.tone(90, 0.3, { type: "square", vol: 0.08, slide: 40 });
  },
  jump() {
    this.tone(300, 0.12, { type: "square", vol: 0.05, slide: 700 });
  },
  slide() {
    this.noise(0.18, { vol: 0.12, hp: 600 });
  },
  whistle() {
    this.tone(2350, 0.12, { type: "sine", vol: 0.08 });
    this.tone(2350, 0.32, { type: "sine", vol: 0.08, when: 0.16 });
  },
  pointGet() {
    [784, 988, 1319].forEach((n, i) => this.tone(n, 0.1, { vol: 0.06, when: i * 0.08 }));
  },
  pointLose() {
    [392, 330, 262].forEach((n, i) => this.tone(n, 0.12, { vol: 0.06, when: i * 0.1 }));
  },
  victory() {
    const seq = [523, 659, 784, 1047, 784, 1047, 1319, 1568];
    seq.forEach((n, i) => this.tone(n, 0.12, { vol: 0.07, when: i * 0.1 }));
    [1047, 1319, 1568].forEach((n) => this.tone(n, 0.9, { vol: 0.035, when: 0.85 }));
    this.crowd(2.2, 0.1);
  },
  // 땅따먹기
  drawTick() {
    this.tone(1500 + Math.random() * 200, 0.015, { type: "square", vol: 0.018 });
  },
  claim(pct = 0.1) {
    const n = Math.min(8, 3 + Math.round(pct * 30));
    for (let i = 0; i < n; i++) this.tone(600 + i * 120, 0.07, { vol: 0.05, when: i * 0.04 });
  },
  death() {
    this.noise(0.35, { vol: 0.3, hp: 150 });
    this.tone(600, 0.6, { type: "sawtooth", vol: 0.07, slide: 60 });
  },
  // 악어
  bonk() {
    this.tone(380, 0.09, { type: "square", vol: 0.08, slide: 1400 });
    this.noise(0.04, { vol: 0.2, hp: 1000 });
  },
  goldBonk() {
    this.bonk();
    [1319, 1568, 2093, 2637].forEach((n, i) => this.tone(n, 0.08, { vol: 0.045, when: 0.05 + i * 0.05 }));
  },
  explode() {
    this.noise(0.5, { vol: 0.45, hp: 60 });
    this.tone(120, 0.5, { type: "sawtooth", vol: 0.08, slide: 35 });
  },
  popUp() {
    this.tone(200 + Math.random() * 80, 0.05, { type: "triangle", vol: 0.03, slide: 420 });
  },
  fever() {
    for (let i = 0; i < 6; i++) this.tone(i % 2 ? 1175 : 880, 0.1, { type: "square", vol: 0.06, when: i * 0.11 });
  },
  timeUp() {
    this.tone(330, 0.7, { type: "square", vol: 0.07 });
    this.tone(262, 0.7, { type: "square", vol: 0.05 });
  },
  countdown() {
    this.tone(1000, 0.05, { vol: 0.05 });
  },
});
