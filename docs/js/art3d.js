/* =========================================================
   GRAFICA 3D: fiches, sfondi dei giochi, accessori di Ippo.
   Solo aspetto: nessuna regola di gioco qui dentro.
   Le immagini sono in assets/3d/.
   ========================================================= */
(() => {
  const BG = n => `url("assets/3d/bg/${n}.webp")`;
  on("init", () => {
    const st = document.createElement("style");
    st.id = "art3d";
    st.textContent = `
      /* fiches 3D */
      body .chip { background: none; box-shadow: none; filter: drop-shadow(0 4px 3px rgba(0,0,0,.45)); }
      body .chip.chip::before { content: ""; inset: -3px; border-radius: 0; background-size: contain; background-position: center; background-repeat: no-repeat; -webkit-mask: none; mask: none; }
      body .chip::after { display: none; }
      body .chip span { color: #FFFFFF; text-shadow: 0 1px 2px rgba(0,0,0,.9), 0 0 4px rgba(0,0,0,.6); }
      body .chip.c10 span { color: #1A1A1A; text-shadow: 0 1px 0 rgba(255,255,255,.8); }
      body .chip.c10::before  { background-image: url("assets/3d/chips/c10.webp"); }
      body .chip.c25::before  { background-image: url("assets/3d/chips/c25.webp"); }
      body .chip.c50::before  { background-image: url("assets/3d/chips/c50.webp"); }
      body .chip.c100::before { background-image: url("assets/3d/chips/c100.webp"); }
      body .chip.c250::before { background-image: url("assets/3d/chips/c250.webp"); }
      body .chip.active { box-shadow: none; filter: drop-shadow(0 0 10px rgba(80,174,58,.95)) drop-shadow(0 8px 4px rgba(0,0,0,.4)); }

      /* sfondi delle slot */
      body .c5.t-stadium .cab-inner { background: linear-gradient(rgba(0,0,0,.25), rgba(0,0,0,.5)), ${BG("stadium")} center 30% / cover; }
      body .c5.t-natale .cab-inner { background: linear-gradient(rgba(0,0,0,.2), rgba(0,0,0,.45)), ${BG("natale")} center 40% / cover; }
      body .c5.t-natale .cab-inner::before { display: none; }
      body .c5.t-gladiatore .cab-inner { background: linear-gradient(rgba(0,0,0,.15), rgba(0,0,0,.45)), ${BG("roma")} center 40% / cover; }
      body .gx-x_gemme .gx-box { background: linear-gradient(rgba(0,0,0,.2), rgba(0,0,0,.45)), ${BG("gemme")} center / cover; }
      body .gx-x_tasselli .gx-box { background: linear-gradient(rgba(0,0,0,.15), rgba(0,0,0,.45)), ${BG("tasselli")} center 45% / cover; }
      body .gx-x_derby .gx-box { background: linear-gradient(rgba(0,0,0,.35), rgba(0,0,0,.6)), ${BG("stadium")} center 30% / cover; }

      /* tavoli */
      body .table-wrap { background: ${BG("felt")} center / 100% 100%; padding: 22px 18px; box-shadow: 0 10px 26px rgba(0,0,0,.5); }
      body .bj-table { background: ${BG("felt")} center / cover; }

      /* rigori: stadio di notte */
      body .pitch { background: linear-gradient(rgba(0,0,0,.05), rgba(0,0,0,.25)), ${BG("stadium")} center 32% / cover; }

      /* viaggio: mappa illustrata */
      body .map { background: ${BG("map")} center / cover; }
      body .map .road { stroke: rgba(0,0,0,.55); }
      body .tappa .lbl { width: auto; max-width: 140px; padding: 5px 9px; border-radius: 12px; background: rgba(0,0,0,.72); box-shadow: 0 4px 10px rgba(0,0,0,.35); backdrop-filter: blur(2px); }
      body .tappa .lbl span { color: rgba(255,255,255,.85); }

      /* gemme e lettere 3D */
      .gem img { width: 92%; height: 92%; object-fit: contain; }
      .hx-gems i img { width: 100%; height: 100%; object-fit: contain; }
      .tile img.ltr3d { width: 70%; height: 70%; }

      /* accessori di Ippo */
      .acc img { width: 100%; height: auto; display: block; filter: drop-shadow(0 2px 2px rgba(0,0,0,.35)); }
      body .acc-head.acc-cap { left: 45%; top: -7%; width: 36%; }
      body .acc-head.acc-laurel { left: 44%; top: -7.5%; width: 40%; }
      body .acc-eyes.acc-round { left: 46.5%; width: 24%; top: 6%; }
      body .acc-neck.acc-scarf { left: 36%; top: 23%; width: 37%; }
      body .ippo-dress.in-hero { height: 206px; }
      body .ippo-dress.big { height: 296px; }
      .wr-hint { text-align: center; font-size: 12.5px; color: var(--dim); margin: 6px 0 2px; }
      /* ===== GIOCHI A DUE FASI: puntata, poi solo il gioco ===== */
      body #rigori .pitch { height: 128px; transition: height .35s ease; }
      body #rigori.live .pitch { height: clamp(220px, calc(100vh - 275px), 400px); }
      body #rigori .goal { width: 84%; height: 52%; top: 8%; border-width: 5px; }
      body #rigori .keeper { left: 0; width: 100%; margin-left: 0; height: 86%; bottom: -2px; }
      body #rigori .keeper img { height: 100%; width: auto; }
      body #rigori .spot { bottom: 15%; }
      body #rigori .rg-ball { width: 13%; max-width: 50px; margin-left: -6.5%; bottom: 12%; }
      body #rigori:not(.live) .zones { pointer-events: none; }
      body #rigori .rg-dots { margin-top: 6px; }
      body #rigori .p5note { font-size: 11.5px; margin-top: 8px; }
      body #rigori #rgCash { margin-top: 6px; }
      body #hilo:not(.live) .hl-hist { display: none; }
      body #hilo .hl-table { padding: 10px 12px; }
      body #hilo .hl-card { margin: 6px 0; }
      body #hilo .hl-card .pc { height: 106px; width: auto; aspect-ratio: 5 / 7; }
      body #hilo.live .hl-card .pc { height: clamp(96px, calc(100vh - 395px), 168px); }
      body #hilo .hl-card .pc .pip { font-size: 46px; } body #hilo.live .hl-card .pc .pip { font-size: 60px; }
      body #hilo .hl-card .pc .corner { font-size: 24px; } body #hilo .hl-card .pc .corner i { font-size: 17px; }
      body #hilo .hl-hist { min-height: 42px; } body #hilo .hl-hist .pc { width: 30px; height: 42px; }
      body #hilo .hl-pot { font-size: 12px; }
      body #hilo .hl-btns { margin-top: 6px; } body #hilo .hl-btns button { height: 58px; }
      body #hilo #hlCash { margin-top: 8px; }
      body #gratta:not(.live) .t2area, body #gratta:not(.live) #grLive, body #gratta.live #grSetup { display: none; }
      body #gratta.live .t2area { width: min(100%, clamp(170px, calc(100vh - 345px), 300px)); }
      body #gratta .gr-btns { margin-top: 0; } body #gratta #grAll { margin-top: 8px; }
      body #gratta .gr-btns .cta { margin-top: 8px; }
      body .pl-board { padding: 5% 6.5% 4.5%; background: url("assets/3d/bg/plinko.webp") center / 100% 100% no-repeat; box-shadow: 0 10px 24px rgba(0,0,0,.5); border-radius: 24px; }
      body #plCanvas { height: clamp(180px, calc(100vh - 340px), 380px); width: auto; max-width: 100%; }
      body #plinko .p5note { font-size: 11.5px; margin-top: 8px; }
      body #gratta .gr-btns .cta { font-size: 16px; }
      body #bonusBox .bonus { overflow: hidden; } body #bonusBox .bonus .txt { min-width: 0; } body #bonusBox .bonus .txt strong { font-size: 17px; line-height: 1.05; }
      body .fx-slide .art img, body .fx-slide .art svg { max-width: 70px !important; max-height: 70px !important; }
      @media (max-height: 620px) { body #rigori .p5note, body #plinko .p5note { display: none; } }
      body .wheel-wrap2 { width: min(300px, calc(100vw - 48px), calc(100vh - 230px)); height: auto; aspect-ratio: 1; margin-top: 16px; }
      /* ===== ICONE DEI GIOCHI CON SFONDO (stile app) ===== */
      body #games .game .art { height: auto !important; aspect-ratio: 1 / .9; padding: 0; background: #111 !important; }
      body #games .game .art::before { display: none; }
      body #games .game .art img.tile3d, body .fx-slide .art img.tile3d { position: absolute; inset: 0; width: 100% !important; height: 100% !important; max-width: none !important; max-height: none !important; object-fit: cover; filter: none; }
      body #games .game .art::after { pointer-events: none; }
      body #games .game:not(.locked) .art::after { content: ""; position: absolute; inset: 0; background: linear-gradient(180deg, rgba(255,255,255,.14), transparent 35%, transparent 70%, rgba(0,0,0,.35)); }
      body #games .game.locked .art img.tile3d { filter: grayscale(.55) brightness(.62); }
      body #games .game.wide .art { aspect-ratio: auto; min-height: 112px; }
      body #games .game.wide[data-g="shop"] .art { aspect-ratio: 1 / .9; min-height: 0; }
      body #games .game { box-shadow: 0 6px 14px rgba(0,0,0,.45), inset 0 0 0 1px rgba(255,255,255,.08); }
      body .fx-slide .art.fx-art-wheel, body .fx-slide .art.fx-art-mis { background: #111; }
      /* ===== CALMO: niente rimbalzi continui ===== */
      body .screen.active { animation: fadein .2s ease-out; }
      body .fx-in { animation: fadein .3s ease-out both !important; }
      body .hero .ippo, body .ippo-dress.in-hero, body .ippo-dress.in-hero.hop, body .hero .ippo.hop { animation: none !important; }
      body #hub .hb .hi svg, body #hub .hb .hi img, body #hub .hb .hi > *, body #hub .hb .badge { animation: none !important; }
      body #games .art .cover3d, body #games .a-shop .coin-pile svg { animation: none !important; }
      body .bonus .gift, body #bonusBox .bonus.fx-ready .gift { animation: none !important; }
      body .hero .bubble.pop { animation: fadein .3s ease-out; }
      body .fx-track { transition: transform .45s ease; }
      body .fx-art-wheel .fx-spin { animation: none; }
      /* ===== HOME COMPATTA ===== */
      body #lobby .hero { min-height: 118px; padding: 12px 16px 12px; margin-top: 26px; }
      body #lobby .hero .label { font-size: 12px; }
      body #lobby .hero .big { font-size: 46px; }
      body #lobby .hero .unit { font-size: 16px; }
      body #lobby .hero .ippo { height: 146px; }
      body #lobby .ippo-dress.in-hero { height: 158px; }
      body #lobby .hero .bubble { right: 112px; top: -20px; font-size: 14px; }
      body #lobby .lvbar { margin-top: 6px; }
      body #bonusBox .bonus { margin-top: 10px; padding: 8px 10px 8px 12px; }
      body #bonusBox .bonus .gift { width: 36px; height: 36px; }
      body #bonusBox .bonus .txt { font-size: 12.5px; } body #bonusBox .bonus .txt strong { font-size: 19px; }
      body #hub { margin-top: 10px; gap: 6px; }
      body #hub .hb { padding: 7px 2px 6px; border-radius: 14px; }
      body #hub .hb .hi img { width: 36px; height: 36px; margin-top: -2px; }
      body #hub .hb b { font-size: 14px; } body #hub .hb small { font-size: 9.5px; }
      body .fx-feat { margin-top: 10px; }
      body .fx-slide { position: relative; grid-template-columns: 92px 1fr; min-height: 92px; height: 92px; }
      body .fx-slide .art { min-height: 92px !important; height: 92px; }
      body .fx-slide .art .slot3d, body .fx-art-wheel img, body .fx-art-mis img { width: 70px; height: 70px; max-height: 70px; }
      body #bonusBox .bonus .go { flex: none; padding: 0 12px; font-size: 17px; }
      body .fx-txt { padding: 9px 76px 9px 10px; gap: 1px; justify-content: center; }
      body .fx-kick { font-size: 9.5px; padding: 1px 6px; }
      body .fx-txt b { font-size: 18px; margin-top: 2px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
      body .fx-txt small { font-size: 11px; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
      body .fx-cta { position: absolute; right: 10px; bottom: 12px; margin: 0; font-size: 13px; padding: 6px 10px; white-space: nowrap; max-width: 70px; overflow: hidden; text-overflow: ellipsis; }
      body .fx-dots { top: 8px; right: 12px; }
      body #lobby .section-title { margin: 14px 0 8px; font-size: 21px; }
      body #games { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; }
      body #games .game { border-radius: 16px; }
      body #games .game .art { height: 84px; }
      body #games .game .art .cover3d { width: 84%; max-width: 80px; }
      body #games .game .meta { padding: 6px 7px 8px; }
      body #games .game .name { font-size: 15px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
      body #games .game .desc { display: none; }
      body #games .game .play, body #games .game .price { margin-top: 6px; height: 28px; line-height: 28px; font-size: 14px; border-radius: 9px; gap: 4px; }
      body #games .game .price svg { width: 13px; height: 13px; }
      body #games .game.wide { grid-column: 1 / -1; display: flex; }
      body #games .game.wide .art { flex: 0 0 42%; min-height: 104px; height: auto; }
      body #games .game.wide .art .cover3d { max-width: 112px; }
      body #games .game.wide .meta { padding: 10px 12px; }
      body #games .game.wide .name { font-size: 24px; }
      body #games .game.wide .desc { display: block; min-height: 0; font-size: 11.5px; }
      body #games .game.wide .play, body #games .game.wide .btn-dark.play { height: 32px !important; line-height: 32px !important; font-size: 17px; }
      body #games .game.wide[data-g="shop"] { grid-column: auto; display: block; }
      body #games .game.wide[data-g="shop"] .art { min-height: 0; height: 84px; }
      body #games .game.wide[data-g="shop"] .meta { padding: 6px 7px 8px; } body #games .game.wide[data-g="shop"] .name { font-size: 16px; }
      body #games .game.wide[data-g="shop"] .desc { display: none; }
      body #games .game.wide[data-g="shop"] .play { height: 28px !important; line-height: 28px !important; font-size: 14px; }
      body #games .game.wide .desc { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
      body #lobby .records { display: none; }
      /* footer: stesso testo, meno spazio */
      body footer { padding: 5px 12px calc(5px + env(safe-area-inset-bottom)); font-size: 9.5px; line-height: 1.3; }
      body .app { padding-bottom: calc(52px + env(safe-area-inset-bottom)); }
      /* ===== COMPATTO: meno scroll nei giochi ===== */
      body .screen .result { margin-top: 6px; min-height: 28px; font-size: 20px; }
      body .screen .chips-wrap { margin-top: 8px; padding: 7px 8px 9px; }
      body .screen .chips-wrap .lbl { margin-bottom: 5px; font-size: 11.5px; }
      body .screen .chips .chip { width: 46px; height: 46px; }
      body .screen .cta { margin-top: 10px; height: 54px; font-size: 27px; }
      body .art .slot3d { width: 92%; max-height: 150px; object-fit: contain; filter: drop-shadow(0 8px 10px rgba(0,0,0,.6)); }
      body .fx-slide .art .slot3d { width: 104px; max-height: 104px; }
      body .hall-card .art.h3d::before, body .hall-card .art.h3d::after, body .hall-card .art.hx-art::before, body .hall-card .art.hx-art::after { display: none; }
      body .gr-btns { grid-template-columns: minmax(0, 1.3fr) minmax(0, 1fr); } body .gr-btns .cta { font-size: 19px; padding: 0 6px; white-space: nowrap; }
      /* roulette */
      body #roulette .wheel-box { width: 170px; height: 170px; }
      body #roulette.focus .wheel-box { width: min(100%, 340px); height: min(calc(100vw - 28px), 340px); }
      body #roulette .table-wrap { margin-top: 6px; padding: 14px 14px; }
      body .rtable { grid-template-rows: 32px repeat(12, 27px) 30px; }
      body .rtable .rc { font-size: 16px; } body .rtable .rc.n .disc { width: 23px; height: 23px; } body .rtable .rc.zero { font-size: 19px; }
      body #roulette .bet-bar { margin-top: 8px; }
      body #roulette .rou-dock { position: sticky; bottom: 44px; z-index: 6; margin: 0 -14px; padding: 4px 14px 8px; background: linear-gradient(rgba(26,26,26,0), #1A1A1A 16px); }
      /* slot */
      body .cab-inner { padding: 8px 10px 12px; }
      body .gx .gx-mults { margin: 0 0 4px; min-height: 26px; }
      /* rigori, plinko, alta o bassa, blackjack */
      body .hl-table { padding: 12px 14px; }
      body .bj-table { padding: 14px 14px 10px; }
      body .bj-table .arc { margin: 4px 0; }
      body .hand { min-height: 92px; margin-top: 4px; }
      body .hand .pc { width: 62px; height: 88px; }
      /* gratta */
      body .ticket2 { padding: 10px 12px; }
      body .t2head { margin-bottom: 6px; } body .t2head img { width: 42px; } body .t2head b { font-size: 24px; }
      body .t2area { width: min(100%, 272px); margin: 0 auto; }
      body .t2legend { margin-top: 6px; font-size: 12px; gap: 2px 8px; }
      /* ruota di Ippo */
      body .wheel-hub { width: 88px; height: 88px; }
      body .wheel-ippo { width: 60px; height: 60px; border-radius: 50%; overflow: hidden; object-fit: cover; object-position: 50% 30%; transform: translate(-50%,-50%);
        background: radial-gradient(circle at 50% 35%, #7FD86A, #3A903D 70%); box-shadow: inset 0 0 0 3px #F7D46B, 0 2px 4px rgba(0,0,0,.45); padding: 4px 3px 0; box-sizing: border-box; }
      .wprev img { max-width: 100%; max-height: 100%; object-fit: contain; }
    `;
    document.head.appendChild(st);
  });
})();
