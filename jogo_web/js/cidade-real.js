/* A CIDADE PELAS RUAS DE VERDADE (tiro.html?cena&mapa=cidade&real=1&e=..&n=..): uma quadra grande do caminho entre o
   bairro e o centro, com as ruas e os rios do OpenStreetMap (dados-mundo/ruas-cidade.js). e, n = metros a leste e ao
   norte do ponto de referência do bairro, no meio da quadra. A Catedral e o Mercado ficam onde o mapa diz que ficam
   (com um pequeno ajuste, porque os modelos do jogo não têm o tamanho exato). As outras construções são INVENTADAS.
   Chegando na beirada dá para seguir para a quadra vizinha: o mapa é carregado por pedaços.
   O chão é plano. Os números são provisórios. Carregado depois de cidade-marcos.js e antes de cidade-mapa.js. */
const CidadeReal = (() => {
  const procura = typeof location === 'object' ? location.search : '';
  const ativo = /(\?|&)mapa=cidade\b/.test(procura) && /(\?|&)real=1\b/.test(procura) && typeof RUAS_CIDADE === 'object' && typeof Construcoes === 'object' && !!Construcoes.cidade;
  if (!ativo) return {ativo:false};
  const numero = nome => { const m = procura.match(new RegExp('[?&]' + nome + '=(-?\\d+(\\.\\d+)?)')); return m ? Number(m[1]) : null; };
  const MEIO = Math.max(60, Math.min(110, (numero('tamanho') || 180) / 2));
  const REF = RUAS_CIDADE.ref;
  const E0 = numero('e') ?? Math.round((REF.catedral[0] + REF.mercado[0]) / 2), N0 = numero('n') ?? Math.round((REF.catedral[1] + REF.mercado[1]) / 2);
  const N = {abertas:9, fechadas:75, recuos:[2.6, 5, 7.6], entre:.9, centro:650};
  const LARGURA = {motorway:12, trunk:11, primary:10, secondary:9, tertiary:8, unclassified:7, residential:7, living_street:6, pedestrian:5, service:4, track:4, motorway_link:6, trunk_link:6, primary_link:6, secondary_link:6, tertiary_link:6};
  const sorte = (x, z, k = 0) => { let h = (Math.round((x + E0) * 7) * 73856093 ^ Math.round((z + N0) * 7) * 19349663 ^ k * 83492791) >>> 0; h ^= h >>> 13; h = Math.imul(h, 1274126177) >>> 0; return ((h ^ h >>> 16) >>> 0) / 4294967296; };

  /* ---------------------------------------------------------------- do mapa para a cena. +x aparece à esquerda de quem olha para o norte */
  const cru = (e, n) => [-(e - E0), n - N0];
  const perto = pts => { for (let i = 0; i < pts.length; i += 2) if (Math.abs(pts[i] - E0) < MEIO * 2.2 && Math.abs(pts[i + 1] - N0) < MEIO * 2.2) return true; return false; };
  /* gira a quadra para as ruas ficarem o mais retas possível: a colisão é feita de caixas retas */
  let somaS = 0, somaC = 0;
  for (const [tipo, , , p] of RUAS_CIDADE.vias){
    if (tipo === 'track' || !perto(p)) continue;
    for (let i = 0; i + 3 < p.length; i += 2){ const a = cru(p[i], p[i + 1]), b = cru(p[i + 2], p[i + 3]); if (Math.max(Math.abs(a[0]), Math.abs(a[1])) > MEIO * 1.1) continue; const len = Math.hypot(b[0] - a[0], b[1] - a[1]), r = Math.atan2(b[0] - a[0], b[1] - a[1]); somaS += len * Math.sin(4 * r); somaC += len * Math.cos(4 * r); }
  }
  const GIRO = Math.atan2(somaS, somaC) / 4, COS = Math.cos(GIRO), SEN = Math.sin(GIRO);
  const paraCena = (e, n) => { const [x, z] = cru(e, n); return [x * COS - z * SEN, x * SEN + z * COS]; };
  const paraMapa = (x, z) => [E0 - (x * COS + z * SEN), N0 + (-x * SEN + z * COS)];

  /* ---------------------------------------------------------------- os trechos de rua e de rio que passam pela quadra */
  const trechos = [], aguas = [];
  const ALEM = 46;                                                  /* o quanto o chão aparece para fora da quadra */
  const juntar = (lista, p, mais) => { for (let i = 0; i + 3 < p.length; i += 2){ const a = paraCena(p[i], p[i + 1]), b = paraCena(p[i + 2], p[i + 3]), L = MEIO + ALEM; if (Math.min(a[0], b[0]) > L || Math.max(a[0], b[0]) < -L || Math.min(a[1], b[1]) > L || Math.max(a[1], b[1]) < -L) continue; lista.push({a, b, ...mais}); } };
  for (const [tipo, terra, ponte, p] of RUAS_CIDADE.vias) if (perto(p)) juntar(trechos, p, {tipo, terra, ponte, meia:(LARGURA[tipo] || 6) / 2});
  for (const [tipo, p] of RUAS_CIDADE.rios) if (perto(p)) juntar(aguas, p, {tipo, meia:tipo === 'river' ? 13 : tipo === 'canal' ? 4 : 2.2});
  const lagos = RUAS_CIDADE.lagos.filter(perto).map(p => { const v = []; for (let i = 0; i < p.length; i += 2) v.push(paraCena(p[i], p[i + 1])); return v; });

  /* ---------------------------------------------------------------- o chão em quadrados de 1 m */
  const LADO = Math.ceil(MEIO) * 2, METADE = LADO / 2;
  const MATO = 0, ASFALTO = 1, TERRA = 2, CALCADA = 3, AGUA = 4, MARGEM = 5, PRACA = 6;
  const chaoDe = new Uint8Array(LADO * LADO), fluxo = new Float32Array(LADO * LADO), fundoAte = new Float32Array(LADO * LADO);
  const indice = (x, z) => { const i = Math.floor(x + METADE), j = Math.floor(z + METADE); return i < 0 || j < 0 || i >= LADO || j >= LADO ? -1 : j * LADO + i; };
  const em = (x, z) => { const k = indice(x, z); return k < 0 ? MATO : chaoDe[k]; };
  /* faz(k, distância) em cada quadrado a até "raio" do trecho */
  function pinta(t, raio, faz){
    const [ax, az] = t.a, [bx, bz] = t.b, dx = bx - ax, dz = bz - az, q = dx * dx + dz * dz || 1;
    for (let j = Math.max(0, Math.floor(Math.min(az, bz) - raio + METADE)); j <= Math.min(LADO - 1, Math.ceil(Math.max(az, bz) + raio + METADE)); j++)
      for (let i = Math.max(0, Math.floor(Math.min(ax, bx) - raio + METADE)); i <= Math.min(LADO - 1, Math.ceil(Math.max(ax, bx) + raio + METADE)); i++){
        const x = i - METADE + .5, z = j - METADE + .5, u = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / q)), d = Math.hypot(x - ax - dx * u, z - az - dz * u);
        if (d <= raio) faz(j * LADO + i, d);
      }
  }
  for (const t of aguas) pinta(t, t.meia + 1.8, (k, d) => { if (d <= t.meia){ chaoDe[k] = AGUA; fluxo[k] = Math.atan2(t.b[0] - t.a[0], t.b[1] - t.a[1]); fundoAte[k] = Math.max(fundoAte[k], t.meia - d); } else if (chaoDe[k] === MATO) chaoDe[k] = MARGEM; });
  for (const v of lagos){
    for (let j = 0; j < LADO; j++) for (let i = 0; i < LADO; i++){
      const x = i - METADE + .5, z = j - METADE + .5; let d = false;
      for (let a = 0, b = v.length - 1; a < v.length; b = a++){ const [xa, za] = v[a], [xb, zb] = v[b]; if ((za > z) !== (zb > z) && x < (xb - xa) * (z - za) / (zb - za) + xa) d = !d; }
      if (d){ chaoDe[j * LADO + i] = AGUA; fundoAte[j * LADO + i] = 4; }
    }
  }
  const URBANA = t => t.tipo !== 'track' && t.tipo !== 'service' && !t.terra && !t.tipo.startsWith('motorway');
  for (const t of trechos) if (URBANA(t)) pinta(t, t.meia + 2.1, k => { if (chaoDe[k] === MATO) chaoDe[k] = CALCADA; });
  const pontes = new Uint8Array(LADO * LADO);
  for (const t of trechos) pinta(t, t.meia, k => { if (chaoDe[k] === AGUA || pontes[k]) pontes[k] = 1; chaoDe[k] = t.terra ? TERRA : ASFALTO; });

  /* ---------------------------------------------------------------- onde cabe construção */
  const rets = [];
  const retDe = (x, z, hx, hz) => ({x0:x - hx, x1:x + hx, z0:z - hz, z1:z + hz});
  const cruza = (p, q, f) => p.x0 < q.x1 + f && p.x1 > q.x0 - f && p.z0 < q.z1 + f && p.z1 > q.z0 - f;
  function cabe(q, aceita = [MATO], entre = N.entre){
    if (q.x0 < -MEIO + 1 || q.x1 > MEIO - 1 || q.z0 < -MEIO + 1 || q.z1 > MEIO - 1) return false;
    if (rets.some(o => cruza(q, o, entre))) return false;
    const nx = Math.max(1, Math.ceil(q.x1 - q.x0 - .2)), nz = Math.max(1, Math.ceil(q.z1 - q.z0 - .2));
    for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) if (!aceita.includes(em(q.x0 + .1 + (q.x1 - q.x0 - .2) * i / nx, q.z0 + .1 + (q.z1 - q.z0 - .2) * j / nz))) return false;
    /* uma folga de 40 cm em volta: nada de parede ou barraca raspando em quem anda pelo asfalto */
    if (!aceita.includes(ASFALTO)){
      const g = {x0:q.x0 - .4, x1:q.x1 + .4, z0:q.z0 - .4, z1:q.z1 + .4}, mx_ = Math.ceil((g.x1 - g.x0) / .7), mz_ = Math.ceil((g.z1 - g.z0) / .7);
      for (let i = 0; i <= mx_; i++){ const x = g.x0 + (g.x1 - g.x0) * i / mx_; if (em(x, g.z0) === ASFALTO || em(x, g.z1) === ASFALTO) return false; }
      for (let j = 0; j <= mz_; j++){ const z = g.z0 + (g.z1 - g.z0) * j / mz_; if (em(g.x0, z) === ASFALTO || em(g.x1, z) === ASFALTO) return false; }
    }
    return true;
  }
  const medidas = (m, x, z, k) => retDe(x, z, (k % 2 ? m.d : m.w) / 2, (k % 2 ? m.w : m.d) / 2);
  const FRENTE = [[0, -1], [-1, 0], [0, 1], [1, 0]];          /* para onde olha a frente, em cada quarto de volta */
  const planta = [], nomes = [];

  /* 1) os pontos de referência: no lugar do mapa, ajustados para não ficarem em cima de rua */
  for (const [tipo, chave, nome, semente] of [['catedral', 'catedral', 'Catedral', 3], ['mercado_municipal', 'mercado', 'Mercado Municipal', 5]]){
    if (!REF[chave]) continue;
    const [px, pz] = paraCena(...REF[chave]); if (Math.abs(px) > MEIO - 8 || Math.abs(pz) > MEIO - 8) continue;
    const B = Construcoes.gerar(tipo, {semente});
    let melhor = null, nota = 1e9;
    for (const aceita of [[MATO, CALCADA], [MATO, CALCADA, PRACA], [MATO, CALCADA, ASFALTO, TERRA]]){
      for (let raio = 0; raio <= 46 && nota > raio; raio += 2) for (let a = 0; a < 6.28; a += raio ? 2.4 / raio : 7) for (let k = 0; k < 4; k++){
        const x = Math.round(px + Math.sin(a) * raio), z = Math.round(pz + Math.cos(a) * raio), q = medidas(B, x, z, k);
        if (!cabe(q, aceita, 1.5)) continue;
        /* melhor com a frente dando para uma rua */
        const [fx, fz] = FRENTE[k], meiaD = B.d / 2; let rua = 30;
        for (let d = 1; d < 30; d++) if (em(x + fx * (meiaD + d), z + fz * (meiaD + d)) === ASFALTO){ rua = d; break; }
        const n_ = raio + rua * .8;
        if (n_ < nota){ nota = n_; melhor = {x, z, k, q}; }
      }
      if (melhor) break;
    }
    if (!melhor) continue;
    rets.push(melhor.q); planta.push({tipo, x:melhor.x, z:melhor.z, k:melhor.k, semente, nome});
    const [fx, fz] = FRENTE[melhor.k], d = B.d / 2 + 5;
    nomes.push({nome, x:melhor.x + fx * d, z:melhor.z + fz * d, rumo:Math.atan2(-fx, -fz)});
    /* a praça em volta, com o calçamento em ondas, só onde havia chão livre */
    if (tipo === 'catedral') for (let x = melhor.q.x0 - 8; x < melhor.q.x1 + 8; x++) for (let z = melhor.q.z0 - 8; z < melhor.q.z1 + 8; z++){ const k = indice(x + .5, z + .5); if (k >= 0 && (chaoDe[k] === MATO || chaoDe[k] === CALCADA)) chaoDe[k] = PRACA; }
  }

  /* 2) as outras construções, de frente para as ruas */
  const [cx, cz] = paraCena(...REF.catedral);
  const noCentro = (x, z) => Math.hypot(x - cx, z - cz) < N.centro;
  /* [tipo, chance, máximo por quadra] */
  const NO_CENTRO = [['edificio', .2, 7], ['predio', .2, 99], ['conveniencia', .14, 99], ['eletronicos', .11, 99], ['sobrado', .08, 99], ['casa', .04, 99], ['supermercado', .07, 1], ['posto_saude', .04, 1], ['loja_armas', .04, 1], ['delegacia', .03, 1], ['hospital', .02, 1], ['oficina_mecanica', .02, 1], ['posto_combustivel', .01, 1]];
  const FORA = [['casa', .66, 99], ['abandonada', .2, 99], ['sobrado', .06, 99], ['conveniencia', .03, 1], ['oficina_mecanica', .03, 1], ['posto_combustivel', .02, 1]];
  const quantos = {};
  const sorteia = (lista, a) => { let s = 0; for (const [id, p, max] of lista){ s += p; if (a < s) return (quantos[id] || 0) < max ? id : null; } return null; };
  const COMERCIO = new Set(['conveniencia', 'eletronicos', 'supermercado', 'posto_saude', 'loja_armas', 'delegacia', 'hospital', 'oficina_mecanica', 'posto_combustivel']);
  const FECHAVEIS = {casa:1, abandonada:1, sobrado:1, edificio:1, predio:1, conveniencia:1, eletronicos:1};
  const vagas = [];
  for (const t of trechos){
    if (t.tipo.startsWith('motorway') || t.ponte) continue;
    const dx = t.b[0] - t.a[0], dz = t.b[1] - t.a[1], comp = Math.hypot(dx, dz); if (comp < 1) continue;
    const r = Math.atan2(dx, dz); if (Math.abs(Math.sin(2 * r)) > .92) continue;
    const aoLongoDeZ = Math.abs(dz) >= Math.abs(dx);
    for (let u = 1; u < comp; u += 2.4) for (const lado of [-1, 1]) vagas.push({x:t.a[0] + dx * u / comp, z:t.a[1] + dz * u / comp, aoLongoDeZ, lado, meia:t.meia});
  }
  vagas.sort((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z));
  let abertas = 0, fechadas = 0;
  for (const recuo of N.recuos) for (const v of vagas){
    if (fechadas >= N.fechadas && abertas >= N.abertas) break;
    const centro = d => { const afasta = v.meia + recuo + d / 2; return [v.x + (v.aoLongoDeZ ? v.lado * afasta : 0), v.z + (v.aoLongoDeZ ? 0 : v.lado * afasta)]; };
    const k = v.aoLongoDeZ ? (v.lado > 0 ? 1 : 3) : (v.lado > 0 ? 0 : 2);                    /* a frente olha de volta para a rua */
    const [px, pz] = centro(5.4); if (!cabe(retDe(px, pz, 2.7, 2.7))) continue;
    const central = noCentro(v.x, v.z);
    let tipo = sorteia(central ? NO_CENTRO : FORA, sorte(v.x, v.z, recuo * 3 | 0)) || (central ? 'edificio' : 'casa');
    const abre = abertas < N.abertas && (COMERCIO.has(tipo) || tipo === 'edificio' && sorte(v.x, v.z, 9) < .35 || sorte(v.x, v.z, 8) < .06);
    const semente = 1 + Math.floor(sorte(v.x, v.z, 4) * 99991);
    /* o que não couber no lote dá lugar a um menor: no centro, um prédio de dois andares ou uma lojinha */
    for (const id of tipo === 'casa' ? ['casa'] : central ? [tipo, 'predio', 'casa', 'conveniencia'] : [tipo, 'casa']){
      const T = Construcoes.TIPOS[id], [mx, mz] = centro(T.d[0]);
      if (!cabe(medidas({w:T.w[0], d:T.d[0]}, mx, mz, k))) continue;
      /* há um tanto de cada comércio aberto; passando disso, a loja vem lacrada */
      const aberta = abre && id === tipo && (quantos['aberta:' + id] || 0) < (id === 'edificio' ? 3 : 2);
      if (!aberta && (fechadas >= N.fechadas || !FECHAVEIS[id])) continue;
      /* as fechadas saem de poucos modelos (a semente repete): é isso que deixa a quadra leve */
      const s = aberta ? semente : 11 + (semente % (id === 'casa' ? 9 : 4)) * 13;
      const B = Construcoes.gerar(id, {semente:s}); if (!B) continue;
      const [x, z] = centro(B.d), q = medidas(B, x, z, k);
      if (!cabe(q)) continue;
      rets.push(q); planta.push({tipo:id, x, z, k, semente:s, fechada:!aberta});
      quantos[id] = (quantos[id] || 0) + 1;
      if (aberta){ abertas++; quantos['aberta:' + id] = (quantos['aberta:' + id] || 0) + 1; if (COMERCIO.has(id) || id === 'edificio'){ const [fx, fz] = FRENTE[k]; if (!nomes.some(o => o.nome === T.nome)) nomes.push({nome:T.nome, x:x + fx * (B.d / 2 + 2.2), z:z + fz * (B.d / 2 + 2.2), rumo:Math.atan2(-fx, -fz)}); } } else fechadas++;
      break;
    }
  }

  /* 3) as barracas e os pontos de ônibus, nas calçadas */
  const calcada = [];
  const FILA = ['ponto_onibus', 'barraca_lanche', 'barraca_frutas', 'ponto_simples', 'barraca_camelo', 'barraca_caldo', 'ponto_onibus', 'barraca_frutas', 'barraca_lanche', 'ponto_simples'];
  for (const v of vagas){
    if (calcada.length >= (Math.hypot(cx, cz) < N.centro ? 10 : 3)) break;
    if (sorte(v.x, v.z, 21) > .14) continue;
    const tipo = FILA[calcada.length % FILA.length], afasta = v.meia + .55 + Construcoes.TIPOS[tipo].d[0] / 2;
    const x = v.x + (v.aoLongoDeZ ? v.lado * afasta : 0), z = v.z + (v.aoLongoDeZ ? 0 : v.lado * afasta), k = v.aoLongoDeZ ? (v.lado > 0 ? 1 : 3) : (v.lado > 0 ? 0 : 2);
    const T = Construcoes.TIPOS[tipo], q = medidas({w:T.w[0], d:T.d[0]}, x, z, k);
    if (calcada.some(o => Math.hypot(o.x - x, o.z - z) < 16) || !cabe(q, [CALCADA, PRACA, MATO], .4)) continue;
    rets.push(q); calcada.push({tipo, x, z, k, semente:calcada.length + 1});
  }

  /* os carros largados no canto das ruas: os mesmos modelos da Garagem */
  const carros = [];
  if (typeof CarrosMundo === 'object' && typeof construirCarro === 'function'){
    for (const v of vagas){
      if (carros.length >= 7) break;
      if (v.lado < 0 && sorte(v.x, v.z, 61) < .5 || sorte(v.x, v.z, 62) > .1 || v.meia < 3) continue;
      const variante = CarrosMundo.variante(sorte(v.x, v.z, 63), sorte(v.x, v.z, 64)), T = CarrosMundo.tamanho(variante);
      const perto_ = Math.max(0, v.meia - T.w / 2 - .05), x = v.x + (v.aoLongoDeZ ? v.lado * perto_ : 0), z = v.z + (v.aoLongoDeZ ? 0 : v.lado * perto_);
      const rot = (v.aoLongoDeZ ? 0 : Math.PI / 2) + (sorte(v.x, v.z, 65) < .5 ? Math.PI : 0) + (sorte(v.x, v.z, 66) - .5) * .22;
      const q = medidas({w:T.w, d:T.d}, x, z, v.aoLongoDeZ ? 0 : 1);
      if (Math.abs(x) > MEIO - 8 || Math.abs(z) > MEIO - 8 || carros.some(c => Math.hypot(c.x - x, c.z - z) < 22) || !cabe(q, [ASFALTO, CALCADA, PRACA, MATO, TERRA], .4)) continue;
      rets.push(q); carros.push({x, z, rot, variante, cor:Math.floor(sorte(v.x, v.z, 67) * 6), w:T.w, d:T.d});
    }
  }

  /* ---------------------------------------------------------------- onde se começa: a rua mais perto do pedido */
  const livreNaRua = (x, z) => [ASFALTO, TERRA, CALCADA, PRACA].includes(em(x, z)) && [[.9, 0], [-.9, 0], [0, .9], [0, -.9], [.65, .65], [-.65, .65], [.65, -.65], [-.65, -.65]].every(([a, b]) => em(x + a, z + b) !== AGUA) && !rets.some(q => x > q.x0 - .7 && x < q.x1 + .7 && z > q.z0 - .7 && z < q.z1 + .7);
  const pe = numero('pe'), pn = numero('pn');
  const querido = pe !== null && pn !== null ? paraCena(pe, pn).map(v => Math.max(-MEIO + 6, Math.min(MEIO - 6, v))) : [0, 0];
  let inicio = {x:querido[0], z:querido[1], rumo:0};
  for (let raio = 0; raio < MEIO; raio += 1.5){ let achou = false; for (let a = 0; a < 6.28 && !achou; a += raio ? 1.5 / raio : 7){ const x = querido[0] + Math.sin(a) * raio, z = querido[1] + Math.cos(a) * raio; if (Math.abs(x) < MEIO - 5 && Math.abs(z) < MEIO - 5 && livreNaRua(x, z) && em(x, z) !== TERRA){ inicio = {x, z, rumo:Math.atan2(-x, -z)}; achou = true; } } if (achou) break; }
  const pontosDeRua = [];
  for (const t of trechos){ const len = Math.hypot(t.b[0] - t.a[0], t.b[1] - t.a[1]), n = Math.max(1, Math.round(len / 4)); for (let i = 0; i < n; i++){ const x = t.a[0] + (t.b[0] - t.a[0]) * i / n, z = t.a[1] + (t.b[1] - t.a[1]) * i / n; if (Math.abs(x) < MEIO - 3 && Math.abs(z) < MEIO - 3) pontosDeRua.push({x, z}); } }

  /* ---------------------------------------------------------------- o desenho do chão: quadrados vizinhos da mesma cor viram uma faixa */
  const CORES = [['#6F8A4A', '#688244', '#76904F'], ['#55575C', '#525459', '#585A5F'], ['#A8784C', '#A07247', '#AF7F52'], ['#A8A498', '#A29E92', '#ADA99D'], null, ['#8C7A52', '#83724C', '#957F57'], null];
  function corDe(i, j){
    const t = chaoDe[j * LADO + i], x = i - METADE, z = j - METADE;
    if (t === PRACA) return Math.floor((z + .5 + Math.sin((x + .5) * 1.15) * .75) / 1.1) % 2 ? '#3A3A3E' : '#D8D5C8';
    /* nos quadrados de rua vai a cor do entorno: quem desenha a rua são as faixas lisas */
    let base = t;
    if (t === ASFALTO || t === TERRA){
      base = MATO;
      for (let b = -2; b <= 2 && base === MATO; b++) for (let a = -2; a <= 2; a++){ const ii = i + a, jj = j + b; if (ii >= 0 && jj >= 0 && ii < LADO && jj < LADO && chaoDe[jj * LADO + ii] === CALCADA){ base = CALCADA; break; } }
    }
    return CORES[base][Math.floor(sorte((x >> 2) * 4, (z >> 2) * 4, 31) * 3)];
  }
  /* um quadrilátero deitado, sempre no mesmo sentido do chão */
  function deitado(q, v, cor){
    let area = 0; for (let k = 0; k < v.length; k++){ const a = v[k], b = v[(k + 1) % v.length]; area += a[0] * b[2] - b[0] * a[2]; }
    q.push({v:area < 0 ? v.slice().reverse() : v, n:[0, 1, 0], cor});
  }
  /* corta o trecho no quadrado que aparece (Liang e Barsky) */
  function cortado(a, b){
    const L = MEIO + ALEM, d = [b[0] - a[0], b[1] - a[1]]; let u0 = 0, u1 = 1;
    for (const [p, q_] of [[-d[0], a[0] + L], [d[0], L - a[0]], [-d[1], a[1] + L], [d[1], L - a[1]]]){
      if (Math.abs(p) < 1e-9){ if (q_ < 0) return null; continue; }
      const r = q_ / p; if (p < 0) u0 = Math.max(u0, r); else u1 = Math.min(u1, r);
    }
    return u1 - u0 > 1e-4 ? [[a[0] + d[0] * u0, a[1] + d[1] * u0], [a[0] + d[0] * u1, a[1] + d[1] * u1]] : null;
  }
  function faixa(q, a, b, meia, y, cor){
    const dx = b[0] - a[0], dz = b[1] - a[1], k = Math.hypot(dx, dz); if (k < .05) return;
    const nx = -dz / k * meia, nz = dx / k * meia;
    deitado(q, [[a[0] + nx, y, a[1] + nz], [b[0] + nx, y, b[1] + nz], [b[0] - nx, y, b[1] - nz], [a[0] - nx, y, a[1] - nz]], cor);
  }
  /* a ponta arredondada, para as curvas e esquinas não ficarem com dentes */
  function redonda(q, c, r, y, cor){
    if (Math.abs(c[0]) > MEIO + ALEM - r || Math.abs(c[1]) > MEIO + ALEM - r) return;
    const p = k => [c[0] + Math.sin(k * Math.PI / 5) * r, y, c[1] + Math.cos(k * Math.PI / 5) * r];
    for (let k = 0; k < 10; k += 2) deitado(q, [[c[0], y, c[1]], p(k), p(k + 1), p(k + 2)], cor);
  }
  const naAguaEm = (x, z) => em(x, z) === AGUA;
  function ruasLisas(q){
    /* a calçada, em pedaços de 3 m, pulando onde cairia sobre a água. Cada camada numa altura sua */
    for (const t of trechos){
      if (!URBANA(t)) continue;
      const c = cortado(t.a, t.b); if (!c) continue;
      const [a, b] = c, comp = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(comp / 3)), larga = t.meia + 2.05;
      const nx = -(b[1] - a[1]) / (comp || 1), nz = (b[0] - a[0]) / (comp || 1);
      for (let i = 0; i < n; i++){
        const p0 = [a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n], p1 = [a[0] + (b[0] - a[0]) * (i + 1) / n, a[1] + (b[1] - a[1]) * (i + 1) / n], m_ = [(p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2];
        if ([-larga + .3, 0, larga - .3].some(s => s && naAguaEm(m_[0] + nx * s, m_[1] + nz * s))) continue;
        faixa(q, p0, p1, larga, .004, '#A8A498');
        if (!naAguaEm(...p0)) redonda(q, p0, larga, .0038, '#A8A498');
      }
    }
    for (const [terra, y, cor] of [[1, .0065, '#A8784C'], [0, .009, '#55575C']]){
      for (const t of trechos){ if (!!t.terra !== !!terra) continue; const c = cortado(t.a, t.b); if (!c) continue; faixa(q, c[0], c[1], t.meia, y, cor); redonda(q, c[0], t.meia, y - .0002, cor); redonda(q, c[1], t.meia, y - .0002, cor); }
    }
    /* a faixa pontilhada no meio das ruas largas, fora dos cruzamentos */
    for (const t of trechos){
      if (t.terra || t.meia < 3.4) continue;
      const c = cortado(t.a, t.b); if (!c) continue;
      const [a, b] = c, comp = Math.hypot(b[0] - a[0], b[1] - a[1]); if (comp < 3) continue;
      const ux = (b[0] - a[0]) / comp, uz = (b[1] - a[1]) / comp;
      for (let s = 1; s + 1.5 < comp; s += 3.6){
        const x = a[0] + ux * (s + .75), z = a[1] + uz * (s + .75);
        const cruza_ = trechos.some(o => { if (o === t) return false; const ox = o.b[0] - o.a[0], oz = o.b[1] - o.a[1], k = Math.hypot(ox, oz) || 1; if (Math.abs((ox * uz - oz * ux) / k) < .4) return false; const v = Math.max(0, Math.min(1, ((x - o.a[0]) * ox + (z - o.a[1]) * oz) / (k * k))); return Math.hypot(x - o.a[0] - ox * v, z - o.a[1] - oz * v) < o.meia + 1.2; });
        if (!cruza_) faixa(q, [a[0] + ux * s, a[1] + uz * s], [a[0] + ux * (s + 1.5), a[1] + uz * (s + 1.5)], .075, .0115, '#E8C14A');
      }
    }
  }
  /* o terreno além da quadra: mato e água, em quadrados maiores */
  function alemDaQuadra(q){
    const L = METADE, F = MEIO + ALEM, p = 4;
    const molhado = (x, z) => aguas.some(t => { const dx = t.b[0] - t.a[0], dz = t.b[1] - t.a[1], k = dx * dx + dz * dz || 1, u = Math.max(0, Math.min(1, ((x - t.a[0]) * dx + (z - t.a[1]) * dz) / k)); return Math.hypot(x - t.a[0] - dx * u, z - t.a[1] - dz * u) < t.meia; });
    const quadro_ = (x0, x1, z0, z1) => { if (x1 - x0 < .01 || z1 - z0 < .01) return; const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2; q.push({v:[[x0, 0, z0], [x1, 0, z0], [x1, 0, z1], [x0, 0, z1]], n:[0, 1, 0], cor:molhado(mx, mz) ? '#3F7278' : CORES[MATO][Math.floor(sorte(Math.floor(mx / 4) * 4, Math.floor(mz / 4) * 4, 31) * 3)]}); };
    /* quatro faixas em volta do miolo, sem se sobrepor */
    for (const [x0, x1, z0, z1] of [[-F, F, -F, -L], [-F, F, L, F], [-F, -L, -L, L], [L, F, -L, L]])
      for (let x = x0; x < x1 - .01; x += p) for (let z = z0; z < z1 - .01; z += p) quadro_(x, Math.min(x1, x + p), z, Math.min(z1, z + p));
  }
  function chao(q){
    const quad = (v, n, cor) => q.push({v, n, cor});
    for (let j = 0; j < LADO; j++){
      let ini = 0, cor = null;
      const solta = i => { if (cor && i > ini){ const x0 = ini - METADE, x1 = i - METADE, z = j - METADE; quad([[x0, 0, z], [x1, 0, z], [x1, 0, z + 1], [x0, 0, z + 1]], [0, 1, 0], cor); } };
      for (let i = 0; i < LADO; i++){ const c = chaoDe[j * LADO + i] === AGUA ? null : corDe(i, j); if (c !== cor){ solta(i); ini = i; cor = c; } }
      solta(LADO);
    }
    alemDaQuadra(q);
    ruasLisas(q);
    /* o leito afundado e os barrancos: a água fica abaixo da rua */
    const FUNDO = -.75;
    for (let j = 0; j < LADO; j++) for (let i = 0; i < LADO; i++){
      const k = j * LADO + i; if (chaoDe[k] !== AGUA) continue;
      const x = i - METADE, z = j - METADE;
      quad([[x, FUNDO, z], [x + 1, FUNDO, z], [x + 1, FUNDO, z + 1], [x, FUNDO, z + 1]], [0, 1, 0], '#2E3A2C');
      for (const [dx, dz, a, b] of [[-1, 0, [x, z], [x, z + 1]], [1, 0, [x + 1, z + 1], [x + 1, z]], [0, -1, [x + 1, z], [x, z]], [0, 1, [x, z + 1], [x + 1, z + 1]]]){
        const ii = i + dx, jj = j + dz; if (ii < 0 || jj < 0 || ii >= LADO || jj >= LADO || chaoDe[jj * LADO + ii] === AGUA) continue;
        const ponte = pontes[jj * LADO + ii] || chaoDe[jj * LADO + ii] === ASFALTO;
        quad([[a[0], FUNDO, a[1]], [b[0], FUNDO, b[1]], [b[0], 0, b[1]], [a[0], 0, a[1]]], [-dx, 0, -dz], ponte ? '#7E7C74' : '#6E5A3A');
      }
    }
  }

  /* ---------------------------------------------------------------- a água: a lâmina parada (uma malha) e o que se mexe por cima */
  const NIVEL = -.18;
  const fundos = [];
  for (let k = 0; k < chaoDe.length; k++) if (chaoDe[k] === AGUA) fundos.push(k);
  let lamina = null, tempo = 0, antes = 0;
  function desenharAgua(api, jog){
    if (!fundos.length) return;
    if (!lamina){
      const q = [];
      for (const k of fundos){
        const i = k % LADO, j = (k / LADO) | 0, x = i - METADE, z = j - METADE;
        const beira = [[-1, 0], [1, 0], [0, -1], [0, 1]].some(([dx, dz]) => { const ii = i + dx, jj = j + dz; return ii >= 0 && jj >= 0 && ii < LADO && jj < LADO && chaoDe[jj * LADO + ii] !== AGUA; });
        /* mais claro na beira, mais escuro no meio, com manchas largas (e não quadrado por quadrado) */
        const fundura = Math.min(1, fundoAte[k] / 5), onda = Math.sin(x * .23 + Math.sin(z * .17) * 2) + Math.sin(z * .31 + x * .11);
        const cor = beira ? '#6E9C8C' : fundura < .3 ? (onda > .5 ? '#548A86' : '#4D817F') : fundura < .65 ? (onda > .5 ? '#3F7278' : '#396A71') : (onda > .5 ? '#31606B' : '#2C5964');
        api.bloco(q, x, x + 1, NIVEL - .02, NIVEL, z, z + 1, cor);
      }
      lamina = api.malha(q);
    }
    api.desenha(lamina, api.matriz([0, 0, 0]));
    const agora = performance.now() / 1000; tempo += Math.min(.1, agora - (antes || agora)); antes = agora;
    /* riscos de reflexo correndo a favor do rio, e a espuma na beira */
    let n = 0;
    for (const k of fundos){
      if (n >= 110) break;
      const i = k % LADO, j = (k / LADO) | 0, x = i - METADE + .5, z = j - METADE + .5;
      if (Math.abs(x - jog.x) > 34 || Math.abs(z - jog.z) > 34) continue;
      const a = sorte(x, z, 41);
      if (a > .09) continue;
      const fase = (tempo * (.35 + a * 2) + a * 37) % 1, forte = Math.sin(fase * Math.PI), rumo = fluxo[k], anda = (fase - .5) * 1.6;
      const px = x + Math.sin(rumo) * anda, pz = z + Math.cos(rumo) * anda;
      if (forte < .15 || em(px, pz) !== AGUA) continue;
      api.cubo([px, NIVEL + .006, pz], api.qy(rumo), [.055 + a * .5, .006, .25 + forte * .8], forte > .75 ? '#C4E0DC' : '#86B4B4', 1); n++;
    }
  }

  /* ---------------------------------------------------------------- o que segura o corpo, e o que fica solto */
  function montar({caixa, plantarArvore, decorado}){
    /* não se anda dentro do rio: a ponte é por onde se passa */
    for (let j = 0; j < LADO; j++){
      let ini = -1;
      for (let i = 0; i <= LADO; i++){
        const agua = i < LADO && chaoDe[j * LADO + i] === AGUA;
        if (agua && ini < 0) ini = i;
        if (!agua && ini >= 0){ caixa(ini - METADE, i - METADE, 1.05, j - METADE, j - METADE + 1, 'predio', {invisivel:true, liso:true, agarra:false, motivo:'a água é funda: procure uma ponte', semCorda:'não dá para usar a corda aqui'}); ini = -1; }
      }
    }
    /* o guarda-corpo das pontes */
    let postos = 0;
    for (let j = 1; j < LADO - 1; j++) for (let i = 1; i < LADO - 1; i++){
      if (!pontes[j * LADO + i] || postos > 600) continue;
      for (const [dx, dz] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) if (chaoDe[(j + dz) * LADO + i + dx] === AGUA){
        const x = i - METADE + .5 + dx * .46, z = j - METADE + .5 + dz * .46;
        caixa(x - (dx ? .05 : .5), x + (dx ? .05 : .5), .95, z - (dz ? .05 : .5), z + (dz ? .05 : .5), 'muro', {agarra:false, motivo:'é o guarda-corpo da ponte'}); postos++;
      }
    }
    for (const c of carros){
      decorado.push({id:'carro', modelo:'carro@' + c.variante, x:c.x, z:c.z, rot:c.rot, cor:c.cor});
      /* a colisão segue o carro mesmo torto: três pedaços ao longo dele */
      const dx = Math.sin(c.rot), dz = Math.cos(c.rot), parte_ = (c.d - .2) / 3;
      for (let i = -1; i <= 1; i++){
        const mx_ = c.x + dx * i * parte_, mz_ = c.z + dz * i * parte_, hx = Math.abs(dx) * parte_ / 2 + Math.abs(dz) * (c.w / 2 - .1), hz = Math.abs(dz) * parte_ / 2 + Math.abs(dx) * (c.w / 2 - .1);
        caixa(mx_ - hx, mx_ + hx, 1.35, mz_ - hz, mz_ + hz, 'predio', {invisivel:true, liso:true, motivo:'é um carro parado'});
      }
    }
    /* postes ao longo das ruas e árvores no que sobrou de mato */
    const livre = (x, z, f) => !rets.some(q => x > q.x0 - f && x < q.x1 + f && z > q.z0 - f && z < q.z1 + f);
    const postes = [];
    for (const v of vagas){
      if (postes.length >= 34) break;
      const x = v.x + (v.aoLongoDeZ ? v.lado * (v.meia + 1.25) : 0), z = v.z + (v.aoLongoDeZ ? 0 : v.lado * (v.meia + 1.25));
      if (v.lado < 0 || em(x, z) !== CALCADA || [[.6, 0], [-.6, 0], [0, .6], [0, -.6]].some(([a, b]) => em(x + a, z + b) === ASFALTO) || !livre(x, z, .5) || Math.hypot(x - inicio.x, z - inicio.z) < 2.5 || postes.some(p => Math.hypot(p.x - x, p.z - z) < 17)) continue;
      postes.push({x, z}); decorado.push({id:'poste', x, z, rot:0, cor:0}); caixa(x - .12, x + .12, 3.5, z - .12, z + .12, 'predio', {invisivel:true, agarra:false, motivo:'é um poste'});
    }
    const ESPECIES = ['arvore@0', 'arvore@1', 'ipe_amarelo@1', 'ipe_roxo@2', 'mangueira@0', 'arvore@2'];
    let arvores = 0, mato = 0;
    for (let t = 0; t < 2600 && (arvores < 34 || mato < 220); t++){
      const x = (sorte(t, 1, 51) - .5) * (LADO - 4), z = (sorte(t, 2, 52) - .5) * (LADO - 4), onde = em(x, z);
      if (onde !== MATO && onde !== MARGEM && onde !== PRACA || !livre(x, z, 1.6) || Math.hypot(x - inicio.x, z - inicio.z) < 4) continue;
      if (arvores < 34 && (onde !== PRACA || sorte(t, 3, 53) < .3) && [[1.4, 0], [-1.4, 0], [0, 1.4], [0, -1.4]].every(([a, b]) => em(x + a, z + b) === onde)){ plantarArvore(ESPECIES[t % ESPECIES.length], x, z, t); arvores++; }
      else if (mato < 220 && onde !== PRACA){ decorado.push({id:(t % 7 === 0 ? 'arbusto' : t % 9 === 0 ? 'flores' : 'capim') + '@' + t % 3, x, z, rot:t, cor:0}); mato++; }
    }
  }

  /* ---------------------------------------------------------------- seguir para a quadra vizinha */
  const PASSO = MEIO * 2 - 26;
  function endereco(e, n, mais = ''){ return '?cena&mapa=cidade&real=1&modo=' + (typeof Modo === 'object' && Modo.criativo ? 'criativo' : 'sobrevivencia') + '&e=' + Math.round(e) + '&n=' + Math.round(n) + (numero('tamanho') ? '&tamanho=' + numero('tamanho') : '') + mais; }
  /* na beirada: o endereço da quadra do outro lado, entrando no mesmo ponto da rua */
  function vizinha(x, z){
    const FOLGA = 5; if (Math.abs(x) < MEIO - FOLGA && Math.abs(z) < MEIO - FOLGA) return null;
    const dx = Math.abs(x) >= Math.abs(z) ? Math.sign(x) : 0, dz = dx ? 0 : Math.sign(z);
    const [e, n] = paraMapa(dx * PASSO, dz * PASSO), [pe_, pn_] = paraMapa(x + dx * 6, z + dz * 6);
    return {e, n, url:endereco(e, n, '&pe=' + Math.round(pe_) + '&pn=' + Math.round(pn_))};
  }

  const conta = {abertas:planta.filter(p => !p.fechada).length, fechadas:planta.filter(p => p.fechada).length, agua:fundos.length, trechos:trechos.length};
  return {ativo:true, MEIO, E:E0, N:N0, giro:GIRO, planta, calcada, carros, nomes, inicio, chao, montar, desenharAgua, vizinha, endereco, paraCena, paraMapa, pontosDeRua, em, AGUA, conta};
})();
