/* COMER, BEBER, TOMAR REMÉDIO E FAZER CURATIVO (pedido do usuário: animações realistas). Serve para você e para os NPCs.
   O item aparece na mão, vai até a boca (a mão é calculada para chegar lá de verdade) e é gasto aos poucos:
   - morder: três mordidas, cada uma seguida de mastigação, e o alimento vai diminuindo;
   - colher: a lata numa mão e a colher na outra, quatro colheradas;
   - garrafa e lata: leva à boca, a cabeça vai para trás, a vasilha vira cada vez mais, os goles, e limpa a boca;
   - comprimido: põe na boca e engole;  curativo: enrola a faixa no antebraço.
   Você só ganha o efeito quando termina; atacar, apanhar ou ser agarrado interrompe e nada é gasto.
   Carregado depois de inercia.js. */
const Consumo = (() => {
  const UM = [0, 0, 0, 1];
  const preso = (v, a, b) => Math.max(a, Math.min(b, v));
  const suave = x => { const t = preso(x, 0, 1); return t * t * (3 - 2 * t); };
  const mais = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], tira = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const vez = (a, k) => [a[0] * k, a[1] * k, a[2] * k], meio = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  const unit = a => vez(a, 1 / (Math.hypot(...a) || 1));
  const mul = (p, o) => [p[3]*o[0] + p[0]*o[3] + p[1]*o[2] - p[2]*o[1], p[3]*o[1] - p[0]*o[2] + p[1]*o[3] + p[2]*o[0],
                         p[3]*o[2] + p[0]*o[1] - p[1]*o[0] + p[2]*o[3], p[3]*o[3] - p[0]*o[0] - p[1]*o[1] - p[2]*o[2]];
  const eixo = (n, t) => { const r = [0, 0, 0, Math.cos(t / 2)]; r[n] = Math.sin(t / 2); return r; };
  /* de pé (eixo Y) até a direção pedida */
  function deitar(dir){
    const d = unit(dir), c = preso(d[1], -1, 1), a = Math.acos(c), k = unit([d[2], 0, -d[0]]);
    if (a < 1e-4) return UM;
    return [k[0] * Math.sin(a / 2), k[1] * Math.sin(a / 2), k[2] * Math.sin(a / 2), Math.cos(a / 2)];
  }
  /* um sobe-e-desce: sobe de a até b, fica até c, volta até d */
  const ida = (t, a, b, c, d) => suave((t - a) / (b - a)) * (1 - suave((t - c) / (d - c)));

  const JEITOS = {
    morder:{dura:3.7, mordidas:[.9, 1.8, 2.7], nome:'comendo'},
    colher:{dura:4.5, mordidas:[1.0, 1.9, 2.8, 3.65], nome:'comendo'},
    garrafa:{dura:3.5, nome:'bebendo'},
    lata:{dura:3.0, nome:'bebendo'},
    comprimido:{dura:2.2, nome:'tomando o remédio'},
    curativo:{dura:4.2, nome:'fazendo o curativo'},
  };
  const DE = {garrafa:['agua', 'cafe', 'cha', 'leite', 'suco'], lata:['refri', 'energetico'], colher:['lata', 'sardinha', 'milho', 'doce'], comprimido:['remedio'], curativo:['bandagem', 'kit']};
  function jeitoDe(tipo, d){
    for (const [j, l] of Object.entries(DE)) if (l.includes(tipo)) return j;
    if (d?.comida) return (d.usa?.sede || 0) > (d.usa?.fome || 0) && (d.usa?.sede || 0) >= 20 ? 'garrafa' : 'morder';
    return d?.usa || d?.tratamento ? 'comprimido' : null;
  }
  const alturas = new Map();
  function alturaDe(tipo){
    if (!alturas.has(tipo)){
      let h = .12;
      try {
        if (typeof ComidaVoxel === 'object' && ComidaVoxel.tem(tipo)){ const m = ComidaVoxel.quads(tipo).medida; if (m) h = m[2] / 100; }
        else if (typeof Itens === 'object' && Itens.FORMAS?.[tipo]) h = Math.max(...Itens.FORMAS[tipo].map(c => c[1] + c[4]));
      } catch (erro){ console.error(erro); }
      alturas.set(tipo, preso(h, .02, .34));
    }
    return alturas.get(tipo);
  }

  /* ---------------------------------------------------------------- o que acontece em cada instante.
     Devolve números de 0 a 1; a posição das mãos é montada a partir deles, em 3ª e em 1ª pessoa */
  function instante(jeito, t){
    const J = JEITOS[jeito], peso = suave(t / .34) * (1 - suave((t - J.dura + .38) / .36));
    const r = {peso, boca:0, mastiga:0, vira:0, gole:0, cabecaAtras:0, resta:1, limpa:0, mergulha:0, volta:0, colherCheia:false};
    if (jeito === 'morder'){
      J.mordidas.forEach((m, i) => {
        r.boca = Math.max(r.boca, ida(t, m - .36, m - .04, m + .1, m + .4));
        r.mastiga = Math.max(r.mastiga, ida(t, m + .16, m + .3, m + .62, m + .78));
        if (t >= m + .05) r.resta = [.72, .45, 0][i];
        r.gole = Math.max(r.gole, ida(t, m - .05, m + .02, m + .08, m + .16));                      /* o arranco da mordida */
      });
    } else if (jeito === 'colher'){
      J.mordidas.forEach(m => {
        r.mergulha = Math.max(r.mergulha, ida(t, m - .62, m - .46, m - .36, m - .22));
        r.boca = Math.max(r.boca, ida(t, m - .3, m - .02, m + .08, m + .28));
        r.mastiga = Math.max(r.mastiga, ida(t, m + .1, m + .22, m + .42, m + .56));
        if (t > m - .45 && t < m + .05) r.colherCheia = true;
      });
    } else if (jeito === 'garrafa' || jeito === 'lata'){
      const ate = J.dura - 1.05;
      r.boca = ida(t, .38, .82, ate, ate + .36);
      r.vira = suave((t - .74) / .3) * (.35 + .65 * suave((t - .9) / (ate - .9))) * (1 - suave((t - ate + .08) / .2));
      r.cabecaAtras = r.vira;
      if (t > .95 && t < ate) r.gole = Math.max(0, Math.sin((t - .95) * 15.5)) ** 2;
      r.limpa = ida(t, ate + .34, ate + .55, ate + .68, ate + .88);
    } else if (jeito === 'comprimido'){
      r.boca = ida(t, .35, .72, .86, 1.15);
      r.cabecaAtras = ida(t, .9, 1.14, 1.35, 1.65) * .75;
      r.gole = ida(t, 1.2, 1.3, 1.36, 1.5);
      r.resta = t > .82 ? 0 : 1;
    } else if (jeito === 'curativo'){
      r.volta = preso((t - .6) / (J.dura - 1.25), 0, 1);
    }
    return r;
  }

  /* ---------------------------------------------------------------- o corpo, em 3ª pessoa e nos NPCs
     base = a pose que a pessoa já fazia (de pé, sentada, agachada). Só tronco, cabeça e braços mudam.
     Devolve {rot, item:{base, eixo, escala} | null, colher:{de, ate, cheia} | null, faixa} nas medidas do esqueleto */
  function pose(base, jeito, t, altura = .12){
    const K = instante(jeito, t), H = altura;
    const mastiga = K.mastiga * Math.sin(t * 21), engole = K.gole;
    const cima = {...base};
    const soma = (n, q) => { cima[n] = mul(base[n] || UM, q); };
    soma('torax', mul(eixo(0, .05 * K.boca - .1 * K.cabecaAtras + (jeito === 'curativo' ? .12 : 0) - .02 * engole), eixo(1, jeito === 'curativo' ? -.14 : 0)));
    soma('cabeca', mul(eixo(1, .05 * Math.sin(t * 10.5) * K.mastiga),
      eixo(0, .13 * K.boca * (1 - K.cabecaAtras) - .46 * K.cabecaAtras + .045 * mastiga + .07 * K.mergulha * 1.6 + (jeito === 'curativo' ? .42 : 0) + (jeito === 'garrafa' || jeito === 'lata' ? -.05 : .1) * engole)));
    const rot = {...cima};
    const s = Animacao.esqueleto(rot);
    const boca = mais(s.pos.cabeca, girar(s.G.cabeca, Animacao.pontoDaPeca('cabeca', [7, -.5, 5.1])));
    const centroDaMao = l => Animacao.pontoDaPeca('mao_' + l, ESTRUTURA['mao_' + l].tam.map(v => v / 2));
    const braco = (l, alvo, maoQ, cotovelo) => Object.assign(rot, Animacao.braco(l, s.pos['braco_' + l], Animacao.punhoPara(alvo, maoQ, centroDaMao(l)), cotovelo, maoQ, s.G.torax));
    const peito = [-.12, s.pos.braco_d[1] - .2, .27];
    let item = null, colher = null, faixa = 0;
    if (jeito === 'morder'){
      /* o alimento de pé na mão; na mordida o topo dele chega à boca */
      const naBoca = [boca[0] - .015, boca[1] - H * .62 * K.resta, boca[2] + .055 + .03 * (1 - K.resta)];
      const pe = meio([peito[0] + .04, peito[1] - H * .4, peito[2]], naBoca, K.boca), eixo_ = unit([.1 * (1 - K.boca), 1, -.42 * K.boca]);
      braco('d', mais(pe, [-.055, H * .34 * Math.max(.35, K.resta), 0]), eixo(0, -1.35 - .55 * K.boca), [-1, -.9, -.25]);
      item = K.resta > .02 ? {base:pe, eixo:eixo_, escala:.35 + .65 * K.resta} : null;
      /* a outra mão apoia por baixo */
      braco('e', mais(meio([.16, peito[1] - .1, peito[2] - .04], [.07, boca[1] - .2, boca[2] + .04], K.boca * .55), [0, 0, 0]), eixo(0, -1.2), [1, -1, -.2]);
    } else if (jeito === 'colher'){
      const lataPe = [.07, peito[1] - .07, .28], topo = [lataPe[0], lataPe[1] + H, lataPe[2]];
      braco('e', [lataPe[0] + .075, lataPe[1] + H * .45, lataPe[2]], eixo(0, -1.35), [1, -.9, -.2]);
      const espera = [-.11, topo[1] + .09, .27], dentro = [topo[0] - .03, topo[1] + .035 + Math.sin(t * 19) * .012 * K.mergulha, topo[2]];
      const naBoca = [boca[0] - .075, boca[1] - .035, boca[2] + .055];
      const mao = meio(meio(espera, dentro, K.mergulha), naBoca, K.boca);
      braco('d', mao, eixo(0, -1.5 - .55 * K.boca), [-1, -.9, -.2]);
      const ponta = meio([mao[0] + .075, mao[1] - .055, mao[2] + .01], [boca[0], boca[1] - .004, boca[2] + .006], K.boca);
      item = {base:lataPe, eixo:[0, 1, 0], escala:1};
      colher = {de:mao, ate:ponta, cheia:K.colherCheia};
    } else if (jeito === 'garrafa' || jeito === 'lata'){
      /* parada: de pé no peito. Bebendo: o bico na boca e o fundo subindo, cada vez mais */
      const angulo = .08 + .72 * K.vira, naBocaEixo = [0, -Math.sin(angulo), -Math.cos(angulo)];
      const eixo_ = unit(meio([0, 1, .04], naBocaEixo, suave(K.boca * 1.15 - .1)));
      const topoParado = [peito[0] + .02, peito[1] + H * .55, peito[2]], topo = meio(topoParado, [boca[0], boca[1] - .01, boca[2] + .014], K.boca);
      const pe = tira(topo, vez(eixo_, H));
      const pega = mais(mais(pe, vez(eixo_, H * .42)), [-.06, 0, 0]);
      braco('d', pega, eixo(0, -1.4 - .75 * K.boca), [-1, -.8, -.15]);
      item = {base:pe, eixo:eixo_, escala:1};
      if (K.limpa > .01){
        /* o dorso da mão esquerda passa na boca */
        const vai = preso((t - (JEITOS[jeito].dura - .55)) / .22, 0, 1);
        braco('e', meio([.17, peito[1] - .18, .18], [boca[0] + .09 - .15 * vai, boca[1] - .015, boca[2] + .03], K.limpa), eixo(0, -2.0), [1, -.8, -.2]);
      }
    } else if (jeito === 'comprimido'){
      const naBoca = [boca[0] - .045, boca[1] - .02, boca[2] + .045], mao = meio(peito, naBoca, K.boca);
      braco('d', mao, eixo(0, -1.4 - .8 * K.boca), [-1, -.9, -.2]);
      item = K.resta ? {base:[mao[0] + .04, mao[1] + .015, mao[2] + .012], eixo:[0, 1, 0], escala:.3} : null;
    } else if (jeito === 'curativo'){
      /* o antebraço esquerdo atravessado na frente; a mão direita dá voltas nele soltando a faixa */
      const cot = s.pos.braco_e[1] - .2;
      braco('e', [-.05, cot + .05, .31], mul(eixo(1, -.7), eixo(0, -1.5)), [1, -.6, .1]);
      const anda = K.volta, centro = [.13 - .17 * anda, cot + .03 + .015 * anda, .27 + .045 * anda];
      const g = anda * Math.PI * 7, raio = .1 * (anda > 0 && anda < 1 ? 1 : .8);
      braco('d', [centro[0] - .02, centro[1] + Math.cos(g) * raio, centro[2] + Math.sin(g) * raio], eixo(0, -1.45), [-1, -.8, -.2]);
      item = {base:[centro[0] - .035, centro[1] + Math.cos(g) * raio - .02, centro[2] + Math.sin(g) * raio], eixo:[1, .1, 0], escala:.55};
      faixa = anda;
    }
    const saida = {...base};
    for (const n of ['torax', 'cabeca', 'braco_d', 'antebraco_d', 'mao_d', 'braco_e', 'antebraco_e', 'mao_e']){
      if (!rot[n]) continue;
      if ((jeito === 'garrafa' || jeito === 'lata') && /_e$/.test(n) && K.limpa <= .01) continue;   /* a mão esquerda só entra para limpar a boca */
      if (jeito === 'comprimido' && /_e$/.test(n)) continue;
      saida[n] = Animacao.misturar({[n]:base[n] || UM}, {[n]:rot[n]}, /_e$/.test(n) && (jeito === 'garrafa' || jeito === 'lata') ? K.peso * suave(K.limpa * 3) : K.peso)[n];
    }
    /* o item e a colher vão junto da mão como ela está de fato neste quadro (e não só onde ela vai chegar) */
    const ondeEsta = (r, l) => { const e = Animacao.esqueleto(r); return mais(e.pos['mao_' + l], girar(e.G['mao_' + l], centroDaMao(l))); };
    const arrasto = l => tira(ondeEsta(saida, l), ondeEsta(rot, l));
    if (item){ const d_ = arrasto(jeito === 'colher' ? 'e' : 'd'); item = {...item, base:mais(item.base, d_)}; }
    if (colher){ const d_ = arrasto('d'); colher = {...colher, de:mais(colher.de, d_), ate:mais(colher.ate, d_)}; }
    if (K.peso < .12){ item = null; colher = null; }
    return {rot:saida, item, colher, faixa, boca, K};
  }

  /* ---------------------------------------------------------------- pelos seus olhos, em 1ª pessoa
     No espaço da visão: x negativo = direita, y para cima, z para a frente. Devolve onde vão a mão direita, a esquerda e o item */
  function deDentro(jeito, t, altura = .12){
    const K = instante(jeito, t), H = Math.min(altura, .24), entra = K.peso;
    const BOCA = [0, -.062, .25], FORA_D = [-.3, -.42, .3], FORA_E = [.3, -.42, .3];
    let d = FORA_D, e = FORA_E, item = null, colher = null;
    if (jeito === 'morder'){
      const pe = meio([-.06, -.1 - H * .45, .35], [BOCA[0] - .004, -.075 - H * .5 * K.resta, .27], K.boca);
      d = meio(FORA_D, mais(pe, [-.06, H * .25, -.005]), entra);
      e = meio(FORA_E, [.13, -.17 + .05 * K.boca, .31], entra * (.4 + .6 * K.boca));
      item = K.resta > .02 ? {base:pe, eixo:unit([.08, 1, -.45 * K.boca]), escala:(.35 + .65 * K.resta) * .85} : null;
    } else if (jeito === 'colher'){
      const lata = [.05, -.14, .34];
      e = meio(FORA_E, [lata[0] + .075, lata[1] + H * .4, lata[2]], entra);
      const mao = meio(meio([-.1, -.06, .32], [lata[0] - .03, lata[1] + H + .04, lata[2] - .005], K.mergulha), [-.078, -.088, .27], K.boca);
      d = meio(FORA_D, mao, entra);
      item = {base:lata, eixo:[0, 1, 0], escala:.85};
      colher = {de:d, ate:meio([d[0] + .075, d[1] - .05, d[2]], BOCA, K.boca), cheia:K.colherCheia};
    } else if (jeito === 'garrafa' || jeito === 'lata'){
      const angulo = .1 + .62 * K.vira, eixo_ = unit(meio([0, 1, .05], [0, -Math.sin(angulo), -Math.cos(angulo)], suave(K.boca * 1.15 - .1)));
      const topo = meio([-.07, -.14 + H * .55, .35], [BOCA[0], BOCA[1] - .004, BOCA[2]], K.boca), pe = tira(topo, vez(eixo_, H * .85));
      d = meio(FORA_D, mais(mais(pe, vez(eixo_, H * .36)), [-.062, 0, 0]), entra);
      e = K.limpa > .01 ? meio(FORA_E, [.09 - .15 * preso((t - (JEITOS[jeito].dura - .55)) / .22, 0, 1), -.085, .25], K.limpa) : FORA_E;
      item = {base:pe, eixo:eixo_, escala:.68};
    } else if (jeito === 'comprimido'){
      const mao = meio([-.09, -.11, .33], [-.048, -.075, .25], K.boca);
      d = meio(FORA_D, mao, entra);
      item = K.resta ? {base:[mao[0] + .042, mao[1] + .012, mao[2]], eixo:[0, 1, 0], escala:.3} : null;
    } else if (jeito === 'curativo'){
      e = meio(FORA_E, [-.02, -.105, .36], entra);
      const g = K.volta * Math.PI * 7, centro = [.07 - .12 * K.volta, -.112, .36];
      d = meio(FORA_D, [centro[0] - .03, centro[1] + Math.cos(g) * .085, centro[2] + Math.sin(g) * .07], entra);
      item = {base:[d[0] + .035, d[1] - .02, d[2]], eixo:[1, .1, 0], escala:.55};
    }
    if (entra < .55){ item = null; colher = null; }
    return {d, e, item, colher, K};
  }

  /* ---------------------------------------------------------------- você */
  let atual = null;
  const ferramentas = () => typeof NPCCena === 'object' && NPCCena ? NPCCena.ferramentas() : null;
  const ativo = () => !!atual;
  function comecar({tipo, jeito, nome, fim}){
    const F = ferramentas(); if (!F || atual || !JEITOS[jeito]) return false;
    const m = F.mundo(), j = m.jog, e = typeof Cena === 'object' ? Cena.estado?.() : null;
    if (j.morto || j.agarrado || j.levantando > 0 || e && e.modo !== 'chao'){ F.api.aviso('Agora não dá', 1.2); return false; }
    atual = {tipo, jeito, nome, fim, t:0, vida:j.vida, tocados:0};
    Cena.limitar?.('comendo', 1.25);
    F.api.aviso((JEITOS[jeito].nome[0].toUpperCase() + JEITOS[jeito].nome.slice(1)) + (nome ? ': ' + nome : '') + '…', 1.6);
    return true;
  }
  function largar(motivo){
    if (!atual) return;
    atual = null; Cena.limitar?.('comendo', null);
    if (motivo) ferramentas()?.api.aviso(motivo, 1.8);
  }
  function passo(dt){
    if (!atual) return;
    const F = ferramentas(); if (!F) return largar();
    const j = F.mundo().jog, e = typeof Cena === 'object' ? Cena.estado?.() : null;
    if (j.morto) return largar();
    if (j.agarrado || j.vida < atual.vida - .6 || j.levantando > 0) return largar('Você parou no meio: nada foi gasto');
    if (e && !['chao', 'ar'].includes(e.modo)) return largar('Parou: precisa das mãos');
    atual.vida = Math.max(atual.vida, j.vida);
    const antes = atual.t, J = JEITOS[atual.jeito]; atual.t += dt;
    /* o som de cada mordida ou gole */
    const marcas = J.mordidas || (atual.jeito === 'garrafa' || atual.jeito === 'lata' ? [1.1, 1.5, 1.9] : atual.jeito === 'comprimido' ? [1.25] : [.9, 1.9, 2.9]);
    for (const q of marcas) if (antes < q && atual.t >= q) F.api.tocar('material', [F.api.jog.x, 1.3, F.api.jog.z], 'nenhum');
    if (atual.t >= J.dura){ const fim = atual.fim; atual = null; Cena.limitar?.('comendo', null); fim?.(); }
  }
  const poseDoJogador = base => atual ? {...pose(base, atual.jeito, atual.t, alturaDe(atual.tipo)), tipo:atual.tipo} : null;
  const primeira = () => atual ? {...deDentro(atual.jeito, atual.t, alturaDe(atual.tipo)), tipo:atual.tipo} : null;

  if (typeof NPCCena === 'object' && NPCCena) NPCCena.gancho.extras.push({passo, zerar(){ if (atual){ atual = null; Cena.limitar?.('comendo', null); } }});
  return {JEITOS, jeitoDe, alturaDe, instante, pose, deDentro, deitar, comecar, largar, ativo, passo, poseDoJogador, primeira, atual:() => atual};
})();
