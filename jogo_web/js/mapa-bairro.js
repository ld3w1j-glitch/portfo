/* MAPA DO BAIRRO na cena única (tiro.html?cena&mapa=bairro): um pedaço quadrado do mundo do Gerador de mundo,
   com as mesmas ruas, casas, muros, árvores e entulho. Se houver um mundo salvo neste navegador, é ele que entra.
   Primeira versão: o chão é PLANO (pulo, zumbis e NPCs ainda pedem chão reto) e não há portas nem janelas que fecham.
   As casas são inventadas pelo gerador. Carregado depois de mundo-objetos.js e antes de cena.js. */
const MapaBairro = (() => {
  const procura = typeof location === 'object' ? location.search : '';
  const pedido = /(\?|&)mapa=bairro\b/.test(procura);
  const ativo = pedido && typeof Mundo === 'object' && typeof Povoar === 'object' && typeof DADOS_BAIRRO === 'object';
  const numero = nome => { const m = procura.match(new RegExp('[?&]' + nome + '=(-?\\d+)')); return m ? Number(m[1]) : null; };
  const MEIO = Math.max(48, Math.min(120, (numero('tamanho') || 130) / 2));
  if (!ativo) return {ativo:false, pedido, MEIO};

  const preso = (v, a, b) => Math.max(a, Math.min(b, v));
  /* ---------------------------------------------------------------- o mundo: o salvo no navegador, ou o de origem */
  function carregarMundo(){
    const ruas = fonte => { if (fonte === 'bairro' && typeof RUAS_BAIRRO === 'object' && RUAS_BAIRRO){ Mundo.importarOSM(RUAS_BAIRRO, {lat:DADOS_BAIRRO.lat, lon:DADOS_BAIRRO.lon}); Mundo.fixarBase(); } };
    try {
      const s = localStorage.getItem('wo-mundo'), o = s && JSON.parse(s);
      if (o && o.cfg?.fonte === 'bairro'){ Mundo.abrir(o, DADOS_BAIRRO, ruas); if (!o.povo) Mundo.m.povo.ativo = true; return 'salvo'; }
    } catch (e){ console.error(e); }
    Mundo.criar('bairro', DADOS_BAIRRO, 1); ruas('bairro'); Mundo.m.povo.ativo = true;
    return 'origem';
  }
  const origem = carregarMundo();
  const povo = Povoar.gerar();

  /* onde fica o quadrado jogável: o centro do mapa; se ali houver pouca casa, o lugar mais cheio por perto */
  const casasEm = (cx, cz) => povo.lista.filter(o => o.cat === 'casa' && Math.abs(o.x - cx) < MEIO && Math.abs(o.z - cz) < MEIO).length;
  let centro = [numero('cx') || 0, numero('cz') || 0];
  if (numero('cx') === null && casasEm(...centro) < 14){
    let nota = -1;
    for (let x = -320; x <= 320; x += 40) for (let z = -320; z <= 320; z += 40){ const n = casasEm(x, z) - Math.hypot(x, z) * .02; if (n > nota){ nota = n; centro = [x, z]; } }
  }
  const [CX, CZ] = centro;

  /* gira o pedaço para as ruas ficarem o mais retas possível: a colisão da cena é feita de caixas retas */
  let somaS = 0, somaC = 0;
  for (const r of Mundo.m.ruas) for (let i = 0; i + 1 < r.pts.length; i++){
    const [ax, az] = r.pts[i], [bx, bz] = r.pts[i + 1];
    if (Math.abs((ax + bx) / 2 - CX) > MEIO * 1.3 || Math.abs((az + bz) / 2 - CZ) > MEIO * 1.3) continue;
    const len = Math.hypot(bx - ax, bz - az), a = Math.atan2(bx - ax, bz - az);
    somaS += len * Math.sin(4 * a); somaC += len * Math.cos(4 * a);
  }
  const GIRO = Math.atan2(somaS, somaC) / 4, COS = Math.cos(GIRO), SEN = Math.sin(GIRO);
  /* do mundo para a cena e de volta; um rumo do mundo vira rumo - GIRO */
  const paraCena = (x, z) => { const dx = x - CX, dz = z - CZ; return [dx * COS - dz * SEN, dx * SEN + dz * COS]; };
  const paraMundo = (x, z) => [CX + x * COS + z * SEN, CZ - x * SEN + z * COS];
  const QUARTO = Math.PI / 2;
  const alinhar = rot => { const perto = Math.round(rot / QUARTO) * QUARTO; return Math.abs(rot - perto) < .12 ? perto : rot; };

  const dentro = (x, z, folga) => Math.abs(x) < MEIO - folga && Math.abs(z) < MEIO - folga;
  const objetos = [];
  for (const o of povo.lista){
    const [x, z] = paraCena(o.x, o.z), raio = o.cat === 'planta' ? .8 : Math.hypot(o.w || 1, o.d || 1) / 2;
    if (!dentro(x, z, o.cat === 'casa' ? raio * .8 + .6 : Math.min(raio, 2) + .4)) continue;
    objetos.push({...o, x, z, rot:o.cat === 'casa' || o.id === 'muro' || o.id === 'garagem' ? alinhar(o.rot - GIRO) : o.rot - GIRO});
  }

  /* ---------------------------------------------------------------- colisão: retângulo girado vira uma ou várias caixas retas */
  /* o = {x, z, rot}; r = {x0, x1, z0, z1} no lugar do objeto */
  function caixasDe(o, r){
    const c = Math.cos(o.rot), s = Math.sin(o.rot), reto = Math.abs(Math.sin(2 * o.rot)) < .02;
    const lx = r.x1 - r.x0, lz = r.z1 - r.z0, aoLongoDeX = lx >= lz, comprido = Math.max(lx, lz);
    const partes = reto ? 1 : Math.max(1, Math.ceil(comprido / .3)), saida = [];
    for (let k = 0; k < partes; k++){
      const a0 = aoLongoDeX ? r.x0 + lx * k / partes : r.x0, a1 = aoLongoDeX ? r.x0 + lx * (k + 1) / partes : r.x1;
      const b0 = aoLongoDeX ? r.z0 : r.z0 + lz * k / partes, b1 = aoLongoDeX ? r.z1 : r.z0 + lz * (k + 1) / partes;
      const xs = [], zs = [];
      for (const [a, b] of [[a0, b0], [a1, b0], [a1, b1], [a0, b1]]){ xs.push(o.x + a * c + b * s); zs.push(o.z - a * s + b * c); }
      saida.push([Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)]);
    }
    return saida;
  }

  /* ---------------------------------------------------------------- o chão, um quadrado por metro, com as cores do gerador */
  const hex = c => '#' + c.map(v => Math.max(0, Math.min(255, v | 0)).toString(16).padStart(2, '0')).join('');
  function chao(q){
    const lado = Math.ceil(MEIO);
    for (let x = -lado; x < lado; x++) for (let z = -lado; z < lado; z++){
      const [wx, wz] = paraMundo(x + .5, z + .5), agua = Mundo.m.agua[Math.max(0, Math.min(Mundo.C - 1, (wz + Mundo.MEIO) | 0)) * Mundo.C + Math.max(0, Math.min(Mundo.C - 1, (wx + Mundo.MEIO) | 0))];
      const cor = agua ? '#4E7C86' : hex(Mundo.corVoxel(Mundo.materialEm(wx, wz), wx, wz, 1));
      q.push({v:[[x, 0, z], [x + 1, 0, z], [x + 1, 0, z + 1], [x, 0, z + 1]], n:[0, 1, 0], cor});
    }
    /* o que se vê além da beirada: o mesmo terreno, em quadrados maiores */
    const ALEM = 45, p = 3, de = -lado - ALEM, ate = lado + ALEM;
    for (let x = de; x < ate - .01; x += p) for (let z = de; z < ate - .01; z += p){
      const x1 = Math.min(ate, x + p), z1 = Math.min(ate, z + p);
      if (x >= -lado && x1 <= lado && z >= -lado && z1 <= lado) continue;
      /* o pedaço que encosta no miolo é cortado na linha, para não haver dois chões no mesmo lugar */
      const partes = [[x, x1, z, z1]], corta = (eixo, v) => { for (let i = partes.length - 1; i >= 0; i--){ const r = partes[i], a = eixo ? 2 : 0; if (v > r[a] + .01 && v < r[a + 1] - .01){ const um_ = r.slice(), dois = r.slice(); um_[a + 1] = v; dois[a] = v; partes.splice(i, 1, um_, dois); } } };
      for (const v of [-lado, lado]){ corta(0, v); corta(1, v); }
      for (const [ax, bx, az, bz] of partes){
        if (ax >= -lado - .01 && bx <= lado + .01 && az >= -lado - .01 && bz <= lado + .01) continue;
        const [wx, wz] = paraMundo((ax + bx) / 2, (az + bz) / 2), agua_ = agua((ax + bx) / 2, (az + bz) / 2);
        q.push({v:[[ax, 0, az], [bx, 0, az], [bx, 0, bz], [ax, 0, bz]], n:[0, 1, 0], cor:agua_ ? '#4E7C86' : hex(Mundo.corVoxel(Mundo.materialEm(wx, wz), wx, wz, 3))});
      }
    }
  }

  /* pontos ao longo das ruas, já na cena: servem para o começo e para as patrulhas */
  const pontosDeRua = [];
  for (const r of Mundo.m.ruas) for (let i = 0; i + 1 < r.pts.length; i++){
    const [ax, az] = r.pts[i], [bx, bz] = r.pts[i + 1], len = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(len / 4));
    for (let k = 0; k < n; k++){
      const [x, z] = paraCena(ax + (bx - ax) * k / n, az + (bz - az) * k / n);
      if (dentro(x, z, 3)) pontosDeRua.push({x, z, rumo:Math.atan2(bx - ax, bz - az) - GIRO});
    }
  }

  /* ---------------------------------------------------------------- territórios: o bairro dividido em seis fatias */
  const DONOS = ['viralatas', 'mandu', 'tropeiros', 'asfalto', 'serra', 'safra'];
  const NEUTRO = 16;                           /* perto do começo ninguém manda */
  function territorioEm(x, z, saida){
    if (Math.hypot(x - saida.x, z - saida.z) < NEUTRO) return null;
    const a = Math.atan2(x, z) + Math.PI;
    return DONOS[Math.min(5, Math.floor(a / (Math.PI * 2) * 6))];
  }

  const agua = (x, z) => { const [wx, wz] = paraMundo(x, z); return !!Mundo.m.agua[Math.max(0, Math.min(Mundo.C - 1, (wz + Mundo.MEIO) | 0)) * Mundo.C + Math.max(0, Math.min(Mundo.C - 1, (wx + Mundo.MEIO) | 0))]; };

  return {ativo:true, pedido, MEIO, paraCena, paraMundo, agua, origem, centro, giro:GIRO, objetos, pontosDeRua, caixasDe, chao, DONOS, NEUTRO, territorioEm};
})();
