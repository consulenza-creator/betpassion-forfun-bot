/* =========================================================
   AUDIO: musiche originali ed effetti, generati con Web Audio
   Nessun file audio: tutto è sintetizzato nel browser.
   Modalità (salvata): "all" musica+effetti · "sfx" solo effetti · "off"
   ========================================================= */
(() => {
  const A = { ctx: null, master: null, music: null, fx: null, track: null, step: 0, next: 0, timer: null, want: "lobby" };
  const MUSIC_VOL = 0.16, FX_VOL = 0.4;
  const mode = () => (S && S.audio) || "all";

  /* ---------- note e strumenti ---------- */
  const N = {};  // nome nota -> frequenza, es. N.C4
  "C C# D D# E F F# G G# A A# B".split(" ").forEach((n, i) => {
    for (let o = 1; o <= 7; o++) N[n + o] = 440 * Math.pow(2, (i - 9) / 12 + (o - 4));
  });
  const f = n => (typeof n === "number" ? n : N[n]);

  function ensure() {
    if (A.ctx) { if (A.ctx.state === "suspended") A.ctx.resume(); return true; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    A.ctx = new AC();
    A.master = A.ctx.createGain(); A.master.gain.value = 1; A.master.connect(A.ctx.destination);
    const comp = A.ctx.createDynamicsCompressor(); comp.connect(A.master);
    A.music = A.ctx.createGain(); A.music.gain.value = 0; A.music.connect(comp);
    A.fx = A.ctx.createGain(); A.fx.gain.value = FX_VOL; A.fx.connect(comp);
    A.noiseBuf = A.ctx.createBuffer(1, A.ctx.sampleRate, A.ctx.sampleRate);
    const d = A.noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    applyMode();
    return true;
  }
  function tone(freq, t, dur, { type = "square", vol = .2, dest = A.fx, attack = .005, release = null, detune = 0, slide = null } = {}) {
    const o = A.ctx.createOscillator(), g = A.ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f(freq), t); o.detune.value = detune;
    if (slide) o.frequency.exponentialRampToValueAtTime(f(slide), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + (release || dur));
    o.connect(g); g.connect(dest); o.start(t); o.stop(t + (release || dur) + .05);
  }
  function noise(t, dur, { vol = .2, type = "highpass", freq = 6000, q = 1, dest = A.fx } = {}) {
    const s = A.ctx.createBufferSource(), fl = A.ctx.createBiquadFilter(), g = A.ctx.createGain();
    s.buffer = A.noiseBuf; fl.type = type; fl.frequency.value = freq; fl.Q.value = q;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(fl); fl.connect(g); g.connect(dest); s.start(t, Math.random() * .5); s.stop(t + dur + .02);
  }
  const kick = (t, v = .9, d = A.music) => { tone(150, t, .28, { type: "sine", vol: v, dest: d, slide: 45, attack: .002 }); };
  const snare = (t, v = .35, d = A.music) => { noise(t, .16, { vol: v, type: "bandpass", freq: 1800, q: .7, dest: d }); tone(190, t, .08, { type: "triangle", vol: v * .5, dest: d }); };
  const hat = (t, v = .12, d = A.music) => noise(t, .04, { vol: v, freq: 8000, dest: d });
  const chord = (notes, t, dur, opt) => notes.forEach(n => tone(n, t, dur, opt));

  /* ---------- tracce (composizioni originali) ---------- */
  const T = {
    lobby: { bpm: 96, bars: [["C3", ["E4","G4","B4"]], ["A2", ["C4","E4","G4"]], ["D3", ["F4","A4","C5"]], ["G2", ["F4","B4","D5"]]],
      mel: ["G5",0,"E5",0, 0,"D5",0,"C5", "E5",0,0,"G5", 0,0,"A5",0],
      step(i, t, d, bar, s16) {
        const [root, ch] = bar;
        if (s16 === 0) chord(ch, t, d * 15, { type: "triangle", vol: .05, dest: A.music, attack: .25 });
        if (s16 % 8 === 0) tone(root, t, d * 6, { type: "sine", vol: .22, dest: A.music });
        if (s16 % 4 === 2) hat(t, .05);
        const m = this.mel[s16]; if (m && (i >> 4) % 2 === 1) tone(m, t, d * 3, { type: "sine", vol: .07, dest: A.music });
      } },
    arcade: { bpm: 128, bars: [["C3", ["C5","E5","G5"]], ["F2", ["C5","F5","A5"]], ["G2", ["D5","G5","B5"]], ["C3", ["E5","G5","C6"]]],
      step(i, t, d, bar, s16) {
        const [root, ch] = bar;
        if (s16 % 4 === 0) kick(t, .5);
        if (s16 % 4 === 2) hat(t, .08);
        if (s16 % 2 === 0) tone(s16 % 8 < 4 ? root : f(root) * 1.5, t, d * 1.5, { type: "triangle", vol: .18, dest: A.music });
        tone(ch[s16 % 3], t, d * .9, { type: "square", vol: .035, dest: A.music });
      } },
    stadium: { bpm: 138, bars: [["A2", "A4"], ["F2", "C5"], ["C3", "G4"], ["G2", "B4"]],
      chant: ["A4",0,"A4",0, "C5",0,"A4",0, "E5",0,0,"D5", "C5",0,0,0],
      step(i, t, d, bar, s16) {
        const [root] = bar;
        if (s16 % 8 === 0) kick(t, .7);
        if (s16 % 8 === 4) snare(t, .3);
        if (s16 % 2 === 1) hat(t, .07);
        if (s16 % 4 === 0) tone(root, t, d * 3, { type: "sawtooth", vol: .07, dest: A.music });
        const c = this.chant[s16]; if (c && (i >> 4) % 2 === 0) { tone(c, t, d * 1.6, { type: "square", vol: .05, dest: A.music }); tone(f(c) / 2, t, d * 1.6, { type: "square", vol: .03, dest: A.music }); }
      } },
    natale: { bpm: 112, bars: [["G2", ["G5","B5","D6"]], ["C3", ["E5","G5","C6"]], ["D3", ["F#5","A5","D6"]], ["G2", ["G5","B5","D6"]]],
      mel: ["D6",0,"B5",0, "G5",0,"A5","B5", "C6",0,"A5",0, "G5",0,0,0],
      step(i, t, d, bar, s16) {
        const [root, ch] = bar;
        if (s16 % 8 === 0) tone(root, t, d * 6, { type: "sine", vol: .2, dest: A.music });
        if (s16 % 8 === 4) tone(f(root) * 1.5, t, d * 3, { type: "sine", vol: .12, dest: A.music });
        noise(t, .05, { vol: s16 % 2 ? .03 : .06, freq: 9000, dest: A.music });
        if (s16 % 2 === 0) { const n = ch[(s16 / 2) % 3]; tone(n, t, d * 3, { type: "sine", vol: .05, dest: A.music }); tone(f(n) * 2, t, d * 1.5, { type: "sine", vol: .02, dest: A.music }); }
        const m = this.mel[s16]; if (m && (i >> 4) % 2 === 1) tone(m, t, d * 2.5, { type: "triangle", vol: .06, dest: A.music });
      } },
    lounge: { bpm: 92, bars: [["D3", ["F4","A4","C5","E5"]], ["G2", ["F4","B4","E5"]], ["C3", ["E4","G4","B4","D5"]], ["A2", ["G4","C#5","E5"]]],
      walk: [0, 3, 7, 10],
      step(i, t, d, bar, s16) {
        const [root, ch] = bar;
        if (s16 % 4 === 0) tone(f(root) * Math.pow(2, this.walk[s16 / 4] / 12), t, d * 3.5, { type: "triangle", vol: .2, dest: A.music });
        if (s16 === 4 || s16 === 12) chord(ch, t, d * 2, { type: "sine", vol: .04, dest: A.music, attack: .01 });
        if (s16 % 4 === 2 || s16 % 4 === 3) noise(t, .07, { vol: .025, type: "bandpass", freq: 5000, dest: A.music });
      } },
    gladiatore: { bpm: 112, bars: [["D2", ["D4","F4","A4"]], ["A#1", ["D4","F4","A#4"]], ["C2", ["C4","E4","G4"]], ["D2", ["D4","F4","A4"]]],
      horn: ["D5",0,0,"F5", 0,0,"A5",0, "G5",0,"F5",0, "E5",0,0,0],
      step(i, t, d, bar, s16) {
        const [root, ch] = bar;
        if (s16 % 4 === 0) kick(t, s16 === 0 ? .9 : .45);
        if (s16 === 14) kick(t, .35);
        if (s16 === 0) chord(ch, t, d * 15, { type: "sawtooth", vol: .025, dest: A.music, attack: .3 });
        if (s16 % 8 === 0) tone(root, t, d * 7, { type: "sawtooth", vol: .06, dest: A.music });
        const h = this.horn[s16]; if (h && (i >> 4) % 2 === 1) tone(h, t, d * 2.5, { type: "sawtooth", vol: .045, dest: A.music, attack: .03 });
      } },
  };
  const SCREEN_TRACK = { lobby: "lobby", hall: "arcade", slot: "arcade", roulette: "lounge", blackjack: "lounge", shop: "lobby",
    rigori: "stadium", hilo: "lounge", gratta: "arcade", plinko: "arcade", missioni: "lobby", ruota: "arcade", viaggio: "lobby", armadio: "lobby", slotx: "arcade" };

  function schedule() {
    const tr = T[A.track]; if (!tr) return;
    const d = 60 / tr.bpm / 4;
    while (A.next < A.ctx.currentTime + .12) {
      const bar = tr.bars[Math.floor(A.step / 16) % tr.bars.length];
      try { tr.step(A.step, A.next, d, bar, A.step % 16); } catch (e) {}
      A.next += d; A.step++;
    }
  }
  function playTrack(name) {
    A.want = name;
    if (!A.ctx || mode() !== "all") return;
    if (A.track === name) return;
    const t = A.ctx.currentTime;
    A.music.gain.cancelScheduledValues(t);
    A.music.gain.setValueAtTime(A.music.gain.value, t);
    A.music.gain.linearRampToValueAtTime(0, t + .25);
    setTimeout(() => {
      A.track = name; A.step = 0; A.next = A.ctx.currentTime + .05;
      A.music.gain.cancelScheduledValues(A.ctx.currentTime);
      A.music.gain.linearRampToValueAtTime(MUSIC_VOL, A.ctx.currentTime + .6);
      if (!A.timer) A.timer = setInterval(schedule, 30);
    }, 260);
  }
  function stopMusic() {
    if (!A.ctx) return;
    A.music.gain.cancelScheduledValues(A.ctx.currentTime); A.music.gain.setValueAtTime(0, A.ctx.currentTime);
    clearInterval(A.timer); A.timer = null; A.track = null;
  }
  function applyMode() {
    if (!A.ctx) return;
    A.fx.gain.value = mode() === "off" ? 0 : FX_VOL;
    if (mode() === "all") { const w = A.want; A.track = null; playTrack(w); } else stopMusic();
  }

  /* ---------- effetti ---------- */
  const FX = {
    tap(t) { tone(1400, t, .03, { type: "square", vol: .05 }); },
    chip(t) { tone(2400, t, .04, { type: "triangle", vol: .12 }); tone(3200, t + .03, .04, { type: "triangle", vol: .08 }); },
    spin(t, ms = 1800) {
      const end = t + ms / 1000;
      for (let x = t; x < end; x += .07) noise(x, .025, { vol: .06, type: "bandpass", freq: 2500 + Math.random() * 800, q: 3 });
      tone(220, t, ms / 1000, { type: "sawtooth", vol: .015, slide: 330 });
    },
    coins(t) { for (let k = 0; k < 6; k++) { tone([2093, 2637, 3136][k % 3], t + k * .06, .12, { type: "triangle", vol: .09 }); } },
    win(t) { ["C5", "E5", "G5", "C6"].forEach((n, k) => tone(n, t + k * .08, .18, { type: "square", vol: .08 })); tone("C6", t + .32, .4, { type: "triangle", vol: .1 }); },
    bigwin(t) {
      ["C5", "E5", "G5", "C6", "E6", "G6"].forEach((n, k) => tone(n, t + k * .09, .25, { type: "square", vol: .07 }));
      chord(["C5", "E5", "G5", "C6"], t + .6, 1.2, { type: "sawtooth", vol: .04, attack: .02 });
      for (let k = 0; k < 14; k++) tone([2093, 2637, 3136, 4186][k % 4], t + .6 + k * .07, .1, { type: "triangle", vol: .06 });
    },
    lose(t) { tone("E4", t, .18, { type: "triangle", vol: .08 }); tone("C4", t + .16, .3, { type: "triangle", vol: .07 }); },
    bonus(t) { ["G5", "B5", "D6", "G6", "D6", "G6"].forEach((n, k) => tone(n, t + k * .07, .15, { type: "square", vol: .07 })); },
    unlock(t) { ["C5", "G5", "C6", "E6"].forEach((n, k) => tone(n, t + k * .1, .3, { type: "triangle", vol: .1 })); },
    levelup(t) {
      ["C5", "D5", "E5", "G5", "A5", "C6"].forEach((n, k) => tone(n, t + k * .07, .2, { type: "square", vol: .07 }));
      chord(["C5", "E5", "G5", "C6"], t + .45, 1, { type: "triangle", vol: .07 });
    },
    card(t) { noise(t, .09, { vol: .18, type: "bandpass", freq: 3200, q: .8 }); },
    ball(t, ms = 5000) {
      let x = t, gap = .045; const end = t + ms / 1000;
      while (x < end) { noise(x, .02, { vol: .09, type: "bandpass", freq: 4200, q: 4 }); x += gap; gap *= 1.035; }
      tone(900, end, .05, { type: "triangle", vol: .12 }); tone(600, end + .05, .06, { type: "triangle", vol: .08 });
    },
    kick(t) { tone(180, t, .12, { type: "sine", vol: .5, slide: 60 }); noise(t, .06, { vol: .15, type: "lowpass", freq: 900 }); },
    cheer(t) { noise(t, 1.6, { vol: .25, type: "bandpass", freq: 1400, q: .5 }); noise(t + .1, 1.4, { vol: .12, type: "bandpass", freq: 2800, q: .6 }); },
    groan(t) { tone(160, t, .7, { type: "sawtooth", vol: .05, slide: 110 }); noise(t, .6, { vol: .08, type: "lowpass", freq: 700 }); },
    scratch(t) { noise(t, .06, { vol: .05, type: "bandpass", freq: 6000, q: 2 }); },
    peg(t) { tone(1800 + Math.random() * 900, t, .04, { type: "triangle", vol: .05 }); },
    flip(t) { noise(t, .06, { vol: .12, type: "bandpass", freq: 2400 }); tone(700, t, .05, { type: "triangle", vol: .05 }); },
    wheeltick(t) { tone(2600, t, .02, { type: "square", vol: .04 }); },
    chest(t) { ["E5", "G#5", "B5", "E6", "G#6", "B6"].forEach((n, k) => tone(n, t + k * .06, .3, { type: "triangle", vol: .07 })); noise(t, .5, { vol: .05, freq: 7000 }); },
    star(t) { tone("E6", t, .12, { type: "triangle", vol: .1 }); tone("B6", t + .08, .3, { type: "triangle", vol: .09 }); },
  };

  /* aggancio al gioco */
  sfx = (name, arg) => { if (!A.ctx || mode() === "off" || !FX[name]) return; try { FX[name](A.ctx.currentTime + .01, arg); } catch (e) {} };
  const unlock = () => { if (ensure() && mode() === "all") playTrack(A.want); };
  ["pointerdown", "touchstart", "keydown"].forEach(ev => window.addEventListener(ev, unlock, { passive: true }));

  on("state", s => { if (!s.audio) s.audio = "all"; });
  on("screen", id => {
    let tr = SCREEN_TRACK[id] || "lobby";
    if (id === "slot5" && typeof s5 !== "undefined" && s5.id) tr = { s_stadium: "stadium", s_natale: "natale", s_gladiatore: "gladiatore" }[s5.id] || "arcade";
    playTrack(tr);
  });

  /* tasto audio nella barra in alto */
  const ICON = {
    all: '<path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path d="M16 8a5 5 0 010 8M18.5 5.5a8.5 8.5 0 010 13" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/>',
    sfx: '<path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path d="M16 9.5a3.5 3.5 0 010 5" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/>',
    off: '<path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path d="M16 9l5 6M21 9l-5 6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  };
  const LABEL = { all: "Musica e suoni attivi", sfx: "Solo effetti sonori", off: "Audio spento" };
  on("init", () => {
    const b = document.createElement("button");
    b.id = "audioBtn"; b.className = "audio-btn"; b.setAttribute("aria-label", "Audio");
    const paint = () => { b.innerHTML = `<svg viewBox="0 0 24 24">${ICON[mode()]}</svg>`; };
    paint();
    b.onclick = () => {
      S.audio = { all: "sfx", sfx: "off", off: "all" }[mode()]; save(); paint(); ensure(); applyMode(); toast(LABEL[mode()]);
    };
    const w = document.getElementById("wallet"); w.parentNode.insertBefore(b, w);
    const st = document.createElement("style");
    st.textContent = `.topbar .right { display: flex; align-items: center; gap: 8px; }
      .audio-btn { width: 40px; height: 40px; border-radius: 50%; display: flex; align-items: center; justify-content: center; color: #FFFFFF;
        background: linear-gradient(180deg, #1A1A1A, #000); border: 1px solid rgba(255,255,255,.2); margin-left: auto; margin-right: 8px; }
      body.theme-giorno .audio-btn { color: #FFFFFF; }
      .audio-btn svg { width: 22px; height: 22px; }`;
    document.head.appendChild(st);
  });
})();
