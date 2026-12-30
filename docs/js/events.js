/* =========================================================
   EVENTI (ispirati a Royal Match)
   - Album di figurine: 12 pagine (le città), 60 figurine, pacchetti da 3.
   - Pass del mese: 30 gradini gratuiti, si azzera ogni mese.
   - Serie di Ippo: vittorie di fila = bonus sulle vincite (fino a +30%).
   - Ippo nei guai: rompicapo a perni, salva Ippo dalla lava e portagli le monete.
   - Barra eventi in home (sostituisce la riga Regalo/Lega).
   Tutto resta nel salvataggio del giocatore (nessun server).
   ========================================================= */
(() => {
  const CITY = ["Malta", "Catania", "Palermo", "Napoli", "Roma", "Firenze", "Bologna", "Venezia", "Milano", "Torino", "Genova", "Cagliari"];
  const LAND = [3, 0, 0, 3, 0, 0, 0, 2, 0, 0, 0, 3];            // figurina rara (il monumento) di ogni pagina
  const slug = i => CITY[i].toLowerCase();
  const stickerSrc = id => { const [p, k] = id.split("_"); return `assets/3d/city/${slug(+p)}_${k}.webp`; };
  const ALL = []; CITY.forEach((c, p) => [0, 1, 2, 3, 4].forEach(k => ALL.push(`${p}_${k}`)));
  const PAGE_REWARD = p => ({ coins: 500 + p * 250, star: 1 });
  const ALBUM_REWARD = 20000, DUP_FOR_STAR = 5;

  const PASS_STEP = 50, PASS_TIERS = 30;
  const passReward = t => t === 30 ? { coins: 10000, packs: 2 } : t % 10 === 0 ? { coins: 3000 * t / 10, packs: 1 }
    : t % 5 === 0 ? { stars: 1 } : t % 3 === 0 ? { packs: 1 } : { coins: 200 + t * 20 };

  const SERIE_BONUS = [0, .1, .2, .3], SERIE_CAP = 500;
  const GUAI_DAILY = 3, GUAI_COINS = 150;

  const month = () => new Date().toISOString().slice(0, 7);
  const rndPick = arr => arr[Math.floor(Math.random() * arr.length)];

  /* ---------------- stato ---------------- */
  on("state", s => {
    s.album = s.album || { got: {}, pages: [], done: false, chest: "", packs: 0 };
    s.pass = s.pass || { m: "", pts: 0, cl: [] };
    s.serie = s.serie || { n: 0, best: 0 };
    s.guai = s.guai || { lv: 0, d: "", w: 0 };
    s.evx = s.evx || { mis: "", misN: 0 };
  });

  /* ---------------- album ---------------- */
  function drawSticker() {
    const pool = []; ALL.forEach(id => { const [p, k] = id.split("_"); pool.push(...Array(+k === LAND[+p] ? 1 : 3).fill(id)); });
    return rndPick(pool);
  }
  function giveStickers(n, why) {
    const got = [];
    for (let i = 0; i < n; i++) { const id = drawSticker(); const isNew = !S.album.got[id]; S.album.got[id] = (S.album.got[id] || 0) + 1; got.push({ id, isNew }); }
    save(); showPack(got, why); renderEvents();
  }
  window.giveStickers = giveStickers;
  const pageDone = p => [0, 1, 2, 3, 4].every(k => S.album.got[`${p}_${k}`]);
  const ownedCount = () => ALL.filter(id => S.album.got[id]).length;
  const dupCount = () => ALL.reduce((a, id) => a + Math.max(0, (S.album.got[id] || 0) - 1), 0);
  const pagesReady = () => CITY.map((c, p) => p).filter(p => pageDone(p) && !S.album.pages.includes(p));

  function showPack(got, why) {
    const box = $("evPopBox");
    box.innerHTML = `<h3 class="cal-h">${got.length > 1 ? "Pacchetto di figurine" : "Nuova figurina"}</h3>${why ? `<p class="cal-p">${why}</p>` : ""}
      <div class="pk-row">${got.map((g, i) => `<div class="pk-card" style="animation-delay:${.15 + i * .35}s"><div class="pk-in">
        <div class="pk-back"><img src="assets/ippo-head.webp" alt=""></div>
        <div class="pk-front ${+g.id.split("_")[1] === LAND[+g.id.split("_")[0]] ? "rare" : ""}"><img src="${stickerSrc(g.id)}" alt=""><small>${CITY[+g.id.split("_")[0]]}</small>${g.isNew ? `<em>NUOVA</em>` : `<em class="dup">DOPPIA</em>`}</div>
      </div></div>`).join("")}</div>
      <button class="btn3d cta" id="pkOk">${pagesReady().length ? "PAGINA COMPLETA!" : "VAI ALL'ALBUM"}</button>`;
    $("evPop").classList.add("show"); sfx("star"); haptic("success");
    $("pkOk").onclick = () => { $("evPop").classList.remove("show"); go("album"); };
  }

  function renderAlbum() {
    const own = ownedCount(), ready = pagesReady(), dups = dupCount();
    $("albumBox").innerHTML = `
      <div class="ev-head"><b>Album di Ippo</b><small>${own}/${ALL.length} figurine · completa una pagina per il premio</small></div>
      <div class="ct-bar"><i style="width:${own / ALL.length * 100}%"></i><span>${own}/${ALL.length}</span></div>
      <div class="al-tools">
        <button class="${dups >= DUP_FOR_STAR ? "btn3d" : "btn-dark"}" id="alDup">Scambia ${DUP_FOR_STAR} doppie = 1 ★ <small>(${dups})</small></button>
      </div>
      ${CITY.map((c, p) => {
        const n = [0, 1, 2, 3, 4].filter(k => S.album.got[`${p}_${k}`]).length, claimed = S.album.pages.includes(p), rw = PAGE_REWARD(p);
        return `<div class="al-page ${claimed ? "claimed" : ""}">
          <div class="al-ph"><b>${c}</b><span>${n}/5</span>${claimed ? `<em>Completata</em>` : ready.includes(p) ? `<button class="btn3d al-claim" data-p="${p}">+${fmt(rw.coins)} e 1 ★</button>` : `<small>${fmt(rw.coins)} monete e 1 ★</small>`}</div>
          <div class="al-row">${[0, 1, 2, 3, 4].map(k => { const id = `${p}_${k}`, q = S.album.got[id] || 0;
            return `<div class="al-st ${q ? "" : "miss"} ${k === LAND[p] ? "rare" : ""}"><img src="${stickerSrc(id)}" alt="" loading="lazy">${q > 1 ? `<i>×${q}</i>` : ""}</div>`; }).join("")}</div>
        </div>`; }).join("")}
      <p class="mis-note">Le figurine arrivano dal forziere delle missioni, dal Pass del mese, da Ippo nei guai, dal Regalo di Ippo e costruendo le città. Album completo: ${fmt(ALBUM_REWARD)} monete.</p>`;
    $("albumBox").querySelectorAll(".al-claim").forEach(b => b.onclick = () => {
      const p = +b.dataset.p; if (S.album.pages.includes(p) || !pageDone(p)) return;
      const rw = PAGE_REWARD(p); S.album.pages.push(p); S.stars++; addCoins(rw.coins); coinBurst(b, 12); sfx("levelup"); haptic("success");
      if (S.album.pages.length === CITY.length && !S.album.done) { S.album.done = true; addCoins(ALBUM_REWARD); toast(`Album completo! +${fmt(ALBUM_REWARD)} monete`); }
      save(); renderAlbum(); renderEvents();
    });
    $("alDup").onclick = () => {
      if (dupCount() < DUP_FOR_STAR) { toast(`Servono ${DUP_FOR_STAR} figurine doppie`); return; }
      let left = DUP_FOR_STAR;
      ALL.slice().sort((a, b) => (S.album.got[b] || 0) - (S.album.got[a] || 0)).forEach(id => { while (left && (S.album.got[id] || 0) > 1) { S.album.got[id]--; left--; } });
      S.stars++; save(); sfx("star"); toast("+1 ★ per costruire la tua città"); renderAlbum(); renderEvents();
    };
  }

  /* ---------------- pass del mese ---------------- */
  function passRoll() { if (S.pass.m !== month()) { S.pass = { m: month(), pts: 0, cl: [] }; save(); } }
  function passAdd(n) { passRoll(); const before = passTier(); S.pass.pts += n; if (passTier() > before) { toast(`Pass del mese: gradino ${passTier()} sbloccato!`); sfx("star"); } save(); }
  window.passAdd = passAdd;
  const passTier = () => Math.min(PASS_TIERS, Math.floor(S.pass.pts / PASS_STEP));
  const passClaimable = () => { passRoll(); let n = 0; for (let t = 1; t <= passTier(); t++) if (!S.pass.cl.includes(t)) n++; return n; };
  const rwText = r => [r.coins ? `${fmt(r.coins)}` : "", r.packs ? `${r.packs} pacchett${r.packs > 1 ? "i" : "o"}` : "", r.stars ? `${r.stars} ★` : ""].filter(Boolean).join(" + ");
  const rwIcon = r => r.packs ? `<span class="ps-pk"><img src="assets/3d/city/roma_0.webp" alt=""></span>` : r.stars ? `<img src="assets/3d/city/stella.webp" alt="">` : `<img src="assets/3d/icons/coins.webp" alt="">`;
  function claimPass(t, btn) {
    if (S.pass.cl.includes(t) || t > passTier()) return;
    const r = passReward(t); S.pass.cl.push(t);
    if (r.coins) { addCoins(r.coins); coinBurst(btn, 8); }
    if (r.stars) { S.stars += r.stars; toast(`+${r.stars} ★`); }
    save(); sfx("star"); renderPass(); renderEvents();
    if (r.packs) giveStickers(3 * r.packs, `Premio del Pass, gradino ${t}`);
  }
  function renderPass() {
    passRoll();
    const tier = passTier(), into = S.pass.pts - tier * PASS_STEP;
    const end = new Date(); end.setUTCMonth(end.getUTCMonth() + 1, 1); end.setUTCHours(0, 0, 0, 0);
    const days = Math.ceil((end - Date.now()) / 864e5);
    $("passBox").innerHTML = `
      <div class="ev-head"><b>Pass del mese</b><small>Gratis per tutti · finisce tra ${days} giorni</small></div>
      <div class="ps-now"><span class="ps-t">${tier}</span><div class="ps-bar"><div class="ct-bar"><i style="width:${tier >= PASS_TIERS ? 100 : into / PASS_STEP * 100}%"></i><span>${tier >= PASS_TIERS ? "Pass completato!" : `${into}/${PASS_STEP} punti al gradino ${tier + 1}`}</span></div>
        <small>Punti: 1 a partita, 10 a missione, 10 a pezzo costruito, 15 per Ippo nei guai</small></div></div>
      <div class="ps-list">${Array.from({ length: PASS_TIERS }, (_, i) => i + 1).map(t => {
        const r = passReward(t), got = S.pass.cl.includes(t), ok = t <= tier, big = t % 10 === 0;
        return `<div class="ps-r ${got ? "got" : ok ? "ok" : ""} ${big ? "big" : ""}"><span class="ps-n">${t}</span>${rwIcon(r)}<span class="ps-w">${rwText(r)}</span>
          ${got ? `<em>Preso</em>` : ok ? `<button class="btn3d ps-c" data-t="${t}">RITIRA</button>` : `<i class="ps-lock">${fmt(t * PASS_STEP)} pt</i>`}</div>`; }).join("")}</div>`;
    $("passBox").querySelectorAll(".ps-c").forEach(b => b.onclick = () => claimPass(+b.dataset.t, b));
    const first = $("passBox").querySelector(".ps-r.ok:not(.got)") || $("passBox").querySelectorAll(".ps-r")[Math.max(0, tier - 1)];
    if (first && tier > 3) setTimeout(() => first.scrollIntoView({ block: "center" }), 50);
  }

  /* ---------------- serie di Ippo ---------------- */
  const serieLv = () => Math.min(3, S.serie.n);
  on("round", e => {
    if (!S || !S.serie) return;
    passAdd(1);
    if (e.free) return;
    const stake = e.stake || 0, win = e.win || 0;
    if (win > stake && stake > 0) {
      const lv = serieLv();
      if (lv > 0) { const b = Math.min(SERIE_CAP, Math.round(win * SERIE_BONUS[lv])); if (b > 0) { S.coins += b; renderCoins(true); toast(`Serie di Ippo ×${lv}: +${fmt(b)} monete bonus`); } }
      S.serie.n++; S.serie.best = Math.max(S.serie.best, S.serie.n);
      if (S.serie.n === 3) { toast("Serie di Ippo al massimo: +30% sulle prossime vincite!"); sfx("star"); }
    } else if (win === 0 && S.serie.n > 0) {
      if (S.serie.n >= 2) toast("Serie di Ippo persa: si riparte");
      S.serie.n = 0;
    }
    save(); renderEvents();
  });
  function openSerie() {
    const lv = serieLv();
    $("evPopBox").innerHTML = `<h3 class="cal-h">Serie di Ippo</h3>
      <p class="cal-p">Ogni partita vinta (più di quanto hai puntato) fa salire la serie. Dalla seconda vittoria di fila ricevi un bonus sulle vincite. Se perdi, la serie riparte da zero.</p>
      <div class="sr-steps">${[1, 2, 3].map(k => `<div class="sr-s ${lv >= k ? "on" : ""}">${FLAME}<b>×${k}</b><small>+${SERIE_BONUS[k] * 100}%</small></div>`).join("")}</div>
      <p class="cal-p">Vittorie di fila adesso: <b>${S.serie.n}</b> · record: <b>${S.serie.best}</b></p>
      <button class="btn3d cta" id="srOk">GIOCA</button>`;
    $("evPop").classList.add("show");
    $("srOk").onclick = () => $("evPop").classList.remove("show");
  }
  const FLAME = `<svg viewBox="0 0 40 52" class="flame"><defs><linearGradient id="fg" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#E65100"/><stop offset=".6" stop-color="#FFB300"/><stop offset="1" stop-color="#FFF59D"/></linearGradient></defs><path d="M20 2c4 10 16 16 16 30a16 16 0 0 1-32 0c0-8 5-12 7-18 1 5 3 7 5 8-1-8 1-14 4-20z" fill="url(#fg)" stroke="#7A2E00" stroke-width="2"/><path d="M20 26c3 5 7 7 7 13a7 7 0 0 1-14 0c0-4 3-7 4-10 1 2 2 3 3 3z" fill="#FFF8E1"/></svg>`;

  /* ---------------- Ippo nei guai (perni) ---------------- */
  /* stanze: x,y,w,h in celle; c = contenuto; perni: da stanza a stanza (s = laterale) */
  const LEVELS = [
    { cols: 2, rows: 2, ch: { L: [0, 0, 1, 1, ["lava"]], C: [1, 0, 1, 1, ["coins"]], I: [0, 1, 2, 1, ["ippo"]] }, pins: [["L", "I"], ["C", "I"]] },
    { cols: 2, rows: 3, ch: { C: [0, 0, 1, 1, ["coins"]], W: [1, 0, 1, 1, ["water"]], M: [0, 1, 2, 1, ["lava"]], I: [0, 2, 2, 1, ["ippo"]] }, pins: [["C", "M"], ["W", "M"], ["M", "I"]] },
    { cols: 2, rows: 3, ch: { L: [0, 0, 1, 1, ["lava"]], W: [1, 0, 1, 1, ["water"]], C: [0, 1, 2, 1, ["coins"]], I: [0, 2, 2, 1, ["ippo"]] }, pins: [["L", "C"], ["W", "C"], ["C", "I"]] },
    { cols: 2, rows: 3, ch: { C: [0, 0, 1, 1, ["coins"]], W: [1, 0, 1, 1, ["water"]], L: [0, 1, 1, 1, ["lava"]], E: [1, 1, 1, 1, []], I: [0, 2, 2, 1, ["ippo"]] }, pins: [["C", "L"], ["W", "E"], ["E", "L", 1], ["L", "I"]] },
    { cols: 3, rows: 3, ch: { C: [0, 0, 1, 1, ["coins"]], L: [1, 0, 1, 1, ["lava"]], W: [2, 0, 1, 1, ["water"]], B: [0, 1, 2, 1, []], E: [2, 1, 1, 1, []], I: [0, 2, 3, 1, ["ippo"]] }, pins: [["C", "B"], ["L", "B"], ["W", "E"], ["E", "B", 1], ["B", "I"]] },
    { cols: 3, rows: 3, ch: { W1: [0, 0, 1, 1, ["water"]], C: [1, 0, 1, 1, ["coins"]], W2: [2, 0, 1, 1, ["water"]], L1: [0, 1, 1, 1, ["lava"]], L2: [1, 1, 2, 1, ["lava"]], I: [0, 2, 3, 1, ["ippo"]] }, pins: [["W1", "L1"], ["L1", "L2", 1], ["W2", "L2"], ["C", "L2"], ["L2", "I"]] },
  ];
  let G = null;
  function guaiStart() {
    const base = LEVELS[S.guai.lv % LEVELS.length], flip = Math.floor(S.guai.lv / LEVELS.length) % 2 === 1;
    const lv = flip ? { ...base, ch: Object.fromEntries(Object.entries(base.ch).map(([k, v]) => [k, [base.cols - v[0] - v[2], v[1], v[2], v[3], v[4]]])) } : base;
    G = { lv, ch: Object.fromEntries(Object.entries(lv.ch).map(([k, v]) => [k, v[4].slice()])), pulled: [], over: false };
    renderGuai();
  }
  function guaiArrive(t, items) {
    G.ch[t].push(...items);
    while (G.ch[t].includes("lava") && G.ch[t].includes("water")) { G.ch[t].splice(G.ch[t].indexOf("lava"), 1); G.ch[t].splice(G.ch[t].indexOf("water"), 1); G.ch[t].push("stone"); }
    if (G.ch[t].includes("lava") && G.ch[t].includes("coins")) return "melt";
    if (t === "I") { if (G.ch[t].includes("lava")) return "burn"; if (G.ch[t].includes("coins")) return "win"; return null; }
    const out = G.lv.pins.findIndex((p, i) => p[0] === t && G.pulled.includes(i));
    if (out >= 0 && G.ch[t].length) { const it = G.ch[t].splice(0); return guaiArrive(G.lv.pins[out][1], it); }
    return null;
  }
  function guaiPull(i) {
    if (!G || G.over || G.pulled.includes(i)) return;
    G.pulled.push(i); tap();
    const [f, to] = G.lv.pins[i], it = G.ch[f].splice(0);
    const res = it.length ? guaiArrive(to, it) : null;
    renderGuai(i);
    if (res) setTimeout(() => guaiEnd(res), 650);
  }
  function guaiEnd(res) {
    G.over = true;
    const win = res === "win", g = S.guai;
    if (g.d !== today()) { g.d = today(); g.w = 0; }
    let rw = "";
    if (win) {
      g.lv++; sfx("levelup"); haptic("success"); passAdd(15);
      if (g.w < GUAI_DAILY) { g.w++; addCoins(GUAI_COINS); rw = `+${GUAI_COINS} monete e una figurina`; }
      else rw = "Premi di oggi già presi: torna domani";
    } else { sfx("lose"); haptic("error"); }
    save();
    $("guaiMsg").innerHTML = win ? `<b>Ippo è salvo!</b><span>${rw}</span><button class="btn3d" id="gNext">AVANTI</button>`
      : `<b>${res === "melt" ? "Le monete si sono sciolte!" : "Oh no, la lava!"}</b><span>Ricorda: l'acqua spegne la lava e la fa diventare pietra.</span><button class="btn3d" id="gNext">RIPROVA</button>`;
    $("guaiMsg").className = "g-msg show " + (win ? "win" : "lose");
    $("gNext").onclick = () => guaiStart();
    if (win && rw.includes("figurina")) setTimeout(() => giveStickers(1, "Premio di Ippo nei guai"), 500);
    renderEvents();
  }
  function renderGuai(justPulled) {
    const lv = G.lv, box = $("guaiBox"), W = Math.min(box.clientWidth || 340, 360), cw = W / lv.cols, chh = Math.min(cw * .78, ((innerHeight - 330) / lv.rows) || cw);
    const H = chh * lv.rows, gap = 7;
    const room = (k, [x, y, w, h]) => {
      const items = G.ch[k], isI = k === "I";
      const stuff = items.filter(t => t !== "ippo").map(t => `<i class="g-${t}"></i>`).join("");
      return `<div class="g-room ${isI ? "g-ippo" : ""}" style="left:${x * cw + gap / 2}px;top:${y * chh + gap / 2}px;width:${w * cw - gap}px;height:${h * chh - gap}px">
        ${isI ? `<img src="assets/ippo-head.webp" alt="Ippo" class="g-ip">` : ""}<div class="g-fill">${stuff}</div></div>`;
    };
    const pin = (p, i) => {
      if (G.pulled.includes(i) && i !== justPulled) return "";
      const [x, y, w, h] = lv.ch[p[0]], [tx] = lv.ch[p[1]], gone = i === justPulled ? "out" : "";
      if (p[2]) { const left = tx > x ? (x + w) * cw : x * cw; return `<button class="g-pin side ${gone}" data-i="${i}" style="left:${left - 7}px;top:${y * chh + 6}px;height:${h * chh - 12}px"><b></b></button>`; }
      return `<button class="g-pin ${gone}" data-i="${i}" style="left:${x * cw + 6}px;top:${(y + h) * chh - 7}px;width:${w * cw - 12}px"><b></b></button>`;
    };
    box.innerHTML = `
      <div class="ev-head"><b>Ippo nei guai</b><small>Livello ${S.guai.lv + 1} · tocca i perni nell'ordine giusto</small></div>
      <div class="g-board" style="width:${W}px;height:${H}px">${Object.entries(lv.ch).map(([k, v]) => room(k, v)).join("")}${lv.pins.map(pin).join("")}</div>
      <div class="g-legend"><span><i class="g-lava"></i>lava</span><span><i class="g-water"></i>acqua</span><span><i class="g-coins"></i>monete</span><span><i class="g-stone"></i>pietra</span></div>
      <div class="g-msg" id="guaiMsg"></div>`;
    box.querySelectorAll(".g-pin:not(.out)").forEach(b => b.onclick = () => guaiPull(+b.dataset.i));
  }

  /* ---------------- fonti di punti e figurine dagli altri giochi ---------------- */
  function checkSources() {
    if (!S || !S.album) return;
    // forziere delle missioni aperto oggi -> pacchetto
    if (S.chestDay === today() && S.album.chest !== today()) { S.album.chest = today(); save(); setTimeout(() => giveStickers(3, "Premio del forziere delle missioni"), 300); }
    // missioni ritirate -> punti pass
    const n = S.mis && S.mis.date === today() ? S.mis.list.filter(m => m.c).length : 0;
    if (S.evx.mis !== today()) { S.evx.mis = today(); S.evx.misN = 0; }
    if (n > S.evx.misN) { passAdd(10 * (n - S.evx.misN)); S.evx.misN = n; save(); }
  }

  /* ---------------- barra eventi in home ---------------- */
  function renderEvents() {
    const row = $("cityRow"); if (!row || !S || !S.album) return;
    passRoll();
    const gift = window.cityGift, gl = gift ? gift.left() : 1, lv = serieLv();
    const pc = passClaimable(), ar = pagesReady().length, gw = S.guai.d === today() ? S.guai.w : 0;
    const fmtL = ms => { const h = Math.floor(ms / 36e5), m = Math.ceil(ms % 36e5 / 6e4); return h ? `${h}h${m ? " " + m + "m" : ""}` : `${m}m`; };
    row.innerHTML = `
      <button class="ev" id="evGift"><span class="ev-i"><img src="assets/3d/icons/coins.webp" alt=""></span><small>${gl ? fmtL(gl) : "Regalo"}</small>${gl ? "" : `<i class="badge">1</i>`}</button>
      <button class="ev" id="evAlbum"><span class="ev-i al-ic"><img src="assets/3d/city/roma_0.webp" alt=""></span><small>Album</small>${ar ? `<i class="badge">${ar}</i>` : ""}</button>
      <button class="ev" id="evPass"><span class="ev-i"><img src="assets/3d/covers/cup.webp" alt=""></span><small>Pass ${passTier()}</small>${pc ? `<i class="badge">${pc}</i>` : ""}</button>
      <button class="ev ${lv ? "hot" : ""}" id="evSerie"><span class="ev-i">${FLAME}</span><small>Serie ×${lv}</small></button>
      <button class="ev" id="evGuai"><span class="ev-i"><img src="assets/ippo-head.webp" alt=""></span><small>Guai ${gw}/${GUAI_DAILY}</small>${gw < GUAI_DAILY ? `<i class="badge">!</i>` : ""}</button>`;
    $("evGift").onclick = e => { tap(); if (gift) gift.claim(e.currentTarget); };
    $("evAlbum").onclick = () => { tap(); go("album"); };
    $("evPass").onclick = () => { tap(); go("pass"); };
    $("evSerie").onclick = () => { tap(); openSerie(); };
    $("evGuai").onclick = () => { tap(); go("guai"); };
  }
  window.renderEvents = renderEvents;

  GAMES.album = { name: "Album di Ippo" };
  GAMES.pass = { name: "Pass del mese" };
  GAMES.guai = { name: "Ippo nei guai" };
  on("screen", id => {
    checkSources();
    if (id === "album") renderAlbum();
    if (id === "pass") renderPass();
    if (id === "guai") guaiStart();
  });
  on("lobby", () => { checkSources(); renderEvents(); });

  on("init", () => {
    document.querySelector(".app").insertAdjacentHTML("beforeend", `
      <section class="screen" id="album"><div id="albumBox"></div></section>
      <section class="screen" id="pass"><div id="passBox"></div></section>
      <section class="screen" id="guai"><div id="guaiBox"></div></section>`);
    document.body.insertAdjacentHTML("beforeend", `<div class="cal-pop" id="evPop"><div class="cal-card" id="evPopBox"></div></div>`);
    $("evPop").onclick = e => { if (e.target.id === "evPop") $("evPop").classList.remove("show"); };
    const st = document.createElement("style");
    st.textContent = `
      #cityRow { display: grid !important; grid-template-columns: repeat(5, 1fr) !important; gap: 6px !important; margin-top: 8px; }
      .ev { position: relative; display: flex; flex-direction: column; align-items: center; gap: 2px; padding: 6px 2px 5px; border-radius: 14px; border: 1px solid rgba(255,255,255,.08);
        background: linear-gradient(180deg, #262626, #1A1A1A); color: #FFFFFF; font: inherit; cursor: pointer; min-width: 0; }
      .ev-i { width: 36px; height: 36px; display: grid; place-items: center; }
      .ev-i img, .ev-i svg { max-width: 100%; max-height: 100%; }
      .ev-i.al-ic { border-radius: 8px; background: linear-gradient(160deg, #F7D46B, #B8862B); padding: 3px; box-shadow: inset 0 0 0 2px #FFF3C4; }
      .ev small { font-size: 10px; color: #C8C8C8; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 100%; font-weight: 700; }
      .ev.hot { border-color: #FFB300; box-shadow: 0 0 10px rgba(255,179,0,.45); }
      .ev .badge { position: absolute; top: -6px; right: -3px; min-width: 18px; height: 18px; padding: 0 4px; border-radius: 9px; background: #D32F2F; color: #FFFFFF;
        font-style: normal; font-weight: 800; font-size: 11px; display: grid; place-items: center; }
      .ev-head { display: flex; flex-direction: column; margin-bottom: 6px; }
      .ev-head b { font-family: var(--f-display); font-style: italic; font-weight: 900; font-size: 26px; color: #FFFFFF; line-height: 1.05; }
      .ev-head small { font-size: 11px; color: #989898; }
      #albumBox, #passBox, #guaiBox { max-width: 420px; margin: 0 auto; }
      .al-tools { margin: 4px 0 8px; }
      .al-tools button { width: 100%; height: 38px; font-size: 14px; border-radius: 12px; }
      .al-tools small { opacity: .8; }
      .al-page { padding: 8px; margin-bottom: 8px; border-radius: 16px; background: linear-gradient(180deg, #2A2418, #1C1A15); border: 1px solid rgba(247,212,107,.25); }
      .al-page.claimed { border-color: #50AE3A; }
      .al-ph { display: flex; align-items: center; gap: 8px; margin-bottom: 6px; }
      .al-ph b { font-family: var(--f-display); font-style: italic; font-weight: 900; font-size: 18px; color: #FFFFFF; }
      .al-ph span { font-size: 12px; color: #F7D46B; font-weight: 800; }
      .al-ph small { margin-left: auto; font-size: 10.5px; color: #989898; }
      .al-ph em { margin-left: auto; font-style: normal; font-size: 12px; color: #50AE3A; font-weight: 800; }
      .al-claim { margin-left: auto; height: 30px; padding: 0 10px; font-size: 13px; }
      .al-row { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 5px; }
      .al-st { position: relative; min-width: 0; overflow: hidden; aspect-ratio: .82; border-radius: 10px; background: linear-gradient(160deg, #FFF8E1, #E8D9A8); padding: 4px; display: grid; place-items: center; box-shadow: inset 0 0 0 2px #FFFFFF, 0 2px 0 rgba(0,0,0,.4); }
      .al-st.rare { background: linear-gradient(160deg, #FFE082, #FFB300); }
      .al-st img { position: absolute; inset: 4px; width: calc(100% - 8px); height: calc(100% - 8px); object-fit: contain; }
      .al-st.miss { background: rgba(255,255,255,.06); box-shadow: inset 0 0 0 2px rgba(255,255,255,.12); }
      .al-st.miss img { filter: brightness(0) opacity(.35); }
      .al-st i { position: absolute; right: 2px; bottom: 2px; font-style: normal; font-size: 10px; font-weight: 800; color: #FFFFFF; background: #3A903D; border-radius: 6px; padding: 0 4px; }
      .pk-row { display: flex; justify-content: center; gap: 8px; margin: 8px 0 4px; perspective: 600px; }
      .pk-card { flex: 0 0 31%; max-width: 110px; aspect-ratio: .72; opacity: 0; animation: pkIn .3s ease-out forwards; }
      .pk-in { position: relative; width: 100%; height: 100%; transform-style: preserve-3d; animation: pkFlip .6s ease-in-out forwards; animation-delay: inherit; }
      .pk-back, .pk-front { position: absolute; inset: 0; border-radius: 12px; backface-visibility: hidden; display: flex; flex-direction: column; align-items: center; justify-content: center; }
      .pk-back { background: linear-gradient(160deg, #50AE3A, #1E5E1A); box-shadow: inset 0 0 0 3px #F7D46B; }
      .pk-back img { width: 60%; }
      .pk-front { transform: rotateY(180deg); background: linear-gradient(160deg, #FFF8E1, #E8D9A8); box-shadow: inset 0 0 0 3px #FFFFFF; padding: 6px 4px 4px; }
      .pk-front.rare { background: linear-gradient(160deg, #FFE082, #FFB300); }
      .pk-front img { width: 100%; flex: 1; min-height: 0; object-fit: contain; }
      .pk-front small { font-size: 10px; font-weight: 800; color: #3A2A00; }
      .pk-front em { position: absolute; top: -7px; left: 50%; transform: translateX(-50%); font-style: normal; font-size: 10px; font-weight: 900; color: #FFFFFF; background: #D32F2F; border-radius: 6px; padding: 1px 6px; }
      .pk-front em.dup { background: #555555; }
      @keyframes pkIn { from { opacity: 0; transform: translateY(20px) scale(.8); } to { opacity: 1; transform: none; } }
      @keyframes pkFlip { from { transform: rotateY(0); } to { transform: rotateY(180deg); } }
      .ps-now { display: flex; align-items: center; gap: 10px; margin-bottom: 8px; }
      .ps-t { flex: none; width: 52px; height: 52px; border-radius: 50%; display: grid; place-items: center; font-family: var(--f-display); font-weight: 900; font-size: 24px; color: #1A1A1A;
        background: radial-gradient(circle at 35% 30%, #FFF3C4, #F7D46B 45%, #B8862B); box-shadow: 0 3px 0 #6B4E12; }
      .ps-bar { flex: 1; min-width: 0; } .ps-bar .ct-bar { margin: 0 0 3px; } .ps-bar small { font-size: 10px; color: #989898; }
      .ps-list { display: flex; flex-direction: column; gap: 5px; }
      .ps-r { display: flex; align-items: center; gap: 8px; padding: 6px 10px; border-radius: 12px; background: #222222; border: 1px solid rgba(255,255,255,.05); opacity: .6; }
      .ps-r.ok, .ps-r.got { opacity: 1; } .ps-r.ok { border-color: #50AE3A; background: rgba(80,174,58,.14); }
      .ps-r.big { background: linear-gradient(90deg, rgba(247,212,107,.18), #222222); border-color: rgba(247,212,107,.5); }
      .ps-n { width: 24px; text-align: center; font-family: var(--f-display); font-weight: 900; font-size: 16px; color: #F7D46B; }
      .ps-r > img { width: 30px; height: 30px; object-fit: contain; }
      .ps-pk { width: 30px; height: 30px; border-radius: 6px; padding: 2px; background: linear-gradient(160deg, #F7D46B, #B8862B); display: grid; place-items: center; }
      .ps-pk img { width: 100%; height: 100%; object-fit: contain; }
      .ps-w { flex: 1; font-size: 13px; font-weight: 700; color: #FFFFFF; }
      .ps-r em { font-style: normal; font-size: 12px; color: #50AE3A; font-weight: 800; }
      .ps-c { height: 30px; padding: 0 10px; font-size: 13px; }
      .ps-lock { font-style: normal; font-size: 13px; opacity: .6; }
      .sr-steps { display: flex; justify-content: center; gap: 10px; margin: 6px 0; }
      .sr-s { width: 74px; padding: 8px 4px; border-radius: 14px; background: rgba(255,255,255,.06); display: flex; flex-direction: column; align-items: center; opacity: .45; }
      .sr-s.on { opacity: 1; background: rgba(255,179,0,.18); box-shadow: inset 0 0 0 1px #FFB300; }
      .sr-s .flame { width: 30px; height: 40px; }
      .sr-s b { font-family: var(--f-display); font-size: 20px; color: #FFFFFF; } .sr-s small { font-size: 11px; color: #F7D46B; font-weight: 800; }
      .flame { width: 28px; height: 36px; }
      .g-board { position: relative; margin: 4px auto 0; }
      .g-room { position: absolute; border-radius: 14px; overflow: hidden; background: linear-gradient(180deg, rgba(180,220,255,.10), rgba(180,220,255,.04));
        box-shadow: inset 0 0 0 3px rgba(200,230,255,.35), inset 0 -10px 18px rgba(0,0,0,.25); }
      .g-room.g-ippo { background: linear-gradient(180deg, rgba(80,174,58,.18), rgba(80,174,58,.05)); }
      .g-ip { position: absolute; left: 50%; bottom: 4px; height: 78%; transform: translateX(-50%); z-index: 1; }
      .g-fill { position: absolute; inset: auto 0 0 0; display: flex; flex-direction: column-reverse; height: 100%; z-index: 2; pointer-events: none; }
      .g-fill i { display: block; width: 100%; flex: 0 1 58%; min-height: 0; animation: gDrop .45s ease-in; }
      .g-ippo .g-fill i { flex-basis: 30%; }
      .g-lava { background: radial-gradient(circle at 30% 40%, #FFEB3B 0 8%, transparent 9%), radial-gradient(circle at 70% 60%, #FFC107 0 7%, transparent 8%), linear-gradient(180deg, #FF6D00, #D84315); box-shadow: 0 -4px 14px rgba(255,109,0,.7); border-radius: 50% 50% 0 0 / 14% 14% 0 0; }
      .g-water { background: linear-gradient(180deg, #4FC3F7, #0277BD); opacity: .9; border-radius: 50% 50% 0 0 / 12% 12% 0 0; }
      .g-stone { background: radial-gradient(circle at 25% 35%, #9E9E9E 0 14%, transparent 15%), radial-gradient(circle at 70% 55%, #8D8D8D 0 16%, transparent 17%), linear-gradient(180deg, #757575, #424242); }
      .g-coins { background: url(assets/3d/icons/coins.webp) center / auto 90% no-repeat; }
      @keyframes gDrop { from { transform: translateY(-60%); opacity: .4; } to { transform: none; opacity: 1; } }
      .g-pin { position: absolute; z-index: 5; height: 14px; padding: 0; border: 0; border-radius: 7px; cursor: pointer;
        background: linear-gradient(180deg, #FFF3C4, #F7D46B 45%, #B8862B); box-shadow: 0 3px 0 #6B4E12, 0 0 0 2px rgba(0,0,0,.35); transition: transform .45s ease-in, opacity .45s; }
      .g-pin b { position: absolute; right: -6px; top: 50%; width: 22px; height: 22px; margin-top: -11px; border-radius: 50%; background: radial-gradient(circle at 35% 30%, #FFF3C4, #F7D46B 50%, #B8862B); box-shadow: 0 2px 0 #6B4E12; }
      .g-pin.side { width: 14px; height: auto; } .g-pin.side b { right: auto; left: 50%; top: auto; bottom: -6px; margin: 0 0 0 -11px; }
      .g-pin.out { transform: translateX(120%); opacity: 0; pointer-events: none; } .g-pin.side.out { transform: translateY(120%); }
      .g-legend { display: flex; justify-content: center; gap: 10px; margin-top: 8px; font-size: 10.5px; color: #989898; }
      .g-legend span { display: flex; align-items: center; gap: 4px; } .g-legend i { width: 14px; height: 14px; border-radius: 4px; display: inline-block; }
      .g-msg { display: none; margin-top: 8px; padding: 10px; border-radius: 14px; text-align: center; flex-direction: column; gap: 4px; align-items: center; }
      .g-msg.show { display: flex; animation: fadein .25s; } .g-msg.win { background: rgba(80,174,58,.2); border: 1px solid #50AE3A; } .g-msg.lose { background: rgba(211,47,47,.18); border: 1px solid #D32F2F; }
      .g-msg b { font-family: var(--f-display); font-style: italic; font-size: 20px; color: #FFFFFF; } .g-msg span { font-size: 12px; color: #C8C8C8; }
      .g-msg .btn3d { height: 38px; padding: 0 22px; font-size: 17px; margin-top: 4px; }
    `;
    document.head.appendChild(st);
  });
})();
