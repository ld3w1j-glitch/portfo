/* ARMAS DE PERTO EM VOXEL FINO. Cada uma é esculpida em cubinhos de menos de 1 cm (uma cor por cubinho, sem faces
   sobrepostas) e entregue pelo mesmo caminho de sempre, b(u0, u1, v0, v1, w0, w1, material): aparece sozinha na mão,
   na primeira pessoa, no chão, no coldre e no acervo. Só aparência.
   A forma antiga continua em ARMAS[id].base: é dela que saem as medidas (onde as mãos pegam e onde entram os enfeites).
   u = ao longo da arma (0 no meio da empunhadura), v = lado, w = para cima, em blocos.
   Carregado depois de modelo.js e antes de maos.js. */
const ArmaFina = (() => {
  const DU = .25, DV = .2, DW = .25;

  /* ================================================================ as cores. A família diz à pintura do criador o que é corpo */
  const TONS = {
    mad:['a_madeira', ['#A9784A', '#97693E', '#B98A59', '#7F5533', '#63412A', '#CFA46E']],
    mad2:['a_madeira2', ['#6E4A30', '#5E3E28', '#80593A', '#4C3121', '#382417', '#9A7048']],
    topo:['a_gasto', ['#C9A06C', '#B38A58', '#DDB880', '#8E6A42']],
    fer:['a_ferro', ['#555C65', '#484E56', '#666E78', '#393E45', '#7E8791', '#2C3036']],
    aco:['a_aco', ['#C3C9D1', '#A7AEB7', '#E1E6EC', '#8A919B', '#F5F7FA', '#6C737D']],
    oxi:['a_ferrugem', ['#8F4A2A', '#A65C2D', '#733A21', '#BE763B', '#55291A', '#C99055']],
    cou:['a_couro', ['#6A4528', '#59381F', '#7D5431', '#3F2817', '#A37E54', '#2E1D10']],
    pre:['a_preto', ['#26272B', '#303237', '#1B1C1F', '#43464D', '#111214', '#555962']],
    fit:['a_fita', ['#C7C2AF', '#B2AD99', '#DAD6C5', '#928D7A', '#6F6B5C', '#E9E6D8']],
    cor:['a_corda', ['#C0A26C', '#A68955', '#D8BC85', '#87703F', '#6A5630', '#E7D2A2']],
    ver:['a_vermelho', ['#B23229', '#9A2A22', '#C74839', '#7C201A', '#5C1712', '#D9604C']],
    ama:['a_amarelo', ['#DCAF2D', '#C29821', '#EFC847', '#A07D17', '#76590F', '#F7DB73']],
    bra:['a_branco', ['#E7E5DB', '#D2CFC3', '#F5F4EE', '#B0AD9F']],
    pan:['a_pano', ['#8E3B33', '#732F29', '#A64C41', '#55211C']],
    lat:['a_latao', ['#C7A048', '#A68338', '#E2BE62', '#7F6329', '#F0D68A']],
    lon:['a_lona', ['#5F6B45', '#4E5938', '#748255', '#3A432A']],
    vio:['a_violao', ['#B5713A', '#9C5E2D', '#CC884B', '#774621', '#55301A']],
    tam:['a_violao_tampo', ['#D8A45C', '#C6914C', '#E7B772', '#A8773A']],
    pol:['a_polimero', ['#33363B', '#282A2E', '#42464C', '#1D1F22']],
    caq:['a_caqui', ['#998963', '#847550', '#ACA07A', '#665A3D']],
    tab:['a_tabua', ['#B8905C', '#A67F4E', '#CBA46E', '#8C6A40', '#6C5031', '#DDBB87']],
    bor:['a_borracha', ['#2D2E31', '#3A3C40', '#222326', '#52555B', '#18191B']],
    lar:['a_laranja', ['#D9641E', '#BE5417', '#EE7F37', '#963F10']],
    cin:['a_cinta', ['#2C5C8F', '#254F7C', '#3B72AA', '#183553']],
    len:['a_lente', ['#4FB3D9', '#2F7FA3', '#8FD6EF', '#E8FAFF', '#1C4F68']],
    pedra:['a_pedra', ['#858A90', '#6E737A', '#9CA1A7', '#585C62']],
    vid:['a_vidro', ['#9ED3C4', '#7BBFB0', '#C4EBE0', '#5E9E90', '#E8FAF5']],
    tel:['a_tela', ['#3A6EA8', '#2F5E92', '#5A8CC4', '#1E3D63', '#BFE0FF']],
    vrd:['a_verde_luz', ['#7DF59A', '#4FC96E', '#A8FFC0', '#2E6A47']],
    ros:['a_rosa', ['#D9728E', '#C05A77', '#E996AC', '#8F3E55']],
    rox:['a_roxo', ['#7A55B8', '#66469E', '#9877D0', '#3E2A62']],
    esc:['a_aco_escuro', ['#2E3137', '#262930', '#3B3F47', '#1D1F24', '#16171B', '#555B65']],
    mil:['a_verde_mil', ['#4E573C', '#434B33', '#5D6848', '#333A27', '#272D1E', '#77835C']],
    are:['a_caqui', ['#B59F74', '#A18C62', '#C8B48A', '#84714D', '#655639', '#DAC9A0']],
    noz:['a_nogueira', ['#7A4B2A', '#6A3F22', '#8C5A34', '#573318', '#402410', '#A8744A']],
    cza:['a_aco_escuro', ['#7D848C', '#6C737B', '#929AA2', '#555B62', '#40454B', '#B4BBC2']],
  };
  if (!ARMA_CORES.a_pedra) ARMA_CORES.a_pedra = '#858A90';
  const NOMES = [null], INDICE = {}, FAMILIA = {};
  const C = {};                                     /* C.mad[0] é o número da cor na grade */
  for (const [familia, [mae, tons]] of Object.entries(TONS)){
    C[familia] = tons.map((hex, i) => {
      const nome = 'fx_' + familia + i;
      ARMA_CORES[nome] = hex; FAMILIA[nome] = mae; if (typeof LISOS === 'object') LISOS.add(nome);
      INDICE[nome] = NOMES.push(nome) - 1; return INDICE[nome];
    });
  }

  const dado = (i, j = 0, k = 0) => { let h = Math.imul(i | 0, 374761393) ^ Math.imul(j | 0, 668265263) ^ Math.imul(k | 0, 1274126177); h = Math.imul(h ^ (h >>> 13), 1103515245); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const mancha3 = (u, v, w, t) => dado(Math.floor(u / t + 91), Math.floor(v / t + 37), Math.floor(w / t + 53));
  const fra = x => x - Math.floor(x);
  const entre = (x, a, b) => x >= a && x <= b;
  const interp = (pts, x) => { if (x <= pts[0][0]) return pts[0][1]; for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]){ const [a, b] = pts[i - 1], [c, d] = pts[i]; return b + (d - b) * (x - a) / (c - a); } return pts[pts.length - 1][1]; };

  /* ================================================================ a grade */
  function grade(u0, u1, v0, v1, w0, w1, res = [DU, DV, DW]){
    const o = [u0, v0, w0], t = res, n = [Math.ceil((u1 - u0) / t[0]), Math.ceil((v1 - v0) / t[1]), Math.ceil((w1 - w0) / t[2])];
    const d = new Uint8Array(n[0] * n[1] * n[2]);
    const faixa = (e, a, b) => { let i = Math.ceil((a - o[e]) / t[e] - .5 - 1e-6), j = Math.floor((b - o[e]) / t[e] - .5 - 1e-6); if (j < i) i = j = Math.floor(((a + b) / 2 - o[e]) / t[e]); return [Math.max(0, i), Math.min(n[e] - 1, j)]; };
    /* f(u, v, w, atual) devolve: número = pinta; 0 = tira; undefined = não mexe */
    function cada(a0, a1, b0, b1, c0, c1, f, soCheios){
      const [i0, i1] = faixa(0, a0, a1), [j0, j1] = faixa(1, b0, b1), [k0, k1] = faixa(2, c0, c1);
      for (let k = k0; k <= k1; k++) for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++){
        const x = (k * n[1] + j) * n[0] + i; if (soCheios && !d[x]) continue;
        const r = f(o[0] + (i + .5) * t[0], o[1] + (j + .5) * t[1], o[2] + (k + .5) * t[2], d[x]);
        if (r !== undefined && r !== null) d[x] = r;
      }
    }
    const cor = c => typeof c === 'function' ? c : () => c;
    const G = {
      por:(a, b, c, d_, e, f, k) => cada(a, b, c, d_, e, f, cor(k)),
      tirar:(a, b, c, d_, e, f) => cada(a, b, c, d_, e, f, () => 0),
      pintar:(a, b, c, d_, e, f, k) => cada(a, b, c, d_, e, f, cor(k), true),
      forma:(a, b, c, d_, e, f, fn) => cada(a, b, c, d_, e, f, fn),
      /* um cordão grosso entre dois pontos [u, v, w]; r1 afina a ponta */
      linha(a, b, r, k, r1 = r){
        r = Math.max(r, .19); r1 = Math.max(r1, .15);
        const D = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L2 = D[0] * D[0] + D[1] * D[1] + D[2] * D[2] || 1, m = Math.max(r, r1), pinta = cor(k);
        cada(Math.min(a[0], b[0]) - m, Math.max(a[0], b[0]) + m, Math.min(a[1], b[1]) - m, Math.max(a[1], b[1]) + m, Math.min(a[2], b[2]) - m, Math.max(a[2], b[2]) + m, (u, v, w, atual) => {
          const s = Math.max(0, Math.min(1, ((u - a[0]) * D[0] + (v - a[1]) * D[1] + (w - a[2]) * D[2]) / L2));
          return Math.hypot(u - a[0] - D[0] * s, v - a[1] - D[1] * s, w - a[2] - D[2] * s) <= r + (r1 - r) * s ? pinta(u, v, w, atual) : undefined;
        });
      },
      fio(pts, k){
        const pinta = cor(k);
        for (let i = 0; i + 1 < pts.length; i++){
          const [a, b] = [pts[i], pts[i + 1]], q = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / .1) || 1;
          for (let s = 0; s <= q; s++){ const u = a[0] + (b[0] - a[0]) * s / q, v = a[1] + (b[1] - a[1]) * s / q, w = a[2] + (b[2] - a[2]) * s / q; cada(u, u, v, v, w, w, pinta); }
        }
      },
      caminho(pts, r, k, r1 = r){ for (let i = 0; i + 1 < pts.length; i++) G.linha(pts[i], pts[i + 1], r + (r1 - r) * i / (pts.length - 1), k, r + (r1 - r) * (i + 1) / (pts.length - 1)); },
      /* um sólido redondo ao longo de u: rv(u) e rw(u) = meias medidas; cw(u) = altura do meio. quina > 2 achata os lados */
      torno(a, b, rv, rw, k, cw = 0, quina = 2.3){
        const V = typeof rv === 'function' ? rv : () => rv, W = typeof rw === 'function' ? rw : () => rw, M = typeof cw === 'function' ? cw : () => cw, pinta = cor(k);
        let largo = 0, baixo = 1e9, alto = -1e9;
        for (let i = 0; i <= 48; i++){ const u = a + (b - a) * i / 48, m = M(u), h = W(u); largo = Math.max(largo, V(u)); baixo = Math.min(baixo, m - h); alto = Math.max(alto, m + h); }
        cada(a, b, -largo - .15, largo + .15, baixo - .25, alto + .25, (u, v, w, atual) => { if (u < a || u > b) return undefined; const x = Math.abs(v) / V(u), y = Math.abs(w - M(u)) / W(u); return x ** quina + y ** quina <= 1 ? pinta(u, v, w, atual) : undefined; });
      },
      /* uma chapa recortada no plano u-w. meia(u, w, borda) = meia espessura; k(u, v, w, borda) = cor. borda = distância até o contorno */
      chapa(pts, meia, k){
        const us = pts.map(p => p[0]), ws = pts.map(p => p[1]), M = typeof meia === 'function' ? meia : () => meia, pinta = cor(k);
        const dentro = (u, w) => { let c = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++){ const [a, b] = pts[i], [x, y] = pts[j]; if (b > w !== y > w && u < (x - a) * (w - b) / (y - b) + a) c = !c; } return c; };
        const aborda = (u, w) => { let m = 1e9; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++){ const [a, b] = pts[i], [x, y] = pts[j], dx = x - a, dy = y - b, s = Math.max(0, Math.min(1, ((u - a) * dx + (w - b) * dy) / (dx * dx + dy * dy || 1))); m = Math.min(m, Math.hypot(u - a - dx * s, w - b - dy * s)); } return m; };
        const memo = new Map();
        cada(Math.min(...us), Math.max(...us), -3, 3, Math.min(...ws), Math.max(...ws), (u, v, w, atual) => {
          const chave = u * 1000 + w; let b = memo.get(chave); if (b === undefined){ b = dentro(u, w) ? aborda(u, w) : -1; memo.set(chave, b); }
          return b >= 0 && Math.abs(v) <= Math.max(.11, M(u, w, b)) + 1e-6 ? pinta(u, v, w, b, atual) : undefined;
        });
      },
      /* mancha de borda irregular na superfície (lado do plano u-w) */
      mancha(u, w, raio, k, k2, v0 = -4, v1 = 4){
        cada(u - raio * 1.5, u + raio * 1.5, v0, v1, w - raio, w + raio, (a, b, c) => { const q = Math.hypot((a - u) / 1.35, c - w) / (raio * .8) + mancha3(a, 0, c, .3) * .95; return q < .85 ? k : q < 1.3 && dado(Math.floor(a / .25), 7, Math.floor(c / .25)) < .4 ? (k2 || k) : undefined; }, true);
      },
      /* só os cubinhos à mostra para fora na direção dada ficam com a cor nova */
      cheio:(u, v, w) => { const i = Math.floor((u - o[0]) / t[0]), j = Math.floor((v - o[1]) / t[1]), k = Math.floor((w - o[2]) / t[2]); return i >= 0 && j >= 0 && k >= 0 && i < n[0] && j < n[1] && k < n[2] && !!d[(k * n[1] + j) * n[0] + i]; },
      /* junta os cubinhos em caixas. Os de dentro, que ninguém vê, entram em qualquer caixa */
      caixas(corte, maisComprida = 1e9){
        const cortes = new Set([].concat(corte ?? []).map(c => Math.round((c - o[2]) / t[2])));
        const [nu, nv, nw] = n, passo = [1, nu, nu * nv], total = d.length, livre = new Uint8Array(total);
        const dentro = new Uint8Array(total);
        for (let k = 1; k < nw - 1; k++) for (let j = 1; j < nv - 1; j++) for (let i = 1; i < nu - 1; i++){ const x = (k * nv + j) * nu + i; if (d[x] && d[x - 1] && d[x + 1] && d[x - passo[1]] && d[x + passo[1]] && d[x - passo[2]] && d[x + passo[2]]) dentro[x] = 1; }
        for (let x = 0; x < total; x++) livre[x] = d[x] ? 1 : 0;
        const saida = [];
        const serve = (x, c) => livre[x] && (dentro[x] || d[x] === c);
        for (let k = 0; k < nw; k++) for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++){
          const x = (k * nv + j) * nu + i; if (!livre[x] || dentro[x]) continue;
          const c = d[x];
          let lu = 1; while (i + lu < nu && lu < maisComprida && serve(x + lu, c)) lu++;
          let lv = 1; fv: for (; j + lv < nv; lv++) for (let a = 0; a < lu; a++) if (!serve(x + lv * nu + a, c)) break fv;
          let lw = 1; fw: for (; k + lw < nw && !cortes.has(k + lw); lw++) for (let b = 0; b < lv; b++) for (let a = 0; a < lu; a++) if (!serve(x + lw * passo[2] + b * nu + a, c)) break fw;
          for (let e = 0; e < lw; e++) for (let b = 0; b < lv; b++) livre.fill(0, x + e * passo[2] + b * nu, x + e * passo[2] + b * nu + lu);
          const q = v => Math.round(v * 1000) / 1000;
          saida.push([q(o[0] + i * t[0]), q(o[0] + (i + lu) * t[0]), q(o[1] + j * t[1]), q(o[1] + (j + lv) * t[1]), q(o[2] + k * t[2]), q(o[2] + (k + lw) * t[2]), NOMES[c]]);
        }
        return saida;
      },
    };
    return G;
  }

  /* ================================================================ os materiais */
  /* madeira: veios compridos que ondulam, fibras escuras e um brilho aqui e ali */
  const madeira = (f = 'mad', cw = 0) => (u, v, w) => {
    const T = C[f], ang = Math.atan2(v, w - cw), onda = Math.sin(u * .34 + ang * 1.3) * .55;
    const veio = fra((w - cw) * .9 + v * 1.55 + onda + Math.sin(u * .11) * .8);
    if (veio < .1) return T[3];
    if (veio < .17) return T[4];
    const m = dado(Math.floor(u / 2.3 + ang), Math.floor((ang + 4) * 3.1));
    return m < .18 ? T[1] : m < .3 ? T[2] : dado(Math.floor(u / .5), Math.floor(w / .25), Math.floor(v / .2)) < .035 ? T[5] : T[0];
  };
  /* o topo cortado: os anéis */
  const anelDeToco = cw => (u, v, w) => { const r = Math.hypot(v, w - cw); return fra(r / .34) < .3 ? C.topo[1] : r < .16 ? C.topo[3] : C.topo[0]; };
  /* couro enrolado em espiral: a sombra da volta, o friso claro e a costura */
  const couroEnrolado = (passo = 1.15, f = 'cou') => (u, v, w) => {
    const T = C[f], a = Math.atan2(v, w) / (Math.PI * 2), x = fra(u / passo + a);
    if (x < .17) return T[3];
    if (x < .3) return T[2];
    if (entre(x, .62, .74) && Math.floor((a + 1) * 14) % 2) return T[4];
    return mancha3(u, v, w, .55) < .3 ? T[1] : T[0];
  };
  /* fita: voltas mais largas, com a beirada, rugas e sujeira */
  const fitaEnrolada = (passo = 1.35, f = 'fit') => (u, v, w) => {
    const T = C[f], a = Math.atan2(v, w) / (Math.PI * 2), x = fra(u / passo + a * 1.0);
    if (x < .09) return T[4] ?? T[T.length - 1];
    if (x < .18) return T[2];
    const m = mancha3(u * 1.7, v, w, .5);
    return m < .1 ? T[3] : m < .3 ? T[1] : T[0];
  };
  /* corda torcida */
  const corda = (u, v, w) => { const a = Math.atan2(v, w); const x = fra(u * 1.7 + a * .9); return x < .24 ? C.cor[3] : x < .5 ? C.cor[1] : x < .82 ? C.cor[0] : C.cor[2]; };
  /* metais: manchas leves, com pontinhos claros e escuros */
  const metal = (f = 'fer') => (u, v, w) => { const T = C[f], m = mancha3(u, v, w, .62), p = dado(Math.floor(u / .25), Math.floor(v / .2), Math.floor(w / .25)); return p < .018 ? T[4] : p > .982 ? T[3] : m < .62 ? T[0] : m < .82 ? T[1] : T[2]; };
  /* tinta sobre metal: lascada, mostrando o ferro por baixo */
  const tinta = (f, lasca = .07, fundo = 'fer') => (u, v, w) => { const T = C[f], l = mancha3(u * 1.3, v, w, .34); if (l < lasca * .55) return C[fundo][0]; if (l < lasca) return T[4] ?? T[3]; const m = mancha3(u, v, w, .75); return m < .64 ? T[0] : m < .83 ? T[1] : T[2]; };
  const liso = (f, i = 0) => () => C[f][i];

  /* ================================================================ as peças que se repetem */
  /* um enrolado um pouco mais grosso que o cabo, com a ponta solta */
  function enrolar(G, a, b, r, pinta, extra = .17){
    G.torno(a, b, r + extra, r + extra, pinta, 0, 2.2);
    G.torno(a - .12, a + .16, r + extra + .08, r + extra + .08, (u, v, w) => pinta(a, v, w), 0, 2.2);
    G.torno(b - .16, b + .12, r + extra + .08, r + extra + .08, (u, v, w) => pinta(b, v, w), 0, 2.2);
  }
  /* amarração de corda: anéis lado a lado */
  function amarrar(G, a, b, r, esp = .2, cw = 0){
    for (let u = a; u < b - .05; u += .46) G.torno(u, u + .4, r + esp - (Math.round(u * 2) % 3 === 0 ? .04 : 0), r + esp, corda, cw, 2.2);
  }
  /* um nó com duas pontas caindo, do lado de fora */
  function no(G, u, v, w, lado = -1, comp = 2.6){
    G.linha([u, v, w], [u + .45, v + lado * .3, w - .1], .34, corda);
    for (const [du, dw] of [[.35, -comp], [-.55, -comp * .72]]){
      G.caminho([[u + .2, v + lado * .25, w - .2], [u + .2 + du * .4, v + lado * .35, w - comp * .35], [u + .2 + du, v + lado * .3, w + dw]], .15, corda, .13);
      G.linha([u + .2 + du, v + lado * .3, w + dw], [u + .2 + du * 1.1, v + lado * .3, w + dw - .45], .22, (a) => C.cor[a % .5 < .25 ? 5 : 3], .08);
    }
  }
  /* parafuso ou rebite dos dois lados de uma peça de meia largura v */
  function rebite(G, u, w, v, r = .34, f = 'aco', fenda = true){
    for (const s of [-1, 1]){
      G.linha([u, s * (v - .05), w], [u, s * (v + .16), w], r, liso(f, 1), r * .82);
      G.linha([u, s * (v + .14), w], [u, s * (v + .24), w], r * .55, liso(f, 2), r * .4);
      if (fenda) G.pintar(u - r * .7, u + r * .7, ...[s * (v + .06), s * (v + .34)].sort((a, b) => a - b), w - .1, w + .1, C.fer[5]);
    }
  }
  /* um prego atravessado: a haste, a ponta clara e a ferrugem onde entra na madeira */
  function prego(G, u, de, ate, torto = 0){
    const meio = [u + torto * .5, (de[0] + ate[0]) / 2, (de[1] + ate[1]) / 2], fim = [u + torto, ate[0], ate[1]];
    G.caminho([[u, de[0], de[1]], meio, fim], .2, (a, v, w) => mancha3(a, v, w, .4) < .24 ? C.oxi[2] : C.fer[4], .17);
    const dv = ate[0] - de[0], dw = ate[1] - de[1], t = Math.hypot(dv, dw) || 1;
    G.linha(fim, [fim[0] + torto * .15, fim[1] + dv / t * .55, fim[2] + dw / t * .55], .15, liso('aco', 2), .06);
    G.linha([u, de[0], de[1]], [u, de[0] + dv / t * .22, de[1] + dw / t * .22], .3, liso('oxi', 0));
  }
  /* um elo oval de corrente. plano 'w' = deitado em u-w; 'v' = em pé, em u-v */
  function elo(G, u, w, plano, comp = 1.9, larg = 1.55, r = .22, pinta = metal('fer')){
    const pts = [];
    for (let i = 0; i <= 16; i++){ const a = i / 16 * Math.PI * 2, x = Math.cos(a), y = Math.sin(a), px = u + Math.sign(x) * Math.abs(x) ** .65 * comp / 2, py = Math.sign(y) * Math.abs(y) ** .8 * larg / 2; pts.push(plano === 'w' ? [px, 0, w + py] : [px, py, w]); }
    G.caminho(pts, r, pinta);
    G.pintar(u - comp * .3, u + comp * .3, plano === 'w' ? -.1 : larg / 2 - .2, plano === 'w' ? .45 : larg / 2 + .4, plano === 'w' ? w + larg / 2 - .12 : w - .08, plano === 'w' ? w + larg / 2 + .4 : w + .4, C.fer[4]);
  }
  /* riscos claros e finos na superfície */
  function riscos(G, lista, k = C.aco[2], v0 = -4, v1 = 4){
    for (const [u, w, du, dw] of lista){ const q = Math.ceil(Math.hypot(du, dw) / .2); for (let i = 0; i <= q; i++) G.pintar(u + du * i / q - .1, u + du * i / q + .1, v0, v1, w + dw * i / q - .1, w + dw * i / q + .1, k); }
  }
  /* a lâmina: fina no gume, grossa nas costas. gume(u, w, borda) = true onde o contorno é o lado que corta */
  function lamina(G, pts, esp, corpo, gume, larguraDoFio = .62){
    G.chapa(pts, (u, w, b) => gume(u, w) ? Math.min(esp, .08 + b * .2) : Math.min(esp, .13 + b * .45), (u, v, w, b) => {
      if (gume(u, w)){
        if (b < larguraDoFio * .42) return C.aco[4];
        if (b < larguraDoFio) return mancha3(u, 0, w, .5) < .7 ? C.aco[0] : C.aco[2];
        if (b < larguraDoFio + .2) return C.fer[3];
      }
      return corpo(u, v, w, b);
    });
  }
  /* o cordão de pulso com a conta na ponta */
  function cordao(G, u, w, pinta, comp = 2.8, v = -.1){
    G.caminho([[u, v, w], [u - .9, v - .15, w - comp * .35], [u - 1.25, v - .1, w - comp * .8], [u - .55, v, w - comp], [u + .15, v + .1, w - comp * .55], [u + .35, v + .1, w - .1]], .17, pinta);
    G.linha([u - .75, v, w - comp - .05], [u - .45, v, w - comp - .05], .34, liso('lat', 0));
  }

  /* ================================================================ AS ARMAS: [limites da grade, escultura] */
  /* ---- o taco: o corpo de madeira que dois deles usam */
  const PERFIL_DO_TACO = [[-4.9, .55], [-4.6, .98], [-3.95, 1.0], [-3.55, .58], [3.6, .6], [6, .72], [9, .9], [11.4, 1.08], [13.5, 1.24], [16, 1.4], [20.4, 1.42], [21.4, 1.28], [22, .75]];
  function taco(G){
    const r = u => interp(PERFIL_DO_TACO, u), M = madeira('mad');
    G.torno(-4.9, 22, r, r, (u, v, w) => u < -3.75 || u > 21.7 ? (u > 21.7 ? anelDeToco(0)(u, v, w) : madeira('mad2')(u, v, w)) : M(u, v, w));
    /* o anel torneado antes da ponta, os amassados de uso e as farpas */
    G.torno(20.9, 21.15, u => r(u) - .12, u => r(u) - .12, liso('mad', 4));
    G.torno(20.9, 21.15, u => r(u) + .01, u => r(u) + .01, liso('mad', 4));
    for (const [u, w, a] of [[15.4, 1.0, .45], [17.9, -.9, .55], [19.6, .5, .38], [12.6, -.6, .4], [10.2, .55, .3], [18.8, 1.15, .3]]) G.mancha(u, w, a, C.mad[4], C.mad[3]);
    riscos(G, [[14.4, -.3, 2.2, .35], [17.2, .75, 1.7, -.2], [8.1, -.2, 1.4, .18], [19, -.45, 1.5, -.3], [11.4, .35, 1.6, .22]], C.mad[5]);
    G.linha([16.9, -1.34, .15], [18.3, -1.28, -.05], .11, liso('mad', 4), .05);
    enrolar(G, -3.5, 3.9, .6, fitaEnrolada(1.05, 'pre'));
    G.caminho([[-3.4, -.78, .1], [-3.75, -.86, -.9], [-3.45, -.9, -1.9], [-3.8, -.86, -2.6]], .15, liso('pre', 1), .09);
    cordao(G, -4.75, -.85, corda, 2.9, -.7);
  }

  /* ---- a chave de roda: os soquetes nas quatro pontas */
  function soquete(G, eixo, de, ate, centro){
    const comp = Math.abs(ate - de), s = Math.sign(ate - de);
    const ponto = (t, a, b) => eixo === 'u' ? [de + s * t, a, b] : [centro + a, b, de + s * t];
    const faz = (t0, t1, raio, pinta) => G.linha(ponto(t0, 0, 0), ponto(t1, 0, 0), raio, pinta);
    faz(0, comp - .1, .72, metal('fer')); faz(.28, .62, .82, liso('aco', 3)); faz(comp - .55, comp - .1, .8, liso('aco', 1)); faz(.95, 1.1, .66, liso('fer', 5));
    const fim = [ponto(comp - .55, 0, 0), ponto(comp + .6, 0, 0)];
    G.forma(Math.min(fim[0][0], fim[1][0]) - .38, Math.max(fim[0][0], fim[1][0]) + .38, Math.min(fim[0][1], fim[1][1]) - .38, Math.max(fim[0][1], fim[1][1]) + .38, Math.min(fim[0][2], fim[1][2]) - .38, Math.max(fim[0][2], fim[1][2]) + .38, (u, v, w) => {
      const radial = eixo === 'u' ? Math.hypot(v, w) : Math.hypot(u - centro, v), ao = ((eixo === 'u' ? u : w) - de) * s;
      return radial < .38 && ao > comp - .5 ? 0 : undefined;
    });
    G.pintar(eixo === 'u' ? ponto(comp - .6, 0, 0)[0] - .2 : centro - .38, eixo === 'u' ? ponto(comp - .6, 0, 0)[0] + .2 : centro + .38, -.38, .38, eixo === 'u' ? -.38 : de + s * (comp - .6) - .2, eixo === 'u' ? .38 : de + s * (comp - .6) + .2, C.pre[4]);
  }

  const ARTE = {
    taco_pregos:[[-7.2, 22.6, -3.6, 3.6, -4.6, 3.6], G => {
      taco(G);
      for (const [u, dv, dw, torto] of [[14.4, 1, 0, .1], [15.8, -1, 0, -.15], [16.6, 0, 1, .22], [18, 0, -1, -.1], [18.8, 1, 0, -.25], [19.8, -1, 0, .12], [15.1, 0, 1, -.12], [20.2, 0, -1, .2], [17.3, 1, 1, .15], [19.1, -1, 1, -.2]]){
        const k = dv && dw ? .72 : 1;
        prego(G, u, [dv * 1.2 * k, dw * 1.2 * k], [dv * 2.9 * k, dw * 2.9 * k], torto);
      }
      /* dois pregos entortados a martelo */
      G.caminho([[14.9, -1.2, -.35], [15.1, -2.0, -.5], [15.75, -2.05, -.75]], .18, liso('fer', 1));
      G.caminho([[19.4, .2, 1.3], [19.5, .35, 2.05], [18.95, .5, 2.2]], .18, liso('oxi', 1));
      enrolar(G, 12.15, 13.45, 1.2, fitaEnrolada(.52, 'fit'), .12);
      G.mancha(12.9, -.5, .5, C.fit[3], C.fit[1]);
      G.mancha(18.6, .1, .55, C.oxi[4], C.mad[4]);
    }],
    taco_arame:[[-7.2, 22.6, -3.2, 3.2, -4.6, 3.2], G => {
      taco(G);
      /* o arame farpado em duas voltas cruzadas, com as farpas de quatro pontas */
      const volta = (fase, de, ate, passo) => { const pts = []; for (let u = de; u <= ate; u += .22){ const a = (u - de) / passo * Math.PI * 2 + fase, r = interp(PERFIL_DO_TACO, u) + .16; pts.push([u, Math.sin(a) * r, Math.cos(a) * r]); } G.caminho(pts, .21, (u, v, w) => mancha3(u, v, w, .45) < .24 ? C.oxi[2] : C.fer[mancha3(u, w, v, .3) < .5 ? 4 : 2]); return pts; };
      for (const pts of [volta(0, 13.6, 20.9, 2.35), volta(Math.PI, 14.2, 20.3, 3.3)])
        for (let i = 3; i < pts.length - 2; i += 5){
          const [u, v, w] = pts[i], r = Math.hypot(v, w) || 1, nv = v / r, nw = w / r;
          for (const du of [.42, -.42]){ const ponta = [u + du, v + nv * .72, w + nw * .72]; G.fio([[u - du * .4, v - nv * .1, w - nw * .1], ponta], C.fer[4]); G.fio([ponta, ponta], C.aco[0]); }
          G.linha([u - .22, v + nv * .12, w + nw * .12], [u + .22, v + nv * .12, w + nw * .12], .21, liso('fer', 4));
        }
      /* o trapo vermelho amarrado, com as pontas esgarçadas */
      G.torno(12.3, 13.35, u => interp(PERFIL_DO_TACO, u) + .22, u => interp(PERFIL_DO_TACO, u) + .22, (u, v, w) => C.pan[fra(u * 1.6 + w * .5) < .25 ? 1 : mancha3(u, v, w, .4) < .2 ? 2 : 0]);
      G.linha([12.9, -1.35, .1], [13.25, -1.7, -.15], .42, liso('pan', 1));
      G.chapa([[12.75, -.3], [13.65, -.35], [14.25, -2.4], [13.8, -3.15], [13.62, -2.55], [13.25, -3.4], [13.05, -2.2]], .0, liso('pan', 0));
      G.forma(12.6, 14.4, -1.75, -1.35, -3.4, -.2, (u, v, w) => { const largo = u > 12.75 + (-w) * .16 && u < 13.65 + (-w) * .22; return largo && w > -2.5 - fra(u * 3.1) * .9 ? C.pan[fra(w * 2.3 + u) < .2 ? 3 : 0] : undefined; });
      G.mancha(17.4, .4, .5, C.oxi[4], C.mad[3]);
    }],
    cano:[[-6.4, 22, -2.4, 2.4, -2.4, 6.6], G => {
      const M = metal('fer');
      G.torno(-4.6, 19, .7, .7, (u, v, w) => w > .5 && Math.abs(v) < .16 ? C.fer[4] : v > .45 && w > .2 ? C.fer[2] : M(u, v, w), 0, 2);       /* a solda e o brilho */
      G.torno(-5.35, -4.5, .95, .95, (u, v, w) => fra(u / .34) < .45 ? C.oxi[2] : C.oxi[0], 0, 2.6);                                          /* a tampa rosqueada */
      G.torno(-5.45, -5.3, .55, .55, liso('fer', 3));
      for (const u of [-4.45, 17.2]) for (let k = 0; k < 4; k++) G.torno(u + k * .36, u + k * .36 + .2, .8, .8, liso('fer', 3), 0, 2);
      /* a luva sextavada, o cotovelo e o bocal de cima */
      G.torno(18.1, 18.75, 1.22, 1.22, metal('aco'), 0, 5); G.torno(18.75, 20.55, 1.04, 1.04, (u, v, w) => mancha3(u, v, w, .6) < .6 ? C.aco[3] : C.fer[4], 0, 2.4);
      G.torno(20.55, 21.05, 1.18, 1.18, liso('aco', 1), 0, 3);
      G.linha([19.5, 0, .6], [19.5, 0, 3.7], .92, (u, v, w) => mancha3(u, v, w, .5) < .55 ? C.fer[0] : C.fer[2]);
      G.linha([19.5, 0, 3.55], [19.5, 0, 4.9], 1.18, (u, v, w) => fra(w / .42) < .35 ? C.oxi[2] : mancha3(u, v, w, .4) < .3 ? C.oxi[3] : C.oxi[0]);
      G.forma(18.8, 20.2, -.75, .75, 4.0, 6.2, (u, v, w) => Math.hypot(u - 19.5, v) < .62 ? 0 : undefined);
      G.pintar(18.8, 20.2, -.75, .75, 3.5, 4.0, C.pre[4]);
      for (const u of [8, 13.5]){ G.torno(u, u + 1.6, .82, .82, (a, v, w) => mancha3(a, v, w, .34) < .35 ? C.oxi[1] : C.oxi[0], 0, 2); G.mancha(u + 2.1, -.15, .55, C.oxi[2], C.oxi[4]); }
      G.mancha(5.4, .2, .6, C.oxi[0], C.oxi[2]); G.mancha(-1.2, 0, .4, C.oxi[3]); G.mancha(16, .3, .42, C.oxi[1]);
      riscos(G, [[4.4, .3, 2.4, .05], [10.2, -.25, 2.6, .08], [14.9, .05, 1.9, -.1]], C.fer[2]);
      G.forma(6.3, 7.2, -.9, .9, -.9, .9, (u, v, w, atual) => atual && Math.hypot(v, w) > .62 && mancha3(u, v, w, .3) < .22 ? 0 : undefined);
      enrolar(G, -3.75, 3.8, .7, fitaEnrolada(1.25, 'fit'));
      for (const u of [-2.1, .9, 2.6]) G.mancha(u, -.1, .55, C.fit[3], C.fit[1]);
      G.caminho([[3.5, -.9, -.2], [3.95, -1.0, -1.2], [3.6, -1.0, -2.1]], .18, liso('fit', 1), .1);
    }],
    pe_de_cabra:[[-7.4, 20.6, -1.4, 1.4, -2.2, 5], G => {
      const P = tinta('ver', .085, 'fer');
      const sextavado = (u, v, w) => Math.abs(v) <= .47 && Math.abs(w) <= .56 && Math.abs(v) * .75 + Math.abs(w) <= .74;
      G.forma(-5, 17.2, -.5, .5, -.6, .6, (u, v, w) => sextavado(u, v, w) ? (Math.abs(v) > .26 && Math.abs(w) > .3 ? (mancha3(u, 0, 0, .8) < .14 ? C.fer[4] : C.ver[3]) : P(u, v, w)) : undefined);
      /* o formão: achata e alarga, com a fenda */
      G.chapa([[-6.9, -.12], [-6.9, .16], [-5.9, .34], [-4.8, .56], [-4.8, -.56], [-5.9, -.34]], (u) => .42 + Math.max(0, -5.3 - u) * .26, (u, v, w) => u < -6.2 ? C.aco[u < -6.55 ? 4 : 0] : metal('fer')(u, v, w));
      G.tirar(-7, -6.2, -.11, .11, -.6, .6);
      /* o gancho em curva e as orelhas */
      const curva = [[16.9, 0, 0], [18.1, 0, .28], [18.95, 0, 1.15], [19.2, 0, 2.3], [18.8, 0, 3.25], [17.9, 0, 3.75], [16.7, 0, 3.7], [15.55, 0, 3.3], [14.75, 0, 2.85]];
      G.caminho(curva, .56, P, .3);
      G.caminho(curva.slice(0, 6).map(([u, v, w]) => [u + .1, v, w - .12]), .24, liso('ver', 3), .18);
      G.tirar(14.2, 16.5, -.13, .13, 2.2, 4.2);
      for (const u of [14.75, 14.95]) G.pintar(u - .3, u + .15, -.6, .6, 2.4, 3.4, C.aco[2]);
      G.mancha(18.95, 1.9, .34, C.aco[3], C.fer[0]); G.mancha(7.7, -.1, .55, C.oxi[0], C.oxi[2]); G.mancha(13.2, .15, .4, C.oxi[2]); G.mancha(10.4, .35, .3, C.aco[3], C.fer[0]); G.mancha(5.2, -.35, .32, C.oxi[4]);
      riscos(G, [[4.5, .28, 3.1, 0], [11.2, -.18, 3.4, .05], [8.8, .05, 1.2, .2]], C.ver[5]);
      /* a faixa gravada perto do cabo */
      for (const u of [4.5, 4.95, 5.4]) G.pintar(u - .1, u + .1, -.6, .6, -.6, .6, C.fer[5]);
      enrolar(G, -3.5, 3.4, .52, fitaEnrolada(.92, 'pre'), .2);
      G.caminho([[-3.3, -.75, -.1], [-3.8, -.8, -1.0], [-3.4, -.82, -1.7]], .15, liso('pre', 1), .08);
    }],
    chave_roda:[[-8.4, 16.8, -1.4, 1.4, -8.8, 8.8], G => {
      const M = (u, v, w) => (v > .2 && w > .1 && Math.abs(w) < 1 ? C.aco[3] : metal('fer')(u, v, w));
      G.torno(-6.2, 14.2, .44, .44, M, 0, 3.4);
      G.linha([10, 0, -6.4], [10, 0, 6.4], .46, (u, v, w) => v > .22 ? C.aco[3] : metal('fer')(u, v, w));
      soquete(G, 'w', 6.0, 8.1, 10); soquete(G, 'w', -6.0, -8.1, 10); soquete(G, 'u', 13.8, 16.0); soquete(G, 'u', -5.8, -7.8);
      /* a solda grossa no cruzamento */
      for (const [u, w] of [[9.45, .5], [10.55, .5], [9.45, -.5], [10.55, -.5], [10, .68], [10, -.68], [9.32, 0], [10.68, 0]]) G.linha([u, -.08, w], [u, .08, w], .36, (a, v, c) => mancha3(a, v, c, .22) < .5 ? C.fer[4] : C.fer[3]);
      for (const [u, w, r] of [[3.9, -.1, .55], [11.9, .1, .4], [10, 3.4, .6], [10, -4.5, .45], [-4.4, 0, .4], [6.4, .2, .3]]) G.mancha(u, w, r, C.oxi[0], C.oxi[2]);
      riscos(G, [[4.6, .2, 3.4, 0], [12, -.15, 1.7, .05], [10.05, 1.4, 0, 2.4]], C.fer[2]);
      for (let w = 1.7; w < 3.2; w += .42){ G.pintar(9.4, 10.6, -.6, .6, w, w + .15, C.fer[5]); G.pintar(9.4, 10.6, -.6, .6, -w - .15, -w, C.fer[5]); }
      enrolar(G, -3.2, 3.2, .44, fitaEnrolada(1.0, 'fit'), .2);
      G.mancha(.4, -.1, .7, C.fit[3], C.fit[1]); G.mancha(-2.2, .2, .45, C.oxi[1], C.fit[3]);
      G.caminho([[3, -.66, 0], [3.5, -.72, -.9], [3.1, -.74, -1.6]], .16, liso('fit', 1), .08);
    }],
    marreta:[[-8.6, 21.4, -3, 3, -6, 6], G => {
      G.torno(-6.2, 16.4, u => interp([[-6.2, .74], [-4.8, .6], [8, .64], [16.4, .78]], u), u => interp([[-6.2, .82], [-4.8, .66], [8, .66], [16.4, .86]], u), madeira('mad2'));
      G.torno(-6.95, -6.1, .9, .95, liso('pre', 0), 0, 3); G.torno(-7.05, -6.9, .55, .6, anelDeToco(0));
      /* a cabeça: um bloco de ferro oitavado, comprido de cima a baixo */
      const cabecaDe = (u, v, w) => { const x = Math.abs(u - 17.1) / 2.5, y = Math.abs(v) / 1.9; return Math.abs(w) <= 4.25 && x <= 1 && y <= 1 && x + y <= 1.62; };
      G.forma(14.5, 19.7, -2, 2, -4.3, 4.3, (u, v, w) => cabecaDe(u, v, w) ? (Math.abs(Math.abs(u - 17.1) / 2.5 + Math.abs(v) / 1.9 - 1.55) < .09 ? C.fer[4] : metal('fer')(u, v, w)) : undefined);
      /* as faces de bater, amassadas e polidas, com a rebarba */
      for (const s of [-1, 1]){
        const w0 = Math.min(s * 4.2, s * 5.0), w1 = Math.max(s * 4.2, s * 5.0);
        G.forma(14.8, 19.4, -1.75, 1.75, w0, w1, (u, v, w) => { const x = Math.abs(u - 17.1) / 2.2, y = Math.abs(v) / 1.66; if (x > 1 || y > 1 || x + y > 1.55) return undefined; const alto = Math.abs(w) - 4.2; if (alto > .55 + mancha3(u, v, s, .55) * .3) return undefined; return alto > .38 ? (mancha3(u, v, s * 3, .34) < .5 ? C.aco[0] : C.aco[3]) : C.fer[4]; });
        for (let a = 0; a < 6.28; a += .52) G.linha([17.1 + Math.cos(a) * 2.05, Math.sin(a) * 1.55, s * 4.35], [17.1 + Math.cos(a) * 2.28, Math.sin(a) * 1.75, s * 4.2], .2, liso('aco', 3));
        for (const [du, dv] of [[-.9, .4], [.6, -.6], [.15, .85]]) G.tirar(17.1 + du - .22, 17.1 + du + .22, dv - .2, dv + .2, s > 0 ? 4.75 : -5.2, s > 0 ? 5.2 : -4.75);
      }
      /* as cintas enferrujadas, parafusadas */
      for (const w of [-2.55, 2.55]){
        G.forma(14.35, 19.85, -2.2, 2.2, w - .6, w + .6, (u, v, c) => { const x = Math.abs(u - 17.1) / 2.7, y = Math.abs(v) / 2.12; return x <= 1 && y <= 1 && x + y <= 1.65 ? (Math.abs(c - w) > .42 ? C.oxi[2] : mancha3(u, v, c, .4) < .3 ? C.oxi[3] : C.oxi[0]) : undefined; });
        for (const u of [15.6, 18.6]) rebite(G, u, w, 2.1, .36, 'aco');
      }
      rebite(G, 17.1, 0, 1.9, .55, 'fer');
      G.mancha(15.7, .8, .8, C.oxi[2], C.oxi[4]); G.mancha(18.6, -1.2, .65, C.oxi[0], C.oxi[2]); G.mancha(16.6, 3.6, .5, C.oxi[4]); G.mancha(18.2, -3.7, .45, C.oxi[2]);
      riscos(G, [[15.2, -.8, 1.6, .5], [17.8, 1.2, 1.2, -.45], [16, -3.4, 1.8, .2]], C.fer[4]);
      /* a ponta do cabo saindo do olho, com a cunha de ferro */
      G.torno(19.5, 20.55, .62, .7, anelDeToco(0), 0, 2.4); G.torno(19.9, 20.75, .14, .78, liso('aco', 3), 0, 4);
      /* arame enrolado abaixo da cabeça */
      for (let u = 12.35; u < 14.5; u += .36) G.torno(u, u + .22, .94, .98, (a, v, w) => mancha3(a, v, w, .3) < .2 ? C.oxi[0] : C.aco[1]);
      G.caminho([[12.5, -.95, .1], [11.9, -1.25, -.4], [12.2, -1.4, -.95]], .13, liso('aco', 1), .07);
      enrolar(G, -4.45, 3.4, .66, couroEnrolado(1.12));
      for (const u of [-4.45, 3.4]) for (const s of [-1, 1]) G.linha([u, s * .86, .1], [u, s * .98, .1], .22, liso('lat', 0));
      G.chapa([[-4.6, -.5], [-3.9, -.5], [-3.75, -2.6], [-4.2, -3.4], [-4.9, -2.9]], .0, liso('cou', 1));
      G.forma(-5.1, -3.6, -1.15, -.75, -3.4, -.5, (u, v, w) => u > -4.6 + w * .12 && u < -3.85 + w * .04 ? C.cou[fra(w * 1.4) < .16 ? 4 : 1] : undefined);
    }],
    frigideira:[[-7.4, 20.2, -1.6, 1.6, -6.2, 6.2], G => {
      /* a panela: aro grosso, o fundo de dentro afundado e a base com os anéis de fuligem */
      G.forma(8.4, 19.8, -1.1, 1.1, -5.6, 5.6, (u, v, w) => {
        const r = Math.hypot(u - 14.1, w); if (r > 5.5) return undefined;
        const aro = r > 4.7, max = aro ? .98 : .78, dentro = !aro && v > .32;
        if (Math.abs(v) > max || dentro) return undefined;
        if (aro) return v > .72 ? (r > 5.2 ? C.fer[4] : mancha3(u, v, w, .5) < .5 ? C.fer[2] : C.fer[0]) : r > 5.25 ? C.pre[3] : C.pre[0];
        if (v > .05){ const anel = fra(r / .82); return anel < .12 ? C.pre[3] : mancha3(u, 0, w, .8) < .28 ? C.pre[0] : C.pre[2]; }
        if (v < -.5){ const anel = fra(r / 1.25); return anel < .2 ? C.fer[1] : r < 1.4 ? C.fer[3] : mancha3(u, 0, w, .9) < .35 ? C.pre[4] : C.pre[0]; }
        return C.pre[0];
      });
      for (const [u, w, k] of [[12.2, -2.4, 0], [15.8, 1.9, 2], [13.3, 3.0, 1]]) G.mancha(u, w, .8, C.oxi[k], C.oxi[4], .12, .55);
      for (const [u, w] of [[16.2, -2.2], [11.4, 1.1], [14.6, -3.4]]) G.mancha(u, w, .65, C.oxi[0], C.oxi[4], -1.1, -.55);
      riscos(G, [[11.8, -1.6, 3.4, 1.5], [13.4, 1.4, 2.8, .7], [12.6, -.2, 2.2, -1.2]], C.fer[1], .1, .5);
      riscos(G, [[10.6, 3.6, 1.6, 1.0], [16.8, -3.9, 1.3, 1.2]], C.fer[2], .6, 1.1);
      /* o pescoço rebitado e o cabo, com a alça de pendurar */
      G.chapa([[6.6, -.42], [9.6, -1.5], [9.9, 0], [9.6, 1.5], [6.6, .42]], .38, metal('fer'));
      for (const [u, w] of [[8.9, .75], [8.9, -.75], [7.6, 0]]) rebite(G, u, w, .38, .34, 'aco', false);
      G.torno(-4.7, 7.1, u => interp([[-4.7, .46], [-3.2, .56], [1, .5], [4.5, .4], [7.1, .36]], u), u => interp([[-4.7, .74], [-3.2, .82], [1, .64], [4.5, .52], [7.1, .46]], u), (u, v, w) => fra(u / 2.9) < .05 ? C.pre[3] : mancha3(u, v, w, .7) < .8 ? C.pre[0] : C.pre[1], 0, 2.5);
      G.forma(-6.6, -4.4, -.35, .35, -1.15, 1.15, (u, v, w) => { const r = Math.hypot(u + 5.45, w); return r < 1.12 && r > .58 ? (Math.abs(v) > .2 ? C.fer[2] : C.fer[0]) : undefined; });
      cordao(G, -6.15, -.35, couroEnrolado(.5), 2.6, 0);
      enrolar(G, -3.2, 2.6, .66, fitaEnrolada(1.1, 'fit'), .08);
      G.mancha(-1, -.1, .6, C.fit[3], C.fit[1]);
    }],
    pa:[[-10.4, 28.2, -1.6, 1.6, -5.2, 5.2], G => {
      G.torno(-7.4, 15.4, .6, .62, madeira('mad'));
      /* o punho em D */
      G.linha([-8.9, 0, -2.0], [-8.9, 0, 2.0], .6, (u, v, w) => fra(w / .55) < .22 ? C.pre[3] : C.pre[0]);
      for (const s of [-1, 1]){ G.caminho([[-8.9, 0, s * 2.0], [-8.2, 0, s * 1.85], [-7.1, 0, s * .55]], .5, liso('pre', 1), .55); rebite(G, -7.2, s * .45, .55, .24, 'aco', false); }
      G.torno(-7.5, -6.6, .74, .78, metal('fer'), 0, 2.6);
      /* o encaixe de ferro com os rebites */
      G.torno(14.4, 17.9, u => interp([[14.4, .76], [15, .88], [17.9, .72]], u), u => interp([[14.4, .76], [15, .9], [17.9, .98]], u), metal('fer'));
      G.torno(14.4, 14.75, .94, .94, liso('fer', 4), 0, 2);
      for (const u of [15.5, 16.8]) rebite(G, u, 0, .84, .3, 'aco');
      /* a lâmina, com as beiradas dobradas, a nervura e a ponta gasta */
      const folha = [[16.8, -2.6], [17.5, -4.25], [23.4, -4.3], [25.5, -3.2], [26.9, -1.5], [27.5, 0], [26.9, 1.5], [25.5, 3.2], [23.4, 4.3], [17.5, 4.25], [16.8, 2.6]];
      G.chapa(folha, (u, w, b) => (Math.abs(w) > 3.45 && u < 24 ? .66 : Math.abs(w) < .5 && u < 24.6 ? .58 : u > 25 ? Math.min(.36, .1 + b * .22) : .34), (u, v, w, b) => u > 24.6 && b < .5 ? C.aco[b < .22 ? 4 : 0] : u > 23.6 && b < 1.2 ? C.aco[3] : Math.abs(w) > 3.45 && b < .3 ? C.fer[4] : metal('fer')(u, v, w));
      for (const [u, w, r, k] of [[20.4, -2.2, 1.2, 0], [22.8, 2.4, .85, 2], [18.4, 2.9, .7, 1], [19.2, -3.5, .5, 3]]) G.mancha(u, w, r, C.oxi[k], C.oxi[4]);
      for (const [u, w, r] of [[24.8, -1.4, 1.1], [25.4, .9, .8], [23.4, -3.1, .65]]) G.mancha(u, w, r, C.mad2[3], C.mad2[1]);
      riscos(G, [[21.4, -.9, 3.4, .5], [22.2, 1.2, 2.8, -.35], [18.6, -1.5, 2.2, .1]], C.fer[2]);
      G.tirar(26.2, 26.75, -.6, .6, 1.35, 2.0);                                                               /* o dente na ponta */
      G.chapa([[17.3, -1.4], [18.9, -.5], [18.9, .5], [17.3, 1.4]], .68, metal('fer'));
      enrolar(G, -3.6, 3.6, .62, fitaEnrolada(1.15, 'lon'));
      for (const u of [-3.6, 3.6]) amarrar(G, u - .4, u + .5, .76, .12);
      no(G, 3.7, -.86, -.2, -1, 2.2);
    }],
    remo:[[-10.6, 29.6, -1.6, 1.6, -5.4, 5.4], G => {
      const M = madeira('mad');
      G.torno(-8.4, 14.6, .6, .62, M);
      /* a empunhadura em T */
      G.linha([-8.8, 0, -1.4], [-8.8, 0, 1.4], .62, madeira('mad2'));
      for (const s of [-1, 1]) G.linha([-8.8, 0, s * 1.35], [-8.8, 0, s * 1.75], .74, madeira('mad2'), .5);
      G.torno(-8.6, -7.7, .74, .8, madeira('mad2'), 0, 2.4);
      /* a pá quebrada: a nervura no meio e a ponta em lascas */
      const pa = [[13.2, -.8], [16.2, -3.45], [26.2, -3.45], [27.2, -3.0], [28.9, -2.15], [27.35, -1.75], [28.4, -.95], [26.5, -.75], [27.6, .15], [25.9, .55], [26.8, 1.35], [25.1, 1.6], [25.6, 2.6], [24.3, 3.4], [16.2, 3.4], [13.2, .8]];
      G.chapa(pa, (u, w, b) => Math.min(Math.abs(w) < .5 ? .62 : .4, .18 + b * .5), (u, v, w, b) => (u > 25 && b < .22) ? C.topo[mancha3(u, 0, w, .3) < .5 ? 0 : 2] : Math.abs(Math.abs(w) - .5) < .13 && u < 24.5 ? C.mad[3] : M(u, v, w * .6));
      for (const [a, b] of [[[27.1, -.1, -1.75], [28.7, -.15, -1.45]], [[26.3, .1, -.75], [27.9, .2, -.35]], [[25.5, 0, .55], [26.7, .05, .75]], [[24.9, .1, 1.6], [26.0, .1, 1.9]], [[26.6, 0, -2.6], [29.2, 0, -2.45]]]) G.linha(a, b, .17, liso('topo', 2), .05);
      /* a rachadura que sobe pelo meio */
      G.caminho([[26.4, 0, -.75], [24.6, 0, -.55], [23.4, 0, -1.05], [21.9, 0, -.85], [21.0, 0, -1.2]], .1, (u, v) => C.mad2[4], .06);
      G.tirar(24.8, 27, -.8, .8, -.86, -.66);
      /* a pintura gasta */
      for (const [a, b, f] of [[18.3, 21.1, 'bra'], [21.15, 22.35, 'ver']]) G.pintar(a, b, -.8, .8, -3.6, 3.6, (u, v, w) => mancha3(u, 0, w, .5) < .17 ? undefined : C[f][mancha3(u, v, w, .75) < .7 ? 0 : 1]);
      G.pintar(19.1, 19.5, -.8, .8, -3.6, 3.6, (u, v, w) => mancha3(u, 0, w, .4) < .2 ? undefined : C.ver[1]);
      for (const [u, w] of [[17, 2.2], [23.6, -2.5], [20.2, -2.9], [24.4, 2.6]]) G.mancha(u, w, .5, C.mad2[1], C.mad[3]);
      riscos(G, [[16.6, -2.4, 3.1, .3], [22.4, 1.9, 2.4, -.2], [4.6, .15, 3.2, 0]], C.mad[5]);
      /* o conserto: fita, pregos e corda */
      enrolar(G, 11.9, 14.1, .72, fitaEnrolada(.8, 'fit'), .16);
      for (const [u, w] of [[14.9, -1.15], [15.2, .95], [16.4, -.15]]) rebite(G, u, w, .4, .3, 'oxi', false);
      amarrar(G, 10.6, 11.9, .62, .18); no(G, 11.2, -.82, -.1, -1, 2.4);
      enrolar(G, -3.6, 3.4, .62, fitaEnrolada(1.1, 'lon'));
    }],
    violao:[[-8.2, 25, -2.6, 3, -7, 6.2], G => {
      const braco = madeira('mad2');
      G.torno(-4.8, 11.6, .56, .72, braco, 0, 3);
      G.forma(-4.6, 11.4, .5, .85, -.72, .72, (u, v, w) => fra((u + 4.6) / 1.22) < .14 ? C.aco[1] : (Math.abs(fra((u + 4.6) / 1.22) - .56) < .1 && Math.abs(w) < .16 && Math.floor((u + 4.6) / 1.22) % 3 === 1 ? C.bra[0] : C.pre[mancha3(u, 0, w, .5) < .75 ? 0 : 1]));
      /* a mão do violão, com as tarraxas */
      G.chapa([[-4.6, -.78], [-5.3, -1.15], [-7.1, -1.25], [-7.4, 0], [-7.1, 1.25], [-5.3, 1.15], [-4.6, .78]], .5, (u, v, w, b) => b < .2 ? C.bra[1] : braco(u, v, w));
      for (const u of [-6.55, -5.45]) for (const s of [-1, 1]){ G.linha([u, 0, s * 1.15], [u, 0, s * 1.65], .16, liso('aco', 1)); G.linha([u, 0, s * 1.65], [u, 0, s * 1.95], .36, liso('aco', 2), .3); G.linha([u, .45, s * .62], [u, .95, s * .62], .18, liso('aco', 2)); }
      /* o corpo em oito: tampo claro, filete na beirada, a boca com a roseta */
      const meiaLargura = [[10.6, .9], [11.6, 2.9], [12.6, 4.05], [13.7, 4.45], [14.9, 3.95], [15.9, 3.2], [16.9, 3.85], [18.4, 5.0], [20.2, 5.65], [21.8, 5.25], [23.1, 3.9], [23.9, 1.7]];
      const contorno = [...meiaLargura.map(([u, w]) => [u, w]), ...[...meiaLargura].reverse().map(([u, w]) => [u, -w])];
      G.chapa(contorno, 1.55, (u, v, w, b) => {
        if (v > 1.15){ if (b < .3) return C.bra[0]; if (b < .55) return C.pre[0]; return fra(w * 2.6 + Math.sin(u * .5) * .15) < .14 ? C.tam[3] : mancha3(u, 0, w * 3, 1.1) < .65 ? C.tam[0] : C.tam[2]; }
        if (v < -1.15) return b < .3 ? C.bra[1] : madeira('vio')(u, v * 2, w * .5);
        return fra(u * 1.1) < .1 ? C.vio[3] : madeira('vio')(u, w, v);
      });
      G.forma(15.2, 18.9, .7, 1.7, -1.9, 1.9, (u, v, w) => Math.hypot(u - 17.05, w) < 1.38 ? 0 : undefined);
      G.pintar(14.8, 19.3, -.6, .75, -2.2, 2.2, C.pre[4]);
      G.pintar(14.8, 19.3, 1.15, 1.7, -2.4, 2.4, (u, v, w) => { const r = Math.hypot(u - 17.05, w); return r < 2.02 && r > 1.38 ? (r > 1.84 ? C.pre[0] : r > 1.66 ? C.lat[0] : C.mad2[0]) : undefined; });
      /* o cavalete, as cordas (uma arrebentada) e a palheteira */
      G.forma(20.25, 21.15, 1.4, 1.98, -2.1, 2.1, (u, v, w) => C.mad2[v > 1.75 ? 0 : 4]);
      for (const w of [-1.4, -.45, .1, .65, 1.4]) G.linha([20.7, 1.98, w * .75], [20.7, 2.08, w * .75], .16, liso('bra', 0));
      for (const w of [-.5, -.05, .4]) G.fio([[-4.35, 1.05, w], [20.6, 2.05, w * 1.25]], C.aco[1]);
      G.caminho([[-4.35, 1.05, -.95], [6, 1.5, -.95], [9.5, 2.2, -1.9], [11.2, 2.6, -3.4], [9.8, 2.5, -4.3], [8.6, 2.3, -3.5], [9.4, 2.2, -2.9]], .15, liso('aco', 0));
      G.pintar(17.9, 20.1, 1.15, 1.7, -4.2, -1.9, (u, v, w) => Math.hypot((u - 19) / 1.15, (w + 3) / 1.1) < 1 ? C.mad2[mancha3(u, 0, w, .35) < .3 ? 2 : 3] : undefined);
      /* as rachaduras, o buraco com lascas e o remendo de fita */
      G.caminho([[23.5, 1.5, 2.6], [22.1, 1.5, 3.1], [21.4, 1.5, 2.2], [20.2, 1.5, 3.0], [19.4, 1.5, 2.5]], .12, liso('pre', 4), .06);
      G.caminho([[19.7, -1.5, -2.2], [18.6, -1.5, -3.4], [17.6, -1.5, -3.1], [16.8, -1.5, -3.9]], .12, liso('pre', 4), .06);
      G.forma(12.1, 13.7, .6, 1.75, 1.5, 3.2, (u, v, w) => Math.hypot(u - 12.9, w - 2.35) < .62 + mancha3(u, 0, w, .3) * .35 ? 0 : undefined);
      for (const [a, b] of [[[12.4, 1.5, 1.9], [12.9, 1.9, 2.35]], [[13.5, 1.5, 2.7], [13.1, 1.95, 2.35]], [[12.7, 1.5, 2.95], [12.55, 1.85, 2.55]]]) G.linha(a, b, .13, liso('topo', 2), .05);
      G.pintar(17.5, 18.75, -2, 2, -5.6, -1.95, fitaEnrolada(.7, 'fit')); G.pintar(17.5, 18.75, -2, 2, 2.05, 5.6, fitaEnrolada(.7, 'fit'));
      G.pintar(17.5, 18.75, -2, -1.15, -2, 2.1, fitaEnrolada(.7, 'fit'));
      G.forma(17.5, 18.75, -1.75, 1.75, -5.55, -4.3, (u, v, w, atual) => !atual && Math.abs(v) > 1.45 ? undefined : undefined);
      G.linha([10.7, 0, -1.1], [10.2, 0, -1.2], .2, liso('lat', 0));
    }],
    corrente:[[-6, 24, -2.4, 2.4, -10, 3.2], G => {
      G.torno(-3.7, 3.4, .62, .7, couroEnrolado(.95));
      G.torno(-4.1, -3.6, .84, .9, metal('fer'), 0, 3); G.torno(3.3, 3.8, .84, .9, metal('fer'), 0, 3);
      rebite(G, -3.85, 0, .8, .26, 'aco', false); rebite(G, 3.55, 0, .8, .26, 'aco', false);
      enrolar(G, -2.9, -1.7, .7, fitaEnrolada(.5, 'pre'), .08);
      cordao(G, -4.0, -.6, couroEnrolado(.5), 2.7, 0);
      /* os elos, ora deitados, ora em pé, caindo em curva */
      let ultimo = 0;
      for (let i = 0; i < 11; i++){
        const u = 4.0 + i * 1.35, w = -Math.round(i * i * .05 * 10) / 10;
        const M = (a, v, c) => mancha3(a, v, c, .38) < .17 ? C.oxi[i % 3 === 1 ? 0 : 2] : metal('fer')(a, v, c);
        elo(G, u + .28, w, i % 2 ? 'v' : 'w', 1.95, 1.65, .23, M);
        ultimo = w;
      }
      /* o cadeado: o arco, o corpo de latão e a fechadura */
      const wc = ultimo - .55;
      G.caminho([[18.2, -.0, wc + .9], [18.25, 0, wc + 2.0], [18.9, 0, wc + 2.75], [20.2, 0, wc + 2.75], [20.9, 0, wc + 2.0], [20.95, 0, wc + .9]], .34, (u, v, w) => v > .1 ? C.aco[0] : C.aco[1]);
      G.forma(17.5, 21.8, -1.2, 1.2, wc - 2.35, wc + 1.15, (u, v, w) => {
        const x = Math.abs(u - 19.65) / 2.05, y = Math.abs(w - (wc - .6)) / 1.72, z = Math.abs(v) / 1.18;
        if (x ** 6 + y ** 6 > 1 || z > 1 || x ** 6 + z ** 4 > 1.15) return undefined;
        if (y > .78 || x > .86) return C.lat[3];
        const m = mancha3(u, v, w, .5); return Math.abs(fra((w - wc) / .62) - .5) < .08 && x < .8 ? C.lat[1] : m < .12 ? C.lat[3] : m < .7 ? C.lat[0] : C.lat[2];
      });
      G.pintar(19.0, 20.3, -1.3, 1.3, wc - 1.35, wc - .15, (u, v, w) => { const d = Math.hypot(u - 19.65, w - (wc - .55)); return d < .3 || Math.abs(u - 19.65) < .14 && w < wc - .55 && w > wc - 1.2 ? C.pre[4] : d < .6 ? C.aco[1] : undefined; });
      for (const [du, dw] of [[-1.45, .55], [1.45, .55], [-1.45, -1.75], [1.45, -1.75]]) rebite(G, 19.65 + du, wc + dw, 1.05, .25, 'aco', false);
      G.mancha(18.4, wc - 1.2, .6, C.oxi[0], C.oxi[2]); G.mancha(21, wc + .2, .45, C.oxi[2]);
      riscos(G, [[18.2, wc + .1, 1.4, .5], [20.1, wc - 1.7, 1.1, .35]], C.lat[4]);
    }],
    maca_engrenagem:[[-9.4, 21.8, -2, 2, -5.6, 5.6], G => {
      G.torno(-6.2, 17.4, u => interp([[-6.2, .7], [-4.8, .62], [10, .66], [17.4, .74]], u), u => interp([[-6.2, .74], [-4.8, .66], [10, .68], [17.4, .8]], u), madeira('mad2'));
      G.torno(-7.0, -6.0, .95, .98, metal('fer'), 0, 3); G.torno(-6.75, -6.45, 1.02, 1.05, liso('oxi', 0), 0, 3);
      /* a engrenagem: dentes, o aro rebaixado, os furos, o cubo e a porca */
      const U0 = 15.7;
      G.forma(10.4, 21.2, -1.35, 1.35, -5.3, 5.3, (u, v, w) => {
        const dx = u - U0, r = Math.hypot(dx, w), a = Math.atan2(w, dx), dente = Math.abs(fra(a / (Math.PI * 2) * 12 + .5) - .5) * 2;
        const raio = dente < .5 ? 4.95 : dente < .68 ? 4.95 - (dente - .5) / .18 * 1.25 : 3.7;
        if (r > raio) return undefined;
        const meia = r > 3.55 ? .9 : r > 2.75 ? 1.12 : r > 1.35 ? .72 : 1.2;
        if (Math.abs(v) > meia) return undefined;
        for (let k = 0; k < 6; k++){ const q = k / 6 * Math.PI * 2 + .52; if (Math.hypot(dx - Math.cos(q) * 2.05, w - Math.sin(q) * 2.05) < .52) return 0; }
        if (r > 4.55) return mancha3(u, v, w, .4) < .55 ? C.aco[3] : C.aco[1];
        if (r > 3.55) return Math.abs(v) > .72 ? C.fer[4] : C.fer[0];
        if (r > 2.75) return Math.abs(r - 3.15) < .14 ? C.fer[3] : metal('fer')(u, v, w);
        if (r > 1.35) return mancha3(u, v, w, .7) < .4 ? C.pre[3] : C.fer[5];
        return metal('fer')(u, v, w);
      });
      G.forma(14.6, 16.8, -1.75, 1.75, -1.1, 1.1, (u, v, w) => { const x = Math.abs(u - U0), y = Math.abs(w); return Math.abs(v) > 1.15 && Math.abs(v) <= 1.55 && y <= .78 && x * .866 + y * .5 <= .78 ? C.aco[Math.abs(v) > 1.4 ? 0 : 3] : undefined; });
      for (const s of [-1, 1]){ G.linha([U0, s * 1.5, 0], [U0, s * 1.74, 0], .36, liso('aco', 2)); G.pintar(U0 - .3, U0 + .3, ...[s * 1.55, s * 1.95].sort((a, b) => a - b), -.1, .1, C.fer[5]); }
      for (const [u, w, r, k] of [[13.6, 2.2, 1.0, 0], [17.9, -2.6, .85, 2], [13.4, -2.7, .7, 1], [18.4, 1.9, .65, 4], [15.8, 3.9, .5, 3], [19.9, -.6, .45, 0]]) G.mancha(u, w, r, C.oxi[k], C.oxi[4]);
      riscos(G, [[12.6, .4, .9, 1.5], [18.6, -1.2, .8, -1.4], [14.6, -4.1, 1.8, -.2]], C.fer[4]);
      /* a presilha e o arame que seguram a peça */
      for (const u of [11.3, 19.6]) G.torno(u - .4, u + .4, 1.05, 1.1, metal('fer'), 0, 3);
      for (let u = 8.9; u < 10.9; u += .36) G.torno(u, u + .22, .92, .94, (a, v, w) => mancha3(a, v, w, .3) < .25 ? C.oxi[0] : C.aco[3]);
      G.caminho([[9, -.92, .1], [8.4, -1.2, -.5], [8.9, -1.35, -1.0]], .13, liso('aco', 3), .07);
      enrolar(G, -3.6, 3.4, .66, couroEnrolado(1.05));
      amarrar(G, 4.0, 5.0, .64, .15); G.mancha(6.6, -.2, .35, C.mad2[4]);
      riscos(G, [[5.8, .3, 2.6, .05], [-5.6, .2, 1.4, .1]], C.mad2[5]);
    }],
    facao:[[-7.4, 22.8, -1.3, 1.3, -4.8, 2.6], G => {
      /* a lâmina velha: o fio embaixo, as costas grossas em cima, o sulco, a ferrugem e os dentes */
      const folha = [[4.2, -.95], [9, -.92], [13.4, -1.0], [16.4, -1.42], [19, -1.48], [20.7, -.95], [21.8, -.05], [22.3, .75], [21.6, 1.15], [20, 1.42], [16, 1.55], [4.2, 1.5]];
      lamina(G, folha, .24, (u, v, w, b) => {
        if (w > 1.16) return mancha3(u, v, w, .7) < .7 ? C.fer[0] : C.fer[3];
        if (entre(w, .42, .78) && entre(u, 5.4, 17.2)) return Math.abs(w - .6) < .12 ? C.fer[5] : C.fer[1];
        const m = mancha3(u, 0, w, .85), p = mancha3(u, 0, w, .26);
        return p < .045 ? C.oxi[4] : m < .5 ? C.aco[3] : m < .78 ? C.aco[5] : C.aco[1];
      }, (u, w) => w < -.2 || u > 20.3 && w < .75, .72);
      for (const [u, w, r, k] of [[7.1, .1, .55, 0], [12.4, -.2, .75, 2], [17.2, .75, .62, 1], [5.4, 1.1, .45, 4], [15.2, 1.25, .35, 0], [19.4, .2, .4, 3]]) G.mancha(u, w, r, C.oxi[k], C.oxi[2]);
      riscos(G, [[8.2, -.45, 3.2, .5], [13.9, .15, 2.9, -.4], [16.6, -.75, 2.4, .45], [6, -.15, 1.7, .18]], C.aco[0]);
      for (const [u, w] of [[10.6, -.95], [15.1, -1.2], [18.3, -1.5]]) G.forma(u - .45, u + .45, -.5, .5, w - .45, w + .35, (a, v, c) => Math.abs(a - u) + (c - w) * 1.1 < .34 ? 0 : undefined);
      /* a guarda e o cabo de couro com os rebites */
      G.chapa([[3.25, -1.55], [4.35, -1.45], [4.5, -.3], [4.4, 1.75], [3.4, 1.9], [3.15, .2]], .78, (u, v, w, b) => b < .2 ? C.fer[4] : metal('fer')(u, v, w));
      G.torno(-4.2, 3.4, u => interp([[-4.2, .66], [-2.8, .56], [.4, .62], [3.4, .6]], u), u => interp([[-4.2, 1.02], [-2.8, .78], [.4, .9], [3.4, .86]], u), couroEnrolado(1.25), 0, 2.5);
      for (const u of [-2.6, .4, 2.35]) rebite(G, u, -.05, .6, .34, 'lat', false);
      G.chapa([[-5.2, -1.35], [-4.05, -1.12], [-4.05, 1.02], [-4.85, .95], [-5.35, .1]], .72, (u, v, w, b) => b < .18 ? C.mad2[5] : madeira('mad2')(u, v, w));
      G.forma(-5.0, -4.55, -.9, .9, -.95, -.5, (u, v, w) => Math.hypot(u + 4.78, w + .72) < .24 ? 0 : undefined);
      G.caminho([[-4.78, -.5, -.72], [-5.2, -.35, -1.7], [-5.5, -.1, -2.7], [-5.15, .1, -3.0], [-4.7, .3, -1.7], [-4.78, .45, -.72]], .16, couroEnrolado(.45));
      G.chapa([[-5.75, -2.8], [-5.0, -2.75], [-4.75, -4.3], [-5.15, -3.85], [-5.4, -4.5], [-5.6, -3.9], [-6.05, -4.25]], .2, (u, v, w) => C.pan[fra(u * 2.4 + w * .4) < .25 ? 1 : 0]);
    }],
    machadinha:[[-7.4, 15.2, -1.7, 1.7, -8, 3.4], G => {
      /* o cabo é um galho: calombos, casca que sobrou e um toco de ramo */
      const grosso = u => interp([[-5.2, .82], [-4.4, .72], [-3.6, .6], [3.4, .62], [6, .68], [9, .6], [13.6, .66]], u) + Math.sin(u * 1.35) * .05 + Math.sin(u * .53) * .04;
      G.torno(-5.25, 13.6, grosso, grosso, (u, v, w) => { const casca = mancha3(u * .55, v, w, .85) < .17 && (u > 4.4 || u < -4); return casca ? C.mad2[mancha3(u, v, w, .3) < .5 ? 1 : 3] : u < -5.0 ? anelDeToco(0)(u, v, w) : madeira('mad')(u, v, w); }, u => Math.sin(u * .27) * .1);
      G.linha([6.6, .35, .45], [7.45, .55, 1.15], .3, madeira('mad2'), .2); G.linha([7.4, .53, 1.12], [7.55, .56, 1.24], .2, liso('topo', 0));
      /* a lâmina de chapa, martelada, com o fio afiado na pedra */
      const folha = [[10.1, .5], [12.9, .5], [13.05, -1.7], [13.5, -3.7], [14.45, -5.75], [13.6, -6.65], [11.5, -7.15], [9.35, -6.7], [8.4, -5.8], [9.35, -3.7], [9.85, -1.7]];
      lamina(G, folha, .36, (u, v, w) => { const m = mancha3(u, 0, w, .55), amassado = mancha3(u, 0, w, .95) < .26; return amassado ? C.fer[2] : m < .55 ? C.fer[0] : m < .8 ? C.fer[1] : C.fer[3]; }, (u, w) => w < -5.2, .95);
      for (const [u, w, r, k] of [[10.2, -2.6, .55, 1], [12.4, -3.9, .7, 0], [9.6, -5.3, .45, 3]]) G.mancha(u, w, r, C.oxi[k], C.oxi[4]);
      riscos(G, [[9.4, -6.1, 1.5, -.35], [11.8, -6.4, 1.8, .45], [10.4, -4.4, .5, -.9]], C.fer[4]);
      for (const [u, w] of [[13.75, -4.5], [8.95, -4.6]]) G.forma(u - .4, u + .4, -.5, .5, w - .35, w + .35, (a, v, c) => Math.abs(a - u) + Math.abs(c - w) < .32 ? 0 : undefined);
      /* o martelo de cima */
      G.chapa([[10.5, .4], [12.5, .4], [12.35, 2.15], [12.0, 2.55], [10.95, 2.55], [10.6, 2.15]], .44, (u, v, w, b) => w > 2.2 ? C.aco[3] : b < .2 ? C.fer[4] : metal('fer')(u, v, w));
      rebite(G, 11.5, -2.2, .36, .34, 'oxi', false); rebite(G, 11.5, -3.35, .36, .3, 'oxi', false);
      /* a amarração: voltas no cabo, o xis por cima da chapa e o nó */
      amarrar(G, 9.0, 10.45, .62, .24); amarrar(G, 12.55, 14.0, .62, .24);
      for (const s of [-1, 1]){
        G.linha([9.3, s * .55, .65], [12.9, s * .55, -1.55], .24, corda);
        G.linha([12.9, s * .62, .65], [9.4, s * .62, -1.55], .24, corda);
        G.linha([10.3, s * .5, -1.3], [10.45, s * .5, -2.35], .2, corda);
      }
      G.torno(10.0, 12.9, .66, .22, corda, -1.35, 2);
      no(G, 9.35, -.78, -.35, -1, 2.7);
      enrolar(G, -3.4, 3.2, .62, couroEnrolado(1.05));
      amarrar(G, 3.35, 4.25, .64, .1);
      cordao(G, -4.9, -.7, couroEnrolado(.5), 2.8, -.1);
    }],
    machado_placa:[[-8.8, 22.4, -1.5, 1.5, -9.4, 2.2], G => {
      G.torno(-6.2, 18.2, .62, .68, madeira('mad2'));
      G.torno(-7.0, -6.0, .9, .96, liso('pre', 0), 0, 3);
      /* a lâmina é um pedaço de placa: tinta vermelha, a faixa branca, o alumínio onde descascou e o fio esmerilhado */
      const placa = [[11.2, -.75], [19.5, -.75], [20.75, -2.05], [21.2, -3.5], [21.15, -6.55], [20.1, -8.0], [18.4, -8.55], [12.4, -8.55], [10.75, -8.0], [9.85, -6.55], [9.9, -3.5], [10.4, -2.05]];
      G.chapa(placa, (u, w, b) => w < -7.2 ? Math.min(.28, .08 + b * .2) : .28, (u, v, w, b) => {
        if (w < -7.55) return C.aco[b < .35 ? 4 : mancha3(u, 0, w, .4) < .6 ? 0 : 2];
        if (w < -7.25) return C.aco[3];
        const l = mancha3(u * 1.2, v > 0 ? 3 : -3, w, .42);
        if (l < .06 || b < .16 && l < .5) return C.aco[mancha3(u, 0, w, .25) < .5 ? 3 : 1];
        if (b > .5 && b < .98) return C.bra[l < .16 ? 3 : 0];
        for (const a of [12.6, 14.8, 17.0]){ const x = u - a - Math.abs(w + 4.4) * .62; if (entre(x, 0, .82) && entre(w, -5.75, -3.05)) return C.bra[l < .14 ? 3 : 0]; }
        return tinta('ver', .05, 'fer')(u, v, w);
      });
      G.forma(19.6, 21.4, -.6, .6, -2.4, -.7, (u, v, w) => (u - 19.6) + (w + 2.4) > 2.05 ? 0 : undefined);
      G.linha([20.0, .05, -.95], [21.0, .35, -1.95], .22, liso('aco', 3));                       /* o canto dobrado */
      for (const [u, w, r, k] of [[12.0, -6.7, .75, 0], [17.6, -2.6, .6, 2], [19.6, -5.9, .7, 1], [11.2, -3.2, .45, 4]]) G.mancha(u, w, r, C.oxi[k], C.oxi[2]);
      riscos(G, [[12.4, -2.2, 3.2, -1.5], [15.8, -6.9, 3.1, .75], [18.4, -4.2, 1.9, .3]], C.ver[5]);
      for (const u of [13.4, 17.6]) G.forma(u - .5, u + .5, -.5, .5, -8.75, -8.0, (a, v, c) => Math.abs(a - u) * 1.2 + (c + 8.55) < .42 ? 0 : undefined);
      /* a chapa de reforço com arruelas e parafusos */
      G.chapa([[13.4, 1.15], [17.7, 1.15], [18.05, .3], [17.7, -1.9], [13.4, -1.9], [13.05, .3]], .82, (u, v, w, b) => Math.abs(v) > .62 && b < .22 ? C.fer[4] : metal('fer')(u, v, w));
      for (const [u, w] of [[14.1, .35], [17.0, .35], [14.1, -1.15], [17.0, -1.15]]){ rebite(G, u, w, .82, .48, 'aco'); }
      for (const u of [12.2, 18.9]) rebite(G, u, -2.35, .28, .36, 'aco');
      G.mancha(15.6, -.4, .65, C.oxi[0], C.oxi[2]);
      G.torno(18.0, 18.6, .68, .74, anelDeToco(0));
      enrolar(G, 11.4, 13.0, .66, fitaEnrolada(.58, 'fit'), .16); amarrar(G, 10.2, 11.35, .64, .17); no(G, 10.7, -.82, -.2, -1, 2.3);
      enrolar(G, -4.4, 3.4, .66, fitaEnrolada(1.1, 'pre'));
      G.caminho([[3.2, -.9, -.2], [3.7, -.98, -1.1], [3.35, -1.0, -1.9]], .17, liso('pre', 1), .09);
    }],
    machado_bombeiro:[[-9.6, 21.2, -1.4, 1.4, -8, 6], G => {
      G.torno(-7.2, 18.2, u => interp([[-7.2, .68], [-5, .56], [8, .6], [14, .66]], u), u => interp([[-7.2, .82], [-5, .64], [8, .68], [14, .76]], u), (u, v, w) => { const m = mancha3(u, v, w, .75); return Math.abs(v) < .12 && w > .4 ? C.ama[5] : mancha3(u * 1.4, v, w, .3) < .028 ? C.ama[4] : m < .7 ? C.ama[0] : m < .86 ? C.ama[1] : C.ama[2]; }, 0, 2.5);
      G.torno(-8.2, -7.0, .86, 1.0, liso('pre', 0), 0, 3); G.torno(-8.35, -8.15, .6, .7, liso('pre', 3));
      for (const u of [5.8, 7.2, 8.6]){ G.torno(u, u + .55, .66, .76, liso('pre', 0), 0, 2.5); G.torno(u + .17, u + .38, .7, .8, liso('ama', 4), 0, 2.5); }
      const V = tinta('ver', .055, 'aco');
      /* o olho, a lâmina de baixo e o bico de cima */
      G.chapa([[14.4, -1.25], [19.2, -1.25], [19.0, 1.2], [14.6, 1.2]], .66, (u, v, w, b) => b < .18 ? C.ver[3] : V(u, v, w));
      const folha = [[14.9, -1.0], [18.55, -1.0], [18.8, -2.7], [19.55, -4.2], [20.45, -5.35], [19.9, -6.35], [18.5, -6.95], [16.8, -7.2], [15.1, -6.95], [13.7, -6.35], [13.15, -5.35], [14.1, -4.2], [14.75, -2.7]];
      lamina(G, folha, .52, V, (u, w) => w < -5.1, .95);
      G.pintar(13, 20.6, -.8, .8, -5.55, -5.25, C.ver[4]);
      G.chapa([[15.6, 1.1], [18.0, 1.1], [17.55, 2.5], [17.15, 3.9], [16.7, 5.55], [16.45, 3.9], [16.1, 2.5]], (u, w, b) => Math.min(.46, .1 + b * .5), (u, v, w) => w > 4.4 ? C.aco[w > 5.0 ? 4 : 0] : w > 4.1 ? C.aco[3] : V(u, v, w));
      G.pintar(15.2, 18.6, -.8, .8, -2.75, -2.4, (u, v, w) => mancha3(u, 0, w, .35) < .14 ? undefined : C.bra[0]);
      G.pintar(15.6, 18.2, -.8, .8, -3.3, -3.05, C.bra[1]);
      for (const [u, w] of [[15.35, -.1], [18.25, -.1]]) rebite(G, u, w, .66, .38, 'aco');
      G.torno(18.9, 19.55, .5, .8, anelDeToco(0), 0, 2.5); G.torno(19.3, 19.75, .14, .86, liso('aco', 3), 0, 4);
      for (const [u, w, r] of [[14.6, -4.5, .5], [18.4, -3.9, .42], [18.5, .6, .34]]) G.mancha(u, w, r, C.oxi[0], C.oxi[4]);
      riscos(G, [[14.5, -5.9, 2.2, -.55], [17.9, -6.45, 1.7, .6], [16.8, -1.8, 1.1, -1.5], [4.6, .3, .9, .06]], C.ver[5]);
      for (const u of [-4.6, 3.55]) G.torno(u, u + .35, .74, .84, liso('aco', 3), 0, 2.5);
      enrolar(G, -4.4, 3.4, .62, (u, v, w) => { const x = fra(u / .62); return x < .22 ? C.pre[4] : x < .4 ? C.pre[3] : mancha3(u, v, w, .5) < .2 ? C.pre[1] : C.pre[0]; }, .2);
      cordao(G, -7.7, -.8, corda, 2.6, 0);
    }],
    foice:[[-8.2, 20.6, -1.4, 1.4, -3.8, 9.6], G => {
      G.torno(-6.2, 14.2, u => interp([[-6.2, .66], [-4.5, .58], [14.2, .66]], u), u => interp([[-6.2, .72], [-4.5, .6], [14.2, .68]], u), madeira('mad2'));
      G.torno(-6.95, -6.1, .84, .88, madeira('mad'), 0, 2.4); G.torno(-7.05, -6.9, .6, .64, anelDeToco(0));
      /* a lâmina curva: o lado de dentro é o que corta */
      const meio = [[14.7, .1, 1.1], [16.5, .95, 1.55], [17.65, 2.2, 1.75], [18.35, 3.7, 1.7], [18.4, 5.2, 1.6], [17.75, 6.5, 1.45], [16.6, 7.55, 1.25], [15.1, 8.25, 1.0], [13.4, 8.4, .95], [11.7, 8.1, .8], [9.9, 7.35, .38]];
      const fora = [], dentro = [];
      meio.forEach(([u, w, l], i) => {
        const [a, b] = [meio[Math.max(0, i - 1)], meio[Math.min(meio.length - 1, i + 1)]], dx = b[0] - a[0], dy = b[1] - a[1], t = Math.hypot(dx, dy) || 1;
        fora.push([u + dy / t * l / 1.7, w - dx / t * l / 1.7]); dentro.push([u - dy / t * l / 1.7, w + dx / t * l / 1.7]);
      });
      const distDe = (lista, u, w) => Math.min(...lista.map(([a, b], i) => { if (!i) return 1e9; const [x, y] = lista[i - 1], dx = a - x, dy = b - y, s = Math.max(0, Math.min(1, ((u - x) * dx + (w - y) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(u - x - dx * s, w - y - dy * s); }));
      lamina(G, [...fora, ...dentro.reverse()], .26, (u, v, w, b) => { const f = distDe(fora, u, w); if (f < .3) return C.fer[mancha3(u, v, w, .5) < .7 ? 0 : 4]; const m = mancha3(u, 0, w, .6); return m < .55 ? C.fer[1] : m < .8 ? C.fer[3] : C.fer[0]; }, (u, w) => distDe(dentro, u, w) < distDe(fora, u, w), .66);
      for (const [u, w, r, k] of [[17.6, 3.2, .75, 0], [16.4, 6.8, .62, 2], [12.8, 8.1, .5, 1], [18.5, 5.3, .38, 4]]) G.mancha(u, w, r, C.oxi[k], C.oxi[2]);
      riscos(G, [[17.2, 1.9, .65, 1.7], [15.6, 7.6, -1.9, .75]], C.fer[4]);
      G.forma(15.8, 17.2, -.5, .5, 5.5, 6.4, (u, v, w) => Math.hypot(u - 16.65, w - 6.0) < .32 ? 0 : undefined);
      /* a argola de ferro com os rebites e o arame */
      G.torno(12.5, 15.6, u => interp([[12.5, .8], [13.2, .9], [15.6, .6]], u), u => interp([[12.5, .84], [13.2, .96], [15.6, .86]], u), metal('fer'), 0, 2.6);
      for (const u of [12.65, 14.35]) G.torno(u, u + .35, .98, 1.02, liso('fer', 4), 0, 2.6);
      rebite(G, 13.35, 0, .9, .34, 'aco'); rebite(G, 15.0, .25, .66, .28, 'aco');
      G.mancha(13.9, -.4, .55, C.oxi[0], C.oxi[2]);
      for (let u = 10.25; u < 12.45; u += .36) G.torno(u, u + .22, .86, .9, (a, v, w) => mancha3(a, v, w, .3) < .25 ? C.oxi[0] : C.aco[3]);
      G.caminho([[10.4, -.9, .1], [9.8, -1.15, -.5], [10.2, -1.3, -1.0]], .12, liso('aco', 3), .06);
      enrolar(G, -3.6, 3.4, .62, couroEnrolado(1.1));
      amarrar(G, 4.1, 5.0, .62, .13); cordao(G, -6.4, -.78, couroEnrolado(.5), 2.7, 0);
      riscos(G, [[5.6, .2, 3.4, .1], [-5.2, -.15, 1.1, .1]], C.mad2[5]);
    }],
    enxada:[[-9.6, 21.4, -4.2, 4.2, -9, 2.6], G => {
      G.torno(-8.2, 19.2, .62, .66, madeira('mad'));
      G.torno(-9.0, -8.0, .84, .88, madeira('mad2'), 0, 2.4); G.torno(-9.1, -8.95, .6, .64, anelDeToco(0));
      G.torno(16.4, 19.9, u => interp([[16.4, .78], [17.2, .98], [19.9, .94]], u), u => interp([[16.4, .8], [17.2, 1.04], [19.9, 1.02]], u), metal('fer'), 0, 2.5);
      G.torno(16.4, 16.75, .96, 1.0, liso('fer', 4), 0, 2.4);
      G.torno(19.7, 20.65, .52, .54, anelDeToco(0), 0, 2.4); G.torno(20.2, 20.85, .12, .62, liso('aco', 3), 0, 4);
      rebite(G, 17.4, 0, .94, .34, 'aco');
      /* o pescoço e a chapa: fica no plano v-w; fina no gume de baixo */
      G.forma(17.2, 19.4, -1.35, 1.35, -2.5, -.7, (u, v, w) => Math.abs(v) < 1.3 - (-.7 - w) * .05 && Math.abs(u - 18.3) < .9 - (-.7 - w) * .2 ? metal('fer')(u, v, w) : undefined);
      G.forma(17.4, 19.2, -3.75, 3.75, -8.2, -2.1, (u, v, w) => {
        const meiaV = interp([[-8.2, 3.62], [-5, 3.58], [-4.1, 3.0], [-2.1, 1.7]], w);
        if (Math.abs(v) > meiaV) return undefined;
        const fio = -8.1 + Math.abs(v) * .03, h = w - fio;
        if (h < 0) return undefined;
        const meiaU = h < 1.0 ? .12 + h * .3 : .44;
        if (Math.abs(u - 18.3) > meiaU) return undefined;
        if (h < .42) return C.aco[4]; if (h < .95) return C.aco[mancha3(u, v, w, .5) < .65 ? 0 : 2]; if (h < 1.2) return C.fer[3];
        if (meiaV - Math.abs(v) < .25) return C.fer[4];
        if (Math.abs(Math.abs(v) - 1.25) < .16 && w > -5) return C.fer[3];
        return metal('fer')(u, v, w);
      });
      for (const [v, w, r, k] of [[-1.9, -5.4, .95, 0], [2.4, -4.5, .75, 2], [.4, -6.3, .55, 1], [-2.9, -6.6, .45, 3]]) G.pintar(17.4, 19.2, v - r * 1.4, v + r * 1.4, w - r, w + r, (u, a, c) => Math.hypot((a - v) / 1.3, c - w) / r + mancha3(0, a, c, .42) * .6 < .95 ? C.oxi[k] : undefined);
      for (const [v, w] of [[-2.4, -7.5], [0, -7.35], [2.4, -7.55]]) G.pintar(17.4, 19.2, v - .35, v + .35, w - .6, w, C.aco[2]);
      for (const v of [-1.45, 1.55]) G.forma(17.5, 19.1, v - .32, v + .32, -8.4, -7.7, (u, a, c) => Math.abs(a - v) + (c + 8.1) < .28 ? 0 : undefined);
      G.pintar(17.4, 19.2, -3.2, -1.6, -3.6, -3.0, (u, v, w) => mancha3(u, v, w, .3) < .5 ? C.mad2[3] : undefined);
      for (const v of [-.62, .62]) { G.linha([17.55, v, -2.5], [17.2, v, -2.5], .3, liso('aco', 1)); }
      enrolar(G, -3.6, 3.6, .62, fitaEnrolada(1.15, 'pan'));
      amarrar(G, 13.9, 16.2, .64, .2); no(G, 14.6, -.86, -.2, -1, 2.8);
      riscos(G, [[5, .25, 4.2, .05], [-7.2, -.1, 2.6, .12]], C.mad[5]);
    }],
    serrote:[[-4.4, 22, -1.1, 1.1, -4.8, 3.6], G => {
      /* a lâmina com os dentes em serra, um para cada lado */
      const folha = [[2.6, -1.55], [20.7, -1.0], [21.4, -.3], [21.4, .9], [20.6, 1.35], [2.6, 2.35]];
      G.chapa(folha, .14, (u, v, w, b) => { const m = mancha3(u, 0, w, .95), p = mancha3(u, 0, w, .26); return p < .04 ? C.oxi[4] : w < -1.0 + (u - 3) * .02 ? C.aco[1] : m < .52 ? C.aco[3] : m < .8 ? C.aco[5] : C.aco[1]; });
      for (let u = 3.4, i = 0; u < 20.5; u += .98, i++){
        const base = -1.55 + (u - 2.6) * .0304, v = i % 2 ? .13 : -.13;
        G.chapa([[u, base + .12], [u + .98, base + .15], [u + .78, base - .95]], .0, liso('aco', 0));
        G.forma(u, u + .98, v - .15, v + .15, base - 1.0, base + .16, (a, b, w) => { const t = (base + .15 - w) / 1.1; return a >= u + t * .76 && a <= u + .98 - t * .18 ? C.aco[t > .66 ? 4 : t > .35 ? 2 : 0] : undefined; });
      }
      for (const [u, w, r, k] of [[6.4, -.2, 1.05, 0], [11.8, .55, 1.3, 2], [15.9, -.35, .9, 1], [19.0, .5, .75, 4], [8.9, 1.5, .55, 3], [4.6, 1.2, .6, 4]]) G.mancha(u, w, r, C.oxi[k], C.oxi[2], -.2, .2);
      riscos(G, [[5, .8, 4.4, -.1], [12.6, -.75, 4.6, .2], [16.8, 1.0, 2.8, -.15]], C.aco[0], -.2, .2);
      G.forma(19.7, 20.9, -.3, .3, -.1, .9, (u, v, w) => Math.hypot(u - 20.3, w - .4) < .38 ? 0 : undefined);
      G.chapa([[3.2, 1.85], [20.4, 1.05], [20.4, 1.35], [3.2, 2.3]], .22, (u, v, w) => mancha3(u, v, w, .5) < .3 ? C.oxi[2] : C.fer[0]);
      /* o cabo de madeira com o vão para os dedos e os parafusos de latão */
      const punho = [[-2.6, -2.75], [-.4, -2.5], [1.6, -1.7], [3.5, -1.75], [4.1, -.5], [3.3, .3], [4.35, 1.3], [3.9, 2.65], [1.4, 3.05], [-1.4, 2.85], [-3.1, 2.2], [-2.55, 1.15], [-3.2, .1], [-2.85, -1.2], [-3.4, -2.2]];
      G.chapa(punho, (u, w, b) => Math.min(.72, .34 + b * .55), (u, v, w, b) => b < .17 ? C.mad[5] : madeira('mad')(u, v, w * 1.4));
      G.chapa([[-1.55, -1.25], [.35, -1.2], [1.35, -.55], [1.25, .95], [.1, 1.45], [-1.5, 1.35], [-1.95, .2]], 3, () => 0);
      for (const [u, w] of [[2.35, -.95], [2.5, 1.85], [-1.9, 2.0]]) rebite(G, u, w, .66, .42, 'lat');
      G.pintar(-3.5, -1.8, -1, 1, -1.6, .9, fitaEnrolada(.55, 'fit'));
      G.mancha(.4, 2.2, .6, C.mad2[0], C.mad[3]); G.mancha(-.8, -2.0, .5, C.mad2[1], C.mad[3]);
    }],
    machadinha_tatica:[[-9, 15.4, -1.2, 1.2, -6.6, 5], G => {
      G.torno(-4.9, 12.8, u => interp([[-4.9, .54], [3.4, .56], [6, .48], [12.8, .56]], u), u => interp([[-4.9, .72], [-2, .6], [1.5, .68], [3.4, .6], [6, .56], [12.8, .66]], u), (u, v, w) => Math.abs(v) < .1 && Math.abs(w) < .3 ? C.fer[0] : mancha3(u, v, w, .5) < .78 ? C.pol[0] : C.pol[1], 0, 2.8);
      /* a empunhadura emborrachada, com os sulcos dos dedos */
      G.torno(-3.9, 3.3, u => .68 - (fra((u + 3.9) / 1.44) < .28 ? .1 : 0), u => .86 - (fra((u + 3.9) / 1.44) < .28 ? .14 : 0), (u, v, w) => { const x = fra((u + 3.9) / 1.44); return x < .28 ? C.pre[4] : Math.abs(v) > .45 && (Math.floor(u / .3) + Math.floor(w / .3)) % 2 ? C.pre[3] : C.pre[0]; }, 0, 2.8);
      for (const u of [-4.15, 3.35]) G.torno(u, u + .4, .74, .94, liso('caq', 1), 0, 2.8);
      G.torno(-5.75, -4.8, .64, .86, metal('fer'), 0, 3);
      G.forma(-5.55, -4.95, -.9, .9, -.3, .3, (u, v, w) => Math.hypot(u + 5.28, w) < .24 ? 0 : undefined);
      G.caminho([[-5.35, -.55, 0], [-6.1, -.5, -.9], [-6.55, -.2, -2.4], [-6.15, .15, -3.2], [-5.55, .35, -2.0], [-5.28, .55, -.1]], .15, (u, v, w) => C.lon[fra(w * 1.9 + u) < .4 ? 1 : 2]);
      G.torno(-6.55, -5.85, .34, .3, (u, v, w) => C.lon[fra(u * 3.2) < .3 ? 3 : 0], -3.15);
      G.linha([-6.35, 0, -3.35], [-6.75, 0, -4.4], .14, liso('lon', 0), .08);
      /* a cabeça preta: a lâmina com o furo, o fio claro e o bico */
      const preto_ = (u, v, w) => { const m = mancha3(u, v, w, .6); return m < .66 ? C.pre[0] : m < .86 ? C.pre[1] : C.pre[3]; };
      G.chapa([[9.8, -1.3], [14.0, -1.3], [13.95, 1.25], [9.9, 1.25]], .5, (u, v, w, b) => b < .17 ? C.fer[2] : preto_(u, v, w));
      lamina(G, [[10.3, -1.1], [13.5, -1.1], [13.55, -2.5], [14.1, -3.9], [14.75, -5.25], [13.6, -5.85], [12.0, -6.1], [10.4, -5.85], [9.2, -5.25], [9.85, -3.9], [10.35, -2.5]], .3, preto_, (u, w) => w < -4.9, .72);
      G.forma(11.0, 12.9, -.6, .6, -3.45, -1.75, (u, v, w) => Math.hypot(u - 11.95, w + 2.6) < .62 ? 0 : undefined);
      G.pintar(10.8, 13.1, -.6, .6, -3.6, -1.6, (u, v, w) => Math.hypot(u - 11.95, w + 2.6) < .92 ? C.fer[2] : undefined);
      G.chapa([[11.05, 1.15], [12.85, 1.15], [12.55, 2.6], [12.2, 3.9], [11.7, 4.75], [11.55, 3.5], [11.2, 2.4]], (u, w, b) => Math.min(.3, .08 + b * .4), (u, v, w) => w > 4.0 ? C.aco[w > 4.4 ? 4 : 0] : preto_(u, v, w));
      for (const [u, w] of [[10.55, 0], [13.25, 0]]){ rebite(G, u, w, .5, .4, 'aco', false); for (const s of [-1, 1]) G.pintar(u - .14, u + .14, ...[s * .62, s * .95].sort((a, b) => a - b), w - .14, w + .14, C.fer[5]); }
      G.pintar(10.2, 13.6, -.6, .6, -4.55, -4.35, C.fer[2]);
      riscos(G, [[10.4, -5.2, 1.5, -.35], [12.9, -5.35, 1.0, .3], [12.7, -3.7, .5, -.85]], C.fer[0]);
      G.torno(6.0, 8.7, .66, .76, (u, v, w) => C.caq[fra(u / .52) < .18 ? 3 : mancha3(u, v, w, .45) < .25 ? 1 : 0], 0, 3);
      rebite(G, 7.3, 0, .66, .26, 'fer', false);
    }],
    faca_combate:[[-6.6, 14.2, -1.2, 1.2, -4.6, 2.2], G => {
      /* a lâmina escura: o fio claro embaixo, a serrilha nas costas, o sulco e o contrafio na ponta */
      lamina(G, [[3.4, -1.0], [8.5, -.98], [10.8, -.82], [12.5, -.3], [13.65, .45], [12.35, .72], [11.0, 1.0], [3.4, 1.02]], .22, (u, v, w) => {
        if (entre(w, .18, .46) && entre(u, 4.6, 10.2)) return Math.abs(w - .32) < .08 ? C.pre[4] : C.fer[3];
        if (u > 11.2 && w > .5) return C.aco[3];
        return mancha3(u, v, w, .7) < .7 ? C.fer[3] : C.fer[5];
      }, (u, w) => w < -.1 && !(u < 4.0), .56);
      for (let u = 4.25; u < 7.2; u += .62){ G.chapa([[u, .9], [u + .5, .9], [u + .12, 1.5]], .14, liso('fer', 4)); }
      riscos(G, [[7.6, -.35, 2.2, .3], [10.2, .05, 1.2, -.15], [5.1, -.2, 1.0, .1]], C.aco[1]);
      G.pintar(12.9, 13.75, -.4, .4, .2, .7, C.aco[4]);
      /* a guarda, o cabo com os anéis e o pomo */
      G.chapa([[2.65, -1.65], [3.2, -1.75], [3.6, -1.35], [3.45, -.7], [3.6, .9], [3.25, 1.65], [2.7, 1.55], [2.8, 0]], .56, (u, v, w, b) => b < .17 ? C.aco[3] : metal('fer')(u, v, w));
      G.torno(-3.1, 2.8, u => interp([[-3.1, .66], [-1.5, .58], [.6, .66], [2.8, .56]], u), u => interp([[-3.1, .84], [-1.5, .68], [.6, .82], [2.8, .66]], u), (u, v, w) => mancha3(u, v, w, .5) < .75 ? C.pol[0] : C.pol[1], 0, 2.6);
      for (let u = -2.45; u < 2.3; u += .94) G.torno(u, u + .26, interp([[-3.1, .78], [-1.5, .68], [.6, .78], [2.8, .66]], u), interp([[-3.1, .98], [-1.5, .8], [.6, .94], [2.8, .78]], u), liso('pre', 2), 0, 2.6);
      G.chapa([[-3.95, -.82], [-3.0, -.9], [-3.0, .9], [-3.95, .82], [-4.2, .2], [-4.2, -.2]], .7, (u, v, w, b) => b < .18 ? C.aco[1] : metal('fer')(u, v, w));
      rebite(G, -3.55, 0, .7, .26, 'aco', false); rebite(G, 2.1, -.2, .55, .22, 'aco', false);
      G.forma(-3.95, -3.45, -.9, .9, -.72, -.3, (u, v, w) => Math.hypot(u + 3.72, w + .5) < .2 ? 0 : undefined);
      G.caminho([[-3.72, -.55, -.5], [-4.5, -.45, -1.4], [-5.1, -.2, -2.7], [-4.7, .15, -3.3], [-4.15, .35, -2.0], [-3.72, .55, -.55]], .14, (u, v, w) => C.lon[fra(w * 1.9 + u) < .4 ? 1 : 2]);
      G.linha([-4.9, 0, -3.3], [-5.25, 0, -4.25], .16, liso('lon', 0), .08);
      G.torno(-5.1, -4.45, .32, .28, (u) => C.lon[fra(u * 3.2) < .3 ? 3 : 0], -3.25);
    }],
    lanca:[[-23.4, 39.2, -1.9, 2.2, -5.4, 2.4], G => {
      /* o cabo de vassoura, com a tinta antiga que sobrou */
      G.torno(-21.2, 27, .56, .56, (u, v, w) => {
        const faixa = entre(u, -17.5, -15.8) || entre(u, 12.6, 13.4);
        if (faixa && mancha3(u, v, w, .4) > .22) return C.ver[mancha3(u, v, w, .7) < .7 ? 0 : 1];
        if ((u < -10 || u > 15) && mancha3(u * .4, v, w, .7) < .12) return C.lon[1];
        return madeira('mad')(u, v, w);
      }, 0, 2);
      for (const u of [-14, -9.5, 11, 17]){ G.torno(u, u + .22, .6, .6, liso('mad', 4), 0, 2); }
      G.torno(-22.15, -21.1, .76, .76, metal('fer'), 0, 3); G.torno(-22.35, -22.1, .46, .46, liso('oxi', 0)); G.torno(-21.4, -21.15, .84, .84, liso('fer', 4), 0, 3);
      rebite(G, -21.65, 0, .74, .24, 'aco', false);
      /* a faca amarrada de lado: o cabo dela e a lâmina */
      G.torno(23.9, 28.9, .3, .46, (u, v, w) => madeira('mad2')(u, v, w - .8), .8, 3);
      for (const u of [25.2, 26.6]) rebite(G, u, .8, .28, .24, 'lat', false);
      G.chapa([[27.6, -.7], [28.3, -.72], [28.4, 1.35], [27.6, 1.3]], .34, metal('fer'));
      lamina(G, [[28.2, -.58], [34.6, -.62], [36.6, -.2], [38.4, .38], [36.7, .78], [34.8, 1.08], [28.2, 1.02]], .22, (u, v, w) => {
        if (entre(w, .28, .54) && entre(u, 29.2, 34.2)) return C.fer[1];
        return mancha3(u, v, w, .6) < .68 ? C.aco[3] : mancha3(u, v, w, .3) < .2 ? C.fer[0] : C.aco[1];
      }, (u, w) => w < .08, .52);
      for (const [u, w, r] of [[29.6, .75, .5], [33.2, .0, .34], [35.2, .55, .3]]) G.mancha(u, w, r, C.oxi[0], C.oxi[2]);
      riscos(G, [[29.4, .05, 3.4, .12], [33.6, .75, 2.0, -.2]], C.aco[0]);
      /* a amarração em duas cordas, a fita, os nós e os trapos */
      amarrar(G, 23.6, 27.7, .62, .26, .28);
      G.torno(23.6, 27.7, .46, .24, corda, .95, 2);
      for (const s of [-1, 1]){ G.linha([24.2, s * .8, -.3], [26.9, s * .8, 1.15], .17, corda); G.linha([26.9, s * .85, -.3], [24.2, s * .85, 1.15], .17, corda); }
      no(G, 23.9, -.95, -.15, -1, 3.0);
      enrolar(G, 21.3, 22.75, .56, fitaEnrolada(.5, 'pan'), .18);
      for (const [lado, comp] of [[-1, 4.2], [1, 3.1]]) G.forma(20.6, 23, lado > 0 ? .62 : -1.0, lado > 0 ? 1.0 : -.62, -comp - .6, 0, (u, v, w) => { const meio = 21.9 + lado * .15 - (-w) * .2 + Math.sin(-w * 1.5) * .18; return Math.abs(u - meio) < .42 - (-w) * .03 && w > -comp - fra(u * 3.4) * .6 ? C.pan[fra(w * 1.8 + u * .6) < .24 ? 1 : lado > 0 ? 2 : 0] : undefined; });
      enrolar(G, -3.4, 3.4, .56, fitaEnrolada(1.15, 'fit'));
      G.mancha(-1, -.1, .55, C.fit[3], C.fit[1]); G.mancha(2.2, .15, .4, C.mad2[0], C.fit[3]);
      riscos(G, [[-19.6, .2, 4.6, .02], [5.2, -.2, 4.4, .02], [13.9, .25, 2.4, 0]], C.mad[5]);
    }],
    forcado:[[-23.4, 38, -5.4, 5.4, -4.6, 2.4], G => {
      G.torno(-21.2, 24.2, .58, .58, madeira('mad'), 0, 2);
      G.torno(-22.2, -21.1, .78, .78, metal('fer'), 0, 3); G.torno(-22.4, -22.15, .5, .5, liso('fer', 3));
      /* o encaixe de ferro */
      G.torno(22.4, 26.2, u => interp([[22.4, .68], [23.4, .84], [26.2, .72]], u), u => interp([[22.4, .68], [23.4, .84], [26.2, .72]], u), metal('fer'), 0, 2.2);
      for (const u of [22.5, 23.7]) G.torno(u, u + .35, .96, .96, liso('fer', 4), 0, 2.2);
      rebite(G, 24.8, 0, .8, .32, 'aco');
      /* a travessa curva e os quatro dentes, que afinam e sobem de leve */
      G.caminho([[26.7, -4.05, .1], [25.95, -2.7, 0], [25.7, 0, 0], [25.95, 2.7, 0], [26.7, 4.05, .1]], .52, metal('fer'));
      for (const v of [-4.05, -1.35, 1.35, 4.05]){
        const u0 = Math.abs(v) > 2 ? 26.6 : 25.9;
        G.caminho([[u0, v, .05], [29, v, -.1], [31.6, v, -.05], [33.6, v * 1.01, .2], [35.1, v * 1.015, .5]], .42, (u, a, w) => a > v + .12 && u < 33 ? C.fer[4] : metal('fer')(u, a, w), .25);
        G.linha([35.0, v * 1.015, .48], [36.9, v * 1.02, .95], .25, (u) => C.aco[u > 36.1 ? 4 : 1], .07);
        G.linha([u0 - .2, v, .05], [u0 + .5, v, .02], .56, liso('fer', 3));
      }
      for (const v of [-2.7, 0, 2.7]) for (const d of [-.5, .5]) G.linha([25.85, v + d, .3], [25.85, v + d, -.3], .24, (u, a, w) => mancha3(u, a, w, .22) < .5 ? C.fer[4] : C.fer[3]);
      for (const [v, u, r, k] of [[-4.05, 28.6, .7, 0], [1.35, 31.4, .8, 2], [4.05, 27.6, .55, 1], [-1.35, 33.2, .45, 0]]) G.pintar(u - r * 1.6, u + r * 1.6, v - .6, v + .6, -.7, .7, (a, b, w) => mancha3(a, b, w, .4) < .6 && Math.abs(a - u) < r * 1.4 ? C.oxi[k] : undefined);
      G.pintar(25.2, 26.4, -.9, .2, -.7, .7, (u, v, w) => mancha3(u, v, w, .35) < .5 ? C.oxi[2] : undefined);
      amarrar(G, 19.5, 22.4, .58, .2); no(G, 20.4, -.8, -.2, -1, 3.1);
      G.forma(20.9, 22.4, -1.05, -.65, -3.4, 0, (u, v, w) => Math.abs(u - 21.6 + w * .22) < .45 + w * .04 && w > -3 - fra(u * 3.7) * .5 ? C.pan[fra(w * 1.7 + u) < .22 ? 1 : 0] : undefined);
      enrolar(G, -3.4, 3.4, .58, couroEnrolado(1.1));
      riscos(G, [[-19.4, .2, 5.2, .02], [5.4, -.2, 5.6, .02], [-12, -.3, 3.4, .05]], C.mad[5]);
      for (const u of [-14.5, 9.2]) G.mancha(u, .15, .45, C.mad2[0], C.mad[3]);
    }],
  };

  /* ================================================================ ARCO, ESTILINGUE E BESTAS. Só aparência.
     O arco e o estilingue têm a mesma escultura no acervo, na primeira e na terceira pessoa. */

  /* a curva do arco. q = quanto a corda está puxada: as pontas dobram mais para trás */
  function formaDoArco(q){
    const meia = (.5 - .03 * q) / ESCALA, fundo = (.125 + .085 * q) / ESCALA, reto = .075 / ESCALA;
    const cw = u => { const t = Math.max(0, Math.min(1, (Math.abs(u) - reto) / (meia - reto))); return -fundo * Math.pow(t, 1.65) + (t > .9 ? (t - .9) * .22 / ESCALA : 0); };
    return {meia, cw};
  }
  function esculpirArco(G, q, comCorda){
    const {meia, cw} = formaDoArco(q);
    const rv = u => interp([[0, .56], [3, .56], [5, .6], [9, .5], [meia - 1, .3]], Math.abs(u));
    const rw = u => interp([[0, .62], [2.6, .56], [4.4, .4], [9, .36], [meia - 1, .25]], Math.abs(u));
    const anel = (a, b, extra, pinta, quina = 2.4) => G.torno(a, b, u => rv(u) + extra, u => rw(u) + extra, pinta, cw, quina);
    /* a haste: madeira escura na barriga, uma lâmina clara colada nas costas. As cores acompanham a curva */
    const grao = madeira('mad'), claro = madeira('tab');
    G.torno(-meia, meia, rv, rw, (u, v, w) => { const z = w - cw(u); if (z < -rw(u) * .42) return claro(u, v * 1.5, z * 1.5); if (z < -rw(u) * .24) return C.mad2[4]; return grao(u * .8 + 31, v * 1.5, z * 1.8); }, cw, 3);
    /* os nós da madeira e a casca que sobrou */
    for (const [u0, alto, k] of [[-12.1, .3, 4], [-7.6, -.2, 3], [7.9, .25, 4], [11.4, -.15, 3], [13.8, .1, 4]])
      G.pintar(u0 - 1, u0 + 1, -1, 1, -9, 2, (u, v, w) => { const d = Math.hypot((u - u0) / 2.1, (w - cw(u) - alto) / .6); return d < .24 ? C.mad2[k] : d < .4 ? C.mad2[1] : undefined; });
    /* o cabo: couro em espiral, o ressalto de madeira por cima e os frisos de corda */
    G.torno(-3.05, 1.55, .6, .72, couroEnrolado(.66), cw, 2.3);
    G.torno(1.55, 2.7, .52, .56, (u, v, w) => madeira('mad2')(u, v * 1.6, w * 1.6), cw, 2.6);
    for (const [a, b] of [[-3.55, -3.05], [2.7, 3.15]]){ anel(a, b, .17, (u, v, w) => C.cor[fra(u * 3.4) < .4 ? 3 : 0]); }
    G.torno(1.5, 1.72, .68, .78, liso('lat', 1), 0, 2.4); G.torno(-3.1, -2.88, .68, .78, liso('lat', 1), 0, 2.4);
    /* o apoio da flecha, do lado esquerdo */
    G.linha([1.72, .46, .05], [1.72, .98, .12], .17, corda); G.linha([1.72, .96, .12], [2.15, .92, .12], .15, liso('cor', 3));
    /* o selo branco no cabo, com duas marcas */
    G.pintar(.2, 1.2, .3, 1, -.35, .3, (u, v, w) => Math.abs(w + .02) < .1 && u > .45 && u < .95 ? C.ver[0] : C.bra[mancha3(u, v, w, .4) < .25 ? 1 : 0]);
    for (const s of [-1, 1]){
      const faixa = (a, b) => s > 0 ? [a, b] : [-b, -a];
      /* a amarração de corda onde a haste começa a dobrar */
      for (let u = 3.65; u < 4.75; u += .36) anel(...faixa(u, u + .27), .2, (a, v, w) => C.cor[Math.floor((a + 40) * 5.5 + v * 3) % 3 === 0 ? 1 : 0]);
      /* as fitas que seguram a madeira rachada */
      for (const [u, larg] of [[6.3, .75], [9.7, .55], [12.7, .55]]) anel(...faixa(u, u + larg), .13, fitaEnrolada(.42, 'pre'));
      anel(...faixa(10.4, 10.72), .15, liso(s > 0 ? 'ver' : 'bra', 0));
      /* o reforço antes da ponta e o encaixe de chifre, com o sulco da corda */
      for (let u = meia - 2.15; u < meia - .85; u += .34) anel(...faixa(u, u + .25), .17, (a, v, w) => C.cor[fra(a * 2.7) < .35 ? 3 : 2]);
      G.torno(...faixa(meia - .85, meia + .3), u => interp([[meia - .85, .44], [meia - .2, .36], [meia + .3, .2]], Math.abs(u)), u => interp([[meia - .85, .42], [meia - .2, .34], [meia + .3, .2]], Math.abs(u)), (u, v, w) => C.pre[Math.abs(Math.abs(u) - (meia - .35)) < .12 ? 4 : mancha3(u, v, w, .3) < .35 ? 3 : 0], cw, 2.4);
      G.torno(...faixa(meia + .25, meia + .55), .22, .22, liso('tab', 5), cw, 2.2);
    }
    /* o pano vermelho pendurado no cabo, esgarçado */
    G.linha([-3.3, -.72, cw(-3.3)], [-3.35, -.86, cw(-3.3) - .2], .36, liso('pan', 1));
    for (const [dw, comp, k] of [[-.1, 2.7, 0], [-.62, 1.9, 2]])
      G.forma(-3.35 - comp, -3.3, -1.0, -.72, -1.6, .4, (u, v, w) => { const desce = -3.35 - u, meio = dw - desce * .2 + Math.sin(desce * 2.1) * .12; return Math.abs(w - meio) < .27 - desce * .035 && desce < comp - fra(w * 3.7) * .5 ? C.pan[fra(u * 1.9 + w) < .22 ? 1 : k] : undefined; });
    /* o amuleto: um cordão com duas penas presas perto da ponta de cima */
    const au = meia - 1.9, aw = cw(au);
    G.fio([[au, -.45, aw], [au - 1.1, -.85, aw - .25], [au - 2.2, -.95, aw - .35]], C.cou[1]);
    G.linha([au - 2.15, -.95, aw - .35], [au - 2.35, -.95, aw - .38], .26, liso('lat', 0));
    for (const [dw, comp, f] of [[-.15, 2.2, 'bra'], [-.7, 1.7, 'ver']]){
      G.fio([[au - 2.3, -.95, aw - .35], [au - 2.3 - comp, -.95, aw - .35 + dw]], C.cou[3]);
      G.forma(au - 2.4 - comp, au - 2.55, -1.15, -.75, aw - 1.9, aw + .5, (u, v, w) => { const t = (au - 2.55 - u) / comp, meio = aw - .35 + dw * t, larg = .38 * Math.sin(Math.min(1, t * 1.15) * Math.PI) + .05; return t >= 0 && t <= 1 && Math.abs(w - meio) <= larg && !(Math.floor(t * 9) % 4 === 3 && Math.abs(w - meio) > larg * .55) ? C[f][t > .72 ? 3 : Math.abs(w - meio) < .09 ? 1 : 0] : undefined; });
    }
    if (comCorda){
      const wp = cw(meia - .35) - .06;
      G.fio([[-(meia - .3), 0, wp], [meia - .3, 0, wp]], C.fit[5]);
      G.linha([-1.7, 0, wp], [2.9, 0, wp], .17, (u) => C.cou[fra(u * 3.1) < .45 ? 3 : 1]);                       /* o reforço onde vão os dedos */
      for (const u of [1.0, 2.05]) G.linha([u, 0, wp], [u + .12, 0, wp], .3, liso('lat', 0));                       /* as marcas do encaixe da flecha */
      for (const s of [-1, 1]){
        G.torno(...(s > 0 ? [meia - .5, meia - .22] : [-(meia - .22), -(meia - .5)]), .52, .5, liso('fit', 3), cw, 2);
        G.fio([[s * (meia - .35), 0, cw(meia - .35) - .1], [s * (meia - 1.5), 0, wp]], C.fit[0]);
      }
    }
  }

  /* o estilingue. M(altura, lado, fundo) leva para as coordenadas da peça; D = as medidas dela */
  function esculpirForquilha(G, M, inv, D){
    const casca = (u, v, w) => { const [a, l, d] = inv(u, v, w); const m = mancha3(a * .7, l, d, .75); return m < .2 ? C.mad2[mancha3(a, l, d, .3) < .5 ? 1 : 3] : madeira('mad')(a * 1.3, l * 1.4, d * 1.4); };
    const galho = (pts, r0, r1) => G.caminho(pts.map(p => M(...p)), r0, casca, r1);
    const r = D.cabo;
    galho([[D.base, 0, 0], [D.base + (D.forca - D.base) * .35, .04, .02], [D.base + (D.forca - D.base) * .7, -.03, 0], [D.forca, 0, 0]], r * 1.04, r);
    for (const s of [-1, 1]){
      const pts = [[D.forca - .35, s * .18, 0], ...D.braco.map(([a, l]) => [a, s * l, 0])];
      galho(pts, r * .96, D.ponta);
      const [at, lt] = D.braco[D.braco.length - 1];
      /* o topo cortado a canivete, com os anéis */
      G.linha(M(at + .02, s * lt, 0), M(at + .32, s * (lt + .015), 0), D.ponta * .95, (u, v, w) => { const [a, l, d] = inv(u, v, w), q = Math.hypot(l - s * lt, d); return C.topo[fra(q / .3) < .3 ? 1 : q < .14 ? 3 : 0]; }, D.ponta * .7);
      /* a borracha dá a volta no sulco e é amarrada com linha */
      const lugar = D.amarra, lado = interp([[D.braco[0][0], D.braco[0][1]], ...D.braco], lugar);
      const volta = (a0, a1, extra, pinta) => G.linha(M(a0, s * lado, 0), M(a1, s * lado, 0), D.ponta + extra, pinta);
      volta(lugar - .28, lugar + .26, .14, liso('bor', 0));
      for (let a = lugar - .62; a < lugar - .3; a += .3) volta(a, a + .16, .12, (u, v, w) => corda(u * 1.3, v, w));
      for (let a = lugar + .36; a < lugar + .66; a += .3) volta(a, a + .16, .12, (u, v, w) => corda(u * 1.3, v, w));
      /* uma lasca clara onde descascou */
      const [qa, ql] = D.braco[1];
      G.pintar(...caixaEm(M, qa, s * ql, 0, 1.0), (u, v, w) => { const [a, l, d] = inv(u, v, w); return Math.hypot((a - qa) / 2.2, l - s * ql, d - r * .7) < .36 ? C.topo[1] : undefined; });
    }
    /* o cabo enrolado em couro, os arremates de linha e o fundo cortado */
    const [g0, g1] = D.grip;
    G.linha(M(g0, 0, 0), M(g1, 0, 0), r * 1.2, (u, v, w) => { const [a, l, d] = inv(u, v, w); return couroEnrolado(.62)(a, l, d); });
    for (const a of [g0 - .1, g1 + .1]) G.linha(M(a - .14, 0, 0), M(a + .14, 0, 0), r * 1.32, (u, v, w) => corda(u + w, v, w));
    G.linha(M(D.base - .3, 0, 0), M(D.base, 0, 0), r * .86, (u, v, w) => { const [, l, d] = inv(u, v, w); return C.topo[fra(Math.hypot(l, d) / .3) < .3 ? 1 : 0]; });
    /* três riscos entalhados e o nó da linha */
    for (let i = 0; i < 3; i++){ const a = D.forca - .85 + i * .3; G.pintar(...caixaEm(M, a, 0, r * .9, .5), (u, v, w) => { const [h, l, d] = inv(u, v, w); return Math.abs(h - a) < .09 && Math.abs(l) < .32 && d > r * .35 ? C.topo[0] : undefined; }); }
    G.fio([M(g1 + .1, r * 1.2, .1), M(g1 - .7, r * 1.6, .15), M(g1 - 1.5, r * 1.55, .1)], C.cor[1]);
    G.linha(M(g1 - 1.5, r * 1.55, .1), M(g1 - 1.85, r * 1.55, .1), .25, liso('cor', 3));
  }
  /* os limites, nas coordenadas da grade, de um cubo em volta de um ponto da forquilha */
  function caixaEm(M, a, l, d, raio){ const [u, v, w] = M(a, l, d); return [u - raio * 1.6, u + raio * 1.6, v - raio * 1.6, v + raio * 1.6, w - raio * 1.6, w + raio * 1.6]; }
  /* no mundo: o cabo em pé (w), na frente da mão (u = 2,9) */
  const FORQUILHA_MUNDO = {base:-2.95, forca:2.5, cabo:.68, ponta:.54, grip:[-2.2, .35], braco:[[3.5, 1.35], [4.7, 2.2], [6.1, 2.45], [7.5, 2.4]], amarra:6.85};
  /* na primeira pessoa: menor, nas mesmas medidas que as mãos usam */
  const FORQUILHA_MAO = {base:-2.75, forca:.95, cabo:.6, ponta:.36, grip:[-2.15, .25], braco:[[2.2, .92], [3.25, 1.42], [4.42, 1.54]], amarra:4.03};

  /* o pente de cordas e os acabamentos das bestas */
  const parafuso = (G, u, w, v, r = .3, f = 'aco') => rebite(G, u, w, v, r, f, true);

  const CORDA_ARMAS = {
    arco:[[-19, 19, -1.5, 1.5, -9, 2], G => esculpirArco(G, 0, true)],
    estilingue:[[-4.6, 5.2, -3.6, 3.6, -4.4, 9], G => {
      const M = (a, l, d) => [2.9 + d, l, a], inv = (u, v, w) => [w, v, u - 2.9], D = FORQUILHA_MUNDO;
      esculpirForquilha(G, M, inv, D);
      /* as duas borrachas, esticadas para trás, e o couro com a pedra */
      for (const s of [-1, 1]){
        G.linha([2.35, s * 2.42, 6.85], [-2.55, s * .95, 6.85], .22, (u) => C.bor[fra(u * .55) < .12 ? 3 : 1]);
        G.linha([2.3, s * 2.42, 6.85], [1.5, s * 2.18, 6.85], .3, liso('bor', 4));
        G.linha([-2.2, s * 1.05, 6.85], [-2.75, s * .9, 6.85], .3, (u) => corda(u, 0, .3));
      }
      G.forma(-3.9, -2.5, -1.15, 1.15, 6.25, 7.5, (u, v, w) => { const fundo = -3.4 + .45 * (v / 1.1) ** 2; if (u < fundo - .22 || u > fundo + .22) return undefined; const borda = Math.abs(w - 6.87) > .38; return borda ? C.cou[Math.floor((v + 3) / .3) % 2 ? 4 : 1] : Math.abs(v) > .82 ? C.cou[3] : C.cou[mancha3(u, v, w, .4) < .3 ? 2 : 0]; });
      G.torno(-3.3, -2.45, .52, .5, (u, v, w) => C.pedra[mancha3(u, v, w, .32) < .3 ? 1 : mancha3(w, u, v, .3) < .22 ? 2 : mancha3(v, w, u, .25) < .15 ? 3 : 0], 6.87, 2.2);
      /* o cordão de pulso */
      G.fio([[2.9, -.3, -3.1], [2.5, -.85, -3.55], [2.3, -.95, -4.1], [2.9, -.6, -4.2], [3.3, -.1, -3.8], [3.1, .2, -3.15]], C.cou[1]);
      G.linha([2.35, -.9, -4.05], [2.6, -.8, -4.15], .3, liso('lat', 0));
    }],
    besta_improvisada:[[-14.2, 17, -8.4, 8.4, -4, 3.5], G => {
      const tabua = madeira('tab'), escura = madeira('mad2');
      /* a coronha: uma tábua com o canal do virote e o reforço de lata */
      G.forma(-9.2, 12, -.8, .8, 1.25, 2.75, (u, v, w) => { if (Math.abs(v) > .7) return undefined; if (w > 2.5 && Math.abs(v) < .2 && u > 2.8) return C.mad2[4]; if (w > 2.5 && Math.abs(v) > .46) return C.tab[Math.floor(u * 1.3) % 7 === 0 ? 3 : 1]; return tabua(u, v * 1.2, w - 2); });
      for (const [u, w] of [[-2.6, 1.9], [4.8, 2.0], [8.6, 1.75]]) G.pintar(u - .8, u + .8, -.9, .9, w - .4, w + .4, (a, v, c) => Math.hypot((a - u) / 2, c - w) < .24 ? C.mad2[4] : Math.hypot((a - u) / 2, c - w) < .4 ? C.mad2[1] : undefined);
      G.caminho([[-8.2, .62, 1.7], [-5.6, .66, 1.95], [-4.1, .66, 1.7]], .12, liso('mad2', 4));
      G.chapa([[-13, -.4], [-10.4, -.4], [-8.9, 1.25], [-8.9, 2.8], [-13, 2.8], [-13.15, 2.2], [-13.15, .2]], .64, (u, v, w, b) => b < .17 ? C.mad2[5] : escura(u, v, w * 1.4));
      /* a soleira de couro, com os pregos de estofado */
      G.forma(-13.5, -12.9, -.72, .72, -.45, 2.85, (u, v, w) => C.cou[fra(w / .8) < .16 ? 4 : mancha3(u, v, w, .4) < .3 ? 1 : 0]);
      for (const w of [.1, 1.2, 2.3]) rebite(G, -13.2, w, .7, .24, 'lat', false);
      enrolar(G, -12.2, -10.9, .64, (u, v, w) => C.lon[fra(u * 2.2) < .22 ? 3 : mancha3(u, v, w, .4) < .25 ? 2 : 0], .08);
      G.forma(-12.2, -10.9, -.8, .8, 1.5, 2.9, (u, v, w) => w > 2.5 && Math.abs(v) < .74 ? C.lon[fra(u * 2.2) < .22 ? 3 : 0] : undefined);
      /* o punho de madeira enrolado e a guarda de vergalhão (só o contorno, por fora) */
      G.chapa([[-1.2, 1.4], [1.1, 1.4], [-.15, -2.55], [-.5, -2.85], [-2.2, -2.85], [-2.55, -2.5]], .62, (u, v, w, b) => b < .17 ? C.mad2[3] : fra((w - u * .35) / .62) < .2 ? C.cou[3] : w < .75 && w > -2.3 ? C.cou[mancha3(u, v, w, .35) < .3 ? 2 : 0] : escura(u, v, w));
      G.caminho([[.75, 0, -.2], [3.05, 0, -.2], [3.05, 0, 1.35]], .2, metal('fer')); G.caminho([[1.85, 0, 1.3], [1.7, 0, .3]], .19, metal('oxi'));
      for (const u of [-6, 6]) parafuso(G, u, 2.0, .7, .34);
      parafuso(G, -1.2, 1.85, .7, .26, 'lat'); parafuso(G, 1.6, 1.75, .7, .26, 'lat');
      /* o bloco da frente, preso com grampos */
      G.chapa([[11.2, .95], [12.9, 1.15], [12.9, 3.0], [11.2, 3.0]], 1.05, (u, v, w, b) => b < .18 ? C.fer[4] : metal('fer')(u, v, w));
      G.tirar(11.1, 13.1, -.45, .45, 2.75, 3.2);
      for (const w of [1.35, 2.05]){ for (const v of [-.55, .55]) G.linha([12.75, v, w], [13.1, v, w], .3, liso('aco', 1), .22); }
      for (const u of [11.45, 12.45]) parafuso(G, u, 1.55, 1.05, .28);
      G.mancha(12.1, 2.4, .55, C.oxi[0], C.oxi[2]);
      /* os braços: três lâminas de mola de caminhão, cada uma mais curta que a de cima */
      const centro = v => interp([[0, 12.1], [2.4, 11.9], [4.4, 11.4], [6.2, 10.6], [7.6, 9.85]], v);
      for (const [w0, w1, ate, f] of [[2.25, 2.5, 7.65, 'fer'], [2.0, 2.25, 6.1, 'oxi'], [1.75, 2.0, 4.3, 'fer']]){
        const larg = v => interp([[0, .72], [ate - .7, .56], [ate, .38]], v);
        G.forma(8.6, 13.1, -ate, ate, w0, w1, (u, v, w) => { const a = Math.abs(v), d = u - centro(a); if (a < 1.0 || Math.abs(d) > larg(a)) return undefined; if (Math.abs(d) > larg(a) - .18) return f === 'oxi' ? C.oxi[2] : C.fer[4]; return f === 'oxi' ? C.oxi[mancha3(u, v, w, .45) < .35 ? 1 : 0] : metal('fer')(u, v, w); });
      }
      for (const s of [-1, 1]){
        /* as abraçadeiras e o arame */
        for (const [v, larg, cor] of [[2.5, .22, 'aco'], [4.75, .4, 'cin']]){ G.forma(centro(v) - .95, centro(v) + .95, ...[s * (v - larg), s * (v + larg)].sort((a, b) => a - b), 1.5, 2.75, (u, a, w) => Math.abs(u - centro(v)) < .85 && (w < 1.75 || w > 2.5 || Math.abs(u - centro(v)) > .62) ? (cor === 'cin' ? C.cin[fra(u * 2.6) < .22 ? 3 : w > 2.5 ? 0 : 1] : C.aco[w > 2.5 ? 1 : 3]) : undefined); }
        for (let v = 5.5; v < 6.05; v += .4) G.forma(centro(v) - .8, centro(v) + .8, ...[s * v, s * (v + .2)].sort((a, b) => a - b), 1.75, 2.75, (u, a, w) => Math.abs(u - centro(v)) < .7 && (w < 2.0 || w > 2.5 || Math.abs(u - centro(v)) > .5) ? corda(u, a, w) : undefined);
        /* a ponta com a laçada de corda */
        G.forma(9.2, 10.55, ...[s * 7.1, s * 7.65].sort((a, b) => a - b), 1.6, 3.0, (u, v, w) => corda(w * 1.2, u, v));
        G.linha([9.9, s * 7.5, 1.6], [9.75, s * 7.7, .75], .17, corda); G.linha([9.75, s * 7.7, .75], [9.6, s * 7.75, .35], .27, liso('cor', 3), .15);
        /* a corda armada, até atrás do virote */
        G.fio([[9.6, s * 7.15, 2.875], [3.3, s * .1, 2.875]], C.cor[2]);
      }
      G.linha([3.2, -.55, 2.875], [3.2, .55, 2.875], .16, (u, v) => C.cou[fra(v * 3.3) < .4 ? 3 : 1]);
      /* amarrações, fitas e o pano */
      enrolar(G, 10.1, 11.15, .82, fitaEnrolada(.5, 'fit'), .08); G.tirar(10, 11.3, -.45, .45, 2.75, 3.4);
      G.forma(-9.75, -8.45, -.9, .9, -.1, 2.75, (u, v, w) => Math.abs(v) > .6 || w < 1.35 && Math.abs(v) <= .62 ? (Math.abs(v) <= .85 && (w > 1.0 || Math.abs(v) > .55) && w > 1.05 ? C.pre[fra(u * 2.4) < .3 ? 4 : 0] : undefined) : undefined);
      G.forma(-9.55, -8.75, -1.05, -.7, -1.35, 1.4, (u, v, w) => u > -9.5 - w * .06 && u < -9.0 - w * .16 && w > -1.0 - fra(u * 3.9) * .45 ? C.pan[fra(w * 1.8 + u) < .24 ? 1 : 0] : undefined);
      for (let u = 5.2; u < 6.5; u += .42) G.forma(u, u + .27, -.9, .9, 1.0, 2.75, (a, v, w) => Math.abs(v) <= .88 && (Math.abs(v) > .66 || w < 1.25) ? C.cor[Math.floor(w * 3 + v * 2) % 3 ? 0 : 1] : undefined);
      no(G, 5.8, -.9, 1.7, -1, 2.0);
      riscos(G, [[-7.6, 2.1, 2.6, .1], [7.2, 1.55, 2.2, .05], [-3.9, 1.5, 1.4, .2]], C.tab[5]);
    }, {virote:[[2.4, 17, -1.4, 1.4, 2.75, 3.25], V => {
      /* o virote: vara de madeira, duas aletas de plástico e a ponta de metal afiada */
      V.forma(3.4, 14.8, -.2, .2, 2.75, 3.25, (u, v, w) => madeira('mad')(u, v * 1.5, w - 3));
      V.forma(3.4, 3.9, -.2, .2, 2.75, 3.25, liso('ver', 0));
      for (const s of [-1, 1]) V.forma(3.9, 6.1, ...[s * .2, s * .8].sort((a, b) => a - b), 2.75, 3.0, (u, v) => { const alto = Math.abs(v) - .2; return u > 3.9 + alto * 1.5 && u < 6.1 - alto * .5 ? C.bra[fra(u * 2.1) < .28 ? 3 : 0] : undefined; });
      for (const u of [6.15, 14.35]) V.forma(u, u + .45, -.4, .4, 2.75, 3.25, (a, v, w) => Math.abs(v) < .22 || w < 3.0 ? C.cor[fra(a * 6) < .5 ? 3 : 1] : undefined);
      V.forma(14.8, 16.4, -.6, .6, 2.75, 3.25, (u, v, w) => { const meia = interp([[14.8, .56], [15.3, .46], [16.4, .1]], u); return Math.abs(v) <= meia ? (Math.abs(v) > meia - .22 ? C.aco[4] : Math.abs(v) < .2 && w > 3.0 ? C.fer[0] : C.aco[3]) : undefined; });
    }]}],
    besta_tatica:[[-14.4, 15.6, -8.6, 8.6, -4, 6.25], G => {
      const pol = (u, v, w) => { const m = mancha3(u, v, w, .5); return m < .74 ? C.pol[0] : m < .9 ? C.pol[1] : C.pol[2]; };
      const caq = (u, v, w) => { const m = mancha3(u, v, w, .5); return m < .74 ? C.caq[0] : m < .9 ? C.caq[1] : C.caq[2]; };
      /* o corpo, com o trilho serrilhado e o canal do virote */
      G.forma(-5.2, 11.6, -.8, .8, 1.25, 3.0, (u, v, w) => { const a = Math.abs(v); if (a > .7) return undefined; if (w > 2.75){ if (a < .2 && u > 2.6) return C.pre[4]; if (a > .38) return fra(u / .75) < .45 && u > .6 ? C.pre[4] : C.fer[0]; return C.pol[3]; } if (w < 1.5) return C.pol[3]; if (a > .5 && Math.abs(w - 2.5) < .13) return C.pol[2]; return pol(u, v, w); });
      for (let u = 4; u < 10.6; u += .75){ for (const s of [-1, 1]) G.pintar(u, u + .4, ...[s * .45, s * .8].sort((a, b) => a - b), 1.5, 2.25, C.pre[4]); }
      G.torno(-6.45, -5.1, .42, .5, (u, v, w) => C.fer[fra(u / .4) < .35 ? 3 : 0], 2.45, 2.2);
      /* a coronha vazada, o apoio de rosto e a soleira de borracha */
      G.chapa([[-13, .2], [-11.6, .2], [-8.6, 1.2], [-6.4, 1.35], [-6.4, 3.1], [-13, 3.1]], .62, (u, v, w, b) => b < .18 ? C.caq[3] : caq(u, v, w));
      G.chapa([[-11.9, 1.15], [-9.6, 1.65], [-8.3, 2.05], [-8.5, 2.3], [-11.9, 2.3]], 3, () => 0);
      G.forma(-11.9, -8.4, -.8, .8, 3.0, 3.5, (u, v, w) => Math.abs(v) < .7 && (w < 3.28 || Math.abs(v) < .48) ? C.pre[fra(u / .6) < .15 ? 4 : 0] : undefined);
      G.forma(-13.9, -12.95, -.76, .76, -.05, 3.3, (u, v, w) => u < -13.55 && fra(w / .55) < .3 ? undefined : C.pre[u < -13.6 ? 3 : 0]);
      for (const [u, w] of [[-7.4, 1.9], [-12.4, 2.7], [-12.4, .75]]) parafuso(G, u, w, .62, .26);
      G.forma(-8.1, -7.0, -.78, .78, 2.1, 2.45, (u, v) => Math.abs(v) > .55 ? C.lar[0] : undefined);
      /* o punho de borracha com a textura e a guarda (só o contorno) */
      G.chapa([[-1.2, 1.4], [1.1, 1.4], [-.2, -2.55], [-.45, -2.85], [-2.3, -2.85], [-2.55, -2.5]], .64, (u, v, w, b) => { if (b < .17) return C.caq[3]; if (w < .6 && w > -2.35 && b > .38) return (Math.floor(u / .27) + Math.floor(w / .25)) % 2 ? C.pre[3] : C.pre[0]; return caq(u, v, w); });
      G.caminho([[.75, 0, -.2], [3.05, 0, -.2], [3.05, 0, 1.35]], .2, liso('pol', 0)); G.caminho([[1.85, 0, 1.3], [1.7, 0, .3]], .19, liso('pre', 3));
      rebite(G, -.2, 1.75, .7, .24, 'fer', false); rebite(G, 2.4, 1.75, .7, .24, 'fer', false); G.pintar(.55, 1.1, -.8, .8, 1.6, 1.95, C.lar[0]);
      /* o apoio da outra mão, com os anéis */
      G.forma(4.4, 6.4, -.65, .65, -2.05, 1.35, (u, v, w) => { const sulco = w < .7 && w > -1.65 && fra(w / .62) < .3; const x = Math.abs(u - 5.4) / (sulco ? .78 : .98), y = Math.abs(v) / (sulco ? .46 : .62); return x ** 3 + y ** 3 <= 1 ? (sulco ? C.pre[4] : w > .7 || w < -1.65 ? caq(u, v, w) : C.pre[0]) : undefined; });
      /* o bloco da frente e o estribo de apoiar no pé */
      G.chapa([[11, 1.15], [12.4, 1.15], [13.05, 1.6], [13.05, 3.0], [11, 3.25]], 1.15, (u, v, w, b) => b < .18 ? C.fer[0] : C.pre[mancha3(u, v, w, .6) < .75 ? 0 : 1]);
      G.tirar(10.9, 13.2, -.45, .45, 2.75, 3.4);
      for (const u of [11.55, 12.35]) for (const w of [1.65, 2.55]) parafuso(G, u, w, 1.15, .24);
      for (const s of [-1, 1]) G.caminho([[12.8, s * .35, 1.45], [13.9, s * .5, 1.45], [14.9, s * 1.75, 1.45]], .3, metal('fer'));
      G.linha([14.95, -1.75, 1.45], [14.95, 1.75, 1.45], .34, (u, v, w) => Math.abs(v) < 1.1 && fra(v / .5) < .3 ? C.pre[4] : C.pre[0]);
      /* os braços em duas lâminas de fibra, com a trama */
      const centro = v => interp([[0, 11.9], [2.4, 11.45], [4.4, 10.7], [6.2, 9.8], [7.4, 9.35]], v);
      for (const s of [-1, 1]){
        for (const [w0, w1] of [[2.0, 2.25], [2.5, 2.75]]) G.forma(8.2, 13, ...[s * 1.1, s * 7.2].sort((a, b) => a - b), w0, w1, (u, v, w) => { const a = Math.abs(v), larg = interp([[1, .7], [5.5, .52], [7.2, .42]], a), d = u - centro(a); if (Math.abs(d) > larg) return undefined; return Math.abs(d) > larg - .18 ? C.pol[2] : (Math.floor((u + a) / .5) + Math.floor((u - a) / .5)) % 2 ? C.pre[0] : C.pre[3]; });
        for (const v of [2.1, 3.9]) G.forma(centro(v) - .85, centro(v) + .85, ...[s * (v - .22), s * (v + .22)].sort((a, b) => a - b), 1.75, 3.0, (u, a, w) => w < 2.0 || w > 2.75 || Math.abs(u - centro(v)) > .66 ? C.fer[0] : undefined);
        G.pintar(8.6, 12, ...[s * 5.0, s * 5.55].sort((a, b) => a - b), 1.9, 2.85, C.lar[0]);
        /* a roldana na ponta: o garfo, o disco com os furos e o eixo */
        const cv = s * 7.5, cu = 9.3;
        for (const [w0, w1] of [[1.75, 2.0], [3.0, 3.25]]) G.chapa([[cu - .7, w0], [cu + .75, w0], [cu + .75, w1], [cu - .7, w1]], 0, liso('fer', 0));
        for (const [w0, w1] of [[1.75, 2.0], [3.0, 3.25]]) G.forma(cu - .8, cu + .9, cv - .75, cv + .75, w0, w1, (u, v) => Math.hypot(u - cu, v - cv) < .7 ? C.fer[0] : undefined);
        G.forma(cu - 1.1, cu + 1.1, cv - 1.1, cv + 1.1, 2.25, 2.75, (u, v, w) => { const r = Math.hypot(u - cu, v - cv); if (r > 1.02) return undefined; for (let k = 0; k < 4; k++){ const q = k * 1.5708 + .78; if (Math.hypot(u - cu - Math.cos(q) * .55, v - cv - Math.sin(q) * .55) < .2) return 0; } return r > .8 ? C.aco[3] : C.fer[r < .28 ? 3 : 0]; });
        G.linha([cu, cv, 1.55], [cu, cv, 3.45], .26, liso('aco', 1));
        /* a corda armada e os dois cabos, que cruzam por baixo */
        G.fio([[8.7, s * 7.85, 3.125], [8.5, s * 7.3, 3.125], [3.0, s * .1, 3.125]], C.pre[3]);
        G.fio([[9.1, s * 6.7, 1.625], [10.9, -s * .75, 1.625]], C.pre[3]);
        G.linha([4.55 + .05, s * 1.75, 3.125], [5.15, s * 2.5, 3.125], .17, liso('lar', 1));
      }
      G.linha([2.9, -.5, 3.125], [2.9, .5, 3.125], .16, (u, v) => C.pre[fra(v * 3.3) < .4 ? 4 : 3]);
      /* a luneta: tubo, sinos das pontas, as lentes, os anéis de fixação e as torres de ajuste */
      const tubo = (a, b, r, pinta) => G.forma(a, b, -r - .1, r + .1, 4.25, 6.0, (u, v, w) => Math.hypot(v, w - 4.9) <= r ? pinta(u, v, w) : undefined);
      tubo(-2.7, 1.7, .56, (u, v, w) => w > 5.3 && Math.abs(v) < .2 ? C.pre[3] : C.pre[0]);
      tubo(-4.0, -2.55, .84, (u, v, w) => C.pre[fra(u / .42) < .3 && u > -3.5 ? 4 : w > 5.55 ? 3 : 0]);
      tubo(1.35, 3.2, .84, (u, v, w) => C.pre[u > 2.95 ? 3 : w > 5.55 ? 3 : 0]);
      for (const [a, b, r] of [[-4.2, -3.98, .62], [3.18, 3.4, .66]]) tubo(a, b, r, (u, v, w) => Math.hypot(v + .22, w - 5.12) < .2 ? C.len[3] : Math.hypot(v, w - 4.9) > r - .2 ? C.len[4] : v + (w - 4.9) < -.1 ? C.len[2] : C.len[0]);
      for (const u of [-2.0, .75]){
        tubo(u, u + .5, .72, liso('fer', 0));
        G.forma(u, u + .5, -.45, .45, 3.0, 4.5, (a, v, w) => Math.abs(v) < .34 || w < 3.5 ? C.fer[w < 3.5 ? 3 : 0] : undefined);
        for (const s of [-1, 1]) G.linha([u + .25, s * .62, 4.75], [u + .25, s * .92, 4.75], .2, liso('aco', 1));
      }
      G.forma(-.95, -.05, -.45, .45, 5.4, 6.0, (u, v, w) => Math.hypot(u + .5, v) <= .42 ? (w > 5.75 && Math.hypot(u + .5, v) < .22 ? C.lar[0] : C.fer[fra((u + v) / .4) < .5 ? 0 : 3]) : undefined);
      G.forma(-.95, -.05, .4, 1.05, 4.45, 5.35, (u, v, w) => Math.hypot(u + .5, w - 4.9) <= .36 ? C.fer[fra(v / .25) < .5 ? 0 : 3] : undefined);
      riscos(G, [[6.8, 1.6, 2.4, .1], [-6, 2.8, 1.2, -.2]], C.pol[2]);
    }, {corte:4.25, virote:[[2.4, 15.6, -1.4, 1.4, 3.25, 3.5], V => {
      V.forma(3.2, 13.8, -.2, .2, 3.25, 3.5, (u) => fra(u / 3.1) < .06 ? C.lar[0] : C.fer[fra(u / .9) < .1 ? 4 : 0]);
      V.forma(3.2, 3.65, -.2, .2, 3.25, 3.5, liso('lar', 0));
      for (const s of [-1, 1]) V.forma(3.65, 5.6, ...[s * .2, s * .8].sort((a, b) => a - b), 3.25, 3.5, (u, v) => { const alto = Math.abs(v) - .2; return u > 3.65 + alto * 1.6 && u < 5.6 - alto * .4 ? C.lar[fra(u * 1.9) < .22 ? 3 : 0] : undefined; });
      V.forma(13.8, 14.25, -.2, .2, 3.25, 3.5, liso('aco', 1));
      V.forma(13.95, 15.2, -.6, .6, 3.25, 3.5, (u, v) => { const meia = interp([[13.95, .55], [14.4, .42], [15.2, .1]], u); return Math.abs(v) <= meia ? (Math.abs(v) > meia - .22 ? C.aco[4] : C.aco[3]) : undefined; });
    }]}],
  };

  /* ---------------------------------------------------------------- as peças de primeira e terceira pessoa, em metros */
  const FACES = [[[0,1,0], [[0,1,0],[1,1,0],[1,1,1],[0,1,1]]], [[0,-1,0], [[0,0,0],[0,0,1],[1,0,1],[1,0,0]]], [[0,0,-1], [[0,0,0],[1,0,0],[1,1,0],[0,1,0]]],
    [[0,0,1], [[1,0,1],[0,0,1],[0,1,1],[1,1,1]]], [[-1,0,0], [[0,0,1],[0,0,0],[0,1,0],[0,1,1]]], [[1,0,0], [[1,0,0],[1,0,1],[1,1,1],[1,1,0]]]];
  function cuboEm(q, x0, x1, y0, y1, z0, z1, cor){
    for (const [n, pts] of FACES) q.push({v:pts.map(p => [p[0] ? x1 : x0, p[1] ? y1 : y0, p[2] ? z1 : z0]), n, cor});
  }
  /* na grade do arco e da forquilha da mão: u = cima (Y), v = lado (X), w = frente (Z) */
  function quadsEmPe(lista){
    const q = [];
    for (const [u0, u1, v0, v1, w0, w1, nome] of lista) cuboEm(q, v0 * ESCALA, v1 * ESCALA, u0 * ESCALA, u1 * ESCALA, w0 * ESCALA, w1 * ESCALA, ARMA_CORES[nome]);
    return q;
  }
  /* o arco sem a corda (quem desenha a corda é o jogo, porque ela se mexe) */
  let arcoParado = null;
  function arcoDeMao(puxada){
    if (!arcoParado){ const G = grade(-18.2, 18.2, -1.62, 1.62, -6.84, 2.16, [.2, .18, .18]); esculpirArco(G, 0, false); arcoParado = quadsEmPe(G.caixas(undefined, 4)); }
    const antes = formaDoArco(0), depois = formaDoArco(puxada), reto = .075;
    const fatorU = (depois.meia * ESCALA - reto) / (antes.meia * ESCALA - reto), fundoA = .125, fundoD = .125 + .085 * puxada;
    /* cada ponto anda pela mesma fração da haste: encurta um pouco e vai mais para trás */
    const dobra = p => { const y = Math.abs(p[1]); if (y <= reto) return p.slice(); const t = (y - reto) / (antes.meia * ESCALA - reto); return [p[0], Math.sign(p[1]) * (reto + (y - reto) * fatorU), p[2] - (fundoD - fundoA) * Math.pow(Math.min(1, t), 1.65)]; };
    const {meia, cw} = depois, ponta = s => [0, s * (meia - .3) * ESCALA, (cw(meia - .35) - .06) * ESCALA];
    return {quads:puxada ? arcoParado.map(f => ({v:f.v.map(dobra), n:f.n, cor:f.cor})) : arcoParado, topo:ponta(1), base:ponta(-1)};
  }
  function estilingueDeMao(){
    const G = grade(-3.6, 5.4, -2.34, 2.34, -1.26, 1.26, [.18, .18, .18]);
    esculpirForquilha(G, (a, l, d) => [a, l, d], (u, v, w) => [u, v, w], FORQUILHA_MAO);
    return {quads:quadsEmPe(G.caixas()), pontas:[-1, 1].map(s => [s * 1.54 * ESCALA, .119, -.011]), apoio:[0, .119, 0], repouso:[0, .1, -.055]};
  }
  const hex = (f, i = 0) => ARMA_CORES['fx_' + f + i];
  /* o couro com a pedra; a origem é o meio da pedra, +Z para a frente */
  function bolsaDeMao(comPedra){
    const q = [];
    for (let i = 0; i < 11; i++){
      const t = i / 10 * 2 - 1, x = t * .0245, z = -.0118 + .016 * t * t, h = Math.abs(t) > .95 ? .0062 : Math.abs(t) > .75 ? .0105 : .0138, x0 = x - .0023, x1 = x + .0023;
      cuboEm(q, x0, x1, -h + .0026, h - .0026, z - .0012, z + .0012, hex('cou', Math.abs(t) > .75 ? 3 : i % 4 === 1 ? 2 : 0));
      for (const s of [-1, 1]){ cuboEm(q, x0, x1, ...[s * (h - .0026), s * h].sort((a, b) => a - b), z - .0012, z + .0012, hex('cou', i % 2 ? 4 : 1)); }
    }
    for (const s of [-1, 1]) cuboEm(q, s * .0205 - .0022, s * .0205 + .0022, -.0026, .0026, -.0001, .0014, hex('lat', 0));
    if (comPedra){
      cuboEm(q, -.0082, .0082, -.0072, .0072, -.0062, .0062, hex('pedra', 0));
      for (const [x0, x1, y0, y1, z0, z1, k] of [[-.0055, .0045, .0072, .0096, -.0042, .0036, 2], [-.0045, .0055, -.0096, -.0072, -.0036, .0042, 3], [-.0108, -.0082, -.0044, .0052, -.0044, .0044, 1], [.0082, .0104, -.0052, .0038, -.0038, .0048, 0], [-.0048, .0052, -.0042, .0048, .0062, .0092, 2], [-.001, .004, .0006, .005, .0092, .0102, 1]])
        cuboEm(q, x0, x1, y0, y1, z0, z1, hex('pedra', k));
    }
    return q;
  }
  /* a flecha feita à mão: o encaixe na origem, apontando para +Z. comp = até o começo da ponta, em metros */
  function flechaDeMao(comp){
    const q = [], reto = (z0, z1, r, cor, ry = r) => cuboEm(q, -r, r, -ry, ry, z0, z1, cor);
    /* o encaixe vermelho, aberto atrás para a corda */
    for (const s of [-1, 1]) cuboEm(q, -.0054, .0054, ...[s * .0018, s * .0058].sort((a, b) => a - b), -.009, .003, hex('ver', 0));
    reto(.003, .017, .0058, hex('ver', 1));
    /* a vara, com os veios em trechos */
    let z = .017, i = 0;
    while (z < comp - .052){ const fim = Math.min(comp - .052, z + [.043, .021, .062, .014, .035][i % 5]); reto(z, fim, .0039, hex(i % 5 === 3 ? 'mad2' : 'tab', [0, 1, 2, 5, 0, 1][i % 6])); z = fim; i++; }
    reto(comp - .052, comp - .04, .0039, hex('mad2', 1));
    /* a linha enrolada que prende as penas e a ponta */
    for (const [a, b] of [[.03, .042], [.126, .136], [comp - .04, comp - .008]]) for (let t = a, k = 0; t < b - 1e-6; t += .004, k++) reto(t, Math.min(b, t + .004), k % 2 ? .0049 : .0056, hex('cor', k % 2 ? 3 : 0));
    /* três penas: a de cima vermelha, as outras duas claras, listradas e com o corte na ponta de trás */
    for (let k = 0; k < 14; k++){
      const t = k / 13, z0 = .044 + k * .0058, z1 = z0 + .0058, alto = .0165 * Math.min(1, .35 + t * 2.4) * (1 - Math.max(0, t - .55) * 1.55), corPena = (f, claro) => hex(f, k % 4 === 2 ? claro : 0);
      cuboEm(q, -.0007, .0007, .0039, .0039 + alto, z0, z1, k === 3 ? hex('ver', 4) : corPena('ver', 2));
      for (const s of [-1, 1]) for (let j = 0; j * .0029 < alto - .0015; j++){
        const d = .0052 + j * .0031, cx = s * d * .866, cy = -d * .5;
        cuboEm(q, cx - .00135, cx + .00135, cy - .00135, cy + .00135, z0, z1, k % 5 === 2 || j * .0029 > alto - .0048 ? hex('pre', 3) : hex('bra', k % 3 === 0 ? 1 : 0));
      }
    }
    /* a ponta larga de metal: o meio escuro e os dois fios claros */
    const largura = [.0105, .0128, .0112, .0096, .0078, .006, .0042, .0026, .0012];
    largura.forEach((l, k) => {
      const z0 = comp - .014 + k * .0045, z1 = z0 + .0045, meio = Math.min(l, .0036);
      cuboEm(q, -meio, meio, -.0022, .0022, z0, z1, k > 6 ? hex('aco', 2) : k % 3 === 1 ? hex('aco', 3) : hex('fer', 4));
      if (l > meio + .0004) for (const s of [-1, 1]) cuboEm(q, ...[s * meio, s * l].sort((a, b) => a - b), -.0013, .0013, z0, z1, hex('aco', k % 3 ? 0 : 4));
    });
    reto(comp - .022, comp - .014, .0042, hex('fer', 3));
    return q;
  }
  /* o virote voando ou cravado: mais curto e grosso, com duas aletas e uma em cima */
  function viroteSolto(){
    const q = [], reto = (z0, z1, r, cor) => cuboEm(q, -r, r, -r, r, z0, z1, cor);
    reto(-.004, .016, .0072, hex('lar', 0));
    let z = .016, i = 0; while (z < .3){ const fim = Math.min(.3, z + [.07, .012, .09, .012][i % 4]); reto(z, fim, .0058, hex(i % 2 ? 'lar' : 'fer', i % 2 ? 1 : 0)); z = fim; i++; }
    for (let k = 0; k < 8; k++){
      const z0 = .024 + k * .0085, alto = .018 * Math.min(1, .4 + k * .22) * (k > 5 ? .65 : 1), cor = hex('lar', k % 3 === 2 ? 2 : 0);
      for (const s of [-1, 1]) cuboEm(q, ...[s * .0058, s * (.0058 + alto)].sort((a, b) => a - b), -.001, .001, z0, z0 + .0085, cor);
      cuboEm(q, -.001, .001, .0058, .0058 + alto * .8, z0, z0 + .0085, hex('bra', 0));
    }
    reto(.3, .316, .0072, hex('aco', 1));
    [.013, .0115, .009, .0068, .0046, .0024].forEach((l, k) => { const z0 = .316 + k * .007; cuboEm(q, -.0036, .0036, -.0036, .0036, z0, z0 + .007, hex('fer', 2)); if (l > .0042) for (const s of [-1, 1]){ cuboEm(q, ...[s * .0036, s * l].sort((a, b) => a - b), -.0014, .0014, z0, z0 + .007, hex('aco', 4)); cuboEm(q, -.0014, .0014, ...[s * .0036, s * l].sort((a, b) => a - b), z0, z0 + .007, hex('aco', 0)); } });
    return q;
  }
  Object.assign(ARTE, CORDA_ARMAS);

  /* ================================================================ entregar */
  const guardadas = new Map();
  function partes(id){
    let p = guardadas.get(id);
    if (!p){
      const [limites, esculpir, extra = {}] = ARTE[id], G = grade(...limites); esculpir(G);
      p = {corpo:G.caixas(extra.corte), virote:null};
      if (extra.virote){ const V = grade(...extra.virote[0]); extra.virote[1](V); p.virote = V.caixas(); }
      guardadas.set(id, p);
    }
    return p;
  }
  const caixas = id => { const p = partes(id); return p.virote ? [...p.corpo, ...p.virote] : p.corpo; };
  function ligar(id){
    const A = ARMAS[id]; if (!A) return;
    A.base = A.desenhar;
    /* o virote entra como "pente": a primeira e a terceira pessoa tiram ele quando a besta está vazia */
    A.desenhar = b => { const p = partes(id); for (const c of p.corpo) b(...c); if (p.virote) noPente(() => { for (const c of p.virote) b(...c); }); };
  }
  for (const id of Object.keys(ARTE)) ligar(id);
  const registrar = (id, arte) => { ARTE[id] = arte; ligar(id); };
  const oficina = {grade, C, dado, mancha3, fra, entre, interp, madeira, metal, liso, tinta, couroEnrolado, fitaEnrolada, corda, rebite, enrolar, amarrar, no, riscos, anelDeToco};
  /* a pintura do criador continua valendo: ela olha a família de cada cor */
  const pintavel = PINTAVEL_ARMA;
  PINTAVEL_ARMA = (mat, c) => FAMILIA[mat] ? pintavel(FAMILIA[mat], [0, 1, 0, 0, 0, 1]) : pintavel(mat, c);

  return {get IDS(){ return Object.keys(ARTE); }, registrar, oficina, FAMILIA, caixas, partes, DU, DV, DW, arcoDeMao, estilingueDeMao, bolsaDeMao, flechaDeMao, viroteSolto};
})();
