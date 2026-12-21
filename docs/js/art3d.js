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
      body .pitch { height: 280px; }
      body .goal { top: 18px; }
      body #plCanvas { height: 330px; width: auto; }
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
      body .wheel-wrap2 { width: 300px; height: 300px; margin-top: 18px; }
      .wprev img { max-width: 100%; max-height: 100%; object-fit: contain; }
    `;
    document.head.appendChild(st);
  });
})();
