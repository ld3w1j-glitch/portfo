/* ACESSÓRIOS DE ARMA em voxel fino: os 16 que já existiam, redesenhados, e mais 20.
   São peças de cena encaixadas por fora: só aparência e regra de jogo, com nomes genéricos, sem marcas, sem
   mecanismo, medidas de verdade ou instrução de montagem.
   Cada acessório novo herda o efeito de uma família que já existia ("como") e pode ajustar um número.
   Carregado depois de armas-novas.js (usa as ferramentas dele).
   Coordenadas de cada peça: o ponto de encaixe é a origem. u = para a frente, v = lado, w = para cima. */
Object.assign(ARMA_CORES, {a_laser_verde:'#3CF06A'});
(() => {
  const {grade, C, mancha3, fra, entre, interp, liso, tinta, madeira, couroEnrolado, fitaEnrolada, corda, no, rebite} = ArmaFina.oficina;
  const guardadas = new Map();

  /* uma peça: limites da grade, tamanho do cubinho e a escultura. Luzes e feixes saem soltos, com o nome certo */
  function peca(chave, limites, esculpir, res = [.2, .18, .2]){
    return (b, u, w) => {
      let c = guardadas.get(chave);
      if (!c){
        const G = grade(...limites, res), soltas = [];
        const K = ArmaFina.kit(G, []);
        K.solta = (u0, u1, v0, v1, w0, w1, mat) => soltas.push([u0, u1, v0, v1, w0, w1, mat]);
        esculpir(K, G);
        c = [...G.caixas(), ...soltas]; guardadas.set(chave, c);
      }
      for (const [u0, u1, v0, v1, w0, w1, mat] of c) b(u0 + u, u1 + u, v0, v1, w0 + w, w1 + w, mat);
    };
  }

  /* ---------------------------------------------------------------- pedaços que se repetem */
  /* um tubo ao longo de u. oco = raio de dentro (para olhar através) */
  function tubo(G, u0, u1, wc, r, pinta, oco = 0, vc = 0){
    const p = typeof pinta === 'function' ? pinta : () => pinta;
    G.forma(u0, u1, vc - r - .1, vc + r + .1, wc - r - .1, wc + r + .1, (u, v, w) => { const d = Math.hypot(v - vc, w - wc); return d <= r && d >= oco ? p(u, v, w, d) : undefined; });
  }
  const corpoDe = (f, wc, r) => (u, v, w) => w - wc > r * .55 && Math.abs(v) < .22 ? C[f][2] : w - wc < -r * .6 ? C[f][3] : C[f][mancha3(u, v, w, .6) < .82 ? 0 : 1];
  const serrilha = (f, passo = .36) => (u, v, w) => C[f][fra(u / passo) < .45 ? 3 : 0];
  /* o vidro: a cor da lente, mais clara em cima, com o ponto de brilho */
  function vidro(G, u0, u1, wc, r, vc = 0){ tubo(G, u0, u1, wc, r, (u, v, w) => Math.hypot(v - vc + r * .35, w - wc - r * .35) < r * .22 ? C.len[3] : Math.hypot(v - vc, w - wc) > r - .18 ? C.len[4] : (v - vc) + (w - wc) < -.1 ? C.len[2] : C.len[0], 0, vc); }
  /* a torre de ajuste: em pé (eixo 'w') ou deitada de lado (eixo 'v') */
  function torre(G, eixo, u, v, w, r, alto, ponta = 'lar'){
    const lo = Math.min(0, alto), hi = Math.max(0, alto);
    if (eixo === 'w') G.forma(u - r, u + r, v - r, v + r, w + lo, w + hi, (a, b, c) => Math.hypot(a - u, b - v) <= r ? (c > w + hi - .22 && Math.hypot(a - u, b - v) < r * .5 ? C[ponta][0] : C.fer[fra((a + b) / .34) < .5 ? 0 : 3]) : undefined);
    else G.forma(u - r, u + r, v + lo, v + hi, w - r, w + r, (a, b, c) => Math.hypot(a - u, c - w) <= r ? (Math.abs(b - (v + alto)) < .2 && Math.hypot(a - u, c - w) < r * .5 ? C[ponta][0] : C.fer[fra((a + c) / .34) < .5 ? 0 : 3]) : undefined);
  }
  const parafusos = (K, lista, v, r = .2) => lista.forEach(([u, w]) => K.pino(u, w, v, r));
  /* o trilho de encaixe embaixo das miras */
  function pe(K, u0, u1, v = .5){ K.bloco(u0, u1, -.12, .4, v, 'esc', {chanfro:.14}); K.friso(u0 + .2, u1 - .2, .12, 'esc'); parafusos(K, [[u0 + .45, .12], [u1 - .45, .12]], v, .22); }
  /* a abraçadeira que prende um acessório embaixo do cano */
  function presilha(K, u0, u1, v = .45){ K.bloco(u0, u1, -.5, .15, v, 'pre', {chanfro:.12}); for (let u = u0 + .2; u < u1 - .3; u += .6) K.G.pintar(u, u + .25, -1, 1, -.2, .05, C.pre[3]); parafusos(K, [[(u0 + u1) / 2, -.2]], v, .22); }
  /* lâmina deitada no plano u-w, com o fio claro embaixo */
  function lamina(G, pts, meia, corpo = 'cza'){
    G.chapa(pts, (u, w, b) => Math.min(meia, .08 + b * .45), (u, v, w, b) => b < .2 && w < pts.reduce((s, p) => s + p[1], 0) / pts.length ? C.aco[4] : b < .36 ? C.aco[0] : corpo === 'cza' ? C.cza[mancha3(u, v, w, .6) < .7 ? 0 : 1] : C.fer[mancha3(u, v, w, .6) < .7 ? 0 : 5]);
  }
  /* o cartucho aparecendo (só o latão) */
  const latao = (G, u0, u1, v0, v1, w) => G.forma(u0, u1, v0, v1, w - .22, w + .22, (a, b, c) => C.lat[c > w + .05 ? 4 : a > u1 - .35 ? 3 : 0]);
  /* um carregador de reforço desenhado de lado */
  function corpoDoPente(G, pts, v, f, {nervuras = true, testemunho = true} = {}){
    const us = pts.map(p => p[0]), a = Math.min(...us), z = Math.max(...us);
    G.chapa(pts, v, (u, s, w, b) => {
      if (b < .18) return C[f][3];
      if (nervuras && Math.abs(s) > v - .22 && Math.abs(fra((u - a) / ((z - a) / 3)) - .5) < .09) return C[f][3];
      if (testemunho && Math.abs(s) > v - .22 && u < a + .55 && u > a + .25 && fra(w / .85) < .3) return C.lat[0];
      return C[f][mancha3(u, s, w, .55) < .8 ? 0 : 1];
    });
  }

  /* ================================================================ AS PEÇAS */
  const FEITIO = {mira:{}, ponta:{}, baixo:{}, carregador:{}};
  const def = (slot, id, limites, esculpir, res) => { FEITIO[slot][id] = peca(slot + ':' + id, limites, esculpir, res); };

  /* ---------------------------------------------------------------- miras (origem: o alto da arma) */
  def('mira', 'ponto', [-2.2, 2.2, -1.5, 1.5, -.2, 3.4], (K, G) => {
    pe(K, -1.7, 1.7);
    K.bloco(-.8, .8, .4, .85, .45, 'pre', {chanfro:.12});
    tubo(G, -1.2, 1.2, 1.7, .95, corpoDe('pre', 1.7, .95), .6);
    for (const [a, b] of [[-1.5, -1.15], [1.15, 1.5]]) tubo(G, a, b, 1.7, 1.08, serrilha('esc', .22), .62);
    vidro(G, .85, 1.05, 1.7, .62); G.linha([.6, 0, 1.7], [.7, 0, 1.7], .2, liso('ver', 2));
    torre(G, 'w', -.1, 0, 2.55, .38, .55); torre(G, 'v', -.1, .85, 1.7, .34, .5);
    torre(G, 'v', .3, -.85, 1.7, .42, -.45, 'cza');
    G.pintar(-1.0, -.4, -1.2, -.6, 1.2, 1.4, C.bra[0]);
  });
  def('mira', 'holografica', [-2.3, 2.3, -1.5, 1.5, -.2, 3.5], (K, G) => {
    pe(K, -1.9, 1.8, .72);
    K.bloco(-1.9, -.2, .4, 1.25, .82, 'pol', {chanfro:.3});
    for (const [v, f] of [[-.45, 'cza'], [0, 'cza'], [.45, 'lar']]) G.forma(-2.05, -1.88, v - .16, v + .16, .6, .95, liso(f, 0));
    for (const s of [-1, 1]) K.bloco(.15, 1.65, .4, 2.75, .001, 'pol');
    for (const s of [-1, 1]) G.forma(.15, 1.65, ...[s * .68, s * .98].sort((a, b) => a - b), .4, 2.8, corpoDe('pol', 1.6, 1));
    G.forma(.15, 1.65, -.98, .98, 2.6, 3.05, (u, v, w) => Math.abs(v) > .72 && w > 2.84 ? undefined : C.pol[w > 2.84 ? 2 : 0]);
    G.forma(1.05, 1.25, -.68, .68, 1.0, 2.6, (u, v, w) => (v + (w - 1.8) < -.35 ? C.len[2] : Math.abs(v + .35) < .12 && w > 2.0 ? C.len[3] : C.len[0]));
    G.forma(.15, 1.4, -.8, .8, .4, 1.0, liso('esc', 0));
    parafusos(K, [[.5, 1.1], [1.35, 2.3]], .98);
    torre(G, 'v', -1.0, .8, .85, .3, .4, 'ama');
    K.uso([[.3, 2.9, 1.0, 0]]);
  });
  def('mira', 'luneta', [-4.8, 5.4, -1.6, 1.6, -.2, 3.6], (K, G) => {
    for (const u of [-1.7, 1.4]) pe(K, u - .55, u + .55, .45);
    K.luneta(-4.4, 5.0, 1.8, .88, .4, 'pre');
    G.pintar(-3.0, -2.2, -1.1, -.4, 1.5, 1.7, C.bra[0]);
  });
  def('mira', 'arame', [-1.6, 4.4, -1.3, 1.3, -.4, 2.9], (K, G) => {
    G.forma(-1.0, 1.0, -.7, .7, -.14, .34, fitaEnrolada(.42, 'fit'));
    const anel = Array.from({length:19}, (_, i) => { const a = i / 18 * 6.283; return [.05 + Math.sin(a * 2) * .08, Math.cos(a) * (.78 + .08 * Math.sin(a * 3)), 1.9 + Math.sin(a) * (.72 + .1 * Math.cos(a * 2))]; });
    G.caminho(anel, .17, (u, v, w) => C[mancha3(u, v, w, .3) < .2 ? 'oxi' : 'cza'][mancha3(u, v, w, .3) < .2 ? 0 : 2]);
    for (const v of [-.45, .45]) G.linha([0, v, .25], [.05, v * 1.05, 1.25], .16, liso('cza', 0));
    for (const w of [.55, .85]) G.fio([[-.5, -.55, w], [.15, .05, w + .1], [-.5, .55, w]], C.oxi[1]);
    G.linha([.9, 0, .06], [3.7, 0, .06], .16, liso('cza', 1)); G.forma(3.25, 4.0, -.35, .35, -.16, .35, fitaEnrolada(.3, 'fit'));
    G.linha([3.55, 0, .3], [3.55, 0, 1.75], .15, liso('oxi', 0)); G.forma(3.35, 3.75, -.2, .2, 1.7, 2.15, liso('ver', 0));
  });
  def('mira', 'ponto_tubo', [-2.8, 3.0, -1.5, 1.5, -.2, 3.6], (K, G) => {
    pe(K, -1.8, 1.8);
    for (const u of [-1.3, .8]){ K.bloco(u, u + .5, .4, .95, .42, 'esc', {chanfro:.1}); tubo(G, u, u + .5, 1.75, 1.0, liso('esc', 0), .82); parafusos(K, [[u + .25, 1.1]], .75, .18); }
    tubo(G, -2.0, 2.0, 1.75, .84, corpoDe('pre', 1.75, .84), .55);
    tubo(G, -2.45, -1.9, 1.75, 1.0, serrilha('pre', .24), .6); tubo(G, 1.9, 2.55, 1.75, 1.04, corpoDe('pre', 1.75, 1.04), .66);
    vidro(G, 1.75, 1.95, 1.75, .56);
    /* as tampas abertas */
    G.forma(2.5, 2.75, -.9, .9, 2.7, 3.35, (u, v, w) => Math.hypot(v, w - 2.75) < .85 && w > 2.7 ? C.pre[0] : undefined); G.forma(-2.7, -2.45, -.85, .85, .35, 1.0, (u, v, w) => Math.hypot(v, w - 1.0) < .8 && w < 1.0 ? C.pre[3] : undefined);
    torre(G, 'w', -.2, 0, 2.5, .4, .65); torre(G, 'v', -.2, .75, 1.75, .36, .55);
    G.pintar(.1, .7, -1.2, -.5, 1.6, 1.9, C.lar[0]);
  });
  def('mira', 'ponto_aberto', [-1.7, 1.7, -1.4, 1.4, -.2, 2.8], (K, G) => {
    pe(K, -1.15, 1.15, .55);
    K.bloco(-1.15, .5, .4, .85, .68, 'esc', {chanfro:.2});
    G.forma(.25, .75, -.9, .9, .4, 2.2, (u, v, w) => { const canto = Math.abs(v) > .55 && w > 1.85 && Math.hypot(Math.abs(v) - .55, w - 1.85) > .34; if (canto) return undefined; const aro = Math.abs(v) > .62 || w > 1.9 || w < .75; return aro ? C.pre[w > 1.9 ? 2 : 0] : u > .4 && u < .62 ? (v + (w - 1.35) < -.2 ? C.len[2] : C.len[0]) : undefined; });
    G.linha([-.35, 0, 1.05], [-.25, 0, 1.05], .2, liso('lat', 0));
    torre(G, 'v', -.4, .6, .65, .24, .4, 'cza'); torre(G, 'w', -.75, 0, .8, .22, .22, 'ver');
    parafusos(K, [[-.75, .62]], .68, .17);
  });
  def('mira', 'holo_larga', [-2.0, 2.0, -2.0, 2.0, -.2, 3.3], (K, G) => {
    pe(K, -1.4, 1.5, .9);
    K.bloco(-1.4, .1, .4, 1.05, 1.1, 'are', {chanfro:.3});
    for (const s of [-1, 1]) G.forma(.05, 1.3, ...[s * 1.1, s * 1.42].sort((a, b) => a - b), .4, 2.55, corpoDe('are', 1.5, 1.2));
    G.forma(.05, 1.3, -1.42, 1.42, 2.4, 2.8, (u, v, w) => Math.abs(v) > 1.14 && w > 2.62 ? undefined : C.are[w > 2.6 ? 2 : 0]);
    G.forma(.7, .9, -1.1, 1.1, .85, 2.4, (u, v, w) => v * .6 + (w - 1.65) < -.4 ? C.len[2] : Math.abs(v + .7) < .12 && w > 1.9 ? C.len[3] : C.len[0]);
    G.forma(.05, 1.2, -1.15, 1.15, .4, .85, liso('esc', 0));
    for (const s of [-1, 1]) G.pintar(.2, 1.1, ...[s * 1.2, s * 1.6].sort((a, b) => a - b), 1.95, 2.15, C.lar[0]);
    for (const v of [-.4, .4]) G.forma(-1.55, -1.38, v - .2, v + .2, .6, .95, liso('lar', 0));
    parafusos(K, [[.35, 1.2], [1.05, 1.2]], 1.4);
    torre(G, 'v', -.6, 1.05, .75, .28, .4, 'cza');
  });
  def('mira', 'luneta_curta', [-3.2, 3.6, -1.6, 1.6, -.2, 3.9], (K, G) => {
    pe(K, -1.7, 1.6, .55);
    K.luneta(-2.7, 3.0, 1.8, .9, .4, 'esc');
    /* o fio de fibra vermelho em cima */
    G.linha([-1.0, 0, 2.72], [1.4, 0, 2.72], .17, liso('ver', 2)); for (const u of [-1.15, 1.5]) G.forma(u - .2, u + .2, -.3, .3, 2.5, 2.95, liso('pre', 0));
    G.pintar(-.8, .4, -1.2, -.4, 1.55, 1.75, C.lar[0]);
  });
  def('mira', 'luneta_longa', [-6.2, 8.2, -1.8, 1.8, -.2, 4.2], (K, G) => {
    for (const u of [-2.2, 1.9]) pe(K, u - .6, u + .6, .48);
    K.luneta(-5.2, 6.2, 2.05, .96, .4, 'pre');
    /* o para-sol comprido na frente, a torre do foco de lado e o nível */
    tubo(G, 6.15, 7.7, 2.05, 1.05, serrilha('esc', 2.0), .82);
    torre(G, 'v', .5, -.9, 2.05, .55, -.6, 'cza');
    G.forma(-2.6, -1.9, .55, 1.25, 2.5, 2.9, (u, v, w) => w > 2.7 ? C.len[Math.abs(u + 2.25) < .15 ? 3 : 0] : C.fer[0]);
    for (let u = 3.3; u < 4.6; u += .42) tubo(G, u, u + .2, 2.05, .78, liso('lar', 3), .55);
    G.pintar(-4.4, -3.6, -1.3, -.4, 1.8, 2.0, C.bra[0]);
  });
  def('mira', 'argola', [-2.0, 4.6, -1.5, 1.5, -.3, 3.4], (K, G) => {
    pe(K, -1.55, -.35, .55);
    G.forma(-1.15, -.75, -.3, .3, .4, 1.2, liso('esc', 0));
    G.forma(-1.2, -.7, -.9, .9, .95, 2.75, (u, v, w) => { const d = Math.hypot(v, w - 1.9); return d <= .82 && d >= .48 ? C.pre[d > .64 ? 0 : 3] : undefined; });
    for (const s of [-1, 1]) G.linha([-.95, s * .95, .7], [-.95, s * .98, 2.2], .19, liso('esc', 0));
    torre(G, 'v', -.95, .75, 1.15, .24, .42, 'cza');
    /* a massa da frente com as abas e o pino de fibra verde */
    pe(K, 3.0, 4.1, .42);
    G.forma(3.4, 3.75, -.15, .15, .4, 1.9, liso('pre', 0)); G.forma(3.3, 3.85, -.18, .18, 1.75, 2.1, (u) => C.ver[u < 3.55 ? 2 : 0]);
    for (const s of [-1, 1]) G.caminho([[3.55, s * .5, .45], [3.55, s * .75, 1.75], [3.55, s * .55, 2.35]], .18, liso('esc', 0));
  });

  /* ---------------------------------------------------------------- pontas (origem: a boca do cano) */
  const luva = K => { tubo(K.G, -.35, .75, 0, .56, corpoDe('fer', 0, .56)); tubo(K.G, -.1, .12, 0, .62, liso('fer', 3)); tubo(K.G, .35, .55, 0, .62, liso('fer', 3)); };
  const boca = (G, u, r) => { G.tirar(u - .45, u + .1, -r, r, -r, r); G.pintar(u - .9, u - .4, -r - .15, r + .15, -r - .15, r + .15, (a, v, w) => Math.hypot(v, w) < r + .1 ? C.pre[4] : undefined); };
  def('ponta', 'silenciador', [-.6, 7.6, -1.3, 1.3, -1.3, 1.3], (K, G) => {
    luva(K);
    tubo(G, .65, 7.0, 0, .92, corpoDe('pre', 0, .92));
    for (const u of [1.05, 6.2]) tubo(G, u, u + .5, 0, 1.0, serrilha('esc', .24));
    for (let u = 2.2; u < 5.6; u += 1.15) tubo(G, u, u + .18, 0, .95, liso('pre', 3));
    tubo(G, 6.95, 7.2, 0, .8, liso('esc', 0)); boca(G, 7.2, .32);
    G.pintar(2.6, 4.6, -1.2, -.5, -.15, .15, C.cza[0]);
    K.uso([[3.0, .55, 2.4, 0]]);
  });
  def('ponta', 'quebra_chama', [-.6, 3.2, -1.2, 1.2, -1.2, 1.2], (K, G) => {
    luva(K);
    tubo(G, .65, 1.25, 0, .78, serrilha('esc', .24));
    tubo(G, 1.2, 2.8, 0, .72, corpoDe('esc', 0, .72), .3);
    for (const [v, w] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) G.tirar(1.55, 2.9, v * .55 - (v ? .35 : .14), v * .55 + (v ? .35 : .14), w * .55 - (w ? .35 : .14), w * .55 + (w ? .35 : .14));
    tubo(G, 2.55, 2.8, 0, .76, liso('cza', 1), .46);
  });
  def('ponta', 'chama_garfo', [-.6, 3.8, -1.3, 1.3, -1.3, 1.3], (K, G) => {
    luva(K);
    tubo(G, .65, 1.35, 0, .76, serrilha('fer', .24));
    for (const a of [1.571, 3.665, 5.76]){ const v = Math.cos(a) * .55, w = Math.sin(a) * .55; G.linha([1.25, v * .95, w * .95], [2.5, v * 1.15, w * 1.15], .27, liso('esc', 0)); G.linha([2.5, v * 1.15, w * 1.15], [3.4, v, w], .23, liso('cza', 0), .17); }
    tubo(G, 1.3, 1.5, 0, .82, liso('cza', 0), .4); boca(G, 1.5, .28);
  });
  def('ponta', 'freio_boca', [-.6, 3.2, -1.6, 1.6, -1.4, 1.4], (K, G) => {
    luva(K);
    G.forma(.65, 2.8, -1.15, 1.15, -.78, .82, (u, v, w) => Math.abs(v) / 1.15 + Math.abs(w) / .82 > 1.62 ? undefined : C.pre[w > .55 ? 2 : mancha3(u, v, w, .5) < .8 ? 0 : 1]);
    for (const u of [1.15, 2.0]){ for (const s of [-1, 1]) G.tirar(u, u + .45, ...[s * .42, s * 1.3].sort((a, b) => a - b), -.4, .4); G.pintar(u, u + .45, -.5, .5, -.45, .45, C.pre[4]); }
    for (const u of [1.3, 2.15]) G.tirar(u - .1, u + .25, -.22, .22, .45, 1.0);
    tubo(G, 2.75, 2.95, 0, .62, liso('cza', 0), .3); boca(G, 2.95, .3);
    parafusos(K, [[.9, 0]], 1.0, .18);
  });
  def('ponta', 'compensador', [-.6, 3.2, -1.2, 1.2, -1.3, 1.3], (K, G) => {
    luva(K);
    tubo(G, .65, 2.8, 0, .82, (u, v, w) => { const a = Math.abs(v), c = Math.abs(w); return C.cza[a > .6 && c > .4 ? 3 : w > .5 ? 2 : 0]; });
    for (let i = 0; i < 3; i++){ const u = 1.05 + i * .56; G.tirar(u, u + .26, -.5, .5, .42, 1.1); G.pintar(u, u + .26, -.55, .55, .2, .45, C.pre[4]); }
    for (const s of [-1, 1]) G.pintar(1.0, 2.4, ...[s * .55, s * 1.1].sort((a, b) => a - b), -.14, .14, C.pre[3]);
    tubo(G, .65, .95, 0, .9, serrilha('fer', .2)); tubo(G, 2.6, 2.85, 0, .9, liso('fer', 0), .38); boca(G, 2.85, .3);
  });
  def('ponta', 'baioneta', [-2.8, 9.6, -1.2, 1.2, -2.6, 1.0], (K, G) => {
    G.chapa([[-2.4, -1.65], [.1, -1.65], [.25, -.35], [-2.2, -.35]], .42, (u, v, w, b) => b < .18 ? C.pre[3] : fra(u / .6) < .22 ? C.pre[4] : C.pol[0]);
    K.pino(-1.7, -1.0, .42, .22); K.pino(-.5, -1.0, .42, .22);
    G.forma(-1.25, -.45, -.62, .62, -1.0, .72, (u, v, w) => (Math.abs(v) > .4 || w > .45 || w < -.6) ? C.fer[u < -1.0 ? 3 : 0] : undefined);
    K.bloco(-.05, .5, -2.15, -.15, .55, 'fer');
    G.tirar(-.05, .5, -.25, .25, -.55, -.3);
    lamina(G, [[.4, -1.85], [6.4, -1.9], [8.2, -1.5], [9.3, -1.05], [8.0, -.8], [6.6, -.55], [.4, -.55]], .22, 'fer');
    G.pintar(1.1, 5.8, -.5, .5, -1.15, -.95, C.fer[3]);
    for (let u = 1.0; u < 3.2; u += .55) G.tirar(u, u + .25, -.4, .4, -.62, -.4);
  });
  def('ponta', 'baioneta_agulha', [-2.8, 11.2, -1.2, 1.2, -2.2, 1.0], (K, G) => {
    G.linha([-2.2, 0, -1.05], [-.2, 0, -1.05], .46, couroEnrolado(.55));
    G.linha([-2.45, 0, -1.05], [-2.2, 0, -1.05], .52, liso('fer', 0));
    for (const u of [-1.9, -.25]) G.forma(u - .25, u + .25, -.66, .66, -1.2, .7, (a, v, w) => (Math.abs(v) > .42 || w > .44 || w < -.62) ? C.fer[a < u ? 3 : 0] : undefined);
    tubo(G, -.2, .55, -1.05, .56, serrilha('cza', .24));
    /* a haste fina, de três quinas, que vai afinando */
    G.forma(.5, 10.8, -.5, .5, -1.7, -.4, (u, v, w) => { const r = interp([[.5, .42], [6.5, .3], [10.8, .08]], u); const dw = w + 1.05; if (Math.abs(v) > r - Math.max(0, dw) * .6 || dw < -r * .7 || dw > r) return Math.abs(v) < .1 && Math.abs(dw) < .12 ? C.aco[0] : undefined; return Math.abs(v) < .12 && dw > r - .22 ? C.aco[4] : C.cza[dw < -.1 ? 3 : 0]; });
    parafusos(K, [[-1.9, .1], [-.25, .1]], .66, .16);
  });
  def('ponta', 'faca_amarrada', [-3.4, 6.8, -1.4, 1.2, -3.8, 1.0], (K, G) => {
    G.chapa([[-2.6, -1.3], [.4, -1.3], [.4, -.35], [-2.5, -.35]], .36, (u, v, w) => madeira('mad2')(u, v, w + .8));
    lamina(G, [[.3, -1.55], [4.8, -1.6], [6.5, -.95], [5.0, -.7], [.3, -.48]], .16);
    for (const [u, w, r] of [[2.2, -1.0, .45], [4.1, -1.2, .32]]) G.mancha(u, w, r, C.oxi[0], C.oxi[2]);
    for (let u = -2.35; u < 0; u += .74) G.forma(u, u + .44, -.72, .72, -1.52, .66, (a, v, w) => (Math.abs(v) > .46 || w > .42 || w < -1.28) ? corda(a * 1.6, v, w) : undefined);
    G.forma(.2, .75, -.55, .55, -1.7, -.3, (u, v, w) => (Math.abs(v) > .24 || w > -.5 || w < -1.5) ? fitaEnrolada(.34, 'fit')(u, v, w) : undefined);
    no(G, -1.2, -.72, -1.3, -1, 1.8);
  });
  def('ponta', 'prego_amarrado', [-3.4, 8.2, -1.4, 1.2, -4.0, 1.0], (K, G) => {
    G.chapa([[-2.6, -1.25], [.2, -1.25], [.2, -.4], [-2.6, -.4]], .34, (u, v, w) => madeira('tab')(u, v, w + .8));
    /* um prego grande de trilho, enferrujado */
    G.forma(.1, .65, -.46, .46, -1.35, -.42, (u, v, w) => C.oxi[u < .35 ? 3 : 0]);
    G.linha([.5, 0, -.9], [5.6, 0, -.92], .36, (u, v, w) => C[mancha3(u, v, w, .5) < .55 ? 'oxi' : 'fer'][mancha3(u, v, w, .3) < .3 ? 1 : 0]);
    G.linha([5.5, 0, -.92], [7.7, 0, -.88], .34, (u) => C.cza[u > 6.9 ? 2 : 0], .12);
    for (const a of [1.3, 2.1]) G.linha([a, -.3, -.9], [a + .35, -.62, -1.25], .17, liso('oxi', 1), .1);
    for (let u = -2.35; u < .1; u += .52) G.forma(u, u + .24, -.64, .64, -1.45, .66, (a, v, w) => (Math.abs(v) > .42 || w > .42 || w < -1.22) ? C[mancha3(a, v, w, .3) < .25 ? 'oxi' : 'cza'][mancha3(a, v, w, .3) < .25 ? 0 : 2] : undefined);
    G.forma(-1.5, -.8, -.74, .74, -1.58, .74, (a, v, w) => (Math.abs(v) > .5 || w > .5 || w < -1.32) ? fitaEnrolada(.32, 'pre')(a, v, w) : undefined);
    G.caminho([[-2.3, -.66, -1.1], [-2.9, -.8, -2.1], [-2.5, -.8, -3.1]], .14, liso('cza', 2));
  });

  /* ---------------------------------------------------------------- embaixo do cano (origem: por baixo) */
  def('baixo', 'lanterna', [-2.8, 3.2, -1.3, 1.3, -2.4, .4], (K, G) => {
    presilha(K, -1.0, 1.0);
    tubo(G, -1.9, 1.75, -1.15, .66, corpoDe('pre', -1.15, .66));
    for (let u = -1.35; u < .9; u += .5) tubo(G, u, u + .22, -1.15, .72, liso('pre', 3));
    tubo(G, 1.7, 2.8, -1.15, .86, corpoDe('esc', -1.15, .86)); tubo(G, 2.45, 2.65, -1.15, .94, liso('cza', 0), .6);
    G.tirar(2.62, 2.9, -.55, .55, -1.7, -.6); K.solta(2.62, 2.78, -.52, .52, -1.66, -.64, 'a_luz');
    tubo(G, -2.35, -1.85, -1.15, .55, serrilha('bor', .2)); G.linha([-2.5, 0, -1.15], [-2.35, 0, -1.15], .3, liso('lar', 0));
    G.forma(.9, 1.4, -.25, .25, -2.0, -1.7, liso('cza', 1));
    G.pintar(-1.6, -.7, -1.0, -.4, -1.25, -1.05, C.bra[0]);
  });
  def('baixo', 'lanterna_mini', [-1.8, 2.2, -1.2, 1.2, -1.9, .4], (K, G) => {
    presilha(K, -.75, .75, .4);
    G.forma(-1.1, 1.0, -.58, .58, -1.4, -.45, (u, v, w) => Math.abs(v) > .4 && Math.abs(w + .92) > .3 ? undefined : C.are[w > -.65 ? 2 : mancha3(u, v, w, .5) < .8 ? 0 : 1]);
    tubo(G, .95, 1.7, -.95, .58, corpoDe('esc', -.95, .58)); G.tirar(1.55, 1.8, -.36, .36, -1.31, -.59); K.solta(1.55, 1.68, -.34, .34, -1.28, -.62, 'a_luz');
    G.forma(-1.35, -1.05, -.35, .35, -1.2, -.65, liso('bor', 0));
    parafusos(K, [[-.6, -.95]], .58, .17); G.pintar(-.1, .6, -.8, -.4, -1.05, -.85, C.lar[0]);
  });
  def('baixo', 'lanterna_fita', [-2.8, 3.0, -1.4, 1.2, -3.4, .8], (K, G) => {
    tubo(G, -2.2, 1.4, -.65, .64, tinta('ver', .08, 'cza'));
    for (let u = -1.4; u < .9; u += .46) tubo(G, u, u + .2, -.65, .68, liso('ver', 3));
    tubo(G, 1.35, 2.35, -.65, .82, corpoDe('cza', -.65, .82)); tubo(G, 2.15, 2.35, -.65, .9, liso('aco', 0), .55);
    G.tirar(2.2, 2.5, -.5, .5, -1.15, -.15); K.solta(2.2, 2.36, -.48, .48, -1.12, -.18, 'a_luz');
    for (const u of [-1.8, .35]) G.forma(u, u + .75, -.86, .86, -1.5, .55, (a, v, w) => (Math.abs(v) > .55 || w > .02 || w < -1.2) ? fitaEnrolada(.34, 'fit')(a, v, w) : undefined);
    G.forma(-1.5, -.7, -1.1, -.8, -3.1, -1.1, (u, v, w) => u > -1.45 + (w + 1.1) * .1 && u < -.85 + (w + 1.1) * .16 && w > -2.7 - fra(u * 3.7) * .4 ? C.fit[fra(w * 1.6) < .2 ? 1 : 0] : undefined);
    G.forma(-.45, .05, -.9, -.55, -.95, -.45, liso('pre', 0));
  });
  def('baixo', 'laser', [-1.9, 2.3, -1.3, 1.3, -1.7, .4], (K, G) => {
    presilha(K, -1.0, 1.1, .45);
    K.bloco(-1.4, 1.6, -1.35, -.4, .6, 'esc', {chanfro:.24});
    G.forma(1.55, 1.85, -.34, .34, -1.15, -.5, (u, v, w) => Math.hypot(v, w + .82) < .34 ? C.pre[3] : undefined);
    K.solta(1.85, 1.97, -.14, .14, -.96, -.68, 'a_laser'); K.solta(1.97, 12, -.045, .045, -.865, -.775, 'a_laser');
    G.pintar(-.8, -.1, -1.0, -.4, -.85, -.55, C.ama[0]); G.pintar(-.55, -.35, -1.0, -.4, -.78, -.62, C.pre[0]);
    torre(G, 'v', .6, .55, -.88, .26, .3, 'ver'); parafusos(K, [[1.2, -.75]], .6, .16);
    G.forma(-1.65, -1.38, -.3, .3, -1.05, -.65, liso('bor', 0));
  });
  def('baixo', 'laser_verde', [-1.7, 2.0, -1.3, 1.3, -1.7, .4], (K, G) => {
    presilha(K, -.85, .9, .42);
    K.bloco(-1.15, 1.25, -1.3, -.4, .55, 'are', {chanfro:.28});
    for (let u = -.85; u < .3; u += .4) G.pintar(u, u + .18, -.8, .8, -1.3, -1.05, C.are[3]);
    G.forma(1.2, 1.5, -.34, .34, -1.2, -.5, (u, v, w) => Math.hypot(v, w + .85) < .34 ? C.pre[0] : undefined);
    K.solta(1.5, 1.62, -.16, .16, -1.0, -.7, 'a_laser_verde'); K.solta(1.62, 11.5, -.045, .045, -.895, -.805, 'a_laser_verde');
    G.pintar(.35, .9, -.9, -.4, -.8, -.55, C.lon[2]);
    torre(G, 'v', -.5, .5, -.8, .24, .3, 'cza'); G.forma(-1.4, -1.12, -.28, .28, -1.05, -.6, liso('lar', 0));
  });
  def('baixo', 'modulo_luz_laser', [-2.0, 2.6, -1.6, 1.6, -2.0, .4], (K, G) => {
    presilha(K, -1.1, 1.2, .5);
    K.bloco(-1.6, 1.6, -1.65, -.4, 1.05, 'pol', {chanfro:.32});
    G.forma(1.55, 1.9, -.95, -.1, -1.5, -.58, (u, v, w) => Math.hypot(v + .52, w + 1.04) < .46 ? C.cza[Math.hypot(v + .52, w + 1.04) > .34 ? 1 : 3] : undefined);
    G.tirar(1.72, 2.0, -.84, -.2, -1.36, -.72); K.solta(1.72, 1.86, -.82, -.22, -1.34, -.74, 'a_luz');
    G.forma(1.55, 1.85, .25, .85, -1.3, -.75, (u, v, w) => Math.hypot(v - .55, w + 1.02) < .3 ? C.pre[0] : undefined);
    K.solta(1.85, 1.97, .43, .67, -1.14, -.9, 'a_laser');
    for (let u = -1.2; u < 1.0; u += .42) G.pintar(u, u + .2, -1.3, 1.3, -1.65, -1.45, C.pol[3]);
    for (const s of [-1, 1]) G.linha([-1.45, s * 1.05, -1.0], [-.9, s * 1.12, -1.0], .24, liso('bor', 0));
    G.pintar(-.4, .7, -1.3, -.9, -.9, -.65, C.ama[0]);
    torre(G, 'w', -.2, 0, -1.65, .3, -.28, 'ver'); parafusos(K, [[.95, -1.05], [-.6, -1.35]], 1.05, .17);
  });
  def('baixo', 'punho_frontal', [-1.4, 1.4, -1.2, 1.2, -4.8, .4], (K, G) => {
    presilha(K, -1.1, 1.1, .5);
    G.forma(-.75, .75, -.62, .62, -3.95, -.45, (u, v, w) => { const sulco = w > -3.5 && w < -.85 && fra(w / .66) < .3, x = Math.abs(u) / (sulco ? .54 : .7), y = Math.abs(v) / (sulco ? .46 : .58); return x ** 3 + y ** 3 <= 1 ? (sulco ? C.pre[4] : C.pol[mancha3(u, v, w, .5) < .75 ? 0 : 1]) : undefined; });
    K.bloco(-.85, .85, -4.45, -3.9, .66, 'pre', {chanfro:.2}); tubo(G, -.9, -.7, -.65, .3, liso('cza', 0));
    G.pintar(-.8, .8, -1, 1, -.85, -.62, C.lar[0]); parafusos(K, [[0, -4.2]], .66, .18);
  });
  def('baixo', 'punho_curto', [-1.4, 1.4, -1.2, 1.2, -3.4, .4], (K, G) => {
    presilha(K, -1.05, 1.05, .5);
    G.forma(-.9, .9, -.68, .68, -2.55, -.45, (u, v, w) => { const t = (-.45 - w) / 2.1, lu = .62 + .25 * Math.sin(t * Math.PI * .9) , lv = .5 + .14 * Math.sin(t * Math.PI); return (Math.abs(u) / lu) ** 2.6 + (Math.abs(v) / lv) ** 2.6 <= 1 ? ((Math.floor((u + w) / .26) + Math.floor((u - w) / .26) + 200) % 2 && t > .25 && t < .85 ? C.are[3] : C.are[mancha3(u, v, w, .5) < .8 ? 0 : 1]) : undefined; });
    K.bloco(-.75, .75, -2.95, -2.5, .55, 'pre', {chanfro:.18});
    G.pintar(-.9, .9, -1, 1, -.85, -.62, C.pre[0]);
  });
  def('baixo', 'punho_angulado', [-2.8, 2.4, -1.2, 1.2, -2.8, .4], (K, G) => {
    K.bloco(-2.1, 1.9, -.5, .15, .5, 'pre', {chanfro:.12});
    G.chapa([[-2.05, -.45], [1.85, -.45], [1.35, -1.2], [-1.2, -2.4], [-1.85, -2.25]], .56, (u, v, w, b) => { if (b < .2) return C.pre[3]; if (b > .36 && w < -.8 && fra((u + w * 1.5) / .62) < .26) return C.pol[3]; return C.pol[mancha3(u, v, w, .5) < .78 ? 0 : 1]; });
    G.chapa([[-.35, -.85], [.75, -.85], [-.35, -1.45]], 3, () => 0);
    parafusos(K, [[-1.5, -.2], [1.35, -.2]], .5, .2); G.pintar(-1.9, -1.4, -.9, .9, -1.95, -1.75, C.lar[0]);
  });
  def('baixo', 'bipe', [-1.3, 1.3, -4.4, 4.4, -7.4, .4], (K, G) => {
    K.bloco(-.8, .8, -.75, .15, .72, 'fer', {chanfro:.18}); parafusos(K, [[0, -.3]], .72, .26);
    G.linha([0, -1.0, -.62], [0, 1.0, -.62], .24, liso('cza', 0));
    for (const s of [-1, 1]){
      G.linha([0, s * .75, -.65], [0, s * 2.05, -3.5], .36, liso('esc', 0));
      for (let t = .28; t < .75; t += .13) G.linha([0, s * (.75 + 1.3 * t), -.65 - 2.85 * t], [0, s * (.75 + 1.3 * (t + .04)), -.65 - 2.85 * (t + .04)], .44, liso('fer', 3));
      G.linha([0, s * 1.95, -3.3], [0, s * 3.05, -6.2], .27, liso('cza', 0));
      G.linha([0, s * 1.98, -3.4], [0, s * 2.1, -3.7], .46, liso('fer', 0));
      G.forma(-.55, .55, ...[s * 2.65, s * 3.75].sort((a, b) => a - b), -6.85, -6.3, (u, v, w) => C.bor[fra(u / .34) < .3 && w < -6.6 ? 4 : 0]);
      G.fio([[.35, s * .75, -.7], [.35, s * 1.35, -2.1], [.35, s * .9, -.9]], C.aco[0]);
    }
  });

  /* ---------------------------------------------------------------- carregadores (origem: o fundo do de fábrica) */
  def('carregador', 'estendido', [-1.6, 2.0, -1.2, 1.2, -4.8, .6], (K, G) => {
    K.bloco(-1.1, 1.1, -.25, .4, .64, 'esc', {chanfro:.14});
    corpoDoPente(G, [[-1.05, .0], [1.05, .0], [1.35, -2.6], [1.4, -3.9], [-.75, -3.9], [-.85, -2.6]], .56, 'pol');
    G.chapa([[-.95, -3.85], [1.55, -3.85], [1.45, -4.45], [-.85, -4.45]], .72, (u, v, w, b) => C.pre[b < .18 ? 3 : 0]);
    G.pintar(-1.2, 1.7, -.9, .9, -1.25, -1.0, C.ama[0]); parafusos(K, [[.2, -4.15]], .72, .18);
  });
  def('carregador', 'tambor', [-3.4, 3.4, -1.7, 1.7, -6.4, .6], (K, G) => {
    corpoDoPente(G, [[-.85, .35], [.85, .35], [.9, -1.4], [-.8, -1.4]], .56, 'esc', {nervuras:false});
    const cw = -3.5;
    G.forma(-3.05, 3.05, -1.45, 1.45, cw - 2.65, -.9, (u, v, w) => {
      const d = Math.hypot(u, w - cw); if (d > 2.62 || w > -.9) return undefined;
      const meia = d > 2.15 ? .95 : 1.2; if (Math.abs(v) > meia) return undefined;
      if (d > 2.15) return C.esc[d > 2.4 ? 3 : 2];
      if (Math.abs(v) > meia - .2){ const a = Math.atan2(w - cw, u); if (d > .85 && fra(a / .785) < .16) return C.esc[3]; if (d < .85) return C.cza[d < .32 ? 3 : 0]; if (Math.abs(d - 1.55) < .1) return C.esc[2]; }
      return C.esc[mancha3(u, v, w, .6) < .8 ? 0 : 1];
    });
    for (const s of [-1, 1]){ G.linha([0, s * 1.15, cw], [0, s * 1.5, cw], .36, liso('cza', 2)); for (const a of [.78, 2.36, 3.93, 5.5]) G.linha([Math.cos(a) * 1.75, s * 1.1, cw + Math.sin(a) * 1.75], [Math.cos(a) * 1.75, s * 1.32, cw + Math.sin(a) * 1.75], .2, liso('aco', 0)); }
    G.pintar(-.7, .7, -1.6, -1.0, cw + 1.05, cw + 1.3, C.ama[0]);
  });
  def('carregador', 'tambor_duplo', [-3.2, 3.2, -4.0, 4.0, -6.0, .6], (K, G) => {
    corpoDoPente(G, [[-.85, .35], [.85, .35], [.9, -1.6], [-.8, -1.6]], .56, 'pre', {nervuras:false});
    K.bloco(-.95, .95, -2.3, -1.45, 1.35, 'esc', {chanfro:.2});
    for (const s of [-1, 1]){
      const cv = s * 2.15, cw = -3.35;
      G.forma(-1.05, 1.05, cv - 1.75, cv + 1.75, cw - 1.75, cw + 1.75, (u, v, w) => {
        const d = Math.hypot(v - cv, w - cw); if (d > 1.7) return undefined; if (Math.abs(u) > (d > 1.3 ? .75 : .98)) return undefined;
        if (d > 1.3) return C.esc[d > 1.5 ? 3 : 2];
        if (Math.abs(u) > .78){ if (d < .5) return C.cza[d < .2 ? 3 : 0]; if (fra(Math.atan2(w - cw, v - cv) / 1.047) < .15) return C.esc[3]; }
        return C.esc[mancha3(u, v, w, .6) < .8 ? 0 : 1];
      });
      G.linha([.95, cv, cw], [1.2, cv, cw], .32, liso('cza', 2));
    }
    G.pintar(-1.2, 1.2, -.7, .7, -2.0, -1.75, C.ama[0]);
  });
  def('carregador', 'duplo', [-1.6, 1.8, -1.2, 2.4, -1.2, 5.6], (K, G) => {
    K.bloco(-1.0, 1.0, -.6, .35, .55, 'pre', {chanfro:.14});
    G.forma(-.95, .95, .75, 1.75, -.45, 4.65, (u, v, w) => Math.abs(u) > .78 || Math.abs(v - 1.25) > .34 || fra(w / 1.1) > .1 ? (Math.abs(Math.abs(u) - .35) < .1 && (v < .95 || v > 1.55) ? C.pol[3] : C.pol[mancha3(u, v, w, .55) < .8 ? 0 : 1]) : C.pol[3]);
    G.forma(-1.1, 1.1, .65, 1.85, 4.6, 5.1, (u, v, w) => C.pre[w > 4.85 ? 0 : 3]);
    latao(G, -.65, .7, .98, 1.52, -.65);
    for (const w of [.5, 2.6]) G.forma(-1.18, 1.18, -.78, 1.98, w - .55, w + .35, (u, v, c) => (Math.abs(u) > .95 || v < -.55 || v > 1.74) ? fitaEnrolada(.38, 'fit')(u, v, c) : undefined);
    G.forma(.6, 1.3, 1.95, 2.2, .1, 1.9, (u, v, w) => u > .7 - (w - 1.9) * .1 && u < 1.2 - (w - 1.9) * .1 ? C.fit[fra(w * 1.7) < .2 ? 1 : 0] : undefined);
  });
  def('carregador', 'transparente', [-1.7, 2.1, -1.2, 1.2, -4.8, .6], (K, G) => {
    K.bloco(-1.1, 1.1, -.25, .4, .64, 'pre', {chanfro:.14});
    G.chapa([[-1.0, .0], [1.05, .0], [1.4, -3.7], [-.75, -3.7]], .56, (u, v, w, b) => b < .18 ? C.len[4] : (Math.abs(u - (-.4 - w * .09)) < .12 ? C.len[3] : C.len[mancha3(u, v, w, .8) < .75 ? 1 : 0]));
    /* os cartuchos aparecendo, um em cima do outro, dos dois lados */
    for (let i = 0; i < 6; i++){ const w = -.45 - i * .55, d = -w * .09; for (const s of [-1, 1]) G.pintar(-.55 + d, .85 + d, ...[s * .36, s * .8].sort((a, b) => a - b), w - .18, w + .14, (u) => C.lat[u > .45 + d ? 3 : 0]); }
    G.chapa([[-.9, -3.65], [1.6, -3.65], [1.5, -4.35], [-.8, -4.35]], .72, (u, v, w, b) => C.pre[b < .18 ? 3 : 0]);
    parafusos(K, [[.35, -4.0]], .72, .18);
  });
  def('carregador', 'com_puxador', [-2.0, 2.0, -1.2, 1.2, -4.2, .6], (K, G) => {
    K.bloco(-1.1, 1.1, -.3, .4, .62, 'esc', {chanfro:.14});
    G.chapa([[-1.15, -.25], [1.25, -.25], [1.35, -1.25], [-1.05, -1.25]], .72, (u, v, w, b) => b < .18 ? C.bor[4] : fra(u / .42) < .25 ? C.bor[3] : C.bor[0]);
    /* a alça de fita para puxar */
    const laco = [[-.6, -1.2], [-.75, -2.4], [-.35, -3.35], [.55, -3.4], [1.0, -2.45], [.8, -1.2]];
    for (const v of [-.24, 0, .24]) G.caminho(laco.map(([u, w]) => [u, v, w]), .17, (u, a, w) => C.lon[fra((u + w) * 1.2) < .22 ? 3 : 0]);
    G.forma(-.45, .65, -.5, .5, -3.65, -3.1, liso('lar', 0));
    parafusos(K, [[.1, -.75]], .72, .2); G.pintar(-1.3, 1.5, -.9, .9, -.55, -.35, C.lar[0]);
  });
  def('carregador', 'amarrado_arame', [-2.4, 2.8, -1.2, 2.4, -3.4, 4.6], (K, G) => {
    K.bloco(-.95, .95, -.5, .35, .55, 'oxi', {chanfro:.14});
    G.chapa([[-.9, -.45], [.95, -.45], [2.1, 3.7], [.35, 4.15]], .5, (u, v, w, b) => b < .18 ? C.fer[4] : fra((u * .9 + w * .25) / .6) < .18 ? C.fer[3] : C[mancha3(u, v, w, .6) < .3 ? 'oxi' : 'fer'][0]);
    /* o segundo vai torto, de lado, preso com arame */
    G.chapa([[-.35, -.6], [1.2, -.9], [2.55, 3.2], [1.05, 3.6]], .42, () => 0);
    G.forma(-.4, 2.5, .7, 1.7, -.8, 3.6, (u, v, w) => { const d = u - (-.25 + (w + .6) * .34); return d > 0 && d < 1.45 && w > -.75 + (u + .35) * -.18 && w < 3.55 - (u - 1.0) * .27 ? C[mancha3(u, v, w, .7) < .35 ? 'oxi' : 'fer'][d < .2 || d > 1.25 ? 4 : 1] : undefined; });
    latao(G, 1.2, 2.2, .95, 1.45, 3.75);
    for (const w of [.45, .8, 2.15, 2.5]) G.caminho([[-.9 + (w + .5) * .28, -.65, w], [1.4 + (w + .5) * .28, -.65, w + .1], [1.5 + (w + .5) * .3, 1.85, w + .12], [-.4 + (w + .5) * .3, 1.85, w], [-.9 + (w + .5) * .28, -.65, w]], .15, (u, v, c) => C[mancha3(u, v, c, .3) < .22 ? 'oxi' : 'cza'][mancha3(u, v, c, .3) < .22 ? 0 : 2]);
    G.caminho([[-.5, -.7, .8], [-1.4, -.85, .1], [-1.2, -.9, -1.0]], .14, liso('cza', 2));
    G.forma(-.5, 1.9, -.72, 1.9, 1.3, 1.75, (u, v, w) => (v < -.5 || v > 1.65) && u > -.45 + w * .2 && u < 1.55 + w * .2 ? fitaEnrolada(.34, 'pre')(u, v, w) : undefined);
  });

  /* ================================================================ o catálogo */
  /* os 16 de sempre ganham o desenho fino */
  for (const slot of ['mira', 'ponta', 'baixo', 'carregador']) for (const [id, desenhar] of Object.entries(FEITIO[slot])) if (MODS_ARMA[slot][id]) MODS_ARMA[slot][id].desenhar = desenhar;

  /* os 20 novos. como = a família (efeito no jogo); o resto são ajustes: só números de jogo, provisórios */
  const NOVOS = {
    mira:{
      ponto_tubo:{nome:'Ponto vermelho de tubo longo', ideia:'um pouco mais firme que o ponto comum', como:'ponto', zoom:1.5, firme:.9},
      ponto_aberto:{nome:'Mira aberta compacta', ideia:'visão livre em volta do ponto verde', como:'ponto', zoom:1.2,
        reticulo:'<circle r="9" fill="#35ff6a" opacity=".16"/><path d="M-9 8L0 -1L9 8" fill="none" stroke="#35ff6a" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>'},
      holo_larga:{nome:'Holográfica de janela larga', ideia:'a que mais deixa ver em volta', como:'holografica', zoom:1.2,
        reticulo:'<g fill="none" stroke="#ffb020" stroke-width="2"><path d="M-30 -14A34 34 0 0 1 30 -14M-30 14A34 34 0 0 0 30 14M-20 0H-9M9 0H20M0 9V20"/></g><circle r="2.2" fill="#ffd070"/>'},
      luneta_curta:{nome:'Luneta curta', ideia:'meio-termo: aproxima sem apertar tanto a visão', como:'luneta', zoom:2.4},
      luneta_longa:{nome:'Luneta de longo alcance', ideia:'aproxima muito; péssima de perto', como:'luneta', zoom:6},
      argola:{nome:'Mira de argola', ideia:'de ferro, firme e sem bateria', como:'arame', zoom:1.35, firme:.88},
    },
    ponta:{
      freio_boca:{nome:'Freio de boca', ideia:'segura o coice', soMilitar:true, coice:.82},
      compensador:{nome:'Compensador', ideia:'o cano sobe menos nas rajadas', soMilitar:true, coice:.87},
      chama_garfo:{nome:'Quebra-chama de garfo', ideia:'o tiro denuncia menos à noite', soMilitar:true, como:'quebra_chama', comprimento:3.3},
      baioneta_agulha:{nome:'Baioneta de agulha', ideia:'ataque de perto mais comprido', soMilitar:true, soLonga:true, como:'baioneta', comprimento:2.8},
      prego_amarrado:{nome:'Prego de trilho amarrado (gambiarra)', ideia:'ataque de perto; pode soltar', soGamb:true, soLonga:true, como:'faca_amarrada'},
    },
    baixo:{
      punho_curto:{nome:'Empunhadura curta', ideia:'segura quase como a comprida', soMilitar:true, soLonga:true, como:'punho_frontal'},
      punho_angulado:{nome:'Empunhadura angulada', ideia:'um pouco mais de firmeza, sem mudar a pegada', soMilitar:true, soLonga:true, firme:.84},
      lanterna_mini:{nome:'Lanterna compacta', ideia:'ilumina e ocupa pouco espaço', soMilitar:true, como:'lanterna'},
      laser_verde:{nome:'Apontador laser verde', ideia:'o ponto verde aparece mais', soMilitar:true, como:'laser', corLaser:'#3CF06A'},
      modulo_luz_laser:{nome:'Módulo de luz e laser', ideia:'os dois juntos; chama atenção em dobro', soMilitar:true, luz:true, aponta:true},
    },
    carregador:{
      transparente:{nome:'Carregador transparente', ideia:'dá para ver quanto resta; troca um pouco mais rápida', cap:1, rec:.92},
      com_puxador:{nome:'Carregador com puxador', ideia:'sai mais depressa da arma', cap:1, rec:.8},
      tambor_duplo:{nome:'Tambor duplo', ideia:'o que mais leva munição, e o mais lento de trocar', soLonga:true, cap:2.8, rec:1.5},
      amarrado_arame:{nome:'Carregadores amarrados com arame (gambiarra)', ideia:'um pouco mais de munição, troca ruim', soGamb:true, cap:1.35, rec:1.15},
    },
  };
  for (const [slot, lista] of Object.entries(NOVOS)) for (const [id, d] of Object.entries(lista)) MODS_ARMA[slot][id] = {...d, desenhar:FEITIO[slot][id]};
})();
