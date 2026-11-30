/* PLANTA DAS ÁREAS DAS TORRETAS no mapa do bairro: um depósito murado de cada facção, com uma entrada só.
   Só formas e posições (sem tela). Como nos fortes, as caixas seguram corpo, tiro e visão desde o começo.
   Os pontos cegos são de propósito (as medidas abaixo foram pensadas juntas: mexer numa pede conferir as outras):
   - lá dentro, o painel fica fora do giro das duas torretas e atrás dele há uma fileira de sacos para ir abaixado;
   - lá fora, o gerador fica nos fundos, e quem chega rente ao muro por um dos lados passa fora do giro da guarda.
   Planta de cada área, em metros: x = para o lado, z = para o fundo; a entrada fica em z negativo.
   Carregado depois de fortes-planta.js e muro-voxel.js, antes de cena.js. */
const TorretasPlanta = (() => {
  const nada = {ativa:false, areas:[], dentro:() => false};
  const LAB = typeof LabMapa === 'object' && LabMapa.ativo;
  if (!LAB && (typeof MapaBairro !== 'object' || !MapaBairro.ativo)) return nada;

  const MEIO_DA_AREA = 6.5, MURO = 2.2, GROSSO = .8, VAO = 3;
  const CORES = {
    mandu:{c0:'#1E6270', c1:'#12414B', c2:'#D8C79A', recheio:['concreto', 'conteiner'], nome:'Reservatório do Mandu'},
    tropeiros:{c0:'#8A5A30', c1:'#4A2E1C', c2:'#E0A84B', recheio:['toras', 'chapas'], nome:'Armazém dos Tropeiros'},
    asfalto:{c0:'#3A3D45', c1:'#17171A', c2:'#F2C230', recheio:['pneus', 'carros'], nome:'Tanques do Asfalto'},
    serra:{c0:'#3E6E48', c1:'#1F4A30', c2:'#E9EDE4', recheio:['toras', 'concreto'], nome:'Paiol da Serra'},
    safra:{c0:'#6E3E26', c1:'#1C1210', c2:'#B5652D', recheio:['chapas', 'conteiner'], nome:'Celeiro da Safra'},
    viralatas:{c0:'#6A7079', c1:'#2F3138', c2:'#F16A32', recheio:['carros', 'pneus', 'chapas'], nome:'Esconderijo dos Vira-Latas'},
    mantiqueira:{c0:'#2C3036', c1:'#141518', c2:'#D9C27A', recheio:['concreto', 'conteiner'], nome:'Posto avançado da Mantiqueira'},
  };
  /* a mistura de cada área: a da entrada (fundo, esquerda), a de lado (direita) e a que guarda o gerador (fora, atrás) */
  const MISTURA = {asfalto:['fab', 'sucata', 'fab'], mantiqueira:['fab', 'sucata', 'fab']};

  /* quarto de volta: a entrada fica virada para o meio do mapa */
  const girar = (k, x, z) => k === 1 ? [z, -x] : k === 2 ? [-x, -z] : k === 3 ? [-z, x] : [x, z];
  const ladoDaEntrada = (x, z) => { const alvos = [[0, -1], [-1, 0], [0, 1], [1, 0]]; let melhor = 0, nota = -1e9; alvos.forEach(([a, b], i) => { const v = a * -x + b * -z; if (v > nota){ nota = v; melhor = i; } }); return melhor; };

  const FOLGA = 3.2;                                 /* o que a área ocupa além do muro (o gerador e a guarda dele) */
  const postas = [];
  function lugar(ang){
    const M = MapaBairro.MEIO, limite = M - MEIO_DA_AREA - FOLGA - 1.5, raio = .64 * M;
    const preso = v => Math.max(-limite, Math.min(limite, v)), ix = preso(raio * Math.sin(ang)), iz = preso(raio * Math.cos(ang));
    for (const aperto of [1, .6, .3]){
      let melhor = null, nota = 1e9;
      for (let x = -limite; x <= limite + .01; x += 1.5) for (let z = -limite; z <= limite + .01; z += 1.5){
        if (Math.hypot(x, z) < 20 + 8 * aperto) continue;                                               /* o começo fica livre */
        if (typeof FortesPlanta === 'object' && FortesPlanta.dentro(x, z, MEIO_DA_AREA + FOLGA + 3 * aperto)) continue;
        if (postas.some(o => Math.hypot(x - o.x, z - o.z) < 2 * (MEIO_DA_AREA + FOLGA) + 1.5 + 18 * aperto)) continue;                /* a chegada de uma não pode cair no alcance de outra */
        const d = Math.hypot(x - ix, z - iz);
        if (d < nota){ nota = d; melhor = {x, z}; }
      }
      if (melhor) return melhor;
    }
    return null;
  }

  function montar(fac, onde){
    const {x:cx, z:cz} = onde, k = ladoDaEntrada(cx, cz), m = MEIO_DA_AREA, C = CORES[fac], g = GROSSO / 2;
    const A = {fac, id:'area-' + fac, nome:C.nome, cores:C, x:cx, z:cz, meio:m, caixas:[], visual:[], muro:[], torretas:[], cabos:[]};
    const ponto = (x, z) => { const [a, b] = girar(k, x, z); return {x:cx + a, z:cz + b}; };
    const rumoPara = (de, para) => Math.atan2(para.x - de.x, para.z - de.z);
    const posto = (x, z, olhaX, olhaZ) => { const p = ponto(x, z); return {...p, rumo:rumoPara(p, ponto(olhaX, olhaZ))}; };
    const caixaGirada = (x0, x1, z0, z1) => { const p = ponto(x0, z0), q = ponto(x1, z1); return {x0:Math.min(p.x, q.x), x1:Math.max(p.x, q.x), z0:Math.min(p.z, q.z), z1:Math.max(p.z, q.z)}; };
    const bloco = (x0, x1, y0, y1, z0, z1, cor) => { const c = caixaGirada(x0, x1, z0, z1); A.visual.push([c.x0, c.x1, y0, y1, c.z0, c.z1, cor]); };
    const solido = (x0, x1, y1, z0, z1, motivo) => A.caixas.push({...caixaGirada(x0, x1, z0, z1), y1, motivo});

    /* ---------------------------------------------------------------- o muro */
    const V = typeof MuroVoxel === 'object' ? MuroVoxel : null;
    function instancia(nome, x, z, deLado, fora, sa = 1){
      const o = ponto(x, z), P = ponto(x + (deLado ? 0 : 1), z + (deLado ? 1 : 0)), S = ponto(x + (deLado ? fora : 0), z + (deLado ? 0 : fora));
      if ((P.x - o.x) * (S.z - o.z) - (P.z - o.z) * (S.x - o.x) < 0) sa = -sa;
      A.muro.push({nome, x:o.x, z:o.z, M:new Float32Array([(P.x - o.x) * sa, 0, (P.z - o.z) * sa, 0, 0, 1, 0, 0, S.x - o.x, 0, S.z - o.z, 0, o.x, 0, o.z, 1])});
    }
    let n = postas.length;
    function trecho(x, z, c, deLado, fora){
      if (deLado) solido(x - g, x + g, MURO, z - c / 2, z + c / 2, 'é o muro: tem arame farpado em cima'); else solido(x - c / 2, x + c / 2, MURO, z - g, z + g, 'é o muro: tem arame farpado em cima');
      const tipo = C.recheio[n % C.recheio.length], h = c / 2 - .13;
      if (V){ instancia(tipo + n % V.variantes(tipo), x, z, deLado, fora, 2 * h / V.LARGO); if (tipo !== 'toras') instancia('arame0', x, z, deLado, fora, 2 * h / V.LARGO); }
      else if (deLado) bloco(x - g, x + g, 0, MURO, z - h, z + h, C.c0); else bloco(x - h, x + h, 0, MURO, z - g, z + g, C.c0);
      /* a faixa pintada com a cor da facção, um sim, um não, dos dois lados */
      if (n % 2) for (const [p0, p1] of [[g + .14, g + .17], [-g - .12, -g - .09]]){ const a = Math.min(p0 * fora, p1 * fora), b = Math.max(p0 * fora, p1 * fora); if (deLado) bloco(x + a, x + b, 1.56, 1.72, z - h * .82, z + h * .82, C.c2); else bloco(x - h * .82, x + h * .82, 1.56, 1.72, z + a, z + b, C.c2); }
      n++;
    }
    function pilar(x, z, alto = MURO + .34){
      bloco(x - .27, x + .27, 0, .2, z - .52, z + .52, '#6E6A63'); bloco(x - .52, x + .52, .001, .19, z - .27, z + .27, '#77736A');
      bloco(x - .2, x + .2, .2, alto, z - .2, z + .2, C.c1);
      for (const y of [.62, 1.34]) bloco(x - .225, x + .225, y, y + .09, z - .225, z + .225, '#454A52');
      bloco(x - .26, x + .26, alto, alto + .1, z - .26, z + .26, C.c2);
      bloco(x - .09, x + .09, alto + .1, alto + .24, z - .09, z + .09, '#2C2F34');
    }
    function lado(fixo, de, ate, deLado){
      const fora = fixo > 0 ? 1 : -1, q = Math.max(1, Math.round((ate - de) / 2.6)), c = (ate - de) / q;
      for (let i = 0; i < q; i++){ const p = de + c * (i + .5); if (deLado) trecho(fixo, p, c, true, fora); else trecho(p, fixo, c, false, fora); if (i) deLado ? pilar(fixo, de + c * i) : pilar(de + c * i, fixo); }
    }
    lado(m, -m - g, m + g, false);                                              /* fundos */
    lado(-m, -m + g, m - g, true); lado(m, -m + g, m - g, true);                /* lados */
    lado(-m, -m - g, -VAO / 2, false); lado(-m, VAO / 2, m + g, false);         /* a frente, com a entrada no meio */
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) pilar(sx * m, sz * m, MURO + .6);

    /* a entrada: os dois mourões listrados, a travessa com a placa do emblema e a faixa no chão */
    for (const s of [-1, 1]){
      const x = s * (VAO / 2 + .22);
      pilar(x, -m, 3.1);
      for (let j = 0; j < 7; j++) bloco(x - .212, x + .212, .24 + j * .4, .42 + j * .4, -m - .212, -m + .212, j % 2 ? '#17171A' : '#E8B81E');
    }
    bloco(-VAO / 2 - .06, VAO / 2 + .06, 2.86, 3.06, -m - .13, -m + .13, '#2C2F34');
    for (let u = -VAO / 2 + .04, i = 0; u < VAO / 2 - .16; u += .24, i++) bloco(u, u + .14, 2.9, 3.02, -m - .148, -m + .148, i % 2 ? '#17171A' : '#E8B81E');
    const E = typeof EMBLEMAS === 'object' ? EMBLEMAS[fac] : null;
    bloco(-.62, .62, 3.06, 4.14, -m - .06, -m + .06, E?.fundo || C.c1); bloco(-.68, .68, 4.14, 4.22, -m - .075, -m + .075, C.c2);
    if (E?.px) E.px.forEach((linha, l) => { for (let i = 0; i < 9; i++) if (linha[i] === '1'){ const t = .102; for (const [u, p0, p1] of [[-4.5 * t + i * t, -m - .09, -m - .06], [4.5 * t - (i + 1) * t, -m + .06, -m + .09]]) bloco(u, u + t, 3.14 + (8 - l) * t, 3.14 + (9 - l) * t, p0, p1, E.simbolo); } });
    /* o chão: a laje e a faixa de aviso antes da entrada */
    bloco(-m + .43, m - .43, 0, .008, -m + .43, m - .43, '#6E6A60');
    for (let i = 0; i < 40; i++){ const x = -5.6 + (i * 2.97) % 11, z = -5.6 + (i * 4.31) % 11; bloco(x, x + .4 + (i % 3) * .2, .008, .0095 + (i % 5) * .0002, z, z + .25 + (i % 4) * .1, i % 2 ? '#625E55' : '#7A766B'); }
    for (let u = -2.4, i = 0; u < 2.3; u += .4, i++) bloco(u, u + .4, .001, .014, -m - 2.1, -m - 1.86, i % 2 ? '#17171A' : '#E0453A');

    /* ---------------------------------------------------------------- os sacos que escondem o caminho até o painel */
    const SACO = ['#9C8A66', '#8E7C56', '#A8946E'];
    for (let andar = 0; andar < 5; andar++) for (let i = 0; i < 6; i++){
      const larg = .46, x = -3.7 + i * larg + (andar % 2 ? .06 : 0), recuo = (andar % 2) * .018 + (i % 2) * .008;
      bloco(x + .008, Math.min(-.9, x + larg - .006), andar * .224, andar * .224 + .218, -4.72 + recuo, -4.34 - recuo, SACO[(i + andar) % 3]);
    }
    solido(-3.7, -.9, 1.12, -4.72, -4.34, 'é uma fileira de sacos de areia');

    /* ---------------------------------------------------------------- as torretas
       arco = para quanto de cada lado do "rumo" ela enxerga (radianos) */
    const tipos = MISTURA[fac] || ['fab', 'sucata', 'sucata'];
    const torre = (i, x, z, olhaX, olhaZ, arco, onde_) => {
      const p = posto(x, z, olhaX, olhaZ);
      A.torretas.push({id:A.id + ':t' + i, fac, tipo:tipos[i], chave:fac + '_' + tipos[i], ...p, arco, onde:onde_});
      solido(x - .36, x + .36, .74, z - .36, z + .36, 'é a base da torreta');
    };
    torre(0, -4.2, 3.8, .6, -6.5, .38, 'dentro, no fundo');
    torre(1, 4.6, -.6, 0, -5.5, .3, 'dentro, do lado');
    torre(2, -.8, m + 1.2, -.8, m + 12, .95, 'fora, nos fundos');

    /* ---------------------------------------------------------------- o painel, o gerador, a placa e o cofre */
    A.painel = posto(-4.9, -5.62, -4.9, -3); solido(-5.14, -4.66, 1.37, -5.76, -5.48, 'é o painel das torretas');
    A.gerador = posto(3.6, m + .78, 3.6, m + 6); solido(3.13, 4.07, .72, m + .47, m + 1.09, 'é o gerador das torretas');
    A.placa = posto(4.65, m + .62, 4.65, m + 6);
    A.cofre = posto(3.9, 4.6, 3.9, 1); solido(3.35, 4.45, .78, 4.2, 5, 'é o cofre');
    bloco(3.35, 4.45, 0, .1, 4.2, 5, '#2C2F34'); bloco(3.38, 4.42, .1, .62, 4.23, 4.97, C.c0);
    bloco(3.36, 4.44, .62, .78, 4.21, 4.99, C.c1);
    for (const u of [3.5, 4.2]) bloco(u, u + .1, .09, .792, 4.195, 5.005, '#7D838C');
    bloco(3.76, 4.04, .34, .66, 4.17, 4.21, '#C9A24B'); bloco(3.86, 3.94, .4, .52, 4.155, 4.19, '#17171A');
    /* os fios no chão, do gerador até cada torreta e o painel: seguindo um deles se acha o gerador */
    const fio = pts => A.cabos.push(pts.map(([x, z]) => ponto(x, z)));
    fio([[3.2, m + .98], [-.45, m + .98], [-.8, m + 1.2]]);
    fio([[3.6, m + .5], [3.6, 5.7], [-4.2, 5.7], [-4.2, 4.2]]);
    fio([[3.6, 5.7], [5.7, 5.7], [5.7, -.6], [4.98, -.6]]);
    fio([[-4.2, 5.7], [-5.75, 5.7], [-5.75, -5.62], [-5.16, -5.62]]);

    A.entrada = ponto(0, -m); A.chegada = {...posto(-1, -m - 13, 0, 0)};
    return A;
  }

  /* ---------------------------------------------------------------- o posto do laboratório: aberto para o sul,
     com duas torretas à frente e uma atrás, o painel escondido por sacos e o gerador no fundo. Em medidas do próprio mapa */
  function postoDoLab(){
    const fac = 'serra', C = CORES[fac];
    const A = {fac, id:'area-lab', nome:'Posto das torretas', cores:{...C}, x:0, z:15, meio:10, aberta:true, caixas:[], visual:[], muro:[], torretas:[], cabos:[]};
    const rumoPara = (de, para) => Math.atan2(para.x - de.x, para.z - de.z);
    const posto = (x, z, ox, oz) => ({x, z, rumo:rumoPara({x, z}, {x:ox, z:oz})});
    const bloco = (x0, x1, y0, y1, z0, z1, cor) => A.visual.push([x0, x1, y0, y1, z0, z1, cor]);
    const solido = (x0, x1, y1, z0, z1, motivo) => A.caixas.push({x0, x1, y1, z0, z1, motivo});
    const V = typeof MuroVoxel === 'object' ? MuroVoxel : null;
    let n = 0;
    function trecho(x, z, c, deLado, fora){
      const g = GROSSO / 2, h = c / 2 - .13;
      if (deLado) solido(x - g, x + g, MURO, z - c / 2, z + c / 2, 'é o muro do posto'); else solido(x - c / 2, x + c / 2, MURO, z - g, z + g, 'é o muro do posto');
      const tipo = ['concreto', 'conteiner'][n % 2];
      if (V){
        let sa = 2 * h / V.LARGO; const P = {x:x + (deLado ? 0 : 1), z:z + (deLado ? 1 : 0)}, S = {x:x + (deLado ? fora : 0), z:z + (deLado ? 0 : fora)};
        if ((P.x - x) * (S.z - z) - (P.z - z) * (S.x - x) < 0) sa = -sa;
        for (const nome of [tipo + n % V.variantes(tipo), 'arame0']) A.muro.push({nome, x, z, M:new Float32Array([(P.x - x) * sa, 0, (P.z - z) * sa, 0, 0, 1, 0, 0, S.x - x, 0, S.z - z, 0, x, 0, z, 1])});
      } else if (deLado) bloco(x - g, x + g, 0, MURO, z - h, z + h, C.c0); else bloco(x - h, x + h, 0, MURO, z - g, z + g, C.c0);
      n++;
    }
    const pilar = (x, z) => { bloco(x - .22, x + .22, 0, MURO + .34, z - .22, z + .22, '#2C2F34'); bloco(x - .27, x + .27, MURO + .34, MURO + .44, z - .27, z + .27, '#E8B81E'); };
    for (let i = 0; i < 8; i++) trecho(-10 + 2.5 * (i + .5), 19.6, 2.5, false, 1);
    for (const s of [-1, 1]) for (let i = 0; i < 2; i++) trecho(s * 10, 14.4 + 2.6 * (i + .5) - .2, 2.6, true, s);
    for (let i = 0; i <= 8; i++) pilar(-10 + 2.5 * i, 19.6);
    for (const s of [-1, 1]) for (const z of [14.2, 16.8]) pilar(s * 10, z);
    bloco(-9.55, 9.55, 0, .007, 11.4, 19.15, '#6E6A60');
    for (let i = 0; i < 52; i++){ const x = -9.3 + (i * 3.71) % 18, z = 11.6 + (i * 2.39) % 7; bloco(x, x + .4 + (i % 3) * .2, .007, .0085 + (i % 5) * .0002, z, z + .24 + (i % 4) * .1, i % 2 ? '#625E55' : '#7A766B'); }
    const SACO = ['#9C8A66', '#8E7C56', '#A8946E'];
    for (let andar = 0; andar < 5; andar++) for (let i = 0; i < 6; i++){
      const larg = .46, x = -8.5 + i * larg + (andar % 2 ? .06 : 0), recuo = (andar % 2) * .018 + (i % 2) * .008;
      bloco(x + .008, Math.min(-5.74, x + larg - .006), andar * .224, andar * .224 + .218, 15.52 + recuo, 15.9 - recuo, SACO[(i + andar) % 3]);
    }
    solido(-8.5, -5.74, 1.12, 15.52, 15.9, 'é uma fileira de sacos de areia');
    const torre = (i, tipo, x, z, ox, oz, arco, onde) => { A.torretas.push({id:A.id + ':t' + i, fac, tipo, chave:fac + '_' + tipo, ...posto(x, z, ox, oz), arco, onde}); solido(x - .36, x + .36, .74, z - .36, z + .36, 'é a base da torreta'); };
    torre(0, 'fab', -4.6, 12.8, -1.5, 0, .95, 'à frente, do lado laranja');
    torre(1, 'sucata', 4.6, 12.8, 1.5, 0, .95, 'à frente, do lado azul');
    torre(2, 'sucata', 0, 17.3, 0, 0, .55, 'no fundo, no meio');
    A.painel = posto(-7.4, 17.4, -7.4, 10); solido(-7.64, -7.16, 1.37, 17.26, 17.54, 'é o painel das torretas');
    A.gerador = posto(7.4, 17.9, 7.4, 10); solido(6.93, 7.87, .72, 17.6, 18.22, 'é o gerador das torretas');
    A.placa = posto(8.9, 17.9, 8.9, 10);
    A.cofre = posto(3.2, 18.35, 3.2, 10); solido(2.65, 3.75, .78, 17.95, 18.75, 'é o cofre');
    bloco(2.65, 3.75, 0, .1, 17.95, 18.75, '#2C2F34'); bloco(2.68, 3.72, .1, .62, 17.98, 18.72, C.c0); bloco(2.66, 3.74, .62, .78, 17.96, 18.74, C.c1);
    bloco(3.06, 3.34, .34, .66, 17.92, 17.96, '#C9A24B');
    A.cabos.push([{x:6.9, z:17.9}, {x:4.6, z:17.9}, {x:4.6, z:13.2}], [{x:4.6, z:16.7}, {x:.4, z:16.7}, {x:0, z:17.1}], [{x:.4, z:16.7}, {x:-4.6, z:16.7}, {x:-4.6, z:13.2}], [{x:-4.6, z:17.4}, {x:-7.15, z:17.4}]);
    A.entrada = {x:0, z:11}; A.chegada = posto(0, -3, 0, 10);
    return A;
  }
  if (LAB) return {ativa:true, areas:[postoDoLab()], dentro:() => false, MURO, VAO};

  const areas = [];
  const FACS = [...MapaBairro.DONOS, 'mantiqueira'];
  FACS.forEach((fac, i) => {
    /* cada uma na fatia da sua facção; a Mantiqueira, que não tem território, entre duas */
    const ang = i < 6 ? (i + .5) / 6 * Math.PI * 2 - Math.PI - .12 : 0;
    const onde = lugar(ang);
    if (!onde){ console.warn('torretas: não coube a área de ' + fac); return; }
    areas.push(montar(fac, onde)); postas.push(onde);
  });
  /* dentro do terreno de uma área (com folga): ali o bairro não põe casa, lixo nem árvore */
  const dentro = (x, z, folga = 0) => areas.some(a => Math.abs(x - a.x) < a.meio + FOLGA + folga && Math.abs(z - a.z) < a.meio + FOLGA + folga);
  return {ativa:areas.length > 0, areas, dentro, MURO, VAO};
})();
