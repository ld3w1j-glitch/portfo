/* ACAMPAMENTO (pedido do usuário): quem toma um ponto não levanta bandeira: começa um acampamento e o desenvolve aos
   poucos. Primeiro sai atrás de recurso (madeira, pedra, pano); depois sobe de nível:
     1 fogueira · 2 camas (cada um monta a sua) · 3 depósito e bancada · 4 paredes de tora
   Cada um procura a própria comida e água (sobrevivencia.js). Sem gente ou sem material, a obra para. Longe de você, o
   acampamento cresce sozinho, devagar. Se o ponto muda de dono, o acampamento do antigo se desfaz.
   Números PROVISÓRIOS. Carregado depois de oficina.js e sobrevivencia.js. */
const Acampamento = (() => {
  if (typeof NPCCena !== 'object' || !NPCCena || typeof Sobrevivencia !== 'object' || !Sobrevivencia) return null;
  const SOB = Sobrevivencia;
  const S = () => NPCCena.estado();
  const f = () => NPCCena.ferramentas();
  const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  const sorte = (a, b) => a + Math.random() * (b - a);
  const um = l => l[Math.floor(Math.random() * l.length)];
  const noLab = () => typeof Cena === 'object' && Cena.nomeDoMapa === 'laboratorio';
  const oficina = () => typeof Oficina === 'object' && Oficina ? Oficina : null;
  const energia = () => typeof Energia === 'object' && Energia ? Energia : null;

  const N = {
    custo:{fogueira:{madeira:4, pedra:3}, cama:{madeira:2, pano:1}, deposito:{madeira:6, pedra:3, pano:2}, muro:{madeira:3, pedra:1}},
    leva:{coletar:7, fogueira:9, cama:10, deposito:12, muro:9, lenha:3, entregar:1.2},
    porViagem:2, muros:4, raioDoMuro:6.6, membro:28,
    longe:40,                       /* longe de você: a cada tantos segundos chega um punhado de material */
    gente:4,                        /* quantas camas um acampamento sem ninguém por perto considera */
  };
  const NIVEIS = ['recém-tomado', 'fogueira acesa', 'camas montadas', 'depósito e bancada', 'cercado de toras'];
  const RECURSOS = ['madeira', 'pedra', 'pano'];
  /* onde ficam os muros: um de cada lado, com os cantos abertos para passar */
  const LADOS = [[1, 0, true], [-1, 0, true], [0, 1, false], [0, -1, false]];

  const CHAVE = typeof Modo === 'object' ? Modo.chave('wo-acampamentos') : 'wo-acampamentos';
  let campos = new Map(), relogio = 0, salvarEm = 0, primeiraVez = true, guardado = {};
  try { guardado = JSON.parse(localStorage.getItem(CHAVE)) || {}; } catch (e){}
  const salvar = () => {
    if (noLab()) return;
    try { localStorage.setItem(CHAVE, JSON.stringify(Object.fromEntries([...campos].map(([id, c]) => [id, {fac:c.fac, nivel:c.nivel, pilha:c.pilha, camas:c.camas.map(k => [k.x, k.z, k.rot]), muros:c.muros}])))); } catch (e){}
  };

  function novo(id, fac, x, z, nivel = 0, mais = {}){
    const c = {id, fac, x, z, nivel, pilha:{madeira:0, pedra:0, pano:0}, camas:[], muros:0, fontes:null, longeT:0, ativo:false, membros:[], obraNaBase:null, ...mais};
    campos.set(id, c); return c;
  }
  /* os pontos que as facções já tinham no começo da guerra estão com fogueira e camas */
  function jaEstabelecido(c){
    c.nivel = 2; for (let k = 0; k < N.gente; k++) c.camas.push(lugarDaCama(c, k));
  }
  function lugarDaCama(c, k){
    const a = .7 + k * 6.2832 / Math.max(6, c.camas.length + 1) + k * .02, r = 2.7;
    const x = c.x + Math.sin(a) * r, z = c.z + Math.cos(a) * r;
    return {x, z, rot:Math.atan2(c.x - x, c.z - z)};
  }
  function desfazer(c){
    const E = energia(); if (E){ const l = E.postos(); for (let k = l.length - 1; k >= 0; k--) if (l[k].doCampo === c.id) l.splice(k, 1); }
    const O = oficina(); if (O) for (const p of [...O.paredes()]) if (p.dono === 'campo:' + c.id) O.removerParede(p);
    for (const n of S().lista) if (n.campo === c.id){ n.campo = null; n.cama = null; }
    campos.delete(c.id);
  }
  /* os donos vêm da guerra por território; ponto de facção sem acampamento ganha um */
  function conferirPontos(){
    if (typeof Guerra !== 'object' || !Guerra?.ativa) return;
    const E = Guerra.estado();
    for (const z of Guerra.zonas){
      const dono = E.donos[z.id], faccao = NPCs.IDS.includes(dono) && !(S().dono?.fac === dono), c = campos.get(z.id);
      if (c && (!faccao || c.fac !== dono)){ desfazer(c); }
      if (!faccao || campos.has(z.id)) continue;
      const g = guardado[z.id], n = novo(z.id, dono, z.x, z.z);
      if (g && g.fac === dono){
        n.nivel = Math.max(0, Math.min(4, g.nivel | 0)); n.muros = Math.max(0, Math.min(N.muros, g.muros | 0));
        for (const r of RECURSOS) n.pilha[r] = Math.max(0, Math.min(99, g.pilha?.[r] | 0));
        n.camas = (g.camas || []).slice(0, 12).filter(k => Array.isArray(k) && k.every(Number.isFinite)).map(([x, z_, rot]) => ({x, z:z_, rot}));
        delete guardado[z.id];
      } else if (primeiraVez && !Object.keys(guardado).length) jaEstabelecido(n);
      else SOB.contar(NPCs.nomeDaFaccao(dono) + ' começou um acampamento em ' + z.nome);
    }
    primeiraVez = false;
  }

  /* ---------------------------------------------------------------- o que falta e o que vem agora */
  const camasQuePrecisa = c => Math.max(2, Math.min(8, c.ativo ? c.membros.length : N.gente));
  function meta(c){
    if (c.nivel === 0) return {tipo:'fogueira', custo:N.custo.fogueira};
    if (c.nivel === 1) return {tipo:'cama', custo:N.custo.cama};
    if (c.nivel === 2) return {tipo:'deposito', custo:N.custo.deposito};
    if (c.nivel === 3) return {tipo:'muro', custo:N.custo.muro};
    return null;
  }
  const paga = (c, custo) => Object.entries(custo).every(([r, q]) => c.pilha[r] >= q);
  const cobrar = (c, custo, volta = 1) => { for (const [r, q] of Object.entries(custo)) c.pilha[r] += -q * volta; };
  const falta = (c, custo) => Object.entries(custo).map(([r, q]) => [r, q - c.pilha[r]]).filter(p => p[1] > 0).sort((a, b) => b[1] - a[1]);
  function subiu(c){
    const antes = c.nivel;
    if (c.nivel === 1 && c.camas.length >= camasQuePrecisa(c)) c.nivel = 2;
    if (c.nivel === 3 && c.muros >= N.muros) c.nivel = 4;
    if (c.nivel !== antes) anunciar(c);
  }
  function anunciar(c){
    SOB.contar(NPCs.nomeDaFaccao(c.fac) + ': acampamento no nível ' + c.nivel + ' (' + NIVEIS[c.nivel] + ')');
    if (dist(c, f().api.jog) < 35) f().api.aviso('⛺ ' + NPCs.nomeDaFaccao(c.fac) + ': acampamento nível ' + c.nivel + ' — ' + NIVEIS[c.nivel], 3);
    salvar();
  }
  /* uma etapa ficou pronta */
  function construiu(c, tipo, quem){
    if (tipo === 'fogueira'){ c.nivel = 1; garantirFogo(c); anunciar(c); }
    else if (tipo === 'cama'){
      const k = lugarDaCama(c, c.camas.length); c.camas.push(k);
      if (quem){ quem.cama = k; quem.balao = {texto:um(['Minha cama tá pronta.', 'Agora sim dá pra deitar.', 'Essa é minha, hein.']), t:2.6}; }
      subiu(c);
    } else if (tipo === 'deposito'){ c.nivel = 3; anunciar(c); }
    else if (tipo === 'muro'){ c.muros++; garantirMuros(c); subiu(c); }
    salvar();
  }
  function garantirFogo(c){
    const E = energia(); if (!E || c.nivel < 1 || E.postos().some(p => p.doCampo === c.id)) return;
    E.postos().push({tipo:'fogueira', x:c.x, z:c.z, rot:0, tanque:600, ligado:true, barulho:0, aviso:0, pisca:0, doCampo:c.id});
  }
  const fogoDe = c => energia()?.postos().find(p => p.doCampo === c.id) || null;
  function lugarDoMuro(c, k){ const [sx, sz, deitada] = LADOS[k]; return {x:c.x + sx * N.raioDoMuro, z:c.z + sz * N.raioDoMuro, deitada}; }
  function garantirMuros(c){
    const O = oficina(); if (!O) return;
    for (let k = 0; k < c.muros; k++){
      const q = lugarDoMuro(c, k);
      if (O.paredes().some(p => p.dono === 'campo:' + c.id && Math.hypot(p.x - q.x, p.z - q.z) < .5)) continue;
      /* só onde há espaço, e nunca em cima de alguém */
      if (!NPCCena.livre(q.x, q.z) || Cena.casaEm?.(q.x, q.z) || dist(q, f().api.jog) < 1.6 || S().lista.some(n => NPCs.vivo(n) && dist(n, q) < 1.2)) continue;
      O.porParede(q.x, q.z, q.deitada, 'campo:' + c.id);
    }
  }

  /* ---------------------------------------------------------------- de onde sai o material */
  function pontoLivre(c, a, de, ate){
    for (let k = 0; k < 40; k++){
      const g = a + sorte(-.7, .7) + (k > 20 ? sorte(-2, 2) : 0), r = sorte(de, ate), q = {x:c.x + Math.sin(g) * r, z:c.z + Math.cos(g) * r};
      if (NPCCena.livre(q.x, q.z) && NPCCena.passaReto(c, q)) return q;
    }
    return {x:c.x + Math.sin(a) * de * .6, z:c.z + Math.cos(a) * de * .6};
  }
  function prepararFontes(c){
    if (c.fontes) return;
    const base = Math.random() * 6.28;
    c.fontes = {madeira:pontoLivre(c, base, 8, 13), pano:pontoLivre(c, base + 1.6, 7, 12), comida:pontoLivre(c, base + 3.1, 8, 13), agua:pontoLivre(c, base + 4.7, 7, 12)};
    c.base = pontoLivre(c, base + .8, 3.9, 4.6);                    /* onde juntam o material */
  }
  /* onde um membro procura comida e água (sobrevivencia.js) */
  function fonte(n, coisa){
    const c = campos.get(n.campo);
    return c?.fontes && dist(n, c) < N.membro + 12 ? c.fontes[coisa] || null : null;
  }
  function ondeColetar(c, recurso){
    if (recurso === 'madeira'){
      const a = (Cena.arvores?.() || []).filter(x => x.estado === 'de pe' && dist(x, c) < 32).sort((p, q) => dist(p, c) - dist(q, c))[0];
      if (a) return {x:a.x + (c.x > a.x ? .75 : -.75), z:a.z, olhar:a, arvore:a};
      return {...c.fontes.madeira};
    }
    if (recurso === 'pedra'){
      const O = oficina(); if (!O) return {...c.fontes.pano};
      let r = O.rochas().filter(x => x.tipo === 'pedra' && x.nasce >= 1 && dist(x, c) < 32).sort((p, q) => dist(p, c) - dist(q, c))[0];
      if (!r){ const q = pontoLivre(c, Math.random() * 6.28, 9, 14); r = O.brotar('pedra', q.x, q.z, true); }        /* acharam uma pedra boa ali perto */
      const d = dist(r, c) || 1;
      return {x:r.x + (c.x - r.x) / d * .85, z:r.z + (c.z - r.z) / d * .85, olhar:r, rocha:r};
    }
    return {...c.fontes[recurso]};
  }

  /* ---------------------------------------------------------------- o trabalho de cada um */
  const fazendo = (c, tipo, recurso) => c.membros.filter(n => n.acao?.obra === tipo && (!recurso || n.acao.recurso === recurso)).length;
  const rumoAte = (de, ate) => Math.atan2(ate.x - de.x, ate.z - de.z);
  const pressa = () => noLab() ? .6 : 1;
  function tarefa(n, mais){ SOB.comecar(n, 'tarefa', {...mais, dura:mais.dura * pressa()}); }
  function entregar(c, n){
    const g = n.carga;
    tarefa(n, {obra:'entregar', nome:'levando ' + g.tipo + ' para o acampamento', onde:{x:c.base.x, z:c.base.z}, chega:.9, dura:N.leva.entregar, pose:'armar',
      fim:m => { if (!m.carga) return; c.pilha[m.carga.tipo] += m.carga.q; m.carga = null; salvar(); }});
  }
  function coletar(c, n, recurso){
    const onde = ondeColetar(c, recurso), bate = recurso === 'madeira' || recurso === 'pedra';
    tarefa(n, {obra:'coletar', recurso, nome:'buscando ' + recurso, onde:{x:onde.x, z:onde.z}, rumo:onde.olhar ? rumoAte(onde, onde.olhar) : undefined, dura:N.leva.coletar, pose:bate ? null : 'armar', gesto:bate ? 'golpear' : null, bate:bate ? onde : null,
      fim:m => {
        if (onde.rocha && oficina()?.rochas().includes(onde.rocha)) oficina().lascar(onde.rocha, 1);
        m.carga = {tipo:recurso, q:N.porViagem};
        m.balao = {texto:{madeira:'Madeira boa.', pedra:'Pedra pro acampamento.', pano:'Isso dá pra usar.'}[recurso], t:2};
      }});
    if (Math.random() < .5) n.balao = {texto:'Vou atrás de ' + recurso + '.', t:2.2};
  }
  function construir(c, n, m){
    cobrar(c, m.custo);                                        /* o material sai do monte quando a obra começa */
    const nomes = {fogueira:'montando a fogueira', cama:'montando a própria cama', deposito:'montando o depósito', muro:'erguendo uma parede de toras'};
    let onde = {x:c.x, z:c.z + .85};
    if (m.tipo === 'cama'){ const k = lugarDaCama(c, c.camas.length + fazendo(c, 'cama')); onde = {x:k.x, z:k.z}; }
    else if (m.tipo === 'deposito') onde = {x:c.base.x + .9, z:c.base.z};
    else if (m.tipo === 'muro'){ const q = lugarDoMuro(c, c.muros), d = dist(q, c) || 1; onde = {x:q.x + (c.x - q.x) / d * 1.0, z:q.z + (c.z - q.z) / d * 1.0}; }
    if (!NPCCena.livre(onde.x, onde.z)) onde = SOB.cantoPerto(n, 1, 3) || {x:n.x, z:n.z};
    tarefa(n, {obra:m.tipo, nome:nomes[m.tipo], onde, rumo:rumoAte(onde, c), dura:N.leva[m.tipo], pose:'armar', bate:onde,
      fim:x => { if (x.acao) x.acao.pago = false; construiu(c, m.tipo, x); }, pago:true, devolver:() => cobrar(c, m.custo, -1)});
    n.balao = {texto:{fogueira:'Vou acender o fogo.', cama:'Vou montar a minha cama.', deposito:'Bora fazer um depósito.', muro:'Vamos cercar isso aqui.'}[m.tipo], t:2.4};
  }
  function trabalhar(c){
    const livres = c.membros.filter(n => SOB.livreParaCuidar(n) && !(n.suspeita > 0 && !noLab()) && !n.luto && !(SOB.vale('necessidades') && n.nec && SOB.necessidades(n).length));
    if (!livres.length) return;
    /* com três ou mais, um fica de vigia */
    const vigia = c.membros.length >= 3 ? c.membros.find(n => n.papel === 'chefe') || c.membros[0] : null;
    for (const n of livres){
      if (n.carga){ entregar(c, n); continue; }
      /* o vigia não sai para buscar material, mas a própria cama ele também monta */
      if (n === vigia && c.nivel < 4 && !(meta(c)?.tipo === 'cama' && !n.cama)) continue;
      const fogo = fogoDe(c);
      if (fogo && fogo.tanque < 150 && c.pilha.madeira >= 1 && !fazendo(c, 'lenha')){
        c.pilha.madeira--; tarefa(n, {obra:'lenha', nome:'pondo lenha no fogo', onde:{x:c.x, z:c.z - .85}, rumo:0, dura:N.leva.lenha, pose:'armar', fim:() => { const p = fogoDe(c); if (p){ p.tanque = Math.min(900, p.tanque + 300); p.ligado = true; } }});
        continue;
      }
      const m = meta(c); if (!m) continue;
      if (m.tipo === 'cama'){
        /* cada um monta a sua */
        if (!n.cama && paga(c, m.custo) && c.camas.length + fazendo(c, 'cama') < camasQuePrecisa(c)){ construir(c, n, m); continue; }
      } else if (paga(c, m.custo) && !fazendo(c, m.tipo)){ construir(c, n, m); continue; }
      /* falta material: vai buscar o que mais falta e que ninguém demais já foi buscar */
      const alvo = m.tipo === 'cama' ? Object.fromEntries(Object.entries(m.custo).map(([r, q]) => [r, q * Math.max(1, camasQuePrecisa(c) - c.camas.length)])) : m.custo;
      const preciso = falta(c, alvo).find(([r, q]) => fazendo(c, 'coletar', r) * N.porViagem + c.membros.filter(x => x.carga?.tipo === r).length * N.porViagem < q);
      if (preciso && n !== vigia) coletar(c, n, preciso[0]);
    }
  }
  /* quem está batendo na árvore ou na pedra, e o que se larga quando a obra é interrompida */
  const emObra = new Map();
  function acompanhar(c){
    for (const n of c.membros){
      const A = n.acao;
      if (A?.obra) emObra.set(n, A);
      if (A?.bate && A.chegou && n.gesto?.nome === 'golpear' && S().tempo - n.gesto.desde > 1.1){
        n.gesto.desde = S().tempo; const q = A.bate.olhar || A.bate;
        Efeitos.impacto([q.x, .7, q.z], [0, 1, 0], A.recurso === 'pedra' ? '#A5A199' : '#B58A55', .8); f().api.tocar('material', [q.x, .7, q.z], 'marreta');
      }
    }
    for (const [n, A] of emObra) if (n.acao !== A){ if (A.pago) A.devolver?.(); emObra.delete(n); }             /* interrompida: o material volta */
  }

  /* sem ninguém por perto, o acampamento anda sozinho, devagar */
  function crescerLonge(c, dt){
    const m = meta(c); if (!m) return;
    if ((c.longeT += dt) < N.longe) return;
    c.longeT = 0;
    const l = falta(c, m.custo);
    if (l.length) c.pilha[l[0][0]] += N.porViagem * 2;
    if (paga(c, m.custo)){ cobrar(c, m.custo); construiu(c, m.tipo, null); }
    salvar();
  }

  function passo(dt){
    if (typeof Multijogador === 'object' && Multijogador.estado().eu !== null) return;
    relogio -= dt; salvarEm -= dt;
    if (salvarEm <= 0){ salvarEm = 15; salvar(); }
    const tique = relogio <= 0; if (tique) relogio = .8;
    if (tique) conferirPontos();
    const brigando = typeof Guerra === 'object' && Guerra?.ativa ? new Set(Guerra.disputas().filter(d => d.chegou).map(d => d.zona)) : new Set();
    for (const c of campos.values()){
      c.membros = S().lista.filter(n => NPCs.vivo(n) && n.fac === c.fac && !n.civil && !n.evento && !n.atacante && !n.daComunidade && !n.forte && n.estado !== 'caido' && (n.campo === c.id || !n.campo && dist(n, c) < N.membro) && dist(n, c) < N.membro + 14);
      c.ativo = c.membros.length > 0;
      if (!c.ativo){ crescerLonge(c, dt); continue; }
      prepararFontes(c);
      for (const n of c.membros){ if (n.campo !== c.id){ n.campo = c.id; n.cama = null; } if (!n.cama){ const k = c.camas.find(b => !c.membros.some(o => o.cama === b)); if (k) n.cama = k; } }
      acompanhar(c);
      if (!tique) continue;
      garantirFogo(c); garantirMuros(c);
      if (!brigando.has(c.id)) trabalhar(c);
    }
  }

  /* ---------------------------------------------------------------- o desenho, em blocos */
  function desenhar(){
    const api = f().api, j = api.jog;
    const cubo = (x, y, z, w, h, d, cor, brilha = 0, q = null) => api.cubo([x, y + h / 2, z], q, [w, h, d], cor, brilha);
    for (const c of campos.values()){
      if (dist(c, j) > 75) continue;
      const cores = typeof FACCOES === 'object' && FACCOES[c.fac]?.cores || ['#2C3036', '#4A4E55', '#D9C27A'];
      /* o lugar marcado: uma estaca com um pedaço de pano da facção, enquanto não há fogo */
      if (c.nivel === 0){ cubo(c.x, 0, c.z, .08, .7, .08, '#5E442F'); cubo(c.x + .1, .46, c.z, .16, .18, .04, cores[0]); }
      if (c.base){
        const b = c.base;
        for (let i = 0; i < Math.min(12, c.pilha.madeira); i++) cubo(b.x - .35 + (i % 4) * .15, Math.floor(i / 4) * .13, b.z, .13, .12, .8, i % 2 ? '#5E442F' : '#674B34');
        for (let i = 0; i < Math.min(9, c.pilha.pedra); i++) cubo(b.x + .45 + (i % 3) * .17, Math.floor(i / 3) * .13, b.z - .2, .15, .12, .15, i % 2 ? '#827E76' : '#96928A');
        for (let i = 0; i < Math.min(5, c.pilha.pano); i++) cubo(b.x + .5 + (i % 2) * .22, Math.floor(i / 2) * .11, b.z + .22, .2, .1, .28, i % 2 ? '#C9C2AE' : '#B7AF98');
      }
      if (c.fontes){
        const m = c.fontes.madeira, p = c.fontes.pano, v = c.fontes.comida, a = c.fontes.agua;
        if (!(Cena.arvores?.() || []).some(x => x.estado === 'de pe' && dist(x, c) < 32)) for (let i = 0; i < 6; i++) cubo(m.x + (i % 3) * .16 - .16, Math.floor(i / 3) * .1, m.z + (i % 2) * .05, .1, .09, .9, '#54382A');
        for (const [dx, dz, cor, w] of [[0, 0, '#6E6A63', .5], [.25, .15, '#B7AF98', .24], [-.22, -.1, '#8A4A24', .2], [.05, -.22, '#C9C2AE', .18]]) cubo(p.x + dx, 0, p.z + dz, w, .12 + w * .15, w * .8, cor);
        cubo(v.x, 0, v.z, .12, .3, .12, '#4C3626'); cubo(v.x, .26, v.z, .62, .42, .56, '#3F7A2E'); cubo(v.x + .04, .62, v.z - .02, .4, .2, .36, '#4B8A36');
        for (const [dx, dy, dz] of [[.32, .4, .1], [-.2, .55, .29], [.1, .72, .19], [-.32, .36, -.1], [.24, .52, -.29]]) cubo(v.x + dx, dy, v.z + dz, .07, .07, .07, '#B8352C');
        cubo(a.x, 0, a.z, .46, .6, .46, '#4D5661'); cubo(a.x, .1, a.z, .5, .06, .5, '#26262A'); cubo(a.x, .42, a.z, .5, .06, .5, '#26262A'); cubo(a.x, .6, a.z, .38, .02, .38, '#4F8FB5');
      }
      for (const k of c.camas){
        const q = api.qy(k.rot), co = Math.cos(k.rot), se = Math.sin(k.rot), em = (x, y, z, w, h, d, cor) => api.cubo([k.x + x * co + z * se, y + h / 2, k.z - x * se + z * co], q, [w, h, d], cor, 0);
        for (const s of [-1, 1]) em(s * .36, .02, 0, .1, .12, 1.7, '#5E442F');
        for (const s of [-1, 1]) em(0, .02, s * .8, .62, .1, .1, '#54382A');
        em(0, .06, 0, .62, .09, 1.5, '#B7AF98'); em(0, .13, .22, .66, .06, .95, cores[0]); em(0, .185, .62, .68, .035, .14, cores[2]); em(0, .14, -.55, .46, .12, .28, '#D6D0BE');
      }
      if (c.nivel >= 3 && c.base){
        const x = c.base.x - 1.15, z = c.base.z;
        for (const [dx, dy, dz, s] of [[0, 0, -.35, .5], [0, 0, .25, .55], [.02, .5, -.2, .4]]){ cubo(x + dx, dy, z + dz, s, s, s, '#8A6136'); cubo(x + dx, dy + s, z + dz, s + .04, .04, s + .04, '#A87C4A'); }
        for (const [dx, dz] of [[-.5, -.75], [.5, -.75], [-.5, .75], [.5, .75]]) cubo(x + dx, 0, z + dz, .08, 1.45, .08, '#5E442F');
        for (let i = 0; i < 5; i++) cubo(x, 1.45 + i * .002, z - .68 + i * .34, 1.16, .05, .33, i % 2 ? cores[1] : cores[0]);
        for (const [dx, dz] of [[-.4, -.16], [.4, -.16], [-.4, .16], [.4, .16]]) cubo(c.base.x + dx, 0, c.base.z + 1.2 + dz, .08, .7, .08, '#5E442F');
        cubo(c.base.x, .7, c.base.z + 1.2, 1.0, .09, .48, '#B58A55'); cubo(c.base.x - .22, .79, c.base.z + 1.2, .3, .06, .1, '#6C7078');
      }
    }
    /* o que cada um carrega nas costas */
    for (const n of S().lista){
      if (!n.carga || !NPCs.vivo(n) || !n.centro || dist(n, j) > 40) continue;
      const x = n.x - Math.sin(n.rumo) * .27, z = n.z - Math.cos(n.rumo) * .27, y = n.centro[1] - .02, q = api.qy(n.rumo);
      if (n.carga.tipo === 'madeira') for (let i = 0; i < 3; i++) api.cubo([x, y + i * .09, z], q, [.62, .08, .09], i % 2 ? '#5E442F' : '#674B34', 0);
      else if (n.carga.tipo === 'pedra') for (let i = 0; i < 2; i++) api.cubo([x, y + i * .14, z], q, [.24 - i * .06, .14, .18], '#827E76', 0);
      else api.cubo([x, y, z], q, [.34, .22, .2], '#C9C2AE', 0);
    }
  }

  function resumo(c){
    const m = meta(c);
    return NPCs.nomeDaFaccao(c.fac) + ': nível ' + c.nivel + ' (' + NIVEIS[c.nivel] + ') · madeira ' + c.pilha.madeira + ', pedra ' + c.pilha.pedra + ', pano ' + c.pilha.pano + ' · ' + c.camas.length + ' camas · ' + c.muros + ' paredes' + (m ? ' · próximo: ' + ({fogueira:'fogueira', cama:'camas', deposito:'depósito', muro:'paredes'})[m.tipo] : ' · completo');
  }
  NPCCena.gancho.extras.push({passo, desenhar, zerar(){ salvar(); for (const c of [...campos.values()]) if (noLab()) campos.delete(c.id); else { c.membros = []; c.ativo = false; c.fontes = null; } emObra.clear(); }});

  return {N, NIVEIS, novo, desfazer, meta, resumo, fonte, construiu, campos:() => [...campos.values()], campo:id => campos.get(id) || null, esconde:id => campos.has(id)};
})();
