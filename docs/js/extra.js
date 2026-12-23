/* =========================================================
   EXTRA: calendario 7 giorni, trofei e record, "Sfida un amico".
   Tutto resta nel salvataggio del giocatore (nessun server).
   ========================================================= */
(() => {
  const BOT = "BetpassionForFun_bot";
  const CAL = [100, 150, 200, 300, 400, 500, 1000];            // premio del giorno 1..7 (il 7° dà anche 1 stella)
  const yesterday = () => new Date(Date.now() - 864e5).toISOString().slice(0, 10);

  /* ---------------- trofei ---------------- */
  const TROPHIES = [
    { id: "r10",    t: "Primi passi",     d: "Gioca 10 partite",                   v: s => s.st.rounds,     n: 10,    c: 100 },
    { id: "r100",   t: "Habitué",         d: "Gioca 100 partite",                  v: s => s.st.rounds,     n: 100,   c: 300 },
    { id: "r1000",  t: "Veterano",        d: "Gioca 1.000 partite",                v: s => s.st.rounds,     n: 1000,  c: 1500 },
    { id: "w1",     t: "Prima vincita",   d: "Vinci una partita",                  v: s => s.st.wins,       n: 1,     c: 100 },
    { id: "w100",   t: "Fortunato",       d: "Vinci 100 partite",                  v: s => s.st.wins,       n: 100,   c: 500 },
    { id: "big1k",  t: "Colpo grosso",    d: "Vinci 1.000 monete in un colpo",     v: s => s.st.best,       n: 1000,  c: 300 },
    { id: "big10k", t: "Super colpo",     d: "Vinci 10.000 monete in un colpo",    v: s => s.st.best,       n: 10000, c: 1000 },
    { id: "slots",  t: "Re delle slot",   d: "Fai 200 giri alle slot",             v: s => s.st.g.slot || 0, n: 200,  c: 500 },
    { id: "bomber", t: "Bomber",          d: "Segna 5 rigori di fila",             v: s => s.st.goals,      n: 5,     c: 400 },
    { id: "hilo",   t: "Indovino",        d: "Indovina 6 carte di fila",           v: s => s.st.streak,     n: 6,     c: 400 },
    { id: "gratta", t: "Grattatore",      d: "Gratta 50 biglietti",                v: s => s.st.g.gratta || 0, n: 50, c: 300 },
    { id: "plinko", t: "Pallina d'oro",   d: "Prendi il ×10 a Plinko",             v: s => s.st.pl10,       n: 1,     c: 400 },
    { id: "bj",     t: "Blackjack!",      d: "Fai blackjack",                      v: s => s.st.bj,         n: 1,     c: 200 },
    { id: "cal7",   t: "Fedelissimo",     d: "Completa il calendario di 7 giorni", v: s => s.st.cal7,       n: 1,     c: 500 },
    { id: "map5",   t: "Esploratore",     d: "Raggiungi 5 città del viaggio",      v: s => (s.map || []).length, n: 5, c: 500 },
    { id: "wr5",    t: "Elegante",        d: "Colleziona 5 accessori",             v: s => ((s.wr || {}).own || []).length, n: 5, c: 300 },
    { id: "lv10",   t: "Livello 10",      d: "Arriva al livello 10",               v: s => s.level || 1,    n: 10,    c: 1000 },
  ];
  const done = tr => tr.v(S) >= tr.n;
  const toClaim = () => TROPHIES.filter(tr => done(tr) && !S.st.tr.includes(tr.id));

  on("state", s => {
    s.cal = s.cal || { day: 0, last: "" };
    s.st = Object.assign({ rounds: 0, wins: 0, won: 0, best: s.best || 0, goals: 0, streak: 0, pl10: 0, bj: 0, cal7: 0, days: [], g: {}, tr: [] }, s.st || {});
  });

  /* ogni partita aggiorna statistiche e trofei */
  const GROUP = { slot5: "slot" };
  on("round", e => {
    if (!S || !S.st) return;
    const st = S.st, g = GROUP[e.game] || e.game, before = toClaim().length;
    st.rounds++; st.g[g] = (st.g[g] || 0) + 1;
    if (e.win > 0) { st.wins++; st.won += e.win; }
    st.best = Math.max(st.best, e.win || 0);
    if (e.game === "rigori") st.goals = Math.max(st.goals, e.goals || 0);
    if (e.game === "hilo") st.streak = Math.max(st.streak, e.streak || 0);
    if (e.game === "plinko" && e.win >= e.stake * 10) st.pl10++;
    if (e.game === "blackjack" && e.result === "bj") st.bj++;
    const d = today(); if (!st.days.includes(d)) { st.days.push(d); if (st.days.length > 400) st.days.shift(); }
    save();
    if (toClaim().length > before) { toast("Nuovo trofeo sbloccato!"); sfx("star"); renderRow(); }
  });

  /* ---------------- calendario ---------------- */
  const calState = () => {
    const c = S.cal;
    if (c.last === today()) return { claimed: true, day: c.day };          // day = prossimo giorno (già ritirato oggi)
    const streak = c.last === yesterday() ? c.day % 7 : 0;                   // saltato un giorno: si riparte
    return { claimed: false, day: streak };
  };
  function renderCal() {
    const cs = calState(), cur = cs.claimed ? (cs.day + 6) % 7 : cs.day;
    const tiles = CAL.map((c, i) => {
      const past = cs.claimed ? i <= cur : i < cur, now = !cs.claimed && i === cur;
      return `<div class="cal-d ${past ? "past" : ""} ${now ? "now" : ""} ${i === 6 ? "big" : ""}">
        <small>Giorno ${i + 1}</small><img src="assets/3d/icons/${i === 6 ? "chest" : "gift"}.webp" alt="">
        <b>${fmt(c)}${i === 6 ? " + ★" : ""}</b>${past ? `<i class="cal-ok">✓</i>` : ""}</div>`;
    }).join("");
    $("calBox").innerHTML = `<h3 class="cal-h">Calendario di Ippo</h3>
      <p class="cal-p">Entra ogni giorno: il premio cresce fino al 7° giorno. Se salti un giorno si riparte dal primo.</p>
      <div class="cal-grid">${tiles}</div>
      ${cs.claimed ? `<button class="btn-dark cta" id="calOk">TORNA DOMANI</button>` : `<button class="btn3d cta" id="calOk">RITIRA ${fmt(CAL[cur])}</button>`}`;
    $("calOk").onclick = () => cs.claimed ? $("calPop").classList.remove("show") : claimCal();
  }
  function claimCal() {
    const cs = calState(); if (cs.claimed) return;
    const i = cs.day, btn = $("calOk");
    S.cal = { day: (i + 1) % 7, last: today() };
    if (i === 6) { S.stars = (S.stars || 0) + 1; S.st.cal7++; }
    addCoins(CAL[i]); coinBurst(btn, 12); haptic("success");
    renderCal(); renderRow(); emit("lobby");
    setTimeout(() => $("calPop").classList.remove("show"), 900);
  }
  function openCal() { renderCal(); $("calPop").classList.add("show"); }

  /* ---------------- trofei e record ---------------- */
  function renderTrofei() {
    const st = S.st, fav = Object.entries(st.g).sort((a, b) => b[1] - a[1])[0];
    const favName = fav ? ({ slot: "Slot", roulette: "Roulette", blackjack: "Blackjack", rigori: "Rigori di Ippo", hilo: "Alta o bassa", gratta: "Gratta di Ippo", plinko: "Plinko" }[fav[0]] || fav[0]) : "—";
    const got = TROPHIES.filter(tr => S.st.tr.includes(tr.id)).length;
    const list = TROPHIES.map(tr => {
      const v = Math.min(tr.v(S), tr.n), ok = v >= tr.n, claimed = S.st.tr.includes(tr.id);
      return `<div class="tro ${claimed ? "claimed" : ok ? "ready" : ""}">
        <img src="assets/3d/icons/medal.webp" alt="">
        <div class="tro-i"><b>${tr.t}</b><small>${tr.d}</small>${ok ? "" : `<div class="mbar"><i style="width:${v / tr.n * 100}%"></i></div>`}</div>
        ${claimed ? `<span class="mok">Preso</span>` : ok ? `<button class="btn3d tro-c" data-id="${tr.id}">+${fmt(tr.c)}</button>` : `<span class="tro-n">${fmt(v)}/${fmt(tr.n)}</span>`}
      </div>`;
    }).join("");
    $("trofeiBox").innerHTML = `
      <div class="rec-grid">
        <div><small>Partite giocate</small><b>${fmt(st.rounds)}</b></div>
        <div><small>Vincita più alta</small><b>${fmt(st.best)}</b></div>
        <div><small>Monete vinte in tutto</small><b>${fmt(st.won)}</b></div>
        <div><small>Giorni di gioco</small><b>${fmt(st.days.length)}</b></div>
        <div><small>Serie ai rigori</small><b>${st.goals}</b></div>
        <div><small>Gioco preferito</small><b class="rec-s">${favName}</b></div>
      </div>
      <button class="btn3d share-b" id="shareBtn">SFIDA UN AMICO</button>
      <h3 class="tro-h">Trofei <span>${got}/${TROPHIES.length}</span></h3>${list}`;
    $("shareBtn").onclick = () => share(st.best > 0 ? `La mia vincita più alta su BetpassionFun è di ${fmt(st.best)} monete. Riesci a fare di meglio?` : null);
    document.querySelectorAll(".tro-c").forEach(b => b.onclick = () => {
      const tr = TROPHIES.find(x => x.id === b.dataset.id); if (!tr || S.st.tr.includes(tr.id) || !done(tr)) return;
      S.st.tr.push(tr.id); addCoins(tr.c); coinBurst(b, 10); sfx("star"); haptic("success");
      renderTrofei(); renderRow();
    });
  }

  /* ---------------- Sfida un amico ---------------- */
  function share(text) {
    const uid = (tg && tg.initDataUnsafe && tg.initDataUnsafe.user && tg.initDataUnsafe.user.id) || "";
    const url = `https://t.me/${BOT}${uid ? `?start=amico_${uid}` : ""}`;
    const msg = (text || "Gioca con me a BetpassionFun: slot, rigori e gratta e vinci con monete for fun!") +
      " Monete virtuali senza valore, solo per divertirsi. 18+";
    const link = `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(msg)}`;
    try { if (tg && tg.openTelegramLink) { tg.openTelegramLink(link); return; } } catch (e) {}
    window.open(link, "_blank");
  }
  window.shareWin = share;

  /* ---------------- riga in home ---------------- */
  function renderRow() {
    const row = $("xtraRow"); if (!row || !S) return;
    const cs = calState(), tc = toClaim().length;
    row.innerHTML = `
      <button class="xr" id="xrCal"><img src="assets/3d/icons/gift.webp" alt=""><span><b>Calendario</b><small>${cs.claimed ? "Torna domani" : `Giorno ${cs.day + 1}: ${fmt(CAL[cs.day])}`}</small></span>${cs.claimed ? "" : `<i class="badge">1</i>`}</button>
      <button class="xr" id="xrTro"><img src="assets/3d/icons/medal.webp" alt=""><span><b>Trofei</b><small>${S.st.tr.length}/${TROPHIES.length} trofei</small></span>${tc ? `<i class="badge">${tc}</i>` : ""}</button>`;
    $("xrCal").onclick = () => { tap(); openCal(); };
    $("xrTro").onclick = () => { tap(); go("trofei"); };
  }

  GAMES.trofei = { name: "Trofei e record" };
  on("screen", id => { if (id === "trofei") renderTrofei(); });
  on("lobby", renderRow);

  on("init", () => {
    $("hub").insertAdjacentHTML("afterend", `<div id="xtraRow"></div>`);
    document.querySelector(".app").insertAdjacentHTML("beforeend", `<section class="screen" id="trofei"><div id="trofeiBox"></div></section>`);
    document.body.insertAdjacentHTML("beforeend", `<div class="cal-pop" id="calPop"><div class="cal-card" id="calBox"></div></div>`);
    $("calPop").onclick = e => { if (e.target.id === "calPop") $("calPop").classList.remove("show"); };
    /* condividi dalla schermata di grande vincita */
    $("bigwin").insertAdjacentHTML("beforeend", `<button class="btn-dark bw-share" id="bwShare">CONDIVIDI</button>`);
    $("bwShare").onclick = e => { e.stopPropagation(); share(`Ho appena vinto ${$("bigwinAmt").textContent.replace("+", "")} monete su BetpassionFun! Riesci a battermi?`); };
    renderRow();
    /* il calendario si apre da solo la prima volta del giorno */
    setTimeout(() => { if (S && !calState().claimed && current === "lobby") openCal(); }, 1200);

    const st = document.createElement("style");
    st.textContent = `
      #xtraRow { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-top: 8px; }
      .xr { position: relative; display: flex; align-items: center; gap: 8px; padding: 7px 10px; border-radius: 14px; border: 1px solid rgba(255,255,255,.08);
        background: linear-gradient(180deg, #262626, #1A1A1A); color: #FFFFFF; text-align: left; font: inherit; cursor: pointer; min-width: 0; }
      .xr img { width: 34px; height: 34px; flex: none; }
      .xr span { display: flex; flex-direction: column; min-width: 0; }
      .xr b { font-family: var(--f-display); font-weight: 800; font-style: italic; font-size: 15px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
      .xr small { font-size: 10.5px; color: #989898; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
      .xr .badge { position: absolute; top: -6px; right: -4px; min-width: 20px; height: 20px; padding: 0 5px; border-radius: 10px; background: #D32F2F; color: #FFFFFF;
        font-style: normal; font-weight: 800; font-size: 12px; display: grid; place-items: center; }
      .cal-pop { position: fixed; inset: 0; z-index: 80; display: none; align-items: center; justify-content: center; padding: 16px; background: rgba(0,0,0,.72); }
      .cal-pop.show { display: flex; animation: fadein .2s ease-out; }
      .cal-card { width: min(100%, 380px); max-height: calc(100vh - 32px); overflow: auto; padding: 16px 14px 14px; border-radius: 22px;
        background: radial-gradient(circle at 50% 0, #2E5E2A, #1A1A1A 70%); border: 2px solid #F7D46B; box-shadow: 0 16px 40px rgba(0,0,0,.6); text-align: center; }
      .cal-h { margin: 0; font-family: var(--f-display); font-style: italic; font-weight: 900; font-size: 26px; color: #FFFFFF; }
      .cal-p { margin: 4px 0 10px; font-size: 12px; color: #C8C8C8; }
      .cal-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; }
      .cal-d { position: relative; padding: 6px 2px 7px; border-radius: 12px; background: rgba(255,255,255,.06); border: 1px solid rgba(255,255,255,.1); display: flex; flex-direction: column; align-items: center; gap: 2px; }
      .cal-d small { font-size: 9.5px; color: #989898; }
      .cal-d img { width: 34px; height: 34px; }
      .cal-d b { font-family: var(--f-display); font-weight: 800; font-size: 13px; color: #FFFFFF; }
      .cal-d.big { grid-column: span 2; }
      .cal-d.big img { width: 46px; height: 46px; }
      .cal-d.now { background: rgba(80,174,58,.25); border-color: #50AE3A; box-shadow: 0 0 14px rgba(80,174,58,.5); }
      .cal-d.past { opacity: .55; }
      .cal-ok { position: absolute; top: 4px; right: 6px; font-style: normal; font-weight: 900; color: #50AE3A; }
      .cal-card .cta { margin-top: 12px; }
      .rec-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; margin-top: 4px; }
      .rec-grid div { padding: 8px 6px; border-radius: 12px; background: #222222; text-align: center; display: flex; flex-direction: column; gap: 2px; min-width: 0; }
      .rec-grid small { font-size: 10px; color: #989898; }
      .rec-grid b { font-family: var(--f-display); font-weight: 900; font-style: italic; font-size: 19px; color: #FFFFFF; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
      .rec-grid b.rec-s { font-size: 14px; }
      .share-b { width: 100%; height: 46px; margin-top: 10px; font-size: 20px; }
      .tro-h { margin: 14px 0 6px; font-family: var(--f-display); font-style: italic; font-weight: 900; font-size: 21px; color: #FFFFFF; }
      .tro-h span { font-size: 14px; color: #989898; font-style: normal; }
      .tro { display: flex; align-items: center; gap: 10px; padding: 8px 10px; margin-bottom: 6px; border-radius: 14px; background: #222222; border: 1px solid rgba(255,255,255,.06); }
      .tro img { width: 34px; height: 34px; flex: none; filter: grayscale(1) brightness(.6); }
      .tro.ready img, .tro.claimed img { filter: none; }
      .tro.ready { border-color: #50AE3A; background: rgba(80,174,58,.14); }
      .tro-i { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
      .tro-i b { font-size: 14px; color: #FFFFFF; } .tro-i small { font-size: 11px; color: #989898; }
      .tro-i .mbar { height: 6px; border-radius: 4px; background: rgba(255,255,255,.1); overflow: hidden; margin-top: 3px; }
      .tro-i .mbar i { display: block; height: 100%; background: var(--green-gloss); }
      .tro-n { font-size: 11px; color: #989898; white-space: nowrap; }
      .tro-c { height: 32px; padding: 0 10px; font-size: 15px; flex: none; }
      .tro .mok { font-size: 12px; color: #50AE3A; font-weight: 700; }
      .bw-share { margin-top: 12px; height: 40px; padding: 0 18px; font-size: 16px; position: relative; z-index: 2; }
    `;
    document.head.appendChild(st);
  });
})();
