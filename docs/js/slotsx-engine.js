/* =========================================================
   MOTORE SLOT A GRIGLIA con cascate (i simboli vincenti spariscono
   e ne cadono di nuovi dall'alto). Tre meccaniche:
   - "ways":    a tasselli, vincono simboli uguali su rulli adiacenti da sinistra
   - "scatter": a cascata, vincono 8 o più simboli uguali ovunque
   - "cluster": a gruppi, vincono 5 o più simboli uguali attaccati
   Logica pura: usata dal gioco e dalle simulazioni del ritorno medio.
   ========================================================= */
(function (root) {
  const SLOTSX = {
    x_tasselli: {
      name: "Tasselli di Ippo", type: "ways", cols: 5, rows: 4, price: 6000, divisor: 20,
      mults: [1, 2, 3, 5], fsMults: [2, 4, 6, 10], fsCount: 10, scatterNeed: 3,
      syms: {
        ippo:   { w: 3,  pay: [0, 0, 35, 70, 140] },
        heart:  { w: 5,  pay: [0, 0, 20, 45, 90] },
        seven:  { w: 6,  pay: [0, 0, 14, 28, 55] },
        star:   { w: 8,  pay: [0, 0, 9, 18, 35] },
        bar:    { w: 9,  pay: [0, 0, 5, 10, 20] },
        cherry: { w: 10, pay: [0, 0, 3.5, 7, 14] },
        a:      { w: 11, pay: [0, 0, 2, 4, 8] },
        k:      { w: 11, pay: [0, 0, 2, 4, 8] },
        q:      { w: 12, pay: [0, 0, 2, 4, 8] },
        j:      { w: 12, pay: [0, 0, 2, 4, 8] },
        wild:   { w: 1.6, wild: true, reels: [1, 2, 3] },
        bonus:  { w: 1.4, scatter: true },
      },
    },
    x_gemme: {
      name: "Gemme di Ippo", type: "scatter", cols: 6, rows: 5, price: 10000, min: 8,
      fsCount: 10, scatterNeed: 4,
      syms: {
        heart:   { w: 4,  pay: [14, 35, 70] },
        ruby:    { w: 6,  pay: [3.5, 14, 35] },
        emerald: { w: 7,  pay: [2.8, 7, 20] },
        diamond: { w: 8,  pay: [2, 3, 16] },
        onyx:    { w: 9,  pay: [1.4, 2, 14] },
        moon:    { w: 10, pay: [1.1, 1.6, 11] },
        drop:    { w: 11, pay: [0.7, 1.4, 7] },
        tri:     { w: 12, pay: [0.5, 1.2, 5.5] },
        bonus:   { w: 1.4, scatter: true },
      },
    },
    x_derby: {
      name: "Ippo Derby", type: "cluster", cols: 7, rows: 7, price: 15000, min: 5,
      syms: {
        cup:   { w: 5,  pay: [2.4, 3.5, 5, 7, 12, 24, 60, 120] },
        ball:  { w: 7,  pay: [1.4, 2.4, 3.5, 5, 7, 14, 35, 70] },
        scarf: { w: 8,  pay: [1.2, 1.9, 2.4, 3.5, 5, 9, 24, 48] },
        flag:  { w: 9,  pay: [0.9, 1.4, 1.9, 2.8, 3.5, 7, 14, 28] },
        timer: { w: 10, pay: [0.7, 1.2, 1.4, 2.4, 2.8, 4.7, 9.4, 19] },
        light: { w: 10, pay: [0.5, 0.9, 1.2, 1.9, 2.4, 3.5, 7, 14] },
        var:   { w: 11, pay: [0.5, 0.9, 1.2, 1.9, 2.4, 3.5, 7, 14] },
        wild:  { w: 1.15, wild: true },
      },
      mults: [1, 2, 3, 4, 5, 6, 8, 10],
    },
  };

  function pick(cfg, col, rnd) {
    let tot = 0; const list = [];
    for (const [k, s] of Object.entries(cfg.syms)) {
      if (s.reels && !s.reels.includes(col)) continue;
      tot += s.w; list.push([k, s.w]);
    }
    let r = rnd() * tot;
    for (const [k, w] of list) { r -= w; if (r < 0) return k; }
    return list[list.length - 1][0];
  }
  function fill(cfg, rnd) {
    return Array.from({ length: cfg.cols }, (_, c) => Array.from({ length: cfg.rows }, () => pick(cfg, c, rnd)));
  }

  /* trova le vincite: ritorna { win (in puntate), cells: Set "c,r", parts: [{sym,count,value}] } */
  function evaluate(cfg, g) {
    const cells = new Set(), parts = []; let win = 0;
    const S = cfg.syms;
    if (cfg.type === "ways") {
      for (const [sym, s] of Object.entries(S)) {
        if (s.wild || s.scatter) continue;
        let ways = 1, n = 0; const hit = [];
        for (let c = 0; c < cfg.cols; c++) {
          const rows = []; g[c].forEach((x, r) => { if (x === sym || S[x].wild) rows.push(r); });
          if (!rows.length) break;
          ways *= rows.length; n++; hit.push(rows.map(r => c + "," + r));
        }
        if (n >= 3 && s.pay[n - 1]) {
          const v = s.pay[n - 1] * ways / cfg.divisor;
          win += v; parts.push({ sym, count: n, ways, value: v }); hit.forEach(a => a.forEach(k => cells.add(k)));
        }
      }
    } else if (cfg.type === "scatter") {
      const cnt = {};
      g.forEach(col => col.forEach(x => { cnt[x] = (cnt[x] || 0) + 1; }));
      for (const [sym, n] of Object.entries(cnt)) {
        const s = S[sym]; if (s.scatter || n < cfg.min) continue;
        const v = s.pay[n >= 12 ? 2 : n >= 10 ? 1 : 0];
        win += v; parts.push({ sym, count: n, value: v });
        g.forEach((col, c) => col.forEach((x, r) => { if (x === sym) cells.add(c + "," + r); }));
      }
    } else if (cfg.type === "cluster") {
      const C = cfg.cols, R = cfg.rows;
      for (const [sym, s] of Object.entries(S)) {
        if (s.wild) continue;
        const seen = new Set();
        for (let c = 0; c < C; c++) for (let r = 0; r < R; r++) {
          if (g[c][r] !== sym || seen.has(c + "," + r)) continue;
          const stack = [[c, r]], grp = [], local = new Set([c + "," + r]);
          while (stack.length) {
            const [a, b] = stack.pop(); grp.push(a + "," + b);
            if (g[a][b] === sym) seen.add(a + "," + b);
            [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dy]) => {
              const x = a + dx, y = b + dy, k = x + "," + y;
              if (x < 0 || y < 0 || x >= C || y >= R || local.has(k)) return;
              if (g[x][y] === sym || S[g[x][y]].wild) { local.add(k); stack.push([x, y]); }
            });
          }
          const real = grp.filter(k => { const [a, b] = k.split(",").map(Number); return g[a][b] === sym; }).length;
          if (grp.length >= cfg.min && real >= 2) {
            const i = Math.min(s.pay.length - 1, grp.length >= 15 ? 7 : grp.length >= 12 ? 6 : grp.length >= 10 ? 5 : grp.length - cfg.min);
            const v = s.pay[i];
            win += v; parts.push({ sym, count: grp.length, value: v }); grp.forEach(k => cells.add(k));
          }
        }
      }
    }
    return { win, cells, parts };
  }
  function countScatter(cfg, g) { let n = 0; g.forEach(col => col.forEach(x => { if (cfg.syms[x].scatter) n++; })); return n; }

  /* fa cadere i simboli rimasti e riempie dall'alto. Ritorna la nuova griglia e, per ogni colonna, quanti sono nuovi */
  function collapse(cfg, g, cells, rnd) {
    const ng = [], fresh = [];
    for (let c = 0; c < cfg.cols; c++) {
      const keep = g[c].filter((x, r) => !cells.has(c + "," + r));
      const add = cfg.rows - keep.length;
      ng.push([...Array.from({ length: add }, () => pick(cfg, c, rnd)), ...keep]);
      fresh.push(add);
    }
    return { grid: ng, fresh };
  }

  /* un giro completo con tutte le cascate. fs = stato giri gratis (o null). Ritorna i passi per l'animazione */
  function playSpin(cfg, rnd, fs) {
    let g = fill(cfg, rnd); const steps = [{ grid: g }]; let total = 0, k = 0;
    for (;;) {
      const ev = evaluate(cfg, g);
      if (!ev.win) break;
      let mult = 1;
      if (cfg.type === "ways") { const m = fs ? cfg.fsMults : cfg.mults; mult = m[Math.min(k, m.length - 1)]; }
      if (cfg.type === "cluster") mult = cfg.mults[Math.min(k, cfg.mults.length - 1)];
      if (cfg.type === "scatter" && fs) { fs.mult += 1; mult = fs.mult; }
      const w = ev.win * mult; total += w;
      const col = collapse(cfg, g, ev.cells, rnd);
      steps.push({ hit: ev.cells, parts: ev.parts, mult, win: w, grid: col.grid, fresh: col.fresh });
      g = col.grid; k++;
      if (k > 60) break;
    }
    const scatters = cfg.syms.bonus ? Math.max(countScatter(cfg, steps[0].grid), countScatter(cfg, g)) : 0;
    return { steps, total, scatters, triggers: cfg.scatterNeed ? scatters >= cfg.scatterNeed : false };
  }

  const api = { SLOTSX, fill, evaluate, collapse, playSpin, countScatter };
  if (typeof module !== "undefined") module.exports = api; else Object.assign(root, api);
})(typeof window !== "undefined" ? window : globalThis);
