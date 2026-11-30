/* MATERIAIS em voxel fino: as matérias-primas e a munição. Só o desenho; os números ficam em itens.js.
   Mesmo escultor da comida (comida-voxel.js, carregar antes). Em centímetros (x = lado, y = frente, z = altura).
   A munição é só a aparência de um objeto de jogo. */
(() => {
  if (typeof ComidaVoxel !== 'object') return;
  const {modelo, tons, mancha, acaso, fra, interp, metal} = ComidaVoxel.oficina;
  const METAL = '#B9BEC6', METAL2 = '#8E949C', METAL3 = '#DDE1E6', METAL4 = '#6C727A', BRANCO = '#F1F0EA', PRETO = '#1D1E21';
  const PI = Math.PI;
  const sorte = (n, s = 0) => acaso(n, s, 7);
  /* ferro com ferrugem em placas */
  const ferrugem = (base, quanto = .3, t = 1.3) => (x, y, z) => { const m = mancha(x, y, z, t); return m < quanto * .45 ? '#6E3418' : m < quanto ? '#9A5224' : typeof base === 'function' ? base(x, y, z) : base; };
  const casca = (x, y, z) => { const m = mancha(x, y, z, 1.1); return m < .2 ? '#4A3220' : m < .38 ? '#5A3E28' : m > .9 ? '#8A6A48' : '#6E4E32'; };
  /* a ponta cortada ou quebrada da madeira, com os anéis */
  const miolo = d => d < .4 ? '#7A5228' : fra(d / .9) < .34 ? '#B88A52' : '#D6AE74';

  /* ================================================================ DO MATO */
  modelo('galho', .6, G => {
    const tronco = [[-25, 1, 2.1], [-14, -.8, 2.5], [-2, .8, 2.4], [9, -1, 2.2], [18, .2, 2.5], [25, 2, 2.0]];
    G.caminho(tronco, 2.2, casca, 1.3);
    for (const [de, meio, fim, r] of [[[-9, .2, 2.6], [-13, 7, 2.8], [-15.5, 12.5, .9], 1.15], [[5, -.5, 2.2], [10.5, -7.5, 3.2], [16, -10.5, 1.6], 1.05], [[16, 0, 2.6], [19, 5.5, 3.2], [24, 8.4, 1.2], .8], [[-19, -.4, 2.4], [-23, -5, 2], [-24.6, -8.4, .8], .75]]){
      G.caminho([de, meio, fim], r, casca, .45);
      G.linha(meio, [meio[0] + (fim[0] - de[0]) * .18, meio[1] - (fim[1] - de[1]) * .14, meio[2] + 1.6], .42, casca, .3);
    }
    /* os nós e os riscos da casca */
    for (const [x, y, z] of [[-17, -1.9, 3], [-4, 2.4, 3.2], [12, .9, 3.6]]){ G.bola(x, y, z, 1.3, 1, 1, '#4A3220'); G.bola(x, y + (y > 0 ? .5 : -.5), z, .6, .6, .6, '#2E1E12'); }
    G.pintar(-26, 26, -3, 3, 2.9, 6, (x, y) => fra(y * .75 + Math.sin(x * .35) * .6) < .16 ? '#3E2A1A' : undefined);
    /* as pontas quebradas, claras, com lascas */
    for (const [cx, cy, cz, r, s] of [[-25.4, 1.1, 2.1, 2.2, -1], [25.2, 2, 2, 1.35, 1]]){
      G.tubo([cx - s * .4, cy, cz], [cx + s * .7, cy, cz], r - .15, (t, d) => miolo(d));
      G.linha([cx + s * .5, cy + .8, cz + .4], [cx + s * 2.2, cy + 1.2, cz + .9], .45, '#D6AE74', .2);
    }
    /* as folhas, umas verdes e umas secas */
    for (const [de, ate, larg, a, b] of [[[-15.2, 11.6, 1.4], [-20.5, 14.5, 1], 1.8, '#4E8A34', '#7AB04A'], [[-14.6, 11.8, 1.2], [-11, 16.5, .6], 1.5, '#3F7A2E', '#6AA044'], [[15.6, -10.2, 1.8], [22, -9.4, 1.2], 1.7, '#4E8A34', '#7AB04A'],
      [[13.6, -9.6, 2.2], [13, -15.6, .8], 1.4, '#8A6A22', '#B89034'], [[23.6, 8.2, 1.4], [27.6, 11.6, 1], 1.4, '#3F7A2E', '#6AA044'], [[-6, -4.5, .3], [-1, -7.6, .3], 1.5, '#9A6A24', '#C49440']]) G.folha(de, ate, larg, a, b);
  });

  modelo('pedra', .4, G => {
    const CINZA = tons(['#8A867E', '#78746C', '#9C988E'], 1.4, .62, .84);
    const grao = (x, y, z) => { const m = mancha(x, y, z, .5); return m < .06 ? '#5E5A54' : m > .955 ? '#C9C5BA' : CINZA(x, y, z); };
    G.pedra(-1, 0, 3.6, 7, 5.8, 4.4, grao, 2);
    G.pedra(7.2, 3.6, 2.1, 3.7, 3.1, 2.7, grao, 5);
    G.pedra(-6.6, -5, 1.5, 3, 2.6, 2, grao, 9);
    /* o veio claro e o musgo por cima */
    G.pintar(-9, 6, -7, 7, 0, 9, (x, y, z) => Math.abs(x * .5 + y * .28 - z * .85 + 2.6 + Math.sin(y) * .4) < .28 ? '#CFCABC' : undefined);
    G.pintar(-9, 3, -7, 3, 5.2, 9, (x, y, z) => { const m = mancha(x, y, 0, 1.5); return m < .3 && !G.tem(x, y, z + .4) ? (mancha(x, y, z, .5) < .5 ? '#5E7230' : '#76893C') : undefined; });
    for (const [x, y, r] of [[5.4, -4.6, 1.25], [-9.4, 1.8, 1], [3.6, 7, .9], [10.4, -.8, .8], [-2, -7.8, .7], [8.8, 7.2, .6]]) G.pedra(x, y, r * .65, r, r * .85, r * .75, grao, Math.round(x + 20));
  });

  modelo('ervas', .3, G => {
    /* dois maços amarrados, cruzados: um de folha larga e um de folha fina */
    const amarra = (cx, cy, cz, dx, dy) => { for (const s of [-.6, 0, .6]) G.tubo([cx - dy * 1.4 + dx * s, cy + dx * 1.4 + dy * s, cz], [cx + dy * 1.4 + dx * s, cy - dx * 1.4 + dy * s, cz], .38, '#C9B06A'); };
    for (let n = 0; n < 7; n++){
      const a = (n - 3) * .75, base = [-8.5, -1 + (n - 3) * .25, .4], meio = [-3.5, -1 + (n - 3) * .3, 1 + (n % 3) * .45], ponta = [2.2 + sorte(n) * 1.8, -1 + a * 1.9, 1.2 + sorte(n, 2) * 1.6];
      G.caminho([base, meio, ponta], .24, '#4E7A2A');
      G.folha(ponta, [ponta[0] + 3.4, ponta[1] + a * .75, ponta[2] - .3], 1.15, n % 2 ? '#4E8A34' : '#5E9A3C', '#86B854');
      for (const s of [-1, 1]) G.folha([(meio[0] + ponta[0]) / 2, (meio[1] + ponta[1]) / 2, (meio[2] + ponta[2]) / 2], [(meio[0] + ponta[0]) / 2 + 1.8, (meio[1] + ponta[1]) / 2 + s * 2.1, 1], .85, '#3F7A2E', '#6AA044');
    }
    amarra(-5.4, -1, 1.2, 1, 0);
    for (let n = 0; n < 5; n++){
      const base = [7.6 + (n - 2) * .3, -6.4, .4], ponta = [(n - 2) * 1.9 + 3.6, 4.4 + sorte(n, 5) * 2.4, 1.4 + sorte(n, 3)];
      const meio = [(base[0] + ponta[0]) / 2, (base[1] + ponta[1]) / 2, 2.2 + sorte(n, 4)];
      G.caminho([base, meio, ponta], .24, '#5E6E2A');
      for (let k = 1; k < 8; k++){ const t = k / 8, p = [meio[0] + (ponta[0] - meio[0]) * t, meio[1] + (ponta[1] - meio[1]) * t, meio[2] + (ponta[2] - meio[2]) * t]; for (const s of [-1, 1]) G.linha(p, [p[0] + s * 1.15, p[1] + .8, p[2] + .35], .26, k % 2 ? '#6A8A4A' : '#54743A', .2); }
      if (n % 2 === 0) for (let k = 0; k < 6; k++){ const a = k * 1.047; G.bola(ponta[0] + Math.sin(a) * .55, ponta[1] + .5 + Math.cos(a) * .55, ponta[2] + .4 + (k % 2) * .3, .42, .42, .42, k % 2 ? '#9A6AC0' : '#7E4EA8'); }
    }
    amarra(6.7, -3.9, 1.3, -.4, 1);
    /* a ponta do barbante e umas folhas caídas */
    G.fio([[6.4, -3.4, 2.2], [9.2, -2.4, .6], [10.8, -.4, .1]], '#C9B06A'); G.fio([[6.2, -3.6, 2.2], [8.4, -5.4, .2]], '#C9B06A');
    G.folha([-8.6, 4, .2], [-5.4, 5.8, .2], 1, '#7A8A2A', '#A4AE48'); G.folha([10, 4.4, .2], [11.8, 1.4, .2], .9, '#3F7A2E', '#6AA044');
    for (const [x, y] of [[-1, 6.2], [9.2, 7.4], [-6.8, -6]]){ G.bola(x, y, .4, .75, .75, .35, '#F2C21E'); G.bola(x, y, .65, .3, .3, .3, '#C48A10'); }
  });

  modelo('sementes', .3, G => {
    const juta = (x, y, z) => { const a = Math.atan2(x, y), u = Math.floor(a * 5 / .62), v = Math.floor(z / .62); return mancha(x, y, z, 1.8) < .14 ? '#9C855E' : (u + v) % 2 ? '#BCA478' : '#AB936A'; };
    G.torno(0, 0, 0, 12.4, [[0, 3.8], [.9, 5], [3.2, 5.3], [6.4, 4.4], [8.6, 2.5], [9.4, 1.9], [10.4, 2.6], [12.4, 3.5]], juta, 0, .8);
    /* a boca aberta, com as dobras */
    G.forma(-4, 4, -3.4, 3.4, 10.4, 12.8, (x, y, z) => Math.hypot(x, y / .8) < 2.2 + (z - 10.4) * .45 ? 0 : undefined);
    G.pintar(-4, 4, -4, 4, 10.4, 12.8, (x, y) => fra(Math.atan2(x, y) * 1.9) < .22 ? '#8F7850' : undefined);
    G.torno(0, 0, 10.4, 10.9, 1.9, '#4A3A22', 0, .8);
    G.torno(0, 0, 8.7, 9.9, 2.55, (x, y, z) => fra(z / .6 + Math.atan2(x, y) * 1.4) < .4 ? '#6E4A24' : '#8A6136', .8, .8);
    G.caminho([[1.4, 2, 9.3], [3, 3.8, 8], [2.6, 4.6, 5.6]], .26, '#8A6136'); G.caminho([[1.2, 2.1, 9.2], [.8, 4, 7.6]], .26, '#8A6136');
    /* o remendo com o broto bordado */
    G.pintar(-2.9, 2.9, 1.5, 6, 1.6, 6.4, (x, y, z) => Math.abs(x) > 2.5 || z < 2 || z > 6 ? (fra((x + z) / .9) < .5 ? '#6E5A38' : '#E4D6B0') : '#E4D6B0');
    G.naFrente(['.......g.....', '..ggg..g.ggg.', '.gllgg.gggllg', '..gggggggggg.', '......g......', '......g......', '....mmmmm....', '...mmmmmmm...'], {g:'#3F6E28', l:'#7AB04A', m:'#6E4A24'}, .1, 5.5, .3);
    /* o envelope de sementes deitado e as sementes espalhadas */
    G.girada(8.4, 1.6, -.42, 3.1, 4.1, 0, .6, (u, w) => w < -3 ? '#3F6E28' : Math.abs(u) > 2.8 ? '#D8CDA8' : '#EFE5C6');
    G.emCima(['....g....', '...ggg...', '...rrr...', '..rrrrr..', '.rrwrrrr.', '.rwrrrrr.', '.rrrrrrr.', '..rrrrr..', '...rrr...', '.........', '.mmmmmmm.', '.........', '..mmmmm..'], {g:'#4E8A34', r:'#C2402E', w:'#F08A70', m:'#8A7A58'}, 8.4, 1.8);
    for (let n = 0; n < 46; n++){ const a = sorte(n) * 2 * PI, d = 4.6 + sorte(n, 1) * 3.6, x = -1 + Math.sin(a) * d, y = 1.4 + Math.cos(a) * d * .7; if (x > 4.6 || y < -1) continue; const c = ['#D9B878', '#8A5A28', '#C49A54', '#4A3A1E'][Math.floor(sorte(n, 2) * 4)]; G.bola(x, y, .22, .45 + sorte(n, 3) * .2, .36, .32, c); }
    G.caminho([[-6.6, 3.4, 0], [-6.5, 3.5, 1.6], [-6.8, 3.6, 2.6]], .22, '#7AB04A');
    for (const s of [-1, 1]) G.folha([-6.8, 3.6, 2.5], [-6.8 + s * 2, 3.6 + s * .4, 3], .7, '#5E9A3C', '#8AC05A');
  });

  /* ================================================================ PANOS E FIOS */
  modelo('pano', .4, G => {
    /* três panos dobrados, um em cima do outro: a dobra é arredondada de um lado */
    const camada = (cx, cy, giro, mu, mw, z0, alto, trama, n) => G.girada(cx, cy, giro, mu, mw, z0, z0 + alto, (u, w, x, y, z) => {
      const h = (z - z0) / alto, sobra = u - (mu - 1.3);
      if (sobra > 0 && (sobra / 1.3) ** 2 + ((h - .5) * 2) ** 2 > 1.05) return undefined;
      if (h > .3 && h < .62 && u < -mu + 1.1) return undefined;                                          /* a abertura das duas folhas */
      if (Math.abs(Math.abs(w) - (mw - .9)) < .22 && fra(u / 1.1) < .6 && h > .6) return '#8A8068';       /* a costura da barra */
      return trama(u, w, n);
    });
    const xad = (a, b, c) => (u, w) => { const p = fra(u / 3.2) < .45, q = fra(w / 3.2) < .45; return p && q ? c : p || q ? b : a; };
    const liso = (a, b) => (u, w, n) => (Math.floor(u / .8) + Math.floor(w / .8) + n) % 2 ? a : b;
    camada(0, 0, .04, 11, 8, 0, 2.8, liso('#C9C2AE', '#BDB59F'), 0);
    camada(-.5, -.3, -.14, 9.6, 7, 2.8, 2.5, xad('#D8D2C0', '#8AA0B4', '#5C7894'), 1);
    camada(.4, .4, .2, 8.2, 5.8, 5.3, 2.4, liso('#D6D0BE', '#CBC4B0'), 1);
    /* o remendo costurado e o canto caindo na frente */
    G.pintar(-4.4, .4, -2.8, 2.4, 6.8, 8.6, (x, y) => { const borda = x < -3.9 || x > -.1 || y < -2.3 || y > 1.9; return borda ? (fra((x + y) / 1.1) < .5 ? '#4A3426' : undefined) : (Math.floor(x / .8) + Math.floor(y / .8)) % 2 ? '#9A6A44' : '#8A5C3A'; });
    G.girada(9.4, 7.4, .55, 4.4, 3.2, 0, 1.2, (u, w, x, y, z) => w > 3.2 - fra(u * 1.3) * 1.2 || z > .45 + Math.sin(u * 1.1) * .35 + .35 ? undefined : (Math.floor(u / .8) + Math.floor(w / .8)) % 2 ? '#B7AF98' : '#ADA48C');
    for (let n = 0; n < 16; n++){ const x = -9.8 + n * 1.2 + sorte(n) * .4; G.fio([[x, 7.6, .2], [x + (sorte(n, 1) - .5) * 1.4, 9 + sorte(n, 2) * 1.2, .1]], n % 2 ? '#D6D0BE' : '#A89F86'); }
  });

  modelo('linha', .25, G => {
    const madeira = (cx, cy) => (x, y) => fra(Math.hypot(x - cx, y - cy) / .8) < .3 ? '#7A5430' : '#9A7044';
    /* o carretel em pé */
    G.torno(-2.4, 0, 0, 1.2, 3.8, madeira(-2.4, 0)); G.torno(-2.4, 0, 1.2, 7.6, 2.9, (x, y, z) => fra(z / .75 + Math.atan2(x + 2.4, y) * .3) < .3 ? '#C9C0A2' : '#E4DCC0');
    G.torno(-2.4, 0, 7.6, 8.8, 3.8, madeira(-2.4, 0)); G.torno(-2.4, 0, 8.8, 9.1, 1.3, '#6E4A28'); G.torno(-2.4, 0, 8.8, 9.1, .65, '#2E1E12');
    /* o carretel de linha vermelha, deitado */
    G.tubo([3, 3.4, 2.6], [8.6, 3.4, 2.6], 2.0, (s, d, a) => fra(s * 8 + a * .12) < .3 ? '#8E241C' : '#B8352C');
    for (const x of [2.6, 8.4]) G.tubo([x, 3.4, 2.6], [x + .8, 3.4, 2.6], 2.6, (s, d) => d < .55 ? '#2E1E12' : fra(d / .75) < .3 ? '#7A5430' : '#9A7044');
    /* o fio solto serpenteando */
    G.fio([[-2, 2.9, 4], [-.4, 4.6, 1.2], [-2.6, 6.2, .1], [-5.8, 5, .1], [-6.6, 2, .1], [-8.2, 1, .1], [-8.6, 3.6, .1]], '#E4DCC0');
    G.fio([[7, 5.4, 2.4], [5.6, 6.8, .2], [2.2, 6.2, .1], [1, 4.6, .1]], '#B8352C');
    /* a agulha espetada */
    G.fio([[-1.2, 1.2, 6.4], [2.4, 2.4, 10.8]], METAL3); G.forma(2.1, 3.1, 2.1, 2.9, 10.5, 11.7, (x, y, z) => Math.hypot(x - 2.6, z - 11.1) < .55 && Math.hypot(x - 2.6, z - 11.1) > .18 ? METAL : undefined);
    /* os botões */
    for (const [x, y, c, c2] of [[2.6, -3, '#2E5C99', '#1E3E6A'], [5.8, -2, '#C9A23A', '#8A6E22'], [4, -5.4, '#E9E7DD', '#B9B7AC']]){
      G.torno(x, y, 0, .75, 1.35, (px, py, pz) => Math.hypot(px - x, py - y) > .95 ? c : pz > .5 ? c2 : c);
      for (const [a, b] of [[-.3, -.3], [.3, .3]]) G.pintar(x + a - .13, x + a + .13, y + b - .13, y + b + .13, .5, .75, PRETO);
    }
  });

  modelo('corda', .4, G => {
    const trancado = (t, f) => { const k = fra(t / 2.1 + f / (2 * PI) * 2); return k < .2 ? '#8F7040' : k < .6 ? '#C2A877' : '#D8C094'; };
    /* três voltas de corda, uma sobre a outra */
    const volta = (cx, cy, z, R, r) => G.forma(cx - R - r, cx + R + r, cy - R - r, cy + R + r, z - r, z + r, (x, y, pz) => {
      const a = Math.atan2(x - cx, y - cy), d = Math.hypot(x - cx, y - cy) - R, q = Math.hypot(d, pz - z);
      return q <= r ? trancado(a * R, Math.atan2(pz - z, d)) : undefined;
    });
    volta(0, 0, 1.5, 9.4, 1.55); volta(.2, -.1, 1.4, 6.5, 1.45); volta(.4, .3, 3.9, 8.6, 1.5); volta(-.3, 0, 4.1, 5.9, 1.35); volta(.1, -.2, 6.2, 7.5, 1.45);
    /* a amarração que segura o rolo */
    G.forma(-12.4, -3.4, -2.4, 2.4, 0, 8.4, (x, y, z) => {
      const d = Math.hypot((x + 7.9) / 4.3, (z - 3.6) / 4.3);
      return d <= 1 && d > .76 && Math.abs(y) < 2.2 ? (fra(y / 1.05) < .24 ? '#7A5E34' : fra(y / 1.05) < .62 ? '#A8895A' : '#C2A877') : undefined;
    });
    /* a ponta solta com o nó e o desfiado */
    const ponta = [[7.6, 4.6, 5.4], [11.2, 6.6, 3.2], [11.6, 9.6, 1.4], [8, 11.4, 1.3], [3.6, 11, 1.3]];
    for (let i = 0; i + 1 < ponta.length; i++) G.tubo(ponta[i], ponta[i + 1], 1.2, (s, d, a) => trancado(s * 4 + i * 4, a));
    for (let i = 1; i + 1 < ponta.length; i++) G.bola(...ponta[i], 1.2, 1.2, 1.2, '#B89A66');
    G.bola(3.4, 11, 1.5, 1.9, 1.7, 1.6, (x, y, z) => trancado(x + z * 1.3, y));
    for (let n = 0; n < 7; n++){ const s = (n - 3) * .42; G.fio([[2, 11 + s * .5, 1.4], [-.6 - sorte(n) * 1.4, 11 + s * 1.5, .4 + sorte(n, 1) * 2]], n % 2 ? '#D8C094' : '#A8895A'); }
  });

  modelo('couro', .4, G => {
    const pele = (x, y, z) => { const m = mancha(x, y, z, 1.6); return mancha(x, y, z, .5) < .05 ? '#6A4020' : m < .18 ? '#7A4A26' : m > .84 ? '#A86E40' : '#8E5A32'; };
    /* a pele estendida, com o contorno das patas */
    const contorno = (x, y) => { const a = Math.atan2(x, y); return Math.hypot(x / 12.4, y / 9.4) <= .82 + .18 * Math.pow(Math.abs(Math.sin(2 * a)), 3) + .035 * Math.sin(a * 11) + .025 * Math.sin(a * 17 + 1); };
    G.forma(-14.4, 14.4, -11.4, 11.4, 0, 1.6, (x, y, z) => {
      if (!contorno(x, y) || z > .8 + (mancha(x, y, 0, 3) < .3 ? .4 : 0)) return undefined;
      const beira = !contorno(x * 1.09, y * 1.09);
      return beira ? '#5E3818' : pele(x, y, z);
    });
    /* os furinhos de esticar e os vincos */
    for (let n = 0; n < 26; n++){ const a = n / 26 * 2 * PI, f = (.74 + .15 * Math.pow(Math.abs(Math.sin(2 * a)), 3)); G.pintar(Math.sin(a) * 12.4 * f - .3, Math.sin(a) * 12.4 * f + .3, Math.cos(a) * 9.4 * f - .3, Math.cos(a) * 9.4 * f + .3, 0, 1.6, '#3E2410'); }
    G.pintar(-12, 12, -9, 9, .4, 1.6, (x, y) => Math.abs(y - Math.sin(x * .38) * 2.4 + 1.5) < .28 || Math.abs(x - 4 - Math.sin(y * .5) * 1.4) < .26 && y > 0 ? '#6E421F' : undefined);
    /* um lado enrolado, mostrando o avesso claro */
    G.tubo([-6.4, -8.4, 3], [-6.4, 8.4, 3], 2.7, (s, d, a, x, y, z) => {
      if (s < .025 || s > .975) return fra(d / .8 - a / (2 * PI)) < .4 ? '#C99A6A' : '#6A4020';
      return d < .8 ? '#3E2410' : pele(x, y, z);
    });
    G.girada(-2.4, .2, 0, 1.7, 7.8, .8, 1.6, (u, w, x, y) => mancha(x, y, 0, 1.2) < .3 ? '#B8895A' : '#C99A6A');
    /* as tiras de couro amarrando o rolo */
    for (const y of [-4.6, 4.6]){ G.tubo([-6.4, y - .6, 3], [-6.4, y + .6, 3], 3.05, (s, d) => d > 2.4 ? '#3E2410' : undefined); G.bola(-6.4, y, 6, 1, .9, .8, '#4A2C14'); G.caminho([[-6.4, y, 6], [-3.4, y + 1.2, 4.8], [-1.8, y + 2.6, 1.6]], .3, '#4A2C14'); }
    /* um retalho solto */
    G.girada(9.4, 8.8, .7, 3, 2.1, 0, .7, (u, w, x, y, z) => Math.abs(u) + Math.abs(w) * .7 > 3.4 ? undefined : pele(x + 9, y, z));
  });

  /* ================================================================ SUCATAS */
  modelo('sucata', .35, G => {
    const ACO = tons(['#4D545E', '#444A54', '#58606A'], 2);
    /* a chapa torta, com os furos, e um pedaço de telha ondulada atrás */
    G.girada(-5, -.4, .18, 8.4, 6, 0, 3.4, (u, w, x, y, z) => { const h = .4 + Math.max(0, u - 4) * .4 + Math.max(0, -w - 3.6) * .3; if (z < h - .45 || z > h + .5 || (u > 5.6 && w > 2.2 + fra(u * .7) * 2)) return undefined; return ferrugem(ACO, .3, 1.8)(x, y, z); });
    for (const [u, w] of [[-6.8, -3], [-6.8, 4.4], [2, -3.2]]){ const x = -5 + u * Math.cos(.18) - w * Math.sin(.18), y = -.4 + u * Math.sin(.18) + w * Math.cos(.18); G.torno(x, y, .9, 1.35, .8, (px, py) => Math.hypot(px - x, py - y) < .35 ? PRETO : METAL2); }
    G.girada(-7.2, 8.4, -.3, 6, 3.4, 0, 3, (u, w, x, y, z) => { const h = 1.2 + Math.sin(u * 1.9) * .75; return z >= h - .35 && z <= h + .35 && !(u < -3.8 && w > .6 + fra(u * .9) * 2) ? ferrugem(Math.sin(u * 1.9) > .2 ? '#A4AAB2' : '#80868E', .16, 1.4)(x, y, z) : undefined; });
    /* a engrenagem */
    G.forma(4.4, 15.2, -1.8, 9, 0, 2.4, (x, y, z) => {
      const dx = x - 9.8, dy = y - 3.6, d = Math.hypot(dx, dy), a = Math.atan2(dx, dy);
      if (d > (fra(a / (2 * PI) * 11) < .5 ? 5.2 : 4) || d < 1.2) return undefined;
      if (z > 1.2 && d > 1.9 && d < 3.2 && fra(a / (2 * PI) * 5) < .55) return undefined;                 /* os alívios */
      return d < 1.9 ? METAL3 : ferrugem('#8A8E96', .14, 1.1)(x, y, z);
    });
    /* o cano, oco na ponta */
    G.tubo([-11, -6.4, 2.3], [3.4, -8.4, 2.3], 1.9, (s, d, a, x, y, z) => (s < .08 || s > .92) && d < 1.2 ? (s > .96 || s < .04 ? undefined : '#2A2624') : s < .05 || s > .95 ? METAL : ferrugem('#8A8E96', .3, 1.1)(x, y, z));
    for (const s of [.2, .74]) G.tubo([-11 + 14.4 * s, -6.4 - 2 * s, 2.3], [-11 + 14.4 * (s + .08), -6.4 - 2 * (s + .08), 2.3], 2.3, (t, d) => d > 1.6 ? '#4D5661' : undefined);
    /* a mola */
    for (let n = 0; n <= 190; n++){ const t = n / 190, a = t * 2 * PI * 4.5; G.bola(-.4 + t * 9.6, 11.4 + Math.sin(a) * 1.9, 2.3 + Math.cos(a) * 1.9, .34, .34, .34, Math.cos(a) > .3 ? '#DDE1E6' : '#9AA0A8'); }
    /* parafusos, porcas e arruelas */
    const parafuso = (a, b) => { G.linha(a, b, .45, '#9AA0A8'); G.tubo(b, b.map((v, i) => v + (b[i] - a[i]) * .28), 1.0, (s, d) => d < .35 ? METAL4 : METAL); };
    parafuso([6.4, -4.6, .6], [10.4, -3.6, .6]); parafuso([12.8, -6.2, .6], [11.2, -9.6, .6]);
    for (const [x, y] of [[8, -7.4], [14.4, -2.6], [5.6, -10], [-1.6, 6.4]]) G.torno(x, y, 0, .9, 1.15, (px, py) => Math.hypot(px - x, py - y) < .5 ? undefined : Math.max(Math.abs(px - x), Math.abs(py - y)) > .82 ? METAL2 : METAL);
    /* um fio que sobrou */
    G.caminho([[-8, 2, 1.4], [-3, 3.4, 3.4], [.4, 1.4, 1], [3.6, -2.6, .4]], .36, '#B8352C');
  });

  modelo('plastico', .4, G => {
    /* a garrafa amassada, deitada */
    const AZ = tons(['#7FBCC8', '#6AA8B4', '#A8D6DE'], 1.4, .6, .84);
    G.tubo([-10, -2.2, 3], [7.4, -2.2, 3], s => interp([[0, 2.6], [.12, 3.2], [.28, 1.9], [.42, 3], [.55, 2.2], [.68, 3.2], [.84, 3.1], [.93, 1.6], [1, 1.3]], s), (s, d, a, x, y, z) => {
      if (s < .03 && d < 1.4) return '#5A98A4';
      if (fra(s * 14 + Math.sin(a * 3) * .7) < .1) return '#C9EAF0';
      return Math.sin(a) > .55 && Math.sin(a) < .8 ? '#D6F0F4' : AZ(x, y, z);
    });
    G.tubo([7.4, -2.2, 3], [8.6, -2.2, 3], 1.25, '#D9E4E4'); G.tubo([8.6, -2.2, 3], [10.6, -2.2, 3], 1.6, (s, d, a) => fra(a * 2.6) < .35 ? '#1E4E8A' : '#2E6FB0');
    G.pintar(-3.4, 1.6, -6, 2, 0, 7, (x, y, z) => { const m = mancha(x, y, z, 2.2); return Math.abs(x + .9) > 2 + (m - .5) * 1.4 ? undefined : fra(x / 1.3) < .22 ? '#2E8A5A' : '#E9F2EC'; });
    /* a sacola amarrotada */
    const SAC = tons(['#E9E7DD', '#D6D4C8', '#F8F7F0'], 1.2, .55, .8);
    G.pedra(-4.4, 4.6, 1.6, 6.4, 4.2, 2.8, SAC, 3);
    G.pedra(-1.4, 6, 2.8, 3.4, 2.8, 2.4, SAC, 8);
    G.pintar(-11, 3, .4, 10, 0, 6, (x, y, z) => fra((x * .8 + y * 1.3 + z) / 3.4) < .09 ? '#B8B6A8' : undefined);
    for (const s of [-1, 1]) G.caminho([[-3 + s * 1.4, 5.6, 4], [-3 + s * 3, 5.2, 6.4], [-3 + s * 1.6, 6.8, 6.8], [-3 + s * .6, 6, 4.6]], .42, '#E9E7DD');
    /* o pote e as tampinhas */
    G.torno(7, 4.6, 0, 4.6, [[0, 2.6], [4.6, 3.1]], (x, y, z) => z > 3.9 ? '#F2C230' : fra(z / 1.1) < .24 ? '#C99A12' : '#E8B41E', .5);
    G.torno(7, 4.6, 0, .5, 2.6, '#C99A12');
    for (const [x, y, c, c2] of [[2.8, 3, '#C23A34', '#8E241E'], [11.4, 1.4, '#3F8A3A', '#2A5E26'], [3.4, 9, '#2E6FB0', '#1E4E8A'], [10.8, 7.8, '#E9E7DD', '#B9B7AC']]) G.torno(x, y, 0, 1.1, 1.35, (px, py, pz) => pz > .75 && Math.hypot(px - x, py - y) < .8 ? c2 : fra(Math.atan2(px - x, py - y) * 3) < .4 ? c2 : c);
  });

  modelo('borracha', .4, G => {
    const PRET = tons(['#232326', '#1A1A1C', '#2E2E33'], 1.4);
    /* a mangueira de borracha enrolada */
    const volta = (cx, cy, z, R, r) => G.forma(cx - R - r, cx + R + r, cy - R - r, cy + R + r, z - r, z + r, (x, y, pz) => {
      const a = Math.atan2(x - cx, y - cy), d = Math.hypot(x - cx, y - cy) - R;
      return Math.hypot(d, pz - z) <= r ? (pz - z > r * .55 && fra(a * 2.1) < .72 ? '#4A4A52' : PRET(x, y, pz)) : undefined;
    });
    volta(-3.4, 0, 1.4, 7.2, 1.4); volta(-3, .3, 3.9, 6.8, 1.35); volta(-3.6, -.2, 6.2, 7, 1.3);
    for (const [a, c] of [[.7, '#C9C2AE'], [3.9, '#C9C2AE']]){ const x = -3.4 + Math.sin(a) * 7.1, y = Math.cos(a) * 7.1; G.tubo([x - Math.cos(a) * .6, y + Math.sin(a) * .6, 3.8], [x + Math.cos(a) * .6, y - Math.sin(a) * .6, 3.8], 4, (s, d) => d > 3.3 ? c : undefined); }
    G.caminho([[1.6, 5, 6], [4.2, 8.2, 3], [1, 10.2, 1.4], [-3.6, 10.2, 1.4]], 1.3, PRET);
    G.tubo([-3.4, 10.2, 1.4], [-5.2, 10.2, 1.4], 1.65, (s, d) => d < .75 ? '#08080A' : s > .5 ? METAL : METAL2);
    /* o pedaço de pneu com os gomos */
    G.girada(8.6, -.8, 1.25, 8.2, 3.6, 0, 4.2, (u, w, x, y, z) => {
      const h = 1.3 + (u / 8.2) ** 2 * 1.5;
      if (z < h - 1.3 || z > h + 1.1 || (Math.abs(u) > 7 && fra(w * .8 + u) < .4)) return undefined;
      if (z > h + .35){ const sulco = fra((u + Math.abs(w) * .9) / 2.7) < .3 || Math.abs(w) < .3 || Math.abs(Math.abs(w) - 2.2) < .22; return sulco ? undefined : '#2E2E33'; }
      return z < h - .7 ? '#4A4A4E' : PRET(x, y, z);
    });
    /* os elásticos soltos */
    for (const [cx, cy, rx, ry, c] of [[6.4, 8.6, 3.2, 2, '#A8322A'], [9.6, 7.6, 2.4, 1.6, '#C2453A']]) G.forma(cx - rx - .5, cx + rx + .5, cy - ry - .5, cy + ry + .5, 0, .8, (x, y) => { const q = Math.hypot((x - cx) / rx, (y - cy) / ry); return Math.abs(q - 1) < .2 ? c : undefined; });
  });

  modelo('pregos', .22, G => {
    const prego = (x, y, z, a, comp, velho, inclina = 0) => {
      const dx = Math.cos(a), dy = Math.sin(a), b = [x + dx * comp, y + dy * comp, z + inclina];
      const cor = velho ? '#8A5A34' : '#B9BCC0', claro = velho ? '#A8743E' : '#DDE1E6';
      G.linha([x, y, z], b, .24, (px, py, pz) => pz > z + inclina * .5 + .08 ? claro : cor);
      G.linha(b, [b[0] + dx * .7, b[1] + dy * .7, b[2]], .22, cor, .1);
      G.tubo([x - dx * .35, y - dy * .35, z], [x + dx * .1, y + dy * .1, z], .68, (s, d) => d > .42 ? cor : claro);
    };
    /* a caixinha de papelão aberta */
    G.forma(-6.4, -.2, -4.6, 1.2, 0, 3.2, (x, y, z) => {
      const parede = x < -5.8 || x > -.8 || y < -4 || y > .6;
      if (z > .4 && !parede) return undefined;
      return z > 2.8 ? '#C9A872' : mancha(x, y, z, 1.4) < .2 ? '#8A6A3E' : '#A8854E';
    });
    G.girada(-3.3, -5.7, 0, 3.1, 1.15, 0, 3.9, (u, w, x, y, z) => { const h = 3.2 - (w - 1.15) * -.5; return z > h - .6 && z < h ? '#B89460' : undefined; });
    G.pintar(-5.4, -1.2, .6, 1.4, .9, 2.4, (x, y, z) => Math.abs(z - 1.65) < .2 && x > -5 && x < -1.7 ? '#5A3E1E' : '#E4D6B0');
    for (let n = 0; n < 13; n++) prego(-5.4 + sorte(n) * 1.6, -3.4 + sorte(n, 1) * 3.4, .7 + (n % 4) * .5, (sorte(n, 2) - .5) * .9, 2.6 + sorte(n, 3), n % 5 === 0, (n % 3) * .3);
    /* os espalhados pelo chão */
    for (const [x, y, a, c, v] of [[1.4, -3, .25, 4.6, 0], [1, -1, .9, 4.2, 1], [3.2, 1.2, -.5, 4.6, 0], [-.6, 3.4, .1, 4.4, 0], [5.4, -2.4, 1.9, 4, 0], [-4.8, 3, 1.15, 3.8, 1], [2.4, 4.6, 2.7, 4.4, 0], [6.4, 2.6, -2.2, 4.2, 0], [-5.4, 5.2, -.35, 4, 0]]) prego(x, y, .5, a, c, !!v);
    prego(3.6, -.6, .8, .4, 3.8, false, 1.2); prego(.4, 1.4, 1.1, 2.3, 3.4, true, .2);
    /* um torto */
    G.caminho([[4.2, 5.8, .45], [6.6, 5.4, .45], [7.8, 6.8, .45]], .24, '#8E9297'); G.tubo([3.9, 5.85, .45], [4.35, 5.77, .45], .68, METAL);
  });

  modelo('fita', .25, G => {
    /* o rolo de fita prateada */
    G.torno(-1.4, 0, 0, 4.4, 5.2, (x, y, z) => {
      const d = Math.hypot(x + 1.4, y), a = Math.atan2(x + 1.4, y);
      if (d < 2.4) return undefined;
      if (d < 2.95) return z > 4 ? '#C9A872' : '#8A6A3E';
      if (z > 3.9 && d < 4.85) return fra(d / .55) < .3 ? '#8E949C' : '#C2C8CE';
      if (a > -.75 && a < -.45 && d > 4.7) return '#DDE1E6';
      return (Math.floor(a * 5.2 / .5) + Math.floor(z / .5)) % 2 ? '#A8AEB6' : '#9AA0A8';
    });
    /* a ponta descolada, rasgada em dentes */
    G.forma(-3.4, 8.4, 4.2, 6.8, 0, 4.4, (x, y, z) => {
      const t = (x + 1.4) / 8.4, curva = 5 + Math.max(0, t) * .9;
      if (t < 0 || y < curva - .35 || y > curva + .2) return undefined;
      return x > 6.2 + fra(z / 1.2) * .9 ? undefined : (Math.floor(x / .5) + Math.floor(z / .5)) % 2 ? '#B9BEC6' : '#CDD2D8';
    });
    /* um rolinho de fita preta encostado e um de papel */
    G.torno(7, -1.8, 0, 2.2, 3.4, (x, y, z) => { const d = Math.hypot(x - 7, y + 1.8); if (d < 1.5) return undefined; if (d < 1.9) return '#C9C2AE'; return z > 1.8 && fra(d / .55) < .34 ? '#3A3C42' : z > .8 && z < 1.3 && d > 2.9 ? '#45474E' : '#202226'; });
    G.girada(7, 1.9, .25, 1.4, .7, 0, 2.2, (u, w) => w > .1 ? '#2E3036' : undefined);
    G.torno(6.4, -1.4, 2.2, 3.6, 2.5, (x, y, z) => { const d = Math.hypot(x - 6.4, y + 1.4); return d < 1.2 ? undefined : d < 1.55 ? '#8A6A3E' : fra(d / .5) < .3 ? '#C9B27E' : '#E4D3A4'; });
  });

  /* ================================================================ ELÉTRICA */
  modelo('eletronico', .25, G => {
    const placa = (cx, cy, giro, mu, mw, z0, base, trilha) => G.girada(cx, cy, giro, mu, mw, z0, z0 + .55, (u, w) => {
      if (Math.abs(u) > mu - .85 && Math.abs(w) > mw - .85) return Math.hypot(Math.abs(u) - mu + .45, Math.abs(w) - mw + .45) < .28 ? PRETO : '#C9A23A';
      if ((fra(w / 1.3) < .2 && fra(u / 4.6 + Math.floor(w / 1.3) * .37) < .65) || (fra(u / 2.1) < .13 && fra(w / 3.1 + Math.floor(u / 2.1) * .29) < .4)) return trilha;
      return base;
    });
    placa(-1.4, 0, .1, 7, 5, .7, '#2F6E4F', '#58A878');
    for (const [x, y] of [[-6.4, -3.4], [3.6, -2.6], [-5.8, 3.8], [4, 4]]) G.torno(x, y, 0, .7, .55, METAL4);
    const sobre = 1.25;
    const chip = (x, y, mx, my) => {
      G.caixa(x - mx, x + mx, y - my, y + my, sobre, sobre + .8, '#17171A');
      for (let k = -mx + .4; k < mx - .1; k += .75) for (const s of [-1, 1]) G.caixa(x + k - .13, x + k + .13, y + s * my, y + s * (my + .5), sobre, sobre + .3, METAL3);
      G.pintar(x - mx + .25, x - mx + .75, y + my - .75, y + my - .25, sobre + .4, sobre + .8, '#C9C7BC');
      G.pintar(x - mx * .5, x + mx * .6, y - .15, y + .15, sobre + .4, sobre + .8, '#6C727A');
    };
    chip(-2.8, -.4, 2, 1.5); chip(2.4, 2.4, 1.2, .9);
    for (const [x, y, r, alto, c] of [[2.6, -1.8, 1.1, 2.8, '#1E3E8A'], [4.2, -.2, .85, 2.1, '#1E3E8A'], [-6, -.6, 1, 2.4, '#26262A'], [-1, 3, .75, 1.8, '#26262A']]) G.torno(x, y, sobre, sobre + alto, r, (px, py, pz) => pz > sobre + alto - .3 ? (Math.abs(px - x) < .15 || Math.abs(py - y) < .15 ? METAL4 : METAL3) : px - x > r * .55 ? '#B9C4D8' : c);
    /* os resistores com as faixas coloridas */
    for (const [x, y] of [[-4.8, 2.6], [-4.8, 3.8], [.4, -3.4]]){ G.tubo([x - 1, y, sobre + .35], [x + 1, y, sobre + .35], .45, s => s > .15 && s < .3 ? '#8A4A1E' : s > .4 && s < .55 ? '#C23A34' : s > .65 && s < .8 ? '#C9A23A' : '#D9B48A'); G.fio([[x - 1.6, y, sobre], [x - 1, y, sobre + .35]], METAL3); G.fio([[x + 1.6, y, sobre], [x + 1, y, sobre + .35]], METAL3); }
    G.bola(.2, 3.6, sobre + .7, .65, .65, .85, '#E0453A'); G.caixa(.5, 1.2, -3.9, -3.5, sobre, sobre + .3, '#FF8A7A');
    G.caixa(4.4, 5.6, 1, 3.6, sobre, sobre + 1.2, BRANCO); for (const y of [1.5, 2.3, 3.1]) G.pintar(4.7, 5.3, y - .2, y + .2, sobre + .9, sobre + 1.2, '#C9A23A');
    /* a plaquinha solta e os fios */
    placa(8.2, -3.4, -.6, 2.8, 2, 0, '#2A4E8A', '#5C82C2'); G.caixa(7.4, 9, -4.2, -2.8, .55, 1.2, '#17171A'); G.torno(9.6, -2.4, .55, 1.9, .65, METAL);
    for (const [c, pts] of [['#C23A34', [[5.4, 2.2, 2], [8.4, 3, 2.2], [9.4, 6, .3], [6, 7.4, .3], [2.4, 6.2, .3]]], ['#E8C23A', [[5.4, 1.4, 2], [10, 1.2, 1.6], [10.8, 4.4, .3], [8, 7.8, .3]]], ['#26262A', [[5.4, 3, 2], [6.6, 5.2, 1.6], [3.4, 7.8, .3], [-1.4, 7.2, .3], [-4, 8.2, .3]]]]){ G.caminho(pts, .32, c); const f = pts[pts.length - 1]; G.bola(f[0] - .4, f[1], .35, .45, .35, .35, '#C97A3A'); }
    /* a bobina de fio de cobre */
    G.torno(-9.4, 3.4, 0, 2.4, 2.3, (x, y, z) => Math.hypot(x + 9.4, y - 3.4) < 1 ? undefined : fra(z / .5) < .4 ? '#A85A24' : '#D9863A');
  });

  modelo('pilha', .22, G => {
    const rotulo = (s, a) => s < .62 ? (Math.abs(a - 1.2) < .3 ? '#4A4D55' : '#26262A') : s < .68 ? BRANCO : (Math.abs(a - 1.2) < .3 ? '#F0A050' : '#D9741E');
    /* duas em pé */
    for (const [x, y] of [[-3.4, -1.2], [-1.2, -2.6]]){
      G.tubo([x, y, 0], [x, y, .35], 1.05, METAL2);
      G.tubo([x, y, .35], [x, y, 5], 1.12, (s, d, a, px, py) => { const g = Math.atan2(px - x, py - y); if (Math.abs(g) < .55 && s > .74 && s < .94 && (Math.abs(g) < .17 || Math.abs(s - .84) < .035)) return BRANCO; return rotulo(s, g); });
      G.tubo([x, y, 5], [x, y, 5.35], .95, METAL3); G.tubo([x, y, 5.35], [x, y, 5.9], .42, '#C9A23A');
    }
    /* duas deitadas */
    for (const [a, b] of [[[-3.8, 1.6, 1.12], [1.2, 2.4, 1.12]], [[-2.8, 4, 1.12], [2.2, 3.9, 1.12]]]){
      G.tubo(a, b, 1.12, (s, d, ang) => rotulo(s, ang));
      const dir = b.map((v, i) => (v - a[i]) / 5.1);
      G.tubo(b, b.map((v, i) => v + dir[i] * .35), .95, METAL3); G.tubo(b.map((v, i) => v + dir[i] * .35), b.map((v, i) => v + dir[i] * .9), .45, '#C9A23A');
      G.tubo(a.map((v, i) => v - dir[i] * .35), a, 1.0, METAL2);
    }
    /* a bateria quadrada */
    G.caixa(1.6, 6.4, -3.2, -.4, 0, 5.4, (x, y, z) => z > 4.9 ? METAL : z > 3.6 ? '#C9A23A' : z < .45 ? METAL2 : '#2E5C99', .4);
    G.pintar(1.5, 6.5, -1, 0, 1.2, 2.8, (x, z_, z) => Math.abs(x - 4) < 1.6 && Math.abs(z - 2) < .5 ? BRANCO : undefined);
    G.torno(2.9, -1.8, 5.4, 6.3, .62, METAL3); G.torno(5.1, -1.8, 5.4, 6.3, .95, (x, y) => Math.hypot(x - 5.1, y + 1.8) < .5 ? undefined : METAL3);
  });

  /* ================================================================ LIXO QUE SERVE */
  modelo('lata_vazia', .3, G => {
    const aco = ferrugem((x, y, z) => fra(x / 1) < .22 ? METAL2 : METAL, .2, .9);
    /* deitada, aberta, com a tampa levantada */
    G.tubo([-6, 0, 3.7], [3.8, 0, 3.7], 3.7, (s, d, a, x, y, z) => {
      if (d < 3.25 && s > .1) return undefined;
      if (d < 3.25) return '#5E626A';
      if (s < .07 || s > .93) return d > 3.4 ? METAL3 : METAL2;
      if (s > .16 && s < .6 && mancha(x, y, z, 2) < .7) return fra(s * 5.4) < .16 ? '#E4D6B0' : '#B8863A';   /* o resto do rótulo */
      return aco(x, y, z);
    });
    G.pintar(-4, 3.4, -4, 4, 5.4, 7.6, (x, y, z) => Math.hypot((x + .6) / 2, y / 2.4) < 1 && mancha(x, y, 0, .9) < .72 ? '#5E626A' : undefined);   /* o amassado */
    G.forma(3.6, 7.6, -3.8, 3.8, 3.6, 9.6, (x, y, z) => {
      const u = (x - 3.8) * .5 + (z - 6.6) * .86, w = (x - 3.8) * .86 - (z - 6.6) * .5;
      if (Math.abs(w) > .32 || Math.hypot(u - .4, y) > 3.4 - Math.max(0, u - 2.4) * fra(y * 1.3) * 1.4) return undefined;
      return fra(Math.hypot(u - .4, y) / 1.05) < .24 ? METAL4 : METAL3;
    });
    /* uma amassada em pé */
    G.torno(-2, 7.6, 0, 4.4, [[0, 2.7], [1.2, 2.2], [2.2, 3], [3.2, 2], [4.4, 2.7]], (x, y, z) => { if (z > 3.8 && Math.hypot(x + 2, y - 7.6) < 2) return '#4A4D55'; return z > 1 && z < 2.7 ? (fra(z / .8) < .3 ? '#E9E7DD' : '#A8322A') : aco(x, y, z); });
    G.girada(6.4, 5.6, .8, 2.6, 1.3, 0, .6, (u, w, x, y) => Math.abs(w) > 1.3 - Math.abs(u) * .3 ? undefined : mancha(x, y, 0, .8) < .3 ? '#8A6428' : '#B8863A');
  });

  modelo('garrafa_vazia', .35, G => {
    const perfil = [[0, 3.8], [.8, 4.2], [14, 4.2], [16.2, 3.3], [18.2, 1.8], [19.4, 1.45], [22.6, 1.45], [22.9, 1.9], [23.6, 1.9]];
    G.torno(0, 0, 0, 23.6, perfil, (x, y, z) => {
      const a = Math.atan2(x, y);
      if (a > -1.15 && a < -.8 && z > 1.4 && z < 15.6) return '#E4F4F0';
      if (a > 2.3 && a < 2.5 && z > 2 && z < 14) return '#CFE8E2';
      if (z < 1) return '#7FA8A4';
      if (z < 2.2) return mancha(x, y, z, 1.2) < .4 ? '#8FA89A' : '#9AC2BC';                              /* o restinho no fundo */
      if (z > 22.6) return '#8FBCB4';
      return mancha(x, y, z, 2.6) < .72 ? '#A9CFC9' : '#B8DAD3';
    });
    G.forma(-1, 1, -1, 1, 22.8, 23.7, (x, y) => Math.hypot(x, y) < .9 ? 0 : undefined);
    G.torno(0, 0, 22.1, 22.6, 1.75, '#7FA8A4');
    for (const z of [3.6, 12.8]) G.pintar(-5, 5, -5, 5, z, z + .45, '#8FBCB4');
    /* o que sobrou do rótulo */
    G.pintar(-5, 5, -5, 5, 5, 10.6, (x, y, z) => { const a = Math.atan2(x, y), rasgo = mancha(a * 4.2, z, 0, 1.4); if (Math.abs(a - .35) > 1.5 - (rasgo - .5) * 1.2 || Math.hypot(x, y) < 3.4) return undefined; return z > 9.6 || z < 6 ? '#8AA08A' : rasgo < .16 ? '#B8B09A' : '#DCD5BC'; });
    /* a tampinha no chão */
    G.torno(6.6, 3, 0, 1.3, 1.7, (x, y, z) => z > .9 && Math.hypot(x - 6.6, y - 3) < 1.1 ? '#8E949C' : fra(Math.atan2(x - 6.6, y - 3) * 2.6) < .4 ? METAL2 : METAL);
  });

  /* ================================================================ DA CAÇA E DO FOGO */
  modelo('gordura', .4, G => {
    /* o papel por baixo */
    G.girada(0, 0, .16, 11.2, 8, 0, .8, (u, w, x, y, z) => z > .4 && Math.abs(u) < 10.2 && Math.abs(w) < 7 ? undefined : mancha(x, y, 0, 2.4) < .22 ? '#BC9C70' : '#D2B386');
    const SEBO = (x, y, z) => { const m = mancha(x, y, z, 1.3); return mancha(x, y, z, .55) < .05 ? '#FFFBEA' : m < .2 ? '#E4D3A0' : m > .82 ? '#F8EFCB' : '#EFE2B4'; };
    const pedaco = (cx, cy, cz, rx, ry, rz) => G.forma(cx - rx - 1, cx + rx + 1, cy - ry - 1, cy + ry + 1, .4, cz + rz + 1, (x, y, z) => {
      const dobra = 1 + Math.sin(x * 1.15 + cy) * .07 + Math.sin(y * 1.45 + cx) * .07 + (mancha(x, y, z, 2) - .5) * .14;
      return ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 + ((z - cz) / rz) ** 2 <= dobra ? SEBO(x, y, z) : undefined;
    });
    pedaco(-2.6, -.4, 2.4, 6, 4.6, 3); pedaco(3.8, 1.2, 2, 4.8, 3.8, 2.4); pedaco(-.4, .6, 5, 3.8, 3, 2.1); pedaco(7.4, -3.6, 1.4, 2.4, 2, 1.5);
    /* os fiapos de carne */
    G.pintar(-10, 10, -6, 6, .8, 8, (x, y, z) => { const v = Math.sin(x * .75 + Math.sin(y * .9) * 1.6 + z * .5); return v > .945 ? '#C26A60' : v > .86 ? '#E0A894' : undefined; });
    for (const [x, y] of [[-8.6, 4.6], [5.4, -5.2], [9, 4]]) G.bola(x, y, .9, 1.1, .9, .6, SEBO);
  });

  modelo('carvao', .4, G => {
    const preto = (x, y, z) => { const m = mancha(x, y, z, .8); return m < .3 ? '#121110' : m > .9 ? '#4A4743' : m > .72 ? '#2C2926' : '#1C1A18'; };
    for (const [x, y, z, rx, ry, rz, s] of [[-3, -.6, 2.4, 3.8, 3.2, 2.9, 1], [3.2, 1.6, 2, 3.4, 2.8, 2.4, 4], [.2, -3.8, 1.6, 2.8, 2.3, 2, 6], [-.4, .8, 5, 2.9, 2.5, 2.2, 11], [-6.4, 3.4, 1.4, 2.4, 2, 1.7, 13], [6, -2.6, 1.3, 2.2, 2, 1.7, 17], [2.4, 5, 1.1, 1.8, 1.6, 1.4, 21]]) G.pedra(x, y, z, rx, ry, rz, preto, s);
    /* tocos que ainda mostram o desenho da madeira */
    for (const [a, b, r] of [[[-7.4, -4.6, 1.7], [-1.6, -6.4, 1.7], 1.7], [[2.2, -.8, 4.6], [6.8, 2.4, 3.2], 1.45]]) G.tubo(a, b, r, (s, d, ang, x, y, z) => s < .09 || s > .91 ? (fra(d / .75) < .35 ? '#4A4743' : '#201E1C') : fra(ang * 2.2 + Math.sin(s * 9) * .3) < .17 ? '#0C0B0A' : fra(s * 5.5) < .1 ? '#3A3733' : preto(x, y, z));
    /* a cinza e os farelos */
    for (let n = 0; n < 34; n++){ const a = sorte(n) * 2 * PI, d = 5 + sorte(n, 1) * 5, x = Math.sin(a) * d, y = Math.cos(a) * d * .8, r = .35 + sorte(n, 2) * .5; G.bola(x, y, r * .5, r, r, r * .7, n % 4 === 0 ? '#8A867E' : n % 4 === 1 ? '#5E5A54' : '#1C1A18'); }
    G.pintar(-10, 10, -8, 8, 3.6, 9, (x, y, z) => !G.tem(x, y, z + .4) && mancha(x, y, 0, 1.1) < .14 ? '#8A867E' : undefined);
  });

  modelo('combustivel', .45, G => {
    const VM = tons(['#B8352C', '#A82E26', '#C84438'], 2.4, .8, .92);
    G.caixa(-9, 9, -4.6, 4.6, 0, 19.6, VM, 2);
    G.caixa(-9, 3, -4.6, 4.6, 19.6, 21.6, VM, 2);
    /* o X em relevo nas faces e a beirada do meio */
    for (const s of [-1, 1]) G.forma(-6.4, 6.4, Math.min(s * 4.6, s * 5.2), Math.max(s * 4.6, s * 5.2), 3, 15.6, (x, y, z) => { const t = (z - 9.3) / 6.3; return Math.abs(Math.abs(x) - Math.abs(t) * 5.6) < 1.05 ? '#C84438' : undefined; });
    G.pintar(-10, 10, -.45, .45, 0, 21.6, '#7E201A'); G.pintar(-10, 10, -6, 6, .6, 1.5, '#8E2820'); G.pintar(-10, 10, -6, 6, 18.2, 19, '#8E2820');
    /* o adesivo com a chama */
    G.caixa(-3.4, 3.4, 4.6, 5.4, 6.2, 13, (x, y, z) => Math.abs(x) > 2.9 || z < 6.7 || z > 12.5 ? PRETO : '#F5C518');
    G.naFrente(['.....v.....', '.....vv....', '....vvv....', '...vvvvv...', '..vvvavvv..', '..vvaaavv..', '.vvaabaavv.', '.vvabbbavv.', '..vaabaav..', '...vvvvv...'], {v:'#C23A1E', a:'#F07A1E', b:'#FFE05A'}, 0, 11.9, .45);
    /* a alça de três barras e o bico com a tampa */
    for (const y of [-2.8, 0, 2.8]) G.caminho([[-7.4, y, 21.4], [-7.4, y, 24], [-1, y, 24], [-1, y, 21.4]], .62, '#8E2820');
    G.torno(5.8, 0, 19.6, 21.2, 2.1, METAL2); G.tubo([5.8, 0, 20.8], [8.6, 0, 24], 1.45, (s, d, a) => s > .78 ? (fra(a * 2.4) < .4 ? '#1A1B1E' : PRETO) : fra(s * 5) < .3 ? '#6C727A' : METAL);
    G.caminho([[5.8, 1.9, 20.6], [7.6, 2.8, 20.4], [8.6, 1.2, 23.6]], .22, PRETO);
    /* o escorrido de óleo e a poeira */
    G.pintar(3.6, 8, 3.4, 6, 8, 19, (x, y, z) => Math.abs(x - 5.6 - Math.sin(z * .6) * .35) < .5 - (19 - z) * .02 && z > 9 ? '#4A1E14' : undefined);
    G.pintar(-10, 10, -6, 6, 0, 3, (x, y, z) => mancha(x, y, z, 1.1) < .14 ? '#8A6A52' : undefined);
  });

  modelo('peca', .55, G => {
    /* uma peça de motor tirada de um carro: só a cara dela */
    const FERRO = ferrugem(tons(['#5A626C', '#4D5661', '#68707A'], 1.8), .14, 1.6);
    G.caixa(-12.6, 12.6, -7.4, 7.4, 0, 3, '#33373D', 1.4);
    G.caixa(-11.4, 11.4, -6.4, 6.4, 3, 11.6, FERRO, 1.2);
    for (const z of [4.4, 6.2, 8]) G.caixa(-12, 12, -7, 7, z, z + .6, '#7A828C', 1.2);                    /* as aletas */
    G.caixa(-11.4, 11.4, -6.4, 6.4, 11.6, 12.4, '#9AA0A8', 1.2);
    /* os quatro buracos em cima */
    for (const x of [-8, -2.7, 2.7, 8]){
      G.torno(x, 0, 12.4, 13, 2.6, (px, py) => Math.hypot(px - x, py) < 1.9 ? undefined : METAL);
      G.torno(x, 0, 11.2, 12.4, 1.9, (px, py, pz) => pz > 11.7 ? 0 : Math.hypot(px - x, py) > 1.3 ? '#4A4E56' : '#1E2024');
    }
    for (const x of [-10.2, -5.35, 0, 5.35, 10.2]) for (const y of [-4.8, 4.8]){ G.torno(x, y, 12.4, 13.2, .85, METAL2); G.torno(x, y, 13.2, 13.8, .45, METAL3); }
    /* a tubulação que sai de um lado */
    for (const x of [-7.6, -2.5, 2.5, 7.6]) G.caminho([[x, -6.4, 9.6], [x, -9.2, 9.2], [x * .7, -10.4, 6.4], [x * .5, -10.4, 3.4]], 1.25, ferrugem('#8A5A34', .5, 1.1));
    G.tubo([-6, -10.4, 2.6], [6, -10.4, 2.6], 1.7, ferrugem('#7A4A28', .4, 1));
    /* a polia com a correia na frente */
    const roda = (x, z, r) => G.tubo([x, 6.4, z], [x, 8.8, z], r, (s, d) => s < .4 ? METAL4 : d < .9 ? METAL3 : d < r * .42 ? '#4A4E56' : d < r - .8 ? '#8E949C' : '#26262A');
    roda(-5.4, 6.4, 4.4); roda(5, 8.2, 2.8);
    for (const [a, b] of [[[-6.6, 8.2, 10.7], [4.6, 8.2, 11]], [[-4.6, 8.2, 2.1], [6.2, 8.2, 5.5]]]) G.linha(a, b, .65, '#17171A');
    for (const a of [0, 1.26, 2.51, 3.77, 5.03]) G.bola(-5.4 + Math.sin(a) * 2.5, 9, 6.4 + Math.cos(a) * 2.5, .6, .6, .6, METAL);
    /* as velas com os cabos */
    for (const [x, n] of [[8.4, 0], [10.4, 1]]){ G.tubo([x, 6.2, 4], [x, 8.2, 4], .8, (s) => s < .5 ? METAL2 : BRANCO); G.caminho([[x, 8.4, 4], [x + .8, 9.6, 6.4 + n], [x - 1.2, 7.4, 12.6]], .38, '#B8352C'); }
    G.torno(12, 2, 3, 6.4, 1.7, ferrugem(METAL2, .3, 1)); G.torno(12, 2, 6.4, 7.2, .9, '#C9A23A');
    G.pintar(-13, 13, -8, 8, 0, 8, (x, y, z) => mancha(x, y, z * .5, 2.4) < .09 ? '#1E1A14' : undefined);   /* o óleo */
  });

  /* ================================================================ MUNIÇÃO (só a aparência) */
  modelo('municao', .22, G => {
    const PAP = tons(['#6B5A2E', '#5E4E26', '#78663A'], 1.3), LATAO = '#C9A23A', LATAO2 = '#E8C660', COBRE = '#B86A34';
    G.forma(-5.4, 5.4, -3.4, 3, 0, 4, (x, y, z) => { const parede = Math.abs(x) > 4.8 || y < -2.8 || y > 2.4; return z > .45 && !parede ? undefined : z > 3.55 ? '#8A7642' : PAP(x, y, z); });
    /* a tampa aberta, para trás */
    G.forma(-5.4, 5.4, -6.6, -2.9, 3.4, 7.8, (x, y, z) => { const d = (y + 3.2) * .76 + (z - 3.8) * .65, t = -(y + 3.2) * .65 + (z - 3.8) * .76; return Math.abs(d) < .3 && t >= 0 && t < 4.4 ? (t > 3.9 || Math.abs(x) > 4.9 ? '#8A7642' : PAP(x, y, z)) : undefined; });
    /* o rótulo com o desenho */
    G.pintar(-4.2, 4.2, 2.2, 3.2, .7, 3.3, (x, y, z) => Math.abs(x) < 3.9 && z > .9 && z < 3.1 ? '#E4D6B0' : undefined);
    G.naFrente(['................', '.aaaaaaaaab.....', '.aaaaaaaaabbb...', '.aaaaaaaaabbbb..', '.aaaaaaaaabbb...', '.aaaaaaaaab.....', '................'], {a:'#A8851E', b:'#8E4A22'}, .9, 2.75, .22);
    G.naFrente(['pp', 'pp', '..', 'pp', 'pp'], {p:'#5A4A22'}, -2.9, 2.7, .22);
    /* as fileiras em pé dentro da caixa */
    for (let c = 0; c < 6; c++) for (let l = 0; l < 3; l++){
      const x = -3.85 + c * 1.54, y = -1.75 + l * 1.54;
      if (l === 2 && c > 3) continue;
      G.torno(x, y, .45, 4.1, .68, (px, py, pz) => pz < .9 ? '#8A7028' : px - x < -.25 ? LATAO2 : LATAO);
      G.torno(x, y, 4.1, 5.5, [[4.1, .6], [4.7, .55], [5.5, .2]], (px) => px - x < -.2 ? '#D98A4E' : COBRE);
    }
    /* algumas soltas no chão */
    for (const [a, b] of [[[6.4, -1.6, .72], [8.9, .2, .72]], [[2.8, 4.8, .72], [5.9, 4.4, .72]], [[-6.2, 4, .72], [-4.2, 6.2, .72]]]){
      const d = b.map((v, i) => v - a[i]);
      G.tubo(a, b, .72, (s, r, g) => s < .09 ? '#8A7028' : s < .15 ? '#6A5418' : Math.sin(g) > .5 ? LATAO2 : LATAO);
      G.linha(b, b.map((v, i) => v + d[i] * .34), .6, COBRE, .25);
    }
  });
})();
