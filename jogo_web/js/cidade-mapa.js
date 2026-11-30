/* O QUARTEIRÃO DE CIDADE (tiro.html?cena&mapa=cidade): um pedaço de teste, de 124 x 124 m, para ver e usar as
   construções da cidade: a Catedral com a praça, o Mercado Municipal, comércios, serviços, prédios de apartamentos,
   barraquinhas e pontos de ônibus. A disposição das ruas é INVENTADA para o teste: não é um mapa de verdade.
   O mapa de verdade vem depois, com as ruas do OpenStreetMap.
   Carregado depois de cidade-marcos.js e antes de torretas-planta.js e cena.js. */
const CidadeMapa = (() => {
  const ativo = typeof location === 'object' && /(\?|&)mapa=cidade\b/.test(location.search) && typeof Construcoes === 'object' && !!Construcoes.cidade;
  if (!ativo) return {ativo:false};
  /* com &real=1 a disposição vem das ruas de verdade (cidade-real.js); sem isso, é o quarteirão de teste */
  const REAL = typeof CidadeReal === 'object' && CidadeReal.ativo ? CidadeReal : null;
  const MEIO = REAL ? REAL.MEIO : 62;
  const N = {perto:26, longe:58, some:135, porQuadro:4};
  /* os lugares que o botão "Ir até" usa. +x aparece à esquerda de quem olha para o norte */
  const PONTOS = {inicio:REAL ? REAL.inicio : {x:-5, z:-5.4, rumo:-.75}};  const H = Construcoes.cidade.H;

  /* [tipo, x, z da frente (a face que dá para a rua), para onde a frente olha: 's' (-z) ou 'n' (+z), semente, nome no menu] */
  const PLANTA = [
    ['catedral', -23, 17, 's', 3, 'Catedral'], ['mercado_municipal', 15.5, 11, 's', 5, 'Mercado Municipal'],
    ['supermercado', 34.5, 7.2, 's', 2, 'Supermercado'], ['edificio', 51.5, 7.2, 's', 4, 'Prédio (leste)'], ['hospital', -46.5, 10, 's', 2, 'Hospital'], ['edificio', -46.5, 28, 's', 9, 'Prédio (oeste)'],
    ['delegacia', 13, -7.2, 'n', 2, 'Base da polícia'], ['loja_armas', 24.8, -7.2, 'n', 3, 'Loja de armas'], ['eletronicos', 34.5, -7.2, 'n', 2, 'Eletrônicos'], ['conveniencia', 44.2, -7.2, 'n', 4, 'Conveniência'], ['posto_saude', 54.6, -7.2, 'n', 2, 'Posto de saúde'],
    ['posto_combustivel', -15.5, -7.2, 'n', 2, 'Posto de combustível'], ['oficina_mecanica', -32.5, -7.2, 'n', 3, 'Oficina'], ['edificio', -46.5, -7.2, 'n', 14, 'Prédio (sul)'],
    ['edificio', 14, -36, 'n', 21, null], ['edificio', 33, -36, 'n', 33, null], ['supermercado', -16, -36, 'n', 8, null], ['edificio', -38, -36, 'n', 41, null],
  ];
  /* peças da calçada: [tipo, x, z, para onde olha, semente] */
  const CALCADA = [
    ['barraca_lanche', 7.4, 5.2, 's', 1], ['barraca_frutas', 24.4, 5.2, 's', 2], ['barraca_caldo', 27.4, 5.2, 's', 3], ['barraca_camelo', -8, 5.2, 's', 4], ['barraca_camelo', 42, 5.2, 's', 9],
    ['barraca_lanche', -33.6, 5.2, 's', 6], ['barraca_frutas', -52, -5.2, 'n', 7], ['barraca_caldo', 19.4, -5.2, 'n', 8],
    ['ponto_onibus', 33, 5.1, 's', 1], ['ponto_onibus', -39, -5.1, 'n', 2], ['ponto_simples', 49, -4.7, 'n', 3], ['ponto_simples', -15, 4.8, 's', 4],
  ];
  const edificios = [], pecas = [], nomes = [];
  const GIRAR = [(x, z) => [x, z], (x, z) => [z, -x], (x, z) => [-x, -z], (x, z) => [-z, x]];
  /* já com o centro e o quarto de volta (o mapa das ruas de verdade) */
  function erguerNoLugar({tipo, x, z, k, semente}, naCalcada){
    const B = Construcoes.gerar(tipo, {semente}); if (!B) return null;
    const W = Construcoes.colocar(B, x, z, k);
    W.id = 'cidade:' + (edificios.length + pecas.length); W.corte = B.corte || null; W.marco = !!B.marco;
    W.luzes = (B.luzes || []).map(l => { const [a, b] = GIRAR[k](l.x, l.z); return {...l, x:x + a, z:z + b}; });
    (naCalcada ? pecas : edificios).push(W);
    return W;
  }
  function erguer([tipo, x, z, olha, semente], naCalcada){
    const B = Construcoes.gerar(tipo, {semente}); if (!B) return null;
    const k = olha === 's' ? 0 : 2, meio = naCalcada ? z : z + (olha === 's' ? B.d / 2 : -B.d / 2);
    const W = Construcoes.colocar(B, x, meio, k);
    W.id = 'cidade:' + (edificios.length + pecas.length); W.corte = B.corte || null; W.marco = !!B.marco;
    /* as luzes de enfeite giram junto com a construção */
    W.luzes = (B.luzes || []).map(l => ({...l, x:x + (k ? -l.x : l.x), z:meio + (k ? -l.z : l.z)}));
    (naCalcada ? pecas : edificios).push(W);
    return W;
  }
  /* ---------------------------------------------------------------- as construções fechadas: um modelo, muitas cópias */
  const fechadas = [], modelos = new Map();
  const porDentroDe = (r, x0, x1, z0, z1, c) => c !== 'teto' && c !== 'rua' && x0 > r.x0 + .15 && x1 < r.x1 - .15 && z0 > r.z0 + .15 && z1 < r.z1 - .15;
  /* porta e janelas lacradas: comércio com porta de aço de enrolar; casa com venezianas ou tábuas */
  function lacrar(B, blocos, comercio, semente){
    for (const v of B.vaos){
      if (!v.externo) continue;
      const porta = v.tipo === 'porta', E = (v.esp || .18) / 2, y = v.y || 0, ya = y + (porta ? .022 : v.sill), yb = y + (porta ? 2.2 : v.sill + v.h), a = v.c - v.l / 2, b = v.c + v.l / 2, camada = y > 1 ? 'a' + Math.round(y / H) : 'base';
      const sinal = v.eixo === 'x' ? v.nz || -1 : v.nx || -1;
      const p = (u0, u1, y0, y1, f0, f1, cor) => { const l0 = v.linha + sinal * f0, l1 = v.linha + sinal * f1, m0 = Math.min(l0, l1), m1 = Math.max(l0, l1); blocos.push(v.eixo === 'x' ? [u0, u1, y0, y1, m0, m1, cor, camada] : [m0, m1, y0, y1, u0, u1, cor, camada]); };
      if (comercio && (porta || v.sill < .8)){
        p(a, b, ya, yb, -.05, .01, '#6C7078'); for (let h = ya + .06; h < yb - .06; h += .13) p(a + .02, b - .02, h, h + .05, .01, .032, '#9AA0A8');
        p(a - .05, b + .05, yb, yb + .22, -.02, E + .06, '#4D5661'); p((a + b) / 2 - .12, (a + b) / 2 + .12, ya + .06, ya + .16, .033, .07, '#C9A23A');
        continue;
      }
      const jeito = (semente + Math.round(v.c * 3)) % 3;
      p(a, b, ya, yb, -.05, .018, porta ? '#6A472C' : jeito === 0 ? '#47565E' : jeito === 1 ? '#5E442F' : '#17181B');
      if (porta){ p(b - .2, b - .12, ya + 1.0, ya + 1.1, .018, .06, '#C9A23A'); if (jeito === 2) for (const h of [.5, 1.3]) p(a - .08, b + .08, ya + h, ya + h + .17, E + .07, E + .1, '#9A6F44'); }
      else if (jeito === 1) for (let h = ya + .08; h < yb - .08; h += .12) p(a + .04, b - .04, h, h + .05, .018, .04, '#8A6136');
      else if (jeito === 0){ p((a + b) / 2 - .02, (a + b) / 2 + .02, ya, yb, .019, .038, '#D6D0BE'); p(a, b, (ya + yb) / 2 - .02, (ya + yb) / 2 + .02, .02, .034, '#D6D0BE'); }
      else for (let i = 0; i < 3; i++){ const h = ya + (yb - ya) * (i + .18) / 3; p(a - .1 + i * .03, b + .09 - i * .03, h, h + Math.min(.16, (yb - ya) / 3.6), E + .075 + i * .004, E + .1 + i * .004, ['#9A6F44', '#86603A', '#AA7E50'][i]); }
    }
  }
  function modeloFechado(tipo, semente){
    const chave = tipo + ':' + semente;
    if (!modelos.has(chave)){
      const B = Construcoes.gerar(tipo, {semente});
      let m = null;
      if (B){
        const r = {x0:-B.w / 2, x1:B.w / 2, z0:-B.d / 2, z1:B.d / 2};
        const blocos = B.blocos.filter(k => !porDentroDe(r, k[0], k[1], k[4], k[5], k[7]));
        lacrar(B, blocos, tipo === 'conveniencia' || tipo === 'eletronicos' || tipo === 'predio', semente);
        const alto = B.andares > 1 ? B.andares * H + 1.05 : Math.max(Construcoes.ALT, tipo === 'conveniencia' || tipo === 'eletronicos' ? 2.9 : 0);
        m = {chave, blocos, w:B.w, d:B.d, alto};
      }
      modelos.set(chave, m);
    }
    return modelos.get(chave);
  }
  if (REAL){
    for (const o of REAL.planta){
      const m = o.fechada ? modeloFechado(o.tipo, o.semente) : null;
      if (o.fechada){ if (m) fechadas.push({m, x:o.x, z:o.z, k:o.k, alto:m.alto, x0:o.x - (o.k % 2 ? m.d : m.w) / 2, x1:o.x + (o.k % 2 ? m.d : m.w) / 2, z0:o.z - (o.k % 2 ? m.w : m.d) / 2, z1:o.z + (o.k % 2 ? m.w : m.d) / 2}); }
      else erguerNoLugar(o, false);
    }
    nomes.push(...REAL.nomes);
    REAL.calcada.forEach(o => erguerNoLugar(o, true));
  } else {
    PLANTA.forEach(p => { const W = erguer(p, false); if (W && p[5]) nomes.push({nome:p[5], x:p[1], z:p[2] + (p[3] === 's' ? -3.2 : 3.2), rumo:p[3] === 's' ? 0 : Math.PI}); });
    CALCADA.forEach(p => erguer(p, true));
  }

  const comPortas = edificios.filter(b => b.vaos.length);
  const areas = comPortas.map(b => ({x:b.x, z:b.z, meio:Math.max(b.x1 - b.x0, b.z1 - b.z0) / 2 + 1.6}));
  const dentroDe = (b, x, z) => x > b.x0 + .1 && x < b.x1 - .1 && z > b.z0 + .1 && z < b.z1 - .1;
  const edificioEm = (x, z) => edificios.find(b => dentroDe(b, x, z)) || null;
  /* a que altura cortar as paredes, para quem está dentro, na altura y. null = não corta (no terraço) */
  const andarEm = (b, y) => Math.floor(((y || 0) + .5) / H);
  const corteEm = (b, y) => b.andares > 1 ? andarEm(b, y) >= b.andares ? null : andarEm(b, y) * H + 1.35 : b.corte || 1.35;

  /* ---------------------------------------------------------------- o chão: ruas, calçadas, faixas e a praça da Catedral */
  const RUAS_X = [{z:0, meia:4}, {z:-24.5, meia:3}], RUAS_Z = [{x:0, meia:3.4}];
  function chao(q, bloco){
    if (REAL) return REAL.chao(q);
    for (const r of RUAS_X){ bloco(q, -MEIO, MEIO, .001, .008, r.z - r.meia, r.z + r.meia, '#55575C'); for (const s of [-1, 1]) bloco(q, -MEIO, MEIO, .001, .0105, r.z + s * r.meia - (s < 0 ? 2 : 0), r.z + s * r.meia + (s > 0 ? 2 : 0), '#A8A498'); }
    for (const r of RUAS_Z){ bloco(q, r.x - r.meia, r.x + r.meia, .001, .012, -MEIO, MEIO, '#5A5C61'); for (const s of [-1, 1]) for (let z = -MEIO; z < MEIO; z += 2) if (!RUAS_X.some(o => Math.abs(z + 1 - o.z) < o.meia + 2.6)) bloco(q, r.x + s * r.meia - (s < 0 ? 1.6 : 0), r.x + s * r.meia + (s > 0 ? 1.6 : 0), .001, .0135, z, z + 2, '#A8A498'); }
    /* a pintura das ruas */
    for (const r of RUAS_X) for (let x = -MEIO + 1; x < MEIO - 2; x += 3.4) if (Math.abs(x + .9) > 7) bloco(q, x, x + 1.8, .012, .0145, r.z - .08, r.z + .08, '#E8C14A');
    for (let z = -MEIO + 1; z < MEIO - 2; z += 3.4) if (!RUAS_X.some(o => Math.abs(z + .9 - o.z) < o.meia + 3)) bloco(q, -.08, .08, .014, .0165, z, z + 1.8, '#E8C14A');
    for (const r of RUAS_X) for (const x of [-5.6, 5.6]) for (let z = r.z - r.meia + .35; z < r.z + r.meia - .4; z += .85) bloco(q, x - 1.1, x + 1.1, .0145, .017, z, z + .45, '#E9E7DD');
    /* o calçamento em ondas, preto e branco, da praça da Catedral */
    for (let x = -36.5; x < -9.6; x += .5) for (let z = 6.05; z < 16.9; z += .5){
      const onda = Math.floor((z + Math.sin(x * 1.15) * .75) / 1.1);
      bloco(q, x, x + .5, .011, .016, z, z + .5, onda % 2 ? '#3A3A3E' : '#D8D5C8');
    }
    for (let x = -36.5; x < -9.6; x += .5) for (const [za, zb] of [[17, 53.8]]) for (let z = za; z < zb; z += .5) if (x < -33.6 || x > -12.4 || z > 53) bloco(q, x, x + .5, .011, .016, z, z + .5, Math.floor((x + Math.sin(z * 1.15) * .75) / 1.1) % 2 ? '#3A3A3E' : '#D8D5C8');
  }
  /* o que fica solto: postes, árvores, palmeiras, bancos e canteiros da praça */
  function montar({caixa, plantarArvore, decorado}){
    for (const f of fechadas) caixa(f.x0, f.x1, f.alto, f.z0, f.z1, 'predio', {invisivel:true, liso:true, agarra:false, motivo:'está tudo lacrado', semCorda:'não dá para usar a corda aqui'});
    if (REAL) return REAL.montar({caixa, plantarArvore, decorado});
    for (const x of [-56, -41, -26, -11, 11, 29, 46, 58]) for (const z of [5.7, -5.7]){ decorado.push({id:'poste', x, z, rot:z > 0 ? Math.PI : 0, cor:0}); caixa(x - .12, x + .12, 3.5, z - .12, z + .12, 'predio', {invisivel:true, agarra:false, motivo:'é um poste'}); }
    for (const [esp, x, z] of [['ipe_amarelo@1', -35.4, 9], ['ipe_roxo@2', -10.8, 9], ['arvore@0', -35.4, 30], ['mangueira@1', -11, 40], ['arvore@2', 4.9, 20], ['ipe_amarelo@0', 4.9, 45], ['arvore@1', -4.9, -16]]) plantarArvore(esp, x, z, x + z);
    for (let i = 0; i < 40; i++){ const x = -57 + (i * 13.7) % 114, z = 52 + (i % 5) * 1.8; if (x > -38 && x < -8 && z < 56) continue; decorado.push({id:(i % 3 === 0 ? 'arbusto' : i % 3 === 1 ? 'capim' : 'flores') + '@' + i % 3, x, z, rot:i * 1.3, cor:0}); }
    /* carros abandonados no canto das ruas (os da Garagem) */
    if (typeof CarrosMundo === 'object' && typeof construirCarro === 'function') for (const [x, z, rot, a, b, cor] of [[16, -2.85, 1.62, .05, .8, 1], [38.5, 2.85, -1.55, .55, .5, 3], [-19, -2.9, -1.5, .7, .2, 0], [-41, 2.8, 1.5, .92, .7, 4], [2.1, -33, .06, .38, .1, 2], [-2.2, 36, 3.2, .78, .9, 5], [27, -26.4, 1.7, .2, .6, 2]]){
      const variante = CarrosMundo.variante(a, b), T = CarrosMundo.tamanho(variante), dx = Math.sin(rot), dz = Math.cos(rot), parte_ = (T.d - .2) / 3;
      decorado.push({id:'carro', modelo:'carro@' + variante, x, z, rot, cor});
      for (let i = -1; i <= 1; i++){ const mx = x + dx * i * parte_, mz = z + dz * i * parte_, hx = Math.abs(dx) * parte_ / 2 + Math.abs(dz) * (T.w / 2 - .1), hz = Math.abs(dz) * parte_ / 2 + Math.abs(dx) * (T.w / 2 - .1); caixa(mx - hx, mx + hx, 1.35, mz - hz, mz + hz, 'predio', {invisivel:true, liso:true, motivo:'é um carro parado'}); }
    }
    /* bancos e canteiros da praça */
    for (const [x, z] of [[-30, 8], [-16, 8], [-35, 20], [-11.2, 20], [-35, 38], [-11.2, 33]]){ caixa(x - .9, x + .9, .48, z - .24, z + .24, 'madeira', {motivo:'é um banco'}); caixa(x - .9, x + .9, .95, z + .2, z + .3, 'madeira', {agarra:false, motivo:'é um banco'}); }
    for (const [x, z] of [[-33.5, 12.5], [-12.5, 12.5], [-35.2, 46], [-11, 47]]){ caixa(x - 1.1, x + 1.1, .42, z - 1.1, z + 1.1, 'tijolo', {agarra:false, motivo:'é um canteiro'}); decorado.push({id:'flores@1', x:x - .45, z, rot:0, cor:0}, {id:'arbusto@0', x:x + .4, z:z + .2, rot:1, cor:0}); }
  }
  /* as palmeiras da praça (blocos próprios, desenhados junto das peças de calçada) */
  if (!REAL){
    const q = [], s = [];
    const b = (x0, x1, y0, y1, z0, z1, cor) => q.push([x0, x1, y0, y1, z0, z1, cor, 'rua']);
    for (const [x, z] of [[-31.5, 15], [-14.5, 15], [-35.3, 25], [-11, 26], [-23 - 8.8, 51.5], [-23 + 8.8, 51.5]]){
      for (let i = 0; i < 14; i++){ const m = .2 - i * .006; b(x - m, x + m, i * .42, (i + 1) * .42, z - m, z + m, i % 2 ? '#8A6A46' : '#7A5A38'); }
      s.push({x0:x - .22, x1:x + .22, y0:0, y1:5.9, z0:z - .22, z1:z + .22, motivo:'é o tronco da palmeira'});
      b(x - .24, x + .24, 5.88, 6.15, z - .24, z + .24, '#6E8A3A');
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1], [.72, .72], [-.72, .72], [.72, -.72], [-.72, -.72]]) for (let i = 0; i < 7; i++){ const cx = x + dx * (.28 + i * .27), cz = z + dz * (.28 + i * .27), y = 6.16 + (i < 3 ? i * .12 : .36 - (i - 2) * .17) + Math.abs(dx * dz) * .03, m = .22 - i * .022; b(cx - m, cx + m, y, y + .09, cz - m, cz + m, i % 2 ? '#3F7A3A' : '#4B8A3E'); }
    }
    pecas.push({id:'cidade:palmeiras', x:-23, z:30, x0:-36, x1:-10, z0:14, z1:53, blocos:q, solidos:s, vaos:[], luzes:[], sempre:true});
  }

  /* ---------------------------------------------------------------- o desenho */
  const malhas = new Map();
  let restam = 0;
  const camadaDe = i => i ? 'a' + i : 'base';
  const BEIRA = .15;
  const porDentro = (b, x0, x1, z0, z1, c) => c !== 'teto' && c !== 'rua' && x0 > b.x0 + BEIRA && x1 < b.x1 - BEIRA && z0 > b.z0 + BEIRA && z1 < b.z1 - BEIRA;
  const miudo = (x0, x1, y0, y1, z0, z1) => Math.max(x1 - x0, y1 - y0, z1 - z0) < .4;
  function guardar(api, chave, blocos, serve){
    if (!malhas.has(chave)){
      if (restam <= 0) return undefined;
      restam--;
      const q = [];
      for (const k of blocos) if (!serve || serve(k)) api.bloco(q, k[0], k[1], k[2], k[3], k[4], k[5], k[6]);
      malhas.set(chave, q.length ? api.malha(q) : null);
    }
    return malhas.get(chave);
  }
  let zero = null;
  const poe = (api, chave, blocos, serve) => { const m = guardar(api, chave, blocos, serve); if (m) api.desenha(m, zero); return m !== undefined; };
  const parte = (api, b, camada, onde) => poe(api, b.id + ':' + camada + '.' + onde, b.blocos, ([x0, x1, , , z0, z1, , c]) => c === camada && porDentro(b, x0, x1, z0, z1, c) === (onde === 'dentro'));
  const longeDe = (api, b) => poe(api, b.id + ':longe', b.blocos, k => !porDentro(b, k[0], k[1], k[4], k[5], k[7]) && !miudo(...k));
  /* dentro = a construção em que o jogador está, vista de fora; y = a altura dele */
  function desenhar(api, jog, dentro){
    restam = N.porQuadro; zero = api.matriz([0, 0, 0]);
    const perto = (b) => Math.hypot(Math.max(b.x0 - jog.x, 0, jog.x - b.x1), Math.max(b.z0 - jog.z, 0, jog.z - b.z1));
    const ordem = edificios.map(b => [perto(b), b]).sort((a, c) => a[0] - c[0]);
    for (const [d, b] of ordem){
      if (d > N.some && !b.marco) continue;
      const andares = b.andares || 1, camadas = [...Array(andares).keys()].map(camadaDe);
      if (b === dentro){
        const corte = corteEm(b, jog.y), ate = andarEm(b, jog.y);
        if (corte !== null) api.corte(corte);
        for (let i = 0; i < andares && i <= ate; i++){ parte(api, b, camadaDe(i), 'fora'); parte(api, b, camadaDe(i), 'dentro'); }
        poe(api, b.id + ':rua', b.blocos, k => k[7] === 'rua');
        if (corte === null) parte(api, b, 'teto', 'fora'); else api.corte(null);
        continue;
      }
      if (d > N.longe && !b.marco){ longeDe(api, b); continue; }
      let pronta = true;
      for (const c of [...camadas, 'teto']) pronta = parte(api, b, c, 'fora') && pronta;
      pronta = poe(api, b.id + ':rua', b.blocos, k => k[7] === 'rua') && pronta;
      if (!pronta){ longeDe(api, b); continue; }
      if (d < N.perto) for (const c of camadas) parte(api, b, c, 'dentro');
    }
    for (const p of pecas) if (p.sempre || perto(p) < N.longe + 20) poe(api, p.id, p.blocos);
    /* as fechadas: a mesma malha do modelo, girada e levada para cada lugar; de longe, sem os miúdos */
    for (const f of fechadas){
      const d = Math.hypot(f.x - jog.x, f.z - jog.z); if (d > N.some) continue;
      let m = d > N.longe ? undefined : guardar(api, 'modelo:' + f.m.chave, f.m.blocos);
      if (m === undefined) m = guardar(api, 'modelo:' + f.m.chave + ':longe', f.m.blocos, k => !miudo(...k));
      if (m) api.desenha(m, api.matriz([f.x, 0, f.z], api.qy([0, Math.PI / 2, Math.PI, -Math.PI / 2][f.k])));
    }
    REAL?.desenharAgua(api, jog);    /* as luzes de enfeite (só aparecem de noite) */
    for (const b of edificios) for (const l of b.luzes) if (Math.hypot(l.x - jog.x, l.z - jog.z) < 45) api.luz?.([l.x, l.y, l.z], l.cor, l.raio, 1.1);
  }
  /* tudo o que segura o corpo */
  const solidos = () => [...edificios, ...pecas].flatMap(b => b.solidos);
  return {ativo:true, REAL, MEIO, N, PONTOS, nomes, edificios, fechadas, pecas, areas, edificioEm, corteEm, solidos, chao, montar, desenhar};
})();
