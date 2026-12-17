/* =========================================================
   GIOCHI EXTRA: Rigori di Ippo, Più alta o più bassa,
   Gratta di Ippo, Plinko. Ritorno medio ~90% come le slot.
   ========================================================= */
(() => {
  Object.assign(GAMES, {
    rigori: { name: "Rigori di Ippo", desc: "Batti Ippo dal dischetto: ogni gol alza il premio." },
    hilo:   { name: "Più o meno", desc: "La prossima carta è più alta o più bassa?" },
    gratta: { name: "Gratta di Ippo", desc: "Gratta e trova tre simboli uguali." },
    plinko: { name: "Plinko", desc: "La pallina rimbalza tra i chiodi fino al premio." },
  });
  Object.assign(bet, { rigori: 10, hilo: 10, gratta: 10, plinko: 10 });

  const RIG_MULT = [1.35, 2, 3, 4.5, 6.8];       // 5 tiri, il portiere para 1 volta su 3
  const HILO_EDGE = 0.92;                         // moltiplicatore = 0,92 / probabilità
  const GRATTA = [[100, .001, "ippo"], [20, .008, "heart"], [5, .03, "seven"], [3, .05, "star"], [2, .10, "bar"], [1, .15, "cherry"]];
  const PLINKO = [10, 3, 1.5, 1.1, 0.8, 0.5, 0.8, 1.1, 1.5, 3, 10];

  /* ---------------- tessere in lobby ---------------- */
  const ART = {
    rigori: `<div class="mini-goal"><img src="assets/ippo-head.webp" alt=""><img class="mb" src="assets/stadium/ball.svg" alt=""></div>`,
    hilo: `<div class="mini-hilo"><span class="up">▲</span><div class="pc"><div class="corner">7<i>♥</i></div><div class="pip">♥</div></div><span class="dn">▼</span></div>`,
    gratta: `<div class="mini-ticket"><b>GRATTA</b><div class="g">${["heart","seven","heart","star","heart","bar"].map(s => use("s-" + s)).join("")}</div></div>`,
    plinko: `<svg class="mini-plinko" viewBox="0 0 120 100">${[1,2,3,4,5].map(r => Array.from({ length: r + 1 }, (_, j) => `<circle cx="${60 + (j - r / 2) * 18}" cy="${r * 15}" r="3" fill="#FFFFFF"/>`).join("")).join("")}<circle cx="69" cy="22" r="6" fill="#50AE3A" stroke="#FFF" stroke-width="2"/>${[0,1,2,3,4,5].map(k => `<rect x="${8 + k * 18}" y="86" width="15" height="12" rx="3" fill="${[0,5].includes(k) ? "#50AE3A" : k === 1 || k === 4 ? "#3A903D" : "#828282"}"/>`).join("")}</svg>`,
  };
  on("lobby", () => {
    const g = $("games"); if (!g) return;
    const shop = g.querySelector('[data-g="shop"]');
    ["rigori", "hilo", "gratta", "plinko"].forEach(id => {
      const ok = levelOk(id);
      const el = document.createElement("button");
      el.className = "game" + (ok ? "" : " locked"); el.dataset.x = id;
      el.innerHTML = `<div class="art a-${id}">${ART[id]}</div><div class="meta"><div class="name">${GAMES[id].name}</div><div class="desc">${GAMES[id].desc}</div>
        ${ok ? `<span class="btn3d play">GIOCA</span>` : `<span class="price">${use("i-lock")}Livello ${GAME_LEVEL[id]}</span>`}</div>`;
      el.onclick = () => { if (!levelOk(id)) { toast(`Si sblocca al livello ${GAME_LEVEL[id]}: gioca per salire!`); haptic("error"); return; } tap(); go(id); };
      g.insertBefore(el, shop);
    });
  });

  /* ---------------- Rigori di Ippo ---------------- */
  let rg = null;   // { stake, goals }
  function rigoriRender() {
    const live = !!rg;
    $("rgSetup").style.display = live ? "none" : "block";
    $("rgLive").style.display = live ? "block" : "none";
    const g = live ? rg.goals : 0;
    $("rgDots").innerHTML = RIG_MULT.map((m, i) => `<span class="${i < g ? "ok" : i === g && live ? "cur" : ""}">×${String(m).replace(".", ",")}</span>`).join("");
    if (live) {
      $("rgCash").disabled = rg.goals === 0 || rg.shooting;
      $("rgCash").textContent = rg.goals ? `INCASSA ${fmt(Math.round(rg.stake * RIG_MULT[rg.goals - 1]))}` : "INCASSA";
      $("rgInfo").textContent = rg.shooting ? "…" : `Tiro ${rg.goals + 1} di 5: tocca la porta dove vuoi tirare`;
    }
  }
  function rigoriReset() {
    $("keeper").style.transform = ""; $("rgBall").style.transform = ""; $("rgBall").classList.remove("saved");
    $("goalNet").classList.remove("shake"); $("rgFlash").className = "rg-flash";
  }
  function rigoriStart() {
    if (busy || !canBet(bet.rigori)) return;
    rg = { stake: bet.rigori, goals: 0, shooting: false };
    addCoins(-rg.stake, false); emit("bet", { game: "rigori", amount: rg.stake }); tap();
    busy = true; rigoriReset(); setResult("rgMsg", "Scegli l'angolo e tira!", false); rigoriRender();
  }
  function rigoriShoot(zone) {
    if (!rg || rg.shooting) return;
    rg.shooting = true; rigoriRender(); rigoriReset();
    const col = zone % 3, row = Math.floor(zone / 3), dive = rnd(3);
    const goalEl = $("goal").getBoundingClientRect(), zx = [-.32, 0, .32][col] * goalEl.width, zy = [-.62, -.3][row] * goalEl.height;
    sfx("kick");
    requestAnimationFrame(() => {
      $("rgBall").style.transform = `translate(${zx}px, ${zy - 40}px) scale(.55)`;
      $("keeper").style.transform = [`translateX(-92px) rotate(-38deg)`, `translateY(-${row === 0 ? 34 : 10}px)`, `translateX(92px) rotate(38deg)`][dive];
    });
    setTimeout(() => {
      const saved = dive === col;
      if (saved) {
        $("rgBall").classList.add("saved"); sfx("groan"); haptic("error");
        $("rgFlash").textContent = "PARATA!"; $("rgFlash").className = "rg-flash show bad";
        setResult("rgMsg", rg.goals ? `Ippo para! Perdi la serie da ${rg.goals} gol` : "Ippo para! Ritenta", false); ippoReact(false);
        emit("round", { game: "rigori", stake: rg.stake, win: 0, goals: rg.goals });
        recordWin(0); rg = null; busy = false; setTimeout(rigoriRender, 300);
      } else {
        rg.goals++; $("goalNet").classList.add("shake"); sfx("cheer"); haptic("success");
        $("rgFlash").textContent = "GOL!"; $("rgFlash").className = "rg-flash show";
        rg.shooting = false;
        if (rg.goals >= RIG_MULT.length) return rigoriCash();
        setResult("rgMsg", `Gol! Ora vale ${fmt(Math.round(rg.stake * RIG_MULT[rg.goals - 1]))} monete. Incassi o tiri ancora?`, true);
        rigoriRender();
      }
    }, 520);
  }
  function rigoriCash() {
    if (!rg || !rg.goals) return;
    const win = Math.round(rg.stake * RIG_MULT[rg.goals - 1]);
    addCoins(win); celebrate($("rgMsg"), win, rg.stake); ippoReact(true);
    setResult("rgMsg", `${rg.goals} gol su ${rg.goals}: incassi ${fmt(win)} monete!`, true);
    emit("round", { game: "rigori", stake: rg.stake, win, goals: rg.goals });
    recordWin(win); rg = null; busy = false; rigoriRender();
  }

  /* ---------------- Più alta o più bassa ---------------- */
  const RK = ["A","2","3","4","5","6","7","8","9","10","J","Q","K"];
  let hl = null;  // { stake, mult, card, streak, hist }
  const newCard = () => ({ v: rnd(13) + 1, s: ["♠","♥","♦","♣"][rnd(4)] });
  const cardOf = c => cardHTML({ r: RK[c.v - 1], s: c.s });
  const pHigh = v => (13 - v) / 13, pLow = v => (v - 1) / 13;
  const fmtX = x => "×" + (Math.round(x * 100) / 100).toString().replace(".", ",");
  function hiloRender() {
    const live = !!hl;
    $("hlSetup").style.display = live ? "none" : "block";
    $("hlLive").style.display = live ? "block" : "none";
    if (!live) return;
    $("hlCard").innerHTML = cardOf(hl.card);
    $("hlHist").innerHTML = hl.hist.slice(-6).map(cardOf).join("");
    const ph = pHigh(hl.card.v), pl = pLow(hl.card.v);
    $("hlUp").disabled = !ph; $("hlDn").disabled = !pl;
    $("hlUp").innerHTML = `▲ PIÙ ALTA<small>${ph ? fmtX(HILO_EDGE / ph) : "—"}</small>`;
    $("hlDn").innerHTML = `▼ PIÙ BASSA<small>${pl ? fmtX(HILO_EDGE / pl) : "—"}</small>`;
    const now = Math.round(hl.stake * hl.mult);
    $("hlCash").disabled = hl.streak === 0;
    $("hlCash").textContent = hl.streak ? `INCASSA ${fmt(now)}` : "INCASSA";
    $("hlPot").innerHTML = `Serie: <b>${hl.streak}</b> · Moltiplicatore <b>${fmtX(hl.mult)}</b>`;
  }
  function hiloStart() {
    if (busy || !canBet(bet.hilo)) return;
    hl = { stake: bet.hilo, mult: 1, card: newCard(), streak: 0, hist: [] };
    addCoins(-hl.stake, false); emit("bet", { game: "hilo", amount: hl.stake }); sfx("card"); busy = true;
    setResult("hlMsg", "La prossima sarà più alta o più bassa?", false); hiloRender();
  }
  function hiloGuess(up) {
    if (!hl) return;
    const p = up ? pHigh(hl.card.v) : pLow(hl.card.v); if (!p) return;
    const next = newCard(); sfx("flip");
    const ok = up ? next.v > hl.card.v : next.v < hl.card.v;
    hl.hist.push(hl.card); hl.card = next;
    if (ok) {
      hl.mult *= HILO_EDGE / p; hl.streak++; sfx("chip");
      if (hl.streak >= 10) { hiloRender(); return hiloCash(); }
      setResult("hlMsg", `Giusto! Serie di ${hl.streak}`, true); hiloRender();
      $("hlCard").firstChild.classList.add("flipin");
    } else {
      hiloRender(); $("hlCard").firstChild.classList.add("flipin");
      setResult("hlMsg", next.v === hl.hist[hl.hist.length - 1].v ? "Carta uguale: serie persa" : "Sbagliato! Serie persa", false); ippoReact(false);
      emit("round", { game: "hilo", stake: hl.stake, win: 0, streak: hl.streak });
      recordWin(0); hl = null; busy = false;
      $("hlUp").disabled = $("hlDn").disabled = $("hlCash").disabled = true;
      setTimeout(() => { if (!hl) { $("hlSetup").style.display = "block"; $("hlLive").style.display = "none"; } }, 1100);
    }
  }
  function hiloCash() {
    if (!hl || !hl.streak) return;
    const win = Math.round(hl.stake * hl.mult);
    addCoins(win); celebrate($("hlMsg"), win, hl.stake); ippoReact(true);
    setResult("hlMsg", `Incassi ${fmt(win)} monete con una serie di ${hl.streak}!`, true);
    emit("round", { game: "hilo", stake: hl.stake, win, streak: hl.streak });
    recordWin(win); hl = null; busy = false; hiloRender();
  }

  /* ---------------- Gratta di Ippo ---------------- */
  let gt = null;  // { stake, cells, mult, sym, done }
  const grSym = s => s === "ippo" ? `<img src="assets/ippo-head.webp" alt="">` : use("s-" + s);
  function grattaBuy() {
    if (busy || !canBet(bet.gratta)) return;
    const stake = bet.gratta; addCoins(-stake, false); emit("bet", { game: "gratta", amount: stake }); sfx("card");
    let r = Math.random(), mult = 0, sym = null;
    for (const [m, p, s] of GRATTA) { if (r < p) { mult = m; sym = s; break; } r -= p; }
    const all = GRATTA.map(g => g[2]);
    const cells = Array(9).fill(null);
    const count = Object.fromEntries(all.map(s => [s, 0]));
    if (sym) { let placed = 0; while (placed < 3) { const k = rnd(9); if (!cells[k]) { cells[k] = sym; placed++; } } count[sym] = 3; }
    for (let k = 0; k < 9; k++) if (!cells[k]) {
      const opts = all.filter(s => s !== sym && count[s] < 2); const s = opts[rnd(opts.length)]; cells[k] = s; count[s]++;
    }
    gt = { stake, cells, mult, sym, done: false };
    busy = true;
    $("grGrid").innerHTML = cells.map(s => `<div class="gcell">${grSym(s)}</div>`).join("");
    $("grCover").style.opacity = 1; $("grCover").style.pointerEvents = "auto"; paintCover();
    $("grAll").disabled = false; $("grBuy").disabled = true;
    setResult("grMsg", "Gratta con il dito!", false);
  }
  function paintCover() {
    const c = $("grCover"), x = c.getContext("2d"), w = c.width, h = c.height;
    x.globalCompositeOperation = "source-over";
    const g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, "#FFFFFF"); g.addColorStop(.35, "#989898"); g.addColorStop(.5, "#828282"); g.addColorStop(.7, "#FFFFFF"); g.addColorStop(1, "#989898");
    x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.fillStyle = "rgba(26,26,26,.18)"; x.font = `900 italic ${w * .09}px "Barlow Condensed", sans-serif`; x.textAlign = "center";
    for (let yy = 0; yy < 5; yy++) for (let xx = 0; xx < 3; xx++) x.fillText("GRATTA", (xx + .5 + (yy % 2) * .5 - .25) * w / 3, (yy + .7) * h / 5);
    c._moves = 0;
  }
  function scratchAt(e) {
    if (!gt || gt.done) return;
    const c = $("grCover"), r = c.getBoundingClientRect(), x = c.getContext("2d");
    const pts = e.touches ? [...e.touches] : [e];
    pts.forEach(p => {
      const px = (p.clientX - r.left) * c.width / r.width, py = (p.clientY - r.top) * c.height / r.height;
      x.globalCompositeOperation = "destination-out"; x.fillStyle = "#000"; x.beginPath(); x.arc(px, py, c.width * .085, 0, Math.PI * 2); x.fill();
    });
    if (++c._moves % 6 === 0) { sfx("scratch"); checkCleared(); }
  }
  function checkCleared() {
    const c = $("grCover"), d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data;
    let clear = 0, tot = 0; for (let i = 3; i < d.length; i += 64) { tot++; if (d[i] < 20) clear++; }
    if (clear / tot > .5) grattaReveal();
  }
  function grattaReveal() {
    if (!gt || gt.done) return;
    gt.done = true; $("grCover").style.opacity = 0; $("grCover").style.pointerEvents = "none"; $("grAll").disabled = true;
    const win = Math.round(gt.stake * gt.mult);
    if (win) {
      [...$("grGrid").children].forEach((el, k) => { if (gt.cells[k] === gt.sym) el.classList.add("hit"); });
      addCoins(win); celebrate($("grMsg"), win, gt.stake); ippoReact(true);
      setResult("grMsg", `Tre uguali! Vinci ${fmt(win)} monete`, true);
    } else { setResult("grMsg", "Niente tris questa volta", false); ippoReact(false); }
    emit("round", { game: "gratta", stake: gt.stake, win });
    recordWin(win); busy = false; $("grBuy").disabled = false;
  }

  /* ---------------- Plinko ---------------- */
  const PL = { rows: 10, dx: 30, top: 34, dy: 31, balls: [], hits: Array(11).fill(0), raf: null };
  function plinkoDraw() {
    const c = $("plCanvas"); if (!c) return;
    const x = c.getContext("2d"), W = c.width / 2, s = 2;
    x.setTransform(s, 0, 0, s, 0, 0); x.clearRect(0, 0, W, c.height / 2);
    const cx = W / 2;
    for (let r = 1; r <= PL.rows; r++) for (let j = 0; j <= r; j++) {
      const px = cx + (j - r / 2) * PL.dx, py = PL.top + (r - 1) * PL.dy;
      x.beginPath(); x.arc(px, py, 3.2, 0, Math.PI * 2); x.fillStyle = "#FFFFFF"; x.fill();
    }
    const by = PL.top + PL.rows * PL.dy - 6;
    PLINKO.forEach((m, k) => {
      const bx = cx + (k - 5) * PL.dx, hit = PL.hits[k] > 0;
      x.fillStyle = m >= 3 ? "#50AE3A" : m >= 1.1 ? "#3A903D" : m >= .8 ? "#828282" : "#1A1A1A";
      if (hit) x.fillStyle = "#FFFFFF";
      x.beginPath(); x.roundRect ? x.roundRect(bx - 13.5, by, 27, 30, 6) : x.rect(bx - 13.5, by, 27, 30); x.fill();
      x.fillStyle = hit ? "#1A1A1A" : "#FFFFFF"; x.font = `800 ${m >= 10 ? 12 : 11}px "Barlow Condensed", sans-serif`; x.textAlign = "center";
      x.fillText(String(m).replace(".", ","), bx, by + 19);
    });
    PL.balls.forEach(b => {
      x.beginPath(); x.arc(b.x, b.y, 7, 0, Math.PI * 2);
      const g = x.createRadialGradient(b.x - 2, b.y - 2, 1, b.x, b.y, 7); g.addColorStop(0, "#FFFFFF"); g.addColorStop(.5, "#50AE3A"); g.addColorStop(1, "#3A903D");
      x.fillStyle = g; x.fill();
    });
  }
  function plinkoLoop(now) {
    const cx = $("plCanvas").width / 4;
    PL.balls.forEach(b => {
      const seg = Math.floor((now - b.t0) / b.step);
      if (seg >= b.path.length) {
        if (!b.done) { b.done = true; plinkoLand(b); }
        return;
      }
      const k = (now - b.t0) / b.step - seg;
      const r0 = seg, rightsBefore = b.path.slice(0, seg).filter(Boolean).length, rightsAfter = rightsBefore + (b.path[seg] ? 1 : 0);
      const x0 = cx + (rightsBefore - r0 / 2) * PL.dx, x1 = cx + (rightsAfter - (r0 + 1) / 2) * PL.dx;
      const y0 = PL.top + (r0 - 1) * PL.dy - 9, y1 = PL.top + r0 * PL.dy - 9;
      b.x = x0 + (x1 - x0) * k; b.y = y0 + (y1 - y0) * k - Math.sin(k * Math.PI) * 10;
      if (seg !== b.lastSeg) { b.lastSeg = seg; if (seg > 0) sfx("peg"); }
    });
    PL.balls = PL.balls.filter(b => !b.gone);
    for (let k = 0; k < 11; k++) if (PL.hits[k] > 0) PL.hits[k] -= 1;
    plinkoDraw();
    if (PL.balls.length || PL.hits.some(h => h > 0)) PL.raf = requestAnimationFrame(plinkoLoop); else { PL.raf = null; busy = false; }
  }
  function plinkoDrop() {
    if (!canBet(bet.plinko)) return;
    if (PL.balls.length >= 6) return;
    const stake = bet.plinko; addCoins(-stake, false); emit("bet", { game: "plinko", amount: stake }); tap();
    const path = Array.from({ length: PL.rows }, () => rnd(2) === 1);
    PL.balls.push({ stake, path, t0: performance.now(), step: 170, x: 0, y: 0, lastSeg: -1 });
    busy = true;
    if (!PL.raf) PL.raf = requestAnimationFrame(plinkoLoop);
  }
  function plinkoLand(b) {
    const k = b.path.filter(Boolean).length, m = PLINKO[k], win = Math.round(b.stake * m);
    PL.hits[k] = 30; b.gone = true;
    if (win) addCoins(win);
    if (m >= 3) { celebrate($("plMsg"), win, b.stake); ippoReact(true); }
    else sfx(m >= 1 ? "chip" : "tap");
    setResult("plMsg", `${String(m).replace(".", ",")}× → ${fmt(win)} monete`, m >= 1);
    emit("round", { game: "plinko", stake: b.stake, win });
    recordWin(win);
  }

  /* ---------------- schermate, stili, avvio ---------------- */
  on("screen", id => {
    if (id === "rigori") rigoriRender();
    if (id === "hilo") hiloRender();
    if (id === "plinko") plinkoDraw();
    if (id === "gratta" && !gt) { $("grGrid").innerHTML = Array(9).fill(0).map(() => `<div class="gcell"></div>`).join(""); paintCover(); }
  });
  on("init", () => {
    document.querySelector(".app").insertAdjacentHTML("beforeend", `
      <section class="screen" id="rigori">
        <div class="pitch">
          <div class="goal" id="goal">
            <div class="net" id="goalNet"></div>
            <div class="keeper" id="keeper"><img src="assets/ippo-head.webp" alt="Ippo portiere"><div class="kbody">1</div><i class="glove l"></i><i class="glove r"></i></div>
            <div class="zones">${[0,1,2,3,4,5].map(z => `<button class="zone" data-z="${z}" aria-label="Tira qui"></button>`).join("")}</div>
          </div>
          <div class="spot"></div>
          <img class="rg-ball" id="rgBall" src="assets/stadium/ball.svg" alt="">
          <div class="rg-flash" id="rgFlash"></div>
        </div>
        <div class="rg-dots" id="rgDots"></div>
        <div class="result" id="rgMsg">Punta e sfida Ippo dal dischetto</div>
        <div id="rgSetup"><div class="chips-wrap"><div class="lbl">Puntata della serie</div><div class="chips" data-game="rigori"></div></div>
          <button class="btn3d cta" id="rgStart">INIZIA LA SERIE</button>
          <p class="p5note">Hai 5 rigori. Ippo para se si tuffa dalla parte giusta (1 volta su 3). Dopo ogni gol puoi <b>incassare</b> o <b>tirare ancora</b> per un premio più alto: fino a <b>×6,8</b> con 5 gol su 5. Se Ippo para, perdi la serie.</p></div>
        <div id="rgLive" style="display:none"><p class="rg-info" id="rgInfo"></p><button class="btn3d cta" id="rgCash">INCASSA</button></div>
      </section>
      <section class="screen" id="hilo">
        <div class="hl-table">
          <div class="hl-hist" id="hlHist"></div>
          <div class="hl-card" id="hlCard"><div class="pc back">${use("i-heart", 'fill="#FFFFFF"')}</div></div>
          <div class="hl-pot" id="hlPot">L'asso vale 1, il re vale 13. Se esce una carta uguale, la serie è persa.</div>
        </div>
        <div class="result" id="hlMsg">Punta e indovina la prossima carta</div>
        <div id="hlSetup"><div class="chips-wrap"><div class="lbl">Puntata</div><div class="chips" data-game="hilo"></div></div><button class="btn3d cta" id="hlStart">GIRA LA PRIMA CARTA</button></div>
        <div id="hlLive" style="display:none">
          <div class="hl-btns"><button class="btn3d" id="hlUp">▲ PIÙ ALTA</button><button class="btn3d" id="hlDn">▼ PIÙ BASSA</button></div>
          <button class="btn-dark cta" id="hlCash">INCASSA</button>
        </div>
      </section>
      <section class="screen" id="gratta">
        <div class="ticket2">
          <div class="t2head"><img src="assets/ippo-head.webp" alt=""><div><b>GRATTA DI IPPO</b><span>Trova 3 simboli uguali</span></div></div>
          <div class="t2area"><div class="ggrid" id="grGrid"></div><canvas id="grCover" width="600" height="600"></canvas></div>
          <div class="t2legend">${GRATTA.map(([m, , s]) => `<span>${grSym(s)}${grSym(s)}${grSym(s)} <b>×${m}</b></span>`).join("")}</div>
        </div>
        <div class="result" id="grMsg">Compra un biglietto e gratta</div>
        <div class="chips-wrap"><div class="lbl">Prezzo del biglietto</div><div class="chips" data-game="gratta"></div></div>
        <div class="gr-btns"><button class="btn3d cta" id="grBuy">COMPRA BIGLIETTO</button><button class="btn-dark cta" id="grAll" disabled>SCOPRI TUTTO</button></div>
      </section>
      <section class="screen" id="plinko">
        <div class="pl-board"><canvas id="plCanvas" width="720" height="760"></canvas></div>
        <div class="result" id="plMsg">Lancia la pallina</div>
        <div class="chips-wrap"><div class="lbl">Puntata per pallina</div><div class="chips" data-game="plinko"></div></div>
        <button class="btn3d cta" id="plDrop">LANCIA</button>
        <p class="p5note">Ogni pallina rimbalza 10 volte e cade in una casella: i bordi pagano fino a <b>×10</b>, il centro ×0,5. Puoi lanciare più palline insieme.</p>
      </section>`);
    $("rgStart").onclick = rigoriStart; $("rgCash").onclick = rigoriCash;
    document.querySelectorAll("#rigori .zone").forEach(z => z.onclick = () => rigoriShoot(+z.dataset.z));
    $("hlStart").onclick = hiloStart; $("hlUp").onclick = () => hiloGuess(true); $("hlDn").onclick = () => hiloGuess(false); $("hlCash").onclick = hiloCash;
    $("grBuy").onclick = grattaBuy; $("grAll").onclick = grattaReveal;
    const cv = $("grCover"); let down = false;
    cv.addEventListener("pointerdown", e => { down = true; cv.setPointerCapture(e.pointerId); scratchAt(e); });
    cv.addEventListener("pointermove", e => { if (down) scratchAt(e); });
    cv.addEventListener("pointerup", () => { down = false; checkCleared(); });
    cv.addEventListener("touchmove", e => e.preventDefault(), { passive: false });
    $("plDrop").onclick = plinkoDrop;
    renderChips();
    const st = document.createElement("style");
    st.textContent = `
      .art.a-rigori { background: repeating-linear-gradient(90deg, #3A903D 0 18px, #50AE3A 18px 36px); }
      .art.a-hilo { background: var(--felt); } .art.a-gratta { background: radial-gradient(circle, #828282, #1A1A1A 75%); } .art.a-plinko { background: radial-gradient(circle at 50% 30%, #3A903D, #1A1A1A 75%); }
      .mini-goal { position: relative; width: 120px; height: 80px; border: 4px solid #FFF; border-bottom: none; background: repeating-linear-gradient(45deg, rgba(255,255,255,.25) 0 2px, transparent 2px 9px), repeating-linear-gradient(-45deg, rgba(255,255,255,.25) 0 2px, transparent 2px 9px); }
      .mini-goal img { position: absolute; left: 34px; top: 14px; width: 54px; }
      .mini-goal .mb { left: auto; right: -14px; top: auto; bottom: -18px; width: 34px; }
      .mini-hilo { display: flex; align-items: center; gap: 8px; font-size: 26px; color: #FFF; font-weight: 900; } .mini-hilo .up { color: #50AE3A; } .mini-hilo .dn { color: #C8102E; }
      .mini-ticket { width: 120px; padding: 8px; border-radius: 10px; background: var(--green-gloss); color: #FFF; font-family: var(--f-display); font-style: italic; text-align: center; transform: rotate(-6deg); box-shadow: 0 6px 12px rgba(0,0,0,.4); }
      .mini-ticket .g { display: grid; grid-template-columns: repeat(3, 1fr); gap: 3px; margin-top: 4px; background: #FFF; border-radius: 6px; padding: 4px; }
      .mini-ticket svg { width: 26px; height: 26px; }
      .mini-plinko { width: 130px; }
      .pitch { position: relative; height: 330px; border-radius: 22px; overflow: hidden; margin-top: 4px;
        background: radial-gradient(ellipse at 50% 0%, rgba(255,255,255,.35), transparent 50%), repeating-linear-gradient(180deg, #3A903D 0 40px, #50AE3A 40px 80px); box-shadow: inset 0 0 40px rgba(0,0,0,.4), 0 10px 24px rgba(0,0,0,.5); }
      .goal { position: absolute; left: 50%; top: 26px; width: 300px; height: 150px; transform: translateX(-50%); border: 6px solid #FFF; border-bottom: none; border-radius: 4px 4px 0 0; box-shadow: 0 6px 0 rgba(0,0,0,.2); }
      .net { position: absolute; inset: 0; background: repeating-linear-gradient(45deg, rgba(255,255,255,.3) 0 2px, transparent 2px 12px), repeating-linear-gradient(-45deg, rgba(255,255,255,.3) 0 2px, transparent 2px 12px), rgba(0,0,0,.25); }
      .net.shake { animation: netshake .5s; } @keyframes netshake { 30% { transform: scale(1.04, .97); } 60% { transform: scale(.98, 1.02); } }
      .keeper { position: absolute; left: 50%; bottom: 0; width: 90px; margin-left: -45px; transition: transform .38s cubic-bezier(.2,.8,.3,1); transform-origin: 50% 90%; z-index: 2; }
      .keeper img { width: 72px; display: block; margin: 0 auto -10px; position: relative; z-index: 2; }
      .keeper .kbody { width: 70px; height: 56px; margin: 0 auto; border-radius: 22px 22px 8px 8px; background: var(--green-gloss); color: #FFF; font-family: var(--f-display); font-weight: 900; font-size: 26px; text-align: center; line-height: 60px; }
      .keeper .glove { position: absolute; top: 58px; width: 22px; height: 22px; border-radius: 50%; background: #FFF; border: 2px solid #828282; }
      .keeper .glove.l { left: -4px; } .keeper .glove.r { right: -4px; }
      .zones { position: absolute; inset: 0; display: grid; grid-template-columns: repeat(3, 1fr); grid-template-rows: repeat(2, 1fr); z-index: 3; }
      .zone { border: 1.5px dashed rgba(255,255,255,.0); border-radius: 8px; margin: 4px; }
      #rigori:not(.idle) .zone { border-color: rgba(255,255,255,.35); }
      .zone:active { background: rgba(255,255,255,.25); }
      .spot { position: absolute; left: 50%; bottom: 48px; width: 10px; height: 6px; margin-left: -5px; border-radius: 50%; background: #FFF; }
      .rg-ball { position: absolute; left: 50%; bottom: 40px; width: 50px; margin-left: -25px; transition: transform .45s cubic-bezier(.3,.6,.4,1); z-index: 4; filter: drop-shadow(0 4px 4px rgba(0,0,0,.4)); }
      .rg-ball.saved { transition: transform .3s; }
      .rg-flash { position: absolute; left: 0; right: 0; top: 40%; text-align: center; font-family: var(--f-display); font-style: italic; font-weight: 900; font-size: 64px; color: #FFF;
        text-shadow: 0 5px 0 #3A903D, 0 0 30px rgba(0,0,0,.5); opacity: 0; transform: scale(.4); pointer-events: none; z-index: 5; }
      .rg-flash.show { animation: flashin 1.1s ease-out forwards; } .rg-flash.bad { text-shadow: 0 5px 0 #C8102E, 0 0 30px rgba(0,0,0,.5); }
      @keyframes flashin { 15% { opacity: 1; transform: scale(1.1); } 30% { transform: scale(1); } 80% { opacity: 1; } 100% { opacity: 0; } }
      .rg-dots { display: flex; justify-content: center; gap: 6px; margin-top: 12px; }
      .rg-dots span { min-width: 54px; padding: 6px 0; border-radius: 10px; text-align: center; font-family: var(--f-display); font-weight: 800; font-size: 17px; background: rgba(0,0,0,.45); color: #989898; border: 1px solid var(--line); }
      .rg-dots span.ok { background: var(--green-gloss); color: #FFF; } .rg-dots span.cur { border: 2px solid #FFF; color: #FFF; }
      .rg-info { text-align: center; color: var(--dim); font-size: 14px; margin-top: 6px; }
      .hl-table { position: relative; margin-top: 4px; border-radius: 22px; padding: 18px 16px; background: var(--felt); box-shadow: inset 0 0 0 6px #1A1A1A, inset 0 0 50px rgba(0,0,0,.45), 0 10px 24px rgba(0,0,0,.5); text-align: center; color: #FFF; }
      .hl-hist { display: flex; justify-content: center; gap: 4px; min-height: 52px; }
      .hl-hist .pc { width: 36px; height: 50px; } .hl-hist .pc .corner { font-size: 13px; } .hl-hist .pc .corner i { font-size: 10px; } .hl-hist .pc .pip { font-size: 18px; }
      .hl-card { display: flex; justify-content: center; margin: 12px 0; perspective: 600px; }
      .hl-card .pc { width: 120px; height: 168px; border-radius: 14px; } .hl-card .pc .corner { font-size: 32px; top: 8px; left: 10px; } .hl-card .pc .corner i { font-size: 22px; } .hl-card .pc .pip { font-size: 72px; }
      .hl-card .pc.back svg { width: 50px; height: 50px; }
      .flipin { animation: flipin .35s ease-out; } @keyframes flipin { from { transform: rotateY(90deg); } }
      .hl-pot { font-size: 14px; color: rgba(255,255,255,.85); } .hl-pot b { color: #FFF; font-size: 18px; }
      .hl-btns { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-top: 12px; }
      .hl-btns button { height: 70px; font-size: 22px; display: flex; flex-direction: column; align-items: center; justify-content: center; line-height: 1; }
      .hl-btns button small { font-size: 18px; margin-top: 4px; font-style: normal; opacity: .9; }
      #hlDn { background: linear-gradient(180deg, #C8102E, #7a0a1c); }
      .ticket2 { margin-top: 4px; border-radius: 20px; padding: 14px; background: var(--green-gloss); box-shadow: 0 10px 24px rgba(0,0,0,.5), inset 0 0 0 3px rgba(255,255,255,.4); color: #FFF; }
      .t2head { display: flex; align-items: center; gap: 10px; margin-bottom: 10px; } .t2head img { width: 54px; }
      .t2head b { display: block; font-family: var(--f-display); font-style: italic; font-weight: 900; font-size: 28px; line-height: 1; } .t2head span { font-size: 13px; opacity: .9; }
      .t2area { position: relative; aspect-ratio: 1; border-radius: 14px; overflow: hidden; background: #FFF; }
      .ggrid { position: absolute; inset: 0; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); grid-template-rows: repeat(3, minmax(0, 1fr)); gap: 6px; padding: 8px; }
      .gcell { display: flex; align-items: center; justify-content: center; border-radius: 10px; background: #FFFFFF; box-shadow: inset 0 0 0 2px rgba(26,26,26,.08); }
      .gcell { min-height: 0; overflow: hidden; } .gcell svg, .gcell img { width: 64px; height: 64px; max-width: 70%; max-height: 70%; object-fit: contain; }
      .gcell.hit { animation: cellhit .6s ease-in-out 4; background: rgba(80,174,58,.25); }
      #grCover { position: absolute; inset: 0; width: 100%; height: 100%; touch-action: none; transition: opacity .5s; cursor: pointer; }
      .t2legend { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 4px 8px; margin-top: 10px; font-size: 13px; }
      .t2legend span { display: flex; align-items: center; gap: 1px; } .t2legend svg, .t2legend img { width: 16px; height: 16px; } .t2legend b { margin-left: 4px; font-family: var(--f-display); font-size: 16px; }
      .gr-btns { display: grid; grid-template-columns: 1.4fr 1fr; gap: 8px; } .gr-btns .cta { font-size: 22px; }
      .pl-board { margin-top: 4px; border-radius: 22px; padding: 8px 0; background: radial-gradient(circle at 50% 0%, rgba(80,174,58,.45), transparent 60%), linear-gradient(180deg, #1A1A1A, #000); box-shadow: inset 0 0 0 1px rgba(255,255,255,.14), 0 10px 24px rgba(0,0,0,.5); }
      #plCanvas { width: 360px; height: 380px; display: block; margin: 0 auto; max-width: 100%; }
    `;
    document.head.appendChild(st);
  });
})();
