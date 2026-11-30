/* OBJETOS em voxel fino: o monte de tábuas, o que se monta no chão, rádio, acessório largado, galão, livro e os itens
   de missão. Só o desenho; os números ficam em itens.js. Mesmo escultor da comida (comida-voxel.js, carregar antes).
   Em centímetros (x = lado, y = frente, z = altura). O que está escrito é inventado. */
(() => {
  if (typeof ComidaVoxel !== 'object') return;
  const {modelo, tons, mancha, acaso, fra, interp, palavra, metal} = ComidaVoxel.oficina;
  const METAL = '#B9BEC6', METAL2 = '#8E949C', METAL3 = '#DDE1E6', METAL4 = '#6C727A', BRANCO = '#F1F0EA', PRETO = '#1D1E21';
  const PI = Math.PI;
  const sorte = (n, s = 0) => acaso(n, s, 13);
  const ferrugem = (base, quanto = .3, t = 1.3) => (x, y, z) => { const m = mancha(x, y, z, t); return m < quanto * .45 ? '#6E3418' : m < quanto ? '#9A5224' : typeof base === 'function' ? base(x, y, z) : base; };
  /* madeira com os veios ao longo do comprimento (a = ao longo, b = atravessado) */
  const veio = (a, b, tom = 0) => { const v = fra(b * .52 + Math.sin(a * .09 + tom) * .8 + tom * .37); return v < .12 ? '#6E4A26' : v < .22 ? '#8A6136' : ['#A87C4A', '#9A7040', '#B48A56'][tom % 3]; };
  const topo = d => d < .9 ? '#8A6136' : fra(d / 1.7) < .3 ? '#B88A52' : '#D6AE74';
  /* uma ripa de madeira deitada, com as pontas claras */
  const ripa = (G, cx, cy, giro, comp, larg, z0, alto, tom = 0) => G.girada(cx, cy, giro, comp / 2, larg / 2, z0, z0 + alto, (u, w, x, y, z) =>
    Math.abs(u) > comp / 2 - G.S ? topo(Math.hypot(w, (z - z0 - alto / 2) * 1.6)) : veio(u, w + (z - z0) * 1.3, tom));

  /* ================================================================ O MONTE DE TÁBUAS (pegar vira 3 tábuas) */
  modelo('montao', .9, G => {
    ripa(G, 2, -12.4, .015, 110, 15, 0, 4.6, 0);
    ripa(G, -3, 12, -.02, 108, 14, 0, 4.6, 1);
    ripa(G, 4, -1.8, .045, 114, 15, 4.6, 4.6, 2);
    ripa(G, -2, 6.4, -.075, 104, 13, 9.2, 4.4, 0);
    /* uma ponta lascada */
    G.forma(40, 64, -14, 10, 4.4, 9.4, (x, y, z) => x > 52 + Math.abs(fra(y * .21) - .5) * 15 ? 0 : undefined);
    /* a cinta amarela, para achar de longe */
    G.pintar(14, 20, -24, 24, 0, 15, (x, y, z) => !G.tem(x, y, z + 1) || !G.tem(x, y + 1, z) || !G.tem(x, y - 1, z) ? (fra((x + y) / 5) < .18 ? '#C9970E' : '#E8B81E') : undefined);
    /* os pregos tortos e os nós */
    for (const [x, y, z] of [[-42, -2, 9.2], [-36, -6, 9.2], [34, 7.4, 13.6], [-30, 7, 13.6], [48, -12, 4.6], [-46, 12, 4.6]]){ G.tubo([x, y, z], [x + 1.4, y + .6, z + 3.6], .65, METAL2); G.tubo([x + 1.25, y + .55, z + 3.2], [x + 1.55, y + .65, z + 4.1], 1.5, METAL); }
    for (const [x, y, z] of [[-18, -1, 9.2], [8, 7, 13.6], [-34, 12.4, 4.6], [30, -13, 4.6]]) G.pintar(x - 3.4, x + 3.4, y - 2.2, y + 2.2, z - 1, z, (px, py) => { const d = Math.hypot((px - x) / 1.6, py - y); return d < 1.9 ? (d < .8 ? '#3E2A14' : '#5E3E20') : undefined; });
    for (const [x, y, a] of [[56, 8, .5], [60, -4, -.4], [-56, -2, 1.2]]) G.girada(x, y, a, 5, 1.1, 0, 1.4, (u, w) => Math.abs(w) > 1.1 - Math.abs(u) * .18 ? undefined : '#B48A56');
  });

  /* ================================================================ PARA MONTAR */
  modelo('fogueira', .6, G => {
    const pedra = tons(['#827E76', '#6E6A63', '#96928A'], 2, .6, .82);
    for (let n = 0; n < 9; n++){ const a = n / 9 * 2 * PI + .2, r = 14.6 + sorte(n) * 1.2; G.pedra(Math.sin(a) * r, Math.cos(a) * r, 2.8, 4.6 + sorte(n, 1), 4.2 + sorte(n, 2), 3.2 + sorte(n, 3) * 1.4, pedra, n + 3); }
    /* a lenha em cabana, ainda sem fogo */
    const casca = (x, y, z) => { const m = mancha(x, y, z, 1.4); return m < .22 ? '#3E2A1A' : m > .86 ? '#6E4E32' : '#54382A'; };
    for (let n = 0; n < 6; n++){
      const a = n / 6 * 2 * PI + .5, de = [Math.sin(a) * 11.5, Math.cos(a) * 11.5, 1.8], ate = [-Math.sin(a) * 1.6, -Math.cos(a) * 1.6, 15 + (n % 3)];
      G.tubo(de, ate, 1.9, (s, d, g, x, y, z) => s < .06 || s > .95 ? topo(d) : fra(g * 1.7 + Math.sin(s * 12) * .2) < .15 ? '#2E1E12' : casca(x, y, z));
    }
    /* os gravetos e a palha no meio */
    for (let n = 0; n < 11; n++){ const a = sorte(n, 4) * 2 * PI, r = 3 + sorte(n, 5) * 6; G.linha([Math.sin(a) * r, Math.cos(a) * r, .6], [Math.sin(a + 2.4) * 2.4, Math.cos(a + 2.4) * 2.4, 4 + sorte(n, 6) * 5], .5, n % 2 ? '#8A6A42' : '#A8854E'); }
    for (let n = 0; n < 40; n++){ const a = sorte(n, 7) * 2 * PI, r = sorte(n, 8) * 6.4; G.fio([[Math.sin(a) * r, Math.cos(a) * r, .4], [Math.sin(a) * r + (sorte(n, 9) - .5) * 5, Math.cos(a) * r + (sorte(n, 10) - .5) * 5, 1 + sorte(n, 11) * 3.4]], ['#D9B85A', '#C49A3A', '#E8CC7A'][n % 3]); }
  });

  modelo('gerador', .75, G => {
    const ESC = '#26262A', VM = ferrugem(tons(['#C9302C', '#B82A26', '#D6403A'], 2.4, .8, .92), .08, 1.8);
    /* a base de ripas e a armação de cano */
    for (const y of [-11, 0, 11]) ripa(G, 0, y, 0, 54, 9, 0, 3, (y + 11) / 11);
    for (const y of [-13, 13]){ for (const [a, b] of [[[-26, y, 3], [-26, y, 27]], [[26, y, 3], [26, y, 27]], [[-26, y, 27], [26, y, 27]]]) G.tubo(a, b, 1.15, ferrugem('#33373D', .16, 1.4)); for (const x of [-26, 26]) G.bola(x, y, 27, 1.15, 1.15, 1.15, '#33373D'); }
    for (const x of [-26, 26]) G.tubo([x, -13, 27], [x, 13, 27], 1.15, '#33373D');
    /* o motor, com as aletas */
    G.caixa(-23, -2, -9.4, 9.4, 3, 7, '#4D5661', 1.4);
    G.caixa(-20.4, -5, -8, 8, 7, 18, '#5A626C', 1);
    for (let z = 8; z < 17.4; z += 2.1) G.caixa(-21.8, -3.6, -9.2, 9.2, z, z + .8, '#8E949C', 1.4);
    /* o tanque em cima, com a tampa */
    G.tubo([-22.4, 0, 22.6], [-2.6, 0, 22.6], 5, (s, d, a, x, y, z) => s < .05 || s > .95 ? '#8E241E' : Math.abs(s - .16) < .025 || Math.abs(s - .84) < .025 ? ESC : Math.sin(a) > .62 && Math.sin(a) < .84 ? '#E0685E' : VM(x, y, z));
    for (const x of [-19, -6]) G.caixa(x - .8, x + .8, -2.4, 2.4, 17.8, 19, METAL4);
    G.torno(-8, 0, 27, 29.2, 2.2, (x, y, z) => fra(Math.atan2(x + 8, y) * 2.4) < .4 ? ESC : '#3A3C42');
    /* o puxador da partida e o escapamento com fuligem */
    G.tubo([-12, 9.2, 12.4], [-12, 11, 12.4], 5, (s, d) => d < 1.2 ? METAL3 : d < 3.2 ? (fra(d / 1.3) < .3 ? METAL4 : METAL2) : d < 4 ? PRETO : '#C9302C');
    G.fio([[-12, 11.6, 14], [-7, 12.4, 19.4]], '#E4D6B0'); G.caixa(-8.6, -5.4, 11.6, 13, 19, 20.6, PRETO, .5);
    G.caminho([[-18, -8.4, 14], [-18, -12.4, 14.6], [-23.6, -12, 18], [-23.6, -12, 30]], 1.5, ferrugem('#6C7078', .45, 1.2));
    G.tubo([-23.6, -12, 29.4], [-23.6, -12, 31.4], 2, (s, d) => d < 1.1 && s > .6 ? '#0C0B0A' : '#26231F');
    /* o alternador, a polia e a correia */
    G.tubo([6, 0, 11.4], [20, 0, 11.4], 7, (s, d, a, x, y, z) => { if (s < .07 || s > .93) return d < 2 ? METAL3 : fra(a * 1.9) < .3 && d > 3 && d < 6 ? PRETO : METAL2; if (s > .3 && s < .7) return fra(a * 3.4) < .22 ? '#B86A34' : '#8E949C'; return METAL; });
    G.caixa(7, 19, -6, 6, 3, 5.4, METAL4, .8);
    const polia = (x, z, r) => G.tubo([x, 9.2, z], [x, 11.4, z], r, (s, d) => d < 1 ? METAL3 : d < r * .45 ? METAL4 : d < r - 1.1 ? '#9AA0A8' : '#3A3C42');
    polia(1.2, 11.4, 3.2); polia(-12, 12.4, 1.2);
    G.tubo([1.2, 2, 11.4], [1.2, 9.4, 11.4], 1.1, METAL); G.tubo([1.2, 0, 11.4], [6.4, 0, 11.4], 1.1, METAL);
    /* a caixa das tomadas, com o ponteiro */
    G.caixa(9, 23.4, -4.4, 4.4, 18, 27, '#D8C23A', .8);
    G.caixa(10, 22.4, 4.4, 5.1, 19, 26, '#2E3034');
    for (const x of [12.4, 16.2]) G.pintar(x - 1.5, x + 1.5, 4.4, 5.2, 19.8, 22.8, (px, py, pz) => { const d = Math.hypot(px - x, pz - 21.3); return d < 1.5 ? ((Math.abs(px - x) > .38 && Math.abs(px - x) < 1 && Math.abs(pz - 21.3) < .4) ? PRETO : BRANCO) : undefined; });
    G.pintar(18.2, 22, 4.4, 5.2, 22, 25.6, (x, y, z) => Math.hypot(x - 20.1, (z - 22.6) * 1.1) < 2 && z > 22.6 ? (Math.abs((x - 20.1) - (z - 22.6) * .7) < .4 ? '#C23A34' : '#E9E7DD') : undefined);
    G.torno(11, 0, 27, 28.4, 1, '#3AD26A'); G.torno(21, 0, 27, 28.4, 1, '#E0453A');
    for (const [x, y] of [[10.2, -3], [22, -3]]) G.caixa(x - .6, x + .6, y - .6, y + .6, 5.4, 18, METAL4);
    /* os fios e as garras */
    for (const [c, pts] of [['#C23A34', [[13, 5, 19.4], [14, 12, 12], [20, 15.4, 3], [27, 15, 1]]], [PRETO, [[17, 5, 19.4], [21, 11, 10], [28.6, 9, 2], [29.6, 3, 1]]], ['#2E6FB0', [[-3.4, 6, 17], [3, 8, 22], [10, 3, 23]]]]) G.caminho(pts, .7, c);
    for (const [x, y, c] of [[28, 15, '#C23A34'], [29.8, 1.6, '#3A3C42']]) for (const s of [-1, 1]) G.linha([x, y, 1], [x + 3.6, y - .6, 1 + s * .9], .75, c, .45);
  });

  modelo('lampada', .65, G => {
    /* a base: uma lata cheia de concreto */
    G.torno(0, 0, 0, 7.4, 7.6, (x, y, z) => z > 6.6 || z < 1 || Math.abs(z - 3.8) < .5 ? METAL2 : ferrugem('#3E5C86', .24, 1.5)(x, y, z));
    G.torno(0, 0, 6.6, 7.8, 6.8, tons(['#9C988E', '#8A867E', '#AEAA9F'], 1.4));
    G.pedra(3.6, 2.4, 8, 2, 1.7, 1.4, '#827E76', 4); G.pedra(-3.4, -2.6, 7.9, 1.6, 1.4, 1.2, '#96928A', 7);
    /* o poste de cano, com as voltas de fita */
    G.torno(0, 0, 7.4, 53, 1.5, (x, y, z) => { const a = Math.atan2(x, y); return a > -1.1 && a < -.5 ? METAL3 : ferrugem(METAL2, .14, 1.2)(x, y, z); });
    for (const [z, c] of [[10, PRETO], [27, '#9AA0A8'], [46, PRETO]]) G.torno(0, 0, z, z + 2.6, 2.1, (x, y, pz) => fra(pz / 1.3 + Math.atan2(x, y) * .4) < .22 ? '#4A4D55' : c);
    /* o fio enrolado no poste até a lâmpada */
    for (let n = 0; n <= 240; n++){ const t = n / 240, a = t * 2 * PI * 5.2, z = 9 + t * 44; G.bola(Math.sin(a) * 2.15, Math.cos(a) * 2.15, z, .45, .45, .45, '#26262A'); }
    G.caminho([[0, 2.2, 9], [1, 8.4, 7.6], [5, 10.4, 1], [11, 9, .7]], .55, '#26262A');
    G.caixa(10.6, 14, 7.6, 10.6, 0, 2.6, '#E9E7DD', .5); for (const y of [8.4, 9.8]) G.caixa(14, 15.6, y - .35, y + .35, 1, 1.7, '#C9A23A');
    /* o interruptor */
    G.caixa(-1.9, 1.9, 1.2, 3.8, 30, 35, '#4D5661', .5); G.caixa(-.8, .8, 3.8, 4.6, 31.8, 34, '#E0453A');
    /* o bocal, o vidro aceso na cor, a grade e o chapéu */
    G.torno(0, 0, 53, 55.6, [[53, 2.2], [55.6, 4.4]], METAL4);
    G.torno(0, 0, 55.6, 65, [[55.6, 3.4], [57.6, 5], [61.4, 5.2], [63.6, 4], [65, 2]], (x, y, z) => { const a = Math.atan2(x, y); return a > -1.2 && a < -.6 && z > 57 && z < 63 ? '#FFFDEB' : Math.hypot(x, y) < 1.6 ? '#FFE060' : mancha(x, y, z, 2) < .7 ? '#F8E79A' : '#F2DA78'; });
    for (let n = 0; n < 8; n++){ const a = n * PI / 4; G.caminho([[Math.sin(a) * 4.4, Math.cos(a) * 4.4, 55.2], [Math.sin(a) * 6.3, Math.cos(a) * 6.3, 60], [Math.sin(a) * 5, Math.cos(a) * 5, 65.6]], .38, '#3A3C42'); }
    for (const [z, r] of [[57.6, 5.6], [62.8, 5.8]]) G.forma(-r - .6, r + .6, -r - .6, r + .6, z, z + .65, (x, y) => Math.abs(Math.hypot(x, y) - r) < .5 ? '#3A3C42' : undefined);
    G.torno(0, 0, 65.2, 68.2, [[65.2, 8.4], [66.4, 6.6], [68.2, 2.4]], (x, y, z) => z < 65.9 ? '#C9C7BC' : ferrugem('#2E3034', .1, 1)(x, y, z));
    G.torno(0, 0, 68.2, 70, 1.1, METAL2);
  });

  modelo('alarme', .45, G => {
    const CX = tons(['#4A4F57', '#42474F', '#525862'], 2);
    G.caixa(-11, 11, -7, 7, 0, 1.4, '#26262A', 1.6);
    G.caixa(-10.4, 10.4, -6.4, 6.4, 1.4, 11.4, CX, 1.8);
    for (const x of [-8.8, 8.8]) for (const y of [-4.8, 4.8]) G.torno(x, y, 11.4, 12, .85, (px, py) => Math.abs(px - x) < .25 ? PRETO : METAL);
    /* a grade do alto-falante e os botões na frente */
    G.pintar(-8.4, -.6, 4.4, 8, 2.8, 10, (x, y, z) => { const d = Math.hypot(x + 4.5, z - 6.4); return d < 3.6 ? (d > 3.1 ? METAL2 : fra(z / 1.25) < .5 ? '#0F1012' : '#33363C') : undefined; });
    for (const [x, c] of [[3.2, '#E0453A'], [6.4, '#2A2C30']]) G.tubo([x, 6.2, 4.6], [x, 7.6, 4.6], 1.25, (s, d) => d > .85 ? METAL : c);
    G.caixa(1.8, 3, 6.4, 7.2, 8, 9, '#3AD26A'); G.caixa(4.2, 5.4, 6.4, 7.2, 8, 9, '#7A5A1E');
    /* as listras de aviso em volta */
    G.pintar(-12, 12, -8, 8, 1.4, 2.8, (x, y, z) => fra((x + y + z) / 3.2) < .5 ? '#E8B81E' : '#1D1E21');
    /* a sirene vermelha em cima */
    G.torno(-3.4, 0, 11.4, 12.6, 4.2, (x, y, z) => fra(Math.atan2(x + 3.4, y) * 2.2) < .3 ? METAL4 : METAL2);
    G.torno(-3.4, 0, 12.6, 18.2, [[12.6, 3.5], [15.4, 3.4], [17.2, 2.4], [18.2, 1]], (x, y, z) => { const a = Math.atan2(x + 3.4, y); return a > -1.1 && a < -.6 ? '#FFB4AA' : fra(z / 1.15) < .24 ? '#A82A22' : '#E0453A'; });
    /* o sensor de movimento, a antena e os fios */
    G.caixa(3, 8.8, -1.4, 3.6, 11.4, 14.4, BRANCO, 1);
    G.bola(5.9, 3, 13, 2.2, 1.7, 1.7, (x, y, z) => fra(x / .9) < .24 || fra(z / .9) < .24 ? '#C9C7BC' : '#F8F7F0');
    G.tubo([8.4, -4.2, 11.4], [8.4, -4.2, 13.2], 1.1, METAL4); G.tubo([8.4, -4.2, 13.2], [8.4, -4.2, 28], .42, METAL3); G.bola(8.4, -4.2, 28.4, .75, .75, .75, '#E0453A');
    G.caminho([[10.2, 1, 6], [13.4, 2.4, 3], [13, 6.6, .7]], .45, '#C23A34'); G.caminho([[10.2, -.6, 5], [14.6, -.4, 2], [15.2, 3, .7]], .45, PRETO);
    G.caixa(12, 16.6, 6, 9.6, 0, 2.6, '#2E5C99', .5); G.caixa(12.8, 13.8, 7.3, 8.3, 2.6, 3.4, METAL3); G.caixa(14.8, 15.8, 7.3, 8.3, 2.6, 3.4, METAL3);
    /* o fio de tropeço, num carretel */
    G.torno(-13.6, 4.6, 0, 3.4, 2.4, (x, y, z) => { const d = Math.hypot(x + 13.6, y - 4.6); return z < .6 || z > 2.8 ? METAL4 : d < 1.7 ? (fra(z / .6) < .4 ? '#A8A290' : '#D9D2B8') : undefined; });
    G.fio([[-12.2, 5.8, 1.6], [-9, 9.4, .2], [-2, 10, .2], [4, 8.6, .2]], '#D9D2B8');
  });

  /* ================================================================ OUTROS */
  modelo('radio', .35, G => {
    const VERDE = tons(['#34402C', '#2C3724', '#3E4B34'], 1.8);
    G.caixa(-4.2, 4.2, -2.4, 2.4, 0, 16.6, (x, y, z) => z < 3.6 ? '#22261E' : VERDE(x, y, z), 1);
    /* as quinas de borracha */
    G.pintar(-5, 5, -3, 3, 0, 17, (x, y, z) => Math.abs(x) > 3.5 && Math.abs(y) > 1.7 ? '#17171A' : undefined);
    /* a telinha, o alto-falante e as teclas */
    G.caixa(-3, 3, 2.4, 2.8, 11.6, 15.2, (x, y, z) => Math.abs(x) > 2.6 || z < 12 || z > 14.8 ? PRETO : '#8FD06A');
    G.naFrente(['.................', '.aaa...aa..a.aaa.', '.a.a....a....a...', '.aaa...a...a.aaa.', '.a.a..a......a.a.', '.aaa..aaa..a.aaa.'], {a:'#1E3A18'}, 0, 14.6, .35);
    G.pintar(-3.2, 3.2, 1.4, 3, 6.6, 10.8, (x, y, z) => fra(z / 1.05) < .42 && Math.abs(x) < 2.8 - Math.abs(z - 8.7) * .3 ? '#0F1012' : undefined);
    for (let c = 0; c < 3; c++) for (let l = 0; l < 2; l++) G.caixa(-2.9 + c * 2.15, -1.4 + c * 2.15, 2.4, 3, 3.9 + l * 1.4, 4.9 + l * 1.4, (x) => c === 2 && l === 0 ? '#D9741E' : '#C9C7BC');
    G.pintar(-2.4, 2.4, 1.4, 3, 1.4, 2.4, '#6A7458');
    /* o botão de falar do lado e o volume em cima */
    G.caixa(-4.9, -4.2, -1, 1.4, 8.4, 13.4, (x, y, z) => fra(z / 1.1) < .3 ? '#A8541A' : '#D9741E');
    for (const [y, z] of [[0, 6.2], [0, 4.8]]) G.caixa(-4.7, -4.2, y - .8, y + .8, z, z + .8, PRETO);
    G.torno(1.9, 0, 16.6, 19, 1.35, (x, y, z) => fra(Math.atan2(x - 1.9, y) * 2.8) < .4 ? '#3A3C42' : PRETO); G.torno(1.9, 0, 19, 19.4, .5, METAL3);
    G.torno(.1, -1, 16.6, 17.6, .8, '#E0453A');
    /* a antena de borracha */
    G.torno(-2.4, 0, 16.6, 18.4, 1.2, METAL4);
    G.torno(-2.4, 0, 18.4, 29.4, [[18.4, 1.0], [27.8, .65], [29.4, .8]], (x, y, z) => fra(z / 1.4) < .3 ? '#33363C' : PRETO);
    /* o prendedor atrás e a cordinha */
    G.caixa(-1.8, 1.8, -3.5, -2.8, 4, 13, '#17171A', .4); G.caixa(-1.8, 1.8, -2.8, -2.4, 11.8, 13, '#17171A');
    G.caminho([[4.1, 0, 2.6], [6, 1.6, .8], [7.4, -.6, .5], [5.6, -2, 1], [4.1, -.6, 2]], .34, '#17171A');
    G.caixa(-1.4, 1.4, 2.4, 2.8, .6, 1.2, '#8FA06A');
  });

  modelo('acessorio', .3, G => {
    /* um pano com acessórios soltos em cima: é só o monte; qual é aparece no nome do item */
    G.girada(0, 0, .08, 12.4, 6.4, 0, .9, (u, w, x, y, z) => { if (Math.abs(u) > 11.4 && Math.abs(w) > 5.4) return undefined; return Math.abs(Math.abs(w) - 5.4) < .2 || Math.abs(Math.abs(u) - 11.4) < .2 ? (fra((u + w) / .9) < .5 ? '#8A7458' : '#4C3626') : mancha(x, y, 0, 1.2) < .25 ? '#43301F' : '#4C3626'; });
    const preto = tons(['#26282D', '#202226', '#2E3036'], 1.2);
    /* a luneta com os anéis e as lentes */
    G.tubo([-9, -2, 3.2], [-4.6, -2, 3.2], 2.2, (s, d) => s < .08 ? (d < 1.5 ? (d < .6 ? '#8AD8F0' : '#2B5A72') : '#17181A') : preto(s * 9, d, 0));
    G.tubo([-4.6, -2, 3.2], [4.4, -2, 3.2], 1.4, (s, d, a, x, y, z) => preto(x, y, z));
    G.tubo([4.4, -2, 3.2], [8.2, -2, 3.2], 1.9, (s, d) => s > .9 ? (d < 1.3 ? '#2B5A72' : '#17181A') : preto(s * 7, d, 0));
    for (const x of [-4.8, -2, 2.6]) G.tubo([x, -2, 3.2], [x + .8, -2, 3.2], x === -4.8 ? 2.4 : 1.75, '#4A4D55');
    G.torno(.2, -2, 4.4, 6, .95, (x, y, z) => fra(Math.atan2(x - .2, y + 2) * 2.8) < .4 ? '#4A4D55' : '#26282D');
    for (const x of [-1.8, 2.2]) G.caixa(x, x + 1, -2.9, -1.1, .9, 2.2, METAL4);
    /* o punho e a lanterna */
    G.caminho([[-6.6, 2.6, 1.9], [-4.8, 3.6, 1.9]], 1.1, '#17181A');
    G.linha([-5.6, 3.1, 1.9], [-7.6, 5.8, 1.7], 1.15, (x, y) => fra((x - y) / 1) < .3 ? '#33363C' : '#1D1E21', .95);
    G.caixa(-7, -3.6, 1.9, 3.4, 2.4, 3.4, '#3A3D45', .4);
    G.tubo([.6, 3.2, 2.2], [7.4, 3.2, 2.2], s => s > .72 ? 1.55 : 1.15, (s, d, a) => s > .95 ? (d < 1.1 ? '#FFF3C4' : METAL) : s > .72 ? '#4A4D55' : fra(s * 11) < .35 ? '#4A4D55' : '#26282D');
    G.caixa(2.4, 3.6, 2.8, 3.6, 3.2, 3.9, '#E0453A');
    /* o flanela e uns parafusos */
    G.girada(9, 3, -.35, 2.6, 2, .9, 1.8, (u, w) => (Math.floor(u / .9) + Math.floor(w / .9)) % 2 ? '#D8C23A' : '#C9B232');
    for (const [x, y] of [[6.8, .6], [8, -4.4], [10, -2.6]]) G.tubo([x, y, .9], [x, y, 1.8], .65, (s, d) => d < .25 ? PRETO : METAL);
  });

  modelo('galao', .65, G => {
    const AZ = tons(['#3A6EA5', '#33648F', '#4580B8'], 3, .82, .92);
    G.caixa(-13.4, 13.4, -7.6, 7.6, 0, 31, AZ, 3.6);
    G.caixa(-12, 12, -6.6, 6.6, 31, 33, AZ, 3.2);
    G.caixa(-13.4, 5, -7.6, 7.6, 33, 35, AZ, 3);
    /* os frisos que dão força e o nível da água aparecendo */
    for (const z of [3.4, 6.2, 25.4]) G.pintar(-15, 15, -9, 9, z, z + 1.1, '#2A5478');
    G.pintar(9.4, 12.2, -9, 9, 7.8, 24, (x, y, z) => Math.abs(y) > 5.8 ? (fra(z / 3.2) < .18 ? BRANCO : z < 20 ? '#8CC4EA' : '#C4DCEE') : undefined);
    /* o rótulo */
    G.pintar(-10.6, 7.6, 5.6, 8, 9.4, 21.4, (x, y, z) => z > 20.4 || z < 10.4 ? '#174A80' : BRANCO);
    G.texto(palavra('ÁGUA', 'a'), '#174A80', 20.2);
    G.naFrente(['....b....', '...bbb...', '..bbbbb..', '.bbcbbbb.', '.bcbbbbb.', '..bbbbb..', '...bbb...'], {b:'#3E94D8', c:BRANCO}, -.35, 15.2, .65);
    /* a alça vazada, o bico e a tampa */
    for (const x of [-10.4, 1.4]) G.caixa(x - 1.6, x + 1.6, -2.2, 2.2, 35, 39.4, '#2F5A88', 1);
    G.tubo([-12, 0, 39.4], [3, 0, 39.4], 2, (s, d, a, x) => fra(x / 2.2) < .3 && Math.sin(a) < 0 ? '#244668' : '#2F5A88');
    G.torno(8.6, 0, 31.6, 35.4, 3, '#2F5A88');
    G.torno(8.6, 0, 35.4, 38.8, 3.5, (x, y, z) => fra(Math.atan2(x - 8.6, y) * 2.6) < .38 ? '#C9C7BC' : BRANCO);
    G.caminho([[11.8, 1.8, 36], [13.4, 4, 32], [8, 6.6, 33], [4.6, 3, 35.4]], .5, '#244668');
    /* os arranhões */
    G.pintar(-15, 15, -9, 9, 0, 9, (x, y, z) => mancha(x * .5, y, z * 2.2, 1.3) < .07 ? '#8AB0CE' : undefined);
  });

  modelo('livro', .4, G => {
    const CAPA = tons(['#8E2F28', '#7E2822', '#A23A31'], 2.2, .78, .9), OURO = '#D9B24A';
    const folha = (x, y, z) => fra(z / .85) < .34 ? '#C9C0A2' : '#EDE6CF';
    G.caixa(-9, 9, -12, 12, 0, 1.2, CAPA, .8);
    G.caixa(-8.2, 8.4, -11.4, 11.4, 1.2, 5.6, folha, .4);
    G.caixa(-9, 9, -12, 12, 5.6, 6.8, CAPA, .8);
    /* a lombada arredondada, com as faixas */
    G.tubo([-8.6, -12, 3.4], [-8.6, 12, 3.4], 3.4, (s, d, a, x, y, z) => x > -8.2 ? undefined : Math.abs(Math.abs(y) - 8) < .55 || Math.abs(Math.abs(y) - 6) < .25 ? OURO : CAPA(x, y, z));
    /* as cantoneiras e o desenho dourado da capa */
    G.pintar(-12, 10, -13, 13, 5.8, 6.8, (x, y) => (x > 6.2) && Math.abs(y) > 9.2 && x - 6.2 + Math.abs(y) - 9.2 > 1.6 ? (fra((x + y) / 1.2) < .24 ? '#A8862E' : OURO) : undefined);
    G.pintar(-6.8, 7.4, -10.2, 10.2, 6.4, 6.8, (x, y) => { const mx = Math.abs(x - .3), my = Math.abs(y); return (Math.abs(mx - 6.2) < .22 && my < 9.2) || (Math.abs(my - 9.2) < .22 && mx < 6.4) ? OURO : undefined; });
    G.emCima(['aaaaaaaaaaaaaaaaaaaaa', '.....................', '...aaaaaaaaaaaaaaa...'], {a:OURO}, .3, -6.2);
    G.emCima(['......a......', '.....aaa.....', '....aa.aa....', '...aa.a.aa...', '..aa.aaa.aa..', '.aaaaaaaaaaa.', '..aa.aaa.aa..', '...aa.a.aa...', '....aa.aa....', '.....aaa.....', '......a......'], {a:OURO}, .3, .6);
    G.emCima(['..aaaaaaaaaaa..'], {a:OURO}, .3, 6.6);
    /* o marcador de fita saindo por baixo e uma folha solta */
    G.caminho([[2, 10.6, 4], [2.2, 13, 2.6], [3.4, 14.6, .5], [5, 15.6, .4]], .5, '#E8B81E');
    G.girada(10.6, -5.4, -.3, 2.6, 4, 0, .4, (u, w) => fra(w / 1.3) < .34 && Math.abs(u) < 2 && w > -3 && w < 3.2 ? '#8A8478' : '#F2EBD4');
  });

  /* ================================================================ DE MISSÃO */
  modelo('caixa', .65, G => {
    const tabua = (a, b, tom) => veio(a, b, tom);
    G.forma(-16.4, 16.4, -12.4, 12.4, 0, 20.6, (x, y, z) => fra(z / 5.2) < .13 ? '#5A3C1E' : tabua(x + y, z * 1.4, Math.floor(z / 5.2)));
    G.forma(-16.4, 16.4, -12.4, 12.4, 19.4, 20.6, (x, y) => fra((y + 12.4) / 6.2) < .1 ? '#5A3C1E' : tabua(x, y, Math.floor((y + 12.4) / 6.2) + 1));
    /* a moldura de sarrafos nas quinas */
    const moldura = (x, y, z) => '#7A5430';
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) G.caixa(sx * 15.4 - 1.8, sx * 15.4 + 1.8, sy * 11.4 - 1.8, sy * 11.4 + 1.8, 0, 21.4, (x, y, z) => veio(z, x + y, 1) === '#6E4A26' ? '#5A3C1E' : moldura(x, y, z));
    for (const z of [0, 19]){ for (const sy of [-1, 1]) G.caixa(-17.2, 17.2, sy * 11.4 - 1.8, sy * 11.4 + 1.8, z, z + 2.4, (x) => veio(x, z, 0) === '#6E4A26' ? '#5A3C1E' : '#7A5430'); for (const sx of [-1, 1]) G.caixa(sx * 15.4 - 1.8, sx * 15.4 + 1.8, -13.2, 13.2, z, z + 2.4, '#7A5430'); }
    for (const x of [-15.4, 15.4]) for (const z of [1.2, 10.4, 20.2]) G.caixa(x - .6, x + .6, 12.9, 13.6, z - .6, z + .6, METAL2);
    /* as cintas de metal */
    for (const x of [-11.7, 11.7]) G.forma(x - 1, x + 1, -13.4, 13.4, 0, 22.2,(px, py, pz) => { const fora = Math.abs(py) > 12.4 || pz > 20.6; return fora && Math.abs(py) < 13.4 && pz < 21.8 ? (fra((py + pz) / 5.5) < .12 ? METAL3 : ferrugem('#7A7E86', .2, 1.2)(px, py, pz)) : undefined; });
    /* o papel com o carimbo, o texto pintado e o lacre de cera */
    G.pintar(-8.4, 8.4, 11, 14, 2.8, 9.4, (x, y, z) => y < 11.6 ? undefined : '#E4D6B0');
    for (const [z, w] of [[8, 6.4], [6.4, 4.6], [4.8, 5.6]]) G.pintar(-7.2, -7.2 + w, 11.6, 14, z, z + .65, (x) => mancha(x, z, 0, 1) < .2 ? undefined : '#5A4A3A');
    G.pintar(1, 8, 11.6, 14, 3, 8.4, (x, y, z) => { const d = Math.hypot(x - 4.6, z - 5.6); return Math.abs(d - 2.2) < .38 || (Math.abs((x - 4.6) - (z - 5.6) * 1.6) < .45 && d < 2.2) ? '#A8322A' : undefined; });
    G.texto(palavra('LACRADA', 'a'), '#2A1A0C', 18.4);
    /* a fita do lacre em cima, em cruz, com a cera */
    G.pintar(-2, 2, -14, 14, 19.4, 22.2, (x, y, z) => !G.tem(x, y, z + .65) ? '#C2453A' : undefined);
    G.pintar(-18, 18, -2, 2, 19.4, 22.2, (x, y, z) => !G.tem(x, y, z + .65) ? '#C2453A' : undefined);
    G.torno(0, 0, 20.4, 22.6, 4, (x, y, z) => { const d = Math.hypot(x, y), a = Math.atan2(x, y); if (d > 3.4 + Math.sin(a * 7) * .5) return undefined; return d < 2.3 && d > 1.5 ? '#6E140E' : '#9A2018'; });
    G.emCima(['a...a', '.a.a.', '..a..', '.a.a.', 'a...a'], {a:'#D9564A'}, 0, 0);
  });

  modelo('carta', .28, G => {
    /* o envelope fechado com o lacre */
    G.girada(-1.4, .4, .1, 8.6, 5.6, 0, 1.1, (u, w, x, y, z) => {
      if (z < .8) return '#D9D0B4';
      const dobra = Math.abs(w + 5.6 - (8.6 - Math.abs(u)) * .72);
      if (dobra < .22) return '#B8AE8E';
      if (Math.abs(w - 5.6 + (8.6 - Math.abs(u)) * .5) < .18 && Math.abs(u) > 3.6) return '#C9C0A2';
      return w < -5.6 + (8.6 - Math.abs(u)) * .72 ? '#E6DDC0' : mancha(x, y, 0, 2) < .15 ? '#E4DBC0' : '#EDE6CF';
    });
    G.torno(-1.55, -.2, 1.1, 1.95, 1.75, (x, y, z) => { const d = Math.hypot(x + 1.55, y + .2); if (d > 1.5 + Math.sin(Math.atan2(x + 1.55, y + .2) * 6) * .22) return undefined; return d < .95 && d > .55 ? '#6E140E' : '#A8241C'; });
    /* o selo e as linhas do endereço */
    G.emCima(['rrrrrrrr', 'r.vvvv.r', 'r.vaav.r', 'r.aaaa.r', 'r.vvvv.r', 'rrrrrrrr'], {r:'#C9C0A2', v:'#2E6E8A', a:'#E8B83A'}, 4.6, 3.4);
    G.emCima(['aaaaaaaaaaaaaaa.aaaa', '....................', 'aaaaaaa.aaaaaaaa....', '....................', 'aaaa.aaaaa..........'], {a:'#4A4438'}, -1.8, 3.5);
    /* a folha escrita saindo ao lado */
    G.girada(8.2, -2.6, -.34, 4.4, 5.8, 0, .55, (u, w, x, y, z) => {
      if (z < .28) return '#D9D0B4';
      return fra((w + 5.8) / 1.12) < .26 && u > -3.4 && u < 3.4 - sorte(Math.floor((w + 5.8) / 1.12)) * 2.6 && w > -4.6 && w < 4.6 && fra(u / 1.7 + w) > .14 ? '#3A4A6A' : '#F6F0DC';
    });
  });

  modelo('caderno', .35, G => {
    const CAPA = tons(['#5E3A22', '#52321C', '#6E4628'], 1.6, .76, .9);
    G.caixa(-8.4, 8.4, -11.2, 11.2, 0, 1.1, CAPA, .8);
    G.caixa(-7.8, 7.8, -10.6, 10.6, 1.1, 3.6, (x, y, z) => fra(z / .72) < .34 ? '#C9C0A2' : '#E7E0C8', .4);
    G.caixa(-8.4, 8.4, -11.2, 11.2, 3.6, 4.7, CAPA, .8);
    G.caixa(-9, -7.4, -11.2, 11.2, 0, 4.7, '#3E2414', .6);
    /* a costura da lombada e o elástico */
    G.pintar(-7.2, -6.4, -11, 11, 3.8, 4.7, (x, y) => fra(y / 1.4) < .55 ? '#C9A872' : undefined);
    G.forma(4.2, 5.6, -11.6, 11.6, 0, 5.2, (x, y, z) => z > 4.5 || Math.abs(y) > 11 ? '#26262A' : undefined);
    /* a etiqueta com as contas */
    G.pintar(-4.8, 3.2, -7.4, -1, 4.2, 4.7, (x, y) => x < -4.4 || x > 2.8 || y < -7 || y > -1.4 ? '#8A7A52' : '#E4D6B0');
    G.emCima(['.aaaaaaaaaaaaaaaa.', '..................', '.aaaaa..aaa..aa...', '..................', '.aaaaaaa.aaa..aa..'], {a:'#4A3A24'}, -.8, -4.1);
    /* os riscos e o canto gasto */
    G.pintar(-6, 4, 0, 11, 4.2, 4.7, (x, y) => mancha(x * .6, y * 2.4, 0, 1) < .06 ? '#8A6440' : undefined);
    /* o lápis e a ponta da fita marcadora */
    G.tubo([10.8, -9, .75], [10.8, 6.4, .75], .75, (s, d, a) => Math.sin(a) > .3 ? '#F2C230' : '#D9A81E');
    G.tubo([10.8, 6.4, .75], [10.8, 7.6, .75], .8, METAL2); G.tubo([10.8, 7.6, .75], [10.8, 9, .75], .75, '#E8808A');
    G.tubo([10.8, -9, .75], [10.8, -11.4, .75], s => .75 - s * .6, s => s > .62 ? '#26262A' : '#D6AE74');
    G.caminho([[-1.4, 10.8, 2.4], [-1.6, 12.6, .8], [-.4, 14.2, .3]], .42, '#B8352C');
  });

  modelo('mapa', .35, G => {
    const MU = 12.6, MW = 9.4;
    /* a folha aberta, com os vincos das dobras */
    const chao = (x, y) => Math.abs(fra((x + MU) / (MU / 2) / 2) - .5) * 1.5 + (x > 9 && y > 5 ? (x - 9) * (y - 5) * .09 : 0);
    G.forma(-MU, MU, -MW, MW, 0, 4.6, (x, y, z) => {
      const h = chao(x, y); if (z < h || z > h + .62) return undefined;
      if (Math.abs(fra((x + MU) / (MU / 2)) - .5) > .465 || Math.abs(y) < .2) return '#B8A674';
      if (Math.abs(x) > MU - .5 || Math.abs(y) > MW - .5) return '#C4B082';
      if (Math.abs(y - Math.sin(x * .32) * 3.2 - x * .18 + 1.4) < .55) return '#3A78B0';                  /* o rio */
      const mato = Math.hypot((x + 7) / 4.4, (y - 4.4) / 3) < 1 || Math.hypot((x - 7.4) / 3.6, (y + 5) / 2.8) < 1;
      if (mato) return (Math.floor(x / .7) + Math.floor(y / .7)) % 2 ? '#9AB06A' : '#88A05A';
      if (Math.abs(x - 2.4 - Math.sin(y * .4) * 1.2) < .24 || Math.abs(y + x * .34 - 3.6) < .24) return '#6A5A42';   /* as ruas */
      if (x < -1 && y < -2.4 && fra(x / 2.6) < .62 && fra(y / 2.2) < .6) return '#C9B488';                    /* os quarteirões */
      return mancha(x, y, 0, 3) < .2 ? '#D2C08E' : '#DCCB9C';
    });
    const pintaTopo = (pts, cor) => G.emCima(['a'], {a:cor}, pts[0], pts[1]);
    /* o caminho pontilhado e os xis */
    const rota = [[-9.4, -6], [-6, -3.6], [-3.4, -4.4], [-.6, -2], [.8, .8], [4.2, 1.2], [6.4, 3.8], [8.4, 3.2]];
    for (let i = 0; i + 1 < rota.length; i++){ const a = rota[i], b = rota[i + 1], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / .35); for (let k = 0; k < n; k++) if ((k + i) % 4 < 2) pintaTopo([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n], '#B8352C'); }
    const xis = ['aa...aa', '.aa.aa.', '..aaa..', '.aa.aa.', 'aa...aa'];
    G.emCima(xis, {a:'#B8352C'}, 8.8, 2.4); G.emCima(['a.a', '.a.', 'a.a'], {a:'#B8352C'}, -9.4, -6.2);
    G.emCima(['...a...', '..aaa..', '...a...', '.a.a.a.', 'aaaaaaa', '.a.a.a.', '...a...', '..a.a..'], {a:'#4A3A24'}, -9.2, -.4);
    /* o lápis vermelho */
    G.tubo([-5, 11.6, .75], [7.4, 12.6, .75], .75, (s, d, a) => Math.sin(a) > .35 ? '#D9453A' : '#B8352C');
    G.tubo([7.4, 12.6, .75], [9.8, 12.8, .75], s => .75 - s * .6, s => s > .6 ? '#8E241C' : '#D6AE74');
  });

  modelo('gravador', .35, G => {
    const CORPO = tons(['#2A2C30', '#242629', '#33353A'], 2.2);
    G.caixa(-11, 11, -6.4, 6.4, 0, 5.4, CORPO, 1.6);
    G.pintar(-12, 12, -8, 8, 2.2, 2.8, METAL4);
    /* a janela da fita, com os dois carretéis */
    G.caixa(-8.8, 2.6, -4.6, 2, 5.4, 6.1, (x, y) => x < -8.2 || x > 2 || y < -4 || y > 1.4 ? METAL : '#8FA4AE', .6);
    G.pintar(-7.6, 1.4, -3.4, .8, 5.6, 6.1, (x, y) => y > -.4 ? '#5A3A28' : undefined);
    for (const cx of [-5.6, -.6]) G.forma(cx - 2, cx + 2, -3.2, .8, 5.7, 6.5, (x, y) => { const d = Math.hypot(x - cx, y + 1.2), a = Math.atan2(x - cx, y + 1.2); return d < 1.75 ? (d > 1.15 ? BRANCO : d < .35 ? PRETO : fra(a * .96) < .4 ? BRANCO : '#3A3C42') : undefined; });
    /* o alto-falante, o ponteiro e a luz */
    G.pintar(3.8, 10.2, -5, 1.8, 4.8, 5.4, (x, y) => { const d = Math.hypot(x - 7, y + 1.6); return d < 3.1 ? (d > 2.7 ? METAL2 : fra(x / .95) < .5 && fra(y / .95) < .6 ? '#0C0D0F' : '#3A3D45') : undefined; });
    G.caixa(4.2, 9.8, 2.4, 3.4, 5.4, 5.8, '#E9E7DD'); G.caixa(7.4, 7.9, 2.4, 3.4, 5.8, 6.1, '#C23A34');
    /* as teclas na beirada da frente */
    for (let n = 0; n < 5; n++){ const x = -8.4 + n * 2.5; G.caixa(x, x + 2, 2.8, 5.4, 5.4, 6.8, n === 0 ? '#C23A34' : METAL3, .4); G.pintar(x + .6, x + 1.4, 3.5, 4.6, 6.4, 6.8, n === 0 ? BRANCO : METAL4); }
    G.torno(9.2, 4.8, 5.4, 6.4, 1, '#3AD26A');
    /* o microfone na frente e a alça */
    G.pintar(3.6, 9, 5.2, 8, 1, 4.4, (x, y, z) => (Math.floor(x / .75) + Math.floor(z / .75)) % 2 ? '#0F1012' : undefined);
    G.pintar(-9.6, -2, 5.2, 8, .9, 1.9, METAL2);
    G.caminho([[-11, -3.6, 4], [-13.6, -2.4, 1], [-14, 2.2, .6], [-11, 3.6, 4]], .5, '#17171A');
    /* uma fita guardada ao lado */
    G.girada(-1.6, 10.6, .12, 5, 3.1, 0, 1.5, (u, w, x, y, z) => { if (z < 1.1) return '#2E3034'; if (Math.abs(u) < 3.9 && w > -2.4 && w < 1.2){ const d = Math.min(Math.hypot(u - 2, w + .4), Math.hypot(u + 2, w + .4)); if (d < .95) return d < .4 ? PRETO : BRANCO; if (Math.abs(u) < .9 && Math.abs(w + .4) < .75) return '#5A3A28'; return w < -1.6 ? '#C23A34' : '#E4D6B0'; } return w > 2 ? '#1D1E21' : '#3A3C42'; });
  });
})();
