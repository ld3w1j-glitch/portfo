/* PLANTA DOS FORTES: onde ficam e como são os fortes de uma facção no mapa do bairro. Só formas e posições (sem tela):
   caixas que seguram corpo e tiro, blocos que se veem, portão, mastro da bandeira e o posto de cada defensor.
   Começa só pelos Donos do Asfalto (escolha do usuário). Os cargos são os da hierarquia aprovada na história.
   Cada forte varia conforme a semente. Números provisórios. Carregado depois de mapa-bairro.js e antes de cena.js. */
const FortesPlanta = (() => {
  const nada = {ativa:false, fortes:[], dentro:() => false, caixas:() => []};
  if (typeof MapaBairro !== 'object' || !MapaBairro.ativo) return nada;

  const FAC = 'asfalto', LIDER = 'Graxa', MURO = 2.2, GROSSO = .8, VAO = 3.4;
  const PRETO = '#17171A', GRAFITE = '#3A3D45', AMARELO = '#F2C230', BORRACHA = '#1B1C1F', ARO = '#8B9097', FERRUGEM = '#8A4A24', CHAPA = '#6C7078', MADEIRA = '#8A6136', LONA = '#5C5F52', PEDRA = '#7E8288';
  const CARROS = ['#6E2F2A', '#2F4E6E', '#8C8F82', '#3A3D45', '#A9A27C', '#4B5340'];
  /* nível: nome, metade do lado, e quem defende. 'elite' = usa a roupa de elite (a tática da facção) */
  const NIVEIS = [
    {id:'acampamento', nome:'Acampamento', meio:6, ang:14, longe:.36, minimo:30},
    {id:'povoado', nome:'Povoado', meio:7.5, ang:50, longe:.52, minimo:38},
    {id:'vilarejo', nome:'Vilarejo', meio:9, ang:14, longe:.74, minimo:52},
    {id:'reduto', nome:'Reduto de ' + LIDER, meio:12, ang:42, longe:.9, minimo:56, masmorra:true},
  ];
  const PILOTO = {papel:'olheiro', titulo:'piloto', vida:100}, COBRADOR = {papel:'frente', titulo:'cobrador', vida:100};
  const DONO_DE_POSTO = {papel:'chefe', titulo:'dono de posto (elite)', vida:170, elite:true, comandante:true};
  const COMBOIO = {papel:'chefe', titulo:'chefe do comboio (elite)', vida:190, elite:true, comandante:true};
  const GUARDA_DE_ELITE = {papel:'frente', titulo:'guarda de elite', vida:150, elite:true};
  const CHEFAO = {papel:'chefe', titulo:LIDER + ' · líder (chefão)', vida:320, elite:true, comandante:true, chefao:true, balas:8};

  function semente(texto){ let h = 2166136261; for (const ch of texto) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); let n = h >>> 0 || 1; return () => (n = (Math.imul(n, 1664525) + 1013904223) >>> 0) / 4294967296; }

  /* quarto de volta: o lado "sul" da planta (-z) vai para o lado k; o portão fica virado para o meio do mapa */
  const girar = (k, x, z) => k === 1 ? [z, -x] : k === 2 ? [-x, -z] : k === 3 ? [-z, x] : [x, z];
  const ladoDoPortao = (x, z) => { const alvos = [[0, -1], [-1, 0], [0, 1], [1, 0]]; let melhor = 0, nota = -1e9; alvos.forEach(([a, b], i) => { const v = a * -x + b * -z; if (v > nota){ nota = v; melhor = i; } }); return melhor; };

  function montar(nivel, ordem){
    const escala = MapaBairro.MEIO < 80 ? .85 : 1, meio = nivel.meio * escala;
    const limite = MapaBairro.MEIO - meio - 2, raio = Math.max(nivel.minimo, nivel.longe * MapaBairro.MEIO), a = nivel.ang * Math.PI / 180;
    const cx = Math.min(limite, raio * Math.sin(a)), cz = Math.min(limite, raio * Math.cos(a)), k = ladoDoPortao(cx, cz);
    const r = semente(FAC + ':' + nivel.id + ':' + Math.round(MapaBairro.MEIO));
    const um = lista => lista[Math.floor(r() * lista.length)];
    const F = {id:FAC + '-' + nivel.id, fac:FAC, nivel:ordem + 1, tipo:nivel.id, nome:nivel.nome, masmorra:!!nivel.masmorra, lider:LIDER, x:cx, z:cz, meio,
      visual:[], caixas:[], portao:null, postos:[], pintura:[], fogos:[]};
    /* do lugar na planta para a cena */
    const ponto = (x, z) => { const [a_, b_] = girar(k, x, z); return {x:cx + a_, z:cz + b_}; };
    const caixaGirada = (x0, x1, z0, z1) => { const p = ponto(x0, z0), q = ponto(x1, z1); return {x0:Math.min(p.x, q.x), x1:Math.max(p.x, q.x), z0:Math.min(p.z, q.z), z1:Math.max(p.z, q.z)}; };
    const bloco = (x0, x1, y0, y1, z0, z1, cor, onde = F.visual) => { const c = caixaGirada(x0, x1, z0, z1); onde.push([c.x0, c.x1, y0, y1, c.z0, c.z1, cor]); };
    const solido = (x0, x1, y1, z0, z1, motivo = 'é o muro do forte') => F.caixas.push({...caixaGirada(x0, x1, z0, z1), y1, motivo});
    const rumoPara = (de, para) => Math.atan2(para.x - de.x, para.z - de.z);

    /* ---- um pedaço de muro, de comprimento c, ao longo de X na planta, centrado em (x, z). deLado = gira para o eixo Z */
    function pedaco(x, z, c, deLado){
      const b = (a0, a1, y0, y1, p0, p1, cor, onde) => deLado ? bloco(x + p0, x + p1, y0, y1, z + a0, z + a1, cor, onde) : bloco(x + a0, x + a1, y0, y1, z + p0, z + p1, cor, onde);
      const h = c / 2 - .03, g = GROSSO / 2, tipo = um(['carros', 'carros', 'conteiner', 'pneus', 'chapa']);
      if (deLado) solido(x - g, x + g, MURO, z - c / 2, z + c / 2); else solido(x - c / 2, x + c / 2, MURO, z - g, z + g);
      if (tipo === 'carros'){
        /* dois carros empilhados: a lataria, a cabine e as rodas */
        for (const [y, cor] of [[0, um(CARROS)], [1.12, um(CARROS)]]){
          b(-h, h, y + .2, y + .72, -g + .02, g - .02, cor);
          b(-h * .55, h * .5, y + .72, y + 1.08, -g + .08, g - .08, cor);
          b(-h * .48, h * .43, y + .78, y + 1.0, -g + .06, g - .06, '#26313A');
          for (const s of [-1, 1]) b(s * h * .62 - .2, s * h * .62 + .2, y, y + .4, -g - .02, g + .02, BORRACHA);
        }
      } else if (tipo === 'conteiner'){
        b(-h, h, 0, MURO, -g + .05, g - .05, PRETO);
        for (let u = -h + .2; u < h - .15; u += .36) b(u, u + .12, .12, MURO - .14, -g + .02, g - .02, GRAFITE);
        b(-h - .005, h + .005, 1.45, 1.62, -g - .005, g + .005, AMARELO);
      } else if (tipo === 'pneus'){
        const larg = (h * 2) / 3;
        for (let i = 0; i < 3; i++) for (let j = 0; j < 7; j++){
          const u = -h + i * larg, encolhe = j % 2 ? .05 : .02;
          b(u + encolhe, u + larg - encolhe, j * .315, j * .315 + .29, -g + encolhe, g - encolhe, j === 4 ? AMARELO : BORRACHA);
        }
      } else {
        for (let u = -h; u < h - .1; u += h * 2 / 4) b(u + .01, u + h * 2 / 4 - .01, 0, MURO - r() * .22, -g + .18, g - .18, um([CHAPA, FERRUGEM, GRAFITE, CHAPA]));
        for (const u of [-h + .06, 0, h - .18]) b(u, u + .12, 0, MURO + .1, -g + .08, g - .08, MADEIRA);
      }
      /* a sua pintura, por cima da antiga: só aparece depois que o forte é tomado */
      b(-h * .8, h * .8, .95, 1.2, -g - .05, g + .05, '#F16A32', F.pintura);
    }
    /* um lado do muro, de a até b, com um vão opcional no meio */
    function lado(fixo, de, ate, deLado, vao){
      const trechos = vao ? [[de, -VAO / 2], [VAO / 2, ate]] : [[de, ate]];
      for (const [i0, i1] of trechos){
        const n = Math.max(1, Math.round((i1 - i0) / 2.5)), c = (i1 - i0) / n;
        for (let i = 0; i < n; i++){ const m = i0 + c * (i + .5); if (deLado) pedaco(fixo, m, c, true); else pedaco(m, fixo, c, false); }
      }
    }
    /* o quadrado do muro. portaoEm = 'sul' ou 'norte' (na planta). Os lados de pé param onde os deitados começam */
    function cerca(m, portaoEm){
      lado(-m, -m - GROSSO / 2, m + GROSSO / 2, false, portaoEm === 'sul');
      lado(m, -m - GROSSO / 2, m + GROSSO / 2, false, portaoEm === 'norte');
      lado(-m, -m + GROSSO / 2, m - GROSSO / 2, true, false);
      lado(m, -m + GROSSO / 2, m - GROSSO / 2, true, false);
      /* os dois postes do portão, com o emblema em cima */
      const z = portaoEm === 'sul' ? -m : m;
      for (const s of [-1, 1]){ bloco(s * (VAO / 2 + .12) - .12, s * (VAO / 2 + .12) + .12, 0, MURO + .75, z - .12 - GROSSO / 2, z + .12 - GROSSO / 2, PRETO); bloco(s * (VAO / 2 + .12) - .2, s * (VAO / 2 + .12) + .2, MURO + .75, MURO + 1.15, z - .2 - GROSSO / 2, z + .2 - GROSSO / 2, AMARELO); }
    }

    /* ---- o que tem dentro ---- */
    function barraca(x, z){
      const cor = um([LONA, GRAFITE, '#6A5A3C']);
      for (let i = 0; i < 4; i++){ const l = 1.1 - i * .26; bloco(x - l, x + l, i * .34, (i + 1) * .34, z - .95 + i * .015, z + .95 - i * .015, cor); }
      bloco(x - .16, x + .16, 1.36, 1.44, z - .98, z + .98, AMARELO);
      bloco(x - .32, x + .32, 0, .7, z - .97, z - .9, PRETO);
      solido(x - 1.05, x + 1.05, 1.3, z - .9, z + .9, 'é uma barraca');
    }
    function fogueira(x, z){
      for (const [a_, b_] of [[-.34, 0], [.34, 0], [0, -.34], [0, .34], [-.24, -.24], [.24, .24], [-.24, .24], [.24, -.24]]) bloco(x + a_ - .09, x + a_ + .09, 0, .14, z + b_ - .09, z + b_ + .09, PEDRA);
      bloco(x - .26, x + .26, .02, .1, z - .06, z + .06, MADEIRA); bloco(x - .06, x + .06, .1, .18, z - .24, z + .24, '#6E4B2C');
      F.fogos.push(ponto(x, z));
    }
    function tambor(x, z){
      bloco(x - .26, x + .26, 0, .86, z - .26, z + .26, um([PRETO, '#2F4E6E', FERRUGEM]));
      for (const y of [.2, .6]) bloco(x - .275, x + .275, y, y + .07, z - .275, z + .275, AMARELO);
      solido(x - .26, x + .26, .86, z - .26, z + .26, 'é um tambor');
    }
    function pilhaDePneus(x, z){
      const alto = 2 + Math.floor(r() * 3);
      for (let j = 0; j < alto; j++){ bloco(x - .36, x + .36, j * .23, j * .23 + .2, z - .36, z + .36, BORRACHA); bloco(x - .14, x + .14, j * .23 + .2, j * .23 + .215, z - .14, z + .14, ARO); }
      solido(x - .36, x + .36, alto * .23, z - .36, z + .36, 'é uma pilha de pneus');
    }
    function barraco(x, z){
      const w = 1.5, d = 1.2, parede = um([CHAPA, FERRUGEM, MADEIRA]);
      for (const [x0, x1, z0, z1] of [[-w, w, d - .14, d], [-w, -w + .14, -d, d - .14], [w - .14, w, -d, d - .14]]){ bloco(x + x0, x + x1, 0, 2.05, z + z0, z + z1, parede); solido(x + x0, x + x1, 2.05, z + z0, z + z1, 'é um barraco'); }
      bloco(x - w - .2, x + w + .2, 2.05, 2.2, z - d - .25, z + d + .15, GRAFITE);
      bloco(x - w - .21, x + w + .21, 2.06, 2.14, z - d - .26, z - d - .2, AMARELO);
      bloco(x - .8, x + .8, 0, .45, z + .4, z + .95, MADEIRA);
    }
    function torre(x, z){
      for (const [a_, b_] of [[-.7, -.7], [.7, -.7], [-.7, .7], [.7, .7]]){ bloco(x + a_ - .09, x + a_ + .09, 0, 3.1, z + b_ - .09, z + b_ + .09, MADEIRA); solido(x + a_ - .09, x + a_ + .09, 3.1, z + b_ - .09, z + b_ + .09, 'é a perna da torre'); }
      bloco(x - .95, x + .95, 3.1, 3.24, z - .95, z + .95, GRAFITE);
      for (const s of [-1, 1]){ bloco(x - .95, x + .95, 3.62, 3.72, z + s * .89 - .04, z + s * .89 + .04, MADEIRA); bloco(x + s * .89 - .04, x + s * .89 + .04, 3.62, 3.72, z - .85, z + .85, MADEIRA); }
      bloco(x - 1.05, x + 1.05, 4.6, 4.74, z - 1.05, z + 1.05, PRETO); bloco(x - 1.06, x + 1.06, 4.62, 4.68, z - 1.06, z + 1.06, AMARELO);
      for (const [a_, b_] of [[-.8, -.8], [.8, .8], [-.8, .8], [.8, -.8]]) bloco(x + a_ - .05, x + a_ + .05, 3.24, 4.6, z + b_ - .05, z + b_ + .05, MADEIRA);
    }
    function galpao(x, z, w, d){
      for (const a_ of [-w, 0, w]) for (const b_ of [-d, d]){ bloco(x + a_ - .11, x + a_ + .11, 0, 3.15, z + b_ - .11, z + b_ + .11, CHAPA); solido(x + a_ - .11, x + a_ + .11, 3.15, z + b_ - .11, z + b_ + .11, 'é a coluna do galpão'); }
      bloco(x - w - .35, x + w + .35, 3.15, 3.32, z - d - .35, z + d + .35, PRETO);
      bloco(x - w - .36, x + w + .36, 3.18, 3.28, z - d - .36, z - d - .3, AMARELO);
      for (let u = -w; u < w; u += .9) bloco(x + u + .05, x + u + .5, 3.32, 3.38, z - d - .2, z + d + .2, GRAFITE);
      /* a bancada da oficina, encostada atrás */
      bloco(x - w * .7, x + w * .7, 0, .85, z + d - .75, z + d - .2, MADEIRA); solido(x - w * .7, x + w * .7, .85, z + d - .75, z + d - .2, 'é a bancada');
      for (const u of [-.8, -.1, .6]) bloco(x + u, x + u + .35, .85, .95 + r() * .2, z + d - .62, z + d - .35, um([FERRUGEM, ARO, GRAFITE]));
    }
    function bombas(x, z){
      bloco(x - 1.4, x + 1.4, 0, .12, z - .5, z + .5, PEDRA);
      for (const s of [-.75, .75]){ bloco(x + s - .25, x + s + .25, .12, 1.35, z - .2, z + .2, AMARELO); bloco(x + s - .17, x + s + .17, .85, 1.18, z - .215, z + .215, PRETO); solido(x + s - .25, x + s + .25, 1.35, z - .2, z + .2, 'é uma bomba de combustível'); }
    }
    const posto = (x, z, quem) => { const p = ponto(x, z), porta = ponto(0, -meio); F.postos.push({...quem, x:p.x, z:p.z, rumo:rumoPara(p, porta)}); };
    const m = meio, e = m - 1.7;                          /* e = encostado no muro, por dentro */

    cerca(m, 'sul');
    if (nivel.id === 'acampamento'){
      barraca(-m * .52, m * .45); barraca(m * .52, m * .45);
      fogueira(0, m * .1); tambor(-e, -m * .35); tambor(-e + .65, -m * .35); pilhaDePneus(e, -m * .3); pilhaDePneus(e, m * .05);
      posto(-1.3, -m * .55, PILOTO); posto(1.8, m * .05, COBRADOR); posto(0, m * .62, DONO_DE_POSTO);
    } else if (nivel.id === 'povoado'){
      barraco(-m * .5, m * .55); barraco(m * .5, m * .55); torre(e - .2, -e + .2);
      fogueira(-.2, m * .05); barraca(-m * .6, -m * .15);
      for (const [a_, b_] of [[e, 0], [e, .7], [-e, -e], [-e + .65, -e]]) tambor(a_, b_);
      pilhaDePneus(-e, e - .2);
      posto(-1.6, -m * .62, PILOTO); posto(2.2, -m * .3, COBRADOR); posto(-2.4, m * .15, COBRADOR); posto(0, m * .4, DONO_DE_POSTO);
    } else if (nivel.id === 'vilarejo'){
      galpao(0, m * .55, m * .42, m * .22); barraco(-m * .62, -m * .05); barraco(m * .62, -m * .05);
      torre(-e + .2, -e + .2); torre(e - .2, -e + .2); bombas(0, -m * .12); fogueira(-m * .55, m * .55);
      for (const [a_, b_] of [[e, e], [e - .65, e], [-e, e]]) tambor(a_, b_);
      pilhaDePneus(e, m * .3); pilhaDePneus(-e, m * .3);
      posto(-1.8, -m * .65, PILOTO); posto(1.8, -m * .65, PILOTO); posto(-m * .3, m * .05, COBRADOR); posto(m * .3, m * .12, COBRADOR); posto(0, m * .42, COMBOIO);
    } else {
      /* a masmorra: muro de dentro com a passagem do lado oposto ao portão — tem de dar a volta */
      const d = m * .56;
      cerca(d, 'norte');
      galpao(0, -d * .35, d * .62, d * .34);
      torre(-e + .1, -e + .1); torre(e - .1, -e + .1); torre(-e + .1, e - .1); torre(e - .1, e - .1);
      bombas(0, -(m + d) / 2 - .1);
      for (const s of [-1, 1]){ pilhaDePneus(s * (d + 1.1), 0); tambor(s * (m + d) / 2, d * .55); tambor(s * (m + d) / 2 + .65 * s, d * .55); }
      fogueira(d * .55, d * .45);
      posto(-(m + d) / 2, -(m + d) / 2 + 1.4, COBRADOR); posto((m + d) / 2, -(m + d) / 2 + 1.4, COBRADOR);
      posto(-(m + d) / 2, d * .15, PILOTO); posto((m + d) / 2, d * .15, COMBOIO);
      posto(-1.8, d * .35, GUARDA_DE_ELITE); posto(1.8, d * .35, GUARDA_DE_ELITE); posto(0, d * .14, CHEFAO);
      F.bau = ponto(-d * .45, -d * .5);
      /* o portão da masmorra, fechado até os outros três serem tomados */
      const g = {...caixaGirada(-VAO / 2, VAO / 2, -m - .18, -m + .18), y1:MURO, motivo:'é o portão da masmorra, trancado'};
      const folha = [];
      bloco(-VAO / 2 + .02, VAO / 2 - .02, 0, MURO - .05, -m - .09, -m + .09, GRAFITE, folha);
      for (let u = -VAO / 2 + .2; u < VAO / 2 - .2; u += .42) bloco(u, u + .12, .1, MURO - .18, -m - .12, -m + .12, PRETO, folha);
      for (const y of [.55, 1.45]) bloco(-VAO / 2 + .02, VAO / 2 - .02, y, y + .16, -m - .135, -m + .135, AMARELO, folha);
      bloco(-.17, .17, .92, 1.26, -m - .2, -m + .2, '#C9A24B', folha);
      F.portao = {caixa:g, visual:folha};
    }
    /* o mastro da bandeira, e o lugar por onde se chega */
    F.mastro = ponto(nivel.masmorra ? 0 : -m * .28, nivel.masmorra ? m * .2 : m * .2);
    F.entrada = ponto(0, -m - 1.6); F.portaoEm = ponto(0, -m); F.longe = ponto(0, -m - 22);
    bloco(nivel.masmorra ? -.09 : -m * .28 - .09, nivel.masmorra ? .09 : -m * .28 + .09, 0, 4.6, m * .2 - .09, m * .2 + .09, ARO);
    if (F.bau){ const b = F.bau; F.visual.push([b.x - .45, b.x + .45, 0, .5, b.z - .3, b.z + .3, MADEIRA], [b.x - .47, b.x + .47, .5, .62, b.z - .32, b.z + .32, '#6E4B2C'], [b.x - .08, b.x + .08, .3, .56, b.z - .335, b.z + .335, AMARELO]); }
    return F;
  }

  const fortes = NIVEIS.map(montar);
  /* dentro do terreno de um forte (com folga): ali o bairro não põe casa, lixo nem árvore */
  const dentro = (x, z, folga = 0) => fortes.some(f => Math.abs(x - f.x) < f.meio + 1 + folga && Math.abs(z - f.z) < f.meio + 1 + folga);
  const caixas = () => fortes.flatMap(f => f.caixas);
  return {ativa:true, FAC, LIDER, MURO, fortes, dentro, caixas};
})();
