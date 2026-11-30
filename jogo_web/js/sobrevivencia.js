/* A VIDA DOS NPCs (pedido do usuário): eles também têm fome, sede e cansaço, precisam comer, beber e descansar,
   e armam as próprias armadilhas.
   - cada um carrega um pouco de comida, água e remédio; quem não tem pede a um companheiro por perto;
   - fraco de fome, sede ou sono, anda mais devagar e erra mais (npcs.js);
   - as armadilhas têm dono: os dele conhecem e desviam; os rivais, os zumbis e você podem cair. Abaixado, você
     pisa com cuidado e passa; com o brasão de quem armou, ele não deixa a armadilha te pegar.
   Quando alguém fica muito mal e sozinho, quem cuida é rendicao.js. Todos os números são PROVISÓRIOS.
   Carregado depois de papo.js. */
const Sobrevivencia = (() => {
  if (typeof NPCCena !== 'object' || !NPCCena) return null;
  const $ = id => document.getElementById(id);
  const S = () => NPCCena.estado();
  const f = () => NPCCena.ferramentas();
  const preso = (v, a, b) => Math.max(a, Math.min(b, v));
  const sorte = (a, b) => a + Math.random() * (b - a);
  const um = l => l[Math.floor(Math.random() * l.length)];
  const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  const noLab = () => typeof Cena === 'object' && Cena.nomeDoMapa === 'laboratorio';

  const N = {
    /* em quantos segundos cada necessidade vai de cheia a zero, no ritmo normal */
    dura:{fome:22 * 60, sede:16 * 60, sono:35 * 60},
    ritmo:{parado:0, normal:1, rapido:8},
    precisa:{fome:38, sede:40, sono:24, vida:60},       /* daqui para baixo ele cuida disso */
    fraco:{fome:18, sede:18, sono:14},                  /* daqui para baixo anda devagar e erra mais */
    leva:{beber:4, comer:6, curativo:6, dormir:24, pedir:2.6},
    volta:{sede:62, fome:55, vida:30, sono:78},
    semNada:5, vidaMinima:12,                           /* sem comida ou água há tempo: perde 1 de vida a cada tantos segundos */
    pede:14,                                            /* até onde vai pedir a um companheiro */
    armadilha:{cada:[45, 90], porGrupo:3, raio:26, longe:[4, 8]},
  };
  /* o que cada facção costuma armar (nada que exploda) */
  const ARMA_DE = {mandu:['fio', 'sinos'], tropeiros:['sinos', 'panelas'], asfalto:['estrepes', 'tabua'], serra:['urso', 'laco', 'estacas'], safra:['tabua', 'ancinho', 'cacos'], viralatas:['cacos', 'bolinhas', 'ratoeiras'], mantiqueira:['corda_esticada', 'sinos']};
  const NOME_DA_ACAO = {beber:'bebendo água', comer:'comendo', curativo:'se tratando', dormir:'cochilando', pedir:'pedindo a um companheiro', armar:'armando uma armadilha'};

  const CHAVE = typeof Modo === 'object' ? Modo.chave('wo-sobrevivencia') : 'wo-sobrevivencia';
  const CFG = {ritmo:'normal', armadilhas:true, rendicao:true};
  try { const g = JSON.parse(localStorage.getItem(CHAVE)); if (g){ if (g.ritmo in N.ritmo) CFG.ritmo = g.ritmo; for (const k of ['armadilhas', 'rendicao']) if (typeof g[k] === 'boolean') CFG[k] = g[k]; } } catch (e){}
  const salvar = () => { try { localStorage.setItem(CHAVE, JSON.stringify(CFG)); } catch (e){} };
  /* no laboratório, só vale nas cenas que pedem */
  const LAB = {necessidades:false, armadilhas:false, rendicao:false, pressa:1};
  const vale = qual => noLab() ? LAB[qual] : qual === 'necessidades' ? CFG.ritmo !== 'parado' : CFG[qual];

  const ouvintes = [];
  const contar = texto => { for (const fn of ouvintes) fn(texto); };
  const falar = (n, texto, t = 2.2) => { n.balao = {texto, t}; };

  /* ---------------------------------------------------------------- as necessidades de cada um */
  const participa = n => NPCs.vivo(n) && !n.bicho;
  function preparar(n){
    if (!n.nec) n.nec = {fome:sorte(55, 100), sede:sorte(55, 100), sono:sorte(60, 100)};
    if (!n.bolsa) n.bolsa = {comida:Math.floor(sorte(0, 2.8)), agua:Math.floor(sorte(0, 2.8)), remedio:n.papel === 'chefe' ? 1 : Math.random() < .25 ? 1 : 0};
    if (n.minas === undefined) n.minas = Math.random() < .55 ? Math.floor(sorte(1, 2.9)) : 0;
    return n;
  }
  const fraco = n => n.nec.fome < N.fraco.fome || n.nec.sede < N.fraco.sede || n.nec.sono < N.fraco.sono;
  function gastar(n, dt){
    if (!vale('necessidades') || n.estado === 'caido') return;
    const k = (noLab() ? LAB.pressa : N.ritmo[CFG.ritmo]) * (n.correndo ? 1.6 : 1);
    for (const q of ['fome', 'sede', 'sono']) if (!(q === 'sono' && n.acao?.tipo === 'dormir')) n.nec[q] = preso(n.nec[q] - 100 / N.dura[q] * dt * k, 0, 100);
    n.fraco = fraco(n);
    if ((n.nec.fome <= 0 || n.nec.sede <= 0) && (n.definha = (n.definha || 0) + dt * k) >= N.semNada){ n.definha = 0; if (n.vida > N.vidaMinima){ n.vida -= 1; n.sombra.vida = n.vida; } }
  }

  /* ---------------------------------------------------------------- fazer alguma coisa por si */
  const CALMO = ['rotina', 'voltando'];
  const livreParaCuidar = n => !n.acao && !n.rendido && !n.evento && !n.civil && !n.fazendo && !n.forte && !n.emPapo && !n.contraZumbi && !n.briga && !n.traidor && !n.resgate
    && (CALMO.includes(n.estado) || n.estado === 'folga');
  function mandar(n, onde, mais = {}){
    if (n.estado !== 'folga'){ n.estado = 'folga'; n.tempo = 0; n.alvo = null; n.vaga = null; n.busca = null; }
    n.ordem = {x:onde.x, z:onde.z, rumo:mais.rumo ?? n.rumo, vel:mais.vel || NPCs.N.andar * .8, perto:mais.perto, chegou:false};
  }
  /* tipo 'tarefa' é das outras partes (acampamento.js, lacos.js): {nome, onde, dura, pose, gesto, fim(n)} */
  function comecar(n, tipo, mais = {}){
    n.gesto = null;
    n.acao = {tipo, t:0, dura:N.leva[tipo] || mais.dura || 4, gesto:tipo === 'dormir' ? 'dormir' : tipo === 'comer' ? 'sentado' : null, ...mais};
    /* quem tem cama dorme nela */
    if (tipo === 'dormir' && !mais.onde && n.cama && dist(n, n.cama) < 30){ n.acao.onde = {x:n.cama.x, z:n.cama.z}; n.acao.rumo = n.cama.rumo; }
    mandar(n, n.acao.onde || {x:n.x, z:n.z});
  }
  /* terminou, ou alguma coisa interrompeu */
  function parar(n, voltar = true){
    if (!n.acao) return;
    n.acao = null;
    if (n.gesto?.dono === 'sobrevivencia') n.gesto = null;
    if (voltar && n.estado === 'folga'){ n.ordem = null; n.estado = 'voltando'; n.tempo = 0; }
  }
  const COISA = {sede:'agua', fome:'comida', vida:'remedio'};
  const PEDIDO = {agua:'Me arruma um gole d’água?', comida:'Tem algo pra mastigar?', remedio:'Sobrou alguma bandagem aí?'};
  /* o que mais precisa agora: [o quê, quanto falta] */
  function necessidades(n){
    const l = [];
    if (n.nec.sede < N.precisa.sede) l.push(['sede', N.precisa.sede - n.nec.sede + 8]);
    if (n.nec.fome < N.precisa.fome) l.push(['fome', N.precisa.fome - n.nec.fome + 4]);
    if (n.vida < N.precisa.vida) l.push(['vida', N.precisa.vida - n.vida]);
    if (n.nec.sono < N.precisa.sono) l.push(['sono', N.precisa.sono - n.nec.sono]);
    return l.sort((a, b) => b[1] - a[1]);
  }
  const aliados = n => S().lista.filter(o => o !== n && participa(o) && o.fac === n.fac && o.estado !== 'caido' && !o.civil);
  function cuidarDeSi(n){
    for (const [q] of necessidades(n)){
      if (q === 'sono'){ comecar(n, 'dormir', {dura:N.leva.dormir}); falar(n, aliados(n).some(o => dist(o, n) < 12 && !o.acao) ? 'Fica de olho, vou cochilar.' : 'Só um cochilo…', 2.4); return true; }
      const coisa = COISA[q];
      if (n.bolsa[coisa] > 0){ comecar(n, q === 'sede' ? 'beber' : q === 'fome' ? 'comer' : 'curativo', {coisa}); return true; }
      const semNinguem = () => (q === 'fome' || q === 'sede') && n.nec[q] > 15 && buscar(n, coisa);
      const quem = aliados(n).filter(o => o.bolsa?.[coisa] > (coisa === 'remedio' ? 0 : 1) && !o.acao && (CALMO.includes(o.estado) || o.estado === 'folga') && dist(o, n) < N.pede).sort((a, b) => dist(a, n) - dist(b, n))[0];
      if (quem && !(n.pediuEm && S().tempo - n.pediuEm < 20)){ n.pediuEm = S().tempo; comecar(n, 'pedir', {coisa, de:quem.id}); falar(n, PEDIDO[coisa], 2.6); return true; }
      /* ninguém para pedir: vai procurar sozinho (se ainda aguenta; fraco demais, não vai) */
      if (!quem && semNinguem()) return true;
    }
    return false;
  }

  /* procurar comida ou água: no acampamento, na fonte certa; fora dele, num canto qualquer por perto */
  function cantoPerto(n, de = 5, ate = 11){
    for (let k = 0; k < 30; k++){ const a = Math.random() * 6.28, r = sorte(de, ate), q = {x:n.x + Math.sin(a) * r, z:n.z + Math.cos(a) * r}; if (NPCCena.livre(q.x, q.z) && NPCCena.passaReto(n, q)) return q; }
    return null;
  }
  function buscar(n, coisa, motivo){
    const fonte = typeof Acampamento === 'object' && Acampamento ? Acampamento.fonte(n, coisa) : null, onde = fonte || cantoPerto(n);
    if (!onde) return false;
    comecar(n, 'tarefa', {nome:motivo || ('procurando ' + (coisa === 'agua' ? 'água' : coisa === 'comida' ? 'comida' : 'remédio')), onde:{x:onde.x, z:onde.z}, dura:noLab() ? 4 : 7, pose:'armar', fim:m => {
      const quanto = coisa === 'remedio' ? (Math.random() < .35 ? 1 : 0) : 1 + (Math.random() < .45 ? 1 : 0);
      m.bolsa[coisa] += quanto;
      falar(m, quanto ? um(['Achei alguma coisa.', 'Isso aqui serve.']) : 'Nada. Droga.', 2.2);
      contar(NPCs.nomeDaFaccao(m.fac) + (quanto ? ': um achou ' + ({agua:'água', comida:'comida', remedio:'remédio'})[coisa] : ': procurou e não achou nada'));
    }});
    falar(n, motivo ? 'Vou buscar pra devolver.' : coisa === 'agua' ? 'Vou atrás de água.' : 'Vou caçar algo pra comer.', 2.2);
    return true;
  }

  /* ---------------------------------------------------------------- as armadilhas deles */
  const arm = () => typeof Cena === 'object' ? Cena.armadilhas?.() : null;
  const dasDeles = fac => (arm()?.itens || []).filter(i => i.dono === fac);
  const armadas = (fac, onde) => dasDeles(fac).filter(i => i.estado !== 'gasta' && dist(i, onde) < N.armadilha.raio).length;
  const proximaDe = new Map();
  /* um ponto alguns metros para fora do grupo: por onde um estranho chegaria */
  function ondeArmar(n){
    const grupo = aliados(n).filter(o => dist(o, n) < 14), cx = grupo.reduce((s, o) => s + o.x, n.x) / (grupo.length + 1), cz = grupo.reduce((s, o) => s + o.z, n.z) / (grupo.length + 1);
    const fora = Math.hypot(n.x - cx, n.z - cz) > .8 ? Math.atan2(n.x - cx, n.z - cz) : n.rumo;
    for (let k = 0; k < 24; k++){
      const a = fora + sorte(-1.2, 1.2), r = sorte(...N.armadilha.longe), q = {x:n.x + Math.sin(a) * r, z:n.z + Math.cos(a) * r};
      if (NPCCena.livre(q.x, q.z) && NPCCena.passaReto(n, q) && !(arm()?.itens || []).some(i => dist(i, q) < 2.2)) return {...q, rumo:a};
    }
    return null;
  }
  function tentarArmar(n){
    if (!vale('armadilhas') || !arm() || !n.minas || n.vida < 50 || n.fraco) return false;
    if (S().tempo < (proximaDe.get(n.fac) || 0) || armadas(n.fac, n) >= N.armadilha.porGrupo) return false;
    const onde = ondeArmar(n); if (!onde) return false;
    const tipo = um((ARMA_DE[n.fac] || ['fio']).filter(t => Armadilhas.TIPOS[t])); if (!tipo) return false;
    proximaDe.set(n.fac, S().tempo + (noLab() ? 6 : sorte(...N.armadilha.cada)));
    comecar(n, 'armar', {onde:{x:onde.x - Math.sin(onde.rumo) * .55, z:onde.z - Math.cos(onde.rumo) * .55}, ponto:onde, armadilha:tipo, dura:(Armadilhas.TIPOS[tipo].preparo || 1.5) + 1.2});
    falar(n, 'Vou deixar uma surpresa ali.', 2.2);
    return true;
  }
  function porArmadilhaDeles(n, A){
    const a = arm(); if (!a) return;
    a.estoque[A.armadilha] = (a.estoque[A.armadilha] || 0) + 1;                       /* sai do bolso dele, não do seu */
    const item = Armadilhas.colocar(a, A.armadilha, A.ponto.x, 0, A.ponto.z, A.ponto.rumo);
    item.dono = n.fac; n.minas--;
    for (const o of [n, ...aliados(n)]) NPCs.conhecidas(S(), o.fac).add(item);         /* os dele sabem onde está */
    f().api.tocar('material', [A.ponto.x, .2, A.ponto.z], 'corrente');
    falar(n, 'Armada. Ninguém pisa ali!', 2.4);
    contar(NPCs.nomeDaFaccao(n.fac) + ' armou: ' + Armadilhas.TIPOS[A.armadilha].curto);
  }
  /* no meio da briga (tatica-npc.js): ele já se abaixou e armou; aqui ela vai para o chão, com dono */
  function porNaBriga(n, q){
    if (!arm()) return false;
    const tipo = um((ARMA_DE[n.fac] || ['fio']).filter(t => Armadilhas.TIPOS[t] && (Armadilhas.TIPOS[t].preparo || 1.5) < 3.4)) || 'estrepes';
    n.minas = Math.max(1, n.minas || 0);
    porArmadilhaDeles(n, {armadilha:tipo, ponto:{x:q.x, z:q.z, rumo:q.rumo}});
    return true;
  }
  /* você pisando na armadilha de alguém. A geometria é a mesma que vale para os outros (armadilhas.js) */
  const EM_MIM = {urso:{dano:18, para:2.4}, tabua:{dano:8, para:1.1}, fio:{dano:3, para:1.2}};
  let avisouAmiga = -99, ladoAntes = new WeakMap();
  const confia = fac => S().relacao[fac] === 'amiga' || S().disfarce === fac && !S().disfarceQuebrado?.[fac];
  function eu_pisando(dt, ctx){
    const a = arm(), m = f().mundo(); if (!a || m.jog.morto || m.fantasma) return;
    const p = ctx.p;
    for (const i of a.itens){
      if (!i.dono || i.estado !== 'pronta' || (p.y || 0) > .6) continue;
      const A = Armadilhas.TIPOS[i.tipo], tipo = Armadilhas.familia(i.tipo), dx = p.x - i.x, dz = p.z - i.z, d = Math.hypot(dx, dz);
      const u = dx * Math.cos(i.rumo) - dz * Math.sin(i.rumo), v = dx * Math.sin(i.rumo) + dz * Math.cos(i.rumo);
      let pegou;
      if (tipo === 'urso') pegou = d < A.gatilho;
      else if (tipo === 'tabua') pegou = ctx.andando && Math.abs(u) < (A.largura || .55) && Math.abs(v) < (A.fundo || .3) && S().tempo - (i.passouEmMim ?? -9) > 2.5;
      else if (tipo === 'fio'){ const antes = ladoAntes.get(i); ladoAntes.set(i, v); pegou = Math.abs(u) < (A.largura || 1.8) / 2 && (A.escorrega ? Math.abs(v) < (A.fundo || .4) && ctx.andando : antes !== undefined && Math.sign(antes) !== Math.sign(v) && Math.abs(antes) < .6); }
      if (d < 2.4 && confia(i.dono)){ if (S().tempo - avisouAmiga > 12){ avisouAmiga = S().tempo; f().api.aviso('Armadilha de ' + NPCs.nomeDaFaccao(i.dono) + ': eles te mostraram onde pisar', 2.4); } continue; }
      if (!pegou) continue;
      if (ctx.agachado){ if (S().tempo - (i.vistaEm ?? -99) > 6){ i.vistaEm = S().tempo; f().api.aviso('Você viu a armadilha e passou com cuidado', 1.8); } continue; }
      const efeito = EM_MIM[tipo] || EM_MIM.tabua, dano = i.tipo === 'estacas' ? 16 : A.queda === 0 ? 0 : efeito.dano;
      if (tipo === 'tabua'){ i.passouEmMim = S().tempo; if (--i.usos <= 0) i.estado = 'gasta'; } else i.estado = 'disparada';
      if (dano){ m.eventos.length = 0; Combate.ferir(m, dano, {x:i.x, z:i.z, rumo:p.rumo}, p, 'golpe'); f().tratarEventos(m.eventos); }
      if (A.queda !== 0) m.jog.atordoado = Math.max(m.jog.atordoado || 0, efeito.para);
      f().api.tocar('material', [i.x, .2, i.z], 'corrente');
      f().api.aviso('Armadilha de ' + NPCs.nomeDaFaccao(i.dono) + ': ' + Armadilhas.TIPOS[i.tipo].curto + (A.queda === 0 ? ' (eles ouviram)' : '') + '. Abaixado dá para passar', 3);
      /* o barulho avisa quem armou */
      NPCs.ouvir(S(), {x:i.x, z:i.z}, 22, NPCCena.mundoDosNPCs(ctx), null);
      contar('Você caiu numa armadilha de ' + NPCs.nomeDaFaccao(i.dono));
      break;
    }
  }

  /* ---------------------------------------------------------------- um passo */
  let relogio = 0;
  function passoDaAcao(n, dt){
    const A = n.acao;
    /* viu ou ouviu alguma coisa: larga o que estava fazendo */
    if (n.estado !== 'folga'){ parar(n, false); return; }
    if (A.tipo === 'pedir'){
      const de = S().lista.find(o => o.id === A.de);
      if (!de || !NPCs.vivo(de) || de.estado === 'caido' || !(de.bolsa?.[A.coisa] > 0) || (A.espera = (A.espera || 0) + dt) > 14){ parar(n); return; }
      if (dist(n, de) > 1.5){ mandar(n, de, {perto:1.2}); return; }
      mandar(n, {x:n.x, z:n.z}, {rumo:Math.atan2(de.x - n.x, de.z - n.z)});
      if ((A.t += dt) < A.dura) return;
      de.bolsa[A.coisa]--; n.bolsa[A.coisa]++; falar(de, um(['Toma. Vê se não gasta tudo.', 'Pega aqui.', 'Divide comigo depois.']), 2.4);
      if (typeof Lacos === 'object') Lacos?.emprestou(de, n, A.coisa);          /* quem recebeu fica devendo */
      contar(NPCs.nomeDaFaccao(n.fac) + ': um dividiu ' + ({agua:'água', comida:'comida', remedio:'remédio'})[A.coisa] + ' com o outro');
      parar(n); return;
    }
    /* primeiro chega ao lugar (a cama, a fonte, o monte de material) */
    if (A.onde && dist(n, A.onde) > (A.chega || .5) && !A.chegou){ mandar(n, A.onde, {perto:.3, rumo:A.ponto?.rumo ?? A.rumo}); if ((A.espera = (A.espera || 0) + dt) > 30){ A.desistiu?.(n); parar(n); } return; }
    if (!A.chegou){ A.chegou = true; if (A.gesto) n.gesto = {nome:A.gesto, desde:S().tempo, dono:'sobrevivencia'}; }
    if (n.ordem){ n.ordem.x = n.x; n.ordem.z = n.z; n.ordem.rumo = A.ponto?.rumo ?? A.rumo ?? n.rumo; }
    A.t += dt;
    if (A.tipo === 'tarefa'){ if (A.t >= A.dura){ A.fim?.(n, A); if (n.acao === A) parar(n, !A.fica); } return; }
    if (A.tipo === 'dormir'){ n.nec.sono = preso(n.nec.sono + N.volta.sono / A.dura * dt, 0, 100); if (A.t >= A.dura){ falar(n, 'Ahh… melhorou.', 2); parar(n); } return; }
    if (A.t < A.dura) return;
    if (A.tipo === 'armar') porArmadilhaDeles(n, A);
    else {
      n.bolsa[A.coisa] = Math.max(0, n.bolsa[A.coisa] - 1);
      if (A.tipo === 'beber') n.nec.sede = preso(n.nec.sede + N.volta.sede, 0, 100);
      else if (A.tipo === 'comer') n.nec.fome = preso(n.nec.fome + N.volta.fome, 0, 100);
      else { n.vida = Math.min(n.t.vida || 100, n.vida + N.volta.vida); n.sombra.vida = n.vida; n.bracoFerido = false; n.lento = 0; }
      contar(NPCs.nomeDaFaccao(n.fac) + ': um deles terminou de ' + ({beber:'beber água', comer:'comer', curativo:'se tratar'})[A.tipo]);
    }
    parar(n);
  }
  function passo(dt, ctx){
    if (typeof Multijogador === 'object' && Multijogador.estado().eu !== null) return;
    eu_pisando(dt, ctx);
    relogio -= dt;
    for (const n of S().lista){
      if (!participa(n)) continue;
      preparar(n); gastar(n, dt);
      if (n.acao) passoDaAcao(n, dt);
    }
    if (relogio > 0) return;
    relogio = 1.1;
    for (const n of S().lista){
      if (!participa(n) || !livreParaCuidar(n) || n.suspeita > 0 && !noLab()) continue;
      /* quem está numa atividade da facção só larga se estiver precisando muito */
      const urgente = n.fraco || n.vida < 40;
      if (n.estado === 'folga' && !urgente && !noLab()) continue;
      if (vale('necessidades') && cuidarDeSi(n)) continue;
      if (Math.random() < (noLab() ? .7 : .12)) tentarArmar(n);
    }
  }

  const texto = n => n.acao ? n.acao.nome || NOME_DA_ACAO[n.acao.tipo] : null;
  const resumoDe = n => 'fome ' + Math.round(n.nec.fome) + ' · sede ' + Math.round(n.nec.sede) + ' · sono ' + Math.round(n.nec.sono);

  function montarPainel(){
    const liga = (id, chave) => {
      const el = $(id); if (!el) return;
      if (el.type === 'checkbox') el.checked = CFG[chave]; else el.value = CFG[chave];
      el.addEventListener('change', () => { CFG[chave] = el.type === 'checkbox' ? el.checked : el.value; salvar(); el.blur(); });
    };
    liga('sobRitmo', 'ritmo'); liga('sobArmadilhas', 'armadilhas'); liga('sobRendicao', 'rendicao');
  }
  montarPainel();
  NPCCena.gancho.extras.push({passo, zerar(){ proximaDe.clear(); ladoAntes = new WeakMap(); avisouAmiga = -99; }});

  return {N, CFG, LAB, ARMA_DE, vale, preparar, necessidades, parar, comecar, buscar, cantoPerto, livreParaCuidar, texto, resumoDe, tentarArmar, porNaBriga, dasDeles, ouvir:fn => ouvintes.push(fn), contar};
})();
