/* VINTE ARMAS DE FOGO NOVAS, em voxel fino. São objetos de cena do jogo: só a aparência por fora, com nomes
   genéricos, sem marcas, sem copiar modelos reais, sem mecanismo, medidas de verdade ou instrução de montagem.
   Os números (dano, pente, recarga...) são regra de jogo, inventados e provisórios.
   Tudo o que cada arma precisa fica aqui; primeira.js, som.js, miras.js, maos.js e itens.js leem daqui.
   Carregado logo depois de armas-finas.js.
   u = ao longo (a empunhadura fica em u = 0), v = lado, w = para cima, em blocos. O pente é uma segunda escultura,
   para sair na recarga. */
const ARMAS_NOVAS = {};
(() => {
  const {grade, C, mancha3, fra, entre, interp, madeira, liso, tinta, rebite, enrolar, riscos} = ArmaFina.oficina;

  /* ================================================================ as peças que se combinam */
  /* a cor de uma superfície: quase lisa, com manchas leves */
  const sup = f => (u, v, w) => { const m = mancha3(u, v, w, .55); return C[f][m < .76 ? 0 : m < .91 ? 1 : 2]; };
  const veio = f => (u, v, w) => madeira(f)(u, v * 1.4, (w - 1) * 1.15);
  const pinta = f => f === 'mad' || f === 'mad2' || f === 'noz' || f === 'tab' ? veio(f) : sup(f);
  const MAE = f => ({pre:'a_preto', pol:'a_polimero', caq:'a_caqui', are:'a_caqui', mil:'a_verde_mil', esc:'a_aco_escuro', cza:'a_aco_escuro', fer:'a_ferro', aco:'a_aco', mad:'a_madeira', mad2:'a_madeira2', noz:'a_nogueira', tab:'a_tabua', lat:'a_latao', lar:'a_laranja', ver:'a_vermelho', bor:'a_borracha', lon:'a_lona', bra:'a_branco'}[f] || 'a_ferro');

  /* o conjunto de peças ligado a uma escultura. base = a silhueta simples, de onde saem as medidas */
  function pecas(G, base){
    const guarda = (u0, u1, v, w0, w1, f) => base.push([u0, u1, -v, v, w0, w1, MAE(f)]);
    const K = {G, base};
    /* um bloco com as quinas chanfradas, o brilho em cima e a sombra embaixo */
    K.bloco = (u0, u1, w0, w1, v, f, {chanfro = .24, silhueta = true, cor} = {}) => {
      const p = cor || pinta(f);
      G.forma(u0, u1, -v, v, w0, w1, (u, a, w) => {
        if (Math.abs(a) > v) return undefined;
        const lado = v - Math.abs(a), alto = Math.min(w1 - w, w - w0);
        if (lado < chanfro && alto < chanfro) return undefined;
        if (w1 - w < .26 && lado < chanfro + .26) return C[f][5] ?? C[f][2];
        if (w - w0 < .26 && lado < chanfro + .26) return C[f][3];
        return p(u, a, w);
      });
      if (silhueta) guarda(u0, u1, v, w0, w1, f);
    };
    /* uma chapa recortada de lado, com a beirada marcada */
    K.perfil = (pts, v, f, {cor, borda = 3, silhueta = true} = {}) => {
      const p = cor || pinta(f);
      G.chapa(pts, (u, w, b) => Math.min(v, .3 + b * .9), (u, a, w, b) => b < .2 ? C[f][borda] : p(u, a, w));
      if (silhueta){ const us = pts.map(q => q[0]), ws = pts.map(q => q[1]), mu = (Math.max(...us) - Math.min(...us)) * .08, mw = (Math.max(...ws) - Math.min(...ws)) * .1; guarda(Math.min(...us) + mu, Math.max(...us) - mu, v, Math.min(...ws) + mw, Math.max(...ws) - mw, f); }
    };
    /* frisos escuros na lateral */
    K.friso = (u0, u1, w, f = 'esc', v = 4) => G.pintar(u0, u1, -v, v, w - .1, w + .1, C[f][3]);
    K.risco = (u, w0, w1, f = 'esc', v = 4) => G.pintar(u - .1, u + .1, -v, v, w0, w1, C[f][3]);
    /* uma área pintada só num lado (s = 1 direita, -1 esquerda) */
    K.lado = (u0, u1, w0, w1, s, v, cor) => G.pintar(u0, u1, ...[s * (v - .3), s * (v + .5)].sort((a, b) => a - b), w0, w1, cor);
    /* a janela de ejeção: um retângulo claro, afundado */
    K.janela = (u0, u1, w0, w1, v) => { K.lado(u0 - .25, u1 + .25, w0 - .25, w1 + .25, 1, v, C.esc[3]); K.lado(u0, u1, w0, w1, 1, v, (u, a, w) => C.cza[Math.abs(w - (w0 + w1) / 2) < .18 ? 2 : u > u1 - .5 ? 5 : 0]); };
    K.pino = (u, w, v, r = .3, f = 'cza') => rebite(G, u, w, v, r, f === 'lat' ? 'lat' : 'aco', f !== 'liso');
    /* a trava: uma alavanca com o ponto vermelho */
    K.trava = (u, w, v) => { G.linha([u, -v - .02, w], [u + .9, -v - .02, w - .25], .22, liso('cza', 0)); G.linha([u, -v, w], [u, -v - .16, w], .32, liso('esc', 2)); K.lado(u - .7, u - .35, w - .1, w + .2, -1, v, C.ver[0]); K.lado(u + 1.25, u + 1.6, w - .45, w - .15, -1, v, C.bra[0]); };
    /* o cano: redondo, com o fio de luz em cima */
    K.cano = (u0, u1, r, wc, f = 'esc', v0 = 0) => {
      G.forma(u0, u1, v0 - r, v0 + r, wc - r - .1, wc + r + .1, (u, v, w) => { const d = Math.hypot(v - v0, w - wc); if (d > r) return undefined; return w - wc > r * .55 && Math.abs(v - v0) < .2 ? C[f][5] ?? C[f][2] : wc - w > r * .6 ? C[f][3] : C[f][mancha3(u, v, w, .7) < .8 ? 0 : 1]; });
      base.push([u0, u1, v0 - r, v0 + r, wc - r, wc + r, MAE(f)]);
    };
    K.anel = (u0, u1, r, wc, f = 'fer', v0 = 0) => G.forma(u0, u1, v0 - r, v0 + r, wc - r - .1, wc + r + .1, (u, v, w) => Math.hypot(v - v0, w - wc) <= r ? C[f][w - wc > r * .55 && Math.abs(v - v0) < .25 ? 2 : u - u0 < .26 || u1 - u < .26 ? 3 : 0] : undefined);
    /* o furo escuro na ponta */
    const furo = (u, r, wc, v0 = 0) => { G.tirar(u - .5, u + .1, v0 - r, v0 + r, wc - r, wc + r); G.pintar(u - 1.0, u - .45, v0 - r - .1, v0 + r + .1, wc - r - .1, wc + r + .1, (a, v, w) => Math.hypot(v - v0, w - wc) < r + .12 ? C.pre[4] : undefined); };
    /* a ponta do cano: coroa (lisa), chama (fendas na frente), freio (aberturas dos lados) */
    K.boca = (u, tipo, r, wc, f = 'pre', v0 = 0) => {
      if (tipo === 'coroa'){ K.anel(u - .75, u, r + .12, wc, f, v0); furo(u, Math.max(.2, r - .2), wc, v0); }
      if (tipo === 'chama'){ K.anel(u - 1.9, u - 1.5, r + .24, wc, 'fer', v0); K.anel(u - 1.5, u, r + .16, wc, f, v0); for (const [dv, dw] of [[0, 1], [1, 0], [-1, 0]]) G.tirar(u - .95, u + .1, v0 + dv * (r + .1) - (dv ? .45 : .12), v0 + dv * (r + .1) + (dv ? .45 : .12), wc + dw * (r + .1) - (dw ? .45 : .12), wc + dw * (r + .1) + (dw ? .45 : .12)); furo(u, Math.max(.2, r - .2), wc, v0); }
      if (tipo === 'freio'){ K.anel(u - 2.4, u, r + .42, wc, f, v0); for (const a of [u - 1.9, u - 1.1]){ for (const s of [-1, 1]) G.tirar(a, a + .4, ...[v0 + s * (r * .4), v0 + s * (r + .6)].sort((x, y) => x - y), wc - .35, wc + .35); G.pintar(a, a + .4, v0 - r, v0 + r, wc - .4, wc + .4, C.pre[4]); } G.tirar(u - 1.55, u - 1.2, v0 - .25, v0 + .25, wc + r * .6, wc + r + .6); furo(u, Math.max(.25, r - .15), wc, v0); }
      base.push([u - 1, u, v0 - r - .2, v0 + r + .2, wc - r - .2, wc + r + .2, MAE(f)]);
    };
    /* o trilho de dentes no alto */
    K.trilho = (u0, u1, w, v = .5, f = 'pre') => {
      G.forma(u0, u1, -v, v, w, w + .25, (u, a) => Math.abs(a) <= v - .1 ? C[f][3] : undefined);
      G.forma(u0, u1, -v, v, w + .25, w + .5, (u, a) => Math.abs(a) <= v && fra((u - u0) / .75) < .62 ? C[f][Math.abs(a) > v - .22 ? 2 : 0] : undefined);
      guarda(u0, u1, v, w, w + .5, f);
    };
    /* o guarda-mão: liso, estrias, furos, trilhos ou madeira */
    K.guardaMao = (u0, u1, w0, w1, v, f, estilo = 'liso') => {
      K.bloco(u0, u1, w0, w1, v, f, {chanfro:.3});
      const wm = (w0 + w1) / 2;
      if (estilo === 'estrias') for (let u = u0 + .8; u < u1 - .5; u += .85) G.pintar(u, u + .3, -v - .2, v + .2, w0 + .45, w1 - .45, C[f][4] ?? C[f][3]);
      if (estilo === 'furos') for (let u = u0 + .7; u < u1 - 1.2; u += 1.75){ for (const dw of [-.45, .5]){ G.tirar(u, u + 1.05, -v - .2, -v + .42, wm + dw - .24, wm + dw + .24); G.tirar(u, u + 1.05, v - .42, v + .2, wm + dw - .24, wm + dw + .24); G.pintar(u - .05, u + 1.1, -v + .1, v - .1, wm + dw - .3, wm + dw + .3, C.pre[4]); } }
      if (estilo === 'trilhos'){
        for (let u = u0 + .4; u < u1 - .6; u += .75){ for (const s of [-1, 1]) G.forma(u, u + .45, ...[s * v, s * (v + .22)].sort((a, b) => a - b), wm - .4, wm + .4, liso('pre', 0)); G.forma(u, u + .45, -.45, .45, w0 - .25, w0, liso('pre', 0)); }
        K.friso(u0 + .3, u1 - .3, w1 - .55, f);
      }
      if (estilo === 'madeira'){ K.friso(u0 + .5, u1 - .5, wm + .1, f); for (const u of [u0, u1 - .45]) K.anel(u, u + .45, Math.max(v, (w1 - w0) / 2) * .62, wm, 'fer'); G.forma(u0, u0 + .45, -v - .12, v + .12, w0 - .1, w1 + .1, (u, a, w) => Math.abs(a) > v - .2 || w < w0 + .2 || w > w1 - .2 ? C.fer[0] : undefined); G.forma(u1 - .45, u1, -v - .12, v + .12, w0 - .1, w1 + .1, (u, a, w) => Math.abs(a) > v - .2 || w < w0 + .2 || w > w1 - .2 ? C.fer[0] : undefined); }
    };
    /* o punho, sempre no mesmo lugar (é onde a mão fecha): textura, madeira ou dedos */
    K.punho = (f, tipo = 'textura', topo = 1.25, v = .62, fundo = -2.85) => {
      const d = (-2.85 - fundo) * .36;
      const pts = [[-1.2, topo], [1.05, topo], [-.2 - d, fundo + .3], [-.45 - d, fundo], [-2.3 - d, fundo], [-2.55 - d, fundo + .35]];
      G.chapa(pts, v, (u, a, w, b) => {
        if (b < .17) return C[f][3];
        if (tipo === 'textura' && w < topo - .7 && w > fundo + .5 && b > .36) return (Math.floor(u / .27 + 40) + Math.floor(w / .25 + 40)) % 2 ? C[f][4] ?? C[f][3] : C[f][1];
        if (tipo === 'dedos' && w < topo - .6 && fra((w - u * .42) / .85) < .24) return C[f][4] ?? C[f][3];
        return pinta(f)(u, a, w);
      });
      if (tipo === 'madeira'){ K.pino(-.85, -.65, v, .34, 'lat'); G.forma(-2.55 - d, -.25 - d, -v - .05, v + .05, fundo - .05, fundo + .35, (u, a, w) => C.fer[0]); }
      for (let i = 0; i < 4; i++){ const w1 = topo - i * (topo - fundo) / 4; base.push([-1.15 - i * .42, 1.05 - i * .42, -v, v, w1 - (topo - fundo) / 4, w1, MAE(f)]); }
    };
    /* a guarda e o gatilho, só o contorno de fora */
    K.gatilho = (f = 'pre', topo = 1.25) => { G.caminho([[.75, 0, -.2], [3.05, 0, -.2], [3.2, 0, .2], [3.2, 0, topo]], .2, liso(f, 0)); G.caminho([[1.85, 0, topo - .05], [1.62, 0, .75], [1.75, 0, .28]], .19, liso('cza', 3)); };
    /* a coronha: madeira, fixa, retratil, esqueleto, dobravel ou nenhuma. atras = onde ela termina */
    K.coronha = (tipo, f, {de = -3.8, atras = -14, alto = 3.2, baixo = 1.2} = {}) => {
      const soleira = (u, w0, w1, cor = 'pre', v = .72) => { G.forma(u - .85, u + .05, -v, v, w0, w1, (a, s, w) => a < u - .5 && fra(w / .55) < .3 ? undefined : C[cor][a < u - .55 ? 3 : 0]); guarda(u - .8, u, v, w0, w1, cor); };
      if (tipo === 'madeira'){
        K.perfil([[de, baixo], [de - 1.2, baixo - .35], [de - 3.4, baixo - .9], [atras + 2.4, -.95], [atras, -1.15], [atras, alto - .35], [atras + 3.5, alto - .2], [de - 2.4, alto - .35], [de, alto]], .66, f);
        G.forma(atras - .55, atras + .1, -.72, .72, -1.25, alto - .25, (u, v, w) => C.fer[fra(w / .8) < .15 ? 3 : 0]); guarda(atras - .55, atras, .72, -1.25, alto - .25, 'fer');
        for (const w of [-.55, alto - 1]) K.pino(atras + .35, w, .66, .26, 'lat');
        G.caminho([[de - 3.2, .62, .25], [atras + 4, .66, .55], [atras + 2.2, .66, .05]], .11, liso(f, 4));
      }
      if (tipo === 'fixa'){
        K.perfil([[de, baixo], [de - 2.6, baixo - .5], [atras + 3.4, -1.3], [atras, -1.3], [atras, alto + .1], [atras + 4.4, alto + .1], [atras + 5.4, alto - .35], [de, alto]], .66, f);
        G.chapa([[atras + 1.1, -.4], [atras + 2.9, -.45], [de - 3.2, .85], [atras + 4.6, 1.35], [atras + 1.1, 1.35]], 3, () => 0);
        G.forma(atras + .4, atras + 4.4, -.74, .74, alto + .1, alto + .6, (u, v, w) => Math.abs(v) < .7 && (w < alto + .35 || Math.abs(v) < .46) ? C.pre[fra(u / .65) < .16 ? 3 : 0] : undefined);
        soleira(atras, -1.35, alto + .2);
        for (const w of [-.8, alto - .55]) K.pino(atras + .55, w, .64, .24);
      }
      if (tipo === 'retratil'){
        K.cano(atras + 3.4, de, .42, alto - .62, 'esc');
        for (let u = atras + 5.2; u < de - .6; u += .72) G.pintar(u, u + .26, -.5, .5, alto - 1.2, alto - .75, C.pre[4]);
        K.anel(de - .65, de, .82, alto - .62, 'fer');
        K.perfil([[atras + 5.3, alto + .15], [atras + 5.3, alto - 1.35], [atras + 4.2, alto - 1.6], [atras + 3.2, -.75], [atras, -1.05], [atras, alto + .15]], .66, f);
        G.chapa([[atras + .9, -.15], [atras + 2.5, .0], [atras + 3.3, alto - 1.85], [atras + .9, alto - 1.85]], 3, () => 0);
        G.linha([atras + 3.4, 0, alto - 1.75], [atras + 4.6, 0, alto - 1.9], .26, liso('cza', 3));
        soleira(atras, -1.1, alto + .2);
        K.pino(atras + 4.3, alto - .55, .66, .28);
      }
      if (tipo === 'esqueleto'){
        K.perfil([[de, baixo], [atras + 4.6, -.1], [atras + 2.6, -1.2], [atras, -1.2], [atras, alto], [de, alto]], .6, f);
        G.chapa([[atras + 1.2, -.25], [atras + 2.5, -.25], [de - 1.5, baixo + .25], [de - 1.5, alto - .85], [atras + 1.2, alto - .85]], 3, () => 0);
        G.linha([atras + 1.1, 0, .4], [de - 2, 0, alto - .95], .3, liso(f, 1));
        G.forma(atras + 1.2, atras + 5.4, -.7, .7, alto, alto + .5, (u, v, w) => Math.abs(v) < .66 && (w < alto + .26 || Math.abs(v) < .42) ? C.bor[fra(u / .6) < .16 ? 4 : 0] : undefined);
        soleira(atras, -1.25, alto + .15, 'bor');
        K.pino(atras + 3.1, -.75, .6, .26);
      }
      if (tipo === 'dobravel'){
        for (const w of [alto - .35, baixo + .3]){ G.linha([de, 0, w], [atras + .8, 0, w], .3, liso(f, 0)); G.fio([[de - .2, 0, w + .25], [atras + 1, 0, w + .25]], C[f][2]); guarda(atras + .8, de, .22, w - .25, w + .25, f); }
        G.linha([atras + 2.6, 0, alto - .35], [atras + 3.6, 0, baixo + .3], .26, liso(f, 1));
        K.bloco(de - .75, de, baixo, alto, .7, 'fer'); K.pino(de - .38, (baixo + alto) / 2, .7, .34);
        G.chapa([[atras + 1, alto + .2], [atras + .1, alto + .1], [atras - .35, -.4], [atras + .6, -.55], [atras + 1, baixo - .2]], .56, (u, v, w, b) => C.pre[b < .2 ? 3 : 0]); guarda(atras, atras + .9, .56, -.4, alto, 'pre');
      }
      if (tipo === 'nenhuma'){ K.bloco(de - .8, de, baixo + .25, alto - .25, .55, f); K.anel(de - 1.25, de - .8, .5, (baixo + alto) / 2, 'fer'); }
    };
    /* a mira de fábrica da frente (com as abas) e a de trás (com o entalhe) */
    K.massa = (u, w0, w1) => { K.bloco(u - .5, u + .5, w0 - .1, w0 + .45, .45, 'fer'); G.forma(u - .22, u + .22, -.2, .2, w0 + .45, w1, liso('pre', 0)); for (const s of [-1, 1]) G.caminho([[u, s * .42, w0 + .35], [u, s * .62, w1 - .35], [u, s * .5, w1 + .1]], .17, liso('esc', 0)); G.pintar(u - .3, u + .3, -.25, .25, w1 - .26, w1 + .1, C.lar[0]); guarda(u - .3, u + .3, .45, w0, w1, 'pre'); };
    K.alca = (u, w0, w1) => { K.bloco(u - .55, u + .55, w0 - .1, w1 - .35, .5, 'esc'); for (const s of [-1, 1]){ G.forma(u - .3, u + .3, ...[s * .18, s * .52].sort((a, b) => a - b), w1 - .35, w1, liso('pre', 0)); } K.pino(u, w0 + .15, .5, .2); guarda(u - .5, u + .5, .5, w0, w1, 'pre'); };
    /* a luneta: tubo, sinos, lentes, anéis e torres. chao = o alto da arma, onde os pés apoiam */
    K.luneta = (u0, u1, wc, r, chao, f = 'pre') => {
      const tubo = (a, b, raio, cor) => G.forma(a, b, -raio - .1, raio + .1, wc - raio - .1, wc + raio + .1, (u, v, w) => Math.hypot(v, w - wc) <= raio ? cor(u, v, w) : undefined);
      tubo(u0 + 1.6, u1 - 2, r * .72, (u, v, w) => C[f][w - wc > r * .4 && Math.abs(v) < .2 ? 2 : 0]);
      tubo(u0, u0 + 1.75, r, (u, v, w) => C[f][fra(u / .42) < .3 && u > u0 + .6 ? 3 : w - wc > r * .6 ? 2 : 0]);
      tubo(u1 - 2.2, u1, r * 1.08, (u, v, w) => C[f][u > u1 - .3 ? 3 : w - wc > r * .65 ? 2 : 0]);
      for (const [a, b, raio] of [[u0 - .22, u0, r * .74], [u1, u1 + .22, r * .82]]) tubo(a, b, raio, (u, v, w) => Math.hypot(v + r * .26, w - wc - r * .26) < .22 ? C.len[3] : Math.hypot(v, w - wc) > raio - .2 ? C.len[4] : v + (w - wc) < -.1 ? C.len[2] : C.len[0]);
      const um = (u0 + u1) / 2;
      for (const u of [u0 + 2.3, u1 - 3.2]){ tubo(u, u + .5, r * .94, liso('fer', 0)); G.forma(u, u + .5, -.45, .45, chao, wc - r * .6, (a, v, w) => Math.abs(v) < .34 || w < chao + .5 ? C.fer[w < chao + .5 ? 3 : 0] : undefined); for (const s of [-1, 1]) G.linha([u + .25, s * r * .8, wc - .15], [u + .25, s * (r + .22), wc - .15], .19, liso('aco', 1)); }
      G.forma(um - .5, um + .5, -.45, .45, wc + r * .5, wc + r + .6, (u, v, w) => Math.hypot(u - um, v) <= .42 ? (w > wc + r + .35 && Math.hypot(u - um, v) < .2 ? C.lar[0] : C.fer[fra((u + v) / .4) < .5 ? 0 : 3]) : undefined);
      G.forma(um - .5, um + .5, r * .5, r + .55, wc - .45, wc + .45, (u, v, w) => Math.hypot(u - um, w - wc) <= .38 ? C.fer[fra(v / .25) < .5 ? 0 : 3] : undefined);
      guarda(u0, u1, r * .8, wc - r * .8, wc + r * .8, f);
    };
    /* o ponto vermelho de fábrica: a base, os lados, o teto e o vidro com o ponto */
    K.visor = (u0, u1, w, f = 'pre') => {
      K.bloco(u0, u1, w, w + .5, .62, f);
      for (const s of [-1, 1]) G.forma(u0 + .4, u1 - .4, ...[s * .36, s * .62].sort((a, b) => a - b), w + .5, w + 1.9, (u) => C[f][u < u0 + .7 || u > u1 - .7 ? 3 : 0]);
      G.forma(u0 + .4, u1 - .4, -.62, .62, w + 1.9, w + 2.2, liso(f, 1));
      G.forma(u1 - .9, u1 - .65, -.36, .36, w + .5, w + 1.9, (u, v, a) => Math.abs(v) < .22 && Math.abs(a - w - 1.2) < .22 ? C.ver[2] : v + (a - w - 1.2) < -.35 ? C.len[2] : undefined);
      K.pino(u0 + .7, w + .25, .62, .2); G.linha([(u0 + u1) / 2, -.6, w + 1.3], [(u0 + u1) / 2, -.92, w + 1.3], .26, liso('fer', 0));
      base.push([u0 + .4, u1 - .4, -.62, .62, w + 1.9, w + 2.2, MAE(f)]);
    };
    /* o bipé recolhido embaixo do cano */
    K.bipe = (u, w, comp = 7.5, f = 'fer') => {
      K.bloco(u - .6, u + .6, w - .55, w + .35, .85, f);
      for (const s of [-1, 1]){ G.linha([u + .4, s * .75, w - .45], [u + comp, s * .85, w - .65], .3, liso('esc', 0)); G.linha([u + comp * .55, s * .8, w - .55], [u + comp * .75, s * .83, w - .6], .38, liso(f, 1)); G.linha([u + comp, s * .85, w - .65], [u + comp + .9, s * .85, w - .68], .38, liso('bor', 0)); guarda(u, u + comp, .2, w - .8, w - .4, 'esc'); }
      K.pino(u, w - .1, .85, .3);
    };
    /* o punho da frente, em pé */
    K.punhoDaFrente = (u, topo, f = 'pre') => { G.forma(u - 1, u + 1, -.65, .65, topo - 3.3, topo, (a, v, w) => { const sulco = w < topo - .55 && w > topo - 2.9 && fra(w / .62) < .3; return (Math.abs(a - u) / (sulco ? .74 : .95)) ** 3 + (Math.abs(v) / (sulco ? .46 : .62)) ** 3 <= 1 ? (sulco ? C[f][4] ?? C[f][3] : sup(f)(a, v, w)) : undefined; }); K.anel(u - .6, u + .6, .3, topo - .2, 'fer'); guarda(u - .8, u + .8, .55, topo - 3.2, topo, f); };
    /* a bandoleira: a fita de lona caindo, com as argolas */
    K.bandoleira = (a, b, desce, f = 'lon') => {
      const meio = [(a[0] + b[0]) / 2, -1.25, Math.min(a[1], b[1]) - desce];
      const pts = Array.from({length:17}, (_, i) => { const t = i / 16, k = 4 * t * (1 - t); return [a[0] + (b[0] - a[0]) * t, -1.05 - k * .2, a[1] + (b[1] - a[1]) * t - k * desce]; });
      for (const dw of [0, -.26]) G.caminho(pts.map(([u, v, w]) => [u, v, w + dw]), .19, (u, v, w) => C[f][fra((u + w) * .9) < .2 ? 3 : mancha3(u, v, w, .4) < .25 ? 2 : 0]);
      for (const p of [a, b]){ G.linha([p[0], -.7, p[1]], [p[0], -1.1, p[1]], .24, liso('cza', 0)); }
      const m = pts[5]; G.linha([m[0] - .3, m[1] - .12, m[2] - .12], [m[0] + .3, m[1] - .12, m[2] - .2], .3, liso('cza', 2));
    };
    /* riscos de uso */
    K.uso = (lista, f = 'cza') => riscos(G, lista, C[f][1]);

    /* ---------- as armas curtas ---------- */
    /* o ferrolho de cima das pistolas, com as estrias de puxar */
    K.ferrolho = (u0, u1, w0, w1, v, f, {frente = true} = {}) => {
      K.bloco(u0, u1, w0, w1, v, f, {chanfro:.3});
      for (const [a, n] of [[u0 + .35, 4], ...(frente ? [[u1 - 1.9, 3]] : [])]) for (let i = 0; i < n; i++) G.pintar(a + i * .48, a + i * .48 + .25, -v - .2, v + .2, w0 + .35, w1 - .3, (u, s, w) => Math.abs(s) > v - .32 ? C[f][4] ?? C[f][3] : undefined);
      K.friso(u0 + .2, u1 - .2, w0 + .12, f);
    };
    /* o tambor do revólver, com os sulcos, e a armação em volta */
    K.tambor = (u0, u1, wc, r, f = 'cza') => {
      G.forma(u0, u1, -r - .1, r + .1, wc - r - .1, wc + r + .1, (u, v, w) => {
        const d = Math.hypot(v, w - wc); if (d > r) return undefined;
        const a = Math.atan2(w - wc, v), sulco = fra(a / (Math.PI / 3) + .5) < .32 && d > r - .45;
        if (sulco && u > u0 + .7) return d > r - .22 ? 0 : C[f][3];
        return C[f][u - u0 < .26 || u1 - u < .26 ? 3 : w - wc > r * .6 && Math.abs(v) < .3 ? 2 : mancha3(u, v, w, .6) < .8 ? 0 : 1];
      });
      guarda(u0, u1, r * .92, wc - r, wc + r, f);
    };
    return K;
  }
  ArmaFina.kit = pecas;                      /* os acessórios (armas-acessorios.js) usam as mesmas peças */

  /* ---------- o pente, numa escultura à parte (sai na recarga). Nada dele passa de w = 1,25 ---------- */
  function pente(M, base, P){
    const {tipo, u = 3.9, topo = 1.25, comp = 5.5, larg = 2.2, f = 'pol', curva = 0, v = .55, raio = 2.6} = P;
    const por = (a, b, c, d) => base.push([a, b, -v, v, c, d, MAE(f), true]);
    if (tipo === 'tambor'){
      const cu = u + larg / 2, cw = topo - raio - .75;
      M.forma(u, u + larg, -v, v, topo - 1.2, topo, (a, s, w) => C[f][a - u < .26 || u + larg - a < .26 ? 3 : 0]);
      M.forma(cu - raio, cu + raio, -v - .95, v + .95, cw - raio, cw + raio, (a, s, w) => {
        const d = Math.hypot(a - cu, w - cw); if (d > raio || w > topo - .7) return undefined;
        const meia = d > raio - .5 ? v + .55 : v + .9; if (Math.abs(s) > meia) return undefined;
        if (d > raio - .5) return C[f][d > raio - .22 ? 3 : 2];
        if (Math.abs(s) > meia - .22){ const ang = Math.atan2(w - cw, a - cu); if (d > .75 && fra(ang / (Math.PI / 4)) < .17) return C[f][3]; if (d < .75) return C.cza[d < .3 ? 3 : 0]; }
        return sup(f)(a, s, w);
      });
      for (const s of [-1, 1]) M.linha([cu, s * (v + .9), cw], [cu, s * (v + 1.12), cw], .34, liso('cza', 2));
      por(cu - raio * .8, cu + raio * .8, cw - raio * .8, topo);
      return;
    }
    if (tipo === 'pistola'){
      /* por dentro do cabo (não aparece até sair) e a base embaixo, que pode ser mais comprida */
      M.chapa([[-.72, .6], [.42, .6], [-.55, -2.55], [-1.75, -2.55]], .24, (a, s, w) => C.cza[fra(w / .7) < .18 ? 3 : 0]);
      const doCabo = P.fundo ?? -2.85, fundo = doCabo - (P.estende || 0), antes = (-2.85 - doCabo) * .36;
      if (P.estende) M.chapa([[-2.2 - antes, doCabo], [-.45 - antes, doCabo], [-.45 - antes - P.estende * .38, fundo], [-2.2 - antes - P.estende * .38, fundo]], .42, (a, s, w, b) => b < .18 ? C[f][3] : fra(w / .75) < .2 ? C[f][3] : sup(f)(a, s, w));
      const d = antes + (P.estende || 0) * .38;
      M.chapa([[-2.5 - d, fundo], [-.25 - d, fundo], [-.5 - d, fundo - .55], [-2.6 - d, fundo - .55]], .66, (a, s, w, b) => C[P.baseCor || f][b < .18 ? 3 : 0]);
      base.push([-2.5 - d, -.4 - d, -.6, .6, fundo - .55, fundo, MAE(f), true]);
      return;
    }
    /* reto, curvo ou caixa: uma faixa que desce (e avança, se for curva) */
    const incl = P.incl ?? (tipo === 'caixa' ? 0 : .14), frente = t => incl * t * comp + curva * t * t, n = 10;
    const atras = [], diante = [];
    for (let i = 0; i <= n; i++){ const t = i / n; atras.push([u + frente(t), topo - t * comp]); diante.push([u + larg + frente(t) * 1.04, topo - t * comp]); }
    M.chapa([...atras, ...diante.reverse()], v, (a, s, w, b) => {
      const t = (topo - w) / comp, x = a - u - frente(t);
      if (b < .17) return C[f][3];
      if (Math.abs(s) > v - .25){
        if (tipo !== 'caixa' && (Math.abs(x - larg * .3) < .13 || Math.abs(x - larg * .7) < .13) && t > .12 && t < .86) return C[f][3];
        if (tipo === 'caixa' && (fra(t * 4.5) < .12)) return C[f][3];
        if (x < .45 && x > .18 && fra(t * 6) < .3) return C.lat[0];
      }
      return sup(f)(a, s, w);
    });
    const fu = u + frente(1), fw = topo - comp;
    M.chapa([[fu - .22, fw], [fu + larg * 1.0 + .26, fw], [fu + larg + .12, fw - .52], [fu - .1, fw - .52]], v + .16, (a, s, w, b) => C[P.baseCor || 'pre'][b < .18 ? 3 : 0]);
    for (let i = 0; i < 4; i++){ const t = (i + .5) / 4; por(u + frente(t), u + larg + frente(t), topo - (i + 1) * comp / 4, topo - i * comp / 4); }
    por(fu - .2, fu + larg + .2, fw - .5, fw);
    if (P.cinta){ /* a fita de balas que sobe da caixa para o lado da arma */
      for (let i = 0; i < 7; i++){ const a = u + .35 + i * .62; M.forma(a, a + .45, v, v + .5, topo - 1.6 + Math.sin(i) * .1, topo, (x, s, w) => C.lat[w > topo - .45 ? 4 : w > topo - .75 ? 3 : 0]); M.forma(a + .45, a + .62, v, v + .3, topo - 1.2, topo - .75, liso('fer', 0)); }
    }
  }

  /* ================================================================ registrar uma arma */
  /* a ficha: nome, longa, peso (kg), mochila [a, b], fogo (números do jogo), pente (se sai na recarga), som,
     ferro (tipo da mira de ferro), luneta (já vem com ela), apoio (onde vai a outra mão), encaixes e o desenho */
  function arma(id, D){
    const silhueta = [];
    let pronta = null;
    const limites = D.limites || (D.longa ? [-16.4, 33.6, -3, 3, -9.5, 9.5] : [-5.2, 16.2, -2.2, 2.2, -7.25, 7]);
    const desenharBase = b => {
      if (!pronta) ArmaFina.partes(id);
      for (const c of silhueta){ const [u0, u1, v0, v1, w0, w1, mat, noP] = c; noP ? noPente(() => b(u0, u1, v0, v1, w0, w1, mat)) : b(u0, u1, v0, v1, w0, w1, mat); }
    };
    ARMAS[id] = {nome:D.nome, tipo:'militar', longa:D.longa, desenhar:desenharBase};
    const esculpir = G => { silhueta.length = 0; D.corpo(pecas(G, silhueta), G); pronta = true; };
    const extra = {};
    if (D.pente) extra.virote = [[limites[0], limites[1], -2.2, 2.2, -9.5, D.pente.topo ?? 1.25], M => pente(M, silhueta, D.pente)];
    ArmaFina.registrar(id, [limites, esculpir, {...extra, corte:D.corte}]);
    if (D.encaixes) ENCAIXES[id] = D.encaixes;
    ARMAS_NOVAS[id] = D;
  }

  /* ================================================================ AS VINTE */
  const tiro = (modo, pente_, dano, mais) => ({modo, pente:pente_, dano, ...mais});

  /* ---------------------------------------------------------------- pistolas e revólveres */
  arma('pistola_compacta', {nome:'Pistola compacta', longa:false, peso:.7, mochila:[2, 2], fogo:tiro('semi', 10, 28, {intervalo:.15, coice:.8}), pente:{tipo:'pistola', f:'pol'}, som:[3900, .1, 190, .66, .4], ferro:'entalhe',
    encaixes:{mira:[.9, 3.35], ponta:[5.5, 2.6], baixo:[3.8, 1.15], carregador:[-1.5, -3.45]},
    corpo:K => {
      K.ferrolho(-1.9, 5.0, 2.0, 3.35, .62, 'cza');
      K.bloco(-1.65, 4.6, 1.25, 2.0, .55, 'pre'); K.friso(2.9, 4.4, 1.55, 'pre');
      K.janela(1.4, 3.1, 2.55, 3.1, .62); K.cano(5.0, 5.55, .34, 2.6, 'esc'); K.boca(5.6, 'coroa', .32, 2.6);
      K.alca(-1.35, 3.35, 3.85); K.massa(4.45, 3.2, 3.8);
      K.punho('pol', 'textura', 1.25, .58); K.gatilho('pre');
      K.trava(-.9, 1.65, .55); K.pino(1.0, 1.62, .55, .2); K.pino(3.5, 1.62, .55, .2);
      K.lado(-.2, .3, -1.9, -1.4, -1, .58, C.cza[2]);
      K.uso([[-1, 3.0, 1.4, .05], [3.4, 2.2, 1.0, 0]]);
    }});
  arma('pistola_pesada', {nome:'Pistola pesada', longa:false, peso:1.7, mochila:[3, 2], fogo:tiro('semi', 8, 52, {intervalo:.28, coice:1.8, recarga:1.9}), pente:{tipo:'pistola', f:'esc'}, som:[2600, .2, 112, .9, .66], ferro:'entalhe',
    encaixes:{mira:[1.6, 4.0], ponta:[9.4, 2.95], baixo:[5.8, 1.1], carregador:[-1.5, -3.45]},
    corpo:K => {
      K.bloco(-1.9, 2.4, 2.15, 3.9, .74, 'cza', {chanfro:.34});
      for (let i = 0; i < 5; i++) K.risco(-1.45 + i * .48, 2.4, 3.6, 'cza');
      K.bloco(2.4, 9.0, 2.45, 3.9, .6, 'cza', {chanfro:.5}); K.bloco(2.4, 8.2, 1.7, 2.45, .5, 'esc');
      for (let u = 3.2; u < 8.2; u += 1.15) K.G.pintar(u, u + .62, -.9, .9, 3.35, 3.65, C.esc[3]);
      K.bloco(-1.7, 2.6, 1.25, 2.15, .66, 'esc');
      K.trilho(3.2, 7.6, 3.9, .34, 'esc'); K.boca(9.5, 'coroa', .5, 2.95, 'cza');
      K.janela(.3, 2.2, 2.9, 3.55, .74); K.alca(-1.35, 3.9, 4.55); K.massa(8.45, 3.8, 4.55);
      K.punho('mad2', 'madeira', 1.3, .7); K.gatilho('esc', 1.3);
      K.G.linha([-1.9, 0, 3.2], [-2.75, 0, 3.75], .36, liso('esc', 0));
      K.trava(-.8, 1.75, .66); K.pino(1.4, 1.68, .66, .26); K.pino(5.4, 2.05, .5, .24);
      K.friso(2.7, 8.6, 2.5, 'cza');
      K.uso([[3.2, 3.2, 3.6, .05], [-1.3, 2.5, 1.7, .1], [6.2, 2.0, 1.4, 0]]);
    }});
  arma('pistola_tatica', {nome:'Pistola tática', longa:false, peso:1.2, mochila:[3, 2], fogo:tiro('semi', 17, 34, {intervalo:.14, coice:.9}), pente:{tipo:'pistola', f:'pre', estende:.9, baseCor:'are'}, som:[3500, .12, 165, .74, .46], ferro:'entalhe', corte:3.75,
    encaixes:{mira:[1.0, 3.65], ponta:[8.0, 2.75], baixo:[4.9, .75], carregador:[-1.85, -4.35], troca:[-.9, 2.4, 3.75]},
    corpo:K => {
      K.ferrolho(-1.9, 6.4, 2.05, 3.5, .62, 'pre');
      K.G.tirar(2.6, 4.6, -.25, .25, 3.2, 3.6); K.G.pintar(2.6, 4.6, -.3, .3, 3.0, 3.25, C.cza[2]);
      K.bloco(-1.65, 6.0, 1.25, 2.05, .56, 'are'); K.trilho(3.4, 5.9, .75, .42, 'are');
      K.cano(6.4, 7.2, .34, 2.75, 'esc'); for (let u = 7.2; u < 8.0; u += .5) K.anel(u, u + .26, .46, 2.75, 'cza'); K.boca(8.05, 'coroa', .36, 2.75, 'esc');
      K.visor(-.7, 2.2, 3.5, 'pre'); K.alca(-1.45, 3.5, 4.0); K.massa(5.8, 3.35, 3.95);
      K.janela(2.3, 4.4, 2.55, 3.15, .62);
      K.punho('are', 'textura', 1.25, .6); K.gatilho('are');
      K.trava(-.85, 1.65, .56); K.pino(1.2, 1.6, .56, .2); K.pino(4.7, 1.6, .56, .2);
      K.uso([[-1.5, 2.6, 1.2, .1], [4.9, 3.1, 1.2, -.05], [3.5, 1.45, 1.6, 0]], 'are');
    }});
  arma('pistola_automatica', {nome:'Pistola automática', longa:false, peso:1.5, mochila:[3, 2], fogo:tiro('auto', 20, 24, {intervalo:.07, coice:1.0, abre:.075, abreMira:.018}), pente:{tipo:'pistola', f:'esc', estende:2.7}, som:[3800, .075, 185, .58, .32], ferro:'entalhe',
    encaixes:{mira:[1.2, 3.7], ponta:[8.7, 2.8], baixo:[5.6, .9], carregador:[-2.6, -6.1]},
    corpo:K => {
      K.ferrolho(-2.2, 5.2, 2.15, 3.65, .66, 'esc', {frente:false});
      K.bloco(-2.0, 5.2, 1.25, 2.15, .62, 'pre');
      K.guardaMao(5.2, 7.6, 1.9, 3.55, .58, 'esc', 'furos'); K.cano(7.6, 8.2, .36, 2.8, 'fer'); K.boca(8.75, 'chama', .34, 2.8);
      K.bloco(3.6, 4.9, .25, 1.25, .45, 'pre'); K.friso(3.7, 4.8, .5, 'pre');
      K.janela(1.2, 3.4, 2.65, 3.25, .66); K.alca(-1.6, 3.65, 4.2); K.massa(6.8, 3.5, 4.15);
      for (const s of [-1, 1]) K.G.linha([-2.2, s * .38, 2.9], [-3.9, s * .38, 2.75], .2, liso('cza', 0));
      K.G.linha([-3.9, -.6, 2.75], [-3.9, .6, 2.75], .26, liso('pre', 0));
      K.punho('pre', 'dedos', 1.3, .64); K.gatilho('pre', 1.3);
      K.trava(-1.0, 1.7, .62); K.pino(2.4, 1.68, .62, .24); K.pino(4.6, 1.68, .62, .2);
      K.G.pintar(-1.8, 5, -.9, .9, 2.05, 2.25, C.lar[1]);
      K.uso([[-1.2, 3.2, 1.8, .05], [2.0, 1.5, 1.4, 0]]);
    }});
  arma('revolver_longo', {nome:'Revólver de cano longo', longa:false, peso:1.8, mochila:[4, 2], fogo:tiro('semi', 6, 70, {intervalo:.42, coice:2.1, recarga:2.7, tambor:true, abreMira:.002}), som:[2400, .24, 104, .94, .74], ferro:'entalhe',
    encaixes:{mira:[8.4, 3.75], ponta:[13.9, 2.85], baixo:[8.2, 1.55]},
    corpo:K => {
      K.perfil([[-1.7, 1.2], [1.7, 1.2], [1.7, 1.75], [-.6, 2.1], [-1.1, 3.55], [-1.9, 3.0]], .55, 'cza');
      K.bloco(-1.2, 4.7, 3.55, 4.0, .42, 'cza'); K.bloco(1.5, 4.7, 1.2, 1.65, .42, 'cza'); K.bloco(4.35, 5.2, 1.2, 4.0, .5, 'cza');
      K.tambor(1.35, 4.3, 2.62, 1.12, 'cza');
      K.cano(5.2, 13.1, .46, 2.85, 'cza'); K.bloco(5.2, 13.2, 3.2, 3.62, .26, 'cza', {chanfro:.1});
      for (let u = 5.7; u < 12.6; u += .8) K.G.pintar(u, u + .35, -.4, .4, 3.4, 3.65, C.esc[3]);
      K.bloco(5.2, 12.3, 1.85, 2.45, .3, 'cza', {chanfro:.12}); K.cano(5.2, 8.4, .2, 1.75, 'esc');
      K.boca(14.0, 'coroa', .46, 2.85, 'cza'); K.anel(13.1, 13.3, .58, 2.85, 'esc'); K.massa(12.7, 3.55, 4.2); K.alca(-.7, 3.9, 4.45);
      K.G.caminho([[-1.35, 0, 3.1], [-2.1, 0, 3.75], [-2.65, 0, 3.85]], .32, liso('esc', 0));
      K.punho('noz', 'madeira', 1.3, .72); K.gatilho('cza', 1.25);
      K.pino(-.3, 1.65, .55, .26, 'lat'); K.pino(.8, 1.55, .55, .2); K.pino(4.75, 2.6, .5, .26);
      K.uso([[6, 3.0, 2.8, .05], [10, 2.6, 2.2, -.05], [-.9, 1.55, 1.8, .05]]);
    }});
  arma('revolver_curto', {nome:'Revólver de bolso', longa:false, peso:.6, mochila:[2, 2], fogo:tiro('semi', 5, 40, {intervalo:.3, coice:1.5, recarga:2.0, tambor:true, abre:.06, abreMira:.01}), som:[3100, .16, 138, .8, .52], ferro:'entalhe',
    encaixes:{mira:[1.2, 3.55], ponta:[6.7, 2.7], baixo:[4.4, 1.5]},
    corpo:K => {
      K.perfil([[-1.5, 1.2], [1.4, 1.2], [1.4, 1.65], [-.5, 2.0], [-.9, 3.35], [-1.7, 2.75]], .52, 'esc');
      K.bloco(-1.0, 3.9, 3.35, 3.75, .4, 'esc'); K.bloco(1.2, 3.9, 1.2, 1.6, .4, 'esc'); K.bloco(3.6, 4.4, 1.2, 3.75, .46, 'esc');
      K.tambor(1.1, 3.55, 2.45, 1.02, 'esc');
      K.cano(4.4, 6.2, .46, 2.7, 'esc'); K.bloco(4.4, 6.1, 3.05, 3.45, .22, 'esc', {chanfro:.1}); K.cano(4.4, 5.9, .2, 1.75, 'fer'); K.boca(6.75, 'coroa', .46, 2.7, 'esc');
      K.massa(5.75, 3.35, 3.9); K.alca(-.55, 3.65, 4.1);
      K.G.linha([-1.15, 0, 3.0], [-1.95, 0, 3.4], .34, liso('cza', 0));
      K.punho('bor', 'dedos', 1.25, .66); K.gatilho('esc');
      K.pino(-.4, 1.6, .52, .22); K.pino(4.0, 2.4, .46, .24);
      K.uso([[4.6, 2.9, 1.3, .05], [-.8, 1.45, 1.4, .05]]);
    }});

  /* ---------------------------------------------------------------- submetralhadoras */
  arma('submetralhadora_compacta', {nome:'Submetralhadora compacta', longa:true, peso:2.2, mochila:[2, 4], fogo:tiro('auto', 25, 22, {intervalo:.062, coice:.55, abre:.06, abreMira:.012}), pente:{tipo:'reto', u:3.7, comp:6.2, larg:1.8, f:'esc', incl:.06, v:.46}, som:[4100, .07, 200, .52, .28], ferro:'argola', apoio:8.6,
    encaixes:{mira:[1.2, 4.4], ponta:[13.2, 2.8], baixo:[9.4, 1.65], carregador:[5.0, -5.45]},
    corpo:K => {
      K.bloco(-3.4, 7.4, 1.25, 3.9, .82, 'pre'); K.trilho(-2.6, 6.4, 3.9, .5);
      K.guardaMao(7.4, 10.9, 1.65, 3.6, .76, 'pre', 'estrias'); K.cano(10.9, 12.0, .42, 2.8, 'esc'); K.anel(11.1, 11.5, .62, 2.8, 'cza'); K.boca(13.3, 'chama', .4, 2.8);
      K.janela(1.6, 4.4, 2.55, 3.35, .82); K.friso(-3.1, 7.1, 2.2, 'pre');
      K.G.linha([2.2, -.82, 3.35], [2.2, -1.35, 3.35], .3, liso('cza', 0));
      K.coronha('dobravel', 'esc', {de:-3.4, atras:-10.4, alto:3.7, baixo:1.4});
      K.punho('pre', 'textura'); K.gatilho('pre'); K.bloco(3.45, 5.75, .7, 1.25, .7, 'pre'); K.pino(3.9, .95, .7, .22);
      K.massa(10.2, 3.6, 4.85); K.alca(-2.9, 4.2, 4.95);
      K.trava(-1.0, 1.85, .82); for (const [u, w] of [[-2.8, 1.65], [3.4, 1.65], [6.6, 1.65], [6.6, 3.2]]) K.pino(u, w, .82, .24);
      K.G.pintar(7.6, 10.7, -1, 1, 1.65, 1.9, C.lar[0]);
      K.uso([[-2.4, 3.1, 2.0, .05], [4.9, 1.75, 1.6, 0], [8.2, 3.2, 1.6, -.1]]);
    }});
  arma('submetralhadora_tambor', {nome:'Submetralhadora de tambor', longa:true, peso:4.6, mochila:[3, 5], fogo:tiro('auto', 50, 26, {intervalo:.082, coice:.75, abre:.06, abreMira:.016, recarga:3.2}), pente:{tipo:'tambor', u:4.2, larg:1.7, raio:2.7, f:'esc', v:.55}, som:[3000, .1, 150, .66, .4], ferro:'argola', apoio:11.2,
    encaixes:{mira:[1.2, 4.05], ponta:[19.9, 2.75], baixo:[11.6, .35], carregador:[5.0, -4.9]},
    corpo:K => {
      K.bloco(-3.8, 8.2, 2.0, 3.95, .72, 'esc'); K.bloco(-3.4, 8.0, 1.25, 2.0, .66, 'fer');
      K.guardaMao(8.6, 14.4, .35, 2.15, .74, 'noz', 'madeira');
      K.cano(8.2, 18.2, .5, 2.75, 'esc'); for (let u = 9.0; u < 15.6; u += .62) K.anel(u, u + .34, .74, 2.75, 'fer');
      K.boca(20.0, 'freio', .42, 2.75, 'esc');
      K.janela(1.8, 5.0, 2.65, 3.5, .72); K.G.linha([-.4, 0, 3.95], [-.4, 0, 4.5], .42, liso('cza', 0));
      K.coronha('madeira', 'noz', {de:-3.8, atras:-14.2, alto:3.4, baixo:1.4});
      K.punho('noz', 'madeira'); K.gatilho('esc');
      K.massa(17.4, 3.15, 4.65); K.alca(-2.9, 3.95, 4.7);
      K.trava(-1.4, 2.35, .72); for (const [u, w] of [[-3.2, 1.6], [.8, 1.62], [7.4, 1.62], [7.4, 3.35], [-3.2, 3.35]]) K.pino(u, w, .7, .28);
      K.friso(-3.4, 7.8, 2.05, 'esc');
      K.bandoleira([-11.6, -.2], [12.6, .5], 3.0, 'lon');
      K.uso([[-2.4, 3.1, 3.0, .05], [10.4, 1.6, 2.6, -.05]]);
    }});
  arma('submetralhadora_dobravel', {nome:'Submetralhadora de coronha dobrável', longa:true, peso:2.9, mochila:[2, 5], fogo:tiro('auto', 32, 23, {intervalo:.072, coice:.62, abre:.05, abreMira:.01}), pente:{tipo:'curvo', u:4.2, comp:6.4, larg:1.9, curva:1.1, f:'pol', v:.48}, som:[3700, .088, 176, .58, .33], ferro:'argola', apoio:10.4,
    encaixes:{mira:[1.4, 4.3], ponta:[17.4, 2.75], baixo:[10.8, 1.35], carregador:[6.6, -5.6]},
    corpo:K => {
      K.bloco(-3.6, 7.8, 2.1, 3.8, .66, 'mil', {chanfro:.4}); K.bloco(-3.2, 7.4, 1.25, 2.1, .6, 'pre');
      K.guardaMao(7.8, 13.2, 1.35, 3.5, .74, 'pre', 'furos'); K.cano(13.2, 15.8, .38, 2.75, 'esc'); K.cano(7.8, 15.2, .24, 3.95, 'fer');
      K.anel(15.0, 15.6, .62, 2.75, 'fer'); K.boca(17.5, 'chama', .4, 2.75);
      K.G.linha([9.2, -.2, 3.95], [9.2, -1.2, 4.2], .24, liso('cza', 0)); K.anel(8.9, 9.5, .42, 3.95, 'pre');
      K.janela(1.2, 3.8, 2.6, 3.3, .66);
      K.coronha('dobravel', 'mil', {de:-3.6, atras:-11.6, alto:3.5, baixo:1.35});
      K.punho('pre', 'dedos'); K.gatilho('pre'); K.bloco(3.85, 6.4, .75, 1.25, .62, 'esc');
      K.massa(14.2, 3.7, 5.0); K.alca(-2.4, 3.8, 4.8);
      K.trava(-1.0, 1.75, .6); for (const [u, w] of [[-2.8, 1.65], [3.3, 1.6], [7.0, 1.65], [7.2, 3.1]]) K.pino(u, w, .66, .24);
      K.friso(-3.3, 7.5, 2.15, 'mil');
      K.uso([[-2.4, 3.2, 2.2, .05], [3.9, 2.9, 2.0, -.05]], 'mil');
    }});

  /* ---------------------------------------------------------------- fuzis e rifles */
  arma('carabina_tatica', {nome:'Carabina tática', longa:true, peso:3.4, mochila:[2, 6], fogo:tiro('auto', 30, 36, {intervalo:.086, coice:.78, abre:.032, abreMira:.003, recarga:1.9}), pente:{tipo:'curvo', u:3.9, comp:5.6, larg:2.2, curva:1.0, f:'are', v:.52}, som:[3500, .13, 130, .76, .56], ferro:'argola', apoio:11, corte:[4.8, 1.75],
    encaixes:{mira:[1.2, 4.55], ponta:[22.3, 2.8], baixo:[11.6, 1.4], carregador:[6.7, -5.0], troca:[-1.6, 3.6, 4.8], trocaBaixo:[9.9, 12.9, 1.75]},
    corpo:K => {
      K.bloco(-3.8, 7.2, 2.35, 3.95, .72, 'esc'); K.bloco(-3.4, 6.6, 1.25, 2.35, .68, 'pre');
      K.trilho(-3.2, 7.2, 3.95, .48); K.guardaMao(7.2, 15.8, 1.7, 4.0, .76, 'are', 'trilhos'); K.trilho(7.2, 15.8, 4.0, .48);
      K.cano(15.8, 20.6, .38, 2.8, 'esc'); K.bloco(16.6, 17.6, 2.3, 3.55, .52, 'fer'); K.boca(22.4, 'chama', .4, 2.8);
      K.punhoDaFrente(11.4, 1.7, 'pre');
      K.visor(-1.0, 3.0, 4.45, 'pre'); K.massa(15.0, 4.5, 5.85); K.alca(-2.9, 4.45, 5.55);
      K.janela(1.2, 3.9, 2.65, 3.4, .72); K.G.linha([-3.2, 0, 3.7], [-4.6, 0, 3.7], .34, liso('cza', 0));
      K.coronha('retratil', 'are', {de:-3.8, atras:-14.2, alto:3.55, baixo:1.4});
      K.punho('are', 'textura'); K.gatilho('esc'); K.bloco(3.55, 6.5, .65, 1.25, .66, 'esc');
      K.trava(-1.1, 1.8, .68); for (const [u, w] of [[-3.1, 2.75], [.6, 1.7], [5.8, 2.75], [3.2, 1.6]]) K.pino(u, w, .72, .24);
      K.G.linha([15.8, -.72, 2.1], [17.2, -.92, 1.6], .22, liso('cza', 0));
      K.uso([[-2.6, 3.2, 2.4, .05], [8.0, 3.4, 2.8, -.08], [-12.4, 2.6, 1.8, .05]], 'are');
    }});
  arma('fuzil_compacto', {nome:'Fuzil compacto (pente atrás do cabo)', longa:true, peso:3.8, mochila:[2, 6], fogo:tiro('auto', 30, 34, {intervalo:.088, coice:.7, abre:.036, abreMira:.004}), pente:{tipo:'curvo', u:-7.4, comp:5.2, larg:2.3, curva:.9, f:'pol', v:.52}, som:[3400, .12, 138, .74, .52], ferro:'argola', apoio:8.4, corte:[5.0, 1.5],
    encaixes:{mira:[.6, 4.95], ponta:[17.7, 2.85], baixo:[8.8, 1.45], carregador:[-5.1, -4.6], troca:[-1.6, 3.4, 5.0], trocaBaixo:[7.4, 10.5, 1.5]},
    corpo:K => {
      K.perfil([[-14.2, -.7], [-9.0, -.2], [-7.6, 1.25], [4.2, 1.25], [10.4, 1.7], [11.2, 3.2], [8.6, 4.4], [-9.4, 4.4], [-14.2, 3.6]], .82, 'mil');
      K.G.forma(-15.0, -14.1, -.88, .88, -.85, 3.75, (u, v, w) => u < -14.65 && fra(w / .55) < .3 ? undefined : C.bor[u < -14.7 ? 4 : 0]);
      K.G.chapa([[-12.8, .35], [-9.6, .65], [-8.6, 1.7], [-12.8, 1.7]], 3, () => 0);
      K.trilho(-4.2, 6.6, 4.4, .46); K.visor(-1.2, 2.8, 4.65, 'pre');
      K.cano(11.0, 15.9, .4, 2.85, 'esc'); K.anel(11.0, 12.2, .72, 2.85, 'fer'); K.boca(17.8, 'chama', .44, 2.85);
      /* a proteção grande, que vai do cano até o cabo */
      K.G.caminho([[3.2, 0, -.25], [6.6, 0, -.2], [8.2, 0, 1.4]], .34, liso('mil', 3));
      K.punhoDaFrente(8.9, 1.5, 'pre');
      K.janela(-6.6, -3.8, 2.7, 3.6, .82);
      K.punho('pre', 'textura'); K.gatilho('pre');
      K.friso(-13.6, 9.8, 2.35, 'mil'); K.friso(-7.0, 7.6, 3.75, 'mil'); K.risco(-8.2, 1.5, 4.1, 'mil'); K.risco(4.6, 1.5, 4.1, 'mil');
      for (let u = 5.4; u < 9.4; u += .8) K.G.pintar(u, u + .4, -1.1, 1.1, 2.55, 3.15, C.pre[4]);
      K.massa(8.2, 4.3, 5.6); K.alca(-5.6, 4.4, 5.5);
      K.trava(-2.6, 2.0, .82); for (const [u, w] of [[-12.6, 2.9], [-3.0, 3.2], [1.4, 1.7], [9.4, 2.0]]) K.pino(u, w, .82, .28);
      K.uso([[-12, 3.0, 3.0, .05], [.4, 2.8, 2.6, -.08]], 'mil');
    }});
  arma('fuzil_batalha', {nome:'Fuzil de batalha', longa:true, peso:4.8, mochila:[2, 7], fogo:tiro('semi', 20, 62, {intervalo:.2, coice:1.6, abre:.045, abreMira:.0025, recarga:2.4}), pente:{tipo:'reto', u:3.7, comp:4.4, larg:2.5, f:'esc', incl:.1, v:.56}, som:[2900, .18, 100, .9, .72], ferro:'argola', apoio:11.4,
    encaixes:{mira:[1.4, 4.15], ponta:[27.3, 2.8], baixo:[11.8, 1.3], carregador:[5.4, -3.7]},
    corpo:K => {
      K.bloco(-4.0, 7.4, 2.3, 4.1, .72, 'fer'); K.bloco(-3.6, 7.2, 1.25, 2.3, .68, 'esc');
      K.guardaMao(7.4, 15.6, 1.35, 3.35, .8, 'noz', 'madeira'); K.bloco(7.4, 14.2, 3.35, 4.0, .58, 'noz', {chanfro:.3});
      K.cano(7.4, 25.4, .36, 2.8, 'esc'); K.cano(15.6, 20.4, .26, 3.65, 'fer'); K.bloco(20.0, 21.2, 2.35, 4.0, .56, 'fer'); K.anel(15.6, 16.4, .78, 2.8, 'fer');
      K.boca(27.4, 'chama', .42, 2.8, 'esc');
      K.janela(1.0, 4.0, 2.75, 3.55, .72); K.G.linha([3.0, .72, 3.75], [3.0, 1.4, 3.75], .3, liso('cza', 0));
      K.coronha('madeira', 'noz', {de:-4.0, atras:-14.8, alto:3.6, baixo:1.4});
      K.punho('noz', 'dedos'); K.gatilho('esc'); K.bloco(3.4, 6.5, .7, 1.25, .7, 'fer');
      K.massa(20.6, 4.0, 5.2); K.alca(-2.7, 4.1, 5.15);
      K.trava(-1.0, 1.75, .68); for (const [u, w] of [[-3.4, 2.7], [.6, 1.65], [6.8, 2.7], [6.8, 1.65]]) K.pino(u, w, .72, .3);
      K.bandoleira([-12.2, -.4], [18.0, 2.3], 4.4, 'cou');
      K.uso([[-2.4, 3.6, 3.2, .05], [9.2, 2.1, 3.4, -.05], [17.0, 2.9, 3.0, .02]]);
    }});
  arma('rifle_caca', {nome:'Rifle de caça', longa:true, peso:3.6, mochila:[2, 7], fogo:tiro('ferrolho', 4, 100, {intervalo:1.15, coice:2.0, abre:.085, abreMira:.001, recarga:2.6, zoom:3.2}), som:[3300, .25, 96, .96, .92], ferro:'entalhe', luneta:true, apoio:10.4, corte:4.0,
    encaixes:{mira:[.8, 3.85], ponta:[28.3, 3.0], baixo:[12.6, 1.55], troca:[-3.6, 6.8, 4.0]},
    corpo:K => {
      /* a coronha e a telha são uma peça só de madeira clara, com a ponteira escura */
      K.perfil([[-3.6, 1.2], [-4.8, .75], [-6.4, .35], [-9.4, -.35], [-14.4, -1.35], [-14.4, 2.55], [-11.0, 2.75], [-9.6, 3.15], [-6.6, 3.1], [-4.4, 2.5], [-3.0, 2.6], [-2.4, 1.2]], .68, 'mad', {borda:5});
      K.bloco(-3.0, 6.4, 1.25, 2.55, .68, 'mad'); K.bloco(6.4, 16.8, 1.55, 2.75, .62, 'mad', {chanfro:.4}); K.bloco(16.8, 17.9, 1.65, 2.7, .6, 'mad2', {chanfro:.4});
      K.G.forma(-15.0, -14.35, -.72, .72, -1.45, 2.65, (u, v, w) => C.bor[fra(w / .7) < .18 ? 4 : 0]); K.G.forma(-14.4, -14.15, -.74, .74, -1.4, 2.6, liso('bra', 0));
      /* a textura riscada no punho e na telha */
      for (const [a, b, w0, w1] of [[8.2, 12.6, 1.75, 2.45], [-8.6, -6.6, .55, 1.6]]) K.G.pintar(a, b, -.9, .9, w0, w1, (u, v, w) => (Math.floor((u + w) / .26) + Math.floor((u - w) / .26) + 200) % 2 ? C.mad2[1] : undefined);
      K.bloco(-2.6, 7.0, 2.55, 3.75, .52, 'esc', {chanfro:.4});
      K.cano(7.0, 28.4, .34, 3.0, 'esc'); K.boca(28.4, 'coroa', .38, 3.0, 'esc');
      K.G.linha([2.6, .5, 3.1], [2.6, 1.65, 2.6], .24, liso('cza', 2)); K.G.linha([2.6, 1.65, 2.6], [2.4, 1.85, 2.1], .4, liso('esc', 0));
      K.punho('mad', 'madeira'); K.gatilho('esc'); K.bloco(3.5, 6.0, .9, 1.25, .46, 'fer');
      K.luneta(-3.2, 6.6, 5.1, .78, 3.75, 'esc');
      K.massa(27.2, 3.2, 4.2);
      for (const [u, w] of [[-13.6, .2], [5.6, 1.75], [15.8, 2.1]]) K.pino(u, w, .66, .26, 'lat');
      K.bandoleira([-11.8, -.8], [14.6, 1.65], 3.4, 'cou');
      K.uso([[9, 3.2, 4.0, .02], [18, 2.9, 5.0, 0]]);
    }});
  arma('fuzil_atirador', {nome:'Fuzil de atirador', longa:true, peso:5.4, mochila:[2, 8], fogo:tiro('semi', 10, 75, {intervalo:.34, coice:1.5, abre:.07, abreMira:.0008, recarga:2.5, zoom:3.8}), pente:{tipo:'reto', u:3.9, comp:3.6, larg:2.4, f:'are', incl:.08, v:.55}, som:[3800, .22, 92, .94, .94], ferro:'entalhe', luneta:true, apoio:12, corte:4.75,
    encaixes:{mira:[1.2, 4.5], ponta:[30.2, 2.85], baixo:[10.6, 1.4], carregador:[5.4, -2.9], troca:[-4.2, 7.6, 4.75]},
    corpo:K => {
      K.bloco(-4.0, 7.6, 2.3, 3.95, .74, 'are'); K.bloco(-3.6, 7.0, 1.25, 2.3, .68, 'are');
      K.trilho(-3.4, 7.6, 3.95, .48); K.guardaMao(7.6, 17.4, 1.75, 3.9, .74, 'are', 'furos'); K.trilho(7.6, 16.8, 3.9, .44);
      K.cano(17.4, 27.8, .36, 2.85, 'esc'); for (let u = 18.2; u < 24.4; u += .9) K.G.pintar(u, u + .35, -.5, .5, 2.4, 3.3, C.esc[3]);
      K.bloco(18.0, 19.0, 2.35, 3.5, .5, 'fer'); K.boca(30.3, 'freio', .38, 2.85, 'esc');
      K.janela(1.0, 3.8, 2.7, 3.45, .74);
      K.coronha('esqueleto', 'are', {de:-4.0, atras:-14.6, alto:3.6, baixo:1.35});
      K.punho('pre', 'textura'); K.gatilho('esc'); K.bloco(3.55, 6.7, .7, 1.25, .68, 'esc');
      K.luneta(-3.8, 7.4, 6.1, .86, 4.45, 'pre');
      K.bipe(11.6, 1.5, 7.6);
      K.trava(-1.1, 1.8, .68); for (const [u, w] of [[-3.2, 2.7], [.7, 1.65], [6.4, 2.7], [16.4, 2.2], [8.6, 2.2]]) K.pino(u, w, .74, .24);
      K.friso(-3.6, 7.2, 2.3, 'are');
      K.uso([[-2.6, 3.4, 2.4, .05], [9.4, 3.4, 3.2, -.05]], 'are');
    }});
  arma('carabina_alavanca', {nome:'Carabina de alavanca', longa:true, peso:3.2, mochila:[2, 6], fogo:tiro('ferrolho', 8, 58, {intervalo:.62, coice:1.55, abre:.07, abreMira:.004, recarga:3.4}), som:[3100, .2, 108, .88, .72], ferro:'entalhe', apoio:10,
    encaixes:{mira:[1.4, 4.0], ponta:[23.3, 3.15], baixo:[12.0, 1.55]},
    corpo:K => {
      K.bloco(-3.2, 5.6, 1.25, 3.75, .66, 'lat', {chanfro:.34});
      /* o desenho gravado na caixa de latão */
      for (let i = 0; i < 26; i++){ const a = i / 26 * Math.PI * 2, u = 1.2 + Math.cos(a) * (2.2 + .45 * Math.cos(a * 4)), w = 2.5 + Math.sin(a) * (.72 + .18 * Math.cos(a * 4)); K.G.pintar(u - .12, u + .12, -.9, .9, w - .12, w + .12, C.lat[3]); }
      K.janela(.2, 2.4, 3.05, 3.5, .66);
      K.cano(5.6, 22.6, .4, 3.15, 'esc'); K.cano(5.6, 20.6, .44, 2.15, 'fer'); K.boca(23.4, 'coroa', .42, 3.15, 'esc'); K.anel(20.6, 21.2, .5, 2.15, 'lat');
      K.guardaMao(5.6, 14.2, 1.55, 2.75, .7, 'noz', 'madeira');
      K.anel(16.8, 17.3, .62, 3.15, 'fer'); K.G.forma(16.8, 17.3, -.55, .55, 1.65, 3.2, (u, v, w) => Math.abs(v) > .34 || w < 1.95 ? C.fer[0] : undefined);
      K.coronha('madeira', 'noz', {de:-3.2, atras:-14, alto:3.2, baixo:1.35});
      K.punho('noz', 'madeira');
      /* a alavanca: a laçada que dá a volta por baixo dos dedos */
      K.G.caminho([[.8, 0, -.2], [3.3, 0, -.25], [3.9, 0, .3], [3.9, 0, 1.25]], .24, liso('fer', 0));
      K.G.caminho([[.8, 0, -.2], [.1, 0, -1.4], [-.3, 0, -3.2], [-1.0, 0, -3.55], [-2.5, 0, -3.45], [-3.05, 0, -2.8], [-2.9, 0, -2.2]], .26, liso('fer', 0));
      K.G.caminho([[1.85, 0, 1.2], [1.62, 0, .72], [1.75, 0, .28]], .19, liso('cza', 3));
      K.G.linha([-3.2, 0, 3.4], [-4.0, 0, 4.15], .34, liso('esc', 0));
      K.massa(22.1, 3.45, 4.35); K.alca(6.6, 3.5, 4.4);
      for (const [u, w] of [[-2.6, 1.75], [-2.6, 3.15], [4.8, 1.75], [4.8, 3.15]]) K.pino(u, w, .66, .24, 'lat');
      K.bandoleira([-11.4, -.5], [19.2, 1.9], 3.6, 'cou');
      K.uso([[7.4, 3.4, 4.2, .02], [-2.2, 3.4, 2.4, .02]], 'lat');
    }});

  /* ---------------------------------------------------------------- escopetas */
  arma('escopeta_dois_canos', {nome:'Escopeta de dois canos', longa:true, peso:3.3, mochila:[2, 7], fogo:tiro('semi', 2, 16, {balas:11, intervalo:.34, coice:2.8, abre:.085, abreMira:.055, recarga:2.4}), som:[1700, .34, 68, 1, .86], ferro:'conta', apoio:9.6,
    encaixes:{mira:[1.2, 3.9], ponta:[22.3, 3.05], baixo:[12.8, 1.35]},
    corpo:K => {
      K.bloco(-3.4, 4.6, 1.6, 3.6, .96, 'cza', {chanfro:.4}); K.bloco(-3.0, 4.0, 1.25, 1.6, .7, 'cza');
      for (const s of [-1, 1]){ K.cano(4.6, 21.6, .5, 3.05, 'esc', s * .52); K.boca(22.4, 'coroa', .48, 3.05, 'esc', s * .52); }
      K.bloco(4.6, 21.9, 3.5, 3.8, .22, 'fer', {chanfro:.08}); K.anel(21.2, 21.6, .2, 3.9, 'lat');
      K.bloco(5.2, 12.6, 1.5, 2.65, .94, 'noz', {chanfro:.55}); K.friso(5.8, 12.0, 2.0, 'noz');
      K.G.pintar(7.4, 10.6, -1.2, 1.2, 1.6, 2.35, (u, v, w) => (Math.floor((u + w) / .26) + Math.floor((u - w) / .26) + 200) % 2 ? C.noz[3] : undefined);
      K.coronha('madeira', 'noz', {de:-3.4, atras:-14, alto:3.15, baixo:1.35});
      K.punho('noz', 'madeira', 1.3, .66); K.gatilho('cza', 1.3); K.G.caminho([[2.55, 0, 1.2], [2.35, 0, .7], [2.5, 0, .3]], .19, liso('cza', 2));
      K.G.linha([-2.8, 0, 3.6], [-1.2, 0, 3.95], .32, liso('esc', 0));
      for (const s of [-1, 1]) K.G.caminho([[-3.1, s * .55, 3.5], [-3.7, s * .55, 4.1], [-4.2, s * .55, 4.2]], .27, liso('esc', 0));
      for (const [u, w] of [[-2.4, 2.1], [-.4, 3.0], [3.6, 2.1]]) K.pino(u, w, .96, .3);
      for (let i = 0; i < 20; i++){ const a = i / 20 * Math.PI * 2; K.G.pintar(.9 + Math.cos(a) * 1.8 - .12, .9 + Math.cos(a) * 1.8 + .12, -1.2, 1.2, 2.45 + Math.sin(a) * .62 - .12, 2.45 + Math.sin(a) * .62 + .12, C.cza[3]); }
      /* os cartuchos presos na coronha */
      K.G.forma(-11.6, -7.0, .5, 1.05, .4, 1.95, (u, v, w) => { const x = fra((u + 11.6) / .92); return x < .72 ? (w > 1.5 ? C.lat[0] : C.ver[x < .2 ? 3 : 0]) : (w > .8 && w < 1.2 ? C.cou[1] : undefined); });
      K.G.forma(-11.8, -6.8, .5, .9, .85, 1.2, liso('cou', 0));
      K.uso([[6, 3.3, 5.0, .02], [14, 2.9, 4.4, 0]]);
    }});
  arma('escopeta_tatica', {nome:'Escopeta tática', longa:true, peso:3.9, mochila:[2, 6], fogo:tiro('bomba', 7, 17, {balas:9, intervalo:.72, coice:2.2, abre:.065, abreMira:.04, recarga:3.0}), som:[1950, .29, 80, 1, .82], ferro:'conta', apoio:10.4,
    encaixes:{mira:[1.0, 3.95], ponta:[21.6, 3.1], baixo:[17.4, 1.35]},
    corpo:K => {
      K.bloco(-3.6, 5.4, 1.25, 3.9, .84, 'pre'); K.trilho(-3.0, 4.8, 3.9, .46);
      K.cano(5.4, 19.8, .46, 3.1, 'esc'); K.cano(5.4, 19.0, .52, 1.9, 'fer'); K.anel(19.0, 19.8, .62, 1.9, 'pre');
      K.guardaMao(7.2, 14.4, 1.0, 2.75, .88, 'pol', 'estrias');
      /* a capa perfurada por cima do cano */
      K.G.forma(6.0, 17.6, -.8, .8, 3.35, 3.9, (u, v, w) => { const d = Math.hypot(v, w - 3.1); if (d < .5 || d > .82) return undefined; return fra(u / .95) < .34 && fra((v + 2) / .6) < .6 ? undefined : C.cza[w > 3.65 ? 2 : 0]; });
      K.boca(21.7, 'freio', .46, 3.1, 'pre'); K.bloco(17.8, 19.0, 1.75, 3.5, .66, 'fer');
      K.janela(.8, 3.8, 2.45, 3.3, .84);
      K.coronha('retratil', 'pol', {de:-3.6, atras:-14, alto:3.5, baixo:1.35});
      K.punho('pol', 'textura'); K.gatilho('pre');
      K.massa(18.4, 3.5, 4.85); K.alca(-2.4, 4.15, 4.9);
      /* o porta-cartuchos do lado */
      K.G.forma(-2.6, 3.4, -1.45, -.8, 1.5, 3.5, (u, v, w) => { const x = fra((u + 2.6) / 1.0); if (x > .74) return w > 2.1 && w < 2.8 ? C.pre[0] : undefined; if (v < -1.2 || w < 2.0 || w > 2.9) return w > 3.05 ? C.lat[x < .25 ? 3 : 0] : C.ver[x < .2 ? 3 : v < -1.2 ? 2 : 0]; return C.pre[0]; });
      for (const [u, w] of [[-3.0, 1.65], [4.6, 1.65], [4.6, 3.45]]) K.pino(u, w, .84, .28);
      K.G.pintar(7.4, 14.2, -1.2, 1.2, 1.1, 1.35, C.lar[0]);
      K.uso([[-2.6, 3.3, 2.4, .05], [8.0, 2.35, 2.6, -.05]]);
    }});
  arma('escopeta_tambor', {nome:'Escopeta de tambor', longa:true, peso:5.2, mochila:[3, 6], fogo:tiro('auto', 12, 13, {balas:8, intervalo:.24, coice:1.9, abre:.085, abreMira:.055, recarga:3.4}), pente:{tipo:'tambor', u:4.0, larg:2.1, raio:2.85, f:'mil', v:.72}, som:[1800, .24, 78, .96, .72], ferro:'conta', apoio:11.6,
    encaixes:{mira:[1.2, 4.55], ponta:[21.2, 2.95], baixo:[11.8, .95], carregador:[5.0, -5.1]},
    corpo:K => {
      K.bloco(-4.0, 7.6, 1.25, 4.1, .92, 'pre', {chanfro:.4}); K.trilho(-3.4, 7.0, 4.1, .5);
      K.guardaMao(8.0, 15.4, .95, 3.9, .92, 'mil', 'furos');
      K.cano(7.6, 18.8, .6, 2.95, 'esc'); K.bloco(15.4, 17.2, 2.2, 3.85, .7, 'fer'); K.boca(21.3, 'freio', .6, 2.95, 'pre');
      K.janela(1.4, 4.8, 2.55, 3.55, .92); K.G.linha([4.4, .92, 3.75], [4.4, 1.55, 3.75], .34, liso('lar', 0));
      K.coronha('fixa', 'pre', {de:-4.0, atras:-13.8, alto:3.7, baixo:1.35});
      K.punho('pre', 'dedos', 1.25, .66); K.gatilho('pre');
      K.massa(16.4, 3.85, 5.2); K.alca(-2.6, 4.35, 5.15);
      K.trava(-1.2, 1.85, .92); for (const [u, w] of [[-3.3, 1.7], [.4, 1.7], [6.9, 1.7], [6.9, 3.55], [-3.3, 3.55]]) K.pino(u, w, .92, .3);
      K.friso(-3.6, 7.2, 2.25, 'pre');
      for (let i = 0; i < 6; i++) K.G.pintar(8.6 + i * 1.1, 9.1 + i * 1.1, -1.2, 1.2, 1.0, 1.3, C[i % 2 ? 'ama' : 'pre'][0]);
      K.uso([[-2.8, 3.4, 2.8, .05], [9.0, 3.4, 3.4, -.05]]);
    }});

  /* ---------------------------------------------------------------- as pesadas */
  arma('metralhadora_leve', {nome:'Metralhadora leve', longa:true, peso:8.4, mochila:[3, 8], fogo:tiro('auto', 60, 34, {intervalo:.08, coice:.9, abre:.06, abreMira:.01, recarga:4.0, zoom:1.2}), pente:{tipo:'caixa', u:3.5, comp:4.8, larg:4.6, f:'mil', v:1.5, cinta:true}, som:[2700, .15, 96, .84, .64], ferro:'argola', apoio:12,
    encaixes:{mira:[2.4, 4.75], ponta:[28.2, 2.9], baixo:[12.6, 1.4], carregador:[5.8, -4.1]},
    corpo:K => {
      K.bloco(-4.4, 8.6, 1.25, 4.1, .96, 'esc', {chanfro:.3});
      K.bloco(-2.0, 7.2, 4.1, 4.75, .8, 'esc', {chanfro:.35}); K.friso(-1.7, 6.9, 4.35, 'esc');
      K.guardaMao(8.6, 16.2, 1.4, 3.7, .86, 'mil', 'estrias');
      K.cano(8.6, 25.8, .52, 2.9, 'esc'); K.cano(8.6, 21.0, .28, 1.9, 'fer');
      for (let u = 16.6; u < 21.0; u += .66) K.anel(u, u + .34, .74, 2.9, 'fer');
      K.bloco(21.0, 22.4, 1.6, 3.8, .62, 'fer'); K.boca(28.3, 'freio', .46, 2.9, 'pre');
      /* a alça de carregar */
      K.G.caminho([[10.4, 0, 3.6], [10.9, 0, 5.3], [14.4, 0, 5.4], [15.0, 0, 3.6]], .3, liso('esc', 0)); K.G.linha([11.4, 0, 5.38], [13.9, 0, 5.4], .46, (u, v, w) => C.pre[fra(u / .5) < .28 ? 4 : 0]);
      K.coronha('esqueleto', 'mil', {de:-4.4, atras:-14.8, alto:3.7, baixo:1.35});
      K.punho('pre', 'textura', 1.25, .66); K.gatilho('pre');
      K.bipe(19.0, 1.55, 8.0);
      K.massa(21.7, 3.8, 5.55); K.alca(-1.2, 4.75, 5.75);
      K.janela(4.2, 6.8, 2.3, 3.1, .96); K.G.linha([1.2, -.96, 2.9], [1.2, -1.55, 2.9], .34, liso('cza', 0));
      K.trava(-2.4, 1.9, .96); for (const [u, w] of [[-3.8, 1.7], [-3.8, 3.5], [.2, 1.7], [7.9, 1.7], [7.9, 3.5], [3.4, 4.4]]) K.pino(u, w, .96, .32);
      K.uso([[-3.4, 3.2, 3.4, .05], [9.4, 3.1, 3.8, -.05], [23, 3.2, 2.6, 0]]);
    }});
  arma('rifle_pesado', {nome:'Rifle pesado de longo alcance', longa:true, peso:11.5, mochila:[3, 8], fogo:tiro('ferrolho', 5, 200, {intervalo:1.7, coice:3.2, abre:.12, abreMira:.0003, recarga:3.6, zoom:5.2}), pente:{tipo:'caixa', u:3.8, comp:3.7, larg:3.0, f:'esc', v:.74}, som:[2300, .38, 62, 1, 1], ferro:'entalhe', luneta:true, apoio:12.4, corte:5.25,
    encaixes:{mira:[1.2, 5.0], ponta:[33.2, 3.0], baixo:[12.8, 1.3], carregador:[5.4, -3.0], troca:[-4.6, 8.4, 5.25]},
    corpo:K => {
      K.bloco(-4.4, 9.6, 2.25, 4.35, .94, 'cza', {chanfro:.34}); K.bloco(-4.0, 9.0, 1.25, 2.25, .84, 'esc');
      K.trilho(-3.8, 9.4, 4.35, .56);
      K.guardaMao(9.6, 16.6, 1.7, 3.8, .96, 'esc', 'furos');
      K.cano(9.6, 29.4, .6, 3.0, 'esc'); K.cano(16.6, 24.0, .76, 3.0, 'fer');
      for (let u = 17.2; u < 23.4; u += 1.0) K.G.pintar(u, u + .42, -1, 1, 2.5, 3.5, C.fer[3]);
      K.boca(33.4, 'freio', .8, 3.0, 'pre'); K.anel(29.4, 30.2, .86, 3.0, 'cza');
      K.coronha('fixa', 'cza', {de:-4.4, atras:-14.8, alto:3.9, baixo:1.35});
      K.punho('pre', 'dedos', 1.3, .7); K.gatilho('pre', 1.3);
      K.luneta(-4.2, 8.2, 6.6, 1.02, 4.85, 'pre');
      K.bipe(12.2, 1.4, 8.6);
      K.G.linha([1.6, .9, 3.4], [1.6, 2.1, 2.9], .3, liso('cza', 2)); K.G.linha([1.6, 2.1, 2.9], [1.5, 2.45, 2.5], .5, liso('pre', 0));
      K.janela(2.6, 5.8, 2.75, 3.75, .94);
      K.G.caminho([[10.8, -.96, 3.4], [11.4, -1.55, 3.75], [14.2, -1.55, 3.75], [14.8, -.96, 3.4]], .24, liso('cza', 0));
      K.trava(-1.6, 1.85, .84); for (const [u, w] of [[-3.8, 2.75], [.2, 1.7], [8.4, 2.75], [8.4, 3.9], [-3.8, 3.9], [16.0, 2.2]]) K.pino(u, w, .94, .32);
      K.G.pintar(-3.9, 9.2, -1.2, 1.2, 2.2, 2.4, C.lar[1]);
      K.uso([[-3.0, 3.6, 3.6, .05], [10.4, 3.2, 3.0, -.05], [25, 3.3, 3.0, 0]]);
    }});

  /* ================================================================ AS GAMBIARRAS que já existiam, em voxel fino.
     Continuam com cara de sucata montada de qualquer jeito: tábua, cano velho, fita, arame, corda e parafuso.
     É só o desenho por fora de um objeto de cena. A forma antiga (e as medidas dela) fica em ARMAS[id].base. */
  const {fitaEnrolada, couroEnrolado, corda, no, amarrar, metal} = ArmaFina.oficina;
  function sucata(K){
    const G = K.G;
    /* uma volta de fita (ou pano, ou cinta) em torno de um pedaço quadrado */
    K.atar = (u0, u1, v, w0, w1, f = 'fit') => {
      G.forma(u0, u1, -v - .22, v + .22, w0 - .24, w1 + .24, (u, a, w) => {
        if (Math.abs(a) <= v - .05 && w >= w0 && w <= w1) return undefined;
        const x = fra((u + (Math.abs(a) > v - .05 ? w : a)) * 1.15);
        if (x < .12) return C[f][3] ?? C[f][1];
        return C[f][mancha3(u * 1.7, a, w, .5) < .24 ? 1 : x > .86 ? 2 : 0];
      });
    };
    /* a tira solta da fita, pendurada de um lado */
    K.ponta = (u, w, v, comp, f = 'fit', s = -1) => G.forma(u - .4, u + 1.3, ...[s * v, s * (v + .24)].sort((a, b) => a - b), w - comp - .5, w, (a, b, c) => { const desce = w - c, meio = u + .25 + desce * .2 + Math.sin(desce * 2.3) * .1; return Math.abs(a - meio) < .34 - desce * .02 && desce < comp - fra(a * 3.3) * .4 ? C[f][fra(desce * 1.7) < .2 ? 1 : 0] : undefined; });
    /* arame em voltas */
    K.arame = (u0, u1, r, wc, v0 = 0) => { for (let u = u0; u < u1; u += .38) G.forma(u, u + .2, v0 - r - .15, v0 + r + .15, wc - r - .2, wc + r + .2, (a, v, w) => { const d = Math.hypot(v - v0, w - wc); return d <= r + .13 && d > r - .22 ? C[mancha3(a, v, w, .3) < .2 ? 'oxi' : 'cza'][mancha3(a, v, w, .3) < .2 ? 0 : 2] : undefined; }); };
    /* a ferrugem só pega no metal */
    const METAIS = new Set([...C.fer, ...C.cza, ...C.aco, ...C.esc]);
    K.ferrugem = lista => { for (const [u, w, r] of lista){ const cor = C.oxi[mancha3(u, 0, w, 1) < .5 ? 0 : 1]; G.forma(u - r * 1.8, u + r * 1.8, -4, 4, w - r * 1.3, w + r * 1.3, (a, b, c, atual) => { if (!METAIS.has(atual)) return undefined; const q = Math.hypot((a - u) / 1.35, c - w) / r + mancha3(a, 0, c, .3) * .9; return q < .95 ? cor : q < 1.3 && mancha3(a, b, c, .22) < .35 ? C.oxi[2] : undefined; }); } };
    /* a "mira": um preguinho em pé, na altura que a arma já tinha */
    K.preguinho = (u, w0, w1) => { G.forma(u - .22, u + .22, -.12, .12, w0, w1, (a, v, w) => C[w > w1 - .26 ? 'aco' : 'cza'][w > w1 - .26 ? 0 : 3]); G.forma(u - .45, u + .45, -.4, .4, w0, w0 + .25, liso('oxi', 3)); };
    /* tábua com veio, nós e quinas lascadas */
    K.tabua = (u0, u1, w0, w1, v, f = 'tab', nos = []) => {
      /* tábua velha: veios compridos e poucas manchas, sem pontilhado */
      const T = C[f], velha = (u, v_, w) => { const linha = fra(w * .92 + v_ * 1.35 + Math.sin(u * .27) * .45); if (linha < .075) return T[3]; if (linha < .14) return T[1]; const m = mancha3(u * .3, v_, w, .85); return m < .13 ? T[1] : m > .9 ? T[2] : T[0]; };
      K.bloco(u0, u1, w0, w1, v, f, {chanfro:.22, cor:velha});
      for (const [u, w] of nos) G.pintar(u - .9, u + .9, -v - .2, v + .2, w - .45, w + .45, (a, b, c) => { const d = Math.hypot((a - u) / 2, c - w); return d < .2 ? C.mad2[4] : d < .38 ? C.mad2[1] : undefined; });
      for (const [a, c] of [[u0 + .3, w1], [u1 - .5, w0]]) G.tirar(a, a + .55, v - .3, v + .2, c - .28, c + .28);
    };
    return K;
  }
  function refazer(id, limites, esculpir, extra = {}){
    if (!ARMAS[id]) return;
    const faz = G => esculpir(sucata(pecas(G, [])), G);
    const mais = {corte:extra.corte};
    if (extra.pente) mais.virote = [[limites[0], limites[1], -2.2, 2.2, -9.5, extra.pente.topo], M => pente(M, [], extra.pente)];
    ArmaFina.registrar(id, [limites, faz, mais]);
  }
  const CURTA = [-5.2, 12, -2.2, 2.2, -4.5, 6], LONGA = [-16.4, 29.6, -3, 3, -9.5, 8];

  refazer('gamb_pistola', CURTA, K => {
    const G = K.G;
    K.tabua(-1.9, 4.2, 1.0, 2.5, .75, 'tab', [[2.9, 1.7]]); K.tabua(-1.2, 2.2, 2.5, 3.0, .55, 'mad2');
    /* o cano em dois pedaços, desalinhado, e a ponta */
    K.cano(1.0, 4.7, .46, 2.95, 'fer'); K.cano(4.6, 7.9, .46, 3.25, 'oxi'); K.anel(7.8, 8.45, .66, 3.2, 'cza'); G.tirar(8.0, 8.6, -.35, .35, 2.85, 3.55); G.pintar(7.7, 8.05, -.45, .45, 2.7, 3.7, C.pre[4]);
    K.atar(1.4, 2.5, .75, 1.0, 3.35, 'fit'); K.atar(3.3, 4.05, .75, 1.0, 3.35, 'pre'); K.arame(5.4, 6.2, .46, 3.25);
    G.chapa([[-1.15, 1.05], [1.15, 1.05], [-.05, -2.5], [-.3, -2.85], [-2.35, -2.85], [-2.55, -2.5]], .7, (u, v, w, b) => b < .17 ? C.mad2[4] : madeira('mad2')(u, v, w));
    K.atar(-2.15, -.55, .55, -2.0, -1.3, 'pre'); G.pintar(-2.4, .4, -1.2, 1.2, -.75, -.1, fitaEnrolada(.5, 'fit'));
    K.gatilho('oxi', 1.0);
    for (const [u, w] of [[-.9, 1.55], [2.7, 1.35], [-.7, 2.7]]) K.pino(u, w, .74, .28);
    K.pino(-.85, -.5, .68, .26, 'lat');
    for (const dw of [1.9, 2.15]) G.fio([[.4, .86, dw], [3.0, .86, dw + .05]], C.cor[1]);
    G.linha([-1.9, 0, 2.0], [-3.2, 0, 2.0], .24, liso('fer', 0)); G.linha([-3.2, 0, 2.0], [-3.25, 0, 3.0], .24, liso('oxi', 0));
    K.preguinho(6.8, 3.65, 4.5); G.linha([5.8, -.6, 3.3], [5.8, .6, 3.3], .2, liso('aco', 0)); G.caminho([[5.8, -.78, 3.2], [2, -.85, 2.55], [-.3, -.85, 2.5], [-.3, -.85, 1.3]], .14, liso('cza', 2));
    K.ponta(1.5, 1.05, .8, 2.4, 'fit'); K.ponta(3.4, 1.05, .8, 1.2, 'pre', 1);
    G.fio([[-3.1, 0, 2.1], [-3.8, -.3, .6], [-3.4, -.3, -.4]], C.cor[0]); no(G, -3.4, -.3, -.4, -1, 1.7);
    K.ferrugem([[2.8, 2.9, .5], [5.2, 3.3, .45], [6.9, 3.1, .5], [1.2, 1.4, .35]]);
  }, {pente:{tipo:'pistola', f:'oxi', topo:1.0}});

  refazer('gamb_revolver', CURTA, K => {
    const G = K.G;
    K.tabua(-1.6, 1.6, .9, 3.0, .6, 'tab', [[-.4, 2.0]]);
    /* o "tambor" é uma lata amassada, com o rótulo */
    G.forma(1.5, 4.25, -1.3, 1.3, .65, 3.65, (u, v, w) => {
      const d = Math.hypot(v, w - 2.15), amasso = (mancha3(u, v, w, .9) < .2 ? .22 : 0);
      if (d > 1.32 - amasso) return undefined;
      if (u - 1.5 < .26 || 4.25 - u < .26) return d > 1.02 ? C.cza[2] : d < .35 ? C.cza[3] : C.cza[mancha3(u, v, w, .4) < .5 ? 0 : 1];
      if (u > 2.25 && u < 3.2) return mancha3(u, v, w, .35) < .12 ? C.cza[0] : fra(u * 2.2) < .18 && w > 1.9 && w < 2.5 ? C.ver[0] : C.ama[mancha3(u, v, w, .6) < .75 ? 0 : 1];
      return C.oxi[mancha3(u, v, w, .5) < .6 ? 0 : fra(u / .45) < .35 ? 3 : 1];
    });
    K.cano(4.2, 7.3, .42, 2.6, 'cza'); K.cano(7.2, 9.45, .52, 2.32, 'oxi'); G.tirar(9.0, 9.6, -.3, .3, 2.0, 2.65); G.pintar(8.7, 9.05, -.4, .4, 1.9, 2.75, C.pre[4]);
    K.atar(4.4, 5.25, .42, 2.2, 3.0, 'fit'); K.atar(6.9, 7.6, .55, 1.9, 3.0, 'cin'); K.atar(.1, 1.3, .6, .9, 3.0, 'pre');
    for (const u of [5.65, 6.25]) K.arame(u, u + .3, .46, 2.58);
    G.chapa([[-1.25, 1.0], [.95, 1.0], [-.25, -2.5], [-.5, -2.8], [-2.55, -2.8], [-2.75, -2.45]], .74, (u, v, w, b) => b < .17 ? C.tab[4] : madeira('tab')(u, v, w));
    for (const w of [-2.2, -1.35, -.5]){ const u = -2.55 + (w + 2.2) * .36; G.forma(u - .15, u + 2.45, -.96, .96, w, w + .4, (a, v, c) => a > -2.75 + (w + 2.2) * .3 && a < -.2 + (w + 2.2) * .36 + .2 && (Math.abs(v) > .6 || a < u + .25) ? corda(a * 1.4, v, c) : undefined); }
    K.gatilho('cza', 1.0);
    K.pino(-.8, 2.0, .6, .3); K.pino(-.1, .2, .72, .26, 'lat'); K.pino(.7, 1.45, .6, .22);
    G.caminho([[-1.5, 0, 2.7], [-2.15, 0, 3.2], [-2.35, 0, 3.95]], .24, liso('fer', 0));
    G.fio([[-1.5, 0, 3.15], [1.5, 0, 3.2]], C.cor[1]);
    K.preguinho(8.8, 2.75, 3.75); K.ponta(7.0, 1.9, .72, 2.0, 'cin'); no(G, -2.2, -.7, -2.75, -1, 1.6);
    K.ferrugem([[7.9, 2.2, .55], [5.0, 2.5, .3], [8.9, 2.4, .35]]);
  });

  refazer('gamb_submetralhadora', LONGA, K => {
    const G = K.G;
    /* uma caixa de ferramentas faz o corpo: tinta vermelha lascada, as emendas e o fecho */
    K.bloco(-3.8, 7.6, 1.0, 3.4, .95, 'ver', {chanfro:.3, cor:tinta('ver', .09, 'fer')});
    K.bloco(-3.0, 6.6, 3.4, 3.9, .7, 'oxi', {chanfro:.2});
    K.friso(-3.6, 7.4, 2.65, 'ver'); G.pintar(-3.8, 7.6, -1.2, 1.2, 2.75, 2.95, C.ver[5]);
    for (const u of [-2.4, 5.4]) G.forma(u - .35, u + .35, -1.2, -.9, 2.3, 3.1, (a, v, w) => C.cza[w > 2.85 || w < 2.5 ? 2 : 0]);
    G.pintar(-.7, 1.9, -1.2, -.7, 1.5, 2.45, (u, v, w) => C.ama[mancha3(u, v, w, .4) < .2 ? 1 : 0]); for (const u of [-.4, .35, 1.1]) G.pintar(u, u + .35, -1.2, -.7, 1.7, 2.25, C.pre[0]);
    G.pintar(5.2, 6.8, .7, 1.2, 2.0, 2.9, C.bra[0]); G.pintar(5.6, 6.4, .7, 1.2, 2.25, 2.65, C.pre[0]);
    /* a "mira": um tubo preso em duas abraçadeiras */
    K.cano(-.8, 3.8, .24, 4.5, 'cza'); G.forma(-.8, 3.8, -.5, .5, 4.9, 5.4, (u, v, w) => C.pre[fra(u / .8) < .2 ? 3 : 0]);
    for (const u of [-.6, 3.2]) G.forma(u, u + .45, -.45, .45, 3.9, 4.9, (a, v) => Math.abs(v) > .2 ? C.cza[1] : undefined);
    for (const u of [-2.2, 4.8]) K.atar(u, u + .8, .72, 3.4, 3.9, 'cza');
    G.pintar(.4, 1.6, -.9, .9, 5.3, 5.7, C.fit[0]); G.forma(.4, 1.6, -.62, .62, 5.4, 5.65, liso('fit', 0));
    K.cano(7.6, 12.5, .55, 2.55, 'cza'); K.cano(12.4, 15.4, .45, 2.17, 'oxi'); K.anel(15.4, 16.2, .68, 2.17, 'fer'); G.tirar(15.7, 16.3, -.3, .3, 1.85, 2.5); G.pintar(15.4, 15.75, -.4, .4, 1.75, 2.6, C.pre[4]);
    K.atar(8.4, 9.4, .55, 2.0, 3.1, 'fit'); K.atar(12.0, 13.0, .55, 1.7, 3.1, 'pre'); K.arame(10.9, 11.5, .55, 2.55); K.arame(13.9, 14.5, .45, 2.17);
    G.chapa([[-1.2, 1.05], [1.05, 1.05], [-.2, -2.55], [-.45, -2.85], [-2.3, -2.85], [-2.55, -2.5]], .62, (u, v, w, b) => b < .17 ? C.tab[4] : madeira('tab')(u, v, w));
    K.pino(-.9, -.7, .62, .3, 'lat'); K.gatilho('oxi', 1.0);
    /* a "coronha": um cabo de vassoura e um pedaço de tábua */
    K.cano(-9.5, -3.7, .34, 2.7, 'mad'); K.tabua(-10.45, -9.4, .2, 3.6, 1.05, 'tab', [[-9.9, 1.8]]); K.atar(-5.4, -4.4, .32, 2.4, 3.0, 'fit'); for (const w of [.7, 3.0]) K.pino(-9.9, w, 1.05, .26);
    /* a mangueira por fora */
    G.caminho([[-6.6, -1.1, .65], [1.1, -1.1, .65], [1.4, -1.1, 1.1], [1.4, -.95, 2.1]], .3, (u, v, w) => C.lon[fra((u + w) * 1.1) < .2 ? 3 : 1]);
    for (const u of [-2.6, -.4, 1.0]) G.forma(u, u + .3, -1.4, -.85, .3, 1.05, liso('cza', 2));
    for (const [u, w] of [[-3.3, 1.35], [-3.3, 3.0], [7.0, 1.35], [7.0, 3.0], [2.2, 2.9], [6.2, 1.4]]) K.pino(u, w, .93, .3);
    K.preguinho(11.0, 3.05, 4.5); K.bandoleira([-9.4, .5], [11.2, 1.8], 3.4, 'cor');
    K.ponta(8.6, 2.0, .8, 2.2, 'fit'); K.ponta(-5, 2.35, .6, 2.4, 'pan');
    K.ferrugem([[-2.4, 1.3, .7], [3.6, 3.1, .65], [.6, 3.2, .5], [10, 2.3, .55], [13.8, 2.1, .6], [6.4, 1.35, .45]]);
  }, {corte:4.0, pente:{tipo:'reto', u:4.3, topo:1.0, comp:6.4, larg:2.1, f:'fer', incl:-.05, v:.55}});

  refazer('gamb_fuzil', LONGA, K => {
    const G = K.G;
    K.tabua(-5, 8, 1.1, 3.0, .7, 'tab', [[-2.4, 2.1], [5.0, 1.8]]); K.tabua(-4.2, 5.0, 3.0, 3.6, .5, 'mad2');
    K.tabua(8, 13.4, 1.5, 2.7, .75, 'mad', [[10.6, 2.0]]);
    K.cano(3.5, 12.1, .5, 3.4, 'fer'); K.cano(12, 18.7, .42, 3.1, 'oxi'); K.cano(18.6, 23.5, .36, 3.35, 'cza'); K.anel(23.4, 24.4, .66, 3.35, 'fer'); G.tirar(23.9, 24.5, -.3, .3, 3.05, 3.65); G.pintar(23.6, 23.95, -.4, .4, 2.95, 3.75, C.pre[4]);
    for (const u of [14.8, 16.4, 20.0, 21.6]) K.arame(u, u + .3, u < 19 ? .44 : .4, u < 19 ? 3.1 : 3.35);
    K.atar(11.4, 12.8, .75, 1.5, 3.7, 'fit'); K.atar(18.0, 19.2, .45, 2.75, 3.7, 'pre'); K.atar(6.4, 7.4, .72, 1.1, 3.75, 'cin'); K.atar(-1.6, -.4, .7, 1.1, 3.55, 'fit');
    G.chapa([[-1.2, 1.15], [1.05, 1.15], [-.2, -2.55], [-.45, -2.85], [-2.3, -2.85], [-2.55, -2.5]], .62, (u, v, w, b) => b < .17 ? C.mad2[4] : madeira('mad2')(u, v, w));
    K.pino(-.9, -.7, .62, .3); K.gatilho('oxi', 1.15);
    /* a coronha: duas pernas de cadeira e um pedaço de tábua pregado */
    K.cano(-13.2, -4.9, .38, 2.45, 'mad'); K.cano(-12.8, -6.2, .34, .5, 'mad2'); K.tabua(-14.25, -12.8, -.5, 3.4, .6, 'tab', [[-13.5, 1.5]]); G.linha([-6.6, 0, .8], [-6.6, 0, 2.2], .36, liso('fer', 0));
    G.pintar(-10.4, -9.4, -.8, .8, .1, 2.9, corda); G.forma(-10.4, -9.4, -.5, .5, .8, 2.15, (u, v, w) => corda(w * 1.2, v, u)); no(G, -10.2, -.5, .3, -1, 1.8);
    for (const [u, w] of [[-13.8, .3], [-13.8, 2.4], [-3.8, 1.6], [1.6, 1.8], [9.4, 1.8], [-3.0, 1.7], [-2.35, 2.25]]) K.pino(u, w, .68, .28);
    /* a chapa de lata e o rabisco */
    G.pintar(-3.4, -1.9, -1.1, -.4, 1.4, 2.7, (u, v, w) => C.cza[mancha3(u, v, w, .4) < .6 ? 2 : 0]);
    for (const [a, c] of [[1.2, 1.4], [1.7, 1.7], [2.2, 1.4], [2.7, 1.7]]) G.pintar(a, a + .45, -1.1, -.4, c, c + .26, C.bra[0]);
    G.forma(9.4, 9.9, -1.0, -.7, 1.9, 2.6, liso('lat', 0));
    for (const s of [-1, 1]) G.linha([-2.4, s * .4, 3.5], [-2.4, s * .4, 4.75], .18, liso('cza', 0)); G.linha([-2.4, -.4, 4.7], [-2.4, .4, 4.7], .17, liso('oxi', 0));
    K.preguinho(21.8, 3.65, 5.25);
    G.fio([[-5, .85, 3.55], [14, .9, 3.6]], C.cor[0]); G.fio([[-12, .48, 3.05], [-5, .5, 3.1]], C.cor[0]);
    K.bandoleira([-12.2, .3], [12.4, 1.7], 3.4, 'lon');
    K.ponta(11.8, 1.45, 1.0, 2.5, 'fit'); K.ponta(6.6, 1.05, .96, 3.0, 'pan'); K.ponta(18.3, 2.7, .66, 1.4, 'pre', 1);
    K.ferrugem([[13.6, 3.1, .45], [16.9, 3.05, .45], [5.0, 3.4, .55], [8.8, 3.4, .5], [22.2, 3.35, .35]]);
  }, {pente:{tipo:'curvo', u:4.0, topo:1.1, comp:5.4, larg:2.1, curva:1.55, incl:0, f:'mil', v:.55}});

  refazer('gamb_escopeta', LONGA, K => {
    const G = K.G;
    K.tabua(-4, 4.6, .9, 3.1, 1.0, 'mad2', [[-.8, 2.0]]); K.bloco(-3.0, 3.4, 3.1, 3.7, .7, 'oxi', {chanfro:.2});
    /* os dois canos de tamanhos e materiais diferentes */
    K.cano(4.5, 17.65, .46, 2.9, 'fer', -.6); K.cano(4.5, 15.25, .46, 2.55, 'oxi', .6);
    K.anel(17.6, 18.5, .66, 2.9, 'cza', -.6); K.anel(15.2, 16.05, .66, 2.55, 'cza', .6);
    for (const [u, v, w] of [[18.5, -.6, 2.9], [16.05, .6, 2.55]]){ G.tirar(u - .4, u + .1, v - .34, v + .34, w - .34, w + .34); G.pintar(u - .75, u - .35, v - .45, v + .45, w - .45, w + .45, C.pre[4]); }
    K.atar(7.0, 8.4, 1.05, 2.1, 3.35, 'pre'); K.atar(12.6, 13.8, 1.05, 2.1, 3.35, 'fit');
    for (const u of [5.4, 10.2, 15.0]){ G.forma(u, u + .26, -1.3, 1.3, 1.95, 3.6, (a, v, w) => Math.abs(v) > 1.02 || w > 3.32 || w < 2.15 ? C.cza[2] : undefined); G.linha([u + .13, 0, 3.55], [u + .13, 0, 3.95], .2, liso('cza', 0)); }
    K.tabua(6.4, 12.2, .9, 2.05, .85, 'tab', [[9.0, 1.4]]); K.atar(9.4, 10.2, .85, .9, 2.0, 'cin');
    G.chapa([[-1.5, 1.0], [.75, 1.0], [-.45, -2.05], [-.7, -2.35], [-2.75, -2.35], [-3.0, -2.0]], .78, (u, v, w, b) => b < .17 ? C.tab[4] : madeira('tab')(u, v, w));
    K.pino(-1.1, -.5, .78, .3, 'lat'); K.gatilho('oxi', .95);
    for (const [u0, u1, w0, w1] of [[-7.4, -3.9, .3, 2.9], [-11, -7.4, -.5, 2.4]]) K.tabua(u0, u1, w0, w1, .72, 'mad', [[(u0 + u1) / 2, (w0 + w1) / 2]]);
    G.forma(-12.25, -11.0, -.86, .86, -.95, 2.65, (u, v, w) => C.bor[fra(w / .6) < .2 ? 4 : mancha3(u, v, w, .5) < .2 ? 1 : 0]);
    K.atar(-8.2, -6.8, .72, .2, 2.6, 'fit');
    for (const [u, w, v] of [[-3, 1.6, 1.0], [2.6, 1.6, 1.0], [-10, .4, .72], [-2.0, 2.8, 1.0], [1.4, 2.8, 1.0]]) K.pino(u, w, v, .32);
    /* o remendo de pano pregado de lado */
    G.pintar(-2.6, -.2, -1.4, -.8, 1.15, 2.15, (u, v, w) => C.pan[fra((u + w) * 1.3) < .16 ? 3 : 0]); for (const [u, w] of [[-2.4, 1.3], [-.55, 1.85]]) K.pino(u, w, .98, .2);
    for (const s of [-1, 1]) G.linha([-1.35, s * .12, 3.6], [-1.35, s * .12, 4.8], .17, liso('fer', 0));
    G.linha([17.1, -.6, 3.35], [17.1, -.6, 4.5], .18, liso('lat', 0)); G.linha([17.1, -.6, 4.4], [17.1, -.6, 4.55], .24, liso('lat', 2));
    K.bandoleira([-9.8, -.3], [11.4, 1.1], 3.2, 'pan');
    K.ponta(7.4, 2.0, 1.25, 2.2, 'fit'); K.ponta(13.0, 2.0, 1.25, 1.3, 'pre', 1);
    K.ferrugem([[9.0, 2.9, .9], [-1.6, 3.4, .8], [14.0, 2.5, .6], [16.6, 2.9, .5]]);
  });

  refazer('gamb_precisao', LONGA, K => {
    const G = K.G;
    K.tabua(-4.6, 7.6, 1.2, 3.0, .68, 'mad', [[-1.6, 2.1], [4.2, 1.8]]); K.tabua(7.6, 15.6, 1.6, 2.8, .55, 'tab', [[11.0, 2.1]]);
    K.cano(4.0, 17.1, .4, 3.25, 'fer'); K.cano(17.0, 24.1, .34, 3.08, 'oxi'); K.cano(24.0, 27.6, .4, 3.35, 'cza'); G.tirar(27.1, 27.7, -.22, .22, 3.12, 3.58); G.pintar(26.8, 27.15, -.35, .35, 3.0, 3.7, C.pre[4]);
    K.atar(14.6, 16.4, .55, 1.6, 3.55, 'fit'); K.atar(23.4, 24.8, .4, 2.8, 3.65, 'pre'); K.atar(5.6, 6.6, .68, 1.2, 3.55, 'cin');
    for (const u of [19.4, 21.8]) K.arame(u, u + .35, .36, 3.08);
    G.chapa([[-1.2, 1.25], [1.05, 1.25], [-.2, -2.55], [-.45, -2.85], [-2.3, -2.85], [-2.55, -2.5]], .62, (u, v, w, b) => b < .17 ? C.mad2[4] : madeira('mad2')(u, v, w));
    K.pino(-.9, -.7, .62, .3); K.gatilho('cza', 1.25);
    K.tabua(-13.6, -4.5, .8, 2.7, .6, 'tab', [[-8.0, 1.6]]); K.tabua(-13.6, -9.4, -1.4, .8, .56, 'mad2');
    K.bloco(-11, -7, 2.7, 3.9, .75, 'lon', {chanfro:.35}); K.atar(-9.6, -8.6, .75, 2.7, 3.9, 'cor');
    /* a "luneta": um cano amarrado torto, com um fundo de garrafa na ponta */
    const mang = (u, v, w) => C.lon[fra(u * .9) < .12 ? 3 : mancha3(u, v, w, .5) < .75 ? 0 : 1];
    G.linha([-1.7, 0, 5.0], [2.2, 0, 5.0], .58, mang); G.linha([2.2, 0, 5.1], [6.2, 0, 5.4], .6, mang);
    G.forma(-2.5, -2.1, -.7, .7, 4.4, 5.65, (u, v, w) => Math.hypot(v, w - 5.0) < .68 ? C.bor[0] : undefined);
    G.forma(6.2, 7.2, -.9, .9, 4.6, 6.25, (u, v, w) => Math.hypot(v, w - 5.42) < .8 ? C.oxi[fra(u / .34) < .35 ? 3 : 0] : undefined);
    G.forma(7.2, 7.45, -.7, .7, 4.75, 6.1, (u, v, w) => { const d = Math.hypot(v, w - 5.42); return d < .6 ? (Math.hypot(v + .2, w - 5.65) < .2 ? C.len[3] : d > .42 ? C.lon[2] : C.len[0]) : undefined; });
    for (const [u, alto] of [[-1.4, 5.7], [4.3, 6.05]]) G.forma(u, u + .6, -.85, .85, 3.55, alto, (a, v, w) => (Math.abs(v) > .55 && Math.abs(v) < .84) || w > alto - .26 ? C.cza[mancha3(a, v, w, .3) < .2 ? 0 : 2] : w < 4.45 && Math.abs(v) < .35 ? C.tab[1] : undefined);
    G.fio([[-1.3, -.9, 2.6], [-1.3, -.9, 4.6]], C.cor[0]); G.fio([[4.65, .9, 2.6], [4.65, .9, 4.9]], C.cor[0]);
    K.atar(2.05, 2.6, .62, 4.55, 5.75, 'fit');
    /* as balas enfiadas numa tira de couro na coronha */
    G.forma(-8.9, -5.9, -.95, -.6, 1.65, 1.95, liso('cou', 0));
    for (let i = 0; i < 3; i++){ const u = -8.6 + i * .95; G.forma(u, u + .55, -1.2, -.6, 1.15, 2.5, (a, v, w) => v > -.94 && w > 1.62 && w < 1.98 ? C.cou[1] : C.lat[w > 2.2 ? 3 : w < 1.4 ? 4 : 0]); }
    for (const [u, w] of [[-12.6, .1], [-6, 1.5], [2, 1.7], [11, 1.9], [-12.4, 2.0]]) K.pino(u, w, .66, .28);
    /* um pé só, de apoio */
    G.linha([12.9, 0, 1.6], [12.9, 0, -2.4], .24, liso('fer', 0)); G.forma(12.4, 13.4, -.5, .5, -2.85, -2.35, liso('bor', 0)); K.arame(12.5, 13.4, .5, 1.65);
    K.bandoleira([-12.4, -1.2], [11.4, 1.6], 3.0, 'cor'); K.ponta(15.0, 1.55, .78, 2.3, 'fit'); no(G, 12.5, -.65, 1.5, -1, 2.0);
    K.ferrugem([[18.4, 3.05, .34], [21.2, 3.05, .34], [10.4, 3.25, .4], [25.8, 3.35, .3]]);
  }, {corte:3.75});

  refazer('gamb_guardachuva', LONGA, K => {
    const G = K.G;
    K.tabua(-4.6, 6.0, 1.1, 3.2, .75, 'mad', [[-1.9, 2.1], [3.2, 1.9]]); K.tabua(6.0, 12.0, 1.6, 2.7, .6, 'tab', [[8.9, 2.1]]);
    K.cano(4.0, 17.45, .34, 3.0, 'cza'); K.cano(17.4, 23.45, .28, 3.2, 'oxi'); K.anel(23.4, 24.2, .52, 3.2, 'pre'); G.tirar(23.8, 24.3, -.2, .2, 3.0, 3.4); G.pintar(23.5, 23.85, -.3, .3, 2.9, 3.5, C.pre[4]);
    G.chapa([[-1.2, 1.15], [1.05, 1.15], [-.2, -2.55], [-.45, -2.85], [-2.3, -2.85], [-2.55, -2.5]], .62, (u, v, w, b) => b < .17 ? C.tab[4] : madeira('tab')(u, v, w));
    K.pino(-.9, -.7, .62, .3, 'lat'); K.gatilho('oxi', 1.15);
    /* a "coronha" é o cabo curvo de um guarda-chuva, de couro, com a haste e o anel de metal */
    K.cano(-11.6, -4.5, .34, 2.35, 'pre');
    G.caminho([[-11.4, 0, 2.35], [-12.7, 0, 2.3], [-13.55, 0, 1.6], [-13.65, 0, .5], [-13.15, 0, -.55], [-12.1, 0, -.75], [-11.2, 0, -.2], [-10.95, 0, .65]], .52, couroEnrolado(.7));
    G.linha([-10.97, 0, .5], [-10.92, 0, .95], .5, liso('lat', 0)); K.anel(-11.75, -11.2, .6, 2.35, 'cza');
    for (const s of [-1, 1]) G.linha([-9.4, s * .46, 2.58], [-4.4, s * .46, 2.58], .17, liso('cza', 2));
    /* os restos do pano do guarda-chuva, dobrados em cima */
    G.forma(-.8, 4.4, -.6, .6, 3.2, 3.95, (u, v, w) => Math.abs(v) < .56 - Math.max(0, w - 3.6) * .5 ? C.lon[fra((u + v * 1.4) * 1.05) < .2 ? 3 : fra(u * .9) < .45 ? 1 : 0] : undefined);
    for (const u of [.2, 3.0]) K.atar(u, u + .8, .74, 1.1, 3.9, 'cor');
    K.atar(11.0, 12.6, .6, 1.6, 3.35, 'fit'); K.atar(16.8, 18.0, .34, 2.7, 3.45, 'pre'); K.atar(-5.4, -4.2, .75, 1.1, 3.2, 'cin');
    for (const u of [14.2, 15.0, 20.4]) K.arame(u, u + .3, u < 19 ? .34 : .3, u < 19 ? 3.0 : 3.2);
    G.pintar(6.6, 9.4, -1.0, -.35, 1.8, 2.5, C.ver[0]); G.pintar(7.2, 8.8, -1.0, -.35, 2.0, 2.3, C.bra[0]);
    K.preguinho(22.0, 3.45, 5.0);
    for (const [u, w, v] of [[-2.8, 1.55, .75], [8.4, 1.95, .6], [4.9, 2.6, .75], [-3.6, 2.7, .75]]) K.pino(u, w, v, .3);
    G.fio([[-4.2, .86, 2.6], [5.4, .86, 2.55]], C.cor[0]);
    K.ponta(11.4, 1.6, .8, 2.4, 'fit'); K.ponta(-5.2, 1.1, .98, 2.2, 'pan'); no(G, 3.4, -.8, 1.5, -1, 2.2);
    K.ferrugem([[19.2, 3.2, .34], [21.4, 3.2, .3], [9.8, 3.0, .35]]);
  });

  /* ================================================================ AS DEZ DE FOGO que já existiam, em voxel fino.
     As medidas (empunhadura, ponta do cano, mira, pente e encaixes) são as de antes; só o desenho mudou. */
  const xadrez = (G, a, b, w0, w1, f, k = 3) => G.pintar(a, b, -4, 4, w0, w1, (u, v, w) => (Math.floor((u + w) / .26) + Math.floor((u - w) / .26) + 400) % 2 ? C[f][k] : undefined);

  refazer('pistola', CURTA, K => {
    const G = K.G;
    K.ferrolho(-1.9, 6.6, 2.05, 3.5, .62, 'esc');
    K.bloco(-1.6, 6.2, 1.05, 2.05, .55, 'pre'); K.friso(-1.5, 6.0, 1.45, 'pre');
    K.janela(2.2, 4.2, 2.65, 3.25, .62);
    K.cano(6.6, 7.1, .34, 2.76, 'cza'); K.boca(7.15, 'coroa', .34, 2.76, 'esc');
    K.trilho(3.6, 6.1, .75, .4, 'pre');
    K.alca(-1.4, 3.5, 3.95); K.massa(5.85, 3.35, 3.9);
    K.punho('pol', 'textura', 1.1, .62, -3.1); K.gatilho('pol', 1.05);
    G.linha([-1.9, 0, 2.75], [-2.2, 0, 3.0], .28, liso('fer', 0));
    K.trava(-.9, 1.6, .55); for (const [u, w] of [[-.2, 1.5], [2.8, 1.7], [4.6, 1.45]]) K.pino(u, w, .55, .2);
    G.linha([.5, -.62, 1.85], [1.7, -.62, 1.78], .22, liso('cza', 0));
    for (const w of [-1.9, -.9]) G.pintar(-2.2, .1, -.9, .9, w - .1, w + .1, C.pre[2]);
    K.uso([[-.9, 3.2, 1.8, .05], [3.0, 2.2, 1.4, 0], [4.6, 1.2, 1.2, 0]]);
  }, {pente:{tipo:'pistola', f:'esc', topo:1.1, fundo:-3.1}});

  refazer('revolver', CURTA, K => {
    const G = K.G;
    K.perfil([[-1.6, 1.2], [1.6, 1.2], [1.6, 1.65], [-.5, 2.05], [-1.0, 3.5], [-1.75, 2.95]], .55, 'fer');
    K.bloco(-1.0, 4.7, 3.2, 3.6, .42, 'fer'); K.bloco(1.4, 4.7, 1.05, 1.5, .42, 'fer'); K.bloco(4.35, 4.9, 1.05, 3.6, .5, 'fer');
    K.tambor(1.55, 4.35, 2.34, 1.18, 'cza');
    K.cano(4.8, 9.9, .48, 2.86, 'esc'); K.bloco(4.8, 9.9, 3.25, 3.55, .22, 'fer', {chanfro:.1});
    for (let u = 5.4; u < 8.8; u += .55) G.pintar(u, u + .25, -.35, .35, 3.3, 3.6, C.pre[4]);
    K.bloco(4.8, 9.5, 1.7, 2.45, .34, 'fer', {chanfro:.14}); K.cano(4.8, 7.4, .2, 1.65, 'cza');
    K.boca(10.45, 'coroa', .46, 2.86, 'cza'); K.massa(9.7, 3.3, 3.85); K.alca(-.75, 3.55, 4.0);
    G.caminho([[-1.4, 0, 3.05], [-2.0, 0, 3.65], [-2.5, 0, 3.95]], .3, liso('esc', 0));
    K.punho('noz', 'madeira', 1.3, .7, -2.9); K.gatilho('fer', 1.25);
    for (const [u, w] of [[-.7, 1.65], [.7, 1.5], [4.6, 2.7]]) K.pino(u, w, .55, .22);
    K.pino(.6, 2.95, .45, .2);
    /* a argola do cordão, embaixo do cabo */
    G.caminho([[-2.5, 0, -2.95], [-3.1, 0, -3.05], [-3.15, 0, -3.45], [-2.6, 0, -3.5], [-2.35, 0, -3.1]], .17, liso('lat', 0));
    K.uso([[5.4, 3.05, 3.0, .05], [-.8, 1.5, 1.6, .05]]);
  });

  refazer('submetralhadora', LONGA, K => {
    const G = K.G;
    K.bloco(-3.5, 9.0, 1.2, 3.8, .75, 'esc', {chanfro:.3}); K.bloco(-2.8, 8.0, 3.8, 4.25, .45, 'fer', {chanfro:.14});
    for (let u = -2.4; u < 7.6; u += 1.1) G.forma(u, u + .45, -.55, .55, 4.25, 4.5, liso('pre', 0));
    K.friso(-3.2, 8.7, 2.1, 'esc'); K.friso(-3.2, 8.7, 3.4, 'esc');
    K.guardaMao(9.0, 12.8, 1.7, 3.5, .62, 'pre', 'estrias'); K.trilho(9.3, 12.3, 3.5, .36, 'pre');
    K.cano(12.8, 15.0, .36, 2.75, 'fer'); K.anel(13.4, 13.9, .5, 2.75, 'cza'); K.boca(15.95, 'chama', .38, 2.75, 'pre');
    K.janela(1.5, 3.5, 2.4, 3.3, .75);
    G.linha([-1.5, -.75, 2.5], [-.3, -.75, 2.5], .24, liso('cza', 2)); G.linha([4.8, -.9, 2.7], [6.2, -.9, 2.7], .3, liso('esc', 2));
    K.punho('pol', 'textura', 1.25, .62, -3.15); K.gatilho('pol', 1.2);
    K.bloco(3.95, 6.55, .75, 1.2, .66, 'fer');
    /* a coronha de duas varetas com a soleira */
    for (const w of [3.4, 1.55]){ G.linha([-3.5, 0, w], [-10.5, 0, w], .3, liso('fer', 0)); G.fio([[-3.8, 0, w + .25], [-10.3, 0, w + .25]], C.cza[2]); for (const u of [-9.2, -7.2, -5.2]) K.anel(u, u + .4, .38, w, 'esc'); }
    K.bloco(-4.25, -3.5, 1.2, 3.75, .72, 'fer');
    G.chapa([[-10.35, 4.0], [-11.35, 3.9], [-11.45, .5], [-10.4, .5]], .55, (u, v, w, b) => b < .18 ? C.pre[3] : C.pre[fra(w / .6) < .2 && u < -11 ? 4 : 0]);
    K.massa(8.5, 3.75, 5.3); K.alca(-1.9, 4.25, 5.2);
    K.trava(-1.2, 1.75, .75); for (const [u, w] of [[-2.9, 1.5], [3.2, 1.6], [7.9, 1.5], [7.9, 2.85]]) K.pino(u, w, .75, .24);
    K.bandoleira([-10.8, .9], [10.4, 1.9], 2.6, 'pre');
    K.uso([[-2.6, 3.55, 2.4, .05], [4.6, 1.75, 2.0, 0], [6.4, 3.0, 1.6, -.05]]);
  }, {pente:{tipo:'reto', u:4.2, topo:1.2, comp:7.9, larg:2.1, f:'pol', incl:.1, v:.55}});

  refazer('fuzil_assalto', LONGA, K => {
    const G = K.G;
    K.bloco(-4.0, 7.4, 2.35, 3.9, .75, 'esc'); K.bloco(-3.6, 7.0, 1.2, 2.35, .72, 'esc', {chanfro:.3}); K.friso(-3.7, 7.1, 2.35, 'esc'); K.friso(-3.4, 6.8, 1.6, 'esc');
    K.trilho(-3.2, 7.2, 3.9, .45);
    K.guardaMao(7.4, 15.4, 1.55, 3.9, .82, 'caq', 'trilhos'); K.trilho(7.5, 15.3, 3.9, .4);
    for (let u = 8.2; u < 14.8; u += 1.5) G.pintar(u, u + .8, -1.0, 1.0, 2.35, 3.05, C.pre[4]);
    K.cano(15.4, 21.4, .36, 2.75, 'esc'); K.bloco(16.9, 17.9, 2.2, 3.35, .5, 'fer'); K.cano(15.4, 17.2, .22, 3.5, 'fer');
    G.linha([16.4, 0, 2.0], [18.6, 0, 2.0], .2, liso('cza', 0));
    G.forma(17.15, 17.65, -.22, .22, 3.35, 5.6, liso('pre', 0)); G.forma(17.15, 17.65, -.5, .5, 5.5, 5.85, liso('esc', 0)); G.tirar(17.1, 17.7, -.15, .15, 5.6, 5.9);
    K.boca(23.3, 'freio', .42, 2.75, 'pre');
    K.visor(-.8, 3.0, 4.5, 'pre'); K.alca(-2.85, 4.25, 4.95);
    K.janela(2.9, 5.6, 2.65, 3.3, .75);
    K.punho('caq', 'textura', 1.25, .62, -3.15); K.gatilho('esc', 1.2); K.bloco(3.65, 6.35, .7, 1.2, .66, 'esc');
    /* a coronha: o tubo, o corpo com o recorte e a soleira de borracha */
    K.cano(-8.2, -4.0, .42, 2.8, 'fer'); for (let u = -7.0; u < -4.8; u += .62) G.pintar(u, u + .24, -.5, .5, 2.25, 2.65, C.pre[4]);
    K.perfil([[-7.6, 3.8], [-7.6, 1.6], [-9.4, 1.35], [-10.6, -.4], [-13.4, -.4], [-13.4, 3.8]], .66, 'caq');
    G.chapa([[-12.5, .25], [-11.1, .25], [-9.9, 1.55], [-12.5, 1.55]], 3, () => 0);
    G.forma(-14.35, -13.35, -.72, .72, -.7, 3.9, (u, v, w) => u < -14.05 && fra(w / .55) < .3 ? undefined : C.bor[u < -14.1 ? 4 : 0]);
    K.pino(-8.6, 2.3, .66, .3); K.friso(-13.1, -7.9, 2.35, 'caq');
    G.linha([1.0, -.75, 2.85], [.3, -.95, 2.85], .26, liso('cza', 2)); G.linha([4.9, -.9, 1.6], [5.7, -.9, 1.6], .3, liso('fer', 0));
    K.trava(-1.2, 1.75, .74); for (const [u, w] of [[-3.4, 1.75], [2.0, 3.2], [6.4, 1.7], [6.4, 3.1]]) K.pino(u, w, .75, .24);
    K.bandoleira([-10.0, .0], [14.4, 1.7], 3.0, 'lon');
    K.uso([[-2.6, 3.55, 2.6, .05], [8.0, 3.4, 3.0, -.05], [-12.8, 3.2, 2.2, .03]], 'caq');
  }, {corte:4.5, pente:{tipo:'curvo', u:3.9, topo:1.2, comp:6.75, larg:2.1, curva:2.24, incl:0, f:'pol', v:.55}});

  refazer('fuzil_madeira', LONGA, K => {
    const G = K.G;
    K.bloco(-4.0, 7.0, 1.3, 3.5, .72, 'fer'); K.bloco(-3.0, 6.4, 3.5, 4.1, .55, 'esc', {chanfro:.3});
    for (let u = -2.2; u < 4.6; u += 1.3) G.pintar(u, u + .3, -.8, .8, 3.75, 4.15, C.esc[2]);
    K.guardaMao(7.0, 13.6, 1.5, 2.7, .8, 'noz', 'madeira'); K.bloco(7.0, 12.8, 3.0, 4.0, .6, 'noz', {chanfro:.3});
    for (const u of [8.4, 9.9, 11.4]) G.pintar(u, u + .7, -.9, .9, 3.35, 3.7, C.noz[4]);
    K.cano(7.0, 15.8, .24, 2.9, 'cza'); K.cano(13.6, 21.6, .34, 2.42, 'esc');
    G.forma(13.0, 13.8, -.86, .86, 1.45, 4.05, (u, v, w) => Math.abs(v) > .6 || w < 1.75 || w > 3.75 || (w > 2.8 && w < 3.0) ? C.fer[Math.abs(v) > .62 ? 0 : 4] : undefined);
    K.bloco(19.2, 20.2, 2.1, 3.2, .45, 'fer'); K.massa(19.7, 3.1, 4.8); K.anel(14.2, 14.7, .5, 2.42, 'fer');
    K.boca(22.65, 'chama', .36, 2.43, 'esc');
    K.bloco(5.4, 6.6, 4.0, 4.6, .42, 'esc'); for (const s of [-1, 1]) G.forma(5.5, 6.2, ...[s * .14, s * .4].sort((a, b) => a - b), 4.4, 4.7, liso('pre', 0));
    K.janela(3.4, 5.4, 2.85, 3.35, .72);
    G.linha([-.4, -.82, 2.95], [3.6, -.82, 2.9], .24, liso('cza', 0)); G.linha([3.6, -.82, 2.9], [3.9, -1.15, 2.7], .3, liso('cza', 2));
    K.punho('noz', 'madeira', 1.35, .62, -2.85); K.gatilho('esc', 1.3); K.bloco(3.45, 6.25, .8, 1.3, .66, 'fer');
    K.perfil([[-3.8, 1.3], [-4.6, 1.2], [-6.6, .5], [-9.2, -.2], [-11.8, -.9], [-14.0, -.9], [-14.0, 2.7], [-11.4, 2.9], [-8.8, 3.1], [-6.2, 3.4], [-3.8, 3.4]], .64, 'noz');
    G.forma(-14.65, -13.95, -.7, .7, -1.1, 2.8, (u, v, w) => C.fer[fra(w / .8) < .15 ? 3 : 0]);
    for (const w of [-.5, 2.0]) K.pino(-13.65, w, .64, .26, 'lat');
    G.pintar(-13.6, -12.7, -.9, .9, 1.2, 1.9, C.lat[1]);
    for (const [u, w] of [[-3.4, 1.6], [-1.4, 1.65], [1.2, 1.5], [6.0, 1.6]]) K.pino(u, w, .72, .26);
    K.friso(-3.8, 6.8, 2.3, 'fer'); K.trava(-.6, 2.0, .72);
    K.bandoleira([-12.0, -.2], [14.2, 1.6], 3.0, 'cou');
    K.uso([[-2.8, 3.25, 3.0, .05], [14.4, 2.6, 4.0, 0]]);
  }, {pente:{tipo:'curvo', u:3.7, topo:1.3, comp:6.75, larg:2.1, curva:3.58, incl:0, f:'oxi', v:.55, baseCor:'fer'}});

  refazer('escopeta', LONGA, K => {
    const G = K.G;
    K.bloco(-3.6, 5.6, 1.1, 3.7, .8, 'esc', {chanfro:.4});
    K.cano(5.6, 22.0, .46, 3.1, 'fer'); K.cano(5.6, 20.4, .5, 1.95, 'esc');
    K.bloco(20.4, 21.05, 1.35, 3.65, .6, 'pre'); K.boca(22.65, 'coroa', .46, 3.1, 'cza'); K.anel(21.0, 21.5, .34, 1.95, 'cza');
    for (const u of [6.2, 14.8, 18.0]) G.forma(u, u + .5, -.66, .66, 1.38, 3.62, (a, v, w) => Math.abs(v) > .42 || (w > 2.4 && w < 2.7) ? C.esc[Math.abs(v) > .45 ? 0 : 3] : undefined);
    /* a régua ventilada em cima do cano e a conta de latão */
    for (let u = 6.8; u < 20.6; u += .75) G.forma(u, u + .5, -.15, .15, 3.5, 3.75, liso('pre', 0));
    G.linha([22.2, 0, 3.55], [22.2, 0, 3.85], .22, liso('lat', 0));
    /* a telha de puxar, com os frisos */
    K.bloco(8.4, 14.4, .95, 2.6, .82, 'noz', {chanfro:.42});
    for (let u = 9.2; u < 13.8; u += 1.1) G.pintar(u, u + .35, -1.0, 1.0, 1.0, 2.35, C.noz[4]);
    for (const u of [8.4, 14.0]) K.anel(u, u + .4, .62, 1.9, 'noz');
    K.janela(.9, 3.6, 2.35, 3.05, .8);
    K.punho('noz', 'madeira', 1.2, .62, -2.2); K.gatilho('esc', 1.15);
    K.perfil([[-3.6, 1.1], [-4.8, .8], [-7.0, .25], [-9.6, -.3], [-11.4, -.7], [-13.8, -.7], [-13.8, 2.8], [-11.0, 2.85], [-8.0, 3.0], [-6.0, 3.2], [-3.6, 3.2]], .68, 'noz');
    G.forma(-14.65, -13.75, -.74, .74, -.9, 2.9, (u, v, w) => u < -14.35 && fra(w / .55) < .3 ? undefined : C.pre[u < -14.4 ? 4 : 0]);
    /* os cartuchos presos na coronha */
    G.forma(-9.2, -4.2, -.95, -.6, 1.3, 1.7, liso('cou', 0));
    for (let i = 0; i < 4; i++){ const u = -8.8 + i * 1.15; G.forma(u, u + .7, -1.15, -.6, .55, 2.5, (a, v, w) => v > -.94 && w > 1.28 && w < 1.74 ? C.cou[1] : w < .95 ? C.lat[w < .75 ? 3 : 0] : C.ver[w > 2.25 ? 3 : v < -1.0 ? 2 : 0]); }
    for (const [u, w] of [[-3.0, 1.4], [-1.0, 1.5], [4.4, 1.4], [4.4, 3.0]]) K.pino(u, w, .8, .26);
    G.linha([-2.8, .8, 2.95], [-.6, .8, 2.95], .18, liso('cza', 0)); K.friso(-3.4, 5.4, 2.55, 'esc'); K.trava(-1.6, 3.2, .8);
    K.bandoleira([-11.8, -.5], [19.4, 1.5], 3.0, 'cou');
    K.uso([[-2.6, 3.4, 2.6, .05], [6.8, 3.4, 4.8, 0], [15.6, 2.2, 3.0, 0]]);
  });

  refazer('rifle_precisao', LONGA, K => {
    const G = K.G;
    K.bloco(-3.8, 7.2, 1.3, 3.3, .72, 'esc', {chanfro:.3}); K.bloco(7.2, 14.6, 1.4, 2.8, .74, 'mil', {chanfro:.4});
    for (let u = 8.0; u < 13.4; u += 1.25) G.pintar(u, u + .6, -1.0, 1.0, 1.65, 2.35, C.pre[4]);
    K.cano(7.2, 28.0, .3, 3.05, 'fer'); for (let u = 15.5; u < 27; u += 1.35) G.pintar(u, u + .5, -.45, .45, 3.0, 3.4, C.esc[3]);
    K.boca(30.0, 'freio', .36, 3.07, 'pre'); K.anel(27.2, 27.7, .46, 3.06, 'cza');
    K.punho('mil', 'textura', 1.35, .62, -2.85); K.gatilho('esc', 1.3);
    K.bloco(3.55, 6.15, .85, 1.3, .66, 'esc');
    /* a coronha com o apoio de rosto e as pecinhas de regulagem */
    K.perfil([[-3.8, 1.0], [-9.8, 1.0], [-9.8, -1.2], [-13.8, -1.2], [-13.8, 3.0], [-3.8, 3.0]], .64, 'mil');
    G.chapa([[-12.9, -.45], [-10.6, -.45], [-10.6, .9], [-12.9, .9]], 3, () => 0);
    G.forma(-11.6, -6.6, -.54, .54, 3.0, 3.9, (u, v, w) => w > 3.65 && Math.abs(v) > .4 ? undefined : C.pre[fra(u / .65) < .15 ? 3 : 0]);
    for (const u of [-10.9, -7.5]) G.linha([u, -.7, 3.4], [u, .7, 3.4], .24, liso('cza', 2));
    G.forma(-14.75, -13.75, -.72, .72, -1.4, 3.2, (u, v, w) => u < -14.45 && fra(w / .6) < .3 ? undefined : C.bor[u < -14.5 ? 4 : 0]);
    K.friso(-13.4, -4.2, 1.85, 'mil'); K.pino(-5.2, 2.2, .64, .3); K.pino(-12.4, 2.2, .64, .3);
    /* a alavanca do ferrolho, para o lado */
    G.linha([2.75, .72, 2.9], [2.75, 1.9, 2.75], .3, liso('cza', 2)); G.linha([2.75, 1.9, 2.75], [2.75, 2.2, 2.3], .46, liso('pre', 0));
    K.janela(.2, 2.2, 2.55, 3.05, .72);
    K.luneta(-4.1, 8.1, 5.2, .76, 3.5, 'pre');
    K.bipe(13.5, 1.65, 8.2);
    K.trava(-1.2, 1.75, .72); for (const [u, w] of [[-3.2, 1.5], [6.0, 1.5], [13.6, 2.0], [8.0, 1.9]]) K.pino(u, w, .74, .24);
    K.bandoleira([-11.6, -.9], [12.0, 1.5], 2.8, 'lon');
    K.uso([[-2.8, 3.05, 2.8, .05], [9.0, 2.55, 3.2, -.05]], 'mil');
  }, {corte:3.5, pente:{tipo:'reto', u:3.8, topo:1.3, comp:2.7, larg:2.1, f:'pol', incl:.1, v:.55}});

  refazer('metralhadora', LONGA, K => {
    const G = K.G;
    K.bloco(-4.4, 9.0, 1.1, 4.3, 1.0, 'mil', {chanfro:.3}); K.bloco(-3.6, 8.2, 4.3, 4.75, .7, 'esc', {chanfro:.2});
    K.trilho(1.0, 8.0, 4.5, .55); K.friso(-4.1, 8.7, 2.5, 'mil'); K.friso(-4.1, 8.7, 3.5, 'mil');
    K.bloco(9.0, 16.4, 1.9, 3.9, .85, 'esc', {chanfro:.5});
    for (let u = 9.8; u < 15.8; u += 1.3){ G.forma(u, u + .6, -.98, .98, 2.25, 3.55, (a, v, w) => Math.abs(v) > .78 ? C.fer[a - u < .26 ? 4 : 0] : undefined); G.pintar(u + .65, u + 1.2, -1.1, 1.1, 2.6, 3.2, C.pre[4]); }
    K.cano(16.4, 25.6, .46, 2.95, 'fer'); for (let u = 17.2; u < 25; u += 1.05) K.anel(u, u + .35, .62, 2.95, 'esc');
    K.boca(27.45, 'freio', .46, 2.95, 'pre'); K.massa(24.6, 3.4, 4.7);
    K.janela(-2.8, -.4, 2.75, 3.3, 1.0);
    K.punho('pol', 'textura', 1.15, .62, -3.25); K.gatilho('esc', 1.1);
    /* a fita de balas que sobe da caixa para o lado da arma */
    for (let i = 0; i < 6; i++){ const u = 4.0 + i * .68; G.forma(u, u + .45, .95, 1.55, 1.1, 2.4, (a, v, w) => C.lat[w > 2.1 ? 4 : w > 1.85 ? 3 : 0]); G.forma(u + .45, u + .68, .95, 1.3, 1.4, 1.9, liso('fer', 0)); }
    G.linha([5.9, -1.0, 2.95], [5.9, -1.75, 2.95], .34, liso('cza', 0)); G.linha([5.9, -1.75, 2.95], [5.9, -2.0, 2.95], .44, liso('pre', 0));
    /* a alça de carregar */
    for (const u of [-1.0, 5.0]) G.forma(u, u + .7, -.24, .24, 4.7, 6.35, liso('pre', 0));
    G.linha([-.65, 0, 6.55], [5.35, 0, 6.55], .42, (u, v, w) => C.pol[fra(u / .55) < .25 ? 3 : 0]);
    /* a coronha */
    K.cano(-8.6, -4.4, .55, 2.8, 'fer'); G.linha([-8.6, 0, 3.1], [-14.0, 0, 3.1], .32, liso('esc', 0));
    K.perfil([[-8.4, 2.2], [-8.4, -.2], [-14.0, -.2], [-14.0, 3.4], [-12.8, 3.4], [-11.8, 2.2]], .62, 'pol');
    G.chapa([[-13.0, .5], [-9.4, .5], [-9.4, 1.55], [-13.0, 1.55]], 3, () => 0);
    G.forma(-15.05, -13.95, -.72, .72, -.6, 3.8, (u, v, w) => u < -14.75 && fra(w / .65) < .3 ? undefined : C.bor[u < -14.8 ? 4 : 0]);
    /* o bipé aberto */
    K.bloco(18.4, 19.6, 1.5, 2.6, .7, 'fer');
    for (const s of [-1, 1]){ G.caminho([[19.0, s * .6, 2.0], [19.0, s * 1.9, 1.5], [19.0, s * 2.2, -2.7]], .3, liso('esc', 0)); G.linha([19.0, s * 2.18, -1.0], [19.0, s * 2.2, -1.9], .4, liso('fer', 0)); G.forma(18.5, 19.5, ...[s * 1.75, s * 2.65].sort((a, b) => a - b), -3.45, -2.95, liso('bor', 0)); }
    K.trava(-2.4, 1.75, 1.0); for (const [u, w] of [[-3.8, 1.4], [-2.0, 3.75], [1.0, 1.45], [4.6, 3.75], [7.9, 1.4], [7.9, 3.75]]) K.pino(u, w, 1.0, .3);
    K.bandoleira([-13.2, -.1], [15.0, 2.25], 3.0, 'lon');
    K.uso([[-3.4, 4.0, 3.2, .05], [9.4, 3.6, 3.6, -.05], [-13, 2.8, 1.8, 0]], 'mil');
  }, {corte:5.5, pente:{tipo:'caixa', u:3.4, topo:1.1, comp:4.2, larg:5.0, f:'mil', v:2.0, incl:0}});

  refazer('fuzil_ferrolho', LONGA, K => {
    const G = K.G;
    /* coronha e telha numa peça só de nogueira */
    K.bloco(-4.0, 7.0, 1.2, 3.0, .68, 'noz', {chanfro:.3}); K.bloco(7.0, 17.0, 1.7, 3.0, .62, 'noz', {chanfro:.4});
    K.perfil([[-4.0, 1.2], [-5.4, .8], [-7.2, .15], [-10.4, -.6], [-12.4, -1.0], [-14.0, -1.0], [-14.0, 2.5], [-10.4, 2.65], [-7.0, 2.9], [-4.0, 2.95]], .64, 'noz');
    G.forma(-14.75, -13.95, -.72, .72, -1.2, 2.6, (u, v, w) => C.fer[fra(w / .8) < .15 ? 3 : 0]); for (const w of [-.7, 1.9]) K.pino(-13.65, w, .64, .26, 'lat');
    K.bloco(-3.0, 6.0, 3.0, 3.6, .42, 'esc', {chanfro:.2});
    K.cano(6.0, 28.1, .32, 3.15, 'esc'); K.boca(28.15, 'coroa', .38, 3.15, 'cza');
    for (const u of [8.4, 15.4]) G.forma(u, u + .6, -.78, .78, 1.55, 3.55, (a, v, w) => Math.abs(v) > .55 || w > 3.28 || w < 1.8 ? C.fer[a - u < .26 ? 4 : 0] : undefined);
    K.massa(25.9, 3.4, 4.65); K.alca(4.6, 3.55, 4.3);
    G.linha([1.5, .4, 3.25], [1.5, 1.9, 3.15], .28, liso('cza', 0)); G.linha([1.5, 1.9, 3.15], [1.5, 2.3, 2.8], .48, liso('cza', 2));
    G.linha([-3.3, 0, 3.35], [-4.2, 0, 3.35], .34, liso('fer', 0));
    K.punho('noz', 'dedos', 1.3, .62, -2.1); K.gatilho('fer', 1.25); K.bloco(3.6, 5.8, .3, 1.25, .5, 'esc');
    xadrez(G, 9.6, 14.2, 1.9, 2.65, 'noz');
    for (const [u, w] of [[-2.6, 1.7], [4.6, 1.7]]) K.pino(u, w, .68, .26, 'lat');
    /* a correia de couro presa por baixo */
    K.bandoleira([-12.2, -.5], [16.0, 1.85], 3.2, 'cou');
    G.caminho([[-6.4, .66, 1.75], [-8.8, .66, 1.5], [-10.2, .66, 1.9]], .12, liso('noz', 4));
    K.uso([[-2.2, 3.45, 3.0, .03], [18.0, 3.35, 5.0, 0], [9.2, 2.85, 3.8, 0]]);
  });

  refazer('pistola_sinalizadora', CURTA, K => {
    const G = K.G;
    K.bloco(-1.6, 1.8, 1.1, 3.6, .7, 'esc', {chanfro:.35});
    /* o cano grosso e laranja, para ninguém confundir */
    const lar = (u, v, w) => { const l = mancha3(u * 1.3, v, w, .3); if (l < .035) return C.fer[0]; return w - 2.8 > .7 && Math.abs(v) < .3 ? C.lar[2] : C.lar[mancha3(u, v, w, .7) < .8 ? 0 : 1]; };
    G.torno(1.75, 7.05, 1.14, 1.12, lar, 2.8, 2.3);
    for (const u of [2.5, 6.2]) G.torno(u, u + .35, 1.2, 1.18, liso('lar', 3), 2.8, 2.3);
    G.torno(7.0, 7.6, 1.3, 1.26, metal('fer'), 2.8, 2.3);
    G.tirar(6.9, 7.8, -.72, .72, 2.1, 3.5); G.pintar(6.4, 6.95, -.85, .85, 1.95, 3.65, (u, v, w) => Math.hypot(v, w - 2.8) < .85 ? C.pre[4] : undefined);
    for (let u = 3.4; u < 5.4; u += .5) G.pintar(u, u + .25, .6, 1.4, 2.65, 3.0, C.bra[0]);
    G.caminho([[-1.4, 0, 3.3], [-1.9, 0, 3.9], [-2.25, 0, 4.1]], .32, liso('fer', 0));
    K.massa(6.0, 3.75, 4.35); K.alca(-.9, 3.6, 4.1);
    K.punho('pol', 'dedos', 1.2, .72, -3.0);
    G.caminho([[1.0, 0, .02], [3.15, 0, .02], [3.35, 0, .4], [3.35, 0, 1.75]], .2, liso('fer', 0)); G.caminho([[1.95, 0, 1.15], [1.72, 0, .75], [1.85, 0, .35]], .19, liso('cza', 3));
    G.linha([1.5, -.9, 1.75], [1.5, .9, 1.75], .3, liso('cza', 0));
    for (const [u, w] of [[-.8, 1.55], [.7, 2.9], [1.5, 1.75]]) K.pino(u, w, .7, .24);
    /* o cordão de pulso */
    G.fio([[-2.4, -.3, -2.9], [-2.9, -.5, -3.4], [-3.3, -.4, -4.0], [-2.8, -.2, -4.15], [-2.2, 0, -3.6], [-1.9, 0, -3.0]], C.lar[0]);
    K.uso([[-1.0, 3.3, 2.0, .05]]);
  });

  Object.assign(NOMES_ARMAS, Object.fromEntries(Object.keys(ARMAS_NOVAS).map(k => [k, ARMAS[k].nome])));
})();
