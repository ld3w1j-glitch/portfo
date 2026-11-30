/* CASAS DO BAIRRO: as casas procedurais (construcoes.js) povoando o mapa do bairro. São de dois jeitos:
   ABERTAS: com cômodos, móveis, portas e janelas que abrem. Poucas, porque pesam.
   FECHADAS: só a casca, com porta e janelas vedadas. Não se entra. Cada modelo é montado uma vez só e repetido pelo
   bairro, e na colisão é uma caixa só: por isso quase não pesam.
   Primeiro troca cada casa antiga pela nova, no mesmo lote; depois ocupa os terrenos vagos de frente para a rua.
   São casas inventadas: nenhuma copia casa de verdade.
   Endereço com &casas=antigas volta ao bairro de antes. Os números são provisórios.
   Carregado depois de fortes-planta.js e torretas-planta.js e antes de cena.js. */
const BairroCasas = (() => {
  const nada = {ativa:false, edificios:[], fechadas:[], areas:[], troca:() => false, cobre:() => false, edificioEm:() => null, ocupaEm:() => null, desenhar(){}};
  const B_ = typeof MapaBairro === 'object' && MapaBairro.ativo ? MapaBairro : null;
  if (!B_ || typeof Construcoes !== 'object' || !B_.paraCena || /(\?|&)casas=antigas\b/.test(location.search)) return nada;
  const N = {abertas:14, fechadas:48, chanceDeAbrir:.32, recuos:[1.5, 3.5, 6], entreCasas:1.5, folga:.45, perto:24, longe:36, some:90, porQuadro:3};
  const MEIO = B_.MEIO, QUARTO = Math.PI / 2, BEIRA = .15;       /* BEIRA: o que está mais para dentro que isto é interior */
  const sorte = (x, z, k = 0) => { let h = (Math.round(x * 7) * 73856093 ^ Math.round(z * 7) * 19349663 ^ k * 83492791) >>> 0; h ^= h >>> 13; h = Math.imul(h, 1274126177) >>> 0; return ((h ^ h >>> 16) >>> 0) / 4294967296; };
  const outros = [typeof FortesPlanta === 'object' ? FortesPlanta : null, typeof TorretasPlanta === 'object' ? TorretasPlanta : null].filter(Boolean);
  const ocupadoPorOutro = (x, z, folga) => outros.some(p => p.dentro?.(x, z, folga));

  /* as ruas, já na cena */
  const trechos = [];
  for (const r of Mundo.m.ruas) for (let i = 0; i + 1 < r.pts.length; i++){
    const a = B_.paraCena(...r.pts[i]), b = B_.paraCena(...r.pts[i + 1]);
    if (Math.max(Math.abs((a[0] + b[0]) / 2), Math.abs((a[1] + b[1]) / 2)) < MEIO + 30) trechos.push({a, b, meia:(r.largura || 4) / 2});
  }
  const ateOTrecho = (x, z, t) => { const dx = t.b[0] - t.a[0], dz = t.b[1] - t.a[1], q = dx * dx + dz * dz || 1, u = Math.max(0, Math.min(1, ((x - t.a[0]) * dx + (z - t.a[1]) * dz) / q)); return Math.hypot(x - t.a[0] - dx * u, z - t.a[1] - dz * u); };

  const retDe = (x, z, hx, hz) => ({x0:x - hx, x1:x + hx, z0:z - hz, z1:z + hz});
  const cruza = (p, q, f) => p.x0 < q.x1 + f && p.x1 > q.x0 - f && p.z0 < q.z1 + f && p.z1 > q.z0 - f;
  /* o que já está no mapa e não sai: muros, portões, carros, postes e as casas antigas que ficaram */
  const FIXOS = ['muro', 'garagem', 'carro', 'poste', 'barricada'];
  const retDoObjeto = o => {
    const casa = o.cat === 'casa' ? Casas.PLANTAS[o.planta] : null, w = casa ? casa.w : o.id === 'poste' ? .3 : o.w || 1, d = casa ? casa.d : o.id === 'muro' || o.id === 'garagem' ? .3 : o.id === 'poste' ? .3 : o.d || 1;
    const c = Math.abs(Math.cos(o.rot || 0)), s = Math.abs(Math.sin(o.rot || 0));
    return retDe(o.x, o.z, (w * c + d * s) / 2, (w * s + d * c) / 2);
  };

  const rets = [], trocadas = new Set();
  function cabe(q, ignora){
    if (q.x0 < -MEIO + 1.2 || q.x1 > MEIO - 1.2 || q.z0 < -MEIO + 1.2 || q.z1 > MEIO - 1.2) return false;
    const mx = (q.x0 + q.x1) / 2, mz = (q.z0 + q.z1) / 2, meia = Math.max(q.x1 - q.x0, q.z1 - q.z0) / 2;
    if (ocupadoPorOutro(mx, mz, meia + 1.2)) return false;
    if (rets.some(o => cruza(q, o, N.entreCasas))) return false;
    for (const o of B_.objetos) if (o !== ignora && (o.cat === 'casa' && !trocadas.has(o) || FIXOS.includes(o.id)) && Math.abs(o.x - mx) < 14 && Math.abs(o.z - mz) < 14 && cruza(q, retDoObjeto(o), N.folga)) return false;
    /* nem em cima da rua, nem na água */
    const perto = trechos.filter(t => ateOTrecho(mx, mz, t) < meia * 1.5 + t.meia + 1);
    const nx = Math.ceil((q.x1 - q.x0) / .8), nz = Math.ceil((q.z1 - q.z0) / .8);
    for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++){
      const x = q.x0 + (q.x1 - q.x0) * i / nx, z = q.z0 + (q.z1 - q.z0) * j / nz;
      if (B_.agua?.(x, z) || perto.some(t => ateOTrecho(x, z, t) < t.meia + .5)) return false;
    }
    return true;
  }

  const porDentro = (r, x0, x1, z0, z1, camada) => camada !== 'teto' && x0 > r.x0 + BEIRA && x1 < r.x1 - BEIRA && z0 > r.z0 + BEIRA && z1 < r.z1 - BEIRA;
  const miudo = (x0, x1, y0, y1, z0, z1) => Math.max(x1 - x0, y1 - y0, z1 - z0) < .45;

  /* ---------------------------------------------------------------- os modelos das casas fechadas */
  /* [tipo, largura, fundo, estilo, como foi vedada] */
  const MODELOS = [
    ['casa', 6.4, 5.4, 'reboco_creme', 'veneziana'], ['casa', 6.4, 5.4, 'tijolo', 'tabuas'], ['casa', 6.8, 5.6, 'reboco_azul', 'grade'], ['casa', 6.8, 5.6, 'madeira', 'tabuas'],
    ['casa', 7.4, 6, 'reboco_ocre', 'veneziana'], ['casa', 7.4, 6, 'bloco', 'tijolo'], ['casa', 8.4, 6.6, 'tijolo', 'grade'], ['casa', 8.4, 6.6, 'chapa', 'tabuas'],
    ['sobrado', 7, 6.2, 'reboco_creme', 'grade'], ['sobrado', 7.8, 6.8, 'reboco_azul', 'tabuas'], ['predio', 8.6, 6.6, 'bloco', 'tijolo'], ['oficina', 7.2, 5.6, 'conteiner', 'grade'],
    ['casa', 5.6, 5, 'reboco_ocre', 'grade'], ['casa', 5.6, 5, 'reboco_creme', 'tijolo'],
  ];
  /* a porta e as janelas vedadas, pintadas no lugar dos vãos. fora = distância para fora do meio da parede */
  function vedar(B, jeito, blocos){
    for (const v of B.vaos){
      if (!v.externo) continue;
      const porta = v.tipo === 'porta', E = (v.esp || .18) / 2, y = v.y || 0, ya = y + (porta ? .022 : v.sill), yb = y + (porta ? 2.2 : v.sill + v.h), a = v.c - v.l / 2, b = v.c + v.l / 2, camada = y > 1 ? 'cima' : 'base';
      const sinal = v.eixo === 'x' ? v.nz || -1 : v.nx || -1;
      const p = (u0, u1, y0, y1, f0, f1, cor) => { const l0 = v.linha + sinal * f0, l1 = v.linha + sinal * f1, m0 = Math.min(l0, l1), m1 = Math.max(l0, l1); blocos.push(v.eixo === 'x' ? [u0, u1, y0, y1, m0, m1, cor, camada] : [m0, m1, y0, y1, u0, u1, cor, camada]); };
      const alto = yb - ya;
      if (porta){
        const folha = {veneziana:'#6A472C', tabuas:'#5E442F', grade:'#4C3626', tijolo:'#4D5661'}[jeito];
        p(a, b, ya, yb, -.05, .02, folha);
        for (const [h0, h1] of [[.14, .44], [.54, .84]]) p(a + .12, b - .12, ya + alto * h0, ya + alto * h1, .02, .034, jeito === 'tijolo' ? '#5B6570' : '#7A5430');
        p(b - .2, b - .12, ya + 1.0, ya + 1.1, .034, .07, '#C9A23A');
        if (jeito === 'tabuas') for (const [i, h] of [.4, 1.05, 1.68].entries()) p(a - .1 + i * .02, b + .1 - i * .03, ya + h, ya + h + .17, E + .075 + i * .004, E + .105 + i * .004, ['#9A6F44', '#86603A', '#AA7E50'][i]);
        if (jeito === 'grade'){ for (let u = a + .06; u < b - .04; u += .17) p(u, u + .028, ya + .04, yb - .06, E + .075, E + .095, '#2B2D31'); for (const h of [.3, 1.15, 1.9]) p(a, b, ya + h, ya + h + .045, E + .096, E + .11, '#2B2D31'); p((a + b) / 2 - .06, (a + b) / 2 + .06, ya + .98, ya + 1.12, E + .111, E + .14, '#9AA0A8'); }
        if (jeito === 'tijolo'){ for (const h of [.5, 1.5]) p(a + .04, b - .04, ya + h, ya + h + .08, .034, .062, '#2B2D31'); p(a + .1, a + .22, ya + 1.0, ya + 1.14, .062, .1, '#C9A23A'); }
        continue;
      }
      if (jeito === 'tijolo'){
        p(a, b, ya, yb, -.05, E - .03, '#9B5440');
        for (let h = ya + .1, i = 0; h < yb - .04; h += .12, i++){ p(a + .005, b - .005, h, h + .016, E - .03, E - .022, '#C0AFA0'); for (let u = a + .1 + (i % 2) * .13; u < b - .05; u += .28) p(u, u + .016, h - .104, h, E - .03, E - .024, '#C0AFA0'); }
      } else if (jeito === 'veneziana'){
        const m = (a + b) / 2;
        for (const [q0, q1] of [[a, m - .012], [m + .012, b]]){ p(q0, q1, ya, yb, -.03, .02, '#5E442F'); for (let h = ya + .08; h < yb - .08; h += .12) p(q0 + .05, q1 - .05, h, h + .055, .02, .045, '#8A6136'); }
      } else {
        p(a, b, ya, yb, -.04, 0, jeito === 'tabuas' ? '#17181B' : '#47565E');
        p((a + b) / 2 - .025, (a + b) / 2 + .025, ya, yb, 0, .035, '#D6D0BE'); p(a, b, ya + alto * .5 - .02, ya + alto * .5 + .02, .001, .03, '#D6D0BE');
        if (jeito === 'tabuas') for (let i = 0; i < 3; i++){ const h = ya + alto * (i + .18) / 3; p(a - .12 + i * .035, b + .12 - (i % 2) * .06, h, h + Math.min(.16, alto / 3.6), E + .075 + i * .004, E + .1 + i * .004, ['#9A6F44', '#86603A', '#AA7E50'][i]); }
      }
    }
  }
  /* o modelo no lugar de origem: os blocos de fora (a casca e o telhado) mais a vedação */
  const modelos = new Map();
  function modelo(i){
    if (!modelos.has(i)){
      const [tipo, w, d, estilo, jeito] = MODELOS[i], B = Construcoes.gerar(tipo, {semente:101 + i * 37, w, d, estilo});
      let m = null;
      if (B){
        const r = {x0:-B.w / 2, x1:B.w / 2, z0:-B.d / 2, z1:B.d / 2};
        const blocos = B.blocos.filter(([x0, x1, , , z0, z1, , c]) => !porDentro(r, x0, x1, z0, z1, c));
        vedar(B, jeito, blocos);
        m = {i, w:B.w, d:B.d, blocos, alto:B.andares === 2 ? Construcoes.PISO2 + 2.4 : Construcoes.ALT, jeito, tipo};
      }
      modelos.set(i, m);
    }
    return modelos.get(i);
  }

  /* quarto = quantos quartos de volta tem o rumo do lote. A porta da casa antiga olha para +z; a da nova, para -z */
  const voltaDe = quarto => ((quarto + 2) % 4 + 4) % 4;
  const edificios = [], fechadas = [];
  const medidas = (m, x, z, k) => retDe(x, z, (k % 2 ? m.d : m.w) / 2, (k % 2 ? m.w : m.d) / 2);
  function abrir(tipo, x, z, quarto, semente, largura, fundo, ignora){
    const casa = Construcoes.gerar(tipo, {semente, ...(largura ? {maxW:largura, maxD:fundo} : {})}); if (!casa) return false;
    const k = voltaDe(quarto), q = medidas(casa, x, z, k);
    if (!cabe(q, ignora)) return false;
    const W = Construcoes.colocar(casa, x, z, k);
    W.id = 'casa:' + edificios.length; W.doBairro = true;
    edificios.push(W); rets.push(q); return true;
  }
  /* tenta os modelos a partir de um sorteado, até um caber. onde(m) = o centro para aquele modelo */
  function fechar(onde, quarto, a, ignora){
    const k = voltaDe(quarto), comeco = Math.floor(a * MODELOS.length);
    for (let t = 0; t < MODELOS.length; t++){
      const m = modelo((comeco + t * 5) % MODELOS.length); if (!m) continue;
      const [x, z] = onde(m), q = medidas(m, x, z, k);
      if (!cabe(q, ignora)) continue;
      fechadas.push({m, x, z, k, ...q, alto:m.alto}); rets.push(q); return true;
    }
    return false;
  }

  /* 1) as casas antigas, no mesmo lote */
  for (const o of B_.objetos){
    if (o.cat !== 'casa') continue;
    const P = Casas.PLANTAS[o.planta]; if (!P || ocupadoPorOutro(o.x, o.z, Math.hypot(P.w, P.d) / 2)) continue;
    const a = sorte(o.x, o.z, 1), q0 = Math.round(o.rot / QUARTO);
    const tipo = o.id === 'sobrado' ? 'sobrado' : o.id === 'comercio' ? 'oficina' : o.id === 'obra' || o.velha && a < .55 ? 'abandonada' : 'casa';
    trocadas.add(o);
    const aberta = sorte(o.x, o.z, 5) < N.chanceDeAbrir + .15 && edificios.length < N.abertas && abrir(tipo, o.x, o.z, q0, 1 + Math.floor(sorte(o.x, o.z, 2) * 99991), P.w + .6, P.d + .6, o);
    if (!aberta && !fechar(() => [o.x, o.z], q0, sorte(o.x, o.z, 6), o)) trocadas.delete(o);
  }

  /* 2) os terrenos vagos, de frente para as ruas, dos mais perto do começo para os mais longe */
  const vagas = [];
  for (const t of trechos){
    const dx = t.b[0] - t.a[0], dz = t.b[1] - t.a[1], comp = Math.hypot(dx, dz); if (comp < 1) continue;
    const rumo = Math.atan2(dx, dz); if (Math.abs(Math.sin(2 * rumo)) > .9) continue;                     /* a casa é reta no mapa; rua muito na diagonal fica de fora */
    const aoLongoDeZ = Math.abs(dz) >= Math.abs(dx);
    for (let u = 1.5; u < comp; u += 2.2) for (const lado of [-1, 1]) vagas.push({x:t.a[0] + dx * u / comp, z:t.a[1] + dz * u / comp, aoLongoDeZ, lado, meia:t.meia});
  }
  vagas.sort((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z));
  const MISTURA = [['casa', .56], ['abandonada', .3], ['sobrado', .07], ['cozinha', .04], ['alojamento', .03]];
  const sorteiaTipo = a => { let s = 0; for (const [id, p] of MISTURA){ s += p; if (a < s) return id; } return 'casa'; };
  for (const recuo of N.recuos) for (const v of vagas){
    const podeAbrir = edificios.length < N.abertas, podeFechar = fechadas.length < N.fechadas;
    if (!podeAbrir && !podeFechar) break;
    /* a frente da casa olha para a rua */
    const centro = d => { const afasta = v.meia + recuo + d / 2; return [v.x + (v.aoLongoDeZ ? v.lado * afasta : 0), v.z + (v.aoLongoDeZ ? 0 : v.lado * afasta)]; };
    const quarto = v.aoLongoDeZ ? (v.lado > 0 ? 3 : 1) : (v.lado > 0 ? 2 : 0), k = voltaDe(quarto);      /* o rumo (do lote) que aponta de volta para a rua */
    /* primeiro o terreno, com a menor casa possível: gerar uma casa é a parte cara */
    const [px, pz] = centro(5); if (!cabe(retDe(px, pz, 2.5, 2.5), null)) continue;
    if (podeAbrir && (sorte(v.x, v.z, 5) < N.chanceDeAbrir || !podeFechar)){
      const id = sorteiaTipo(sorte(v.x, v.z, 3)), T = Construcoes.TIPOS[id], [mx, mz] = centro(T.d[0]);
      if (cabe(medidas({w:T.w[0], d:T.d[0]}, mx, mz, k), null)){
        const semente = 1 + Math.floor(sorte(v.x, v.z, 4) * 99991), casa = Construcoes.gerar(id, {semente});
        if (casa && abrir(id, ...centro(casa.d), quarto, semente)) continue;
      }
    }
    if (podeFechar) fechar(m => centro(m.d), quarto, sorte(v.x, v.z, 6), null);
  }
  if (!edificios.length && !fechadas.length) return nada;

  /* o que ficou debaixo de uma casa nova (mato, lixo, entulho) sai do mapa */
  const cobre = o => {
    if (o.cat === 'casa' || FIXOS.includes(o.id)) return false;
    const m = o.cat === 'planta' ? (['capim', 'flores'].includes(o.id) ? .1 : 1.1) : .4;
    return rets.some(q => o.x > q.x0 - m && o.x < q.x1 + m && o.z > q.z0 - m && o.z < q.z1 + m);
  };
  /* onde o caminho dos zumbis e dos NPCs precisa saber de portas e paredes: só nas abertas */
  const areas = edificios.map(b => ({x:b.x, z:b.z, meio:Math.max(b.x1 - b.x0, b.z1 - b.z0) / 2 + 1.8}));
  const dentroDe = (b, x, z) => x > b.x0 + .1 && x < b.x1 - .1 && z > b.z0 + .1 && z < b.z1 - .1;
  const edificioEm = (x, z) => edificios.find(b => dentroDe(b, x, z)) || null;
  /* há casa neste ponto, aberta ou fechada? */
  const ocupaEm = (x, z) => edificioEm(x, z) || fechadas.find(b => dentroDe(b, x, z)) || null;

  /* ---------------------------------------------------------------- o desenho */
  const malhas = new Map();
  let restam = 0;
  function guardar(api, chave, blocos, serve){
    if (!malhas.has(chave)){
      if (restam <= 0) return undefined;
      restam--;
      const q = [];
      for (const b of blocos) if (!serve || serve(b)) api.bloco(q, b[0], b[1], b[2], b[3], b[4], b[5], b[6]);
      malhas.set(chave, q.length ? api.malha(q) : null);
    }
    return malhas.get(chave);
  }
  /* abertas: por fora de longe; por dentro só de perto */
  function malhaAberta(api, b, parte){
    const [camada, onde] = parte.split('.');
    return guardar(api, b.id + ':' + parte, b.blocos, ([x0, x1, y0, y1, z0, z1, , c]) => {
      const dentro = porDentro(b, x0, x1, z0, z1, c);
      return onde === 'longe' ? !dentro && !miudo(x0, x1, y0, y1, z0, z1) : c === camada && dentro === (onde === 'dentro');
    });
  }
  /* dentro = o edifício em que o jogador está, visto de fora (o telhado some e as paredes são cortadas) */
  function desenhar(api, jog, dentro, corte){
    restam = N.porQuadro;
    const meio = api.matriz([0, 0, 0]), poe = (b, parte) => { const m = malhaAberta(api, b, parte); if (m) api.desenha(m, meio); return m !== undefined; };
    const ordem = edificios.map(b => [Math.hypot(b.x - jog.x, b.z - jog.z), b]).filter(p => p[0] < N.some).sort((a, b) => a[0] - b[0]);
    for (const [longe, b] of ordem){
      if (b === dentro){
        api.corte(corte);
        for (const camada of (jog.y || 0) > 2 ? ['base', 'cima'] : ['base']){ poe(b, camada + '.fora'); poe(b, camada + '.dentro'); }
        api.corte(null);
        continue;
      }
      if (longe > N.longe){ poe(b, 'tudo.longe'); continue; }
      let pronta = true;
      for (const parte of ['base.fora', 'cima.fora', 'teto.fora']) pronta = poe(b, parte) && pronta;
      if (!pronta){ poe(b, 'tudo.longe'); continue; }
      if (longe < N.perto){ poe(b, 'base.dentro'); poe(b, 'cima.dentro'); }
    }
    /* fechadas: a mesma malha do modelo, girada e levada para cada lugar */
    for (const f of fechadas){
      const longe = Math.hypot(f.x - jog.x, f.z - jog.z); if (longe > N.some) continue;
      let m = longe > N.longe ? undefined : guardar(api, 'modelo:' + f.m.i, f.m.blocos);
      if (m === undefined) m = guardar(api, 'modelo:' + f.m.i + ':longe', f.m.blocos, ([x0, x1, y0, y1, z0, z1]) => !miudo(x0, x1, y0, y1, z0, z1));
      if (m) api.desenha(m, api.matriz([f.x, 0, f.z], api.qy([0, Math.PI / 2, Math.PI, -Math.PI / 2][f.k])));
    }
  }
  return {ativa:true, N, MODELOS, modelo, edificios, fechadas, areas, trocadas:trocadas.size, troca:o => trocadas.has(o), cobre, edificioEm, ocupaEm, desenhar};
})();
