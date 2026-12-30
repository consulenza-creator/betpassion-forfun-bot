/* =========================================================
   CITTÀ DI IPPO (stile Royal Match), LEGA SETTIMANALE, REGALO DI IPPO
   - Le stelle si spendono per costruire i 5 pezzi di ogni città.
   - Città completata: premio e viaggio verso la successiva.
   - Stelle anche giocando (1 ogni 15 partite, max 8 al giorno).
   - Lega settimanale contro rivali simulati, dichiarati come tali.
   - Regalo di Ippo ogni 4 ore.
   Tutto resta nel salvataggio del giocatore (nessun server).
   ========================================================= */
(() => {
  const CITIES = [
    { n: "Malta",    L: 3, rw: { coins: 500 } },
    { n: "Catania",  L: 0, rw: { item: "sun" } },
    { n: "Palermo",  L: 0, rw: { coins: 1000 } },
    { n: "Napoli",   L: 3, rw: { item: "laurel", unlock: "s_gladiatore" } },
    { n: "Roma",     L: 0, rw: { coins: 1500 } },
    { n: "Firenze",  L: 0, rw: { item: "bow" } },
    { n: "Bologna",  L: 0, rw: { coins: 2000 } },
    { n: "Venezia",  L: 2, rw: { item: "tophat" } },
    { n: "Milano",   L: 0, rw: { coins: 2500 } },
    { n: "Torino",   L: 0, rw: { item: "medal" } },
    { n: "Genova",   L: 0, rw: { item: "crown", coins: 5000 } },
    { n: "Cagliari", L: 3, rw: { coins: 10000 } },
  ];
  const SLUG = c => CITIES[c].n.toLowerCase();
  const ITEM_NAME = { sun: "Occhiali da sole", laurel: "Corona d'alloro", bow: "Papillon", tophat: "Cilindro", medal: "Medaglia", crown: "Corona" };
  /* posizioni dei 5 lotti sull'isola (% della figura, ancorati in basso al centro): 0 = monumento */
  const LOTS = [
    { x: 50, y: 37, w: 34 },
    { x: 19, y: 46, w: 24 }, { x: 81, y: 46, w: 24 },
    { x: 30, y: 65, w: 23 }, { x: 70, y: 65, w: 23 },
  ];
  const BASE_COST = [1, 1, 2, 2, 3];                 // ordine di costruzione: 4 pezzi, poi il monumento
  const PLAY_EVERY = 15, PLAY_MAX = 8;
  const GIFT_H = 4, GIFT_COINS = [150, 200, 250, 300, 400];

  const cost = (c, k) => BASE_COST[k] + Math.floor(c / 2);
  /* pezzo k (ordine di costruzione) -> immagine e lotto */
  const pieceImg = (c, k) => { const L = CITIES[c].L, others = [0, 1, 2, 3, 4].filter(i => i !== L); return k === 4 ? L : others[k]; };
  const pieceLot = k => k === 4 ? 0 : k + 1;
  const built = () => S.city.b.filter(Boolean).length;
  const nextK = () => S.city.b.findIndex(x => !x);
  const lastCity = () => S.city.c >= CITIES.length - 1 && built() === 5;

  /* ---------------- stato e recupero dal vecchio Viaggio ---------------- */
  on("state", s => {
    if (!s.city) {
      const last = Math.max(0, ...(s.map || [0]));
      s.city = { c: Math.min(last, CITIES.length - 1), b: [false, false, false, false, false] };
    }
    s.city.pd = s.city.pd || ""; s.city.pn = s.city.pn || 0; s.city.pr = s.city.pr || 0;
    s.gift = s.gift || 0;
    s.lega = s.lega || { w: "", pts: 0, last: null };
  });

  /* ---------------- stelle giocando ---------------- */
  on("round", e => {
    if (!S || !S.city) return;
    const c = S.city;
    if (c.pd !== today()) { c.pd = today(); c.pn = 0; }
    legaAdd(e.win || 0);
    if (c.pn >= PLAY_MAX) { save(); return; }
    c.pr++;
    if (c.pr >= PLAY_EVERY) { c.pr = 0; c.pn++; S.stars++; toast("+1 ★ per costruire la tua città"); sfx("star"); renderRow(); }
    save();
  });

  /* ---------------- costruzione ---------------- */
  function build(k) {
    const c = S.city.c, price = cost(c, k);
    if (S.city.b[k]) return;
    if (k !== nextK()) { toast("Costruisci prima il pezzo che lampeggia"); return; }
    if (S.stars < price) { toast(`Ti mancano ${price - S.stars} ★: completa le missioni o gioca ancora`); haptic("error"); return; }
    S.stars -= price; S.city.b[k] = true; addXP(40 * price); save();
    sfx("unlock"); haptic("success");
    renderCity(k);
    if (built() === 5) setTimeout(cityDone, 1100);
  }

  function cityDone() {
    const c = S.city.c, d = CITIES[c], rw = d.rw, txt = [];
    if (rw.coins) { S.coins += rw.coins; txt.push(`+${fmt(rw.coins)} monete`); }
    if (rw.item && !S.wr.own.includes(rw.item)) { S.wr.own.push(rw.item); txt.push(`Accessorio: ${ITEM_NAME[rw.item]}`); }
    if (rw.unlock) { S.owned[rw.unlock] = true; txt.push("Slot sbloccata: Ippo Gladiatore"); }
    save(); renderCoins(true);
    const nx = CITIES[c + 1];
    showPop(`${d.n} è completa!`, txt.join("<br>"), `<img src="assets/3d/city/${SLUG(c)}_${d.L}.webp" alt="">`,
      nx ? `PARTI PER ${nx.n.toUpperCase()}` : "FANTASTICO!", () => { if (nx) travel(); });
    sfx("levelup");
  }

  function travel() {
    const from = S.city.c, to = from + 1;
    S.city.c = to; S.city.b = [false, false, false, false, false];
    if (!S.map.includes(to)) S.map.push(to);
    save();
    openMap(from, to);
    renderCity(); renderHubBadge();
  }

  /* ---------------- schermata città ---------------- */
  function renderCity(justBuilt) {
    const box = $("cityBox"); if (!box || !S) return;
    const c = S.city.c, d = CITIES[c], nk = nextK(), done = built();
    const lots = [0, 1, 2, 3, 4].map(k => {
      const lot = LOTS[pieceLot(k)], img = pieceImg(c, k), isB = S.city.b[k], isN = k === nk, price = cost(c, k);
      const style = `left:${lot.x}%;top:${lot.y}%;width:${lot.w}%;z-index:${Math.round(lot.y) + (isN ? 50 : 0)}`;
      if (isB) return `<div class="lot built ${justBuilt === k ? "pop" : ""}" style="${style}"><img src="assets/3d/city/${SLUG(c)}_${img}.webp" alt=""></div>`;
      return `<button class="lot site ${isN ? "next" : ""} ${isN && S.stars >= price ? "can" : ""}" data-k="${k}" style="${style}">
        <img class="crane" src="assets/3d/city/cantiere.webp" alt="">
        <span class="cost">${price}<i>★</i></span></button>`;
    }).join("");
    const legDone = lastCity();
    const rw = d.rw, rwTxt = [rw.coins ? `${fmt(rw.coins)} monete` : "", rw.item ? ITEM_NAME[rw.item] : "", rw.unlock ? "slot Gladiatore" : ""].filter(Boolean).join(" + ");
    const pn = S.city.pd === today() ? S.city.pn : 0, pr = S.city.pr;
    box.innerHTML = `
      <div class="city-top">
        <div class="ct-name"><small>Città ${c + 1} di ${CITIES.length}</small><b>${d.n}</b></div>
        <div class="ct-stars">★ ${S.stars}</div>
        <button class="btn-dark ct-map" id="cityMap">MAPPA</button>
      </div>
      <div class="ct-bar"><i style="width:${done / 5 * 100}%"></i><span>${done}/5 costruiti</span></div>
      <div class="island">
        <img class="isle" src="assets/3d/city/isola.webp" alt="">
        ${lots}
        ${justBuilt != null ? `<div class="dust" style="left:${LOTS[pieceLot(justBuilt)].x}%;top:${LOTS[pieceLot(justBuilt)].y}%"></div>` : ""}
      </div>
      <div class="ct-reward"><img src="assets/3d/icons/chest.webp" alt=""><span>${legDone ? "<b>Giro d'Italia completato!</b>Presto nuove città." : `Completa ${d.n}: <b>${rwTxt}</b>`}</span></div>
      <div class="ct-how">
        <div><b>Missioni</b><small>1 ★ ciascuna, 3 al giorno</small></div>
        <div><b>Giocando</b><small>${pn >= PLAY_MAX ? "Oggi al completo" : `${pr}/${PLAY_EVERY} partite`}</small><i class="mini"><u style="width:${pn >= PLAY_MAX ? 100 : pr / PLAY_EVERY * 100}%"></u></i></div>
        <div><b>Ruota e calendario</b><small>stelle in regalo</small></div>
      </div>`;
    box.querySelectorAll(".lot.site").forEach(b => b.onclick = () => build(+b.dataset.k));
    $("cityMap").onclick = () => { tap(); openMap(); };
    if (justBuilt != null) { const el = box.querySelector(".lot.pop"); if (el) coinBurst(el, 8); }
  }
  window.renderCity = () => renderCity();

  /* ---------------- mappa d'Italia (finestra) ---------------- */
  function openMap(from, to) {
    const pop = $("cityMapPop"), cur = S.city.c;
    $("cityMapBox").innerHTML = `<h3 class="cal-h">Il viaggio di Ippo</h3>
      <div class="cm-grid">${CITIES.map((d, i) => `<div class="cm-c ${i < cur || (i === cur && lastCity()) ? "ok" : i === cur ? "now" : ""}" data-i="${i}">
        <img src="assets/3d/city/${SLUG(i)}_${d.L}.webp" alt=""><b>${d.n}</b>${i < cur ? "<em>✓</em>" : ""}</div>`).join("")}
        <img class="cm-pawn" id="cmPawn" src="assets/3d/pawn.webp" alt="Ippo"></div>
      <button class="btn3d cta" id="cmOk">${to != null ? `BENVENUTO A ${CITIES[to].n.toUpperCase()}!` : "CHIUDI"}</button>`;
    pop.classList.add("show");
    $("cmOk").onclick = () => pop.classList.remove("show");
    const grid = $("cityMapBox").querySelector(".cm-grid"), pawn = $("cmPawn");
    const at = i => { const el = grid.querySelector(`[data-i="${i}"]`); return { x: el.offsetLeft + el.offsetWidth / 2, y: el.offsetTop + el.offsetHeight * .62 }; };
    const place = (p, lift) => { pawn.style.left = p.x + "px"; pawn.style.top = (p.y - lift) + "px"; };
    requestAnimationFrame(() => {
      if (from == null) { place(at(cur), 0); return; }
      const a = at(from), b = at(to), t0 = performance.now(), T = 1400;
      place(a, 0);
      const step = now => {
        const k = Math.min(1, (now - t0) / T), e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
        place({ x: a.x + (b.x - a.x) * e, y: a.y + (b.y - a.y) * e }, Math.abs(Math.sin(k * Math.PI * 6)) * 8 * (1 - k));
        if (k < 1) requestAnimationFrame(step); else { sfx("star"); haptic("success"); }
      };
      setTimeout(() => requestAnimationFrame(step), 350);
    });
  }

  /* ---------------- lega settimanale (rivali simulati) ---------------- */
  const RIVALS = ["Ippo Bot", "Zebra Zeno", "Leo Leone", "Gina Giraffa", "Bruno Orso", "Tina Tigre", "Kiko Koala", "Pino Pinguino", "Lola Lama", "Max Volpe", "Rita Rana", "Ugo Gufo", "Sara Foca", "Nico Panda"];
  const weekId = () => { const d = new Date(), day = (d.getUTCDay() + 6) % 7; const m = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - day)); return m.toISOString().slice(0, 10); };
  const weekFrac = () => { const d = new Date(), day = (d.getUTCDay() + 6) % 7; return Math.min(1, (day * 86400 + d.getUTCHours() * 3600 + d.getUTCMinutes() * 60) / (7 * 86400)); };
  const seedRnd = seed => () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
  const LEGA_PRIZES = [5000, 3000, 2000, 1000, 1000, 500, 500, 500, 500, 500];
  function rivals(w, frac) {
    const r = seedRnd([...w].reduce((a, ch) => a * 31 + ch.charCodeAt(0), 7) >>> 0);
    return RIVALS.map(n => {
      const target = Math.round((300 + Math.pow(r(), 1.6) * 7000) / 10) * 10, shape = .7 + r() * .6;
      return { n, pts: Math.round(target * Math.pow(frac, shape)), bot: true };
    });
  }
  function table(w, frac, myPts) {
    return rivals(w, frac).concat([{ n: "Tu", pts: myPts, me: true }]).sort((a, b) => b.pts - a.pts);
  }
  function legaRoll() {
    const w = weekId(), L = S.lega;
    if (L.w === w) return;
    if (L.w && L.pts > 0) {                                  // settimana chiusa: posizione finale
      const pos = table(L.w, 1, L.pts).findIndex(x => x.me) + 1;
      L.last = { w: L.w, pos, prize: LEGA_PRIZES[pos - 1] || 0, claimed: false };
    }
    L.w = w; L.pts = 0; save();
  }
  function legaAdd(win) { legaRoll(); S.lega.pts += Math.round(win / 10) + 1; }
  function renderLega() {
    legaRoll();
    const L = S.lega, t = table(L.w, weekFrac(), L.pts), me = t.findIndex(x => x.me);
    const end = new Date(Date.parse(L.w + "T00:00:00Z") + 7 * 864e5), left = Math.max(0, end - Date.now());
    const dd = Math.floor(left / 864e5), hh = Math.floor(left % 864e5 / 36e5);
    const prev = L.last && !L.last.claimed && L.last.prize ? `<div class="lg-prev"><span>Settimana scorsa sei arrivato <b>${L.last.pos}°</b></span><button class="btn3d" id="lgClaim">+${fmt(L.last.prize)}</button></div>` : "";
    $("legaBox").innerHTML = `${prev}
      <div class="lg-head"><b>Lega di Ippo</b><small>Finisce tra ${dd}g ${hh}h · premi ai primi 10</small></div>
      <p class="lg-note">Per ora sfidi i rivali di Ippo, giocatori simulati. Quando arriveranno altri utenti la classifica diventerà vera. Ogni partita vale punti: 1 punto più 1 ogni 10 monete vinte.</p>
      <div class="lg-list">${t.map((x, i) => `<div class="lg-r ${x.me ? "me" : ""}"><span class="lg-p">${i + 1}</span><span class="lg-n">${x.n}${x.bot ? " <em>BOT</em>" : ""}</span><span class="lg-pt">${fmt(x.pts)}</span><span class="lg-z">${LEGA_PRIZES[i] ? fmt(LEGA_PRIZES[i]) : ""}</span></div>`).join("")}</div>`;
    if ($("lgClaim")) $("lgClaim").onclick = e => { L.last.claimed = true; addCoins(L.last.prize); coinBurst(e.target, 12); sfx("levelup"); save(); renderLega(); renderRow(); };
    const meEl = $("legaBox").querySelector(".lg-r.me"); if (meEl && me > 6) setTimeout(() => meEl.scrollIntoView({ block: "center" }), 50);
  }

  /* ---------------- regalo di Ippo ogni 4 ore ---------------- */
  const giftLeft = () => Math.max(0, S.gift + GIFT_H * 36e5 - Date.now());
  function claimGift(btn) {
    if (giftLeft() > 0) { toast("Il prossimo regalo non è ancora pronto"); return; }
    const v = GIFT_COINS[Math.floor(Math.random() * GIFT_COINS.length)];
    S.gift = Date.now(); addCoins(v); coinBurst(btn, 10); sfx("win"); haptic("success"); toast(`Regalo di Ippo: +${v} monete`); save(); renderRow();
  }

  /* ---------------- riga in home: lega e regalo ---------------- */
  const fmtLeft = ms => { const h = Math.floor(ms / 36e5), m = Math.ceil(ms % 36e5 / 6e4); return h ? `${h}h ${m}m` : `${m} min`; };
  function renderRow() {
    const row = $("cityRow"); if (!row || !S) return;
    legaRoll();
    const gl = giftLeft(), t = table(S.lega.w, weekFrac(), S.lega.pts), pos = t.findIndex(x => x.me) + 1;
    const prize = S.lega.last && !S.lega.last.claimed && S.lega.last.prize;
    row.innerHTML = `
      <button class="xr" id="xrGift"><img src="assets/3d/icons/coins.webp" alt=""><span><b>Regalo</b><small>${gl ? `Tra ${fmtLeft(gl)}` : "Pronto!"}</small></span>${gl ? "" : `<i class="badge">1</i>`}</button>
      <button class="xr" id="xrLega"><img src="assets/3d/covers/cup.webp" alt=""><span><b>Lega</b><small>${pos}° posto</small></span>${prize ? `<i class="badge">!</i>` : ""}</button>`;
    $("xrGift").onclick = e => { tap(); claimGift(e.currentTarget); };
    $("xrLega").onclick = () => { tap(); go("lega"); };
  }
  function renderHubBadge() {
    const b = document.querySelector('#hub [data-s="viaggio"]'); if (!b || !S || !S.city) return;
    const k = nextK(), can = k >= 0 && S.stars >= cost(S.city.c, k);
    const sm = b.querySelector("small"); if (sm) sm.textContent = `${CITIES[S.city.c].n} ${built()}/5`;
    const old = b.querySelector(".badge"); if (old) old.remove();
    if (can) b.insertAdjacentHTML("beforeend", `<i class="badge">!</i>`);
  }
  window.cityHubBadge = renderHubBadge;

  /* ---------------- finestra premio ---------------- */
  function showPop(title, html, art, btn, cb) {
    const el = $("reward");
    el.querySelector(".rt").textContent = title; el.querySelector(".rh").innerHTML = html;
    el.querySelector(".ra").innerHTML = art;
    const ok = $("rewardOk"), old = ok.textContent; ok.textContent = btn;
    ok.onclick = () => { el.classList.remove("show"); ok.textContent = old; ok.onclick = () => el.classList.remove("show"); if (cb) cb(); };
    el.classList.add("show"); haptic("success");
  }

  GAMES.lega = { name: "Lega di Ippo" };
  on("screen", id => { if (id === "lega") renderLega(); });
  on("lobby", () => { renderRow(); renderHubBadge(); });
  setInterval(() => { if (current === "lobby") renderRow(); }, 60000);

  on("init", () => {
    const vg = $("viaggio"); if (vg) vg.insertAdjacentHTML("afterbegin", `<div id="cityBox"></div>`);
    if ($("mapBox")) $("mapBox").style.display = "none";
    const xr = $("xtraRow"); if (xr) xr.insertAdjacentHTML("afterend", `<div id="cityRow"></div>`);
    document.querySelector(".app").insertAdjacentHTML("beforeend", `<section class="screen" id="lega"><div id="legaBox"></div></section>`);
    document.body.insertAdjacentHTML("beforeend", `<div class="cal-pop" id="cityMapPop"><div class="cal-card" id="cityMapBox"></div></div>`);
    $("cityMapPop").onclick = e => { if (e.target.id === "cityMapPop") $("cityMapPop").classList.remove("show"); };
    renderRow();
    const st = document.createElement("style");
    st.textContent = `
      #cityRow { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-top: 8px; }
      #cityBox { max-width: 420px; margin: 0 auto; }
      .city-top { display: flex; align-items: center; gap: 8px; }
      .ct-name { flex: 1; display: flex; flex-direction: column; min-width: 0; }
      .ct-name small { font-size: 11px; color: #989898; }
      .ct-name b { font-family: var(--f-display); font-style: italic; font-weight: 900; font-size: 26px; color: #FFFFFF; line-height: 1; }
      .ct-stars { font-family: var(--f-display); font-weight: 900; font-size: 20px; color: #F7D46B; padding: 4px 10px; border-radius: 12px; background: rgba(0,0,0,.45); border: 1px solid rgba(247,212,107,.4); }
      .ct-map { height: 34px; padding: 0 12px; font-size: 14px; }
      .ct-bar { position: relative; height: 16px; margin: 8px 0 6px; border-radius: 9px; background: rgba(255,255,255,.1); overflow: hidden; }
      .ct-bar i { display: block; height: 100%; background: var(--green-gloss); transition: width .6s; }
      .ct-bar span { position: absolute; inset: 0; display: grid; place-items: center; font-size: 10.5px; font-weight: 800; color: #FFFFFF; text-shadow: 0 1px 2px #000; }
      .island { position: relative; isolation: isolate; width: min(100%, calc(100vh - 290px), 420px); aspect-ratio: 1; margin: 0 auto; border-radius: 22px; overflow: hidden; }
      .island .isle { position: absolute; inset: 0; width: 100%; height: 100%; }
      .lot { position: absolute; transform: translate(-50%, -100%); padding: 0; border: 0; background: none; }
      .lot img { display: block; width: 100%; height: auto; filter: drop-shadow(0 5px 4px rgba(0,0,0,.35)); }
      .lot.site { width: auto !important; }
      .lot.site .ghost { display: none; }
      .lot.site .crane { width: 22vw; max-width: 92px; margin: 0 auto; filter: grayscale(.35) brightness(.85) drop-shadow(0 4px 3px rgba(0,0,0,.35)); }
      .lot.site.next .crane { filter: drop-shadow(0 0 8px #F7D46B); animation: siteGlow 1.4s ease-in-out infinite; }
      .lot .cost { position: absolute; left: 50%; bottom: 8%; transform: translateX(-50%); padding: 2px 8px; border-radius: 10px; background: rgba(0,0,0,.75);
        color: #FFFFFF; font-family: var(--f-display); font-weight: 900; font-size: 14px; white-space: nowrap; border: 1px solid rgba(255,255,255,.2); }
      .lot .cost i { font-style: normal; color: #F7D46B; margin-left: 2px; }
      .lot.site:not(.next) .cost { opacity: .75; }
      .lot.site.can .cost { background: #50AE3A; border-color: #FFFFFF; animation: pulse 1.2s infinite; }
      .lot.built.pop img { animation: buildPop .7s cubic-bezier(.3,1.6,.5,1) both; transform-origin: bottom center; }
      .dust { position: absolute; width: 30%; aspect-ratio: 1; transform: translate(-50%, -60%); border-radius: 50%; pointer-events: none; z-index: 99;
        background: radial-gradient(circle, rgba(255,255,255,.95), rgba(247,212,107,.6) 35%, transparent 70%); animation: dust .8s ease-out forwards; }
      @keyframes buildPop { 0% { transform: scale(.2, 0); opacity: 0; } 60% { transform: scale(1.12, 1.08); opacity: 1; } 100% { transform: scale(1); } }
      @keyframes dust { from { opacity: 1; transform: translate(-50%, -60%) scale(.4); } to { opacity: 0; transform: translate(-50%, -60%) scale(1.8); } }
      @keyframes siteGlow { 50% { transform: translateY(-3px); } }
      .ct-reward { display: flex; align-items: center; gap: 8px; margin-top: 8px; padding: 6px 10px; border-radius: 14px; background: #222222; font-size: 12px; color: #C8C8C8; }
      .ct-reward img { width: 30px; height: 30px; }
      .ct-reward b { color: #FFFFFF; }
      .ct-how { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; margin-top: 6px; }
      .ct-how div { padding: 6px; border-radius: 12px; background: rgba(255,255,255,.05); display: flex; flex-direction: column; gap: 1px; min-width: 0; }
      .ct-how b { font-size: 11.5px; color: #FFFFFF; } .ct-how small { font-size: 10px; color: #989898; }
      .ct-how .mini { display: block; height: 4px; border-radius: 3px; background: rgba(255,255,255,.1); overflow: hidden; margin-top: 2px; }
      .ct-how .mini u { display: block; height: 100%; background: #F7D46B; }
      .cm-grid { position: relative; display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; margin: 10px 0 4px; padding-top: 18px; }
      .cm-c { position: relative; padding: 4px 2px 5px; border-radius: 12px; background: rgba(255,255,255,.05); border: 1px solid rgba(255,255,255,.08); display: flex; flex-direction: column; align-items: center; }
      .cm-c img { width: 100%; max-width: 64px; aspect-ratio: 1; object-fit: contain; filter: grayscale(1) brightness(.45); }
      .cm-c b { font-size: 10.5px; color: #989898; }
      .cm-c.ok img, .cm-c.now img { filter: none; } .cm-c.ok b, .cm-c.now b { color: #FFFFFF; }
      .cm-c.now { border-color: #50AE3A; background: rgba(80,174,58,.2); }
      .cm-c em { position: absolute; top: 3px; right: 5px; font-style: normal; font-weight: 900; color: #50AE3A; }
      .cm-pawn { position: absolute; height: 46px; width: auto; transform: translate(-50%, -78%); pointer-events: none; z-index: 3; filter: drop-shadow(0 4px 4px rgba(0,0,0,.6)); }
      #legaBox { max-width: 420px; margin: 0 auto; }
      .lg-head { display: flex; flex-direction: column; }
      .lg-head b { font-family: var(--f-display); font-style: italic; font-weight: 900; font-size: 26px; color: #FFFFFF; }
      .lg-head small { font-size: 11px; color: #989898; }
      .lg-note { margin: 6px 0 8px; font-size: 11px; color: #989898; line-height: 1.4; }
      .lg-list { display: flex; flex-direction: column; gap: 4px; }
      .lg-r { display: grid; grid-template-columns: 26px 1fr auto 52px; align-items: center; gap: 6px; padding: 6px 10px; border-radius: 12px; background: #222222; font-size: 13px; color: #FFFFFF; }
      .lg-r:nth-child(-n+3) .lg-p { color: #F7D46B; }
      .lg-r.me { background: rgba(80,174,58,.22); border: 1px solid #50AE3A; font-weight: 800; }
      .lg-p { font-family: var(--f-display); font-weight: 900; font-size: 16px; text-align: center; }
      .lg-n em { font-style: normal; font-size: 9px; font-weight: 800; color: #989898; border: 1px solid #555; border-radius: 5px; padding: 0 3px; margin-left: 3px; }
      .lg-pt { font-family: var(--f-display); font-weight: 800; }
      .lg-z { font-size: 10.5px; color: #F7D46B; text-align: right; }
      .lg-prev { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 8px 10px; margin-bottom: 8px; border-radius: 14px; background: rgba(247,212,107,.15); border: 1px solid #F7D46B; color: #FFFFFF; font-size: 13px; }
      .lg-prev .btn3d { height: 34px; padding: 0 12px; font-size: 16px; }
      #reward .ra img[src*="/city/"] { width: 150px; height: auto; }
    `;
    document.head.appendChild(st);
  });
})();
