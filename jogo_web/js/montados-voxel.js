/* OS MONTADOS em voxel fino: a fogueira, o gerador, a lâmpada e o alarme já instalados no chão, no tamanho real.
   Só o desenho; as regras ficam em energia.js. Mesmo escultor da comida (comida-voxel.js, carregar antes).
   Em centímetros (x = lado, y = frente, z = altura).
   O que muda com o estado (fogo, brasa, fumaça e luzes) não entra na peça: sai de Montados.vivos(), em cubinhos,
   e é o mesmo no jogo e no acervo. */
const Montados = (() => {
  if (typeof ComidaVoxel !== 'object') return null;
  const {modelo, tons, mancha, acaso, fra, palavra, metal} = ComidaVoxel.oficina;
  const METAL = '#B9BEC6', METAL2 = '#8E949C', METAL3 = '#DDE1E6', METAL4 = '#6C727A', BRANCO = '#F1F0EA', PRETO = '#1D1E21';
  const PI = Math.PI;
  const sorte = (n, s = 0) => acaso(n, s, 29);
  const ferrugem = (base, quanto = .2, t = 2.6) => (x, y, z) => { const m = mancha(x, y, z, t); return m < quanto * .45 ? '#6E3418' : m < quanto ? '#9A5224' : typeof base === 'function' ? base(x, y, z) : base; };

  /* ================================================================ A FOGUEIRA (cerca de 90 cm de roda) */
  modelo('posto_fogueira', 1.2, G => {
    /* a cama de cinza, com carvão miúdo */
    G.forma(-31, 31, -31, 31, 0, 2.6, (x, y, z) => {
      const d = Math.hypot(x, y); if (d > 29 + mancha(x, y, 0, 5) * 3 || z > 1.3 && (mancha(x, y, 0, 3.2) < .55 || d > 22)) return undefined;
      const m = mancha(x, y, z, 1.9);
      return m < .1 ? '#1C1A18' : m < .24 ? '#37332F' : d < 15 ? (m < .7 ? '#8E8A82' : '#B4B0A6') : m < .7 ? '#5C564E' : '#6E685E';
    });
    /* a roda de pedras, com a fuligem do lado de dentro */
    const TOM = [['#827E76', '#6E6A63', '#96928A'], ['#767068', '#635E57', '#8A847A'], ['#8C867A', '#787266', '#A09A8E']];
    for (let n = 0; n < 13; n++){
      const a = n / 13 * 2 * PI + .2, r = 36.4 + sorte(n) * 1.6, cx = Math.sin(a) * r, cy = Math.cos(a) * r;
      const base = tons(TOM[n % 3], 2.4, .6, .84);
      G.pedra(cx, cy, 5, 8.6 + sorte(n, 1) * 1.6, 8.2 + sorte(n, 2) * 1.6, 6 + sorte(n, 3) * 2.6, (x, y, z) => {
        const dentro = Math.hypot(x, y);
        if (dentro < r - 3.4) return mancha(x, y, z, 2) < .55 ? '#2A2622' : '#45403A';
        if (z > 7.4 && mancha(x, y, z, 2.8) < .13) return '#66704A';                    /* o limo em cima */
        return base(x, y, z);
      }, n + 5);
    }
    for (let n = 0; n < 9; n++){ const a = sorte(n, 4) * 2 * PI; G.pedra(Math.sin(a) * (30 + sorte(n, 5) * 14), Math.cos(a) * (30 + sorte(n, 5) * 14), 1.4, 2.6, 2.3, 1.8, '#6E6A63', n); }
    /* a lenha em cabana: casca por fora, carvão rachado onde o fogo pega */
    const casca = (x, y, z) => { const m = mancha(x, y, z, 2.4); return m < .22 ? '#3E2A1A' : m > .86 ? '#6E4E32' : '#54382A'; };
    const carvao = (g, s, x, y, z) => fra(s * 8 + Math.sin(g * 2) * .22) < .13 || fra(g * 1.3) < .08 ? (mancha(x, y, z, 2.6) < .18 ? '#77726A' : '#3E3A36') : mancha(x, y, z, 2.4) < .3 ? '#12100F' : '#211C19';
    const tora = (de, ate, r, queima) => G.tubo(de, ate, r, (s, d, g, x, y, z) => {
      if (s < .045 || s > .955) return s > queima ? '#26211D' : d < 1.3 ? '#8A6136' : fra(d / 1.9) < .34 ? '#B88A52' : '#D6AE74';
      if (s > queima) return carvao(g, s, x, y, z);
      if (s > queima - .09) return mancha(x, y, z, 1.6) < .5 ? '#2E1E12' : '#3A2A1E';
      return fra(g * 2.1 + Math.sin(s * 14) * .2) < .14 ? '#2E1E12' : casca(x, y, z);
    });
    for (let n = 0; n < 6; n++){
      const a = n / 6 * 2 * PI + .5, r = 27 + sorte(n, 6) * 2;
      tora([Math.sin(a) * r, Math.cos(a) * r, 4], [-Math.sin(a) * 3.4, -Math.cos(a) * 3.4, 20 + (n % 3) * 2.2], 3.1 + sorte(n, 7) * .6, .46 + sorte(n, 8) * .14);
    }
    tora([-24, 7, 4.4], [19, -9, 4.4], 3.9, .46);
    /* os gravetos no meio e a palha */
    for (let n = 0; n < 16; n++){ const a = sorte(n, 9) * 2 * PI, r = 5 + sorte(n, 10) * 13; G.linha([Math.sin(a) * r, Math.cos(a) * r, 2], [Math.sin(a + 2.4) * 4.4, Math.cos(a + 2.4) * 4.4, 6 + sorte(n, 11) * 9], .75, n % 3 === 0 ? '#221D19' : n % 2 ? '#8A6A42' : '#A8854E'); }
    for (let n = 0; n < 46; n++){ const a = sorte(n, 12) * 2 * PI, r = 14 + sorte(n, 13) * 13, x = Math.sin(a) * r, y = Math.cos(a) * r; G.fio([[x, y, 2], [x + (sorte(n, 14) - .5) * 9, y + (sorte(n, 15) - .5) * 9, 2.4 + sorte(n, 16) * 3]], ['#D9B85A', '#C49A3A', '#E8CC7A'][n % 3]); }
    /* as duas forquilhas, o pau atravessado e a latinha pendurada para ferver */
    const pau = (x, y, z) => mancha(x, y, z, 2) < .25 ? '#6E4A28' : '#8A6136';
    for (const s of [-1, 1]){
      G.tubo([s * 42.5, 0, 0], [s * 42, 0, 54], 2.1, pau);
      for (const f of [-1, 1]) G.linha([s * 42, 0, 52.5], [s * 42, f * 4.4, 61], 1.5, pau, .9);
      for (const [x, y] of [[s * 46, 3], [s * 45, -4.4]]) G.pedra(x - s * 2, y, 2.4, 4.2, 3.8, 3, '#6E6A63', 11);
    }
    G.tubo([-48, 0, 56], [48, 0, 56], 1.5, (s, d, a, x, y, z) => Math.abs(x) < 17 ? (mancha(x, y, z, 2.4) < .6 ? '#241E19' : '#3E3026') : s < .02 || s > .98 ? '#D6AE74' : pau(x, y, z));
    G.torno(9, 0, 40, 49.6, [[40, 4.6], [41.4, 5.6], [48.4, 5.6]], (x, y, z) => z > 47.4 || Math.abs(z - 43.6) < .7 ? '#5A5E64' : mancha(x, y, z, 1.9) < .62 ? '#26231F' : '#45413A');
    G.torno(9, 0, 49.6, 50.8, 6, METAL4, 1.4);
    G.caminho([[3.6, 0, 49], [5, 0, 53.4], [9, 0, 57.4], [13, 0, 53.4], [14.4, 0, 49]], .65, METAL2);
    G.linha([15, 0, 47], [18, 0, 49.4], 1.2, METAL4, .8);
  });

  /* ================================================================ O GERADOR (cerca de 90 x 55 x 68 cm) */
  modelo('posto_gerador', 1.2, G => {
    const ESC = '#26262A', VM = ferrugem(tons(['#C9302C', '#B82A26', '#D6403A'], 4.4, .8, .92), .07, 3.2), CANO = ferrugem('#33373D', .13, 2.4);
    /* os pés de borracha, os trilhos e a chapa do piso */
    for (const x of [-38, 38]) for (const y of [-22, 22]) G.caixa(x - 4, x + 4, y - 4, y + 4, 0, 4.4, (px, py, pz) => fra(pz / 2.2) < .3 ? '#2E3034' : '#141416', 1.4);
    for (const y of [-23, 23]) G.tubo([-42, y, 6], [42, y, 6], 2.4, (s, d, a, x, py, z) => CANO(x, py, z));
    G.caixa(-40, 40, -20, 20, 4, 7, (x, y, z) => (Math.floor((x + y) / 3.4) + Math.floor((x - y) / 3.4)) % 2 ? '#3A3E45' : '#2E3238', 2);
    /* a armação de cano, com as emendas e os punhos */
    const cano = (a, b, r = 2.2) => G.tubo(a, b, r, (s, d, g, x, y, z) => CANO(x, y, z));
    for (const x of [-42, 42]) for (const y of [-23, 23]){ cano([x, y, 4], [x, y, 66]); G.bola(x, y, 66, 2.5, 2.5, 2.5, '#4D5661'); G.bola(x, y, 6, 2.8, 2.8, 2.8, '#4D5661'); }
    for (const y of [-23, 23]) cano([-42, y, 66], [42, y, 66]);
    for (const x of [-42, 42]){ cano([x, -23, 66], [x, 23, 66]); cano([x, -23, 36], [x, 23, 36], 1.6); }
    for (const [de, ate] of [[-39, -24], [24, 39]]) G.tubo([de, 23, 66], [ate, 23, 66], 3.1, (s, d, a, x) => fra(x / 2.4) < .3 ? '#2E3034' : '#141416');
    for (const y of [-10, 10]) cano([-42, y, 37.4], [42, y, 37.4], 1.5);
    /* o motor: o cárter parafusado, o cilindro com aletas e o cabeçote */
    G.caixa(-36, -9, -16, 12, 7, 17, tons(['#4D5661', '#454D57', '#59636F'], 3), 3);
    for (const x of [-33, -22, -12]) for (const z of [9.4, 14.6]) G.tubo([x, 11, z], [x, 13.4, z], 1.3, (s, d) => d < .6 ? '#2E3034' : METAL);
    G.caixa(-31, -13, -13, 9, 17, 31, '#59616C', 2);
    for (let z = 18.4; z < 30; z += 3.4) G.caixa(-34, -10, -15.4, 11.4, z, z + 1.3, tons(['#8E949C', '#80868E', '#A2A8B0'], 3.4), 3.4);
    G.caixa(-31, -13, -13, 9, 31, 34.6, METAL4, 2.4);
    for (const x of [-28, -16]) for (const y of [-9, 5]) G.torno(x, y, 34.6, 35.8, 1.4, (px, py) => Math.abs(px - x) < .5 ? '#2E3034' : METAL);
    /* a vela com o cabo vermelho */
    G.tubo([-15, 9, 32.6], [-15, 14, 33], 1.7, (s) => s < .25 ? METAL : s < .75 ? BRANCO : METAL2);
    G.caminho([[-15, 14.4, 33], [-12, 17.4, 33], [-7, 15, 30], [2, 11, 33], [9, 12.4, 31]], .75, '#C23A34');
    /* o filtro de ar */
    G.caixa(-39, -31, -13, 1, 22, 34, (x, y, z) => fra(z / 2.6) < .36 && x < -36.6 ? '#33363C' : '#17181B', 2.4);
    G.torno(-35, -6, 34, 35.4, 2.2, METAL2);
    /* a partida de puxar: a tampa redonda, as fendas, a corda e a manopla */
    G.tubo([-23, 12, 18], [-23, 17.4, 18], 10, (s, d, a, x, y, z) => {
      if (s < .5) return d > 8.4 ? '#8E241E' : '#C9302C';
      if (d < 2) return METAL3; if (d < 3.6) return PRETO; if (d < 7.4) return fra(a * 1.9) < .36 && d > 4.4 ? '#0F1012' : '#3A3C42';
      return d < 8.4 ? METAL2 : VM(x, y, z);
    });
    G.fio([[-23, 18, 22], [-16, 19.4, 28], [-11, 19.4, 31]], '#E4D6B0');
    G.tubo([-13.6, 19.4, 31], [-7.6, 19.4, 31], 2, (s) => s < .14 || s > .86 ? '#3A3C42' : PRETO);
    /* o abafador com a proteção furada e o escapamento com fuligem */
    G.caminho([[-20, -13, 27], [-20, -19, 27], [-22, -19.4, 27]], 2.2, ferrugem('#6C7078', .5, 2));
    G.tubo([-35, -19, 27], [-11, -19, 27], 5.4, (s, d, a, x, y, z) => s < .07 || s > .93 ? '#4A4038' : d > 4 && (Math.floor(x / 2.4) + Math.floor(a * 3.4)) % 2 ? '#17181A' : ferrugem('#7A7E86', .42, 2.2)(x, y, z));
    G.caminho([[-35, -19, 27], [-38.4, -19, 29], [-38.4, -19, 45]], 2.2, ferrugem('#6C7078', .45, 2.2));
    G.tubo([-38.4, -19, 43.6], [-38.4, -19, 46.6], 2.9, (s, d) => d < 1.5 && s > .55 ? '#0C0B0A' : '#26231F');
    /* o alternador: as tampas parafusadas, as fendas com o cobre e os pés */
    G.tubo([8, -4, 19], [34, -4, 19], 11, (s, d, a, x, y, z) => {
      if (s < .12 || s > .88){ if (s < .02 || s > .98) return d < 2.4 ? METAL3 : d < 4 ? PRETO : fra(a * 1.27) < .1 && d > 7.6 ? METAL4 : METAL2; return Math.abs(d - 10.4) < .8 ? METAL4 : METAL; }
      if (s > .3 && s < .7 && fra(a * 2.9) < .3) return fra(x / 1.7) < .4 ? '#8A4A22' : '#C87A3A';
      return mancha(x, y, z, 3.4) < .8 ? '#8E949C' : '#80868E';
    });
    for (const x of [12, 30]) G.caixa(x - 2.4, x + 2.4, -14, 6, 7, 11, METAL4, 1);
    /* as polias e a correia */
    const polia = (x, z, r) => G.tubo([x, 12, z], [x, 15.4, z], r, (s, d) => d < 1.4 ? METAL3 : d < r * .45 ? METAL4 : d < r - 1.7 ? '#9AA0A8' : '#3A3C42');
    G.tubo([-9.4, 10, 12], [-3, 13, 12], 1.6, METAL); G.tubo([3, -4, 20], [9, -4, 20], 2.2, METAL); G.tubo([3, -4, 20], [3, 13, 20], 1.6, METAL);
    polia(-4, 12, 4); polia(3.4, 20, 6.4);
    for (const [a, b] of [[[-6.6, 14.4, 15.4], [-1.6, 14.4, 25.4]], [[-1.6, 14.4, 9.4], [8, 14.4, 15.6]]]) G.linha(a, b, 1, '#101113');
    /* o painel: o ponteiro, as duas tomadas, o disjuntor, o registro e o aro da luz */
    G.caixa(11, 38, 12, 19, 9, 34.6, (x, y, z) => z > 33 || z < 10.6 ? '#A8941E' : '#D8C23A', 1.4);
    G.caixa(12.6, 36.4, 19, 20.6, 10.8, 32.8, '#2E3034');
    for (const [x, z] of [[13.8, 12], [35.2, 12], [13.8, 31.6], [35.2, 31.6]]) G.tubo([x, 20, z], [x, 21.4, z], .85, METAL2);
    G.pintar(14.4, 24, 18, 22, 22.4, 31.8, (x, y, z) => { const d = Math.hypot(x - 18.8, z - 26.6); if (d > 4.4) return undefined; if (d > 3.4) return METAL3; const m = (x - 18.8) - (z - 25.4) * .75; return Math.abs(m) < .65 && z > 25 ? '#C23A34' : z > 28 && fra(x / 2.2) < .4 ? PRETO : '#E9E7DD'; });
    for (const z of [26.8, 17.8]){
      G.tubo([30.6, 20, z], [30.6, 21.8, z], 3.8, (s, d, a, x, y, pz) => { const dx = x - 30.6, dz = pz - z; if (s > .4 && ((Math.abs(Math.abs(dx) - 1.5) < .65 && Math.abs(dz) < .65) || (Math.abs(dx) < .65 && Math.abs(dz + 2) < .65))) return PRETO; return d > 3 ? METAL2 : BRANCO; });
    }
    G.caixa(16.4, 21.2, 20.6, 22, 13.4, 19.4, '#17181A'); G.caixa(17.6, 20, 22, 23.6, 16, 18.8, '#E0453A');
    G.tubo([25.4, 20, 14], [25.4, 22.6, 14], 2.2, (s, d, a) => fra(a * 1.9) < .34 ? '#3A3C42' : PRETO);
    G.tubo([25, 20, 31], [25, 21.2, 31], 2.6, (s, d) => d > 1.4 ? METAL : '#17181A');
    /* o tanque em cima, com as cintas, a tampa, o marcador e o nome pintado */
    G.tubo([-35, 0, 50], [35, 0, 50], 12.6, (s, d, a, x, y, z) => {
      if (s < .035 || s > .965) return d > 10.6 ? '#A82A22' : d < 2.4 ? '#8E241E' : '#B82A26';
      if (Math.abs(Math.abs(x) - 26) < 1.8) return d > 11 ? (fra(a * 2.2) < .08 ? METAL3 : ESC) : ESC;
      if (z > 57.4 && z < 59.6 && y > 0) return '#E0685E';
      return VM(x, y, z);
    });
    for (const x of [-26, 26]) for (const y of [-10, 10]) G.caixa(x - 2, x + 2, y - 2, y + 2, 37.4, 41.6, METAL4);
    G.texto(palavra('GERADOR', 'a'), '#FFF1D0', 56.4);
    G.torno(-19, 0, 61.4, 65, 4.4, (x, y, z) => fra(Math.atan2(x + 19, y) * 3) < .38 ? '#17181A' : '#3A3C42'); G.torno(-19, 0, 65, 66, 2.4, METAL2);
    G.torno(14, 0, 61.4, 63.6, 3.8, METAL); G.torno(14, 0, 63.6, 64.4, 3, (x, y) => Math.abs((x - 14) - y * .6) < .7 && y > -.4 ? '#C23A34' : '#E9E7DD');
    /* o bujão do óleo e os cabos no chão, com as garras */
    G.tubo([-34, 12, 9.4], [-37.4, 14, 9.4], 2, (s) => s > .6 ? '#E8B81E' : METAL4);
    for (const [cor, pts] of [['#C23A34', [[31, 21, 12], [31, 24, 6], [24, 26.6, 1.2], [10, 27, 1.2], [2, 25, 1.2]]], [PRETO, [[35, 21, 20], [38, 26, 9], [30, 28, 1.2], [18, 22.6, 1.2], [11, 28, 1.2]]]]) G.caminho(pts, 1.1, cor);
    for (const [x, y, cor] of [[2, 25, '#C23A34'], [11, 28, '#3A3C42']]) for (const s of [-1, 1]) G.linha([x, y, 1.4], [x - 5.4, y + s * .4, 1.4 + s * 1.2], 1, cor, .65);
  });

  /* ================================================================ A LÂMPADA NO POSTE (cerca de 2 m) */
  modelo('posto_lampada', 1.1, G => {
    /* a base: um balde cheio de concreto, com pedras segurando */
    G.torno(0, 0, 0, 17, [[0, 14], [17, 16.4]], (x, y, z) => z > 15.4 || z < 1.6 || Math.abs(z - 8) < .9 ? METAL2 : ferrugem('#3E5C86', .2, 3)(x, y, z));
    G.torno(0, 0, 15.4, 18, 14.6, tons(['#9C988E', '#8A867E', '#AEAA9F'], 2.6));
    for (const [x, y, rx, s] of [[8, 5, 4.4, 4], [-8, -5.4, 3.6, 7], [-5, 8.4, 3, 9]]) G.pedra(x, y, 18.6, rx, rx * .85, rx * .7, tons(['#827E76', '#96928A', '#6E6A63'], 2), s);
    G.caminho([[-15.6, 0, 15], [-12, 0, 24], [0, 0, 26.4]], .6, METAL4);
    /* o poste de cano, com a emenda, as voltas de fita e o fio enrolado */
    G.torno(0, 0, 17, 168, 3, (x, y, z) => { const a = Math.atan2(x, y); return a > -1.1 && a < -.5 ? METAL3 : ferrugem(METAL2, .12, 2.6)(x, y, z); });
    G.torno(0, 0, 92, 100, 4, (x, y, z) => z > 98.6 || z < 93.4 ? '#4D5661' : METAL4);
    for (const x of [-4.4, 4.4]) G.tubo([x * .7, 0, 96], [x * 1.25, 0, 96], 1.5, METAL3);
    for (const [z, c] of [[24, PRETO], [62, '#9AA0A8'], [140, PRETO]]) G.torno(0, 0, z, z + 6, 4, (x, y, pz) => fra(pz / 2.4 + Math.atan2(x, y) * .4) < .22 ? '#4A4D55' : c);
    for (let n = 0; n <= 560; n++){ const t = n / 560, a = t * 2 * PI * 8.5, z = 22 + t * 146; G.bola(Math.sin(a) * 4.2, Math.cos(a) * 4.2, z, .9, .9, .9, '#222226'); }
    /* o fio saindo da base até o plugue no chão */
    G.caminho([[0, 4.4, 22], [2, 16, 18], [6, 18.6, 1.2], [15, 15, 1.2], [19, 5, 1.2], [15.4, -4, 1.2]], 1.05, '#222226');
    G.caixa(10.4, 16.4, -9.4, -3.4, 0, 4.4, '#E9E7DD', 1.2); for (const x of [11.8, 15]) G.caixa(x - .55, x + .55, -12.4, -9.4, 1.6, 2.9, '#C9A23A');
    /* o interruptor na altura da mão */
    G.caixa(-4.4, 4.4, 2, 8.4, 108, 119, tons(['#4D5661', '#454D57', '#59636F'], 2.4), 1.2);
    G.caixa(-2, 2, 8.4, 10, 111, 116.4, '#E0453A', .5); G.caixa(-1, 1, 10, 11, 113.8, 115.6, '#FF8A7A');
    for (const z of [109.2, 117.8]) for (const x of [-3, 3]) G.tubo([x, 8, z], [x, 9.2, z], .7, METAL);
    /* a mão-francesa, o bocal e o aro de baixo da grade */
    G.torno(0, 0, 166, 174, [[166, 3.6], [171, 7], [174, 7.6]], ferrugem(METAL4, .16, 2));
    G.torno(0, 0, 174, 180.6, 5.4, (x, y, z) => fra(z / 2.2) < .34 ? '#3A3C42' : '#59616C');
    const aro = (z, r, esp = 1.1) => G.forma(-r - 2, r + 2, -r - 2, r + 2, z, z + 1.1, (x, y) => Math.abs(Math.hypot(x, y) - r) < esp ? '#3A3C42' : undefined);
    G.torno(0, 0, 174, 175.2, 11.4, '#3A3C42', 2.4);
    for (let n = 0; n < 8; n++){ const a = n * PI / 4 + PI / 8; G.caminho([[Math.sin(a) * 6.4, Math.cos(a) * 6.4, 173.6], [Math.sin(a) * 10.8, Math.cos(a) * 10.8, 175], [Math.sin(a) * 13, Math.cos(a) * 13, 186], [Math.sin(a) * 11, Math.cos(a) * 11, 197]], .75, '#3A3C42'); }
    aro(181, 12.4); aro(190.4, 12.6);
    /* o chapéu de chapa, com os parafusos, e o gancho */
    G.torno(0, 0, 196.4, 204.6, [[196.4, 18], [199, 14], [202.4, 9], [204.6, 4]], (x, y, z) => z < 197.6 ? '#C9C7BC' : ferrugem('#2E3034', .09, 2)(x, y, z));
    for (let n = 0; n < 4; n++){ const a = n * PI / 2 + PI / 4; G.bola(Math.sin(a) * 11, Math.cos(a) * 11, 201.4, 1.2, 1.2, 1, METAL); }
    G.torno(0, 0, 204.6, 207, 2.4, METAL2);
    G.caminho([[0, 0, 207], [2.4, 0, 209.4], [0, 0, 211.6], [-2.4, 0, 209.4], [-1, 0, 207.6]], .65, METAL2);
  });

  /* ================================================================ O ALARME COM SENSOR (cerca de 1,10 m, mais a antena) */
  modelo('posto_alarme', 1, G => {
    const CX = tons(['#4A4F57', '#42474F', '#525862'], 3);
    /* o pé: a chapa, os três apoios e os parafusos fincados */
    G.torno(0, 0, 0, 2.4, 11, tons(['#4D5661', '#454D57', '#59636F'], 3));
    for (let n = 0; n < 3; n++){
      const a = n / 3 * 2 * PI + PI, x = Math.sin(a) * 17, y = Math.cos(a) * 17;
      G.linha([0, 0, 14], [x, y, 1.4], 1.5, METAL4); G.torno(x, y, 0, 1.6, 3, '#3A3C42'); G.torno(x, y, 1.6, 3.4, 1.1, METAL3);
    }
    /* o poste, a luva e a fita */
    G.torno(0, 0, 2.4, 86, 3, (x, y, z) => { const a = Math.atan2(x, y); return a > -1.1 && a < -.5 ? METAL3 : ferrugem(METAL2, .1, 2.4)(x, y, z); });
    G.torno(0, 0, 13, 18, 4.2, '#4D5661');
    G.torno(0, 0, 58, 63, 3.8, (x, y, z) => fra(z / 2 + Math.atan2(x, y) * .4) < .22 ? '#4A4D55' : PRETO);
    /* a bateria ao pé, presa com a cinta, e os cabos subindo */
    G.caixa(4, 19, 3, 13, 0, 11, (x, y, z) => z > 9 ? '#17181A' : z < 1.4 ? '#1E3E66' : '#2E5C99', 1.4);
    G.pintar(10, 13, 2, 14, 0, 11, '#E8B81E');
    G.naFrente(['.a.....', 'aaa..aaa', '.a......'], {a:'#E9E7DD'}, 7.6, 7.4);
    for (const [x, c] of [[7, '#C23A34'], [16, '#3A3C42']]) G.torno(x, 8, 11, 13.4, 1.5, c);
    G.caminho([[7, 8, 13.4], [6, 9, 18], [2.4, 3.6, 24], [3.6, 1, 50], [3.6, .6, 74], [6, 2, 85]], .65, '#C23A34');
    G.caminho([[16, 8, 13.4], [12, 7, 22], [2, -3.6, 30], [-3.6, -1, 56], [-3.6, -.6, 78], [-6, -1, 85]], .65, '#17171A');
    /* a caixa: a base, o corpo com as listras de aviso e a tampa parafusada */
    G.caixa(-14, 14, -9.4, 9.4, 85, 87, '#26262A', 2);
    G.caixa(-13, 13, -8.4, 8.4, 87, 105, CX, 2.4);
    G.pintar(-15, 15, -11, 11, 87, 90.4, (x, y, z) => fra((x + y + z) / 4.6) < .5 ? '#E8B81E' : '#1D1E21');
    G.caixa(-14, 14, -9.4, 9.4, 105, 107, (x, y, z) => mancha(x, y, z, 2.6) < .8 ? '#33373D' : '#3E434A', 2.4);
    for (const x of [-11.4, 11.4]) for (const y of [-6.8, 6.8]) G.torno(x, y, 107, 108, 1.1, (px, py) => Math.abs(px - x) < .5 ? PRETO : METAL);
    /* a frente: a grade do som, o sensor, os botões e as luzinhas */
    G.pintar(-12, -1, 6.4, 10, 91.4, 103, (x, y, z) => { const d = Math.hypot(x + 6.4, z - 97); return d < 5.2 ? (d > 4.2 ? METAL2 : fra(z / 2) < .5 ? '#0F1012' : '#33363C') : undefined; });
    G.caixa(.6, 11.4, 8.4, 9.4, 95.4, 103.4, BRANCO, .5);
    G.bola(6, 9.2, 99.4, 4.2, 3, 3.4, (x, y, z) => y < 9.4 ? undefined : fra(x / 2) < .5 !== fra(z / 2) < .5 ? '#C9C7BC' : '#F8F7F0');
    for (const [x, c] of [[2.4, '#E0453A'], [6, '#2A2C30'], [9.6, '#2A2C30']]) G.tubo([x, 7.6, 92.8], [x, 10, 92.8], 1.4, (s, d) => d > .85 ? METAL : c);
    /* a corneta da sirene no lado e o fio de tropeço no carretel */
    G.tubo([-13, 0, 96], [-21.4, 0, 96], s => 2.4 + s * 3.4, (s, d, a, x, y, z) => s > .86 ? (d < 3 ? (d < 1.4 ? METAL4 : '#17181A') : '#E0453A') : fra(x / 2.4) < .3 ? '#A82A22' : '#C9302C');
    G.tubo([13, 0, 94], [17.4, 0, 94], 4.4, (s, d, a, x) => s > .78 ? (d < 1.5 ? METAL3 : METAL4) : d < 3.4 ? (fra(x / 1.3) < .45 ? '#A8A290' : '#D9D2B8') : METAL4);
    G.fio([[17, 0, 90], [19.4, 2, 62], [20, 3, 24], [23, 5, .5], [27, 6, .5]], '#D9D2B8');
    G.torno(27, 6, 0, 7, .9, METAL2); G.torno(27, 6, 7, 8.4, 1.7, '#E8B81E');
    /* a antena e o aro da luz de cima */
    G.torno(10.4, -3.4, 107, 110.4, 2, METAL4);
    G.torno(10.4, -3.4, 110.4, 135, .7, METAL3); G.bola(10.4, -3.4, 135.6, 1.7, 1.7, 1.7, '#E0453A');
    G.torno(-1, 0, 107, 108.6, 6.6, (x, y) => fra(Math.atan2(x + 1, y) * 2.2) < .3 ? METAL4 : METAL2);
  });

  /* ================================================================ O QUE SE MEXE E ACENDE
     Em metros, no lugar da peça: [x, altura de baixo, z, largura, altura, fundo, cor, brilha].
     est = {ligado:true|false, forte:0..1 (o tamanho do fogo), alerta:true (alarme disparado)} */
  const passo = .012, grudar = v => Math.round(v / passo) * passo;
  function chamas(est, t, saida){
    const forte = est.forte ?? 1;
    /* as brasas entre a lenha, piscando cada uma no seu tempo */
    for (let n = 0; n < 18; n++){
      const a = sorte(n, 20) * 2 * PI, r = .025 + sorte(n, 21) * .15, calor = Math.sin(t * (.35 + sorte(n, 22) * .5) + n * 2.1);
      const lado = .02 + sorte(n, 23) * .022;
      saida.push([Math.sin(a) * r, .018 + sorte(n, 24) * .03, Math.cos(a) * r, lado, .014 + (n % 3) * .005, lado * .86, calor > .5 ? '#FFB02E' : calor > -.35 ? '#F2641A' : '#A82E0C', 1]);
    }
    /* as línguas de fogo: blocos que afinam e sobem do vermelho ao amarelo claro */
    const LINGUAS = [[0, 0, .46, .13, 0], [.095, .05, .35, .098, 2.1], [-.095, -.04, .37, .104, 4.2], [.015, .115, .3, .082, 1.2], [-.075, .095, .26, .074, 3.3], [.095, -.09, .28, .078, 5.1], [-.025, -.125, .23, .066, .6]];
    const CORES = ['#C8341A', '#E8641A', '#F8941E', '#FFC62E', '#FFE878'];
    LINGUAS.forEach(([x, z, alto, lado, fase], n) => {
      const h = alto * (.4 + .6 * forte) * (.8 + .2 * Math.sin(t * 1.13 + fase) + .08 * Math.sin(t * 2.7 + fase * 2));
      let y = .07;
      for (let k = 0; k < 5; k++){
        const parte = h * [.3, .25, .2, .15, .12][k], l = lado * (.55 + .45 * forte) * [1, .83, .64, .46, .28][k];
        const puxa = k * .0075 * Math.sin(t * .92 + fase + k * .9), puxz = k * .006 * Math.cos(t * .74 + fase * 1.7 + k * .7);
        saida.push([x + grudar(puxa), y, z + grudar(puxz), l, parte + .006, l * .88, CORES[Math.min(4, k + (n === 0 ? 0 : k > 2 ? 0 : n % 2))], 1]);
        y += parte;
      }
    });
    /* as fagulhas subindo */
    for (let n = 0; n < 7; n++){
      const v = fra(t * (.045 + sorte(n, 25) * .035) + sorte(n, 26)), a = sorte(n, 27) * 2 * PI + v * 3, r = .03 + v * .11;
      const l = .014 * (1 - v) + .005;
      saida.push([Math.sin(a) * r, .2 + v * (.35 + .3 * forte), Math.cos(a) * r, l, l, l, v < .5 ? '#FFC62E' : '#F2641A', 1]);
    }
  }
  function vivos(tipo, est = {}, t = 0){
    const q = [];
    if (tipo === 'fogueira'){
      if (est.ligado) chamas(est, t, q);
    } else if (tipo === 'gerador'){
      /* a luz do painel e, ligado, a fumaça saindo do escapamento */
      q.push([.25, .298, .216, .024, .024, .018, est.ligado ? '#35E06C' : '#4A2A28', est.ligado ? 1 : 0]);
      if (est.ligado) for (let n = 0; n < 6; n++){
        const v = fra(t * .055 + n / 6), l = .022 + v * .05;
        q.push([-.384 + grudar(Math.sin(n * 2.4 + v * 5) * v * .05), .47 + v * .34, -.19 - grudar(v * .07), l * (1 - v * .45), l * (1 - v * .45), l * (1 - v * .45), v < .35 ? '#4A4A4E' : v < .68 ? '#6E6E72' : '#96969A', 0]);
      }
    } else if (tipo === 'lampada'){
      /* o vidro: três blocos que fazem o bulbo, e o miolo mais claro aceso */
      const on = est.ligado;
      q.push([0, 1.804, 0, .096, .03, .096, on ? '#FFE470' : '#8E8C7E', on ? 1 : 0]);
      q.push([0, 1.83, 0, .15, .092, .15, on ? '#FFF3B0' : '#B4B2A2', on ? 1 : 0]);
      q.push([0, 1.918, 0, .108, .036, .108, on ? '#FFE98E' : '#9C9A8C', on ? 1 : 0]);
      q.push([0, 1.846, 0, .158, .056, .08, on ? '#FFFBE0' : '#C4C2B4', on ? 1 : 0]);
      q.push([0, 1.846, 0, .08, .056, .162, on ? '#FFFBE0' : '#C4C2B4', on ? 1 : 0]);
    } else if (tipo === 'alarme'){
      const cor = !est.ligado ? '#6A2A26' : !est.alerta ? '#35E06C' : Math.sin(t * 2) > 0 ? '#FF3020' : '#5A1410', brilha = est.ligado ? 1 : 0;
      q.push([-.01, 1.084, 0, .096, .042, .096, cor, brilha]);
      q.push([-.01, 1.122, 0, .068, .024, .068, cor, brilha]);
      q.push([-.01, 1.142, 0, .03, .012, .03, est.ligado ? (est.alerta ? '#FFB4AA' : '#C4FFD8') : '#8E4A44', brilha]);
    }
    return q;
  }

  const TIPOS = ['fogueira', 'gerador', 'lampada', 'alarme'];
  return {tem:tipo => TIPOS.includes(tipo) && ComidaVoxel.tem('posto_' + tipo), quads:tipo => ComidaVoxel.quads('posto_' + tipo), vivos};
})();
