/* ARMADILHAS E ISCAS em voxel fino. São objetos de cena: só a aparência (as regras de jogo estão em armadilhas.js).
   Nada aqui ensina a montar coisa alguma.
   Cada modelo é esculpido uma vez, em centímetros (x = lado, z = frente, y = altura), vira uma peça só e é
   reaproveitado. O que se mexe (ondas, luz, chama, latas balançando) é desenhado à parte.
   Carregado depois de armadilhas.js; precisa de armas-finas.js. */
(() => {
  if (typeof Armadilhas !== 'object' || typeof ArmaFina !== 'object') return;
  const {grade, C, dado, mancha3, fra, entre, interp, madeira, liso, tinta, corda, fitaEnrolada} = ArmaFina.oficina;

  /* ---------------------------------------------------------------- do voxel para a peça */
  const FACES = [[[0,1,0], [[0,1,0],[1,1,0],[1,1,1],[0,1,1]]], [[0,-1,0], [[0,0,0],[0,0,1],[1,0,1],[1,0,0]]], [[0,0,-1], [[0,0,0],[1,0,0],[1,1,0],[0,1,0]]],
    [[0,0,1], [[1,0,1],[0,0,1],[0,1,1],[1,1,1]]], [[-1,0,0], [[0,0,1],[0,0,0],[0,1,0],[0,1,1]]], [[1,0,0], [[1,0,0],[1,0,1],[1,1,1],[1,1,0]]]];
  const MODELOS = {}, prontos = new Map();
  /* limites = [x0, x1, z0, z1, y0, y1] em cm; v = tamanho do cubinho */
  const modelo = (nome, limites, v, esculpir) => { MODELOS[nome] = {limites, v, esculpir}; };
  function quadsDe(nome){
    let q = prontos.get(nome);
    if (!q){
      const M = MODELOS[nome], G = grade(...M.limites, [M.v, M.v, M.v]); M.esculpir(G);
      q = [];
      for (const [x0, x1, z0, z1, y0, y1, mat] of G.caixas()){
        const cor = ARMA_CORES[mat], a = [x0 / 100, y0 / 100, z0 / 100], b = [x1 / 100, y1 / 100, z1 / 100];
        for (const [n, pts] of FACES) q.push({v:pts.map(p => [p[0] ? b[0] : a[0], p[1] ? b[1] : a[1], p[2] ? b[2] : a[2]]), n, cor});
      }
      prontos.set(nome, q);
    }
    return q;
  }

  /* ---------------------------------------------------------------- os materiais (as cores seguem a posição em cm) */
  const mad = (f = 'mad') => (x, z, y) => madeira(f)(x * .45, z * .5, y * .5);
  const metal = (f = 'fer') => (x, z, y) => { const m = mancha3(x, z, y, 2.2); return C[f][m < .66 ? 0 : m < .85 ? 1 : 2]; };
  const enferrujado = (base = 'fer', quanto = .28) => (x, z, y) => mancha3(x * .8, z, y, 2.6) < quanto ? C.oxi[mancha3(x, z, y, 1.3) < .5 ? 0 : 2] : metal(base)(x, z, y);
  const plastico = f => (x, z, y) => { const m = mancha3(x, z, y, 2.8); return C[f][m < .8 ? 0 : m < .92 ? 1 : 2]; };
  const trancado = (x, z, y) => C.cor[Math.floor((x + z + y * 2) / 1.5) % 2 ? 0 : mancha3(x, z, y, 1.5) < .3 ? 1 : 2];

  /* um bloco com as quinas arredondadas */
  function caixa(G, x0, x1, z0, z1, y0, y1, pinta, quina = 0){
    const p = typeof pinta === 'function' ? pinta : () => pinta;
    G.forma(x0, x1, z0, z1, y0, y1, (x, z, y) => {
      if (quina){ const a = Math.max(0, Math.max(x0 + quina - x, x - (x1 - quina))), b = Math.max(0, Math.max(z0 + quina - z, z - (z1 - quina))); if (a * a + b * b > quina * quina) return undefined; }
      return p(x, z, y);
    });
  }
  /* um disco ou cilindro em pé: centro (cx, cz), raio r, de y0 a y1 */
  function em_pe(G, cx, cz, r, y0, y1, pinta, oco = 0){
    const p = typeof pinta === 'function' ? pinta : () => pinta;
    G.forma(cx - r, cx + r, cz - r, cz + r, y0, y1, (x, z, y) => { const d = Math.hypot(x - cx, z - cz); return d <= r && d >= oco ? p(x, z, y, d) : undefined; });
  }
  /* um graveto, cabo ou arame entre dois pontos [x, z, y] */
  const vara = (G, a, b, r, pinta, r1 = r) => G.linha(a, b, r, typeof pinta === 'function' ? pinta : () => pinta, r1);
  const caminho = (G, pts, r, pinta) => G.caminho(pts, r, typeof pinta === 'function' ? pinta : () => pinta);
  const fio = (G, pts, cor) => G.fio(pts, typeof cor === 'function' ? cor : () => cor);
  /* uma estaca fincada, com a ponta batida em cima */
  function estaca(G, x, z, alto, r = 2.6){
    vara(G, [x, z, -1], [x, z, alto - 1.5], r, mad('mad2'));
    em_pe(G, x, z, r * 1.25, alto - 2.2, alto, (a, b, y, d) => C.topo[fra(d / 1.1) < .3 ? 1 : d < .7 ? 3 : 0]);
  }
  /* um prego em pé, com a ponta clara */
  function prego(G, x, z, y0, y1, torto = 0){
    vara(G, [x, z, y0], [x + torto, z, y1 - 1.6], .62, enferrujado('cza', .16));
    vara(G, [x + torto, z, y1 - 1.8], [x + torto * 1.1, z, y1], .5, C.aco[2], .25);
    em_pe(G, x, z, 1.15, y0 - .4, y0 + .4, C.oxi[3]);
  }
  /* uma mancha achatada de líquido, de borda irregular */
  function poca(G, rx, rz, alto, corpo, brilho){
    G.forma(-rx * 1.25, rx * 1.25, -rz * 1.3, rz * 1.3, 0, alto, (x, z, y) => {
      const a = Math.atan2(z / rz, x / rx), borda = 1 + .13 * Math.sin(a * 3 + 1) + .1 * Math.sin(a * 5 + 2.4) + .06 * Math.sin(a * 11), d = Math.hypot(x / rx, z / rz) / borda;
      if (d > 1 || (y > alto * .5 && d > .8)) return undefined;
      return brilho(x, z, d) ?? corpo(x, z, y, d);
    });
  }

  /* ================================================================ AS QUE JÁ EXISTIAM */
  /* ---- a isca: um celular velho */
  for (const [nome, tela] of [['isca', ['tel', 0]], ['isca_toca', ['vrd', 0]], ['isca_muda', ['pre', 3]]]) modelo(nome, [-6, 6, -12, 11, 0, 5.4], .6, G => {
    caixa(G, -4.6, 4.6, -9, 9, 0, 3.4, (x, z, y) => y > 2.7 && (Math.abs(x) > 4.0 || Math.abs(z) > 8.4) ? C.cza[1] : plastico('pre')(x, z, y), 1.8);
    caixa(G, -3.6, 3.6, -2.0, 7.2, 3.4, 4.0, (x, z) => Math.abs(x) > 3.0 || z > 6.6 || z < -1.4 ? C.esc[3] : nome === 'isca_toca' ? C.vrd[Math.abs(Math.abs(z - 2.4) - 1.6) < .5 && Math.abs(x) < 2.2 ? 3 : 0] : C[tela[0]][x + z * .5 < -1 ? 2 : tela[1]]);
    fio(G, [[-3, 6, 3.9], [-.4, 3.4, 3.9], [.6, 3.9, 3.9], [2.9, .4, 3.9]], C.cza[5]); fio(G, [[-.4, 3.4, 3.9], [-1.6, .2, 3.9]], C.cza[5]);   /* a tela rachada */
    caixa(G, -1.4, 1.4, 7.7, 8.3, 3.4, 3.8, C.esc[4]);                                                                             /* o alto-falante */
    for (let i = 0; i < 4; i++) for (let k = 0; k < 3; k++) caixa(G, -3 + k * 2.2, -1.4 + k * 2.2, -8 + i * 1.5, -7 + i * 1.5, 3.4, 4.0, C.cza[(i === 3 && k !== 1) ? 3 : 2]);
    caixa(G, -3.1, -1.5, -2.0, -1.0, 3.4, 4.0, C.vrd[3]); caixa(G, 1.3, 2.9, -2.0, -1.0, 3.4, 4.0, C.ver[1]);
    for (const z of [2, 4.4]) caixa(G, 4.5, 5.2, z, z + 1.6, 1.2, 2.4, C.cza[0]);
    G.pintar(-5, 5, -5.2, -3.4, 0, 3.6, (x, z, y) => y > 2.8 || Math.abs(x) > 3.9 ? fitaEnrolada(1.6, 'fit')(x, z, y) : undefined);
    caminho(G, [[-3.6, -9, 1.7], [-4.8, -10.2, .8], [-3.2, -10.6, .6], [-1.6, -9.2, 1.5]], .55, C.lon[0]);
  });
  /* ---- a lata de pregos (só a aparência: uma lata com pregos colados por fora) */
  modelo('pregos', [-20, 20, -20, 20, 0, 36], 1.0, G => {
    em_pe(G, 0, 0, 8.4, 1.4, 22.6, (x, z, y) => {
      if (y > 7.5 && y < 16.5){ if (y > 15 || y < 9) return C.bra[1]; const a = Math.atan2(z, x); return Math.abs(y - 12) < 1.1 && fra(a * 2.2) < .6 ? C.bra[0] : C.ver[mancha3(x, z, y, 3) < .75 ? 0 : 1]; }
      return fra(y / 3.2) < .24 ? C.cza[3] : enferrujado('cza', .14)(x, z, y);
    });
    for (const y of [0, 22.4]) em_pe(G, 0, 0, 9.4, y, y + 2.0, (x, z, c, d) => d > 7.6 ? C.cza[2] : C.fer[d < 2 ? 3 : 0]);
    for (let n = 0; n < 16; n++){
      const a = n * 2.399, y = 4 + (n * 7) % 17, r = 8.2, comp = 6.8 + (n % 3);
      vara(G, [Math.cos(a) * r, Math.sin(a) * r, y], [Math.cos(a) * (r + comp), Math.sin(a) * (r + comp), y + ((n % 3) - 1) * 2], .75, enferrujado('cza', .2));
      vara(G, [Math.cos(a) * (r + comp - 1), Math.sin(a) * (r + comp - 1), y + ((n % 3) - 1) * 1.8], [Math.cos(a) * (r + comp + 1.4), Math.sin(a) * (r + comp + 1.4), y + ((n % 3) - 1) * 2.2], .55, C.aco[2], .2);
    }
    for (const [x, z] of [[-4, 2], [3, -3.4], [1.4, 4.6], [-1.6, -4.2], [4.8, 1.4]]) prego(G, x, z, 24.4, 33 + ((x + z) % 3));
    G.forma(-9.5, 9.5, -9.5, 9.5, 17.6, 19.8, (x, z, y) => { const d = Math.hypot(x, z); return d > 8.2 && d < 9.3 ? fitaEnrolada(1.8, 'pre')(x, z, y) : undefined; });
    caixa(G, 3.6, 7.2, 3.6, 7.2, 24.4, 26.4, C.esc[0], 1);                                                                          /* a luzinha */
  });
  /* ---- armadilha de urso (e a grande) */
  function mandibulas(G, k, fechada, dentes, ferro){
    const R = 19 * k;
    caixa(G, -26 * k, 26 * k, -3.6, 3.6, 0, 2.6, metal('esc'));
    for (const s of [-1, 1]){
      em_pe(G, s * 28 * k, 0, 5.2 * k, 0, 4.4, (x, z, y, d) => d > 3.4 * k ? ferro(x, z, y) : C.esc[fra(d / 1.3) < .45 ? 3 : 0]);       /* as molas */
      /* cada mandíbula é um arco: deitado quando aberta, em pé quando fecha */
      const ang = fechada ? 1.36 : .07, pts = [];
      for (let i = 0; i <= 14; i++){ const t = i / 14 * Math.PI, rx = Math.cos(t) * R, rr = Math.sin(t) * R; pts.push([rx, s * (rr * Math.cos(ang) + (fechada ? 1.2 : 0)), 3 + rr * Math.sin(ang)]); }
      caminho(G, pts, 1.75 * k, ferro);
      for (let i = 1; i < dentes; i++){
        const t = i / dentes * Math.PI, rx = Math.cos(t) * R, rr = Math.sin(t) * R, base = [rx, s * (rr * Math.cos(ang) + (fechada ? 1.2 : 0)), 3 + rr * Math.sin(ang)];
        const alvo = fechada ? [rx * .96, -s * 1.6, base[2] + .6] : [rx * .9, s * rr * .86, base[2] + 7.4 * k];
        vara(G, base, alvo, 1.2 * k, enferrujado('cza', .22), .35);
      }
    }
    if (!fechada){ em_pe(G, 0, 0, 7.4 * k, 2.6, 4.2, (x, z, y, d) => d > 6 * k ? C.fer[4] : C.oxi[fra(d / 2) < .3 ? 3 : mancha3(x, z, y, 2) < .5 ? 0 : 1]); em_pe(G, 0, 0, 1.6, 4.2, 5.2, C.cza[2]); }
    /* a corrente e a estaca */
    for (let i = 0; i < 6; i++){
      const x = 33 * k + i * 4.2, z = i * 2.2;
      G.forma(x - 3.2, x + 3.2, z - 3.2, z + 3.2, 0, 4.2, (a, b, y) => { const u = (a - x) * .88 + (b - z) * .47, v = -(a - x) * .47 + (b - z) * .88, d = Math.hypot(u / 2.9, (i % 2 ? (y - 2) : v) / 1.9); return d <= 1 && d > .52 && Math.abs(i % 2 ? v : y - 1.2) < 1.0 ? enferrujado('fer', .2)(a, b, y) : undefined; });
    }
    estaca(G, 33 * k + 26, 13, 11, 2.2);
  }
  modelo('urso', [-36, 66, -26, 26, 0, 27], 1.1, G => mandibulas(G, 1, false, 9, enferrujado('fer', .22)));
  modelo('urso_disparada', [-36, 66, -26, 26, 0, 27], 1.1, G => mandibulas(G, 1, true, 9, enferrujado('fer', .22)));
  /* ---- tábua com pregos */
  function tabuaComPregos(G, gasta){
    caixa(G, -52, 52, -12, 12, .4, 5.2, (x, z, y) => {
      if (Math.abs(x) > 50.4) return C.topo[fra(Math.hypot(z, y - 2.8) / 2.4) < .3 ? 1 : 0];
      const veio = fra(z * .24 + Math.sin(x * .07) * .8);
      return veio < .1 ? C.mad2[3] : veio < .17 ? C.mad[3] : C.mad[mancha3(x * .35, z, y, 4) < .22 ? 1 : mancha3(x, z, y, 5) > .86 ? 2 : 0];
    });
    for (const [x, z, r] of [[-31, 3, 3.2], [14, -4, 2.6], [41, 5, 2]]) G.pintar(x - r * 2, x + r * 2, z - r, z + r, 0, 6, (a, b, y) => { const d = Math.hypot((a - x) / 1.9, b - z); return d < r * .5 ? C.mad2[4] : d < r ? C.mad2[1] : undefined; });
    for (const x of [-52, 49]) G.tirar(x, x + 3.4, 7, 13, 2.8, 6);
    fio(G, [[-6, -11, 5.1], [9, -4, 5.1], [8, 1, 5.1], [22, 6, 5.1]], C.mad2[4]);
    for (let n = 0; n < 18; n++){
      const x = -46 + (n % 9) * 11.4 + (n > 8 ? 4.6 : 0), z = n > 8 ? 6.2 : -5.8;
      if (gasta && n % 3 === 0){ vara(G, [x, z, 5], [x + 5, z + 2, 8.5], .75, enferrujado('cza', .5)); continue; }
      prego(G, x, z, 5.4, 15.5 + (n % 4), ((n * 7) % 5 - 2) * .55);
    }
    for (const x of [-38, 36]) G.pintar(x - 1.4, x + 1.4, -12.6, 12.6, 0, 5.6, (a, b, y) => y > 4.6 || Math.abs(b) > 11 ? corda(a * .6, b * .6, y * .6) : undefined);
    if (gasta) for (const [x, z, r] of [[-30, 2, 5], [18, -3, 6], [33, 6, 3.5]]) G.pintar(x - r * 1.6, x + r * 1.6, z - r, z + r, 0, 6, (a, b, y) => Math.hypot((a - x) / 1.5, b - z) / r + mancha3(a, b, y, 2) * .7 < 1 ? C.pan[3] : undefined);
  }
  modelo('tabua', [-55, 55, -15, 15, 0, 21], 1.15, G => tabuaComPregos(G, false));
  modelo('tabua_gasta', [-55, 55, -15, 15, 0, 21], 1.15, G => tabuaComPregos(G, true));
  /* ---- os fios: duas estacas e o que fica pendurado */
  function estacasDoFio(G, meia, alto, caido, cor, r = .65, sobra = 0){
    for (const s of [-1, 1]){ estaca(G, s * meia, 0, alto + 11); G.forma(s * meia - 4, s * meia + 4, -4, 4, alto - 1.6, alto + 1.6, (x, z, y) => { const d = Math.hypot(x - s * meia, z); return d > 2.4 && d < 3.7 ? cor(x, z, y) : undefined; }); for (const a of [-1, 1]) vara(G, [s * meia, 0, 1], [s * meia + a * 4.5, a * 3.5, .6], 1.1, mad('mad2')); }
    if (caido){ for (const s of [-1, 1]) caminho(G, [[s * meia, 2.8, alto], [s * meia * .72, 4 + s * 3, alto * .35], [s * meia * .42, s * 9, 1], [s * (meia * .3 - sobra), s * 14, .8]], r, cor); }
    else caminho(G, [[-meia, 2.8, alto], [-meia * .5, 1.2, alto - 1.1], [0, 0, alto - 1.7], [meia * .5, 1.2, alto - 1.1], [meia, 2.8, alto]], r, cor);
  }
  const ARAME = (x, z, y) => C.fit[mancha3(x, z, y, 2) < .35 ? 1 : 5];
  modelo('fio', [-99, 99, -18, 18, 0, 38], 1.15, G => estacasDoFio(G, 90, 25, false, ARAME));
  modelo('fio_disparada', [-99, 99, -18, 18, 0, 38], 1.15, G => estacasDoFio(G, 90, 25, true, ARAME));
  modelo('lata', [-5, 5, -5, 5, 0, 16], .65, G => {
    em_pe(G, 0, 0, 3.9, 0, 11, (x, z, y) => y > 3 && y < 8 ? C.lat[mancha3(x, z, y, 2) < .7 ? 0 : 1] : fra(y / 2.1) < .22 ? C.cza[3] : enferrujado('cza', .14)(x, z, y));
    for (const y of [0, 10.4]) em_pe(G, 0, 0, 4.3, y, y + .9, C.cza[2], 3.1);
    fio(G, [[-2.2, 0, 11], [0, 0, 15.4], [2.2, 0, 11]], C.fit[0]);
  });

  /* ================================================================ AS ISCAS NOVAS */
  function despertador(G, tocando){
    /* o relógio de pé: o mostrador olha para a frente (+z) */
    G.forma(-9, 9, -4, 3.4, 3, 21, (x, z, y) => { const d = Math.hypot(x, y - 12); if (d > 8.6) return undefined; if (z > 2.4) return d > 7.2 ? C.ver[d > 8 ? 1 : 2] : d > 6.4 ? C.bra[1] : C.bra[0]; return plastico('ver')(x, z, y); });
    for (let i = 0; i < 12; i++){ const a = i / 12 * 6.283; G.pintar(Math.sin(a) * 5.3 - .5, Math.sin(a) * 5.3 + .5, 2.0, 3.6, 12 + Math.cos(a) * 5.3 - .5, 12 + Math.cos(a) * 5.3 + .5, C.pre[i % 3 ? 3 : 0]); }
    vara(G, [0, 3.2, 12], [2.6, 3.2, 15.4], .5, C.pre[0]); vara(G, [0, 3.2, 12], [-4, 3.2, 11], .42, C.pre[0]); vara(G, [0, 3.4, 12], [-1.8, 3.4, 7.6], .3, C.ver[0]);
    for (const s of [-1, 1]){
      G.forma(s * 5.6 - 4.2, s * 5.6 + 4.2, -3, 2, 19.4, 25.4, (x, z, y) => { const d = Math.hypot(x - s * 5.6, (y - 20) * 1.15, z + .5); return d < 3.9 && y > 19.8 ? C.lat[y > 23 ? 4 : mancha3(x, z, y, 2) < .7 ? 0 : 1] : undefined; });
      vara(G, [s * 5.6, -.5, 19.5], [s * 4.4, -.5, 18], .6, C.cza[0]);
      vara(G, [s * 4.2, -.5, 5], [s * 7.4, -.5, .8], 1.0, C.cza[2]);
    }
    const bate = tocando ? 3.2 : 0;
    vara(G, [0, -.5, 20.4], [bate, -.5, 25.6], .45, C.cza[0]); em_pe(G, bate, -.5, 1.3, 25.2, 27.2, C.pre[0]);
    caminho(G, [[-3, -.5, 26.4], [-1.4, -.5, 28.6], [1.4, -.5, 28.6], [3, -.5, 26.4]], .55, C.cza[2]);
    for (const x of [-3, 2.4]) caixa(G, x, x + 1.4, -5, -3.6, 9, 10.4, C.cza[0]);
  }
  modelo('despertador', [-13, 13, -6, 6, 0, 30], .7, G => despertador(G, false));
  modelo('despertador_toca', [-13, 13, -6, 6, 0, 30], .7, G => despertador(G, true));

  function radinho(G, ligado){
    caixa(G, -12, 12, -4, 3.6, 0, 14, (x, z, y) => y > 12.6 ? C.are[2] : plastico('are')(x, z, y), 1.2);
    G.pintar(-11, -1, 2.6, 4, 1.8, 12, (x, z, y) => { const d = Math.hypot(x + 6, y - 6.9); return d > 4.8 ? C.cza[0] : fra(y / 1.5) < .5 ? C.esc[4] : C.cza[2]; });          /* o alto-falante */
    caixa(G, .6, 10.4, 3.4, 4.2, 7.4, 11.8, (x, z, y) => Math.abs(y - 9.6) > 1.6 ? C.pre[0] : Math.abs(x - 4.8) < .5 ? C.ver[0] : fra(x / 1.4) < .3 ? C.pre[0] : C.bra[0]);   /* o mostrador */
    for (const x of [2.8, 8.2]) G.forma(x - 2, x + 2, 3.4, 5, 2, 6, (a, z, y) => Math.hypot(a - x, y - 4) < 1.9 ? C.cza[Math.abs(a - x) < .4 && y > 4 ? 2 : 0] : undefined);
    caixa(G, 10, 11.2, 3.4, 4.4, 12.2, 13.4, ligado ? C.vrd[0] : C.pan[3]);
    vara(G, [9, -2.4, 13.6], [17.5, -2.4, 33], .42, C.cza[2]); em_pe(G, 17.5, -2.4, .9, 32.6, 34, C.cza[5]);
    caminho(G, [[-9, 0, 13.6], [-8, 0, 18.4], [4, 0, 18.4], [5, 0, 13.6]], 1.0, C.cou[1]);
    G.pintar(-5, -2.2, -5, 5, 0, 14.4, (x, z, y) => y > 13 || z > 2.8 || z < -3.2 ? fitaEnrolada(1.8, 'fit')(x, z, y) : undefined);
  }
  modelo('radio', [-14, 20, -6, 6, 0, 36], .75, G => radinho(G, false));
  modelo('radio_toca', [-14, 20, -6, 6, 0, 36], .75, G => radinho(G, true));

  function caixinha(G, aberta){
    const cantos = (x, z, y) => Math.abs(x) > 6 && (Math.abs(z) > 4 || y < 1.2) ? C.lat[0] : mad('noz')(x, z, y);
    caixa(G, -7.5, 7.5, -5, 5, 0, 6.4, cantos);
    G.pintar(-5.6, 5.6, 4, 5.6, 1.8, 4.6, (x, z, y) => Math.abs(Math.hypot(x / 2.6, y - 3.2) - 1.2) < .35 ? C.lat[2] : undefined);
    if (aberta){
      G.tirar(-6.3, 6.3, -3.9, 3.9, 4.2, 6.6); caixa(G, -6.3, 6.3, -3.9, 3.9, 3.4, 4.2, C.pan[0]);
      for (const x of [-7, 7]) vara(G, [x, -5, 6.4], [x, -9.6, 14.6], .8, mad('noz'));
      G.forma(-7.4, 7.4, -10.4, -4.4, 6.4, 15.4, (x, z, y) => { const t = (y - 6.4) / 8.2, meio = -5 - t * 4.6; return Math.abs(z - meio) < 1.0 ? (Math.abs(x) > 6.2 || t > .9 ? C.noz[0] : z > meio ? C.len[2] : C.noz[3]) : undefined; });
      /* a bailarina */
      em_pe(G, 1, 0, 1.6, 4.2, 5.2, C.lat[0]); vara(G, [1, 0, 5], [1, 0, 8.6], .45, C.bra[0]); em_pe(G, 1, 0, 2.6, 7.4, 8.2, C.ros[0]); vara(G, [1, 0, 8], [1, 0, 10.4], .6, C.ros[2]); em_pe(G, 1, 0, 1.0, 10.6, 12.4, C.tab[2]);
      for (const s of [-1, 1]) fio(G, [[1, 0, 9.8], [1 + s * 2.6, 0, 11.4]], C.tab[2]);
    } else { G.pintar(-8, 8, -6, 6, 4.4, 5.2, C.noz[4]); caixa(G, -1.2, 1.2, 4.8, 5.8, 3.4, 5.6, C.lat[2]); }
    vara(G, [7.2, 0, 3], [10.2, 0, 3], .55, C.lat[0]); vara(G, [10.2, 0, 3], [10.2, 0, 5.6], .5, C.lat[0]); em_pe(G, 10.2, 0, 1.1, 5.4, 7, C.noz[2]);
    for (const [x, z] of [[-6, -3.6], [6, -3.6], [-6, 3.6], [6, 3.6]]) em_pe(G, x, z, 1.1, -.6, .8, C.lat[3]);
  }
  modelo('caixinha', [-10, 13, -12, 8, 0, 17], .62, G => caixinha(G, false));
  modelo('caixinha_toca', [-10, 13, -12, 8, 0, 17], .62, G => caixinha(G, true));

  modelo('buzina', [-9, 16, -9, 9, 0, 34], .72, G => {
    /* uma lata de ar com a corneta vermelha em cima e a fita segurando o botão */
    em_pe(G, 0, 0, 5.6, 0, 19, (x, z, y) => y > 4 && y < 14 ? (Math.abs(y - 9) < 2 && x + z > 0 ? C.pre[0] : C.ama[mancha3(x, z, y, 3) < .75 ? 0 : 1]) : fra(y / 3) < .2 ? C.cza[3] : metal('cza')(x, z, y));
    em_pe(G, 0, 0, 6.1, 18.4, 20, C.cza[2], 3.6); em_pe(G, 0, 0, 2.2, 19, 23, C.cza[0]);
    em_pe(G, 0, 0, 3.4, 22.6, 25.4, plastico('ver'));
    G.forma(1, 15, -6.4, 6.4, 18, 31, (x, z, y) => { const t = (x - 1) / 13, r = 1.7 + t * t * 4.4, d = Math.hypot(z, y - 24.4); if (t > 1 || d > r) return undefined; return x > 12.6 && d < r - 1.1 ? C.pan[3] : x > 13 ? C.ver[2] : plastico('ver')(x, z, y); });
    G.pintar(-4, 4, -4, 4, 22.6, 25.6, (x, z, y) => Math.abs(y - 24) < 1.0 ? fitaEnrolada(1.6, 'fit')(x, z, y) : undefined);
    caminho(G, [[-3.2, -1, 24.6], [-6, -2, 21], [-6.2, -2, 15]], .6, C.fit[0]);
  });

  modelo('sinalizador', [-5, 5, -16, 16, 0, 7], .6, G => {
    G.forma(-2.2, 2.2, -13, 9.4, .4, 4.8, (x, z, y) => Math.hypot(x, y - 2.6) <= 2.15 ? (z > -6 && z < 3 ? (Math.abs(z + 1.5) < 1.6 ? C.bra[0] : C.ver[1]) : C.ver[mancha3(x, z, y, 2) < .8 ? 0 : 2]) : undefined);
    for (const z of [-13.8, 9.2]) G.forma(-2.6, 2.6, z, z + 1.8, 0, 5.4, (x, c, y) => Math.hypot(x, y - 2.6) <= 2.55 ? C.pre[0] : undefined);
    G.forma(-1.6, 1.6, 10.8, 13.6, 1, 4.2, (x, z, y) => Math.hypot(x, y - 2.6) <= 1.5 ? C.cza[mancha3(x, z, y, 1) < .5 ? 3 : 0] : undefined);
    for (const x of [-3.2, 3.2]) vara(G, [0, -9, 2.4], [x, -11.6, .5], .55, C.cza[2]);
  });

  /* ================================================================ AS QUE PRENDEM */
  modelo('mandibula', [-46, 82, -36, 36, 0, 38], 1.45, G => { mandibulas(G, 1.35, false, 12, enferrujado('esc', .3)); G.forma(-9, 9, -9, 9, 3.4, 4.6, (x, z) => Math.abs(Math.abs(x) - Math.abs(z)) < 1.6 && Math.hypot(x, z) < 9 ? C.ama[1] : undefined); });
  modelo('mandibula_disparada', [-46, 82, -36, 36, 0, 38], 1.45, G => mandibulas(G, 1.35, true, 12, enferrujado('esc', .3)));

  const laçada = (G, r, y, cor, esp = 1.3, torto = 1) => { const pts = []; for (let i = 0; i <= 28; i++){ const a = i / 28 * 6.283; pts.push([Math.cos(a) * r * (1 + .05 * Math.sin(a * 3) * torto), Math.sin(a) * r * (1 + .06 * Math.cos(a * 2) * torto), y + Math.sin(a * 5) * .5 * torto]); } caminho(G, pts, esp, cor); };
  modelo('laco', [-40, 76, -40, 40, 0, 22], 1.15, G => {
    laçada(G, 27, 1.4, trancado); laçada(G, 24.4, 1.1, trancado, .7);
    em_pe(G, 27, 0, 3.4, 0, 5, trancado, 1.2);
    caminho(G, [[27, 0, 2.6], [38, 7, 1.4], [48, -2, 1.4], [58, 4, 2.2], [66, 2, 9]], 1.25, trancado);
    estaca(G, 66, 2, 17, 2.8);
    for (let i = 0; i < 26; i++){ const a = i * 2.399, r = 17 + (i * 7) % 16; vara(G, [Math.cos(a) * r, Math.sin(a) * r, .7], [Math.cos(a + .2) * (r + 5), Math.sin(a + .2) * (r + 5), .9], .9, C.lon[i % 3]); }
  });
  modelo('laco_disparada', [-40, 76, -40, 40, 0, 34], 1.15, G => {
    for (const y of [9, 11.4, 13.6]) laçada(G, 7.6 - (y - 9) * .25, y, trancado, 1.25, .5);
    caminho(G, [[7, 0, 11], [24, 2, 13], [44, 1, 15], [66, 2, 15]], 1.25, trancado);
    estaca(G, 66, 2, 17, 2.8);
    for (let i = 0; i < 26; i++){ const a = i * 2.399, r = 10 + (i * 7) % 20; vara(G, [Math.cos(a) * r, Math.sin(a) * r, .7], [Math.cos(a + .5) * (r + 5), Math.sin(a + .5) * (r + 5), .9], .9, C.lon[i % 3]); }
    for (const [x, z] of [[20, -3], [34, 5]]) em_pe(G, x, z, 2.2, 0, 1.2, C.mad2[1]);
  });

  modelo('rede', [-56, 56, -56, 56, 0, 9], 1.2, G => {
    for (let k = -4; k <= 4; k++){
      const t = k * 11.4;
      caminho(G, [[-46, t, 1.4], [-18, t + 2.2, .9], [12, t - 1.8, 1.5], [46, t + .6, 1.1]], .75, trancado);
      caminho(G, [[t, -46, 1.7], [t - 1.8, -14, 1.2], [t + 2.2, 16, 1.8], [t - .4, 46, 1.4]], .75, trancado);
    }
    for (let i = -4; i <= 4; i++) for (let k = -4; k <= 4; k++) if ((i + k) % 2 === 0) em_pe(G, i * 11.4, k * 11.4, 1.35, .3, 2.6, C.cor[3]);
    for (const [x, z] of [[-47, -47], [47, -47], [-47, 47], [47, 47]]) G.forma(x - 6, x + 6, z - 6, z + 6, 0, 8, (a, b, y) => Math.hypot(a - x, b - z, (y - 2) * 1.4) < 5.6 + mancha3(a, b, y, 3) ? C.pedra[mancha3(a, b, y, 2.4) < .5 ? 0 : mancha3(b, y, a, 2) < .5 ? 1 : 2] : undefined);
    for (let i = 0; i < 44; i++){ const x = ((i * 37) % 90) - 45, z = ((i * 53) % 90) - 45; caixa(G, x - 2.6, x + 2.6, z - 1.4, z + 1.4, 1.8, 3.0, C[i % 4 === 0 ? 'mad' : 'lon'][i % 3], 1.2); }
  });
  modelo('rede_disparada', [-36, 36, -36, 36, 0, 106], 1.35, G => {
    /* a rede fechada em volta das pernas, puxada para cima */
    const raio = y => interp([[0, 29], [22, 23], [52, 17], [78, 8], [88, 3]], y);
    for (let k = 0; k < 14; k++){ const a0 = k / 14 * 6.283; for (const s of [-1, 1]){ const pts = []; for (let y = 1; y <= 86; y += 7){ const a = a0 + s * y * .028; pts.push([Math.cos(a) * raio(y), Math.sin(a) * raio(y), y]); } caminho(G, pts, .85, trancado); } }
    for (const y of [1.6, 30, 60]) laçada(G, raio(y), y, trancado, 1.0, .4);
    caminho(G, [[0, 0, 86], [2, 1, 96], [6, 2, 103]], 2.0, trancado); em_pe(G, 0, 0, 4.2, 83, 89, C.cor[3]);
    for (const a of [.4, 2.5, 4.6]) G.forma(-34, 34, -34, 34, 0, 8, (x, z, y) => Math.hypot(x - Math.cos(a) * 28, z - Math.sin(a) * 28, y - 3) < 4.8 ? C.pedra[mancha3(x, z, y, 2) < .5 ? 0 : 1] : undefined);
  });

  function piche(G, preso){
    poca(G, 42, 32, 2.4, (x, z, y, d) => C.pre[d > .84 ? 0 : mancha3(x, z, y, 5) < .72 ? 4 : 2], (x, z, d) => Math.hypot((x + 14) / 2.2, z - 9) < 4 && d < .75 ? C.cza[1] : Math.hypot((x - 17) / 1.6, z + 12) < 2.6 ? C.cza[0] : undefined);
    for (const [x, z, r] of [[-8, -6, 3.4], [15, 7, 2.6], [-22, 4, 2]]) G.forma(x - r, x + r, z - r, z + r, 1, 1 + r, (a, b, y) => Math.hypot(a - x, b - z, (y - 1) * 1.4) < r ? C.pre[y > 1 + r * .45 && a < x ? 3 : 4] : undefined);
    if (preso) for (const [x, z, a] of [[-6, 2, 1], [5, -3, -1], [1, 6, 1]]) caminho(G, [[x * 2.4, z * 2.4, 1.5], [x * 1.3, z * 1.3, 7 + a], [x * .5, z * .5, 15 + a * 2]], 1.5, C.pre[4]);
    /* o balde virado */
    G.forma(34, 62, -34, -10, 0, 20, (x, z, y) => { const t = (x - 36) / 22, r = 8.4 + t * 2.4, d = Math.hypot(z + 22, y - 10.6); if (t < 0 || t > 1 || d > r) return undefined; if (t < .1) return d > r - 1.8 ? C.cza[2] : C.pre[4]; if (d < r - 1.6) return undefined; return fra(t * 3.4) < .14 ? C.cza[3] : enferrujado('cza', .2)(x, z, y); });
    caminho(G, [[38, -29, 10], [31, -22, 18.6], [38, -15, 10]], .6, C.cza[0]);
    caminho(G, [[36, -22, 3], [28, -16, 1.6], [18, -12, 1.4]], 3.0, C.pre[4]);
  }
  modelo('piche', [-58, 64, -46, 46, 0, 22], 1.35, G => piche(G, false));
  modelo('piche_disparada', [-58, 64, -46, 46, 0, 22], 1.35, G => piche(G, true));

  /* ================================================================ AS QUE MACHUCAM E ATRASAM */
  function estrepes(G, gasta){
    for (let n = 0; n < (gasta ? 11 : 19); n++){
      const col = n % 5, lin = Math.floor(n / 5), x = -42 + col * 21 + (dado(n, 11) - .5) * 13, z = -28 + lin * 18 + (dado(n, 12) - .5) * 11, a = n * 1.7, c = [x, z, 3.2];
      /* quatro pontas: três no chão e uma sempre para cima */
      for (let k = 0; k < 3; k++){ const b = a + k * 2.094; vara(G, c, [x + Math.cos(b) * 5.2, z + Math.sin(b) * 5.2, .6], 1.05, enferrujado('fer', .24), .35); }
      if (!gasta || n % 3) { vara(G, c, [x, z, 8.8], 1.0, enferrujado('cza', .18), .35); em_pe(G, x, z, .55, 8.2, 9.6, C.aco[2]); }
      else vara(G, c, [x + 4.4, z + 2, 3.8], 1.0, enferrujado('fer', .4), .5);
      em_pe(G, x, z, 1.5, 2.2, 4.4, C.fer[mancha3(x, z, n, 2) < .5 ? 0 : 3]);
    }
  }
  modelo('estrepes', [-60, 60, -46, 46, 0, 11], .95, G => estrepes(G, false));
  modelo('estrepes_gasta', [-60, 60, -46, 46, 0, 11], .95, G => estrepes(G, true));

  function cacos(G, gasta){
    for (let n = 0; n < 64; n++){
      const x = (dado(n, 1) - .5) * 108, z = (dado(n, 2) - .5) * 78, a = dado(n, 3) * 6.28, r = (gasta ? 1.8 : 2.6) + dado(n, 4) * 4, alto = n % 6 === 0 && !gasta ? 3 + dado(n, 5) * 4 : .7;
      const cor = n % 5 === 0 ? C.lon[2] : n % 7 === 0 ? C.mad[2] : C.vid[n % 4 === 0 ? 2 : n % 3 === 0 ? 3 : 0];
      for (let k = 0; k <= 4; k++){ const t = k / 4; vara(G, [x + Math.cos(a) * r * (t - .5), z + Math.sin(a) * r * (t - .5), .6], [x + Math.cos(a + 1.9) * r * (1 - t) * .5, z + Math.sin(a + 1.9) * r * (1 - t) * .5, .6 + alto * (1 - Math.abs(t - .5) * 2)], .62, cor, .35); }
      if (n % 9 === 0) em_pe(G, x, z, .6, .2, 1.4, C.vid[4]);
    }
    /* o gargalo de uma garrafa quebrada */
    G.forma(16, 34, -8, 6, 0, 10, (x, z, y) => { const t = (x - 17) / 15, r = t > .55 ? 2.2 : 4.6 - t * 2, d = Math.hypot(z + 1, y - 4.6); return t >= 0 && t <= 1 && d <= r && d > r - 1.3 && !(t < .22 && y > 3 + dado(Math.round(z), Math.round(x)) * 7) ? C.lon[t > .9 ? 0 : 2] : undefined; });
    em_pe(G, 33, -1, 2.2, 3.2, 6.2, C.lat[1]);
  }
  modelo('cacos', [-62, 62, -46, 46, 0, 11], .95, G => cacos(G, false));
  modelo('cacos_gasta', [-62, 62, -46, 46, 0, 11], .95, G => cacos(G, true));

  function aramado(G, gasta){
    const alto = gasta ? .45 : 1, meia = 70;
    for (const [fase, passo, r] of [[0, 21, 20], [2.4, 31, 16]]){
      const pts = []; for (let x = -meia; x <= meia; x += 1.9){ const a = (x / passo) * 6.283 + fase; pts.push([x + Math.cos(a) * 2.2, Math.sin(a) * r * (gasta ? 1.35 : 1), 1.4 + (1 - Math.cos(a)) * r * .92 * alto]); }
      caminho(G, pts, .72, enferrujado('cza', .26));
      for (let i = 4; i < pts.length - 2; i += 6){ const [x, z, y] = pts[i]; for (const [dx, dz, dy] of [[2.6, 1.6, 1.8], [-2.6, -1.6, 1.8], [1.4, -2.4, -1.6]]) vara(G, [x, z, y], [x + dx, z + dz, Math.max(.5, y + dy)], .55, C.aco[1], .3); em_pe(G, x, z, 1.1, y - .9, y + .9, C.fer[0]); }
    }
    for (const x of [-meia - 1, 0, meia + 1]) estaca(G, x, 0, gasta ? 13 : 25, 2.2);
    if (gasta) for (const [x, z] of [[-30, 9], [24, -11]]) G.forma(x - 5, x + 5, z - 3, z + 3, 0, 12, (a, b, y) => Math.hypot(a - x, (b - z) * 1.6) < 5 - y * .3 && y < 10 && mancha3(a, b, y, 1.8) < .55 ? C.pan[2] : undefined);
  }
  modelo('arame_rolo', [-80, 80, -33, 33, 0, 45], 1.35, G => aramado(G, false));
  modelo('arame_rolo_gasta', [-80, 80, -33, 33, 0, 45], 1.35, G => aramado(G, true));

  function ancinho(G, de_pe){
    /* o cabo deitado; quem pisa nos dentes leva o cabo na cara */
    const ponta = de_pe ? [0, -34, 82] : [0, -92, 2.4];
    vara(G, [0, 26, 5], ponta, 2.1, mad('mad'));
    G.forma(-3, 3, ponta[1] - 3, ponta[1] + 3, ponta[2] - 3, ponta[2] + 3, (x, z, y) => Math.hypot(x, z - ponta[1], y - ponta[2]) < 2.7 ? C.topo[0] : undefined);
    em_pe(G, 0, 26, 3.4, 2.4, 9, enferrujado('fer', .3));
    caixa(G, -24, 24, 25, 31, 1.6, 5.4, enferrujado('fer', .34), 1.4);
    for (let x = -21; x <= 21; x += 7){ vara(G, [x, 28, 5], [x, 28 + (de_pe ? 5.5 : .5), de_pe ? 11 : 15.5], 1.15, enferrujado('cza', .26), .4); em_pe(G, x, 28, 1.6, 4.6, 6.4, C.fer[3]); }
    G.pintar(-4, 4, -6, 10, 0, 40, (x, z, y) => fitaEnrolada(2.4, 'ver')(z, x, y));
  }
  modelo('ancinho', [-27, 27, -98, 38, 0, 88], 1.25, G => ancinho(G, false));
  modelo('ancinho_disparada', [-27, 27, -98, 38, 0, 88], 1.25, G => ancinho(G, true));

  function cavalete(G, gasta){
    /* a viga e as estacas cruzadas em xis, de ponta afiada */
    vara(G, [-62, 0, 33], [62, 0, 33], 4.6, mad('mad2'));
    for (const x of [-63, 62]) G.forma(x - 1, x + 2, -5, 5, 28, 38, (a, z, y) => Math.hypot(z, y - 33) < 4.5 ? C.topo[fra(Math.hypot(z, y - 33) / 1.6) < .3 ? 1 : 0] : undefined);
    for (let i = 0; i < 6; i++){
      const x = -52 + i * 20.8;
      for (const s of [-1, 1]){
        const quebrada = gasta && (i * 2 + (s > 0)) % 5 === 1, a = [x - s * 4, -s * 29, 2], b = [x + s * 4, s * 29, 66];
        const fim = quebrada ? [x + s * 1, s * 8, 42] : b;
        vara(G, a, fim, 2.9, mad(i % 2 ? 'mad' : 'tab'), quebrada ? 2.4 : 2.2);
        if (!quebrada){ vara(G, b, [x + s * 5.4, s * 38, 80], 2.2, C.topo[0], .45); vara(G, [x + s * 5, s * 35, 75], [x + s * 5.5, s * 39, 81.5], .9, C.mad2[3], .3); }
        else for (const [dx, dy] of [[1.6, 4], [-1.6, 3]]) vara(G, fim, [fim[0] + dx, fim[1] + s * 2, fim[2] + dy], 1.1, C.topo[2], .3);
        vara(G, a, [a[0] - s * .8, a[1] - s * 4, .4], 2.9, C.mad2[4], .8);
      }
      G.forma(x - 7, x + 7, -7, 7, 25, 42, (a, z, y) => { const d = Math.hypot(z, y - 33); return Math.abs(a - x - z * .28) < 3.2 && d > 4.2 && d < 6.4 ? corda(a * .5, z * .5, y * .5) : undefined; });
    }
    if (gasta) for (const [x, y] of [[-24, 56], [30, 62]]) G.pintar(x - 6, x + 6, 8, 34, y - 9, y + 9, (a, z, c) => mancha3(a, z, c, 3) < .45 ? C.pan[3] : undefined);
  }
  modelo('estacas', [-70, 69, -42, 42, 0, 84], 1.8, G => cavalete(G, false));
  modelo('estacas_gasta', [-70, 69, -42, 42, 0, 84], 1.8, G => cavalete(G, true));

  function ratoeiras(G, gasta){
    [[-34, -14, 0], [-8, 18, 1], [14, -22, 0], [34, 10, 1], [-30, 24, 0], [4, 0, 1], [40, -20, 0]].forEach(([x, z, virada], n) => {
      const L = 11, M = 5.6, [lx, lz] = virada ? [M, L] : [L, M], armada = !gasta || n % 3 === 2;
      caixa(G, x - lx / 2, x + lx / 2, z - lz / 2, z + lz / 2, 0, 1.9, mad('tab'));
      const em = (a, b, y) => virada ? [x + b, z + a, y] : [x + a, z + b, y];
      /* a mola no meio e o arco de arame */
      for (let k = -2; k <= 2; k++) vara(G, em(0, k * .95, 2.6), em(0, k * .95 + .5, 2.6), 1.0, C.cza[k % 2 ? 3 : 0]);
      const lado = armada ? -1 : 1;
      caminho(G, [em(0, -2.4, 2.6), em(lado * 4.4, -2.4, 2.7), em(lado * 4.4, 2.4, 2.7), em(0, 2.4, 2.6)], .48, C.aco[0]);
      if (armada){ caixa(G, ...(virada ? [x - 1.2, x + 1.2, z + 2, z + 4.4] : [x + 2, x + 4.4, z - 1.2, z + 1.2]), 1.9, 3.4, C.ama[0]); fio(G, [em(-4, 0, 3.4), em(3, 0, 2.9)], C.cza[5]); }
    });
  }
  modelo('ratoeiras', [-52, 52, -36, 36, 0, 6], .75, G => ratoeiras(G, false));
  modelo('ratoeiras_gasta', [-52, 52, -36, 36, 0, 6], .75, G => ratoeiras(G, true));

  /* ================================================================ AS QUE DERRUBAM OU AVISAM */
  modelo('sinos', [-129, 129, -18, 18, 0, 56], 1.3, G => estacasDoFio(G, 120, 42, false, ARAME));
  modelo('sinos_disparada', [-129, 129, -18, 18, 0, 56], 1.3, G => estacasDoFio(G, 120, 42, true, ARAME));
  modelo('sino', [-4.5, 4.5, -4.5, 4.5, 0, 13], .55, G => {
    G.forma(-3.9, 3.9, -3.9, 3.9, 0, 7.4, (x, z, y) => { const r = interp([[0, 3.8], [1.2, 3.1], [4.6, 2.5], [6.4, 1.6], [7.4, .8]], y), d = Math.hypot(x, z); return d <= r && !(y < 2.2 && d < r - 1.0) ? C.lat[y < 1.0 ? 3 : x < -1 ? 2 : mancha3(x, z, y, 1.6) < .75 ? 0 : 1] : undefined; });
    em_pe(G, 0, 0, 1.0, -.2, 1.8, C.cza[3]); fio(G, [[-1, 0, 7.2], [0, 0, 12.4], [1, 0, 7.2]], C.fit[0]);
  });
  modelo('panelas', [-99, 99, -18, 18, 0, 46], 1.15, G => estacasDoFio(G, 90, 32, false, trancado, .95));
  modelo('panelas_disparada', [-99, 99, -18, 18, 0, 46], 1.15, G => estacasDoFio(G, 90, 32, true, trancado, .95));
  modelo('panela', [-12, 14, -12, 12, 0, 30], .85, G => {
    em_pe(G, 0, 0, 8.2, 0, 10, (x, z, y, d) => d < 6.8 && y > 1.6 ? undefined : y > 8.6 ? C.cza[2] : y < 1.6 ? C.pre[3] : mancha3(x, z, y, 3) < .22 ? C.pre[0] : metal('cza')(x, z, y));
    vara(G, [8, 0, 8.4], [11.4, 0, 8.8], 1.3, C.pre[0]); fio(G, [[-7, 0, 10], [0, 0, 18], [7, 0, 10]], C.cor[1]); fio(G, [[0, 0, 18], [0, 0, 24]], C.cor[1]);
  });
  modelo('tampa', [-9, 9, -3, 3, 0, 28], .75, G => {
    G.forma(-8, 8, -1.6, 1.6, 0, 16, (x, z, y) => { const d = Math.hypot(x, y - 8); return d <= 7.8 && Math.abs(z) <= (d < 3 ? 1.5 : .8) ? (d > 6.6 ? C.cza[2] : fra(d / 2.2) < .22 ? C.cza[3] : metal('cza')(x, z, y)) : undefined; });
    em_pe(G, 0, 0, 1.6, 15.4, 17.6, C.pre[0]); fio(G, [[0, 0, 17], [0, 0, 25]], C.cor[1]);
  });

  modelo('corda_esticada', [-142, 142, -20, 20, 0, 40], 1.4, G => {
    estacasDoFio(G, 134, 20, false, trancado, 1.9);
    for (const x of [-96, -40, 34, 92]) G.forma(x - 3.4, x + 3.4, -4, 5, 15, 23, (a, z, y) => Math.hypot(a - x, z - .5, y - 18.8) < 3.4 ? C.cor[3] : undefined);
    for (const s of [-1, 1]) caminho(G, [[s * 134, 0, 22], [s * 138, -9, 8], [s * 130, -13, 1]], 1.3, trancado);
  });
  modelo('corda_esticada_disparada', [-142, 142, -20, 20, 0, 40], 1.4, G => {
    estacasDoFio(G, 134, 20, true, trancado, 1.9, 6);
    for (const [x, z] of [[-40, -13], [38, 12]]) for (let i = 0; i < 4; i++) vara(G, [x, z, 1.4], [x + (i - 1.5) * 3.4, z + (x > 0 ? 4 : -4), 1.6], .7, C.cor[i % 2 ? 2 : 1], .3);
  });

  function gude(G, espalhadas){
    const cores = [C.tel[0], C.vrd[1], C.ver[2], C.ama[0], C.rox[2], C.vid[2], C.lar[0], C.bra[0]];
    for (let n = 0; n < 74; n++){
      const a = dado(n, 7) * 6.283, q = Math.sqrt(dado(n, 8)), rx = espalhadas ? 78 : 50, rz = espalhadas ? 56 : 34, x = Math.cos(a) * q * rx, z = Math.sin(a) * q * rz, r = 2.1 + (n % 3) * .45, cor = cores[n % cores.length];
      G.forma(x - r, x + r, z - r, z + r, 0, r * 2, (px, pz, y) => { const d = Math.hypot(px - x, pz - z, y - r); return d <= r ? (px < x - r * .2 && y > r * 1.2 && pz < z ? C.bra[2] : cor) : undefined; });
    }
    /* o saquinho de pano de onde saíram */
    G.forma(44, 66, 18, 40, 0, 14, (x, z, y) => Math.hypot((x - 55) / 1.15, z - 29, (y - 3) * 1.25) < 9.4 + mancha3(x, z, y, 3) * 1.4 ? C.pan[mancha3(x, z, y, 2.4) < .3 ? 1 : 0] : undefined);
    caminho(G, [[48, 24, 8], [43, 21, 4], [40, 17, 1.4]], 1.5, C.cor[1]);
  }
  modelo('bolinhas', [-82, 84, -60, 60, 0, 15], 1.15, G => gude(G, false));
  modelo('bolinhas_disparada', [-82, 84, -60, 60, 0, 15], 1.15, G => gude(G, true));

  function oleo(G, riscado){
    poca(G, 50, 36, 1.3, (x, z, y, d) => d > .88 ? C.mad2[4] : C.pre[mancha3(x, z, y, 7) < .7 ? 4 : 2], (x, z, d) => { if (Math.hypot((x + 18) / 2.8, z - 12) < 2.6) return C.cza[1]; if (d > .78 || d < .28) return undefined; const o = d + .07 * Math.sin(x * .13) + .06 * Math.sin(z * .19 + 1), a = Math.atan2(z, x); if (a > .3 && a < 2.4) return Math.abs(o - .58) < .035 ? C.rox[3] : Math.abs(o - .66) < .03 ? C.tel[3] : undefined; return a > -2.6 && a < -1.2 && Math.abs(o - .52) < .035 ? C.vrd[3] : undefined; });
    if (riscado) for (const dz of [-6, 3]) G.pintar(-40, 22, dz - 2, dz + 2, 0, 2, (x, z) => mancha3(x, z, 0, 4) < .68 ? C.mad[3] : undefined);
    /* a lata de óleo tombada */
    G.forma(38, 70, -34, -12, 0, 17, (x, z, y) => { const d = Math.hypot(z + 23, y - 8.6); if (x < 41 || x > 66 || d > 8.4) return undefined; return x < 43.4 || x > 63.6 ? C.cza[d > 6.6 ? 2 : 0] : x > 49 && x < 59 ? C.ama[mancha3(x, z, y, 3) < .75 ? 0 : 1] : C.ver[mancha3(x, z, y, 3) < .75 ? 0 : 1]; });
    vara(G, [42, -23, 13], [34, -20, 8], 1.7, C.cza[0], 1.1);
    caminho(G, [[34, -20, 6], [29, -17, 2.4], [20, -12, 1]], 1.7, C.pre[4]);
  }
  modelo('oleo', [-66, 72, -50, 46, 0, 19], 1.35, G => oleo(G, false));
  modelo('oleo_disparada', [-66, 72, -50, 46, 0, 19], 1.35, G => oleo(G, true));

  /* ================================================================ DESENHAR NA PARTIDA E NO ACERVO */
  const gira = a => [0, Math.sin(a / 2), 0, Math.cos(a / 2)];
  const malhas = new Map();
  /* o que fica pendurado em cada fio: [peça, posições, altura do fio em m, o quanto desce a peça] */
  const PENDURADOS = {
    fio:{peca:'lata', onde:[-.45, .02, .5], alto:.235, abaixo:.15, no_chao:[[-.28, .16, .7], [.1, -.14, -.4], [.4, .12, 1.3]]},
    sinos:{peca:'sino', onde:[-.9, -.62, -.34, -.04, .28, .6, .92], alto:.41, abaixo:.122, no_chao:[[-.66, .12, .6], [-.4, -.13, -1.1], [-.08, .17, 2], [.3, -.1, .4], [.55, .15, -.7], [.8, -.14, 1.4]]},
    panelas:{peca:null, onde:[-.52, .03, .55], alto:.31, abaixo:.24, no_chao:[[-.34, .22, .9], [.08, -.2, -.5], [.46, .18, 1.6]]},
  };
  /* qual modelo usar em cada momento */
  function nomeDoModelo(i, fam, S){
    const t = i.tipo;
    /* o ancinho fica em pé por um instante depois da pisada */
    if (t === 'ancinho' && (i.estado === 'disparada' || S.tempo - (i.pisada ?? -99) < 1.1)) return 'ancinho_disparada';
    if (fam === 'isca'){
      if (t === 'isca') return i.estado === 'tocando' ? 'isca_toca' : i.estado === 'muda' ? 'isca_muda' : 'isca';
      return i.estado === 'tocando' && MODELOS[t + '_toca'] ? t + '_toca' : t;
    }
    if (i.estado === 'disparada' && MODELOS[t + '_disparada']) return t + '_disparada';
    if (i.estado === 'gasta' && MODELOS[t + '_gasta']) return t + '_gasta';
    return t;
  }
  function desenhar(S, api, tempo){
    const pecaEm = (nome, pos, q) => {
      if (api.malha){ let m = malhas.get(nome); if (!m) malhas.set(nome, m = api.malha(quadsDe(nome))); api.desenha(m, api.matriz(pos, q)); }
      else api.faces(quadsDe(nome), pos, q);
    };
    for (const i of S.itens){
      const T = Armadilhas.TIPOS[i.tipo]; if (!T) continue;
      const fam = T.como || i.tipo, c = Math.cos(i.rumo), s = Math.sin(i.rumo);
      const em = (u, y, v) => [i.x + c * u + s * v, i.y + y, i.z - s * u + c * v];
      const q = gira(i.rumo), tomba = (eixo, a) => { const r = [0, 0, 0, Math.cos(a / 2)]; r[eixo] = Math.sin(a / 2); return api.qm(q, r); };
      const cubo = (u, y, v, w, h, d, cor, emite = 0) => api.cubo(em(u, y, v), q, [w, h, d], cor, emite);
      const nome = nomeDoModelo(i, fam, S), voando = i.estado === 'voando';
      /* quem está tocando treme um pouco */
      const treme = i.estado === 'tocando' && (i.tipo === 'despertador' || i.tipo === 'isca') ? Math.sin(tempo * 60) * .006 : 0;
      pecaEm(nome, em(treme, 0, 0), voando ? tomba(0, i.giro || 0) : q);
      if (fam === 'isca' && i.estado === 'tocando'){
        const k0 = S.ondas ?? 1;                                       /* no acervo as ondas saem menores, para a peça aparecer */
        if (i.tipo === 'sinalizador'){
          /* a chama que pisca e a fumaça colorida subindo */
          for (let n = 0; n < 12; n++){
            const f = (tempo * (2.2 + (n % 3) * .5) + n * .137) % 1, r = .03 + (1 - f) * .045, a = n * 2.4 + tempo * 3;
            api.cubo(em(Math.sin(a) * f * .09, .04 + f * .34, .15 + Math.cos(a) * f * .09), gira(a), [r, r * 1.5, r], f < .28 ? '#FFF1B8' : f < .6 ? '#FF9A2A' : '#E8402A', 1);
          }
          for (let n = 0; n < 7; n++){ const f = (tempo * .45 + n / 7) % 1, t = (.07 + f * .14) * (k0 < 1 ? .35 : 1); api.cubo(em(Math.sin(n * 2 + tempo) * f * .22 * k0, .34 + f * 1.5 * k0 * (k0 < 1 ? .6 : 1), .15 + Math.cos(n * 3) * f * .2 * k0), gira(n + tempo), [t, t, t], f < .4 ? '#C9645A' : '#9A8C8A', f < .3 ? .6 : 0); }
        } else for (let n = 0; n < 3; n++){
          const f = (tempo * 1.4 + n / 3) % 1, r = (.18 + f * .7) * k0;
          for (let k = 0; k < 8; k++){ const a = k * Math.PI / 4; api.cubo([i.x + Math.sin(a) * r, i.y + (.12 + f * .25) * k0, i.z + Math.cos(a) * r], gira(a), [(.1 * (1 - f) + .02) * k0, .018 * k0, .018 * k0], '#FFE27A', 1); }
        }
        if (i.tipo === 'caixinha') for (let n = 0; n < 4; n++){ const f = (tempo * .6 + n / 4) % 1, a = n * 1.7; cubo(Math.sin(a) * .1 * (1 + f), .16 + f * .38, Math.cos(a) * .07, .018, .018, .018, ['#FF9AC0', '#9AD8FF', '#FFE27A', '#B8FF9A'][n], 1); }
      }
      if (i.tipo === 'pregos'){
        const pronta = i.estado === 'pronta' || i.estado === 'emCadeia', acesa = pronta && Math.sin(tempo * 5) > .4;
        cubo(.054, .272, .054, .024, .016, .024, acesa ? '#FF3B30' : pronta ? '#7A1E18' : '#3B3F45', acesa ? 1 : 0);
      }
      const P = PENDURADOS[i.tipo];
      if (P){
        const pecaDe = n => i.tipo === 'panelas' ? (n === 1 ? 'tampa' : 'panela') : P.peca;
        if (i.estado === 'disparada') P.no_chao.forEach(([u, v, a], n) => pecaEm(pecaDe(n % 3), em(u, i.tipo === 'panelas' ? .085 : .04, v), tomba(2, 1.57 + a * .3)));
        else P.onde.forEach((u, n) => pecaEm(pecaDe(n), em(u + Math.sin(tempo * 2 + n * 2) * .006, P.alto - P.abaixo - (i.tipo === 'fio' ? .012 : 0), 0), tomba(2, Math.sin(tempo * 1.6 + n * 1.9) * .05)));
      }
    }
    for (const e of S.estilhacos){ const n = Math.hypot(...e.v) || 1; api.risco(e.p, e.p.map((v, k) => v - e.v[k] / n * .16), .014, '#C9CED6', 0); }
    if (S.clarao){
      const k = S.clarao.t / .16, r = .25 + (1 - k) * 1.1;
      api.cubo(S.clarao.p, gira(tempo * 9), [r * .8, r * .8, r * .8], '#FFF2B8', 1);
      for (let n = 0; n < 8; n++){ const a = n * Math.PI / 4 + .3; api.cubo([S.clarao.p[0] + Math.sin(a) * r, S.clarao.p[1] + (n % 3 - 1) * r * .45, S.clarao.p[2] + Math.cos(a) * r], gira(a), [.14 * k + .05, .14 * k + .05, .14 * k + .05], n % 2 ? '#FF9A2A' : '#FFD23A', 1); }
    }
  }
  Armadilhas.desenhar = desenhar;
  Armadilhas.modelos = MODELOS; Armadilhas.quadsDe = quadsDe;
})();
