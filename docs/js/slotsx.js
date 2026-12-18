/* =========================================================
   SLOT A GRIGLIA: Tasselli di Ippo (a tasselli), Gemme di Ippo
   (a cascata), Ippo Derby (a gruppi). Motore in slotsx-engine.js.
   ========================================================= */
(() => {
  const CFG = SLOTSX;
  GAMES.slotx = { name: "" };
  PARENT.slotx = "hall";
  bet.slotx = 10;
  const MIN_LEVEL = { x_tasselli: 0, x_gemme: 0, x_derby: 0 };
  const INFO = {
    x_tasselli: {
      desc: "5 rulli e 1.024 modi di vincere. I tasselli vincenti spariscono e il moltiplicatore sale fino a ×5.",
      tags: "<span>A tasselli</span><span>Cascate ×5</span>",
      note: "Vinci con simboli uguali su rulli vicini, partendo da sinistra, in qualsiasi riga. Più righe colpite, più modi di vincere. I tasselli vincenti spariscono, ne cadono di nuovi e il moltiplicatore sale: ×1, ×2, ×3, ×5. Il <b>jolly</b> sostituisce tutto tranne il bonus. <b>3 tasselli bonus</b> danno <b>10 giri gratis</b> con moltiplicatori ×2, ×4, ×6, ×10.",
      title: "TASSELLI DI IPPO",
    },
    x_gemme: {
      desc: "Griglia 6×5: 8 gemme uguali ovunque vincono, spariscono e ne cadono altre.",
      tags: "<span>A cascata</span><span>Giri gratis</span>",
      note: "Vinci con <b>8 o più gemme uguali</b> in qualsiasi punto della griglia, non servono le linee. Le gemme vincenti spariscono e ne cadono altre, anche più volte di fila. <b>4 Ippo</b> danno <b>10 giri gratis</b>: ogni cascata vincente fa salire il moltiplicatore, che resta fino alla fine dei giri.",
      title: "GEMME DI IPPO",
    },
    x_derby: {
      desc: "Griglia 7×7: vincono i gruppi di 5 o più simboli attaccati. Ogni cascata alza il moltiplicatore.",
      tags: "<span>A gruppi</span><span>Moltiplicatore ×10</span>",
      note: "Vincono i <b>gruppi di 5 o più simboli uguali</b> che si toccano in orizzontale o in verticale. Più grande il gruppo, più alto il premio. I simboli vincenti spariscono e ne cadono altri: a ogni cascata il moltiplicatore sale da ×1 fino a ×10. <b>Ippo è il jolly</b> e si unisce a qualsiasi gruppo.",
      title: "IPPO DERBY",
    },
  };

  /* ---------------- simboli ---------------- */
  const gem = (body, fill, edge) => `<svg viewBox="0 0 64 64">${body.replace(/\{F\}/g, fill).replace(/\{E\}/g, edge)}</svg>`;
  const GEMS = {
    heart: gem(`<path d="M32 56C12 42 5 31 5 20 5 11 12 5 20 5c6 0 10 4 12 8 2-4 6-8 12-8 8 0 15 6 15 15 0 11-7 22-27 36z" fill="{F}" stroke="{E}" stroke-width="2"/><path d="M32 13l-8 12 8 26 8-26z" fill="#FFFFFF" opacity=".25"/><path d="M14 14c4-4 9-3 11 1" stroke="#FFFFFF" stroke-width="3" fill="none" stroke-linecap="round" opacity=".8"/>`, "#50AE3A", "#3A903D"),
    ruby: gem(`<path d="M20 6h24l14 14v24L44 58H20L6 44V20z" fill="{F}" stroke="{E}" stroke-width="2"/><path d="M24 16h16l8 8v16l-8 8H24l-8-8V24z" fill="#FFFFFF" opacity=".18"/><path d="M20 6l4 10M44 6l-4 10M58 20l-10 4M58 44l-10-4M44 58l-4-10M20 58l4-10M6 44l10-4M6 20l10 4" stroke="{E}" stroke-width="1.5"/><path d="M14 18l6-6" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round"/>`, "#C8102E", "#7a0a1c"),
    emerald: gem(`<path d="M18 8h28l8 8v32l-8 8H18l-8-8V16z" fill="{F}" stroke="{E}" stroke-width="2"/><rect x="20" y="18" width="24" height="28" rx="3" fill="#FFFFFF" opacity=".2"/><path d="M18 8l2 10M46 8l-2 10M18 56l2-10M46 56l-2-10" stroke="{E}" stroke-width="1.5"/><path d="M16 14l4-4" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round"/>`, "#3A903D", "#1d5a20"),
    diamond: gem(`<path d="M16 8h32l12 14-28 36L4 22z" fill="{F}" stroke="{E}" stroke-width="2"/><path d="M4 22h56M16 8l8 14 8-14 8 14 8-14M24 22l8 36 8-36" stroke="{E}" stroke-width="1.5" fill="none"/><path d="M12 18l6-6" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round"/>`, "#FFFFFF", "#828282"),
    onyx: gem(`<ellipse cx="32" cy="32" rx="25" ry="25" fill="{F}" stroke="{E}" stroke-width="2"/><ellipse cx="32" cy="32" rx="17" ry="17" fill="none" stroke="#828282" stroke-width="1.5"/><ellipse cx="24" cy="22" rx="8" ry="5" fill="#FFFFFF" opacity=".45" transform="rotate(-30 24 22)"/>`, "#1A1A1A", "#989898"),
    moon: gem(`<path d="M32 6l24 14v24L32 58 8 44V20z" fill="{F}" stroke="{E}" stroke-width="2"/><path d="M32 6v52M8 20l48 24M56 20L8 44" stroke="{E}" stroke-width="1.2" opacity=".7"/><path d="M14 22l8-5" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round"/>`, "#989898", "#1A1A1A"),
    drop: gem(`<path d="M32 4C22 20 12 30 12 40a20 20 0 0040 0c0-10-10-20-20-36z" fill="{F}" stroke="{E}" stroke-width="2"/><path d="M22 38c0-6 4-12 8-17" stroke="#FFFFFF" stroke-width="3" fill="none" stroke-linecap="round" opacity=".8"/>`, "#50AE3A", "#FFFFFF"),
    tri: gem(`<path d="M32 6l28 50H4z" fill="{F}" stroke="{E}" stroke-width="2"/><path d="M32 6l-8 50M32 6l8 50M4 56l28-18 28 18" stroke="{E}" stroke-width="1.2" fill="none"/><path d="M28 16l-6 10" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round"/>`, "#828282", "#FFFFFF"),
  };
  function symHTML(id, sym) {
    if (id === "x_tasselli") {
      let inner;
      if (sym === "ippo") inner = `<img src="assets/ippo-head.webp" alt="">`;
      else if (["heart", "seven", "star", "bar", "cherry"].includes(sym)) inner = use("s-" + sym);
      else if (sym === "wild") inner = `<img src="assets/ippo-head.webp" alt=""><b class="lab">JOLLY</b>`;
      else if (sym === "bonus") inner = `<i class="bheart">${use("i-heart")}</i><b class="lab">BONUS</b>`;
      else inner = `<b class="ltr l-${sym}">${sym.toUpperCase()}</b>`;
      return `<div class="tile t-${sym}">${inner}</div>`;
    }
    if (id === "x_gemme") {
      if (sym === "bonus") return `<div class="gem g-bonus"><img src="assets/ippo-head.webp" alt=""></div>`;
      return `<div class="gem">${GEMS[sym]}</div>`;
    }
    if (sym === "wild") return `<div class="dsym d-wild"><img src="assets/ippo-head.webp" alt=""><b class="lab">JOLLY</b></div>`;
    return `<div class="dsym"><img src="assets/stadium/${sym}.svg" alt=""></div>`;
  }

  /* ---------------- stato e griglia ---------------- */
  const X = { id: null, cells: [], size: 0, fs: null, auto: false };
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const rndf = () => Math.random();
  function geometry() {
    const cfg = CFG[X.id], box = $("gxBox");
    const w = box.clientWidth; X.size = Math.floor(w / cfg.cols);
    $("gxGrid").style.width = X.size * cfg.cols + "px"; $("gxGrid").style.height = X.size * cfg.rows + "px";
  }
  function place(el, c, r, ms, delay) {
    el.style.transition = ms ? `transform ${ms}ms cubic-bezier(.3,1.25,.5,1) ${delay || 0}ms` : "none";
    el.style.transform = `translate(${c * X.size}px, ${r * X.size}px)`;
  }
  function makeCell(sym, c, r) {
    const el = document.createElement("div");
    el.className = "gcellx"; el.style.width = el.style.height = X.size + "px";
    el.innerHTML = symHTML(X.id, sym); el.dataset.s = sym;
    place(el, c, r, 0); $("gxGrid").appendChild(el); return el;
  }
  function drawStatic(grid) {
    $("gxGrid").innerHTML = ""; X.cells = grid.map((col, c) => col.map((s, r) => makeCell(s, c, r)));
  }
  async function dropIn(grid) {
    const cfg = CFG[X.id];
    // i vecchi simboli scendono e spariscono
    X.cells.flat().forEach((el, i) => { el.style.transition = `transform 260ms ease-in ${(i % cfg.cols) * 25}ms, opacity 260ms`; el.style.transform += ` translateY(${cfg.rows * X.size}px)`; el.style.opacity = "0"; });
    await wait(300);
    $("gxGrid").innerHTML = "";
    X.cells = grid.map((col, c) => col.map((s, r) => makeCell(s, c, r - cfg.rows - 1)));
    void $("gxGrid").offsetHeight;
    X.cells.forEach((col, c) => col.forEach((el, r) => place(el, c, r, 420, c * 70 + (cfg.rows - r) * 25)));
    sfx("spin");
    await wait(420 + cfg.cols * 70 + cfg.rows * 25);
  }
  async function cascade(step) {
    const cfg = CFG[X.id];
    step.hit.forEach(k => { const [c, r] = k.split(",").map(Number); X.cells[c][r].classList.add("hit"); });
    $("gxGrid").classList.add("dim");
    sfx("win");
    await wait(X.fs ? 520 : 700);
    step.hit.forEach(k => { const [c, r] = k.split(",").map(Number); X.cells[c][r].classList.add("pop"); });
    sfx("peg");
    await wait(260);
    $("gxGrid").classList.remove("dim");
    const next = [];
    for (let c = 0; c < cfg.cols; c++) {
      const keep = X.cells[c].filter((el, r) => !step.hit.has(c + "," + r));
      X.cells[c].forEach((el, r) => { if (step.hit.has(c + "," + r)) el.remove(); });
      const add = step.fresh[c], col = [];
      for (let i = 0; i < add; i++) col.push(makeCell(step.grid[c][i], c, i - add - 1));
      next.push([...col, ...keep]);
    }
    X.cells = next;
    void $("gxGrid").offsetHeight;
    X.cells.forEach((col, c) => col.forEach((el, r) => place(el, c, r, 380, c * 30)));
    await wait(380 + cfg.cols * 30 + 60);
  }

  /* ---------------- moltiplicatori e pannelli ---------------- */
  function multList() {
    const cfg = CFG[X.id];
    if (cfg.type === "ways") return X.fs ? cfg.fsMults : cfg.mults;
    if (cfg.type === "cluster") return cfg.mults;
    return null;
  }
  function renderMults(k) {
    const box = $("gxMults"), list = multList();
    if (CFG[X.id].type === "scatter") {
      box.innerHTML = X.fs ? `<span class="on big">Moltiplicatore ×${Math.max(1, X.fs.mult)}</span>` : `<span class="hint">8 o più gemme uguali vincono</span>`;
      return;
    }
    box.innerHTML = list.map((m, i) => `<span class="${i === Math.min(k, list.length - 1) ? "on" : ""}">×${m}</span>`).join("");
  }
  function renderPay() {
    const cfg = CFG[X.id], ent = Object.entries(cfg.syms).filter(([, s]) => s.pay);
    let head, rows;
    if (cfg.type === "ways") {
      head = `<div class="r h"><span></span><span>3</span><span>4</span><span>5</span></div>`;
      rows = ent.map(([k, s]) => `<div class="r"><span class="ic">${symHTML(X.id, k)}</span>${[2, 3, 4].map(i => `<b>${String(s.pay[i]).replace(".", ",")}</b>`).join("")}</div>`).join("");
      $("gxPayTitle").textContent = "Quanto paga ogni modo, in puntate ÷ 20";
    } else if (cfg.type === "scatter") {
      head = `<div class="r h"><span></span><span>8-9</span><span>10-11</span><span>12+</span></div>`;
      rows = ent.map(([k, s]) => `<div class="r"><span class="ic">${symHTML(X.id, k)}</span>${s.pay.map(v => `<b>×${String(v).replace(".", ",")}</b>`).join("")}</div>`).join("");
      $("gxPayTitle").textContent = "Quanto paga, in volte la puntata";
    } else {
      head = `<div class="r h"><span></span><span>5</span><span>8</span><span>10+</span><span>15+</span></div>`;
      rows = ent.map(([k, s]) => `<div class="r r4"><span class="ic">${symHTML(X.id, k)}</span>${[0, 3, 5, 7].map(i => `<b>×${String(s.pay[i]).replace(".", ",")}</b>`).join("")}</div>`).join("");
      $("gxPayTitle").textContent = "Quanto paga un gruppo, in volte la puntata";
    }
    $("gxPay").className = "gxpay" + (cfg.type === "cluster" ? " four" : "");
    $("gxPay").innerHTML = head + rows;
    $("gxNote").innerHTML = INFO[X.id].note;
  }

  function openX(id) {
    X.id = id; X.fs = null;
    GAMES.slotx.name = CFG[id].name;
    $("gxCab").className = "cabinet gx gx-" + id;
    $("gxTitle").textContent = INFO[id].title;
    $("gxFs").classList.remove("on");
    setResult("gxMsg", "Scegli la puntata e gira", false);
    $("gxWin").textContent = "";
    go("slotx");
    geometry();
    drawStatic(fill(CFG[id], rndf));
    renderMults(-1); renderPay();
  }

  /* ---------------- giro ---------------- */
  async function playOne(stake) {
    const cfg = CFG[X.id];
    const r = playSpin(cfg, rndf, X.fs);
    renderMults(-1);
    await dropIn(r.steps[0].grid);
    let run = 0;
    for (let i = 1; i < r.steps.length; i++) {
      const st = r.steps[i];
      renderMults(i - 1);
      run += st.win * stake;
      $("gxWin").textContent = `+${fmt(Math.round(run))}` + (st.mult > 1 ? `  (×${st.mult})` : "");
      await cascade(st);
    }
    return { win: Math.round(r.total * stake), triggers: r.triggers, scatters: r.scatters };
  }

  async function spin() {
    if (busy) return;
    const stake = bet.slotx;
    if (!canBet(stake)) return;
    busy = true; $("gxBtn").disabled = true; tap();
    addCoins(-stake, false); emit("bet", { game: "slot5", amount: stake });
    $("gxCab").classList.add("spinning"); $("gxWin").textContent = "";
    setResult("gxMsg", "In bocca al lupo!", false);
    const res = await playOne(stake);
    $("gxCab").classList.remove("spinning");
    let total = res.win;
    if (res.win) addCoins(res.win);
    emit("round", { game: "slot5", id: X.id, stake, win: res.win, free: false });
    if (res.triggers) {
      sfx("bonus");
      setResult("gxMsg", `${res.scatters} simboli bonus: ${CFG[X.id].fsCount} giri gratis!`, true);
      await wait(1300);
      total += await freeSpins(stake);
    }
    if (total) {
      setResult("gxMsg", `Hai vinto ${fmt(total)} monete!`, true);
      celebrate($("gxMsg"), total, stake); ippoReact(true);
      $("gxCab").classList.add("win"); setTimeout(() => $("gxCab").classList.remove("win"), 1500);
    } else { setResult("gxMsg", "Niente questa volta, ritenta", false); ippoReact(false); }
    recordWin(total);
    busy = false; $("gxBtn").disabled = false;
  }
  async function freeSpins(stake) {
    const cfg = CFG[X.id]; X.fs = { mult: 0, left: cfg.fsCount, won: 0 };
    $("gxCab").classList.add("free");
    for (let i = 1; i <= cfg.fsCount; i++) {
      $("gxFs").classList.add("on"); $("gxFs").textContent = `GIRO GRATIS ${i} DI ${cfg.fsCount} · VINTI ${fmt(X.fs.won)}`;
      const r = await playOne(stake);
      if (r.win) { X.fs.won += r.win; addCoins(r.win); }
      emit("round", { game: "slot5", id: X.id, stake, win: r.win, free: true });
      $("gxFs").textContent = `GIRO GRATIS ${i} DI ${cfg.fsCount} · VINTI ${fmt(X.fs.won)}`;
      await wait(450);
    }
    const won = X.fs.won; X.fs = null;
    $("gxCab").classList.remove("free"); $("gxFs").classList.remove("on"); renderMults(-1);
    return won;
  }

  /* ---------------- Sala slot: nuove macchine ---------------- */
  const ART = {
    x_tasselli: `<div class="hx-tiles">${["ippo", "heart", "seven", "wild"].map(s => symHTML("x_tasselli", s)).join("")}</div>`,
    x_gemme: `<div class="hx-gems">${["heart", "ruby", "diamond", "emerald", "onyx"].map(s => `<i>${GEMS[s]}</i>`).join("")}</div>`,
    x_derby: `<div class="hx-derby">${["cup", "ball", "cup", "ball", "ball", "cup", "scarf", "scarf", "ball"].map(s => `<img src="assets/stadium/${s}.svg" alt="">`).join("")}</div><img class="big-head" src="assets/ippo-head.webp" alt="" style="position:absolute;width:70px;height:70px;right:6px;bottom:6px">`,
  };
  function addHallCards() {
    const list = $("hallList"); if (!list) return;
    list.querySelectorAll(".hx-card").forEach(e => e.remove());
    Object.keys(CFG).forEach(id => {
      const cfg = CFG[id], owned = !!S.owned[id];
      const el = document.createElement("button");
      el.className = "hall-card hx-card" + (owned ? "" : " locked"); el.dataset.x = id;
      el.innerHTML = `<div class="art hx-art hx-${id}">${ART[id]}</div>
        <div class="meta"><div class="name">${cfg.name}</div><div class="desc">${INFO[id].desc}</div><div class="tags">${INFO[id].tags}</div>
        ${owned ? `<span class="btn3d play">GIOCA</span>` : `<span class="price">${use("i-lock")}${fmt(cfg.price)}</span>`}</div>`;
      el.onclick = () => {
        tap();
        if (!S.owned[id]) return buy(id, cfg.price, cfg.name, () => { renderHall(); addHallCards(); });
        openX(id);
      };
      list.appendChild(el);
    });
  }

  window.slotxArt = id => ART[id];
  window.openSlotX = openX;
  on("state", s => { Object.keys(CFG).forEach(k => { s.owned[k] = !!s.owned[k]; }); });
  on("screen", id => { if (id === "hall") addHallCards(); });
  on("init", () => {
    document.querySelector(".app").insertAdjacentHTML("beforeend", `
      <section class="screen" id="slotx">
        <div class="cabinet gx" id="gxCab">
          <div class="marquee"><div class="bulbs top">${"<i></i>".repeat(16)}</div><span id="gxTitle"></span><div class="bulbs bot">${"<i></i>".repeat(16)}</div></div>
          <div class="fs-banner" id="gxFs"></div>
          <div class="gx-mults" id="gxMults"></div>
          <div class="gx-box" id="gxBox"><div class="gx-grid" id="gxGrid"></div></div>
          <div class="gx-win" id="gxWin"></div>
        </div>
        <div class="result" id="gxMsg">Scegli la puntata e gira</div>
        <div class="chips-wrap"><div class="lbl">Puntata per giro</div><div class="chips" data-game="slotx"></div></div>
        <button class="btn3d cta" id="gxBtn">GIRA</button>
        <div class="paytable-title" id="gxPayTitle"></div>
        <div class="gxpay" id="gxPay"></div>
        <p class="p5note" id="gxNote"></p>
      </section>`);
    $("gxBtn").onclick = spin;
    renderChips();
    window.addEventListener("resize", () => { if (current === "slotx" && !busy && X.id) { geometry(); X.cells.forEach((col, c) => col.forEach((el, r) => { el.style.width = el.style.height = X.size + "px"; place(el, c, r, 0); })); } });
    const st = document.createElement("style");
    st.textContent = `
      .gx .gx-box { position: relative; border-radius: 16px; padding: 6px; background: rgba(0,0,0,.55); box-shadow: inset 0 0 0 2px rgba(255,255,255,.12), inset 0 0 30px rgba(0,0,0,.6); }
      .gx-grid { position: relative; margin: 0 auto; overflow: hidden; border-radius: 10px; }
      .gcellx { position: absolute; left: 0; top: 0; padding: 3px; will-change: transform; }
      .gcellx > * { width: 100%; height: 100%; transition: transform .25s, opacity .25s, filter .25s; }
      .gx-grid.dim .gcellx:not(.hit) > * { filter: brightness(.45) saturate(.6); }
      .gcellx.hit > * { animation: gxPulse .45s ease-in-out infinite alternate; filter: drop-shadow(0 0 8px #50AE3A) drop-shadow(0 0 4px #FFFFFF); }
      .gcellx.pop > * { transform: scale(0) rotate(25deg); opacity: 0; animation: none; }
      @keyframes gxPulse { to { transform: scale(1.12); } }
      .gx-mults { display: flex; justify-content: center; gap: 6px; margin: 2px 0 8px; min-height: 30px; flex-wrap: wrap; }
      .gx-mults span { min-width: 40px; height: 28px; padding: 0 8px; border-radius: 8px; display: inline-flex; align-items: center; justify-content: center; font-family: var(--f-display); font-style: italic; font-weight: 900; font-size: 17px; color: rgba(255,255,255,.55); background: rgba(0,0,0,.45); border: 1px solid rgba(255,255,255,.15); transition: all .2s; }
      .gx-mults span.on { color: #FFFFFF; background: var(--green-gloss); border-color: #FFFFFF; transform: scale(1.12); box-shadow: 0 0 12px rgba(80,174,58,.8); }
      .gx-mults span.hint { min-width: 0; color: #FFFFFF; font-style: normal; font-weight: 700; font-size: 13px; font-family: var(--f-body); }
      .gx-mults span.big { font-size: 19px; }
      .gx-x_derby .gx-mults span { min-width: 30px; font-size: 14px; padding: 0 4px; }
      .gx-win { height: 28px; margin-top: 6px; text-align: center; font-family: var(--f-display); font-style: italic; font-weight: 900; font-size: 24px; color: #FFFFFF; text-shadow: 0 2px 0 #000, 0 0 12px rgba(80,174,58,.9); }
      .gx.free .gx-box { box-shadow: inset 0 0 0 3px #C8102E, inset 0 0 30px rgba(200,16,46,.4); }
      /* tasselli */
      .gx.gx-x_tasselli { background: linear-gradient(180deg, #3A903D, #1A1A1A 60%, #3A903D); }
      .gx-x_tasselli .gx-box { background: radial-gradient(circle at 50% 0%, #3A903D, #000 80%); }
      .tile { position: relative; border-radius: 9px; background: linear-gradient(180deg, #FFFFFF, #e9e9e9); box-shadow: 0 4px 0 #3A903D, 0 5px 0 #1A1A1A, inset 0 0 0 1px rgba(0,0,0,.12); display: flex; align-items: center; justify-content: center; height: calc(100% - 5px) !important; }
      .tile svg { width: 66%; height: 66%; }
      .tile img { width: 78%; height: 78%; object-fit: contain; }
      .tile .ltr { font-family: var(--f-display); font-style: italic; font-weight: 900; font-size: calc(var(--cs, 56px) * .5); line-height: 1; font-size: 26px; }
      .l-a { color: #50AE3A; } .l-k { color: #C8102E; } .l-q { color: #1A1A1A; } .l-j { color: #828282; }
      .tile.t-wild { background: var(--green-gloss); box-shadow: 0 4px 0 #1A1A1A, inset 0 0 0 2px #FFFFFF; }
      .tile.t-wild img { width: 64%; height: 64%; margin-top: -10%; }
      .tile.t-bonus { background: linear-gradient(180deg, #1A1A1A, #000); box-shadow: 0 4px 0 #C8102E, inset 0 0 0 2px #C8102E; }
      .tile .bheart svg { width: 100%; height: 100%; } .tile .bheart { width: 52%; height: 52%; margin-top: -12%; color: #C8102E; fill: #C8102E; }
      .tile .lab { position: absolute; bottom: 3px; left: 0; right: 0; text-align: center; font-family: var(--f-display); font-weight: 900; font-size: 10px; color: #FFFFFF; letter-spacing: .3px; }
      /* gemme */
      .gx.gx-x_gemme { background: linear-gradient(180deg, #989898, #1A1A1A 55%, #989898); }
      .gx-x_gemme .gx-box { background: radial-gradient(circle at 50% 30%, #3A903D, #000 85%); }
      .gem { display: flex; align-items: center; justify-content: center; filter: drop-shadow(0 3px 3px rgba(0,0,0,.6)); }
      .gem svg { width: 92%; height: 92%; }
      .gem.g-bonus { border-radius: 50%; background: radial-gradient(circle, #FFFFFF 0 30%, #50AE3A 60%, #1A1A1A 72%); box-shadow: 0 0 10px rgba(255,255,255,.6); }
      .gem.g-bonus img { width: 80%; height: 80%; object-fit: contain; }
      /* derby */
      .gx.gx-x_derby { background: repeating-linear-gradient(90deg, #3A903D 0 18px, #50AE3A 18px 36px); }
      .gx-x_derby .gx-box { background: rgba(0,0,0,.6); }
      .dsym { display: flex; align-items: center; justify-content: center; border-radius: 8px; background: radial-gradient(circle, rgba(255,255,255,.14), rgba(255,255,255,.02)); position: relative; }
      .dsym img { width: 100%; height: 100%; transform: scale(1.12); object-fit: contain; filter: drop-shadow(0 2px 2px rgba(0,0,0,.6)); }
      .dsym.d-wild { background: var(--green-gloss); box-shadow: inset 0 0 0 2px #FFFFFF; }
      .dsym.d-wild img { width: 76%; height: 76%; margin-top: -14%; }
      .dsym .lab { position: absolute; bottom: 1px; left: 0; right: 0; text-align: center; font-family: var(--f-display); font-weight: 900; font-size: 8px; color: #FFFFFF; }
      /* tabella pagamenti */
      .gxpay { margin-top: 8px; border-radius: 14px; overflow: hidden; border: 1px solid var(--line); }
      .gxpay .r { display: grid; grid-template-columns: 52px repeat(3, 1fr); align-items: center; padding: 4px 10px; background: rgba(0,0,0,.35); text-align: center; }
      .gxpay.four .r { grid-template-columns: 48px repeat(4, 1fr); }
      .gxpay .r:nth-child(even) { background: rgba(0,0,0,.5); }
      .gxpay .r.h { font-size: 12px; font-weight: 700; color: var(--dim); padding: 6px 10px; }
      .gxpay .r b { font-family: var(--f-display); font-weight: 800; font-size: 18px; }
      .gxpay .ic { width: 38px; height: 38px; display: block; }
      .gxpay .ic > * { width: 100%; height: 100%; }
      .gxpay .ic .tile { height: 34px !important; } .gxpay .ic .tile .ltr { font-size: 18px; } .gxpay .ic .lab { display: none; }
      body.theme-giorno .gxpay .r { background: rgba(26,26,26,.05); } body.theme-giorno .gxpay .r:nth-child(even) { background: rgba(26,26,26,.09); }
      /* carte in Sala slot */
      .art.hx-art { min-height: 168px; }
      .hx-x_tasselli { background: radial-gradient(circle at 50% 40%, #50AE3A, #1A1A1A 80%); }
      .hx-tiles { display: grid; grid-template-columns: repeat(2, 54px); gap: 8px; transform: rotate(-6deg); }
      .hx-tiles .tile { height: 54px !important; } .hx-tiles .tile .lab { font-size: 9px; }
      .hx-x_gemme { background: radial-gradient(circle at 50% 50%, #3A903D, #000 80%); }
      .hx-gems { position: relative; width: 140px; height: 120px; }
      .hx-gems i { position: absolute; width: 58px; height: 58px; filter: drop-shadow(0 4px 4px rgba(0,0,0,.6)); }
      .hx-gems i svg { width: 100%; height: 100%; }
      .hx-gems i:nth-child(1) { left: 40px; top: 28px; width: 66px; height: 66px; z-index: 2; } .hx-gems i:nth-child(2) { left: 0; top: 0; } .hx-gems i:nth-child(3) { right: 0; top: 4px; }
      .hx-gems i:nth-child(4) { left: 4px; bottom: 0; } .hx-gems i:nth-child(5) { right: 4px; bottom: 0; }
      .hx-x_derby { background: repeating-linear-gradient(90deg, #3A903D 0 18px, #50AE3A 18px 36px); }
      .hx-derby { display: grid; grid-template-columns: repeat(3, 38px); gap: 4px; padding: 6px; border-radius: 10px; background: rgba(0,0,0,.45); }
      .hx-derby img { width: 38px; height: 38px; }
      .hall-card.locked .hx-art > * { filter: grayscale(.85) brightness(.7); }
      @media (max-width: 400px) { .gxpay .r b { font-size: 16px; } .gx-win { font-size: 21px; } }
    `;
    document.head.appendChild(st);
  });
})();
