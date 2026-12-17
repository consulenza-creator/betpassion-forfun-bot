/* =========================================================
   PROGRESSI: livelli, missioni del giorno, forziere, Ruota di Ippo,
   Viaggio di Ippo (mappa a tappe) e Armadio (accessori)
   ========================================================= */
(() => {
  /* ---------------- configurazione ---------------- */
  const XP_NEED = L => 400 + 250 * (L - 1);            // XP per passare dal livello L al successivo
  const LEVEL_REWARD = L => 100 + 50 * L;               // monete in regalo al nuovo livello
  window.GAME_LEVEL = { rigori: 2, hilo: 3, gratta: 4, plinko: 5 };   // livello che sblocca i giochi
  const MISSION_COINS = 100, MISSION_XP = 150;

  const ITEMS = {
    cap:    { slot: "head", name: "Berretto Betpassion", price: 800 },
    santa:  { slot: "head", name: "Cappello di Natale", price: 1200 },
    tophat: { slot: "head", name: "Cilindro", from: "Milano" },
    laurel: { slot: "head", name: "Corona d'alloro", from: "Roma" },
    crown:  { slot: "head", name: "Corona", from: "Cagliari" },
    round:  { slot: "eyes", name: "Occhiali tondi", price: 600 },
    sun:    { slot: "eyes", name: "Occhiali da sole", from: "Palermo" },
    party:  { slot: "eyes", name: "Occhiali da festa", from: "forziere o Ruota" },
    scarf:  { slot: "neck", name: "Sciarpa Betpassion", price: 700 },
    bow:    { slot: "neck", name: "Papillon", from: "Bologna" },
    medal:  { slot: "neck", name: "Medaglia d'argento", from: "Genova" },
  };
  const GIFT_POOL = ["party", "round", "scarf", "cap", "santa"];

  const TAPPE = [
    { city: "Malta",    need: 0,  reward: {} },
    { city: "Catania",  need: 2,  reward: { coins: 500 } },
    { city: "Palermo",  need: 4,  reward: { item: "sun" } },
    { city: "Napoli",   need: 7,  reward: { coins: 1000 } },
    { city: "Roma",     need: 10, reward: { item: "laurel", unlock: "s_gladiatore" } },
    { city: "Firenze",  need: 13, reward: { coins: 1500 } },
    { city: "Bologna",  need: 16, reward: { item: "bow" } },
    { city: "Venezia",  need: 20, reward: { coins: 2000 } },
    { city: "Milano",   need: 24, reward: { item: "tophat" } },
    { city: "Torino",   need: 28, reward: { coins: 2500 } },
    { city: "Genova",   need: 32, reward: { item: "medal" } },
    { city: "Cagliari", need: 36, reward: { item: "crown", coins: 5000 } },
  ];

  const WHEEL = [   // premio, peso
    { label: "100", coins: 100, w: 25 }, { label: "XP", xp: 300, w: 10 }, { label: "250", coins: 250, w: 25 }, { label: "★", star: 1, w: 6 },
    { label: "500", coins: 500, w: 18 }, { label: "🎁", item: true, w: 4 }, { label: "1000", coins: 1000, w: 10 }, { label: "2500", coins: 2500, w: 2 },
  ];

  /* missioni: progresso dagli eventi "bet", "round", "wheel" */
  const slotGame = e => e.game === "slot" || e.game === "slot5" || e.game === "s_gladiatore";
  const MISSIONS = [
    { id: "slot_spins",  n: [15, 20, 30], t: n => `Fai ${n} giri alle slot`, round: e => slotGame(e) && !e.free ? 1 : 0 },
    { id: "stadium",     n: [10, 15], t: n => `Fai ${n} giri a Ippo Stadium`, ok: () => S.owned.s_stadium, round: e => e.id === "s_stadium" && !e.free ? 1 : 0 },
    { id: "natale",      n: [10, 15], t: n => `Fai ${n} giri a Natale con Ippo`, ok: () => S.owned.s_natale && natalOpen(), round: e => e.id === "s_natale" && !e.free ? 1 : 0 },
    { id: "gladiatore",  n: [10, 15], t: n => `Fai ${n} giri a Ippo Gladiatore`, ok: () => S.owned.s_gladiatore, round: e => e.id === "s_gladiatore" && !e.free ? 1 : 0 },
    { id: "slot_wins",   n: [5, 8], t: n => `Vinci ${n} volte alle slot`, round: e => slotGame(e) && e.win > 0 ? 1 : 0 },
    { id: "rou_rounds",  n: [3, 5], t: n => `Gioca ${n} giri di roulette`, round: e => e.game === "roulette" ? 1 : 0 },
    { id: "rou_straight",n: [2, 3], t: n => `Punta su un numero secco in ${n} giri di roulette`, round: e => e.game === "roulette" && e.straight > 0 ? 1 : 0 },
    { id: "rou_wins",    n: [2, 3], t: n => `Vinci ${n} giri di roulette`, round: e => e.game === "roulette" && e.win > 0 ? 1 : 0 },
    { id: "bj_wins",     n: [2, 3], t: n => `Vinci ${n} mani a blackjack`, ok: () => S.owned.blackjack, round: e => e.game === "blackjack" && (e.result === "win" || e.result === "bj") ? 1 : 0 },
    { id: "bet_total",   n: [1000, 2000], t: n => `Punta in totale ${fmt(n)} monete`, bet: e => e.amount },
    { id: "win_total",   n: [1000, 1500], t: n => `Vinci in totale ${fmt(n)} monete`, round: e => e.win || 0 },
    { id: "rigori",      n: [4, 6], t: n => `Segna ${n} rigori`, ok: () => levelOk("rigori"), round: e => e.game === "rigori" ? e.goals || 0 : 0 },
    { id: "hilo",        n: [3, 4], t: n => `Indovina ${n} carte di fila a Più o meno`, ok: () => levelOk("hilo"), max: true, round: e => e.game === "hilo" ? e.streak || 0 : 0 },
    { id: "gratta",      n: [3, 5], t: n => `Gratta ${n} biglietti`, ok: () => levelOk("gratta"), round: e => e.game === "gratta" ? 1 : 0 },
    { id: "plinko",      n: [10, 15], t: n => `Lancia ${n} palline a Plinko`, ok: () => levelOk("plinko"), round: e => e.game === "plinko" ? 1 : 0 },
    { id: "ruota",       n: [1], t: () => `Gira la Ruota di Ippo`, wheel: () => 1 },
  ];

  window.levelOk = id => !GAME_LEVEL[id] || (S && S.level >= GAME_LEVEL[id]);
  const pick = arr => arr[rnd(arr.length)];

  /* ---------------- stato ---------------- */
  on("state", s => {
    if (typeof s.xp !== "number") { s.xp = (s.played || 0) * 25; s.level = 1; }
    if (!s.level) s.level = 1;
    while (s.xp >= XP_NEED(s.level)) { s.xp -= XP_NEED(s.level); s.level++; }   // recupero partite passate
    s.stars = s.stars || 0; s.map = s.map || [0]; s.mis = s.mis || null; s.chestDay = s.chestDay || "";
    s.lastWheel = s.lastWheel || ""; s.wr = s.wr || { own: [], eq: {} };
    s.owned.s_gladiatore = !!s.owned.s_gladiatore;
  });

  GAMES.missioni = { name: "Missioni del giorno" };
  GAMES.ruota = { name: "Ruota di Ippo" };
  GAMES.viaggio = { name: "Il viaggio di Ippo" };
  GAMES.armadio = { name: "Armadio di Ippo" };

  /* ---------------- XP e livelli ---------------- */
  function addXP(n) {
    S.xp += Math.round(n);
    let up = false;
    while (S.xp >= XP_NEED(S.level)) { S.xp -= XP_NEED(S.level); S.level++; up = true; showLevelUp(S.level); }
    save(); renderLevelBar();
    return up;
  }
  window.addXP = addXP;
  function showLevelUp(L) {
    const coins = LEVEL_REWARD(L);
    S.coins += coins; save(); renderCoins(true);
    const unlocked = Object.entries(GAME_LEVEL).filter(([, lv]) => lv === L).map(([g]) => (GAMES[g] || {}).name);
    const el = $("levelup");
    el.querySelector(".lv").textContent = L;
    el.querySelector(".rw").innerHTML = `+${fmt(coins)} monete` + (unlocked.length ? `<br><b>Sbloccato: ${unlocked.join(", ")}</b>` : "");
    setTimeout(() => { el.classList.add("show"); sfx("levelup"); haptic("success"); }, 400);
  }
  function renderLevelBar() {
    const b = $("lvbar"); if (!b || !S) return;
    const need = XP_NEED(S.level);
    b.querySelector(".lvn").textContent = S.level;
    b.querySelector(".fill").style.width = Math.min(100, S.xp / need * 100) + "%";
    b.querySelector(".xpt").textContent = `${fmt(S.xp)} / ${fmt(need)} XP`;
  }

  /* ---------------- missioni ---------------- */
  function ensureMissions() {
    if (S.mis && S.mis.date === today()) return;
    const avail = MISSIONS.filter(m => !m.ok || m.ok());
    const chosen = [];
    while (chosen.length < 3 && avail.length) { const k = rnd(avail.length); chosen.push(avail.splice(k, 1)[0]); }
    S.mis = { date: today(), list: chosen.map(m => ({ id: m.id, n: pick(m.n), p: 0, c: false })) };
    save();
  }
  const misDef = id => MISSIONS.find(m => m.id === id);
  function progress(kind, e) {
    if (!S || !S.mis) return;
    ensureMissions();
    let changed = false;
    S.mis.list.forEach(m => {
      const d = misDef(m.id); if (!d || !d[kind] || m.p >= m.n) return;
      const v = d[kind](e) || 0; if (!v) return;
      m.p = d.max ? Math.max(m.p, Math.min(v, m.n)) : Math.min(m.n, m.p + v); changed = true;
      if (m.p >= m.n) { toast(`Missione completata: ${d.t(m.n)}`); sfx("star"); }
    });
    if (changed) { save(); renderHub(); }
  }
  const starsToday = () => S.mis ? S.mis.list.filter(m => m.c).length : 0;
  const claimable = () => S.mis ? S.mis.list.filter(m => m.p >= m.n && !m.c).length : 0;

  on("bet", e => { addXP(e.amount); progress("bet", e); });
  on("round", e => progress("round", e));
  on("wheel", e => progress("wheel", e));

  function renderMissions() {
    ensureMissions();
    const list = S.mis.list.map((m, i) => {
      const d = misDef(m.id), done = m.p >= m.n, pct = Math.min(100, m.p / m.n * 100);
      return `<div class="mis ${m.c ? "claimed" : done ? "done" : ""}">
        <div class="mstar">${m.c ? "★" : "☆"}</div>
        <div class="minfo"><div class="mt">${d.t(m.n)}</div><div class="mbar"><i style="width:${pct}%"></i></div><div class="mp">${fmt(Math.min(m.p, m.n))} / ${fmt(m.n)}</div></div>
        ${m.c ? `<span class="mok">Fatta</span>` : done ? `<button class="btn3d mclaim" data-i="${i}">RITIRA</button>` : `<span class="mrw">+${MISSION_COINS} ${use("i-coin")}</span>`}
      </div>`;
    }).join("");
    const st = starsToday(), open = st >= 3 && S.chestDay !== today(), opened = S.chestDay === today();
    $("misList").innerHTML = list + `
      <div class="chest-box ${open ? "ready" : ""}">
        <div class="chest-art">${CHEST_SVG}</div>
        <div class="cinfo"><b>Forziere del giorno</b><span>${opened ? "Già aperto: torna domani per nuove missioni" : `Completa le 3 missioni per aprirlo (${st}/3 ★)`}</span></div>
        ${open ? `<button class="btn3d" id="openChest">APRI</button>` : ""}
      </div>
      <p class="mis-note">Ogni missione vale 1 stella, ${MISSION_COINS} monete e ${MISSION_XP} XP. Le stelle servono per avanzare nel Viaggio di Ippo. Nuove missioni ogni giorno a mezzanotte.</p>`;
    $("misList").querySelectorAll(".mclaim").forEach(b => b.onclick = e => {
      const m = S.mis.list[+b.dataset.i]; if (m.c) return;
      m.c = true; S.stars++; addCoins(MISSION_COINS); addXP(MISSION_XP); coinBurst(e.target, 8); sfx("star"); haptic("success");
      save(); renderMissions(); renderHub();
    });
    const oc = $("openChest"); if (oc) oc.onclick = () => openChest();
  }
  function openChest() {
    S.chestDay = today();
    const coins = 400 + rnd(12) * 100;
    let item = null;
    if (rnd(100) < 30) { const free = GIFT_POOL.filter(k => !S.wr.own.includes(k)); if (free.length) { item = pick(free); S.wr.own.push(item); } }
    S.coins += coins; save(); renderCoins(true);
    showReward("Forziere aperto!", `+${fmt(coins)} monete` + (item ? `<br>e un accessorio: <b>${ITEMS[item].name}</b>` : ""), CHEST_OPEN_SVG, "chest");
    renderMissions(); renderHub();
  }

  /* ---------------- ruota di Ippo ---------------- */
  let wheelAngle = 0, wheelSpinning = false;
  function drawWheel(ctxAngle) {
    const cv = $("ippoWheel"); if (!cv) return;
    const x = cv.getContext("2d"), s = cv.width, R = s / 2, n = WHEEL.length, st = Math.PI * 2 / n;
    x.clearRect(0, 0, s, s); x.save(); x.translate(R, R);
    x.beginPath(); x.arc(0, 0, R * .98, 0, Math.PI * 2);
    const rim = x.createLinearGradient(-R, -R, R, R); rim.addColorStop(0, "#FFFFFF"); rim.addColorStop(.5, "#828282"); rim.addColorStop(1, "#FFFFFF");
    x.fillStyle = rim; x.fill();
    x.rotate(ctxAngle);
    WHEEL.forEach((w, k) => {
      const a0 = k * st - Math.PI / 2 - st / 2;
      x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, R * .9, a0, a0 + st); x.closePath();
      x.fillStyle = k % 2 ? "#1A1A1A" : (w.coins >= 1000 ? "#3A903D" : "#50AE3A"); x.fill();
      x.strokeStyle = "#FFFFFF"; x.lineWidth = R * .012; x.stroke();
      x.save(); x.rotate(k * st); x.fillStyle = "#FFFFFF"; x.textAlign = "center"; x.textBaseline = "middle";
      x.font = `900 italic ${R * (w.label.length > 3 ? .12 : .15)}px "Barlow Condensed", sans-serif`;
      const tot = ((ctxAngle + k * st) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
      if (tot > Math.PI / 2 && tot < Math.PI * 1.5) { x.translate(0, -R * .62); x.rotate(Math.PI); x.fillText(w.label, 0, 0); }
      else x.fillText(w.label, 0, -R * .62);
      x.restore();
    });
    for (let k = 0; k < n; k++) { const a = k * st - Math.PI / 2 - st / 2; x.beginPath(); x.arc(Math.cos(a) * R * .94, Math.sin(a) * R * .94, R * .025, 0, Math.PI * 2); x.fillStyle = "#FFFFFF"; x.fill(); }
    x.restore();
    x.save(); x.translate(R, R);
    x.beginPath(); x.arc(0, 0, R * .2, 0, Math.PI * 2); x.fillStyle = "#1A1A1A"; x.fill(); x.lineWidth = R * .03; x.strokeStyle = "#989898"; x.stroke();
    x.restore();
  }
  function renderRuota() {
    drawWheel(wheelAngle);
    const can = S.lastWheel !== today();
    $("wheelBtn").disabled = !can || wheelSpinning;
    $("wheelBtn").textContent = can ? "GIRA GRATIS" : "TORNA DOMANI";
    $("wheelInfo").textContent = can ? "Un giro gratis ogni giorno: monete, XP, stelle o un accessorio." : "Hai già girato oggi. La ruota si ricarica a mezzanotte.";
  }
  function spinIppoWheel() {
    if (wheelSpinning || S.lastWheel === today()) return;
    wheelSpinning = true; S.lastWheel = today(); save(); $("wheelBtn").disabled = true;
    const tot = WHEEL.reduce((a, w) => a + w.w, 0); let r = rnd(tot), k = 0;
    for (; k < WHEEL.length; k++) { if (r < WHEEL[k].w) break; r -= WHEEL[k].w; }
    const st = Math.PI * 2 / WHEEL.length;
    const target = -k * st, cur = wheelAngle % (Math.PI * 2);
    const end = wheelAngle + Math.PI * 2 * 6 + ((target - cur) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
    const start = wheelAngle, t0 = performance.now(), T = 4200; let lastSeg = -1;
    const frame = now => {
      const t = Math.min(1, (now - t0) / T), e = 1 - Math.pow(1 - t, 4);
      wheelAngle = start + (end - start) * e; drawWheel(wheelAngle);
      const seg = Math.floor(((wheelAngle + st / 2) / st)); if (seg !== lastSeg) { lastSeg = seg; sfx("wheeltick"); }
      if (t < 1) return requestAnimationFrame(frame);
      wheelSpinning = false;
      const w = WHEEL[k]; let txt = "";
      if (w.coins) { S.coins += w.coins; txt = `+${fmt(w.coins)} monete`; }
      if (w.xp) { addXP(w.xp); txt = `+${w.xp} XP`; }
      if (w.star) { S.stars += 1; txt = "+1 stella per il Viaggio di Ippo"; }
      if (w.item) {
        const free = GIFT_POOL.filter(i => !S.wr.own.includes(i));
        if (free.length) { const it = pick(free); S.wr.own.push(it); txt = `Un accessorio: ${ITEMS[it].name}`; } else { S.coins += 1500; txt = "+1.500 monete"; }
      }
      save(); renderCoins(true); emit("wheel", {});
      showReward("Ruota di Ippo", txt, null, "win");
      renderRuota(); renderHub();
    };
    requestAnimationFrame(frame);
  }

  /* ---------------- viaggio di Ippo ---------------- */
  function renderViaggio() {
    const H = 120, W = Math.min(360, ($("mapBox").clientWidth || 360)), n = TAPPE.length, last = Math.max(...S.map);
    const amp = Math.min(110, W / 2 - 60);
    const pos = i => ({ x: W / 2 + Math.sin(i * 1.15) * amp, y: (n - 1 - i) * H + 70 });
    let path = ""; TAPPE.forEach((t, i) => { const p = pos(i); path += (i ? " L" : "M") + p.x + " " + p.y; });
    let nodes = "";
    TAPPE.forEach((t, i) => {
      const p = pos(i), claimed = S.map.includes(i), reach = S.stars >= t.need, next = !claimed && reach;
      const rw = t.reward.unlock ? "Slot Gladiatore" : t.reward.item ? ITEMS[t.reward.item].name : t.reward.coins ? `${fmt(t.reward.coins)} monete` : "Partenza";
      nodes += `<div class="tappa ${claimed ? "ok" : next ? "next" : "lock"}" style="left:${p.x}px;top:${p.y}px">
        <div class="dot">${claimed ? "✓" : next ? "!" : t.need + "★"}</div>
        <div class="lbl ${p.x > W / 2 ? "l" : "r"}"><b>${t.city}</b><span>${rw}${t.reward.item && t.reward.coins ? " + " + fmt(t.reward.coins) : ""}</span>
        ${next ? `<button class="btn3d tclaim" data-i="${i}">RITIRA</button>` : ""}</div>
        ${i === last ? `<img class="marker" src="assets/ippo-head.webp" alt="Ippo">` : ""}
      </div>`;
    });
    $("mapBox").innerHTML = `<div class="map-head"><span>Le tue stelle</span><b>★ ${S.stars}</b></div>
      <div class="map" style="height:${n * H + 40}px"><svg width="${W}" height="${n * H + 40}"><path d="${path}" class="road"/><path d="${path}" class="road-dash"/></svg>${nodes}</div>
      <p class="mis-note">Le stelle si guadagnano con le missioni del giorno e con la Ruota di Ippo. Ogni città raggiunta ti regala monete, accessori o una slot nuova.</p>`;
    $("mapBox").querySelectorAll(".tclaim").forEach(b => b.onclick = () => {
      const i = +b.dataset.i, t = TAPPE[i]; if (S.map.includes(i)) return;
      S.map.push(i); let txt = [];
      if (t.reward.coins) { S.coins += t.reward.coins; txt.push(`+${fmt(t.reward.coins)} monete`); }
      if (t.reward.item && !S.wr.own.includes(t.reward.item)) { S.wr.own.push(t.reward.item); txt.push(`Accessorio: ${ITEMS[t.reward.item].name}`); }
      if (t.reward.unlock) { S.owned[t.reward.unlock] = true; txt.push("Slot sbloccata: Ippo Gladiatore"); }
      save(); renderCoins(true);
      showReward(`Benvenuto a ${t.city}!`, txt.join("<br>"), null, "unlock");
      renderViaggio(); renderHub();
    });
    setTimeout(() => { const m = document.querySelector(".tappa .marker"); if (m) m.scrollIntoView({ block: "center" }); }, 50);
  }

  /* ---------------- armadio ---------------- */
  let wrTab = "head";
  function ippoDressed(cls = "") {
    const eq = (S && S.wr.eq) || {};
    return `<div class="ippo-dress ${cls}"><img src="assets/ippo-p1.webp" alt="Ippo">${["neck", "eyes", "head"].map(sl => eq[sl] ? `<div class="acc acc-${sl} acc-${eq[sl]}">${ACC[eq[sl]]}</div>` : "").join("")}</div>`;
  }
  window.ippoDressed = ippoDressed;
  function renderArmadio() {
    const tabs = { head: "Testa", eyes: "Occhi", neck: "Collo" };
    const items = Object.entries(ITEMS).filter(([, it]) => it.slot === wrTab);
    $("wrBox").innerHTML = `<div class="wr-stage">${ippoDressed("big")}</div>
      <div class="wr-tabs">${Object.entries(tabs).map(([k, v]) => `<button class="${k === wrTab ? "on" : ""}" data-t="${k}">${v}</button>`).join("")}</div>
      <div class="wr-grid">${items.map(([k, it]) => {
        const own = S.wr.own.includes(k), on = S.wr.eq[it.slot] === k;
        const act = on ? `<button class="btn-dark wa" data-off="${k}">TOGLI</button>` : own ? `<button class="btn3d wa" data-on="${k}">INDOSSA</button>`
          : it.price ? `<button class="${available() >= it.price ? "btn3d" : "btn-dark"} wa" data-buy="${k}">${use("i-coin")}${fmt(it.price)}</button>` : `<span class="wfrom">Si trova: ${it.from}</span>`;
        return `<div class="witem ${on ? "on" : ""} ${own ? "" : "locked"}"><div class="wprev">${ACC[k]}</div><div class="wname">${it.name}</div>${act}</div>`;
      }).join("")}</div>`;
    $("wrBox").querySelectorAll("[data-t]").forEach(b => b.onclick = () => { wrTab = b.dataset.t; tap(); renderArmadio(); });
    $("wrBox").querySelectorAll("[data-on]").forEach(b => b.onclick = () => { const k = b.dataset.on; S.wr.eq[ITEMS[k].slot] = k; save(); sfx("unlock"); renderArmadio(); });
    $("wrBox").querySelectorAll("[data-off]").forEach(b => b.onclick = () => { const k = b.dataset.off; delete S.wr.eq[ITEMS[k].slot]; save(); tap(); renderArmadio(); });
    $("wrBox").querySelectorAll("[data-buy]").forEach(b => b.onclick = () => {
      const k = b.dataset.buy, it = ITEMS[k];
      if (available() < it.price) { toast(`Ti mancano ${fmt(it.price - available())} monete`); haptic("error"); return; }
      S.wr.own.push(k); S.wr.eq[it.slot] = k; addCoins(-it.price); sfx("unlock"); toast(`${it.name}: indossato!`); renderArmadio();
    });
  }

  /* ---------------- ricompense (finestra) ---------------- */
  function showReward(title, html, art, sound) {
    const el = $("reward");
    el.querySelector(".rt").textContent = title; el.querySelector(".rh").innerHTML = html;
    el.querySelector(".ra").innerHTML = art || `<img src="assets/ippo-p7.webp" alt="">`;
    el.classList.add("show"); sfx(sound || "win"); haptic("success");
  }

  /* ---------------- lobby: barra livello, Ippo vestito, scorciatoie ---------------- */
  function renderHub() {
    const hub = $("hub"); if (!hub || !S) return;
    ensureMissions();
    const cl = claimable(), wheelReady = S.lastWheel !== today(), mapReady = TAPPE.some((t, i) => !S.map.includes(i) && S.stars >= t.need);
    const chestReady = starsToday() >= 3 && S.chestDay !== today();
    hub.innerHTML = `
      <button class="hb" data-s="missioni"><span class="hi">${MIS_ICON}</span><b>Missioni</b><small>${starsToday()}/3 ★</small>${cl || chestReady ? `<i class="badge">${cl || "!"}</i>` : ""}</button>
      <button class="hb" data-s="ruota"><span class="hi">${WHEEL_ICON}</span><b>Ruota</b><small>${wheelReady ? "Gratis oggi" : "Domani"}</small>${wheelReady ? `<i class="badge">1</i>` : ""}</button>
      <button class="hb" data-s="viaggio"><span class="hi">${MAP_ICON}</span><b>Viaggio</b><small>★ ${S.stars}</small>${mapReady ? `<i class="badge">!</i>` : ""}</button>
      <button class="hb" data-s="armadio"><span class="hi">${WARDROBE_ICON}</span><b>Armadio</b><small>${S.wr.own.length} accessori</small></button>`;
    hub.querySelectorAll("[data-s]").forEach(b => b.onclick = () => { tap(); go(b.dataset.s); });
  }
  on("lobby", () => {
    const hero = document.querySelector("#lobby .hero");
    if (hero && !$("lvbar")) {
      const lb = document.createElement("div"); lb.id = "lvbar"; lb.className = "lvbar";
      lb.innerHTML = `<span class="lvb">LIV <b class="lvn">1</b></span><div class="track"><div class="fill"></div></div><span class="xpt"></span>`;
      hero.appendChild(lb);
    }
    const old = document.querySelector("#lobby .hero .ippo, #lobby .hero .ippo-dress");
    if (old) { const t = document.createElement("div"); t.innerHTML = ippoDressed("in-hero"); old.replaceWith(t.firstChild); }
    renderLevelBar(); renderHub();
  });
  on("screen", id => {
    if (id === "missioni") renderMissions();
    if (id === "ruota") renderRuota();
    if (id === "viaggio") renderViaggio();
    if (id === "armadio") renderArmadio();
  });

  /* ---------------- grafica ---------------- */
  const MIS_ICON = `<svg viewBox="0 0 48 48"><rect x="9" y="6" width="30" height="38" rx="4" fill="#FFFFFF"/><rect x="17" y="3" width="14" height="7" rx="2" fill="#989898"/><path d="M15 19l3 3 6-6M15 29l3 3 6-6" stroke="#50AE3A" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/><rect x="27" y="18" width="8" height="3" rx="1.5" fill="#989898"/><rect x="27" y="28" width="8" height="3" rx="1.5" fill="#989898"/><path d="M24 36l1.8 3.6 4 .6-2.9 2.8.7 4-3.6-1.9-3.6 1.9.7-4-2.9-2.8 4-.6z" fill="#50AE3A"/></svg>`;
  const WHEEL_ICON = `<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="20" fill="#FFFFFF"/>${[0,1,2,3,4,5,6,7].map(k => { const a0 = k * Math.PI / 4, a1 = a0 + Math.PI / 4; return `<path d="M24 24L${24 + 18 * Math.cos(a0)} ${24 + 18 * Math.sin(a0)}A18 18 0 0 1 ${24 + 18 * Math.cos(a1)} ${24 + 18 * Math.sin(a1)}z" fill="${k % 2 ? "#1A1A1A" : "#50AE3A"}"/>`; }).join("")}<circle cx="24" cy="24" r="5" fill="#989898"/><path d="M24 1l4 7h-8z" fill="#FFFFFF" stroke="#1A1A1A"/></svg>`;
  const MAP_ICON = `<svg viewBox="0 0 48 48"><path d="M4 10l12-5 16 5 12-5v33l-12 5-16-5-12 5z" fill="#FFFFFF"/><path d="M16 5v33M32 10v33" stroke="#989898" stroke-width="2"/><path d="M10 34c6-2 6-10 14-12s8-8 14-10" stroke="#50AE3A" stroke-width="3" fill="none" stroke-dasharray="4 3" stroke-linecap="round"/><circle cx="38" cy="12" r="4" fill="#C8102E"/></svg>`;
  const WARDROBE_ICON = `<svg viewBox="0 0 48 48"><path d="M24 8a4 4 0 114 4c-2 0-4 1-4 3l18 12c3 2 1 6-2 6H8c-3 0-5-4-2-6l18-12" stroke="#FFFFFF" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M12 30l-2 12h28l-2-12" fill="#50AE3A"/></svg>`;
  const CHEST_SVG = `<svg viewBox="0 0 80 64"><rect x="8" y="26" width="64" height="34" rx="4" fill="#3A903D"/><path d="M8 28c0-14 10-22 32-22s32 8 32 22z" fill="#50AE3A"/><rect x="8" y="24" width="64" height="6" fill="#989898"/><rect x="34" y="20" width="12" height="16" rx="2" fill="#FFFFFF"/><circle cx="40" cy="29" r="2.5" fill="#1A1A1A"/><rect x="18" y="26" width="5" height="34" fill="#989898" opacity=".7"/><rect x="57" y="26" width="5" height="34" fill="#989898" opacity=".7"/></svg>`;
  const CHEST_OPEN_SVG = `<svg viewBox="0 0 120 110" class="chest-open"><circle cx="60" cy="50" r="46" fill="#50AE3A" opacity=".35"/><path d="M20 44l20-34h40l20 34z" fill="#50AE3A"/><rect x="20" y="58" width="80" height="44" rx="5" fill="#3A903D"/><ellipse cx="60" cy="58" rx="40" ry="8" fill="#1A1A1A"/>${[0,1,2,3,4].map(k => `<circle cx="${36 + k * 12}" cy="${52 - (k % 2) * 6}" r="9" fill="#50AE3A" stroke="#FFFFFF" stroke-width="2"/>`).join("")}<rect x="20" y="62" width="80" height="6" fill="#989898"/></svg>`;

  const ACC = {
    cap: `<svg viewBox="0 0 120 70"><path d="M18 52c0-28 18-44 44-44s42 16 42 40z" fill="#50AE3A"/><path d="M62 8c14 0 26 6 34 18" stroke="#3A903D" stroke-width="3" fill="none"/><path d="M14 50c-10 2-14 8-10 12 30 2 60-2 98-10z" fill="#3A903D"/><path d="M62 24c-2-4-8-5-10-1-2 3 2 7 10 12 8-5 12-9 10-12-2-4-8-3-10 1z" fill="#FFFFFF"/><circle cx="62" cy="9" r="4" fill="#3A903D"/></svg>`,
    santa: `<svg viewBox="0 0 120 90"><path d="M14 70C20 34 44 10 76 8c20 0 30 14 34 36-10-8-20-10-26-4C70 56 50 64 14 70z" fill="#C8102E"/><circle cx="108" cy="48" r="10" fill="#FFFFFF"/><rect x="6" y="62" width="100" height="20" rx="10" fill="#FFFFFF"/></svg>`,
    tophat: `<svg viewBox="0 0 120 100"><ellipse cx="60" cy="86" rx="56" ry="10" fill="#1A1A1A"/><rect x="26" y="10" width="68" height="76" rx="6" fill="#1A1A1A"/><rect x="26" y="62" width="68" height="12" fill="#50AE3A"/><rect x="34" y="14" width="8" height="44" rx="4" fill="#FFFFFF" opacity=".15"/></svg>`,
    laurel: `<svg viewBox="0 0 120 60">${[0,1,2,3,4,5].map(k => `<ellipse cx="${18 + k * 8}" cy="${44 - k * 5}" rx="9" ry="4.5" transform="rotate(${-40 + k * 8} ${18 + k * 8} ${44 - k * 5})" fill="${k % 2 ? "#3A903D" : "#50AE3A"}"/><ellipse cx="${102 - k * 8}" cy="${44 - k * 5}" rx="9" ry="4.5" transform="rotate(${40 - k * 8} ${102 - k * 8} ${44 - k * 5})" fill="${k % 2 ? "#3A903D" : "#50AE3A"}"/>`).join("")}<path d="M14 50C30 16 90 16 106 50" stroke="#3A903D" stroke-width="3" fill="none"/></svg>`,
    crown: `<svg viewBox="0 0 120 80"><defs><linearGradient id="cr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".5" stop-color="#989898"/><stop offset="1" stop-color="#FFFFFF"/></linearGradient></defs><path d="M12 70L6 18l28 24 26-34 26 34 28-24-6 52z" fill="url(#cr)" stroke="#828282" stroke-width="2"/><rect x="12" y="62" width="96" height="12" rx="3" fill="#828282"/><circle cx="60" cy="44" r="7" fill="#50AE3A"/><circle cx="32" cy="52" r="5" fill="#C8102E"/><circle cx="88" cy="52" r="5" fill="#C8102E"/><circle cx="6" cy="18" r="4" fill="#FFFFFF"/><circle cx="60" cy="8" r="4" fill="#FFFFFF"/><circle cx="114" cy="18" r="4" fill="#FFFFFF"/></svg>`,
    round: `<svg viewBox="0 0 120 50"><circle cx="34" cy="26" r="18" fill="rgba(255,255,255,.3)" stroke="#1A1A1A" stroke-width="5"/><circle cx="86" cy="26" r="18" fill="rgba(255,255,255,.3)" stroke="#1A1A1A" stroke-width="5"/><path d="M52 24c4-4 12-4 16 0" stroke="#1A1A1A" stroke-width="4" fill="none"/><path d="M24 18l8-4M76 18l8-4" stroke="#FFFFFF" stroke-width="3" opacity=".7"/></svg>`,
    sun: `<svg viewBox="0 0 120 50"><path d="M8 14h46c0 18-6 30-22 30S8 32 8 14zM66 14h46c0 18-6 30-24 30S66 32 66 14z" fill="#1A1A1A"/><path d="M54 18c4-3 8-3 12 0" stroke="#1A1A1A" stroke-width="5" fill="none"/><rect x="4" y="10" width="112" height="6" rx="3" fill="#1A1A1A"/><path d="M16 20l10 10M74 20l10 10" stroke="#FFFFFF" stroke-width="3" opacity=".35"/></svg>`,
    party: `<svg viewBox="0 0 120 56"><path d="M32 6l7 14 15 2-11 10 3 15-14-7-14 7 3-15L10 22l15-2zM88 6l7 14 15 2-11 10 3 15-14-7-14 7 3-15-11-10 15-2z" fill="#50AE3A" stroke="#FFFFFF" stroke-width="3"/><path d="M50 26h20" stroke="#FFFFFF" stroke-width="4"/></svg>`,
    scarf: `<svg viewBox="0 0 160 90"><defs><pattern id="sc" width="22" height="22" patternUnits="userSpaceOnUse"><rect width="22" height="22" fill="#50AE3A"/><rect width="11" height="22" fill="#FFFFFF"/></pattern></defs><path d="M10 20c40 16 100 16 140 0l4 22c-44 18-104 18-148 0z" fill="url(#sc)" stroke="#3A903D" stroke-width="2"/><path d="M100 36l-10 50 22 2 8-48z" fill="url(#sc)" stroke="#3A903D" stroke-width="2"/></svg>`,
    bow: `<svg viewBox="0 0 120 60"><path d="M60 30L14 8v44zM60 30l46-22v44z" fill="#1A1A1A"/><path d="M60 30L14 8v44z" fill="#50AE3A" opacity=".35"/><rect x="50" y="20" width="20" height="20" rx="5" fill="#3A903D"/></svg>`,
    medal: `<svg viewBox="0 0 120 120"><defs><radialGradient id="md" cx=".4" cy=".35"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".6" stop-color="#989898"/><stop offset="1" stop-color="#828282"/></radialGradient></defs><path d="M30 4l30 54L90 4" stroke="#50AE3A" stroke-width="12" fill="none"/><path d="M30 4l30 54L90 4" stroke="#FFFFFF" stroke-width="3" fill="none"/><circle cx="60" cy="80" r="26" fill="url(#md)" stroke="#828282" stroke-width="3"/><path d="M60 64l4.5 9.5 10.5 1.2-7.8 7 2.2 10.3-9.4-5.3-9.4 5.3 2.2-10.3-7.8-7 10.5-1.2z" fill="#50AE3A"/></svg>`,
  };

  /* ---------------- schermate e stili ---------------- */
  on("init", () => {
    const app = document.querySelector(".app");
    app.insertAdjacentHTML("beforeend", `
      <section class="screen" id="missioni"><div id="misList"></div></section>
      <section class="screen" id="ruota"><div class="wheel-wrap2"><div class="wptr"></div><canvas id="ippoWheel" width="640" height="640"></canvas><img class="wheel-ippo" src="assets/ippo-head.webp" alt=""></div>
        <p class="wheel-info" id="wheelInfo"></p><button class="btn3d cta" id="wheelBtn">GIRA GRATIS</button></section>
      <section class="screen" id="viaggio"><div id="mapBox"></div></section>
      <section class="screen" id="armadio"><div id="wrBox"></div></section>`);
    document.body.insertAdjacentHTML("beforeend", `
      <div class="reward" id="reward"><div class="burst"></div><div class="ra"></div><div class="rt"></div><div class="rh"></div><button class="btn3d" id="rewardOk">FANTASTICO!</button></div>
      <div class="reward" id="levelup"><div class="burst"></div><img src="assets/ippo-p7.webp" alt="" class="lvippo"><div class="rt">LIVELLO <span class="lv">2</span>!</div><div class="rh rw"></div><button class="btn3d" id="levelOk">AVANTI</button></div>`);
    $("rewardOk").onclick = () => $("reward").classList.remove("show");
    $("levelOk").onclick = () => { $("levelup").classList.remove("show"); if (document.querySelector("#lobby.active")) renderLobby(); };
    $("wheelBtn").onclick = spinIppoWheel;
    const st = document.createElement("style");
    st.textContent = `
      .lvbar { position: relative; display: flex; align-items: center; gap: 8px; margin-top: 10px; max-width: 62%; }
      .lvbar .lvb { font-family: var(--f-display); font-weight: 800; font-size: 13px; color: #989898; white-space: nowrap; }
      .lvbar .lvb b { font-size: 20px; color: #FFFFFF; font-style: italic; }
      .lvbar .track { flex: 1; height: 10px; border-radius: 6px; background: rgba(255,255,255,.12); overflow: hidden; }
      .lvbar .fill { height: 100%; background: var(--green-gloss); border-radius: 6px; transition: width .6s; box-shadow: 0 0 10px #50AE3A; }
      .lvbar .xpt { position: absolute; left: 44px; top: 14px; font-size: 10px; color: #989898; }
      .hero { padding-bottom: 26px; }
      #hub { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; margin-top: 12px; }
      .hb { position: relative; border-radius: 16px; padding: 10px 4px 8px; text-align: center; color: #FFFFFF;
        background: linear-gradient(180deg, #1A1A1A, #000); box-shadow: inset 0 0 0 1px rgba(255,255,255,.14), 0 5px 0 #000; }
      .hb:active { transform: translateY(3px); box-shadow: inset 0 0 0 1px rgba(255,255,255,.14), 0 2px 0 #000; }
      .hb .hi svg { width: 38px; height: 38px; display: block; margin: 0 auto 2px; }
      .hb b { display: block; font-family: var(--f-display); font-style: italic; font-weight: 900; font-size: 16px; }
      .hb small { font-size: 10.5px; color: #989898; }
      .hb .badge { position: absolute; top: -6px; right: -4px; min-width: 22px; height: 22px; border-radius: 11px; background: #C8102E; color: #FFF;
        font-style: normal; font-weight: 800; font-size: 13px; line-height: 22px; padding: 0 5px; box-shadow: 0 0 0 2px var(--bg); animation: pulse 1.2s infinite; }
      .ippo-dress { position: relative; display: inline-block; }
      .ippo-dress img { display: block; height: 100%; width: auto; }
      .ippo-dress.in-hero { position: absolute; right: 4px; bottom: 0; height: 188px; filter: drop-shadow(0 8px 10px rgba(0,0,0,.55)); transform-origin: bottom center; animation: ippoIdle 3.5s ease-in-out infinite; }
      .ippo-dress.big { height: 270px; filter: drop-shadow(0 12px 16px rgba(0,0,0,.6)); }
      .acc { position: absolute; pointer-events: none; }
      .acc svg { width: 100%; height: auto; display: block; }
      .acc-head { left: 43%; top: -9%; width: 42%; transform: rotate(10deg); }
      .acc-head.acc-tophat { top: -13%; left: 47%; width: 34%; }
      .acc-head.acc-crown { top: -12%; left: 47%; width: 34%; }
      .acc-head.acc-laurel { top: -5%; left: 41%; width: 46%; }
      .acc-head.acc-santa { top: -11%; left: 42%; width: 44%; }
      .acc-eyes { left: 47.5%; top: 6.5%; width: 21%; transform: rotate(12deg); }
      .acc-neck { left: 32%; top: 24%; width: 46%; }
      .acc-neck.acc-bow { left: 45%; top: 26.5%; width: 21%; }
      .acc-neck.acc-medal { left: 44%; top: 26%; width: 20%; }
      .mis { display: flex; align-items: center; gap: 12px; padding: 12px; border-radius: 16px; margin-bottom: 10px; color: #FFF;
        background: linear-gradient(180deg, #1A1A1A, #000); box-shadow: inset 0 0 0 1px rgba(255,255,255,.14); }
      .mis.done { box-shadow: inset 0 0 0 2px #50AE3A, 0 0 18px rgba(80,174,58,.4); }
      .mis.claimed { opacity: .6; }
      .mstar { font-size: 30px; color: #50AE3A; width: 34px; text-align: center; }
      .minfo { flex: 1; min-width: 0; }
      .mt { font-weight: 700; font-size: 14px; line-height: 1.25; }
      .mbar { height: 8px; border-radius: 4px; background: rgba(255,255,255,.12); margin-top: 6px; overflow: hidden; }
      .mbar i { display: block; height: 100%; background: var(--green-gloss); }
      .mp { font-size: 11px; color: #989898; margin-top: 3px; }
      .mclaim { height: 40px; padding: 0 12px; font-size: 18px; }
      .mrw, .mok { font-family: var(--f-display); font-weight: 800; font-size: 15px; color: #989898; display: flex; align-items: center; gap: 4px; }
      .mrw svg { width: 18px; height: 18px; }
      .chest-box { display: flex; align-items: center; gap: 12px; padding: 14px; border-radius: 18px; margin-top: 16px; color: #FFF;
        background: radial-gradient(circle at 20% 50%, rgba(80,174,58,.35), transparent 60%), linear-gradient(180deg, #1A1A1A, #000); box-shadow: inset 0 0 0 1px rgba(255,255,255,.14); }
      .chest-box.ready .chest-art { animation: wiggle 1.6s ease-in-out infinite; }
      .chest-art svg { width: 72px; height: 58px; display: block; }
      .cinfo { flex: 1; } .cinfo b { display: block; font-family: var(--f-display); font-style: italic; font-size: 22px; font-weight: 900; } .cinfo span { font-size: 12.5px; color: #989898; }
      .chest-box .btn3d { height: 44px; padding: 0 16px; font-size: 20px; }
      .mis-note { font-size: 12.5px; color: var(--dim); margin-top: 14px; line-height: 1.45; }
      .wheel-wrap2 { position: relative; width: 320px; height: 320px; margin: 10px auto 0; }
      .wheel-wrap2 canvas { width: 100%; height: 100%; filter: drop-shadow(0 12px 20px rgba(0,0,0,.6)); }
      .wptr { position: absolute; left: 50%; top: -8px; transform: translateX(-50%); width: 0; height: 0; border-left: 16px solid transparent; border-right: 16px solid transparent;
        border-top: 30px solid #FFFFFF; z-index: 2; filter: drop-shadow(0 3px 2px rgba(0,0,0,.5)); }
      .wheel-ippo { position: absolute; left: 50%; top: 50%; width: 64px; height: 64px; transform: translate(-50%,-50%); }
      .wheel-info { text-align: center; color: var(--dim); font-size: 14px; margin-top: 14px; }
      .map-head { display: flex; justify-content: space-between; align-items: center; padding: 10px 14px; border-radius: 14px; background: #000; color: #FFF; margin-bottom: 8px; }
      .map-head b { font-family: var(--f-display); font-style: italic; font-size: 26px; color: #50AE3A; }
      .map { position: relative; width: 360px; margin: 0 auto; border-radius: 20px; overflow: hidden;
        background: radial-gradient(circle at 30% 20%, rgba(80,174,58,.25), transparent 50%), radial-gradient(circle at 70% 70%, rgba(80,174,58,.18), transparent 45%), #1A1A1A; }
      .map svg { position: absolute; left: 0; top: 0; }
      .road { fill: none; stroke: #000; stroke-width: 18; stroke-linecap: round; stroke-linejoin: round; }
      .road-dash { fill: none; stroke: #989898; stroke-width: 3; stroke-dasharray: 8 8; }
      .tappa { position: absolute; transform: translate(-50%,-50%); }
      .tappa .dot { width: 46px; height: 46px; border-radius: 50%; display: flex; align-items: center; justify-content: center; color: #FFF;
        font-family: var(--f-display); font-weight: 900; font-size: 15px; background: #828282; border: 3px solid #FFFFFF; box-shadow: 0 4px 0 #000; }
      .tappa.ok .dot { background: var(--green-gloss); font-size: 22px; }
      .tappa.next .dot { background: #C8102E; font-size: 24px; animation: pulse 1s infinite; }
      .tappa .lbl { position: absolute; top: 50%; transform: translateY(-50%); width: 130px; color: #FFF; }
      .tappa .lbl.r { left: 54px; } .tappa .lbl.l { right: 54px; text-align: right; }
      .tappa .lbl b { display: block; font-family: var(--f-display); font-style: italic; font-size: 20px; font-weight: 900; line-height: 1; }
      .tappa .lbl span { font-size: 11px; color: #989898; }
      .tappa.lock .lbl b { color: #989898; }
      .tclaim { margin-top: 4px; height: 30px; padding: 0 10px; font-size: 15px; }
      .tappa .marker { position: absolute; left: 50%; bottom: 30px; width: 58px; height: 58px; transform: translateX(-50%); filter: drop-shadow(0 4px 4px rgba(0,0,0,.6)); animation: jump 1s ease-in-out infinite; }
      .wr-stage { display: flex; justify-content: center; align-items: flex-end; height: 340px; padding-top: 60px; border-radius: 22px;
        background: radial-gradient(circle at 50% 60%, rgba(80,174,58,.45), transparent 60%), linear-gradient(180deg, #1A1A1A, #000); overflow: hidden; }
      .wr-tabs { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; margin: 12px 0; }
      .wr-tabs button { height: 40px; border-radius: 12px; font-family: var(--f-display); font-weight: 800; font-size: 18px; color: var(--text); border: 1.5px solid var(--line); }
      .wr-tabs button.on { background: var(--green-gloss); color: #FFF; border-color: transparent; }
      .wr-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
      .witem { border-radius: 14px; padding: 8px; text-align: center; color: #FFF; background: linear-gradient(180deg, #1A1A1A, #000); box-shadow: inset 0 0 0 1px rgba(255,255,255,.14); display: flex; flex-direction: column; }
      .witem.on { box-shadow: inset 0 0 0 2px #50AE3A, 0 0 14px rgba(80,174,58,.4); }
      .witem.locked .wprev { opacity: .5; }
      .wprev { height: 62px; display: flex; align-items: center; justify-content: center; }
      .wprev svg { max-width: 80px; max-height: 58px; }
      .wname { font-size: 12px; font-weight: 700; margin: 4px 0 6px; min-height: 30px; line-height: 1.2; }
      .wa { margin-top: auto; height: 34px; font-size: 16px; display: flex; align-items: center; justify-content: center; gap: 4px; border-radius: 10px; }
      .wa svg { width: 16px; height: 16px; }
      .wfrom { margin-top: auto; font-size: 10.5px; color: #989898; line-height: 1.2; }
      .reward { position: fixed; inset: 0; z-index: 78; display: none; flex-direction: column; align-items: center; justify-content: center; text-align: center; background: rgba(0,0,0,.8); padding: 24px; }
      .reward.show { display: flex; animation: fadein .2s; }
      .reward .burst { position: absolute; width: 520px; height: 520px; background: repeating-conic-gradient(rgba(80,174,58,.4) 0 9deg, transparent 9deg 18deg);
        -webkit-mask: radial-gradient(circle, #000 20%, transparent 65%); mask: radial-gradient(circle, #000 20%, transparent 65%); animation: rays 12s linear infinite; }
      .reward .ra, .reward .lvippo { position: relative; animation: zoom .5s cubic-bezier(.2,1.6,.4,1); }
      .reward .ra img, .reward .lvippo { height: 190px; width: auto; filter: drop-shadow(0 10px 18px rgba(0,0,0,.6)); }
      .reward .ra svg { width: 180px; }
      .reward .rt { position: relative; font-family: var(--f-display); font-style: italic; font-weight: 900; font-size: 40px; color: #FFF; text-shadow: 0 4px 0 #3A903D; margin-top: 8px; }
      .reward .rh { position: relative; color: #FFF; font-size: 18px; margin-top: 8px; line-height: 1.4; }
      .reward .rh b { color: #50AE3A; }
      .reward .btn3d { position: relative; margin-top: 22px; height: 54px; width: 220px; font-size: 24px; }
    `;
    document.head.appendChild(st);
    on("screen", () => {});
  });
})();
