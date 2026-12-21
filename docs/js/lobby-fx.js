/* =========================================================
   LOBBY VIVA: movimento e contenuti che cambiano nella pagina iniziale.
   - scintille e monete che salgono nel riquadro del saldo
   - Ippo cambia frase ogni pochi secondi e salta se lo tocchi
   - conto alla rovescia per bonus del giorno e ruota
   - "In evidenza": vetrina che scorre da sola (slot nuove, missioni, ruota)
   - rulli della Sala slot che girano, roulette che ruota, luce sui pulsanti
   Tutto si ferma quando esci dalla lobby o l'app va in background.
   ========================================================= */
(() => {
  const calm = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  const T = { bubble: null, reels: null, count: null, feat: null };
  let raf = null, entered = false;

  /* ---------- tempo fino al prossimo giorno (stesso orologio di today(): UTC) ---------- */
  function untilReset() {
    const n = new Date(), next = Date.UTC(n.getUTCFullYear(), n.getUTCMonth(), n.getUTCDate() + 1);
    return Math.max(0, next - n.getTime());
  }
  const hms = ms => { const s = Math.floor(ms / 1000), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60; return `${h}:${String(m).padStart(2, "0")}:${String(x).padStart(2, "0")}`; };
  const hm = ms => { const s = Math.floor(ms / 1000), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60); return h ? `tra ${h}h ${m}m` : `tra ${m}m`; };

  /* ---------- scintille nel riquadro del saldo ---------- */
  function startSparks() {
    const hero = document.querySelector("#lobby .hero"); if (!hero || calm) return;
    let cv = hero.querySelector(".fx-sparks");
    if (!cv) { cv = document.createElement("canvas"); cv.className = "fx-sparks"; hero.querySelector(".clip").appendChild(cv); }
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const W = hero.clientWidth, H = hero.clientHeight;
    cv.width = W * dpr; cv.height = H * dpr;
    const x = cv.getContext("2d"); x.setTransform(dpr, 0, 0, dpr, 0, 0);
    const P = Array.from({ length: 26 }, () => spawn(W, H, true));
    function spawn(W, H, any) {
      const coin = Math.random() < .18;
      return { x: Math.random() * W, y: any ? Math.random() * H : H + 10, r: coin ? 5 + Math.random() * 3 : 1 + Math.random() * 2.2,
        vy: .25 + Math.random() * .55, ph: Math.random() * 6.28, coin, a: .35 + Math.random() * .5 };
    }
    cancelAnimationFrame(raf);
    const loop = t => {
      if (current !== "lobby" || document.hidden) { raf = null; return; }
      x.clearRect(0, 0, W, H);
      P.forEach((p, i) => {
        p.y -= p.vy; p.ph += .03; const px = p.x + Math.sin(p.ph) * 6;
        if (p.y < -12) P[i] = spawn(W, H, false);
        const fade = Math.min(1, (H - p.y) / 40, p.y / 40 + .2);
        x.globalAlpha = Math.max(0, p.a * fade);
        if (p.coin) {
          const sx = Math.abs(Math.cos(p.ph * 1.6));
          x.beginPath(); x.ellipse(px, p.y, p.r * Math.max(.15, sx), p.r, 0, 0, 6.28);
          x.fillStyle = "#50AE3A"; x.fill(); x.lineWidth = 1.2; x.strokeStyle = "#FFFFFF"; x.stroke();
        } else {
          x.beginPath(); x.arc(px, p.y, p.r, 0, 6.28); x.fillStyle = i % 3 ? "#FFFFFF" : "#50AE3A"; x.fill();
          if (p.r > 2.4) { x.globalAlpha *= .5; x.fillRect(px - p.r * 2.4, p.y - .5, p.r * 4.8, 1); x.fillRect(px - .5, p.y - p.r * 2.4, 1, p.r * 4.8); }
        }
      });
      x.globalAlpha = 1;
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
  }

  /* ---------- Ippo: frasi che cambiano, salto al tocco ---------- */
  function phrases() {
    const out = [];
    if (S.lastDaily !== today()) out.push("Ritira il regalo!", "C'è un bonus per te!");
    const mis = document.querySelector('#hub [data-s="missioni"] .badge');
    if (mis) out.push("Hai una missione da ritirare!");
    if (S.lastWheel !== today()) out.push("La ruota è carica: gira!");
    const locked = Object.keys(window.SLOTSX || {}).filter(k => !S.owned[k]);
    if (locked.length) out.push(`Nuova slot: ${SLOTSX[locked[rnd(locked.length)]].name}!`);
    out.push("Ciao! Si gioca?", "Che gioco scegli?", "Oggi mi sento fortunato!", `Sei al livello ${S.level || 1}!`, ...(window.ROULETTE_ON ? ["Prova la roulette!"] : []), "Una partita veloce?");
    return out;
  }
  function sayNext(force) {
    const b = $("ippoSays"); if (!b) return;
    const list = phrases(); let t = list[rnd(list.length)];
    if (!force && t === b.textContent) t = list[(list.indexOf(t) + 1) % list.length];
    b.classList.remove("pop"); void b.offsetWidth; b.textContent = t; b.classList.add("pop");
  }
  function bindIppo() {
    const ip = document.querySelector("#lobby .hero .ippo-dress, #lobby .hero .ippo");
    if (!ip || ip.dataset.fx) return;
    ip.dataset.fx = 1; ip.style.pointerEvents = "auto"; ip.style.cursor = "pointer";
    ip.addEventListener("click", () => {
      ip.classList.remove("hop"); void ip.offsetWidth; ip.classList.add("hop");
      if (typeof sfx === "function") sfx("tap"); if (typeof haptic === "function") haptic("light");
      sayNext(true);
    });
  }

  /* ---------- conti alla rovescia ---------- */
  function tick() {
    const ms = untilReset();
    const used = document.querySelector("#bonusBox .bonus.used .txt");
    if (used) {
      let c = used.querySelector(".fx-count");
      if (!c) { used.innerHTML = `<strong>Prossimo bonus</strong><span class="fx-count"></span>`; c = used.querySelector(".fx-count"); }
      c.innerHTML = `${DAILY_BONUS} monete tra <b>${hms(ms)}</b>`;
    }
    const wsm = document.querySelector('#hub [data-s="ruota"] small');
    if (wsm && S.lastWheel === today()) wsm.textContent = hm(ms);
    if (ms < 1200) setTimeout(() => { if (current === "lobby") renderLobby(); }, 1500);
  }

  /* ---------- In evidenza: vetrina che scorre ---------- */
  function slides() {
    const out = [];
    Object.keys(window.SLOTSX || {}).forEach(id => {
      const c = SLOTSX[id], own = S.owned[id];
      out.push({ art: `<div class="art hx-art hx-${id}">${window.slotxArt ? slotxArt(id) : ""}</div>`, kick: own ? "Da giocare" : "Novità",
        title: c.name, sub: { x_tasselli: "Tasselli che spariscono, moltiplicatore fino a ×5", x_gemme: "8 gemme uguali ovunque e cascate", x_derby: "Gruppi di 5 attaccati, fino a ×10" }[id],
        cta: own ? "GIOCA" : `Sblocca: ${fmt(c.price)}`, go: () => own ? openSlotX(id) : go("hall") });
    });
    if (S.lastWheel !== today()) out.unshift({ art: `<div class="art fx-art-wheel"><span class="fx-spin">${document.querySelector('#hub [data-s="ruota"] .hi')?.innerHTML || ""}</span></div>`,
      kick: "Gratis oggi", title: "Ruota di Ippo", sub: "Un giro gratis: monete, stelle o un accessorio", cta: "GIRA", go: () => go("ruota") });
    out.push({ art: `<div class="art fx-art-mis">${document.querySelector('#hub [data-s="missioni"] .hi')?.innerHTML || ""}</div>`,
      kick: "Missioni", title: "Apri il forziere", sub: "Completa 3 missioni oggi e vinci un premio a sorpresa", cta: "VEDI", go: () => go("missioni") });
    return out;
  }
  function renderFeat() {
    let box = $("fxFeat");
    if (!box) {
      box = document.createElement("div"); box.id = "fxFeat"; box.className = "fx-feat";
      $("hub").insertAdjacentElement("afterend", box);
    }
    const list = slides();
    box.innerHTML = `<div class="fx-track">${list.map((s, i) => `
      <button class="fx-slide" data-i="${i}">${s.art}<div class="fx-txt"><span class="fx-kick">${s.kick}</span><b>${s.title}</b><small>${s.sub}</small><span class="fx-cta">${s.cta}</span></div></button>`).join("")}</div>
      <div class="fx-dots">${list.map((_, i) => `<i data-i="${i}"></i>`).join("")}</div>`;
    let k = 0;
    const track = box.querySelector(".fx-track"), dots = box.querySelectorAll(".fx-dots i");
    const show = i => { k = (i + list.length) % list.length; track.style.transform = `translateX(${-k * 100}%)`; dots.forEach((d, j) => d.classList.toggle("on", j === k)); };
    const auto = () => { clearInterval(T.feat); if (!calm) T.feat = setInterval(() => { if (current === "lobby" && !document.hidden) show(k + 1); }, 4500); };
    box.querySelectorAll(".fx-slide").forEach(b => b.onclick = () => { if (moved) return; tap(); list[+b.dataset.i].go(); });
    dots.forEach(d => d.onclick = () => { show(+d.dataset.i); auto(); });
    let sx = null, moved = false;
    track.addEventListener("pointerdown", e => { sx = e.clientX; moved = false; });
    track.addEventListener("pointermove", e => { if (sx != null && Math.abs(e.clientX - sx) > 10) moved = true; });
    track.addEventListener("pointerup", e => { if (sx == null) return; const d = e.clientX - sx; sx = null; if (Math.abs(d) > 40) { show(k + (d < 0 ? 1 : -1)); auto(); } setTimeout(() => moved = false, 50); });
    show(0); auto();
  }

  /* ---------- copertine dei giochi animate ---------- */
  const REEL_SYMS = ["s-seven", "s-heart", "s-star", "s-cherry", "s-bar"];
  function spinMiniReels() {
    const spans = document.querySelectorAll("#games .mini-cab .win span"); if (!spans.length) return;
    spans.forEach((sp, i) => {
      sp.classList.add("fx-rolling");
      setTimeout(() => {
        sp.classList.remove("fx-rolling");
        const s = Math.random() < .35 ? "s-heart" : REEL_SYMS[rnd(REEL_SYMS.length)];
        sp.innerHTML = use(s); sp.classList.remove("fx-land"); void sp.offsetWidth; sp.classList.add("fx-land");
      }, 700 + i * 260);
    });
  }

  /* ---------- entrata della pagina ---------- */
  function enter() {
    if (calm) return;
    const els = [document.querySelector("#lobby .hero"), $("bonusBox"), ...document.querySelectorAll("#hub .hb"), $("fxFeat"), ...document.querySelectorAll("#games .game")].filter(Boolean);
    els.forEach((el, i) => { el.classList.remove("fx-in"); el.style.animationDelay = (i * 45) + "ms"; void el.offsetWidth; el.classList.add("fx-in"); });
  }

  function stop() {
    clearInterval(T.bubble); clearInterval(T.reels); clearInterval(T.count); clearInterval(T.feat);
    cancelAnimationFrame(raf); raf = null;
  }
  function start() {
    stop();
    bindIppo(); renderFeat(); tick(); startSparks();
    T.count = setInterval(tick, 1000);
    if (!calm) {
      T.bubble = setInterval(() => { if (!document.hidden) sayNext(); }, 6000);
      T.reels = setInterval(() => { if (!document.hidden) spinMiniReels(); }, 5000);
      setTimeout(spinMiniReels, 900);
    }
    document.querySelectorAll("#games .game:not(.locked) .play").forEach((b, i) => { b.classList.add("fx-shine"); b.style.animationDelay = (i * 1.1) + "s"; });
    const bon = document.querySelector("#bonusBox .bonus:not(.used)"); if (bon) bon.classList.add("fx-ready");
    if (!entered) { entered = true; enter(); }
  }

  on("lobby", () => { if (current === "lobby") start(); else renderFeat(); });
  on("screen", id => { if (id === "lobby") { entered = false; start(); } else stop(); });
  document.addEventListener("visibilitychange", () => { if (!document.hidden && current === "lobby") startSparks(); });

  on("init", () => {
    const st = document.createElement("style");
    st.textContent = `
      .hero .clip .fx-sparks { position: absolute; inset: 0; width: 100%; height: 100%; }
      .hero > .clip::after { content: ""; position: absolute; top: 0; bottom: 0; width: 45%; left: -60%; background: linear-gradient(100deg, transparent, rgba(255,255,255,.07), transparent); animation: fxSweep 6s ease-in-out 1s infinite; }
      @keyframes fxSweep { 0%, 60% { left: -60%; } 100% { left: 120%; } }
      .hero .bubble.pop { animation: fxPop .45s cubic-bezier(.2,1.6,.4,1); }
      @keyframes fxPop { 0% { transform: scale(.4); opacity: 0; } 100% { transform: scale(1); opacity: 1; } }
      .hero .bubble { transform-origin: 100% 50%; }
      .ippo-dress.in-hero.hop, .hero .ippo.hop { animation: fxHop .7s cubic-bezier(.3,1.5,.5,1), ippoIdle 3.5s ease-in-out .7s infinite; }
      @keyframes fxHop { 0% { transform: none; } 30% { transform: translateY(-26px) rotate(-6deg) scale(1.04); } 55% { transform: translateY(0) scaleY(.94); } 75% { transform: translateY(-6px) rotate(3deg); } 100% { transform: none; } }
      .lvbar .fill { position: relative; overflow: hidden; }
      .lvbar .fill::after { content: ""; position: absolute; top: 0; bottom: 0; width: 40px; left: -40px; background: linear-gradient(90deg, transparent, rgba(255,255,255,.7), transparent); animation: fxBar 2.8s ease-in-out infinite; }
      @keyframes fxBar { 0%, 40% { left: -40px; } 100% { left: 110%; } }
      #bonusBox .bonus.fx-ready { animation: fxGlow 1.8s ease-in-out infinite; }
      #bonusBox .bonus.fx-ready .gift { animation: fxWiggle 2.2s ease-in-out infinite; transform-origin: 50% 80%; }
      @keyframes fxGlow { 50% { box-shadow: 0 0 0 2px rgba(255,255,255,.35), 0 0 26px rgba(80,174,58,.75); } }
      @keyframes fxWiggle { 0%, 70%, 100% { transform: rotate(0); } 76% { transform: rotate(-12deg) scale(1.08); } 84% { transform: rotate(10deg) scale(1.08); } 92% { transform: rotate(-5deg); } }
      #bonusBox .fx-count { display: block; font-size: 13px; color: var(--bp-grey-light); }
      #bonusBox .fx-count b { font-family: var(--f-display); font-weight: 800; font-size: 17px; color: #FFFFFF; font-variant-numeric: tabular-nums; letter-spacing: .3px; }
      #hub .hb .badge { animation: fxBadge 1.6s ease-in-out infinite; }
      @keyframes fxBadge { 0%, 100% { transform: scale(1); } 15% { transform: scale(1.25); } 30% { transform: scale(1); } }
      #hub .hb .hi svg, #hub .hb .hi img { animation: fxFloat 3.2s ease-in-out infinite; }
      #hub .hb:nth-child(2) .hi > * { animation-delay: .4s; } #hub .hb:nth-child(3) .hi > * { animation-delay: .8s; } #hub .hb:nth-child(4) .hi > * { animation-delay: 1.2s; }
      #hub .hb:has(.badge)[data-s="ruota"] .hi > * { animation: fxWiggle 2.4s ease-in-out infinite; }
      @keyframes fxFloat { 50% { transform: translateY(-4px); } }
      @keyframes fxRot { to { transform: rotate(360deg); } }
      /* vetrina */
      .fx-feat { position: relative; margin-top: 14px; border-radius: 20px; overflow: hidden; background: linear-gradient(135deg, #1A1A1A, #000); box-shadow: inset 0 0 0 1px rgba(255,255,255,.08), 0 10px 22px rgba(0,0,0,.45); touch-action: pan-y; }
      .fx-track { display: flex; transition: transform .55s cubic-bezier(.4,1.2,.4,1); }
      .fx-slide { flex: 0 0 100%; display: grid; grid-template-columns: 118px 1fr; min-height: 128px; text-align: left; color: #FFFFFF; }
      .fx-slide .art { height: 100%; min-height: 128px !important; display: flex; align-items: center; justify-content: center; overflow: hidden; position: relative; }
      .fx-slide .art .hx-tiles { grid-template-columns: repeat(2, 40px); gap: 6px; } .fx-slide .art .hx-tiles .tile { height: 40px !important; } .fx-slide .art .hx-tiles .tile .lab { font-size: 7px; }
      .fx-slide .art .hx-gems { transform: scale(.72); } .fx-slide .art .hx-derby { grid-template-columns: repeat(3, 26px); } .fx-slide .art .hx-derby img { width: 26px; height: 26px; }
      .fx-slide .art .big-head { width: 48px !important; height: 48px !important; }
      .fx-art-wheel, .fx-art-mis { background: radial-gradient(circle, #50AE3A, #1A1A1A 75%); }
      .fx-art-wheel svg, .fx-art-mis svg, .fx-art-wheel img, .fx-art-mis img { width: 84px; height: 84px; object-fit: contain; filter: drop-shadow(0 6px 8px rgba(0,0,0,.5)); }
      .fx-art-wheel .fx-spin { display: block; animation: fxWiggle 2.4s ease-in-out infinite; }
      .fx-txt { padding: 12px 14px 12px 12px; display: flex; flex-direction: column; gap: 2px; min-width: 0; }
      .fx-kick { align-self: flex-start; font-size: 10.5px; font-weight: 800; text-transform: uppercase; letter-spacing: .6px; padding: 2px 7px; border-radius: 6px; background: #C8102E; color: #FFFFFF; }
      .fx-txt b { font-family: var(--f-display); font-style: italic; font-weight: 900; font-size: 22px; line-height: 1.05; margin-top: 3px; }
      .fx-txt small { font-size: 12px; color: var(--bp-grey-light); line-height: 1.25; }
      .fx-cta { margin-top: auto; align-self: flex-start; padding: 5px 12px; border-radius: 9px; background: var(--green-gloss); font-family: var(--f-display); font-weight: 900; font-style: italic; font-size: 15px; }
      .fx-dots { position: absolute; right: 12px; top: 10px; display: flex; gap: 5px; }
      .fx-dots i { width: 7px; height: 7px; border-radius: 4px; background: rgba(255,255,255,.3); transition: width .3s, background .3s; cursor: pointer; }
      .fx-dots i.on { width: 18px; background: #50AE3A; }
      body.theme-giorno .fx-feat { background: linear-gradient(135deg, #FFFFFF, #f0f0f0); } body.theme-giorno .fx-slide { color: #1A1A1A; }
      /* copertine */
      #games .mini-cab .win span.fx-rolling svg { animation: fxRoll .12s linear infinite; }
      @keyframes fxRoll { 0% { transform: translateY(-60%); opacity: .2; filter: blur(1px); } 100% { transform: translateY(60%); opacity: .2; filter: blur(1px); } }
      #games .mini-cab .win span.fx-land svg { animation: fxLand .35s cubic-bezier(.3,1.6,.5,1); }
      @keyframes fxLand { 0% { transform: translateY(-30%); } 100% { transform: none; } }
      #games .mini-cab .win span { overflow: hidden; }
      #games .a-roulette canvas { animation: fxRot 14s linear infinite; }
      #games .art .cover3d { animation: fxFloat 3.4s ease-in-out infinite; }
      #games .game:nth-child(2n) .art .cover3d { animation-delay: .9s; }
      #games .a-bj .mini-cards { animation: fxFloat 3s ease-in-out infinite; }
      #games .a-shop .coin-pile svg { animation: fxFloat 2.6s ease-in-out infinite; }
      #games .a-shop .coin-pile svg:nth-child(2) { animation-delay: .5s; } #games .a-shop .coin-pile svg:nth-child(3) { animation-delay: 1s; }
      #games .play.fx-shine { position: relative; overflow: hidden; }
      #games .play.fx-shine::after { content: ""; position: absolute; top: 0; bottom: 0; width: 34%; left: -40%; background: linear-gradient(100deg, transparent, rgba(255,255,255,.55), transparent); transform: skewX(-18deg); animation: fxBtn 4.5s ease-in-out infinite; animation-delay: inherit; }
      @keyframes fxBtn { 0%, 75% { left: -40%; } 100% { left: 130%; } }
      /* entrata */
      .fx-in { animation: fxIn .5s cubic-bezier(.2,1.2,.4,1) both; }
      @keyframes fxIn { from { opacity: 0; transform: translateY(16px) scale(.98); } to { opacity: 1; transform: none; } }
      @media (max-width: 400px) { .fx-slide { grid-template-columns: 104px 1fr; } .fx-txt b { font-size: 20px; } }
    `;
    document.head.appendChild(st);
  });
})();
