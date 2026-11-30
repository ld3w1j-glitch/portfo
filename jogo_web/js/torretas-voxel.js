/* AS TORRETAS DAS FACÇÕES em voxel fino: para cada uma das sete, uma de SUCATA e uma FABRICADA, e ainda o painel de
   controle, a placa do gerador, os chips e o embaralhador de sinal. Só aparência de jogo, inventada: os canos são
   enfeite, sem mecanismo nenhum. Os números ficam em torretas.js. Mesmo escultor da comida (comida-voxel.js, carregar antes).
   Em centímetros (x = lado, y = frente, z = altura).
   Cada torreta são duas peças: a BASE (parada) e a CABEÇA (gira). O giro da cabeça é em x=0, y=0, e a altura dela é
   a altura do "giro" da base. */
const TorretasVoxel = (() => {
  if (typeof ComidaVoxel !== 'object') return null;
  const {modelo, tons, mancha, acaso, fra, interp} = ComidaVoxel.oficina;
  const METAL = '#B9BEC6', METAL2 = '#8E949C', METAL3 = '#DDE1E6', METAL4 = '#6C727A', PRETO = '#17181A', GRAF = '#2E3238', GRAF2 = '#454A52', BRANCO = '#F1F0EA';
  const PI = Math.PI;
  const sorte = (n, s = 0) => acaso(n, s, 41);

  /* as cores de cada facção: c0 = a principal, c1 = a de apoio, c2 = a que marca */
  const FAC = {
    mandu:{nome:'Guarda do Mandu', c0:'#1E6270', c1:'#12414B', c2:'#D8C79A'},
    tropeiros:{nome:'Os Tropeiros', c0:'#8A5A30', c1:'#4A2E1C', c2:'#E0A84B'},
    asfalto:{nome:'Donos do Asfalto', c0:'#2A2C31', c1:'#17171A', c2:'#F2C230'},
    serra:{nome:'Irmandade da Serra', c0:'#3E6E48', c1:'#1F4A30', c2:'#E9EDE4'},
    safra:{nome:'Safra Negra', c0:'#6E3E26', c1:'#1C1210', c2:'#B5652D'},
    viralatas:{nome:'Vira-Latas do Jardim', c0:'#6A7079', c1:'#2F3138', c2:'#F16A32'},
    mantiqueira:{nome:'Força Mantiqueira', c0:'#24272D', c1:'#141518', c2:'#D9C27A'},
  };
  const IDS = Object.keys(FAC);

  /* ---------------------------------------------------------------- materiais */
  const ferrugem = (base, quanto = .2, t = 2.4) => (x, y, z) => { const m = mancha(x, y, z, t); return m < quanto * .45 ? '#6E3418' : m < quanto ? '#9A5224' : typeof base === 'function' ? base(x, y, z) : base; };
  const gasto = (cor, claro, t = 2.6) => (x, y, z) => mancha(x, y, z, t) < .09 ? claro : cor;
  const madeira = (x, y, z) => { const v = fra(z * .42 + Math.sin(x * .16 + y * .11) * .8); return v < .12 ? '#5E3E20' : v < .24 ? '#7A5430' : mancha(x, y, z, 3) < .5 ? '#9A7040' : '#A87C4A'; };
  const topoDeTora = d => fra(d / 2.1) < .32 ? '#B88A52' : '#D6AE74';
  const camuflado = (x, y, z) => { const m = mancha(x, y, z, 4.6); return m < .28 ? '#2A4028' : m < .46 ? '#6A5A38' : m < .56 ? '#1C2A1C' : '#456B44'; };
  const lona = (x, y, z) => mancha(x, y, z, 2.2) < .28 ? '#85744F' : fra((x + z) / 2.6) < .22 ? '#8E7C56' : '#9C8A66';

  /* ---------------------------------------------------------------- peças repetidas */
  const tubo = (G, a, b, r, c) => G.tubo(a, b, r, typeof c === 'function' ? (s, d, g, x, y, z) => c(x, y, z) : c);
  /* um cano de enfeite apontado para a frente, com as cintas e a boca escura */
  function cano(G, x, z, y0, y1, r, corpo, cinta = GRAF2, cintas = 2){
    tubo(G, [x, y0, z], [x, y1, z], r, corpo);
    for (let n = 1; n <= cintas; n++){ const y = y0 + (y1 - y0) * n / (cintas + 1); tubo(G, [x, y - 1, z], [x, y + 1, z], r + .75, cinta); }
    G.tubo([x, y1 - .6, z], [x, y1 + 2.6, z], r + .6, (s, d) => d < r * .62 && s > .45 ? '#050506' : s > .8 ? METAL4 : cinta);
  }
  /* uma lente (o "olho"): o aro, o vidro e o brilho */
  function lente(G, x, y, z, r, vidro = '#2B5A72'){
    G.tubo([x, y - 3.4, z], [x, y, z], r, (s, d) => s < .7 ? GRAF : d > r - 1 ? METAL2 : d < r * .35 ? '#9EE8FF' : vidro);
    G.caixa(x - r * .4, x - r * .1, y - .6, y + .6, z + r * .12, z + r * .42, '#E8FBFF');
  }
  const parafuso = (G, x, y, z, eixo = 1, cor = METAL) => G.tubo([x, y, z], [x + (eixo === 0 ? 1.4 : 0), y + (eixo === 1 ? 1.4 : 0), z + (eixo === 2 ? 1.4 : 0)], 1.1, cor);
  const antena = (G, x, y, z0, z1, ponta = '#E0453A') => { G.torno(x, y, z0, z0 + 3, 1.7, GRAF2); tubo(G, [x, y, z0 + 3], [x, y, z1], .75, METAL3); G.bola(x, y, z1, 1.4, 1.4, 1.4, ponta); };
  const fio = (G, pts, cor) => G.caminho(pts, .75, cor);
  /* o pino do giro: toda cabeça começa nele */
  function pino(G, cor = GRAF){
    G.torno(0, 0, 0, 3, 11, cor);
    G.torno(0, 0, 3, 6.4, 7, (x, y, z) => fra(Math.atan2(x, y) * 2.4) < .3 ? METAL4 : METAL2);
  }
  /* o emblema da facção numa placa. y positivo = virada para a frente; y negativo = virada para trás (e não sai espelhada) */
  function emblema(G, id, cx, zBaixo, y, p = 1.5){
    const e = typeof EMBLEMAS === 'object' ? EMBLEMAS[id] : null; if (!e?.px) return;
    const m = p * 5.4, s = y < 0 ? -1 : 1, faixa = (a, b) => [Math.min(y + a * s, y + b * s), Math.max(y + a * s, y + b * s)];
    G.caixa(cx - m, cx + m, ...faixa(-2.4, 0), zBaixo, zBaixo + m * 2, e.fundo);
    G.caixa(cx - m - .01, cx + m + .01, ...faixa(-2.4, -1.2), zBaixo - 1.2, zBaixo, METAL4);
    e.px.forEach((linha, l) => { for (let i = 0; i < 9; i++) if (linha[i] === '1'){ const u = (-4.5 + i) * p * s, v = (-3.5 + i) * p * s; G.caixa(cx + Math.min(u, v), cx + Math.max(u, v), ...faixa(0, 1.2), zBaixo + m - 4.5 * p + (8 - l) * p, zBaixo + m - 4.5 * p + (9 - l) * p, e.simbolo); } });
  }
  /* listras de aviso na diagonal, pintadas no que já existe */
  const listras = (G, x0, x1, y0, y1, z0, z1, a = '#E8B81E', b = PRETO, passo = 5.4) => G.pintar(x0, x1, y0, y1, z0, z1, (x, y, z) => fra((x + y + z) / passo) < .5 ? a : b);
  const saco = (G, x, y, z, giro, comp = 24) => G.girada(x, y, giro, comp / 2, 6.4, z, z + 8.4, (u, w, px, py, pz) => { const ax = Math.abs(u) / (comp / 2), az = Math.abs(pz - z - 4.2) / 4.2; if (ax ** 4 + az ** 2 * .55 + (Math.abs(w) / 6.4) ** 4 > 1.12) return undefined; return Math.abs(w) < .7 && pz > z + 5 ? '#5E5034' : lona(px, py, pz); });
  /* a chapa dos pés: um disco parafusado */
  function chapa(G, r, cor, altura = 3){
    G.torno(0, 0, 0, altura, r, cor);
    for (let n = 0; n < 8; n++){ const a = n * PI / 4 + .39; parafuso(G, Math.sin(a) * (r - 3), Math.cos(a) * (r - 3), altura - .2, 2); }
  }

  /* ---------------------------------------------------------------- cada torreta: a base e a cabeça
     giro = altura do giro (cm). bocas = de onde sai o tiro, luz = a luz de estado, olho = de onde sai a mira (cm, na cabeça) */
  const T = {};
  const torreta = (fac, tipo, dados, base, cabeca) => {
    T[fac + '_' + tipo] = {fac, tipo, ...dados};
    modelo('torre_base_' + fac + '_' + tipo, 1.25, base);
    modelo('torre_cab_' + fac + '_' + tipo, 1.2, cabeca);
  };

  /* ================================================================ GUARDA DO MANDU */
  torreta('mandu', 'sucata', {nome:'Torreta de tambor d’água', giro:84, bocas:[[0, 50, 20]], luz:[-9, -4, 39], olho:[10, 17, 26]},
    G => {
      for (const g of [.7, -.7]) G.girada(0, 0, g, 36, 5, 0, 4.4, (u, w, x, y, z) => madeira(u, w * 2.4, z));
      G.torno(0, 0, 4.4, 70, 23, (x, y, z) => Math.abs(z - 20) < 1.6 || Math.abs(z - 54) < 1.6 ? '#2A5478' : mancha(x, y, z * .4, 3) < .06 ? '#8AB0CE' : fra(Math.atan2(x, y) * 3.2) < .06 ? '#33648F' : '#3A6EA5');
      G.torno(0, 0, 70, 73, 24.4, '#2F5A88'); G.torno(12, -10, 73, 77, 4, BRANCO);
      G.torno(0, 0, 73, 84, 9, ferrugem(METAL4, .3));
      for (let n = 0; n < 3; n++){ const a = n * 2 * PI / 3 + .5; const x = Math.sin(a) * 26, y = Math.cos(a) * 26; tubo(G, [x * 1.2, y * 1.2, 2], [x, y, 66], 2.6, ferrugem(METAL2, .35)); G.torno(x * 1.2, y * 1.2, 0, 3, 5, GRAF2); tubo(G, [x, y, 66], [x * .4, y * .4, 76], 2, METAL4); }
      fio(G, [[18, 15, 24], [27, 22, 12], [31, 18, 1], [24, 6, 1]], '#1D1E21');
    },
    G => {
      pino(G, '#12414B');
      /* a panela de pressão deitada, com as cintas de abraçadeira */
      tubo(G, [0, -20, 20], [0, 15, 20], 14, ferrugem(tons(['#9AA0A8', '#8A9098', '#AEB4BC'], 3), .1));
      for (const y of [-14, 8]) tubo(G, [0, y, 20], [0, y + 2.6, 20], 14.9, '#2C6E78');
      G.torno(0, -3, 32.6, 36, 5, GRAF); G.torno(0, -3, 36, 39, 2, '#C23A34');
      cano(G, 0, 20, 14, 47, 4.2, ferrugem('#7A8088', .28), '#B87A3A', 3);
      tubo(G, [0, 13, 20], [0, 17, 20], 7.4, ferrugem(METAL4, .2));
      /* o relógio de água no lado, os canos e o registro */
      G.tubo([14, -2, 22], [18.6, -2, 22], 6.4, (s, d, a, x, y, z) => s < .7 ? '#B87A3A' : d > 5 ? METAL3 : Math.abs((y + 2) - (z - 22) * .8) < .7 && z > 22 ? '#C23A34' : '#EDE6CF');
      G.caminho([[16, -2, 15.6], [16, -2, 9], [8, 6, 7], [3, 12, 12]], 2, ferrugem('#B87A3A', .25));
      G.torno(-15.6, -6, 24, 28, 1.2, METAL4); G.torno(-15.6, -6, 28, 29.4, 5, '#2E6FB0', 1.8);
      /* a câmera velha de olho e a antena de cano */
      G.caixa(5.6, 15, 4, 14, 22, 31, '#E4D6B0', 1.6); lente(G, 10.3, 17.4, 26.4, 3.6);
      antena(G, -9, -13, 31, 56, '#3AD2D2');
      emblema(G, 'mandu', -15, 7, 12, 1.05);
      fio(G, [[-6, -19, 24], [-14, -22, 16], [-8, -14, 6]], '#C23A34'); fio(G, [[6, -19, 22], [12, -23, 12], [6, -12, 6]], '#1D1E21');
    });
  torreta('mandu', 'fab', {nome:'Torreta estanque de coluna', giro:96, bocas:[[-6, 46, 20], [6, 46, 20]], luz:[0, -6, 39], olho:[0, 25, 28]},
    G => {
      chapa(G, 31, tons(['#4D5661', '#454D57', '#59636F'], 3.4), 4);
      G.torno(0, 0, 4, 84, [[4, 17], [14, 13], [76, 12], [84, 17]], (x, y, z) => { const a = Math.atan2(x, y); return a > -1.1 && a < -.7 ? '#4AA0B0' : Math.abs(z - 34) < 2 || Math.abs(z - 62) < 2 ? '#D8C79A' : '#1E6270'; });
      for (const z of [14, 76]){ G.torno(0, 0, z, z + 3.4, 18.4, METAL4); for (let n = 0; n < 8; n++){ const a = n * PI / 4; parafuso(G, Math.sin(a) * 15.6, Math.cos(a) * 15.6, z + 3.2, 2); } }
      G.torno(0, 0, 84, 96, [[84, 14], [96, 12]], tons(['#8E949C', '#80868E', '#9AA0A8'], 3));
      for (const s of [-1, 1]){ tubo(G, [s * 22, 0, 10], [s * 10, 0, 74], 2.8, METAL3); tubo(G, [s * 22, 0, 10], [s * 16.6, 0, 38], 4.2, GRAF2); }
      fio(G, [[0, -16, 40], [4, -24, 22], [2, -30, 3]], '#1D1E21');
    },
    G => {
      pino(G, '#0F333B');
      G.caixa(-19, 19, -19, 16, 6, 13, '#0F333B', 8);
      /* a cúpula, com a faixa clara */
      G.bola(0, -2, 13, 20, 21, 25, (x, y, z) => z < 12.4 ? undefined : Math.abs(z - 20) < 2.2 ? '#D8C79A' : x < -9 && x > -14 && z > 24 && z < 33 ? '#6AC0D0' : '#1E6270');
      G.caixa(-15, 15, 10, 21, 12, 28, '#12414B', 3);
      for (const x of [-6, 6]) cano(G, x, 20, 19, 43, 2.9, METAL2, GRAF, 2);
      G.caixa(-12, 12, 19, 23.4, 14.6, 25, GRAF2, 2); for (const x of [-9.6, 9.6]) for (const z of [16.6, 23]) parafuso(G, x, 23, z);
      lente(G, 0, 25.4, 28.4, 4.2); G.caixa(-6, 6, 17, 24, 32, 34, '#12414B', 1.6);
      for (const s of [-1, 1]){ G.caixa(s * 19 - 3.4, s * 19 + 3.4, -12, 8, 10, 26, '#12414B', 2); G.pintar(s * 19 - 5, s * 19 + 5, -9, 5, 16, 18, '#D8C79A'); parafuso(G, s * 21.6, -2, 23, 0); }
      G.torno(0, -6, 36, 38.6, 5, METAL2);
      antena(G, 11, -17, 22, 52, '#3AD2D2');
      emblema(G, 'mandu', 0, 13.6, -22.4, 1.1);
    });

  /* ================================================================ OS TROPEIROS */
  torreta('tropeiros', 'sucata', {nome:'Torreta de roda de carroça', giro:82, bocas:[[0, 54, 18]], luz:[0, -7, 49], olho:[9, 21, 28]},
    G => {
      /* a roda deitada */
      G.forma(-37, 37, -37, 37, 0, 6.4, (x, y, z) => {
        const d = Math.hypot(x, y); if (d > 36.4) return undefined;
        if (d > 33.6) return mancha(x, y, z, 2) < .3 ? '#6E3418' : '#4D5057';
        if (d > 28.4) return madeira(Math.atan2(x, y) * 30, d, z);
        if (d < 9) return d < 4 ? METAL4 : madeira(x, y, z * 2);
        const a = fra(Math.atan2(x, y) / (2 * PI) * 10) - .5; return Math.abs(a) * d * .628 < 2.6 && z < 5 ? madeira(d, z * 3, a) : undefined;
      });
      /* os caixotes empilhados, amarrados com correia */
      const caixote = (x0, x1, y0, y1, z0, z1) => { G.forma(x0, x1, y0, y1, z0, z1, (x, y, z) => fra((z - z0) / 8.4) < .12 ? '#4C3626' : madeira(x + y, y, z * .6)); for (const x of [x0, x1 - 3]) for (const y of [y0, y1 - 3]) G.caixa(x, x + 3, y, y + 3, z0, z1 + .8, '#6E4A28'); };
      caixote(-22, 22, -17, 17, 6.4, 40); caixote(-17, 17, -14, 14, 40.8, 70);
      for (const x of [-8, 8]) G.pintar(x - 2.2, x + 2.2, -19, 19, 6, 72, (px, py, pz) => !G.tem(px, py + 1.25, pz) || !G.tem(px, py - 1.25, pz) || !G.tem(px, py, pz + 1.25) ? '#3F2716' : undefined);
      for (const z of [22, 56]) for (const x of [-8, 8]) G.caixa(x - 2.6, x + 2.6, z > 40 ? 14 : 17, z > 40 ? 15.4 : 18.4, z, z + 4, '#B9BCC0', .6);
      G.torno(0, 0, 70.8, 82, 9.4, ferrugem(METAL4, .35));
      saco(G, 22, -20, 6.4, .9, 22); saco(G, -24, 19, 6.4, .7, 22);
    },
    G => {
      pino(G, '#4A2E1C');
      G.forma(-14, 14, -20, 16, 6.4, 32, (x, y, z) => fra((z - 6) / 8.6) < .12 ? '#4C3626' : madeira(x + y * .3, y, z));
      /* as cintas de ferro com rebites */
      for (const y of [-17, 10]){ G.caixa(-15.2, 15.2, y, y + 3.6, 5.6, 33.2, (x, py, z) => Math.abs(x) > 14 || z > 32 || z < 6.8 ? ferrugem('#4D5057', .3)(x, py, z) : undefined); for (const z of [10, 19, 28]) for (const s of [-1, 1]) parafuso(G, s * 15, y + 1.8, z, 0, METAL3); }
      cano(G, 0, 18, 14, 51, 4.6, ferrugem('#5A5E66', .24), '#E0A84B', 3);
      G.caixa(-8.4, 8.4, 15, 19, 10, 26, GRAF2, 2);
      /* o lampião em cima */
      G.torno(0, -7, 33, 35, 6.6, '#3F2716'); G.torno(0, -7, 35, 45, 4.6, (x, y, z) => mancha(x, y, z, 2) < .4 ? '#FFD98A' : '#F2B84A');
      for (let n = 0; n < 6; n++){ const a = n * PI / 3; tubo(G, [Math.sin(a) * 5.6, -7 + Math.cos(a) * 5.6, 35], [Math.sin(a) * 5.6, -7 + Math.cos(a) * 5.6, 45], .7, '#3F2716'); }
      G.torno(0, -7, 45, 48, [[45, 7], [48, 3]], '#3F2716');
      /* o olho num monóculo de latão, e a ferradura de enfeite */
      G.caixa(5, 13, 12, 17, 23, 33, '#E0A84B', 1.6); lente(G, 9, 21, 28, 3.6, '#3A5A2A');
      for (let a = -2.4; a <= 2.4; a += .08) G.bola(-8 + Math.sin(a) * 4.8, 17.2, 29 + Math.cos(a) * 4.8, 1.2, 1.2, 1.2, '#B9BCC0');
      G.caminho([[-14.6, -4, 27], [-19, -10, 18], [-16, -18, 10]], 1.4, '#3F2716');
      G.caixa(14, 22, -16, -2, 8, 20, ferrugem('#6A5A2C', .2), 2); fio(G, [[18, -9, 20], [16, 0, 24], [9, 8, 18]], '#B9BCC0');
      emblema(G, 'tropeiros', 0, 10, -19.6, 1.2);
    });
  torreta('tropeiros', 'fab', {nome:'Torreta de tripé ferrado', giro:92, bocas:[[0, 58, 20]], luz:[-10, -8, 37], olho:[0, 22, 34]},
    G => {
      for (let n = 0; n < 3; n++){
        const a = n * 2 * PI / 3, x = Math.sin(a) * 33, y = Math.cos(a) * 33;
        tubo(G, [x, y, 3], [x * .18, y * .18, 80], 3.6, '#3A3D45');
        tubo(G, [x * .78, y * .78, 17], [x * .46, y * .46, 51], 5, (px, py, pz) => fra(pz / 3.4 + (px + py) * .03) < .28 ? '#3F2716' : '#7A4C2C');
        G.torno(x, y, 0, 4, 6.4, METAL4); parafuso(G, x, y, 3.8, 2);
        tubo(G, [x * .6, y * .6, 34], [0, 0, 34], 1.7, METAL2);
      }
      G.torno(0, 0, 28, 40, 7, (x, y, z) => z < 29.6 || z > 38.4 ? '#E0A84B' : '#4A2E1C');
      G.torno(0, 0, 72, 80, 11, '#4A2E1C'); G.torno(0, 0, 80, 92, 9, tons(['#8E949C', '#80868E', '#9AA0A8'], 3));
      for (let n = 0; n < 10; n++){ const a = n * PI / 5; G.bola(Math.sin(a) * 11, Math.cos(a) * 11, 76, 1.4, 1.4, 1.4, '#E0A84B'); }
    },
    G => {
      pino(G, '#3F2716');
      const couro = (x, y, z) => mancha(x, y, z, 3) < .14 ? '#8A5A34' : '#7A4C2C';
      G.caixa(-15, 15, -22, 14, 6, 32, couro, 6);
      G.caixa(-11, 11, -19, 11, 32, 35, '#4A2E1C', 5);
      /* os rebites de latão nas beiradas */
      for (let y = -18; y <= 10; y += 5.6) for (const s of [-1, 1]) for (const z of [9, 29]) G.bola(s * 15.2, y, z, 1.3, 1.3, 1.3, '#E0A84B');
      for (const y of [-13, 3]) G.caixa(-16.2, 16.2, y, y + 3.4, 5.4, 33, (x, py, z) => Math.abs(x) > 14.8 || z > 31.6 ? '#3F2716' : undefined);
      cano(G, 0, 20, 13, 55, 5, '#4D5057', '#E0A84B', 4);
      tubo(G, [0, 13, 20], [0, 22, 20], 8.4, '#3A3D45');
      G.caixa(-5, 5, 10, 22, 29, 39, '#3F2716', 2); lente(G, 0, 25.4, 34.4, 4, '#3A5A2A');
      /* a caixa de lado, a alça de couro e o estandarte curto */
      G.caixa(15, 24, -16, 2, 9, 25, ferrugem('#5E5A3A', .1), 2); G.pintar(15, 25, -17, 3, 19, 21.4, '#E0A84B'); fio(G, [[19, 2, 20], [14, 10, 26], [5, 13, 22]], '#B9BCC0');
      G.caminho([[-10, -20, 33], [-10, -24, 39], [8, -24, 39], [10, -20, 33]], 1.5, '#3F2716');
      tubo(G, [-13, -19, 30], [-13, -19, 54], 1, METAL2); G.caixa(-13, -2, -19.7, -18.3, 44, 53, (x, y, z) => fra(z / 3) < .5 ? '#E0A84B' : '#8A5A30');
      G.torno(-10, -8, 35, 36.4, 3.6, METAL4);
      emblema(G, 'tropeiros', -23, 9, 6, 1.05); G.caixa(-18, -15, 1, 5, 12, 20, '#3F2716');
    });

  /* ================================================================ DONOS DO ASFALTO */
  torreta('asfalto', 'sucata', {nome:'Torreta de pneus e escapamento', giro:80, bocas:[[-5, 50, 17], [5, 50, 17]], luz:[0, -10, 40], olho:[0, 24, 29]},
    G => {
      for (let n = 0; n < 4; n++){
        const z = n * 15.4, dx = (sorte(n, 1) - .5) * 4, dy = (sorte(n, 2) - .5) * 4;
        G.forma(dx - 32, dx + 32, dy - 32, dy + 32, z, z + 15, (x, y, pz) => {
          const d = Math.hypot(x - dx, y - dy), m = Math.abs(pz - z - 7.5) / 7.5; if (d > 31 - m * m * 4 || d < 15) return undefined;
          if (d > 25 && (fra(Math.atan2(x - dx, y - dy) * 5 + (pz - z) * .09) < .18)) return '#0F1012';
          return Math.abs(d - 21) < .8 && (pz < z + 1.4 || pz > z + 13.4) ? '#3A3C42' : '#1D1E21';
        });
      }
      G.torno(0, 0, 4, 60, 12, ferrugem('#5A5E66', .35));
      G.torno(0, 0, 61.6, 66, 24, ferrugem(METAL4, .3)); G.torno(0, 0, 66, 80, 8.6, ferrugem('#4D5057', .35));
      for (let n = 0; n < 6; n++){ const a = n * PI / 3; parafuso(G, Math.sin(a) * 18, Math.cos(a) * 18, 65.8, 2); }
      /* a placa de estrada encostada */
      G.caixa(-18, 18, 30.4, 32.8, 6, 34, (x, y, z) => { const d = Math.abs(x) * .78 + (z - 8) * .5; return d > 14.4 ? (d > 16.4 ? undefined : PRETO) : Math.abs(x) < 2.2 && z > 14 && z < 25 || Math.abs(x) < 2.2 && z > 9.4 && z < 12.6 ? PRETO : '#F2C230'; });
    },
    G => {
      pino(G, PRETO);
      /* o corpo é um silencioso de caminhão amassado */
      tubo(G, [0, -22, 18], [0, 14, 18], 13, ferrugem(tons(['#7A7E86', '#6C7078', '#8A8E96'], 3), .3));
      for (const y of [-18, -2, 10]) tubo(G, [0, y, 18], [0, y + 2.4, 18], 13.9, PRETO);
      for (const x of [-5, 5]){ cano(G, x, 17, 13, 47, 3.2, ferrugem('#8E949C', .3), '#F2C230', 2); }
      G.caixa(-11, 11, 12, 17, 10, 24, GRAF, 2);
      /* o farol de carro como olho */
      G.torno(0, 14, 30, 33, 3, GRAF2);
      G.tubo([0, 10, 29.4], [0, 22, 29.4], s => 5 + s * 3, (s, d) => s < .75 ? ferrugem('#8E949C', .12)(s * 20, d, 3) : d > 7 ? METAL3 : d < 3 ? '#FFF6C8' : '#C9E4F0');
      /* a placa amarela de escudo e o galão de combustível amarrado */
      G.caixa(-27, -13, 6, 9, 6, 34, (x, y, z) => fra((x + z) / 7) < .5 ? '#F2C230' : PRETO, 1); for (const z of [9, 31]) parafuso(G, -20, 9, z);
      G.caixa(-15, -11, -2, 7, 15, 21, GRAF2);
      G.caixa(13, 23, -18, 0, 8, 28, (x, y, z) => Math.abs(z - 18) < 1.6 ? PRETO : mancha(x, y, z, 3) < .15 ? '#8E241E' : '#C23A34', 2.4); G.torno(18, -14, 28, 31, 2.4, PRETO);
      fio(G, [[18, -4, 28], [14, 4, 28], [6, 12, 22]], '#F2C230'); fio(G, [[-4, -22, 22], [-12, -26, 14], [-8, -14, 6]], '#C23A34');
      antena(G, -7, -18, 30, 50, '#F2C230'); G.torno(0, -10, 31, 36, 4, GRAF2);
      emblema(G, 'asfalto', 0, 11, -22, 1.1);
    });
  torreta('asfalto', 'fab', {nome:'Torreta blindada de barreira', giro:98, bocas:[[-12, 52, 20], [-4, 52, 20], [4, 52, 20], [12, 52, 20]], luz:[0, -12, 42], olho:[0, 24, 33]},
    G => {
      /* a barreira de concreto, mais larga embaixo */
      G.forma(-36, 36, -26, 26, 0, 40, (x, y, z) => { const l = interp([[0, 25], [8, 24], [18, 14], [40, 11]], z); if (Math.abs(y) > l) return undefined; return mancha(x, y, z, 2.6) < .12 ? '#6E6A63' : mancha(x, y, z, 1.6) < .2 ? '#8E8A82' : '#A9A79F'; });
      listras(G, -36, 36, -27, 27, 20, 32, '#F2C230', PRETO, 11);
      for (const x of [-28, 28]) for (const s of [-1, 1]) G.caixa(x - 4, x + 4, s * 11.6, s * 14.4, 33, 37, '#E8741E', 1);
      G.torno(0, 0, 40, 44, 16, PRETO);
      G.torno(0, 0, 44, 90, 10.4, (x, y, z) => Math.abs(z - 62) < 2.4 ? '#F2C230' : mancha(x, y, z, 3) < .1 ? '#454A52' : '#2A2C31');
      for (let n = 0; n < 4; n++){ const a = n * PI / 2 + PI / 4; G.linha([Math.sin(a) * 17, Math.cos(a) * 17, 43], [Math.sin(a) * 9, Math.cos(a) * 9, 68], 2.4, GRAF2); }
      G.torno(0, 0, 90, 98, 14, GRAF2);
    },
    G => {
      pino(G, PRETO);
      /* a blindagem em cunha */
      G.forma(-23, 23, -24, 22, 6, 35, (x, y, z) => { const lx = 23 - Math.max(0, y - 6) * .5 - Math.max(0, z - 27) * 1.1, frente = 22 - Math.max(0, z - 22) * .9, tras = -24 + Math.max(0, z - 24) * .7; if (Math.abs(x) > lx || y > frente || y < tras) return undefined; return mancha(x, y, z, 3.6) < .07 ? '#4A4E56' : '#2A2C31'; });
      /* as divisas amarelas dos lados */
      G.pintar(-25, 25, -20, 8, 10, 26, (x, y, z) => Math.abs(x) > 17 && fra((y - Math.abs(z - 18)) / 9) < .38 ? '#F2C230' : undefined);
      for (const x of [-12, -4, 4, 12]) cano(G, x, 20, 18, 49, 2.5, METAL4, PRETO, 2);
      G.caixa(-17, 17, 18, 24, 14.6, 25.6, PRETO, 2); listras(G, -18, 18, 23, 25, 15, 17.4, '#F2C230', PRETO, 5);
      G.caixa(-7, 7, 12, 22, 27, 38, GRAF, 2.4); lente(G, 0, 24.6, 33, 4.4, '#6E1A14');
      /* os dois cofres de munição dos lados e a sirene */
      for (const s of [-1, 1]){ G.caixa(s * 26.4 - 4, s * 26.4 + 4, -18, 4, 8, 26, '#3A3D45', 2); G.pintar(s * 26.4 - 6, s * 26.4 + 6, -19, 5, 20, 22.4, '#F2C230'); G.caminho([[s * 24, 4, 22], [s * 19, 12, 25], [s * 13, 16, 22]], 2, METAL4); parafuso(G, s * 30, -8, 14, 0); }
      G.torno(0, -12, 35, 37, 6, METAL4); G.torno(0, -12, 37, 40.4, [[37, 5], [40.4, 2]], '#E8741E');
      antena(G, 13, -19, 28, 56, '#F2C230');
      emblema(G, 'asfalto', 0, 10, -23.6, 1.3);
    });

  /* ================================================================ IRMANDADE DA SERRA */
  torreta('serra', 'sucata', {nome:'Torreta de toras amarradas', giro:84, bocas:[[0, 52, 19]], luz:[8, -8, 38], olho:[-10, 16, 28]},
    G => {
      const tora = (a, b, r) => G.tubo(a, b, r, (s, d, g, x, y, z) => s < .04 || s > .96 ? topoDeTora(d) : fra(g * 1.9 + Math.sin(s * 15) * .2) < .14 ? '#2E1E12' : mancha(x, y, z, 3) < .24 ? '#3E2A1A' : '#54382A');
      for (let n = 0; n < 3; n++){ const a = n * 2 * PI / 3 + .35, x = Math.sin(a) * 31, y = Math.cos(a) * 31; tora([x, y, 3.6], [-x * .22, -y * .22, 82], 5); G.pedra(x * 1.08, y * 1.08, 3, 8, 7, 5, '#7E8288', n + 2); }
      /* a corda enrolada onde elas se cruzam */
      for (let z = 60; z < 70; z += 2.1) G.torno(0, 0, z, z + 1.5, 13.4, (x, y) => fra(Math.atan2(x, y) * 5) < .3 ? '#A8854E' : '#D9B85A', 3.4);
      G.torno(0, 0, 76, 84, 10, madeira);
      for (let n = 0; n < 46; n++){ const a = sorte(n, 3) * 2 * PI, r = 12 + sorte(n, 4) * 24, x = Math.sin(a) * r, y = Math.cos(a) * r; G.folha([x, y, 1.4 + sorte(n, 5) * 3], [x + (sorte(n, 6) - .5) * 15, y + (sorte(n, 7) - .5) * 15, 2 + sorte(n, 8) * 4], 3, n % 3 ? '#456B44' : '#6A5A38', '#2A4028'); }
    },
    G => {
      pino(G, '#1F4A30');
      /* o corpo: um tambor deitado coberto de pano camuflado */
      tubo(G, [0, -18, 19], [0, 13, 19], 12.4, camuflado);
      for (const y of [-14, 7]) tubo(G, [0, y, 19], [0, y + 1.8, 19], 13.2, (x, py, z) => fra((x + z) / 2.4) < .35 ? '#A8854E' : '#D9B85A');
      cano(G, 0, 19, 12, 49, 3.8, (x, y, z) => fra((y + Math.atan2(x, z - 19) * 3) / 5) < .5 ? '#456B44' : '#6A5A38', '#2A2018', 3);
      /* o escudo de tábuas com a fresta */
      G.forma(-27, 27, 11, 14.6, 5, 38, (x, y, z) => { if (Math.hypot(x, z - 19) < 6) return undefined; const t = Math.floor((x + 27) / 7.7), alto = 32 + sorte(t, 9) * 6; if (z > alto || Math.abs(fra((x + 27) / 7.7) - .5) > .46) return undefined; if (x > -15 && x < -5 && z > 25 && z < 31) return undefined; return madeira(z, x * 2.2, y + t * 3); });
      for (const z of [10, 28]) G.caixa(-27, -6, 14.6, 16, z, z + 2.4, '#3A2C1C'), G.caixa(6, 27, 14.6, 16, z, z + 2.4, '#3A2C1C');
      for (const x of [-23, -12, 12, 23]) for (const z of [11.2, 29.2]) parafuso(G, x, 15.6, z);
      lente(G, -10, 16.6, 28, 3.4, '#2A5A3A'); G.caixa(-14, -6, 8, 13, 24, 32, GRAF, 1.6);
      /* os galhos de disfarce e o rádio velho em cima */
      for (let n = 0; n < 30; n++){ const x = (sorte(n, 10) - .5) * 30, y = -16 + sorte(n, 11) * 24, z = 28 + sorte(n, 12) * 4; G.folha([x, y, z], [x + (sorte(n, 13) - .5) * 17, y - 3 - sorte(n, 14) * 8, z + 3 + sorte(n, 15) * 8], 2.8, n % 2 ? '#3E6E48' : '#6E9552', '#1F4A30'); }
      G.caixa(3, 14, -14, -2, 30, 36, '#6A5A3A', 1.6); antena(G, 12, -12, 36, 54, '#E9EDE4');
      emblema(G, 'serra', 17, 11, 16.8, 1.05);
    });
  torreta('serra', 'fab', {nome:'Torreta de mira longa', giro:94, bocas:[[0, 66, 19]], luz:[-9, -14, 38], olho:[9, 22, 33]},
    G => {
      for (let n = 0; n < 3; n++){ const a = n * 2 * PI / 3 + PI, x = Math.sin(a) * 34, y = Math.cos(a) * 34; tubo(G, [x, y, 4], [x * .15, y * .15, 84], 3.4, tons(['#3E4A34', '#34402C', '#465338'], 3.4)); G.torno(x, y, 0, 4.4, 7, GRAF); tubo(G, [x * .74, y * .74, 21], [x * .56, y * .56, 39], 4.6, '#1F4A30'); tubo(G, [x * .55, y * .55, 40], [0, 0, 40], 1.8, METAL4); saco(G, x * .96, y * .96, 4.4, a + PI / 2, 22); }
      G.torno(0, 0, 36, 46, 7, camuflado); G.torno(0, 0, 78, 86, 12, '#1F4A30'); G.torno(0, 0, 86, 94, 8.6, tons(['#8E949C', '#80868E', '#9AA0A8'], 3));
    },
    G => {
      pino(G, '#1F4A30');
      G.caixa(-13, 13, -24, 14, 6, 31, camuflado, 6);
      G.caixa(-9, 9, -22, 10, 31, 34, '#2F5238', 4);
      cano(G, 0, 19, 13, 63, 3.2, GRAF2, '#1F4A30', 3);
      tubo(G, [0, 13, 19], [0, 33, 19], 5.6, (x, y, z) => fra(y / 4) < .45 ? '#2F5238' : '#1F4A30');
      /* o escudo curvo, em três placas */
      for (const [x0, x1, y] of [[-30, -17, 6], [-17, -7, 11], [7, 17, 11], [17, 30, 6]]) G.caixa(x0, x1, y, y + 3.4, 8, 34, (x, py, z) => z > 31.6 ? '#E9EDE4' : camuflado(x * 1.4, py, z), 1.6);
      for (const s of [-1, 1]) for (const z of [12, 28]) parafuso(G, s * 26, 9.2, z);
      /* a luneta de enfeite em cima, com os anéis */
      for (const y of [-8, 6]) G.caixa(6.6, 11.4, y, y + 3, 31, 36, GRAF);
      tubo(G, [9, -14, 38], [9, 16, 38], 3.6, GRAF); tubo(G, [9, 15, 38], [9, 20, 38], 5, GRAF2); G.tubo([9, 20, 38], [9, 22, 38], 4.4, (s, d) => d > 3.2 ? METAL2 : d < 1.4 ? '#B8FFD0' : '#1E6A4A');
      G.caixa(13, 21, -20, -2, 9, 24, '#3E4A34', 2); G.pintar(13, 22, -21, -1, 18, 20, '#E9EDE4'); fio(G, [[17, -2, 21], [10, 8, 24], [4, 13, 22]], METAL2);
      for (let n = 0; n < 14; n++){ const x = (sorte(n, 20) - .5) * 20, y = -22 + sorte(n, 21) * 14; G.folha([x, y, 33], [x + (sorte(n, 22) - .5) * 13, y - 3 - sorte(n, 23) * 7, 36 + sorte(n, 24) * 6], 2.4, n % 2 ? '#3E6E48' : '#6E9552', '#1F4A30'); }
      antena(G, -9, -20, 34, 58, '#E9EDE4'); G.torno(-9, -14, 34, 36, 3.4, METAL4);
      emblema(G, 'serra', 0, 11, -23.6, 1.15);
    });

  /* ================================================================ SAFRA NEGRA */
  torreta('safra', 'sucata', {nome:'Torreta de latão de leite', giro:82, bocas:[[0, 50, 20]], luz:[0, -5, 45], olho:[-10, 17, 30]},
    G => {
      /* o disco de arado como pé, e o tambor enferrujado */
      G.forma(-36, 36, -36, 36, 0, 9, (x, y, z) => { const d = Math.hypot(x, y); if (d > 35) return undefined; const alto = (d / 35) ** 2 * 6; return z >= alto && z < alto + 3.4 ? (d > 32.4 ? METAL2 : ferrugem('#5A5E66', .55)(x, y, z)) : undefined; });
      G.torno(0, 0, 3, 62, 20, (x, y, z) => Math.abs(z - 16) < 1.7 || Math.abs(z - 48) < 1.7 ? '#2A1C16' : ferrugem(tons(['#6E3E26', '#5E341F', '#7E4A2E'], 3.4), .3)(x, y, z));
      G.torno(0, 0, 62, 66, 21.4, '#2A1C16'); G.torno(0, 0, 66, 82, 8.6, ferrugem(METAL4, .4));
      saco(G, 24, 12, 0, -1.1, 30); saco(G, 20, 15, 8.4, -.8, 22);
      for (let n = 0; n < 60; n++){ const x = 18 + sorte(n, 1) * 18, y = -2 - sorte(n, 2) * 22; G.por(x, y, 1 + sorte(n, 3) * 2, n % 3 ? '#E8C23A' : '#C49A2A'); }
      /* a foice encostada */
      tubo(G, [-27, -8, 0], [-22, -4, 60], 1.6, madeira); for (let a = 0; a < 2.5; a += .06) G.bola(-22 - Math.sin(a) * 13, -4, 60 + (1 - Math.cos(a)) * 7 - a * 2, 1.2, 1.2, 1.5, a < .5 ? GRAF : METAL3);
    },
    G => {
      pino(G, '#1C1210');
      /* o latão de leite deitado */
      G.tubo([0, -22, 20], [0, 14, 20], s => s > .82 ? 8.4 : s > .68 ? 8.4 + (.82 - s) / .14 * 5.6 : 14, (s, d, a, x, y, z) => Math.abs(s - .1) < .03 || Math.abs(s - .62) < .03 ? '#2A1C16' : ferrugem('#7E8288', .3)(x, y, z));
      tubo(G, [0, 13, 20], [0, 17, 20], 9.6, METAL4);
      cano(G, 0, 20, 15, 47, 3.8, ferrugem('#5A5E66', .35), '#B5652D', 2);
      /* o disco de arado como escudo, recortado em volta do cano */
      G.forma(-26, 26, 2, 12, 0, 46, (x, y, z) => { const d = Math.hypot(x, z - 21); if (d > 24 || d < 15.4) return undefined; const fundo = 3 + (d / 24) ** 2 * 5; return y >= fundo && y < fundo + 2.8 ? (d > 21.8 ? METAL2 : ferrugem('#4D5057', .5)(x, y, z)) : undefined; });
      for (let n = 0; n < 6; n++){ const a = n * PI / 3 + .5; parafuso(G, Math.sin(a) * 19, 9, 21 + Math.cos(a) * 19); }
      /* a moega de grãos em cima */
      G.forma(-9, 9, -14, 4, 32, 43, (x, y, z) => { const l = 3.6 + (z - 32) * .52; if (Math.abs(x) > l || Math.abs(y + 5) > l) return undefined; return z > 41.4 && Math.abs(x) < l - 1.6 && Math.abs(y + 5) < l - 1.6 ? (mancha(x, y, z, 1.4) < .5 ? '#E8C23A' : '#C49A2A') : ferrugem('#B5652D', .3)(x, y, z); });
      G.caixa(-14, -6, 6, 14, 26, 35, '#2A1C16', 1.6); lente(G, -10, 17.4, 30, 3.4, '#6A4A10');
      G.caminho([[8, -18, 22], [20, -14, 16], [22, 0, 14], [11, 11, 18]], 2.2, ferrugem('#3A3D45', .25));
      antena(G, 10, -16, 30, 52, '#B5652D');
      emblema(G, 'safra', 0, 9, -23.4, 1.05);
    });
  torreta('safra', 'fab', {nome:'Torreta de tambor giratório', giro:96, bocas:[[-5, 54, 20], [5, 54, 20]], luz:[-8, -12, 40], olho:[0, 22, 35]},
    G => {
      G.forma(-32, 32, -32, 32, 0, 30, (x, y, z) => { const l = interp([[0, 31], [4, 30], [30, 17]], z), d = Math.max(Math.abs(x), (Math.abs(x) + Math.abs(y) * 1.732) / 2); return d <= l * .9 ? (z < 4 ? '#2A1C16' : ferrugem(tons(['#6E3E26', '#5E341F'], 4), .18)(x, y, z)) : undefined; });
      listras(G, -33, 33, -33, 33, 8, 16, '#B5652D', '#1C1210', 8.4);
      G.torno(0, 0, 30, 34, 15, '#1C1210'); G.torno(0, 0, 34, 86, 11, (x, y, z) => fra(z / 13) < .18 ? '#2A1C16' : '#4E2E22');
      for (const s of [-1, 1]) G.caminho([[s * 12, 0, 36], [s * 17, 2, 60], [s * 9, 0, 84]], 2.2, '#B5652D');
      G.torno(0, 0, 86, 96, 14, METAL4); for (let n = 0; n < 8; n++){ const a = n * PI / 4; parafuso(G, Math.sin(a) * 11.4, Math.cos(a) * 11.4, 95.8, 2); }
    },
    G => {
      pino(G, '#1C1210');
      const ferro = (x, y, z) => mancha(x, y, z, 3.4) < .12 ? '#6E3E26' : '#4E2E22';
      tubo(G, [0, -22, 21], [0, 12, 21], 15.4, ferro);
      for (const y of [-20, -6, 7]) tubo(G, [0, y, 21], [0, y + 3, 21], 16.4, '#B5652D');
      G.tubo([0, -24.6, 21], [0, -22, 21], 13, (s, d) => d > 10.6 ? '#1C1210' : fra(d / 3) < .35 ? '#B5652D' : '#2A1C16');
      for (const x of [-5, 5]) cano(G, x, 20, 11, 51, 3, GRAF2, '#1C1210', 3);
      G.caixa(-12, 12, 10, 17, 12, 29, '#1C1210', 2.6); for (const x of [-9.4, 9.4]) for (const z of [14.4, 26]) parafuso(G, x, 16.8, z, 1, '#B5652D');
      /* o tambor de munição de lado, deitado */
      G.tubo([15, -6, 17], [27, -6, 17], 11, (s, d, a) => s > .9 ? (d > 8.6 ? '#B5652D' : d < 2.6 ? METAL : fra(a * 1.27) < .36 && d > 4.4 && d < 7.4 ? '#1C1210' : '#4E2E22') : fra(s * 5) < .2 ? '#2A1C16' : ferro(s * 30, d, a));
      G.caminho([[19, -2, 27], [15, 8, 29], [8, 13, 24]], 2.2, METAL4);
      G.caixa(-5.6, 5.6, 8, 20, 30, 40, GRAF, 2); lente(G, 0, 22.8, 35, 4, '#6A4A10');
      for (const y of [-14, -2]) G.torno(0, y, 36, 39, 2.6, METAL4);
      G.torno(-8, -12, 34, 38.6, 3.4, '#2A1C16');
      antena(G, 10, -19, 32, 56, '#B5652D');
      emblema(G, 'safra', -23, 10, 2, 1.1); G.caixa(-18, -14, -4, 0, 16, 24, '#1C1210');
    });

  /* ================================================================ VIRA-LATAS DO JARDIM */
  torreta('viralatas', 'sucata', {nome:'Torreta de carrinho e tampa de lixo', giro:78, bocas:[[-6, 46, 18], [7, 40, 13]], luz:[-10, -8, 36], olho:[3, 19, 31]},
    G => {
      /* o carrinho de mercado virado em pedestal: a grade e as rodinhas */
      const arame = (x, y, z) => mancha(x, y, z, 3) < .14 ? '#9A5224' : METAL;
      for (const sx of [-1, 1]) for (const sy of [-1, 1]){ tubo(G, [sx * 27, sy * 20, 9], [sx * 19, sy * 15, 62], 1.7, arame); G.tubo([sx * 27 - 2.4, sy * 20, 5], [sx * 27 + 2.4, sy * 20, 5], 5, (s, d) => d < 2 ? METAL3 : d < 3.2 ? METAL4 : '#1D1E21'); tubo(G, [sx * 27, sy * 20, 9], [sx * 27, sy * 20, 5], 1.2, METAL4); }
      for (const z of [18, 34, 50, 62]){ const k = (z - 9) / 53, mx = 27 - 8 * k, my = 20 - 5 * k; for (const s of [-1, 1]){ tubo(G, [-mx, s * my, z], [mx, s * my, z], 1.1, arame); tubo(G, [s * mx, -my, z], [s * mx, my, z], 1.1, arame); } }
      for (let u = -.66; u <= .67; u += .33) for (const s of [-1, 1]){ tubo(G, [u * 27, s * 20, 18], [u * 19, s * 15, 62], .75, arame); tubo(G, [s * 27, u * 20, 18], [s * 19, u * 15, 62], .75, arame); }
      tubo(G, [-26, -24, 66], [26, -24, 66], 2.6, '#F16A32'); for (const x of [-19, 19]) tubo(G, [x, -15, 62], [x, -24, 66], 1.7, arame);
      G.caixa(-21, 21, -16, 16, 62, 66, (x, y, z) => madeira(x, y * 2, z), 2); G.torno(0, 0, 66, 78, 8, ferrugem(METAL4, .3));
      /* latas de tinta guardadas dentro */
      for (const [x, y, c] of [[-9, 3, '#F16A32'], [8, -4, '#2E6FB0'], [3, 9, '#3F8A3A']]){ G.torno(x, y, 18.4, 31, 5.6, (px, py, z) => z > 29.4 || z < 20 ? METAL3 : z > 22 && z < 27 ? BRANCO : c); G.torno(x, y, 31, 33.4, 1.4, c); }
    },
    G => {
      pino(G, '#2F3138');
      G.caixa(-11, 11, -17, 11, 8, 27, (x, y, z) => mancha(x, y, z, 5) < .2 ? '#F16A32' : mancha(x, y, z, 2) < .1 ? '#D9D9D4' : '#4C5058', 3);
      cano(G, -6, 18, 8, 43, 3.2, ferrugem(METAL2, .2), '#F16A32', 3);
      cano(G, 7, 13, 8, 37, 2.6, ferrugem('#B87A3A', .25), '#2F3138', 1);
      /* a tampa de latão de lixo como escudo, torta de um lado */
      G.forma(-28, 6, 9, 20, 2, 38, (x, y, z) => { const d = Math.hypot(x + 15, z - 19); if (d > 16) return undefined; const frente = 12 + (1 - (d / 16) ** 2) * 4.4; if (y < frente - 2.6 || y > frente) return undefined; if (d > 13.8) return METAL2; if (Math.abs(d - 8.4) < .8) return METAL4; return Math.abs((x + 15) - Math.sin((z - 19) * .5) * 4) < 1.6 && d < 11 ? '#F16A32' : mancha(x, y, z, 3) < .2 ? '#7A7E86' : '#9AA0A8'; });
      tubo(G, [-19, 17, 21], [-11, 17, 21], 1.7, GRAF);
      /* o skate do outro lado, em pé */
      G.caixa(14, 18, -10, 10, 2, 38, (x, y, z) => { if ((z < 7 && Math.abs(y) > 7 - (z - 2)) || (z > 33 && Math.abs(y) > 7 - (38 - z))) return undefined; return Math.abs(y - (z - 20) * .35) < 2.4 ? '#F16A32' : fra((y + z) / 11) < .18 ? '#E9EDE4' : '#2E6FB0'; });
      for (const z of [8, 29]){ G.caixa(18, 20.4, -5, 5, z, z + 3, METAL4); for (const y of [-7, 7]) G.tubo([19.4, y, z + 1.5], [23.4, y, z + 1.5], 3, (s, d) => d < 1.2 ? METAL3 : '#E8E4D8'); }
      G.caixa(11, 14, -4, 4, 14, 20, GRAF);
      /* o olho de brinquedo, a antena torta e os fios soltos */
      G.caixa(-3, 9, 4, 15, 26, 36, '#E8628E', 2.4); lente(G, 3, 18.4, 31, 4.2, '#2A7A4A');
      G.caminho([[-9, -13, 27], [-12, -16, 40], [-6, -18, 47], [-11, -17, 53]], .8, METAL3); G.bola(-11, -17, 53.6, 2.2, 2.2, 2.2, '#9ADB3C');
      G.torno(-10, -8, 27, 33, 3.2, GRAF2);
      for (const [c, pts] of [['#C23A34', [[6, -17, 20], [12, -22, 14], [6, -12, 7]]], ['#E8B81E', [[-5, -17, 24], [-14, -20, 18], [-9, -9, 7]]], ['#3AD26A', [[2, -17, 14], [0, -24, 8], [-3, -12, 6]]]]) fio(G, pts, c);
      emblema(G, 'viralatas', 0, 9.6, -17, 1.1);
    });
  torreta('viralatas', 'fab', {nome:'Torreta de vigilância pichada', giro:94, bocas:[[-13, 42, 18], [13, 42, 18]], luz:[0, -4, 45], olho:[0, 21, 25]},
    G => {
      const branco = (x, y, z) => mancha(x, y, z, 2.8) < .08 ? '#C9C7BC' : '#E4E2DA';
      chapa(G, 30, METAL4, 4);
      G.caixa(-17, 17, -17, 17, 4, 48, branco, 8); G.torno(0, 0, 48, 52, 15, GRAF2); G.torno(0, 0, 52, 86, 9.4, branco); G.torno(0, 0, 86, 94, 13, GRAF2);
      /* a pichação laranja por cima */
      G.pintar(-19, 19, -19, 19, 10, 42, (x, y, z) => { const onda = 25 + Math.sin((x + y) * .24) * 8 + Math.sin((x - y) * .6) * 3; return Math.abs(z - onda) < 3.4 ? '#F16A32' : Math.abs(z - onda + 8) < 1.2 && mancha(x, y, z, 4) < .6 ? '#2F3138' : undefined; });
      for (let n = 0; n < 22; n++){ const x = (sorte(n, 30) - .5) * 30; G.pintar(x - .7, x + .7, 15, 19, 13 + sorte(n, 31) * 10, 20 + sorte(n, 32) * 8, '#F16A32'); }
      G.caixa(-9, 9, 15, 18.4, 30, 40, '#2F3138', 1); for (const x of [-5, 0, 5]) G.caixa(x - 1.4, x + 1.4, 18.4, 19.4, 33.4, 36.6, x ? '#3AD26A' : '#E8B81E');
    },
    G => {
      pino(G, '#2F3138');
      const casca = (x, y, z) => { const onda = 22 + Math.sin(x * .3 + y * .18) * 5; return Math.abs(z - onda) < 2.6 ? '#F16A32' : mancha(x, y, z, 3) < .06 ? '#C9C7BC' : '#E4E2DA'; };
      /* o corpo em ovo e as duas asas com os canos */
      G.bola(0, -1, 23, 13, 18, 18, casca);
      for (const s of [-1, 1]){
        G.caixa(s * 18 - 5, s * 18 + 5, -14, 12, 9, 29, casca, 4);
        G.caixa(s * 12 - 2, s * 12 + 2, -6, 4, 16, 22, GRAF2);
        cano(G, s * 13, 18, 10, 39, 2.8, GRAF2, '#2F3138', 2);
        G.caixa(s * 18 - 4, s * 18 + 4, 10, 14, 13, 24, '#2F3138', 1.4);
        G.pintar(s * 22 - 2, s * 22 + 2, -12, 8, 12, 26, (x, y, z) => fra((y + z) / 7) < .4 ? '#F16A32' : undefined);
      }
      G.tubo([0, 12, 25], [0, 18.4, 25], 7.6, (s, d) => s < .6 ? '#2F3138' : d > 5.8 ? METAL2 : d > 3.6 ? '#17181A' : '#2B5A72');
      lente(G, 0, 21, 25, 3.8, '#6E1A14');
      /* adesivos, a argola e a antena com a fita */
      for (const [x, z, c] of [[-6, 34, '#9ADB3C'], [5, 33, '#E8628E'], [7, 14, '#4FB0F0']]) G.pintar(x - 2.4, x + 2.4, -2, 20, z - 2, z + 2, c);
      G.torno(0, -4, 39.6, 41.6, 5, GRAF2); G.torno(0, -4, 41.6, 44, 2, METAL3);
      antena(G, -9, -14, 32, 56, '#F16A32'); G.caixa(-9, -2, -14.7, -13.3, 47, 50.4, '#F16A32');
      emblema(G, 'viralatas', 0, 14, -18.4, 1.1);
    });

  /* ================================================================ FORÇA MANTIQUEIRA */
  torreta('mantiqueira', 'sucata', {nome:'Torreta de campanha', giro:76, bocas:[[0, 52, 18]], luz:[-9, -8, 36], olho:[11, 15, 30]},
    G => {
      G.torno(0, 0, 0, 3, 14, GRAF);
      for (let andar = 0; andar < 3; andar++) for (let n = 0; n < 6; n++){ const a = n / 6 * 2 * PI + andar * .52; saco(G, Math.sin(a) * 27, Math.cos(a) * 27, andar * 8, PI / 2 - a + PI / 2, 27); }
      /* o caixote preto no meio */
      G.caixa(-17, 17, -17, 17, 3, 62, '#1D1F24', 3);
      for (const z of [26, 56]) G.caixa(-18.4, 18.4, -18.4, 18.4, z, z + 3, (x, y, pz) => Math.abs(x) > 16.6 || Math.abs(y) > 16.6 ? '#3A3D45' : undefined, 3);
      G.pintar(-12, 12, -19, 19, 38, 42, '#D9C27A');
      for (const x of [-10, 10]) G.caixa(x - 2, x + 2, 16.6, 18.6, 46, 52, METAL2);
      G.torno(0, 0, 62, 66, 12, METAL4); G.torno(0, 0, 66, 76, 7.4, GRAF2);
      fio(G, [[14, -17, 30], [24, -34, 20], [18, -36, 1]], '#D9C27A');
    },
    G => {
      pino(G, '#141518');
      G.caixa(-12, 12, -20, 11, 7, 28, (x, y, z) => mancha(x, y, z, 3.6) < .1 ? '#3A3D45' : '#24272D', 3);
      cano(G, 0, 18, 11, 49, 3.6, GRAF2, '#141518', 3);
      /* os sacos de areia amarrados na frente, como escudo */
      for (const s of [-1, 1]) for (const [z, g] of [[6, .08], [14.6, -.06], [23.2, .1]]) saco(G, s * 16.5, 11, z, s * g, 21);
      for (const s of [-1, 1]) G.caixa(s * 16 - 1.2, s * 16 + 1.2, 4, 18.4, 5, 32.4, (x, y, z) => y < 5.6 || y > 17 || z > 31 || z < 6.4 ? '#141518' : undefined);
      /* a caixa de munição e a mira de campanha */
      G.caixa(12, 22, -19, -2, 8, 22, '#4A5636', 2); G.pintar(12, 23, -20, -1, 16, 18.4, '#D9C27A'); fio(G, [[17, -2, 19], [10, 6, 22], [4, 11, 20]], METAL2);
      G.torno(11, 8, 28, 30, 2, GRAF); tubo(G, [11, 2, 31.6], [11, 14, 31.6], 3, '#141518'); lente(G, 11, 15.4, 31.6, 3, '#6A5A10');
      G.caixa(-8, 6, -16, -2, 28, 32, '#4A5636', 1.6); G.torno(-9, -8, 28, 34, 3.2, METAL4);
      antena(G, -9, -18, 28, 54, '#D9C27A');
      emblema(G, 'mantiqueira', 0, 9, -20, 1.2);
    });
  torreta('mantiqueira', 'fab', {nome:'Torreta sentinela de comando', giro:102, bocas:[[-17, 54, 19], [17, 54, 19]], luz:[0, -10, 47], olho:[0, 23, 27]},
    G => {
      const preto = (x, y, z) => mancha(x, y, z, 4) < .07 ? '#33363D' : '#24272D';
      G.forma(-34, 34, -34, 34, 0, 6, (x, y, z) => Math.max(Math.abs(y), (Math.abs(y) + Math.abs(x) * 1.732) / 2) <= 29 ? (z > 4.4 ? '#D9C27A' : '#141518') : undefined);
      G.forma(-24, 24, -24, 24, 6, 44, (x, y, z) => { const l = 22 - (z - 6) * .22, d = Math.max(Math.abs(y), (Math.abs(y) + Math.abs(x) * 1.732) / 2); return d <= l ? preto(x, y, z) : undefined; });
      G.pintar(-26, 26, -26, 26, 32, 35, '#D9C27A');
      for (const s of [-1, 1]) G.caixa(s * 6 - 3, s * 6 + 3, 13, 18, 14, 28, (x, y, z) => fra(z / 2.6) < .4 ? '#0C0D0F' : '#3A3D45');
      G.torno(0, 0, 44, 90, 10, preto); for (const z of [52, 66, 80]) G.torno(0, 0, z, z + 2.4, 11.4, '#D9C27A');
      for (const s of [-1, 1]) tubo(G, [s * 18, 0, 40], [s * 9, 0, 86], 2.4, METAL3);
      G.torno(0, 0, 90, 102, [[90, 15], [102, 11]], GRAF2);
    },
    G => {
      pino(G, '#141518');
      const preto = (x, y, z) => mancha(x, y, z, 4) < .07 ? '#33363D' : '#24272D';
      G.forma(-12, 12, -22, 17, 7, 35, (x, y, z) => { if (Math.abs(x) > 12 - Math.max(0, z - 26) * .8 || y > 17 - Math.max(0, z - 20) * .6 || y < -22 + Math.max(0, z - 24)) return undefined; return preto(x, y, z); });
      /* os dois braços com os canos */
      for (const s of [-1, 1]){
        G.caixa(s * 12, s * 18, -6, 4, 16, 23, METAL4);
        G.caixa(s * 22 - 6, s * 22 + 6, -20, 14, 9, 29, preto, 3);
        G.pintar(s * 22 - 8, s * 22 + 8, -18, 10, 25, 27.4, '#D9C27A');
        cano(G, s * 17.4, 19, 13, 51, 2.8, METAL4, '#141518', 4);
        G.caixa(s * 23 - 3.4, s * 23 + 3.4, 12, 16.4, 14, 24, '#141518', 1);
        for (const y of [-14, -4, 6]) parafuso(G, s * 27.8, y, 19, 0, '#D9C27A');
      }
      G.caixa(-8, 8, 12, 21, 21, 33, '#141518', 3); lente(G, 0, 23.6, 27, 5, '#7A5A10');
      for (const x of [-5.4, 5.4]) lente(G, x, 22, 16, 2.4);
      /* o sensor redondo e o pratinho do radar */
      G.torno(0, -10, 35, 38, 6.4, METAL4); G.bola(0, -10, 41, 5.4, 5.4, 4.4, (x, y, z) => fra(Math.atan2(x, y + 10) * 2) < .22 ? '#D9C27A' : '#141518');
      tubo(G, [12, -16, 28], [15, -18, 42], 1.2, METAL2);
      G.forma(8, 24, -26, -14, 36, 52, (x, y, z) => { const d = Math.hypot(x - 16, z - 44); if (d > 7) return undefined; const f = -18.4 - (1 - (d / 7) ** 2) * 3.4; return y >= f && y < f + 1.6 ? (d > 5.6 ? '#D9C27A' : METAL) : undefined; });
      tubo(G, [16, -21, 44], [16, -15, 44], .75, METAL4); G.bola(16, -14.6, 44, 1.4, 1.4, 1.4, '#E0453A');
      antena(G, -9, -19, 28, 60, '#D9C27A');
      emblema(G, 'mantiqueira', 0, 10, -21.6, 1.15);
    });

  /* ================================================================ O PAINEL DE CONTROLE, A PLACA DO GERADOR, OS CHIPS */
  for (const id of IDS){
    const C = FAC[id];
    modelo('painel_torre_' + id, 1, G => {
      G.torno(0, 0, 0, 2.6, 15, '#454A52');
      for (let n = 0; n < 4; n++){ const a = n * PI / 2 + PI / 4; parafuso(G, Math.sin(a) * 11, Math.cos(a) * 11, 2.4, 2); }
      G.caixa(-5, 5, -4, 4, 2.6, 80, (x, y, z) => fra(z / 19) < .1 ? '#33363D' : '#6C727A', 1.6);
      for (const [x, c] of [[-7, '#C23A34'], [7, PRETO]]) G.caminho([[x * .5, -5, 4], [x, -8, 26], [x * .6, -5, 52], [x, -6, 80]], 1.1, c);
      /* o armário, com a moldura na cor da facção */
      G.caixa(-22, 22, -10, 7, 80, 134, (x, y, z) => mancha(x, y, z, 3) < .08 ? '#5A5E66' : '#3A3D45', 2.4);
      G.caixa(-23.4, 23.4, -11.4, 8.4, 134, 137, C.c2, 2.4); G.caixa(-23.4, 23.4, -11.4, 8.4, 78, 81, C.c1, 2.4);
      G.caixa(-20, 20, 7, 8.6, 83, 132, C.c0, 2);
      for (const x of [-18, 18]) for (const z of [85, 129]) parafuso(G, x, 8.4, z);
      /* a tela com as linhas, o teclado, a chave e o disjuntor */
      G.caixa(-16, 6, 8.6, 10, 108, 126, '#141518', 1);
      G.caixa(-14.4, 4.4, 10, 10.9, 109.6, 124.4, (x, y, z) => fra(z / 3) < .34 && x < 3 - sorte(Math.floor(z / 3), id.length) * 12 ? '#6AE89A' : '#0E2A1A');
      for (let c = 0; c < 3; c++) for (let l = 0; l < 4; l++) G.caixa(-15 + c * 5, -11.4 + c * 5, 8.6, 10.4, 87 + l * 4.4, 90.4 + l * 4.4, l === 0 && c === 2 ? '#E8741E' : '#C9C7BC');
      G.tubo([12, 8.6, 116], [12, 11.4, 116], 4.6, (s, d) => s < .6 ? METAL2 : d > 2.8 ? METAL3 : PRETO); G.caixa(11.4, 12.6, 11.4, 13, 114, 120, '#D9C27A');
      G.caixa(6, 18, 8.6, 10, 88, 104, '#E8B81E', 1); G.caixa(10, 14, 10, 12.4, 90, 102, PRETO); tubo(G, [12, 11.6, 99], [12, 17, 101], 1.6, METAL3); G.bola(12, 17.6, 101.2, 2.8, 2.8, 2.8, '#E0453A');
      for (const x of [9, 15]) G.caixa(x - 1.6, x + 1.6, 8.6, 10, 107, 110, GRAF);
      listras(G, -24, 24, -12, 9, 78, 81, '#E8B81E', PRETO, 6);
      emblema(G, id, 0, 138, 2, 1.15); G.caixa(-3, 3, -3, 0, 136, 139, GRAF);
      antena(G, -17, -6, 137, 160, C.c2);
    });
    /* a placa que marca o gerador da área: o poste, o raio amarelo e o emblema */
    modelo('placa_gerador_' + id, 1.2, G => {
      G.torno(0, 0, 0, 3, 9, '#454A52'); tubo(G, [0, 0, 3], [0, 0, 96], 2.4, ferrugem(METAL2, .2));
      G.caixa(-17, 17, -1.2, 2.4, 70, 100, C.c1, 2);
      G.caixa(-14.6, 14.6, 2.4, 3.6, 72.4, 97.6, '#E8B81E', 1);
      const raio = ['.....aaa', '....aaa.', '...aaa..', '..aaa...', '.aaaaaa.', '...aaa..', '..aaa...', '.aaa....', '.aa.....', 'a.......'];
      raio.forEach((linha, l) => [...linha].forEach((ch, i) => { if (ch === 'a') G.caixa(-9.6 + i * 2.4, -7.2 + i * 2.4, 3.6, 4.8, 94 - l * 2.1, 96.1 - l * 2.1, PRETO); }));
      G.caixa(-18.2, 18.2, -2, 3, 100, 102.4, C.c2, 1);
      emblema(G, id, 0, 103, 2.4, 1);
    });
    modelo('chip_' + id, .22, G => {
      /* a plaquinha com os contatos dourados e o emblema em cima */
      G.caixa(-3.4, 3.4, -2.6, 2.6, 0, .66, (x, y) => mancha(x, y, 0, .5) < .16 ? '#1E5A36' : '#17462A', .4);
      for (let x = -2.8; x < 2.6; x += .66) G.caixa(x, x + .44, -3.5, -2.6, 0, .44, '#D9B24A');
      G.caixa(-2.2, 2.2, -1.7, 2.1, .66, 1.1, '#1D1E21', .3);
      const e = typeof EMBLEMAS === 'object' ? EMBLEMAS[id] : null;
      if (e?.px) G.emCima(e.px.map(l => l.replace(/0/g, '.').replace(/1/g, 'a')), {a:e.simbolo}, 0, .2);
      for (const [x, y, c] of [[-2.8, 1.7, '#C9C7BC'], [2.8, 1.5, '#C23A34'], [2.8, -.2, '#C9C7BC'], [-2.8, -.9, '#4FB0F0'], [-2.8, .4, '#D9B24A']]) G.caixa(x - .33, x + .33, y - .33, y + .33, .66, 1.1, c);
      G.caixa(-3.4, 3.4, 2.6, 3.5, 0, .66, C.c2);
    });
  }
  modelo('embaralhador', .35, G => {
    const caixa = (x, y, z) => mancha(x, y, z, 1.8) < .16 ? '#4A5636' : '#3E4A2E';
    G.caixa(-8.4, 8.4, -5, 5, 0, 10.4, caixa, 1.4);
    G.pintar(-10, 10, -7, 7, 0, 1.4, PRETO); G.pintar(-10, 10, -7, 7, 9.2, 10.4, '#2C3322');
    for (const x of [-7.4, 7.4]) for (const y of [-4.2, 4.2]) G.torno(x, y, 10.4, 11, .7, METAL);
    /* as três antenas de tamanhos diferentes */
    for (const [x, alto, c] of [[-6, 23, '#E0453A'], [-2.4, 28, '#E8B81E'], [1.2, 19.6, '#4FB0F0']]){ G.torno(x, -2.6, 10.4, 12.4, 1.2, METAL4); tubo(G, [x, -2.6, 12.4], [x, -2.6, alto], .55, (px, py, pz) => fra(pz / 1.4) < .25 ? '#3A3C42' : PRETO); G.bola(x, -2.6, alto, .8, .8, .8, c); }
    /* a tela com a onda, o botão giratório, a chave e as luzes */
    G.caixa(-6.8, 1.6, 5, 5.8, 3.4, 8.6, '#141518', .4);
    G.pintar(-6.2, 1, 5.4, 6.2, 4, 8, (x, y, z) => Math.abs(z - 6 - Math.sin(x * 1.9) * 1.5 * (fra(x / 3.4) < .6 ? 1 : .35)) < .45 ? '#6AE89A' : '#0E2A1A');
    G.tubo([4.6, 5, 6.4], [4.6, 7, 6.4], 2.1, (s, d, a) => d < .55 ? '#E8B81E' : fra(a * 2.6) < .3 ? '#3A3C42' : PRETO);
    for (const [x, c] of [[-5, '#E0453A'], [-2.8, '#3AD26A'], [-.6, '#E8B81E']]) G.caixa(x - .5, x + .5, 5, 5.8, 1.9, 2.9, c);
    G.caixa(3.4, 6.4, 5, 5.8, 1.8, 3.2, METAL2); G.caixa(4.4, 5.4, 5.8, 6.8, 2, 3, '#C23A34');
    /* o pacote de pilhas preso com fita do lado, e os fios */
    G.caixa(8.4, 11.4, -4, 3, .6, 8.4, (x, y, z) => Math.abs(z - 4.5) < 1 ? '#9AA0A8' : y > 1.4 ? '#C9A23A' : '#2E5C99', .6);
    G.caminho([[10, -4, 6], [10.6, -6, 9], [6, -5.6, 11], [4, -2, 10.8]], .45, '#C23A34'); G.caminho([[10, -4, 2], [11, -6.4, 3], [5, -5.8, 6]], .45, PRETO);
    for (let n = 0; n <= 60; n++){ const t = n / 60, a = t * 2 * PI * 5; G.bola(3.6 + t * 4, -1 + Math.sin(a) * 1.5, 11.4 + Math.cos(a) * 1.5, .36, .36, .36, '#B87A3A'); }
    G.caminho([[-8.4, -2, 8], [-11.4, -1, 5], [-11.2, 2, 1], [-8.4, 3, 2]], .5, '#17171A');
  });

  /* ---------------------------------------------------------------- a torreta inteira, parada, para o acervo */
  function inteira(chave, luz = '#35E06C'){
    const D = T[chave];
    const base = ComidaVoxel.quads('torre_base_' + chave), cab = ComidaVoxel.quads('torre_cab_' + chave);
    const sobe = D.giro / 100, [lx, ly, lz] = D.luz.map(v => v / 100);
    return {base, cabeca:cab.map(f => ({...f, v:f.v.map(p => [p[0], p[1] + sobe, p[2]])})), luz:[lx, sobe + lz, ly, .05, .03, .05, luz]};
  }
  return {FAC, IDS, TORRETAS:T, inteira};
})();
