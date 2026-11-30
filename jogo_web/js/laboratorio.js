/* LABORATÓRIO DE SISTEMAS: o menu e a explicação ao vivo (o mapa está em laboratorio-mapa.js).
   O menu tem três abas: cenas prontas (um toque), ajustes (quem entra, regras, câmera, velocidade) e
   "O que está acontecendo", que explica a cena, mostra cada sistema agora e conta cada acontecimento.
   As explicações usam os números que o jogo está usando de verdade. Nada daqui vale fora do laboratório,
   e o que se faz nele é guardado numa gaveta separada (modo.js). Carregado por último, antes de partida.js. */
const Laboratorio = (() => {
  if (typeof LabMapa !== 'object' || !LabMapa.ativo || typeof NPCCena !== 'object' || !NPCCena || typeof Cena !== 'object' || Cena.nomeDoMapa !== 'laboratorio') return null;
  const $ = id => document.getElementById(id);
  const el = (tag, classe, texto) => { const x = document.createElement(tag); if (classe) x.className = classe; if (texto !== undefined) x.textContent = texto; return x; };
  const P = LabMapa.PONTOS;
  const f = () => NPCCena.ferramentas();
  const S = () => NPCCena.estado();
  const mundo = () => f().mundo();
  const num = v => String(Math.round(v * 100) / 100).replace('.', ',');
  const preso = (v, a, b) => Math.max(a, Math.min(b, v));
  const temTorretas = () => typeof Torretas === 'object' && !!Torretas;
  const posto = () => temTorretas() ? Torretas.areas()[0] : null;
  const nomeCurto = fac => NPCs.nomeDaFaccao(fac);

  /* ---------------------------------------------------------------- os ajustes */
  const cfg = {fantasma:true, camera:'cima', velocidade:1, guerra:true, noite:false, facA:'asfalto', qtdA:3, facB:'viralatas', qtdB:3, zumbi:'comum', qtdZumbi:5,
    facTorres:'serra', mistura:'mista', armadilha:'urso', facConversa:'asfalto', cena:null, bando:'viralatas', atividade:'bola', taticaA:'', taticaB:''};
  const vida = () => typeof FaccoesVida === 'object' && FaccoesVida ? FaccoesVida : null;
  const MISTURAS = {mista:{nome:'1 fabricada e 2 de sucata', tipos:['fab', 'sucata', 'sucata']}, fab:{nome:'As 3 fabricadas', tipos:['fab', 'fab', 'fab']}, sucata:{nome:'As 3 de sucata', tipos:['sucata', 'sucata', 'sucata']}};
  const NOME_ZUMBI = () => Object.fromEntries(Object.entries(Combate.TIPOS).map(([k, t]) => [k, t.nome]));

  /* ---------------------------------------------------------------- os sistemas e como cada um funciona */
  const SISTEMAS = {
    conversa:{nome:'Conversa e carisma', cor:'#7fd69b', como:() => {
      if (typeof Carisma !== 'object' || !Carisma) return ['Não carregou.'];
      const K = Carisma, melhor = (j, sinal) => Object.entries(j.gosto).sort((a, b) => (b[1] - a[1]) * sinal)[0][0];
      return ['Carisma de 0 a 10: começa em ' + K.N.base + '; sobe com as habilidades de Conversa, com a prática e com o brasão de quem você fala. Arma na mão, fome, sede, sono e doença baixam. Agora: ' + K.parcelas(null).map(([r, v]) => r.toLowerCase() + ' ' + (v > 0 ? '+' : '') + v).join(', ') + '.',
        'Chance de cada resposta: a base do assunto, mais ' + K.N.porPonto + '% por ponto de carisma acima de 5 (menos, abaixo), mais ' + K.N.porGosto + '% por grau de gosto da facção, menos ' + K.N.porIrritacao + '% por irritação. Chefe é mais difícil; olheiro, mais fácil.',
        'Com carisma 3 ou menos, as falas saem atrapalhadas e até uma pergunta simples pode cair mal.',
        'Resposta ruim irrita: atravessado, no limite e acabou. Aí a pessoa expulsa ou ataca. Quem briga é só quem está ali; dá para fugir.',
        'Gosto (funciona / vai mal): ' + NPCs.IDS.map(id => nomeCurto(id) + ' ' + K.TONS[melhor(K.JEITOS[id], 1)] + ' / ' + K.TONS[melhor(K.JEITOS[id], -1)]).join('; ') + '.',
        'Chance de partir para a briga quando a paciência acaba, com o carisma de agora: ' + NPCs.IDS.map(id => nomeCurto(id) + ' ' + Math.round(K.chanceDeAtaque({fac:id}) * 100) + '%').join(' · ') + '.'];
    }, ajuste:'chances, paciência e pavio de cada facção, falas, o que dá ou tira carisma'},
    zumbis:{nome:'Zumbis', cor:'#e0453a', como:() => [
      'Vagam até verem alguém de perto (3,2 m para qualquer lado, ou 13 m à frente). Aí perseguem a pessoa mais perto: você ou um NPC.',
      'Barulho (gerador, torreta, grito) só ACORDA quem está vagando: ele passa a perseguir a pessoa mais perto, não vai até o barulho. Quem puxa o zumbi para um ponto é a isca.',
      'Com parede no meio, procuram porta ou janela e batem na barreira mais fraca.',
    ], ajuste:'ir até o barulho, enxergar mais longe, andar em bando'},
    npcs:{nome:'NPCs e facções', cor:'#3d9bf0', como:() => [
      'Enxergam num cone de até ' + NPCs.N.alcance + ' m (' + NPCs.N.alcanceNoite + ' m à noite). Paredes escondem; abaixado, demoram mais para perceber.',
      'Quem tem rádio avisa os seus à distância; quem não tem grita (alcance ' + NPCs.N.grito + ' m), e o grito também acorda zumbis.',
      'Visto de muito perto e de repente, leva susto, corre para um abrigo e pede reforço. As facções em guerra se atacam.',
    ], ajuste:'coragem, mira, quem foge, quem ataca quem'},
    torretas:{nome:'Torretas', cor:'#ffb020', como:() => {
      if (!temTorretas()) return ['Não carregaram.'];
      const N = Torretas.N, um = t => 'alcance ' + N[t].alcance + ' m, reconhece em cerca de ' + num(N[t].detecta) + ' s, ' + N[t].rajada + ' tiros por rajada, ' + N[t].dano + ' de dano';
      return ['Fabricada: ' + um('fab') + '.', 'De sucata: ' + um('sucata') + '; engasga em cerca de ' + Math.round(N.sucata.engasga * 100) + '% das rajadas.',
        'A linha vermelha é para onde ela olha. Quando uma dá o alarme, as outras do posto passam a procurar. Atrás do arco delas há ponto cego.',
        'NPC da mesma facção das torretas é amigo delas. NPC atingido ou de raspão corre para um abrigo e avisa o grupo. No jogo normal elas miram só em você: zumbis e NPCs são do laboratório.'];
    }, ajuste:'alcance, dano, rajada, quem elas atacam primeiro, zumbi pular em cima delas'},
    energia:{nome:'Energia e alarme', cor:'#35c768', como:() => typeof Energia === 'object' && Energia ? [
      'O gerador gasta combustível, alimenta o que estiver a até ' + Energia.N.gerador.alcance + ' m e faz barulho (raio ' + Energia.N.gerador.barulho + ' m) a cada ' + Energia.N.gerador.cadaBarulho + ' s.',
      'A lâmpada acende com energia. O alarme avisa quando um zumbi ou um NPC em alerta chega a ' + Energia.N.alarme.alcance + ' m. Hoje o aviso é para você: os NPCs não reagem ao alarme.',
      'O gerador do posto das torretas é outro: sem ele, as torretas apagam.',
    ] : ['Não carregou.'], ajuste:'NPCs reagirem ao alarme, inimigo sabotar o gerador'},
    armadilhas:{nome:'Armadilhas e isca', cor:'#a86ae0', como:() => [
      'Pegam zumbis e NPCs hostis a você: a de urso prende, o fio derruba, a lata de pregos estoura e fere em volta.',
      'A isca (celular tocando) puxa os zumbis num raio de ' + Armadilhas.TIPOS.isca.raio + ' m durante ' + Armadilhas.TIPOS.isca.toca + ' s; até ' + NPCs.N.vaoNaIsca + ' NPCs de cada grupo vão ver o que é.',
      'NPC andando com cuidado às vezes vê a armadilha antes e avisa o grupo.',
    ], ajuste:'dano, quem percebe, zumbi desviar'},
    vida:{nome:'Humor e táticas', cor:'#ff6ab0', como:() => {
      const V = vida(); if (!V) return ['Não carregou.'];
      return ['Calmo por alguns segundos, o bando começa uma atividade (' + Object.keys(V.ATIVIDADES).length + ' tipos, cada facção com as suas preferidas). Se alguém vê ou ouve algo, todos largam.',
        'Dois bandos rivais que se veem a até ' + V.N.veRival + ' m param para se organizar: vão ao ponto de encontro, formam, provocam, gritam o lema e atacam. Quem apanha antes disso já parte para a briga.',
        'Táticas: ' + Object.values(V.TATICAS).map(t => t.nome + ' (' + t.como + ')').join('; ') + '.',
        'Cada bando tem moral de 0 a 100. Perder um companheiro derruba (o chefe, mais). Perdendo feio, recuam com um cobrindo; o último pode se render, e o vencedor o manda embora.',
        'Quem vence comemora. Teve baixa? Vem o luto, que em algumas facções vira raiva.',
        'Jeito de cada uma: ' + Object.entries(V.PERFIS).map(([id, p]) => nomeCurto(id) + ', ' + p.jeito).join('; ') + '. Falas e números são provisórios.'];
    }, ajuste:'falas, o jeito de cada facção, quando cada tática é usada, novas atividades, rendição'},
    cachorros:{nome:'Cachorros', cor:'#d9a066', como:() => [
      'O vira-lata anda solto, late para o que estranha e foge quando se machuca. Dando comida, ele vira seu companheiro.',
    ], ajuste:'cachorro avisar de zumbi, atacar junto, seguir NPC'},
  };

  /* ---------------------------------------------------------------- o registro do que acontece */
  const registro = [], ultimaVez = {}, contagem = Object.fromEntries(Object.keys(SISTEMAS).map(k => [k, 0]));
  let relogio = 0, mudouRegistro = true;
  function anotar(texto, sistema){
    if (!SISTEMAS[sistema]) sistema = 'torretas';
    const ult = registro.find(r => r.texto === texto && relogio - r.t < 5);
    if (ult){ ult.vezes++; ult.t = relogio; registro.splice(registro.indexOf(ult), 1); registro.unshift(ult); }
    else registro.unshift({texto, sistema, t:relogio, vezes:1, em:relogio});
    registro.length = Math.min(registro.length, 60);
    ultimaVez[sistema] = relogio; contagem[sistema]++; mudouRegistro = true;
  }

  /* o que mudou desde o último quadro: é daí que saem as frases */
  let memNPC = new WeakMap(), memZ = new WeakMap(), memCao = new WeakMap(), memPosto = new WeakMap(), lidos = new WeakSet();
  function quemE(chave){
    if (chave === 'eu') return 'você';
    const n = typeof chave === 'string' && chave[0] === 'n' ? S().lista.find(o => 'n' + o.id === chave) : null;
    return n ? nomeCurto(n.fac) : null;
  }
  function observar(){
    const m = mundo();
    for (const n of S().lista){
      let a = memNPC.get(n);
      if (!a){ memNPC.set(n, {estado:n.estado, balao:n.balao}); continue; }
      /* a conversa de enfeite fica só no balão; o registro guarda o que explica o que está acontecendo */
      if (n.balao && n.balao !== a.balao && n.balao.texto && !n.balao.conversa && n.balao.texto !== '!!') anotar(nomeCurto(n.fac) + ': “' + n.balao.texto + '”', 'npcs');
      if (n.estado !== a.estado){
        const nome = nomeCurto(n.fac);
        if (n.estado === 'combate' && !['preparando', 'atacando', 'recuperando', 'mirando', 'cambaleando'].includes(a.estado)){
          const contra = n.contraZumbi ? 'um zumbi' : quemE(n.alvo);
          if (contra) anotar(nome + ' entrou em luta contra ' + contra, 'npcs');
        } else if (n.estado === 'fugindo') anotar(nome + ' correu para um abrigo', 'npcs');
        else if (n.estado === 'preso') anotar(nome + ' ficou preso numa armadilha', 'armadilhas');
        else if (n.estado === 'derrubado') anotar(nome + ' caiu no chão', 'npcs');
        else if (n.estado === 'investigando') anotar(nome + ' foi ver de onde veio um barulho', 'npcs');
        else if (n.estado === 'morto' && !n.porTorreta) anotar(nome + ': um deles caiu' + (n.mortoPor === 'zumbi' ? ', pego por zumbi' : n.mortoPor === 'npc' ? ' numa briga' : ''), n.mortoPor === 'zumbi' ? 'zumbis' : 'npcs');
        a.estado = n.estado;
      }
      a.balao = n.balao;
    }
    for (const z of m.zumbis){
      let a = memZ.get(z);
      if (!a){ memZ.set(z, {estado:z.estado, travado:0}); continue; }
      if (z.estado !== a.estado){
        const tipo = z.t.nome;
        if (z.estado === 'alerta' && a.estado === 'vagando') anotar(tipo + ' acordou (viu alguém ou ouviu barulho)', 'zumbis');
        else if (z.estado === 'atraido') anotar(tipo + ' foi atrás da isca', 'armadilhas');
        else if (z.estado === 'atacando' || z.estado === 'agarrando'){ const quem = z.alvo && quemE(z.alvo); if (quem) anotar(tipo + ' atacou: ' + quem, 'zumbis'); }
        else if ((z.estado === 'morrendo' || z.estado === 'morto') && a.estado !== 'morrendo') anotar('Um zumbi caiu de vez', 'zumbis');
        a.estado = z.estado;
      }
    }
    for (const ev of Cena.armadilhas()?.eventos || []){
      if (lidos.has(ev)) continue; lidos.add(ev);
      const T = ev.i ? Armadilhas.TIPOS[ev.i.tipo] : null;
      if (ev.tipo === 'prendeu') anotar('Armadilha prendeu: ' + T.curto, 'armadilhas');
      else if (ev.tipo === 'tropecou') anotar('Alguém passou na armadilha: ' + T.curto, 'armadilhas');
      else if (ev.tipo === 'furou') anotar('Alguém pisou: ' + T.curto, 'armadilhas');
      else if (ev.tipo === 'explodiu') anotar('A lata de pregos estourou (' + ev.pegos + ' atingidos)', 'armadilhas');
      else if (ev.tipo === 'toque' && ev.i.tipo === 'isca' && !lidos.has(ev.i)){ lidos.add(ev.i); anotar('A isca começou a tocar', 'armadilhas'); }
    }
    for (const p of typeof Energia === 'object' && Energia ? Energia.postos() : []){
      let a = memPosto.get(p);
      const aceso = !!Energia.aceso(p);
      if (!a){ memPosto.set(p, a = {aceso:false, pisca:0}); }
      if (aceso !== a.aceso){ anotar({fogueira:'Fogueira', gerador:'Gerador', lampada:'Lâmpada', alarme:'Alarme'}[p.tipo] + (aceso ? (p.tipo === 'gerador' ? ' ligado: faz barulho a cada ' + Energia.N.gerador.cadaBarulho + ' s' : ' com energia') : ' apagou'), 'energia'); a.aceso = aceso; }
      if (p.pisca > a.pisca + .5) anotar('Alarme disparou: alguém se aproximando', 'energia');
      a.pisca = p.pisca;
    }
    for (const c of typeof Cachorro === 'object' && Cachorro ? Cachorro.lista() : []){
      let a = memCao.get(c);
      if (!a){ memCao.set(c, a = {estado:c.estado, latiu:false}); }
      const late = c.late > 0;
      if (late && !a.latiu) anotar(c.nome + ' latiu', 'cachorros');
      a.latiu = late;
      if (c.estado !== a.estado){ if (c.estado === 'fugindo') anotar(c.nome + ' se machucou e fugiu', 'cachorros'); a.estado = c.estado; }
    }
  }
  /* uma linha por sistema: como ele está neste instante */
  function agora(){
    const m = mundo(), conta = (lista, fn) => lista.filter(fn).length;
    const zs = m.zumbis.filter(Combate.vivo), ns = S().lista.filter(NPCs.vivo), A = posto();
    const porFac = [...new Set(ns.map(n => n.fac))].map(fac => nomeCurto(fac) + ' ' + conta(ns, n => n.fac === fac));
    const linha = {
      conversa:(() => { if (typeof Carisma !== 'object' || !Carisma) return '—'; const u = Carisma.ultima(); return 'carisma ' + Carisma.nivel(null) + ' de 10' + (u ? ' · última resposta: ' + (u.tom ? Carisma.TONS[u.tom].toLowerCase() : u.assunto) + ', ' + u.chance + '%, ' + (u.ok ? 'deu certo' : 'deu errado') : ' · ninguém conversou ainda'); })(),
      zumbis:zs.length ? zs.length + ' de pé · ' + conta(zs, z => ['perseguindo', 'preparando', 'atacando', 'agarrando', 'recuperando'].includes(z.estado)) + ' atacando ou perseguindo · ' + conta(zs, z => z.estado === 'atraido') + ' na isca' : 'nenhum em campo',
      npcs:ns.length ? porFac.join(' · ') + ' · em luta: ' + conta(ns, n => ['combate', 'preparando', 'atacando', 'recuperando', 'mirando'].includes(n.estado)) + ' · fugindo ou escondidos: ' + conta(ns, n => ['susto', 'fugindo', 'abrigado'].includes(n.estado)) : 'nenhum em campo',
      torretas:A ? (!(A.vida > 0) ? 'sem energia (gerador destruído)' : !A.painel ? 'desligadas pelo painel' : A.torres.map(T => ({vigiando:'vigiando', detectando:'reconhecendo', alerta:'ATIRANDO', procurando:'procurando', embaralhada:'embaralhada', reiniciando:'reiniciando', desligada:'desligada'})[T.estado]).join(' · ')) : '—',
      energia:(() => { const ps = typeof Energia === 'object' && Energia ? Energia.postos() : []; return ps.length ? ps.map(p => ({fogueira:'fogueira', gerador:'gerador', lampada:'lâmpada', alarme:'alarme'})[p.tipo] + (Energia.aceso(p) ? ' ✔' : ' ✖')).join(' · ') : 'nada montado'; })(),
      armadilhas:(() => { const is = Cena.armadilhas()?.itens || []; return is.length ? conta(is, i => i.estado === 'pronta') + ' prontas · ' + conta(is, i => i.estado === 'tocando') + ' tocando · ' + conta(is, i => i.estado === 'gasta') + ' gastas' : 'nenhuma no chão'; })(),
      vida:(() => { const V = vida(); if (!V || !V.N.ativo) return 'desligado'; const bs = V.bandos().filter(b => b.membros.length); return bs.length ? bs.map(b => nomeCurto(b.fac) + ': ' + (b.estado === 'atividade' ? V.ATIVIDADES[b.atividade].nome : b.estado === 'encontro' ? 'confronto, tática ' + V.TATICAS[b.tatica].nome + ' (' + ({reunir:'indo ao ponto', encarar:'encarando', atacar:'atacando'})[b.fase] + ')' : {calmo:'à toa', luta:'lutando', festa:'comemorando', luto:'de luto', retirada:'em retirada', julgando:'decidindo sobre quem se rendeu'}[b.estado]) + ' · ' + V.HUMORES[b.humor] + ' · moral ' + Math.round(b.moral)).join(' | ') : 'nenhum bando'; })(),
      cachorros:(() => { const cs = typeof Cachorro === 'object' && Cachorro ? Cachorro.lista() : []; return cs.length ? cs.length + ' em campo' : 'nenhum em campo'; })(),
    };
    return linha;
  }

  /* ---------------------------------------------------------------- os comandos */
  const soltarJogo = () => Arena.liberarJogo();
  function porZumbis(tipo, quantos, ponto = P.zumbis){
    const m = mundo(); let postos = 0;
    for (let i = 0; i < quantos; i++){
      if (m.zumbis.filter(Combate.vivo).length >= 20){ f().api.aviso('Já são 20 zumbis: limpe alguns', 1.6); break; }
      let x = ponto.x, z = ponto.z;
      for (let t = 0; t < 20; t++){ x = ponto.x + ((i % 5) - 2) * 2.1 + (Math.random() - .5) * .9; z = ponto.z + Math.floor(i / 5) * 1.6 + (Math.random() - .5) * .9; if (NPCCena.livre(x, z)) break; }
      m.zumbis.push(Combate.novoZumbi(tipo, x, z, Math.atan2(P.meio.x - x, P.meio.z - z) + (Math.random() - .5) * .5)); postos++;
    }
    for (let k = m.zumbis.length - 1; k >= 0 && m.zumbis.length > 24; k--) if (!Combate.vivo(m.zumbis[k])) m.zumbis.splice(k, 1);
    return postos;
  }
  /* devolve quem entrou, para poder mandar andar */
  function porNPCs(fac, quantos, ponto, olhando){
    const antes = new Set(S().lista);
    NPCCena.grupo(fac, quantos, [ponto.x, ponto.z], [olhando.x, olhando.z]);
    const novos = S().lista.filter(n => !antes.has(n));
    for (const n of novos) n.relacao = null;
    return novos;
  }
  function mandarIr(lista, destino){
    lista.filter(NPCs.vivo).forEach((n, i) => {
      n.ultimo = {x:destino.x + ((i % 3) - 1) * 2.4, z:destino.z - Math.floor(i / 3) * 1.8, t:S().tempo}; n.alvo = null; n.vaga = null; n.busca = null;
      n.estado = 'avancando'; n.tempo = 0; n.suspeita = 45;
    });
  }
  function porIsca(ponto){
    const arm = Cena.armadilhas(); if (!arm) return;
    arm.estoque.isca = Math.max(1, arm.estoque.isca || 0);
    Armadilhas.arremessar(arm, [ponto.x, .25, ponto.z], [0, 0, 0], 'isca');
  }
  function porArmadilha(tipo, x, z){
    const arm = Cena.armadilhas(); if (!arm) return;
    if (Armadilhas.familia(tipo) === 'isca'){ arm.estoque[tipo] = Math.max(1, arm.estoque[tipo] || 0); Armadilhas.arremessar(arm, [x, .25, z], [0, 0, 0], tipo); return; }
    arm.estoque[tipo] = Math.max(1, arm.estoque[tipo] || 0);
    Armadilhas.colocar(arm, tipo, x, 0, z, Math.PI);
  }
  let proximaVaga = 0;
  function armadilhaNaFaixa(tipo){
    const k = proximaVaga++ % 15;
    porArmadilha(tipo, P.faixa.x + ((k % 5) - 2) * 1.8 + (k % 5 === 2 ? .8 : 0), P.faixa.z + (Math.floor(k / 5) - 1) * 1.1);
  }
  const LUGAR_DA_ENERGIA = {gerador:{x:12, z:-8}, lampada:{x:10, z:-6.2}, alarme:{x:7.8, z:-4.2}, fogueira:{x:13.4, z:-10}};
  function porEnergia(tipo){
    if (typeof Energia !== 'object' || !Energia) return;
    const ps = Energia.postos(), base = LUGAR_DA_ENERGIA[tipo], repetidos = ps.filter(p => p.tipo === tipo).length;
    if (repetidos >= 3){ f().api.aviso('Já há 3 desse', 1.4); return; }
    ps.push({tipo, x:base.x + repetidos * 1.1, z:base.z - repetidos * 1.1, rot:Math.PI, tanque:tipo === 'fogueira' ? 600 : tipo === 'gerador' ? 1200 : 0, ligado:true, barulho:0, aviso:0, pisca:0});
  }
  function porCachorro(){
    if (typeof Cachorro !== 'object' || !Cachorro) return;
    if (Cachorro.lista().length >= 3){ f().api.aviso('Já há 3 cachorros', 1.4); return; }
    Cachorro.soltarVira({x:P.meio.x + 2 + Math.random() * 2, z:P.meio.z - 6 + Math.random() * 2});
  }
  function noite(liga){ cfg.noite = liga; const c = $('noite'); if (c){ c.checked = liga; c.dispatchEvent(new Event('change', {bubbles:true})); } }
  function velocidade(v){
    cfg.velocidade = v;
    const r = $('ritmo'); if (!r) return;
    r.min = '0.001'; r.max = '2'; r.step = 'any'; r.value = String(v || .001); r.dispatchEvent(new Event('input', {bubbles:true}));
  }
  function aplicarTorres(){ const A = posto(); if (A) Torretas.trocarFaccao(A, cfg.facTorres, MISTURAS[cfg.mistura].tipos); }
  function miras(eu, zumbis, npcs){ if (temTorretas()) Object.assign(Torretas.N.alvos, {jogador:eu, zumbis, npcs}); }
  function painelDoPosto(ligado){ const A = posto(); if (A) Torretas.ligarPainel(A, ligado); }

  let rotina = null;                                   /* o que a cena atual repete sozinha */
  function limpar(){
    const m = mundo();
    $('npcTirar')?.click();
    m.zumbis.length = 0; m.jog.agarrado = null;
    const arm = Cena.armadilhas(); if (arm) Armadilhas.zerar(arm);
    if (typeof Energia === 'object' && Energia) Energia.postos().length = 0;
    if (typeof Cachorro === 'object' && Cachorro) Cachorro.lista().length = 0;
    const A = posto(); if (A){ Torretas.porGerador(A, true); Torretas.ligarPainel(A, true); }
    S().reforcos.length = 0; S().drones.length = 0;
    vida()?.zerar();
    for (const id of Object.keys(S().relacao)) S().relacao[id] = 'hostil';
    Efeitos.limpar?.();
    rotina = null; proximaVaga = 0; memNPC = new WeakMap(); memZ = new WeakMap(); memCao = new WeakMap(); memPosto = new WeakMap();
    registro.length = 0; for (const k of Object.keys(contagem)){ contagem[k] = 0; delete ultimaVez[k]; } mudouRegistro = true;
  }
  function padroes(){
    Object.assign(cfg, {guerra:true, facTorres:'serra', mistura:'mista', fantasma:true});
    aplicarTorres(); miras(true, true, true); noite(false); velocidade(1); if (vida()) vida().N.ativo = true;
    if ($('npcArmas')) $('npcArmas').value = 'padrao';
    if ($('npcRadio')) $('npcRadio').value = 'chefe';
  }
  const repetir = (cada, fn) => { let t = cada; return dt => { if ((t -= dt) <= 0){ t = cada; fn(); } }; };

  /* ---------------------------------------------------------------- as cenas prontas */
  const CENAS = {
    torres:{nome:'Zumbis contra as torretas', sistemas:['torretas', 'zumbis', 'armadilhas'],
      conta:'Oito zumbis entram pelo sul. Uma isca na frente do posto, tocando de tempos em tempos, puxa eles para o alcance das torretas.',
      observe:['quem as torretas escolhem primeiro (o mais perto que enxergam)', 'a de sucata engasgando', 'o alarme passando de uma torreta para as outras', 'os tiros acordando zumbis que ainda vagavam'],
      montar(){ porZumbis('comum', 6, {x:0, z:-13}); porZumbis('arrastado', 1, {x:5, z:-14}); porZumbis('corredor', 1, {x:-5, z:-14}); porIsca(P.frenteDoPosto); rotina = repetir(Armadilhas.TIPOS.isca.toca + 2, () => { if (mundo().zumbis.some(Combate.vivo)) porIsca(P.frenteDoPosto); }); }},
    faccoes:{nome:'Briga entre duas facções', sistemas:['npcs'],
      conta:'Asfalto entra pelo lado laranja e Serra pelo lado azul, uns de frente para os outros, com o mapa cheio de cobertura. O posto das torretas fica desligado.',
      observe:['quem avisa por rádio e quem grita', 'quem leva susto e corre para o abrigo', 'o chefe usando pistola enquanto o resto briga de perto', 'o grupo cercando o último lugar onde viu alguém'],
      montar(){ painelDoPosto(false); porNPCs('asfalto', 4, {x:-8.5, z:1.5}, {x:8.5, z:1.5}); porNPCs('serra', 4, {x:8.5, z:1.5}, {x:-8.5, z:1.5}); }},
    invasao:{nome:'Invasão ao posto', sistemas:['torretas', 'npcs'],
      conta:'As torretas são da Serra. Cinco do Asfalto, todos com rádio, avançam do meio do pátio em direção ao posto.',
      observe:['a torreta reconhecendo quem chega', 'quem é atingido correndo para trás de uma cobertura', 'o pedido de reforço pelo rádio', 'quem passa pelo ponto cego, pelos lados'],
      montar(){ if ($('npcRadio')) $('npcRadio').value = 'todos'; mandarIr(porNPCs('asfalto', 5, {x:0, z:-7}, P.posto), {x:0, z:9}); rotina = repetir(14, () => mandarIr(S().lista.filter(n => NPCs.vivo(n) && ['rotina', 'voltando', 'curioso'].includes(n.estado)), {x:0, z:11})); }},
    energia:{nome:'Noite com gerador e alarme', sistemas:['energia', 'zumbis', 'npcs'],
      conta:'É noite. O gerador alimenta a lâmpada e o alarme; a fogueira ilumina o canto. Três Vira-Latas fazem a guarda e seis zumbis rondam por perto.',
      observe:['o barulho do gerador acordando zumbis', 'o alarme disparando antes de eles chegarem', 'os Vira-Latas reagindo ao que veem (não ao alarme)', 'os zumbis indo atrás da pessoa mais perto'],
      montar(){ painelDoPosto(false); noite(true); for (const t of ['gerador', 'lampada', 'alarme', 'fogueira']) porEnergia(t); porNPCs('viralatas', 3, {x:9, z:-11}, {x:-6, z:-15}); porZumbis('comum', 6, {x:-5, z:-14}); }},
    armadilhas:{nome:'Armadilhas no caminho', sistemas:['armadilhas', 'zumbis'],
      conta:'Há armadilhas na faixa roxa. Os zumbis entram pelo sul e uma isca do outro lado da faixa faz eles atravessarem.',
      observe:['a de urso prendendo', 'o fio derrubando', 'a lata de pregos estourando e atingindo vários', 'quem passa pelos buracos entre elas'],
      montar(){ painelDoPosto(false); for (const [t, x, z] of [['urso', -3.6, -5.6], ['urso', 1.9, -6.2], ['urso', .9, -4.3], ['fio', -1.4, -4.6], ['tabua', 3.4, -4.6], ['tabua', 2.2, -3.4], ['fio', 1.3, -2.7], ['pregos', -.9, -6.4]]) if (Armadilhas.TIPOS[t]) porArmadilha(t, x, z); porZumbis('comum', 6, {x:0, z:-14}); porZumbis('corredor', 2, {x:3, z:-16}); const alvo = {x:1.6, z:.2}; porIsca(alvo); rotina = repetir(Armadilhas.TIPOS.isca.toca + 2, () => { if (mundo().zumbis.some(Combate.vivo)) porIsca(alvo); }); }},
    tudo:{nome:'Tudo ao mesmo tempo', sistemas:['torretas', 'zumbis', 'npcs', 'energia', 'armadilhas', 'cachorros'],
      conta:'Torretas ligadas, Asfalto de um lado, Vira-Latas do outro, zumbis pelo sul, armadilhas na faixa, gerador com alarme no canto e um cachorro solto.',
      observe:['qual sistema vence e qual quase não aparece', 'as brigas atraindo zumbis', 'as torretas dividindo a atenção', 'se alguma coisa parece injusta ou parada demais'],
      montar(){ for (const t of ['gerador', 'alarme']) porEnergia(t); for (const [t, x, z] of [['urso', -3.4, -5.5], ['fio', 1.5, -4.2], ['pregos', 3.4, -6]]) porArmadilha(t, x, z); porNPCs('asfalto', 3, {x:-9.5, z:2}, P.meio); porNPCs('viralatas', 3, {x:9.5, z:-1.5}, P.meio); porZumbis('comum', 6, {x:0, z:-14}); porZumbis('brutamontes', 1, {x:-6, z:-16}); porCachorro(); porIsca(P.aposFaixa); }},
  };
  /* ---- a vida das facções: aqui as que não são rivais ficam em paz (a guerra de todas fica desligada) */
  const emPaz = () => { cfg.guerra = false; painelDoPosto(false); };
  const pedirAtividade = (lista, tentativas = 12) => { let t = 0, falta = [...lista]; rotina = dt => { if (!falta.length || (t -= dt) > 0) return; t = .4; falta = falta.filter(([fac, qual]) => !vida().atividade(fac, qual)); if (!--tentativas) falta = []; }; };
  Object.assign(CENAS, {
    dia:{grupo:'facoes', nome:'Um dia calmo: brincando e jogando', sistemas:['vida', 'npcs'],
      conta:'Três bandos em paz. Os Vira-Latas jogam bola, os Tropeiros jogam cartas e a Guarda do Mandu marcha em formação. Depois cada um escolhe a próxima atividade sozinho.',
      observe:['a bola passando de um para o outro e o grito de gol', 'quem ganha a mão de cartas e quem reclama', 'o chefe do Mandu puxando a coluna', 'os ícones de humor em cima das cabeças'],
      montar(){ emPaz(); porNPCs('viralatas', 4, {x:9, z:-7}, P.meio); porNPCs('tropeiros', 3, {x:-9.5, z:3}, P.meio); porNPCs('mandu', 4, {x:8, z:7}, P.meio); pedirAtividade([['viralatas', 'bola'], ['tropeiros', 'cartas'], ['mandu', 'marcha']]); }},
    treino:{grupo:'facoes', nome:'Treino: golpes, flexões e pontaria', sistemas:['vida'],
      conta:'A Força Mantiqueira faz exercício com o chefe contando, os Donos do Asfalto treinam golpes em pares e a Guarda do Mandu pratica pontaria num alvo.',
      observe:['as flexões virando polichinelo a cada oito', 'um ataca e o outro defende, trocando de vez', 'a pedra voando até o alvo e a reação do grupo', 'o chefe corrigindo quem treina'],
      montar(){ emPaz(); porNPCs('mantiqueira', 5, {x:9, z:-6}, P.meio); porNPCs('asfalto', 5, {x:-9.5, z:2.5}, P.meio); porNPCs('mandu', 3, {x:8, z:7}, P.meio); pedirAtividade([['mantiqueira', 'flexoes'], ['asfalto', 'treino_golpes'], ['mandu', 'mira']]); }},
    noitada:{grupo:'facoes', nome:'Noite: fogueira, dança e cochilo', sistemas:['vida'],
      conta:'É noite. A Safra Negra conta caso em volta da fogueira, os Vira-Latas dançam com o rádio ligado e os Tropeiros se revezam para cochilar.',
      observe:['quem conta a história e quem ri', 'a roda de dança girando com as notas musicais', 'um deitado dormindo e os outros falando baixo'],
      montar(){ emPaz(); noite(true); porNPCs('safra', 4, {x:-9.5, z:2}, P.meio); porNPCs('viralatas', 4, {x:8.5, z:-7}, P.meio); porNPCs('tropeiros', 3, {x:8, z:7}, P.meio); pedirAtividade([['safra', 'fogueira'], ['viralatas', 'danca'], ['tropeiros', 'soneca']]); }},
    confronto:{grupo:'facoes', nome:'Confronto ensaiado (escolha as táticas em Ajustes)', sistemas:['vida', 'npcs'],
      conta:'Duas facções rivais se encontram. Cada lado vai ao seu ponto, o chefe anuncia a tática, todos formam, provocam, gritam o lema e atacam. Depois: comemoração, luto, recuo ou rendição, conforme o que acontecer.',
      observe:['o chefe anunciando a tática', 'a formação antes do ataque e o grito de guerra', 'quando a moral cai: retirada com um cobrindo, ou rendição', 'o que o vencedor faz depois'],
      montar(){ painelDoPosto(false); const a = cfg.facA, b = cfg.facB === cfg.facA ? (a === 'serra' ? 'asfalto' : 'serra') : cfg.facB; porNPCs(a, 5, {x:8.8, z:1.5}, {x:-8.8, z:1.5}); porNPCs(b, 5, {x:-8.8, z:1.5}, {x:8.8, z:1.5}); vida().taticaDe(a, cfg.taticaA); vida().taticaDe(b, cfg.taticaB); }},
    tocaia:{grupo:'facoes', nome:'Tocaia: Serra espera o Asfalto', sistemas:['vida', 'npcs'],
      conta:'A Irmandade da Serra escolhe a emboscada e se abaixa atrás das coberturas. Os Donos do Asfalto vêm em cunha, correndo.',
      observe:['a Serra quieta, abaixada', 'o salto quando o Asfalto chega perto', 'a cunha tentando rachar o grupo'],
      montar(){ painelDoPosto(false); porNPCs('serra', 4, {x:8.8, z:1.5}, {x:-8.8, z:1.5}); porNPCs('asfalto', 5, {x:-8.8, z:1.5}, {x:8.8, z:1.5}); vida().taticaDe('serra', 'emboscada'); vida().taticaDe('asfalto', 'cunha'); }},
    desigual:{grupo:'facoes', nome:'Em desvantagem: roda de defesa, recuo e rendição', sistemas:['vida', 'npcs'],
      conta:'Três Tropeiros encontram seis Donos do Asfalto. Em menor número, eles se juntam para se defender; perdendo, podem recuar ou o último se render.',
      observe:['a roda de costas com costas', 'a retirada com um segurando os outros', 'o último de mãos para o alto e o chefe rival decidindo', 'a festa de um lado e o que sobra do outro'],
      montar(){ painelDoPosto(false); porNPCs('tropeiros', 3, {x:8, z:1.5}, {x:-8, z:1.5}); porNPCs('asfalto', 5, {x:-8.8, z:1.5}, {x:8, z:1.5}); porNPCs('asfalto', 1, {x:-8.8, z:4.5}, {x:8, z:1.5}); vida().taticaDe('tropeiros', 'circulo'); vida().taticaDe('asfalto', 'linha'); }},
  });

  /* ---- conversa e carisma: aqui você anda e fala (a câmera é a sua e ninguém está "só observando") */
  const naConversa = () => { cfg.guerra = false; painelDoPosto(false); cfg.fantasma = false; cfg.camera = 'jogador'; S().guerra = false; };
  /* põe uma pessoa num ponto certo, olhando para você */
  function porNaFrente(fac, ondeEle, ondeEu){
    const [n] = porNPCs(fac, 1, ondeEle, ondeEu); if (!n) return null;
    const rumo = Math.atan2(ondeEu.x - ondeEle.x, ondeEu.z - ondeEle.z);
    Object.assign(n, {x:ondeEle.x, z:ondeEle.z, rumo, posto:{x:ondeEle.x, z:ondeEle.z, rumo}, quer:{x:ondeEle.x, z:ondeEle.z}, espera:60});
    return n;
  }
  const euEm = (p, olhando) => Arena.irPara(p.x, p.z, Math.atan2(olhando.x - p.x, olhando.z - p.z));
  const facDaConversa = () => nomeCurto(cfg.facConversa);
  Object.assign(CENAS, {
    guarda:{grupo:'conversa', nome:'Guarda desconfiado: “Parado! Quem é você?”', sistemas:['conversa', 'npcs'],
      conta:'Um guarda da facção escolhida (em Ajustes) desconfia de você. Aperte E, ou toque no botão verde ou vermelho, e responda. Se demorar ou chegar muito perto, a paciência acaba.',
      observe:['a porcentagem de cada jeito de falar', 'o corpo dele mostrando o humor', 'errando até o fim: expulsão ou briga', 'compare com o carisma fixado em 1 e em 9'],
      montar(){ naConversa(); const eu_ = {x:0, z:-2}, ele = {x:0, z:3.4}; euEm(eu_, ele); porNaFrente(cfg.facConversa, ele, eu_); S().relacao[cfg.facConversa] = 'desconfiada'; }},
    puxar:{grupo:'conversa', nome:'Puxar conversa com gente em paz', sistemas:['conversa', 'npcs'],
      conta:'Duas pessoas da facção escolhida estão em paz com você. Chegue perto, olhando para uma, e aperte E: cumprimentar, perguntar da área, pedir água ou comida, ou provocar.',
      observe:['as falas mudando conforme o carisma', 'o que ele conta da área bate com o que está no pátio', 'provocando duas vezes: o que acontece com cada facção'],
      montar(){ naConversa(); const eu_ = {x:0, z:-1}, ele = {x:0, z:1.2}; euEm(eu_, ele); porNaFrente(cfg.facConversa, ele, eu_); porNaFrente(cfg.facConversa, {x:3.2, z:2.6}, eu_); S().relacao[cfg.facConversa] = 'amiga'; porZumbis('comum', 1, {x:-13, z:-14}); }},
    pedido:{grupo:'conversa', nome:'Pedido de ajuda com entrega (evento)', sistemas:['conversa', 'npcs'],
      conta:'Alguém da facção escolhida chama você para levar um pacote. Pergunte, tente convencer ou insistir, aceite e, na entrega, convença quem recebe.',
      observe:['“Convencer ou insistir”: ganhar confiança, arrancar a verdade e pedir paga a mais', 'discordar da causa com carisma baixo e alto', 'se arrancar a verdade, ele avisa da traição antes'],
      montar(){ naConversa(); const eu_ = {x:0, z:-6}; euEm(eu_, P.meio); S().relacao[cfg.facConversa] = 'desconfiada'; if (typeof Eventos === 'object') setTimeout(() => { if (cfg.cena === 'pedido' && !Eventos.criarEvento('entrega', cfg.facConversa)) f().api.aviso('Não achei lugar para o pedido: toque no botão da cena de novo', 2.4); }, 400); }},
  });

  function rodarCena(id){
    const C = CENAS[id]; if (!C) return;
    soltarJogo(); limpar(); padroes(); cfg.cena = id; cfg.camera = 'cima'; recentrar();
    C.montar(); S().guerra = cfg.guerra; anotar('Cena montada: ' + C.nome, C.sistemas[0]);       /* a guerra (ou a paz) já vale no primeiro quadro */
    aba = 'explica'; if (estreita() || C.grupo === 'conversa') aberto = false;       /* na conversa, o menu sai da frente */
    desenhar(); aplicarCamera();
  }

  /* ---------------------------------------------------------------- a câmera de quem observa */
  const orbita = {x:0, z:2.5, y:0, giro:0, alto:1.02, longe:34};
  let seguindo = 0, seguido = null;
  function recentrar(){ Object.assign(orbita, {x:0, z:2.5, y:0, giro:0, alto:1.02, longe:34}); seguido = null; }
  function atores(){
    const lista = [];
    for (const T of posto()?.torres || []) lista.push({nome:'Torreta ' + (T.t.tipo === 'fab' ? 'fabricada' : 'de sucata'), pos:() => T.t, y:1});
    for (const n of S().lista) if (NPCs.vivo(n)) lista.push({nome:nomeCurto(n.fac), pos:() => n, y:1, vivo:() => NPCs.vivo(n)});
    for (const z of mundo().zumbis) if (Combate.vivo(z)) lista.push({nome:z.t.nome, pos:() => z, y:1, vivo:() => Combate.vivo(z)});
    for (const c of typeof Cachorro === 'object' && Cachorro ? Cachorro.lista() : []) lista.push({nome:c.nome, pos:() => c, y:.5});
    return lista;
  }
  function seguirProximo(){
    const lista = atores(); if (!lista.length){ f().api.aviso('Não há ninguém para seguir', 1.4); return; }
    seguido = lista[seguindo++ % lista.length]; cfg.camera = 'seguir'; orbita.longe = 7.5; orbita.alto = .5; aplicarCamera(); desenhar();
  }
  function camera(){
    if (cfg.camera === 'seguir' && seguido){
      if (seguido.vivo && !seguido.vivo()){ const outros = atores(); seguido = outros[seguindo++ % Math.max(1, outros.length)] || null; }
      if (seguido){ const q = seguido.pos(); orbita.x += (q.x - orbita.x) * .18; orbita.z += (q.z - orbita.z) * .18; orbita.y = seguido.y; }
    }
    const c = Math.cos(orbita.alto), olho = [orbita.x - Math.sin(orbita.giro) * c * orbita.longe, orbita.y + Math.sin(orbita.alto) * orbita.longe, orbita.z - Math.cos(orbita.giro) * c * orbita.longe];
    const d = [orbita.x - olho[0], orbita.y - olho[1], orbita.z - olho[2]], t = Math.hypot(...d) || 1;
    return {olho, dir:d.map(v => v / t)};
  }
  const observando = () => cfg.camera !== 'jogador';
  function aplicarCamera(){
    Estande.cameraOverride(observando() ? camera : null);
    document.body.classList.toggle('lab-observando', observando());
    if (observando()) Estande.soltarMouse?.();
  }
  function girar(dx, dy){ orbita.giro += dx; orbita.alto = preso(orbita.alto + dy, .18, 1.5); }
  const aproximar = k => { orbita.longe = preso(orbita.longe * k, 4, 55); };
  /* arrastar o dedo (ou o mouse) no jogo gira a câmera; dois dedos aproximam e arrastam o pátio.
     Vale na fase de captura, antes de o jogo tratar o clique como golpe */
  const dedos = new Map();
  let aberturaAntes = 0, meioAntes = null;
  const doJogo = e => observando() && !e.target?.closest?.('#lab, #labAbrir, #labLegendas, #erroDeModulo, #faixaDasTorres') && !!e.target?.closest?.('.tela');
  for (const tipo of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel']) addEventListener(tipo, e => {
    if (!doJogo(e) && !dedos.has(e.pointerId)) return;
    e.stopImmediatePropagation(); if (e.cancelable) e.preventDefault();
    if (tipo === 'pointerdown'){ dedos.set(e.pointerId, {x:e.clientX, y:e.clientY}); aberturaAntes = 0; meioAntes = null; return; }
    if (tipo !== 'pointermove'){ dedos.delete(e.pointerId); aberturaAntes = 0; meioAntes = null; return; }
    const antes = dedos.get(e.pointerId); if (!antes) return;
    const agora_ = {x:e.clientX, y:e.clientY}; dedos.set(e.pointerId, agora_);
    if (dedos.size === 1) girar(-(agora_.x - antes.x) * .006, (agora_.y - antes.y) * .004);
    else {
      const [a, b] = [...dedos.values()], abertura = Math.hypot(a.x - b.x, a.y - b.y), meio = {x:(a.x + b.x) / 2, y:(a.y + b.y) / 2};
      if (aberturaAntes) aproximar(aberturaAntes / Math.max(20, abertura));
      if (meioAntes){
        const k = orbita.longe * .0018, dx = (meio.x - meioAntes.x) * k, dy = (meio.y - meioAntes.y) * k, s = Math.sin(orbita.giro), c = Math.cos(orbita.giro);
        orbita.x = preso(orbita.x + c * dx + s * dy, -20, 20); orbita.z = preso(orbita.z - s * dx + c * dy, -20, 20);
        if (cfg.camera === 'seguir'){ cfg.camera = 'cima'; seguido = null; }
      }
      aberturaAntes = abertura; meioAntes = meio;
    }
  }, {capture:true, passive:false});
  for (const tipo of ['mousedown', 'mouseup', 'click', 'dblclick', 'contextmenu', 'touchstart', 'touchmove', 'touchend']) addEventListener(tipo, e => { if (doJogo(e)){ e.stopImmediatePropagation(); if (e.cancelable) e.preventDefault(); } }, {capture:true, passive:false});
  addEventListener('wheel', e => { if (!doJogo(e)) return; e.stopImmediatePropagation(); e.preventDefault(); aproximar(e.deltaY > 0 ? 1.12 : .89); }, {capture:true, passive:false});

  /* ---------------------------------------------------------------- a tela */
  let caixa = null, corpo = null, abas = null, abridor = null, legendas = null, aberto = true, aba = 'cenas', verComo = {};
  const estreita = () => (document.querySelector('.tela')?.clientWidth || 999) < 640;
  const botao = (texto, faz, classe) => { const b = el('button', classe || '', texto); b.type = 'button'; b.addEventListener('click', () => { b.blur(); faz(); desenhar(); }); return b; };
  const grupoDe = (...itens) => { const d = el('div', 'linha'); d.append(...itens); return d; };
  const titulo = t => el('h4', '', t);
  const marca = (texto, valor, faz) => { const l = el('label', 'marca'), c = el('input'); c.type = 'checkbox'; c.checked = !!valor; c.addEventListener('change', () => { c.blur(); faz(c.checked); desenhar(); }); l.append(c, el('span', '', texto)); return l; };
  const escolha = (rotulo, opcoes, valor, faz) => { const l = el('label', 'escolha'), s = el('select'); for (const [v, nome] of Object.entries(opcoes)){ const o = el('option', '', nome); o.value = v; s.append(o); } s.value = valor; s.addEventListener('change', () => { s.blur(); faz(s.value); desenhar(); }); l.append(el('span', '', rotulo), s); return l; };
  const FACS = () => Object.fromEntries(NPCs.IDS.map(id => [id, nomeCurto(id)]));

  function abaCenas(){
    const lista = [el('p', 'nota', 'Cada botão limpa o pátio e monta uma situação. Depois a explicação aparece sozinha.')];
    for (const [bloco, nomeDoBloco] of [['conversa', 'Conversa e carisma'], ['facoes', 'Vida e confronto das facções'], ['sistemas', 'Sistemas do jogo']]){
      lista.push(titulo(nomeDoBloco));
      for (const [id, C] of Object.entries(CENAS)){
        if ((C.grupo || 'sistemas') !== bloco) continue;
        const b = botao('', () => rodarCena(id), 'cena' + (cfg.cena === id ? ' atual' : ''));
        b.append(el('b', '', C.nome), el('small', '', C.sistemas.map(s => SISTEMAS[s].nome).join(' · ')));
        lista.push(b);
      }
    }
    lista.push(botao('🧹 Limpar o pátio', () => { limpar(); cfg.cena = null; padroes(); }));
    return lista;
  }
  function abaAjustes(){
    const A = posto(), l = [];
    l.push(titulo('Câmera e tempo'));
    l.push(grupoDe(botao('De cima', () => { cfg.camera = 'cima'; recentrar(); aplicarCamera(); }, cfg.camera === 'cima' ? 'ligado' : ''), botao('Seguir o próximo', seguirProximo, cfg.camera === 'seguir' ? 'ligado' : ''), botao('Andar eu mesmo', () => { cfg.camera = 'jogador'; aplicarCamera(); soltarJogo(); if (estreita()) aberto = false; }, cfg.camera === 'jogador' ? 'ligado' : '')));
    if (observando()) l.push(grupoDe(botao('⟲', () => girar(.4, 0)), botao('⟳', () => girar(-.4, 0)), botao('＋ perto', () => aproximar(.8)), botao('－ longe', () => aproximar(1.25))), el('p', 'nota', 'Arraste no jogo para girar. Dois dedos (ou a rodinha) aproximam.'));
    l.push(grupoDe(...[[0, '⏸ Parar'], [.25, '¼'], [.5, '½'], [1, '1×'], [2, '2×']].map(([v, n]) => botao(n, () => velocidade(v), cfg.velocidade === v ? 'ligado' : ''))));
    l.push(marca('Só observar: ninguém me percebe nem me ataca', cfg.fantasma, v => { cfg.fantasma = v; }));
    l.push(marca('Noite', cfg.noite, noite));
    l.push(marca('Mostrar até onde os NPCs enxergam', $('npcVisao')?.checked, v => { const c = $('npcVisao'); if (c){ c.checked = v; c.dispatchEvent(new Event('change', {bubbles:true})); } }));
    l.push(marca('Mostrar o que os NPCs pensam', $('npcPensa')?.checked, v => { const c = $('npcPensa'); if (c){ c.checked = v; c.dispatchEvent(new Event('change', {bubbles:true})); } }));

    if (typeof Carisma === 'object' && Carisma){
      l.push(titulo('Conversa e carisma'));
      l.push(grupoDe(escolha('Facção da conversa', FACS(), cfg.facConversa, v => { cfg.facConversa = v; }), escolha('Carisma', {auto:'do jogo', ...Object.fromEntries(Array.from({length:11}, (_, i) => ['n' + i, String(i)]))}, Carisma.teste() === null ? 'auto' : 'n' + Carisma.teste(), v => { Carisma.fixar(v === 'auto' ? null : Number(v.slice(1))); const s = $('carTeste'); if (s) s.value = v === 'auto' ? 'auto' : v.slice(1); })));
      l.push(grupoDe(botao('💬 Guarda', () => rodarCena('guarda')), botao('💬 Puxar conversa', () => rodarCena('puxar')), botao('💬 Pedido', () => rodarCena('pedido'))));
      l.push(el('p', 'nota', 'O carisma fixado aqui vale só no laboratório. Agora, com ' + facDaConversa() + ': ' + Carisma.nivel(cfg.facConversa) + ' de 10.'));
    }

    const V = vida();
    if (V){
      l.push(titulo('Humor, atividades e táticas'));
      l.push(marca('Vida das facções ligada', V.N.ativo, v => { V.N.ativo = v; }));
      l.push(grupoDe(escolha('Bando', FACS(), cfg.bando, v => { cfg.bando = v; }), escolha('Atividade', Object.fromEntries(Object.entries(V.ATIVIDADES).map(([k, a]) => [k, a.nome])), cfg.atividade, v => { cfg.atividade = v; })));
      const noPatio = () => { soltarJogo(); if (S().lista.some(n => NPCs.vivo(n) && n.fac === cfg.bando)) return false; cfg.guerra = false; porNPCs(cfg.bando, 4, P.meio, P.zumbis); S().guerra = false; return true; };
      l.push(grupoDe(botao('▶ Começar a atividade', () => { noPatio(); setTimeout(() => { if (!V.atividade(cfg.bando, cfg.atividade)) f().api.aviso('Este bando está ocupado ou é pequeno demais para isso', 2.2); }, 500); })));
      l.push(grupoDe(botao('🎉 Comemorar', () => { noPatio(); setTimeout(() => V.festejar(cfg.bando), 500); }), botao('🕯 Luto', () => { noPatio(); setTimeout(() => V.lamentar(cfg.bando), 500); }), botao('😄 Moral alta', () => V.humor(cfg.bando, 95)), botao('😟 Moral baixa', () => V.humor(cfg.bando, 18))));
      const taticas = {'':'a facção escolhe', ...Object.fromEntries(Object.entries(V.TATICAS).map(([k, t]) => [k, t.nome]))};
      l.push(grupoDe(escolha('Tática do grupo azul', taticas, cfg.taticaA, v => { cfg.taticaA = v; }), escolha('Tática do laranja', taticas, cfg.taticaB, v => { cfg.taticaB = v; })));
      l.push(grupoDe(botao('⚔ Começar o confronto (usa as facções de “Facções”, abaixo)', () => rodarCena('confronto'))));
    }

    l.push(titulo('Torretas do posto'));
    if (A){
      l.push(escolha('Facção', FACS(), cfg.facTorres, v => { cfg.facTorres = v; aplicarTorres(); }));
      l.push(escolha('Modelos', Object.fromEntries(Object.entries(MISTURAS).map(([k, m]) => [k, m.nome])), cfg.mistura, v => { cfg.mistura = v; aplicarTorres(); }));
      l.push(el('span', 'rotulo', 'Miram em:'));
      l.push(grupoDe(marca('mim', Torretas.N.alvos.jogador, v => { Torretas.N.alvos.jogador = v; }), marca('zumbis', Torretas.N.alvos.zumbis, v => { Torretas.N.alvos.zumbis = v; }), marca('outras facções', Torretas.N.alvos.npcs, v => { Torretas.N.alvos.npcs = v; })));
      l.push(marca('Painel ligado', A.painel, painelDoPosto));
      l.push(grupoDe(botao('Destruir o gerador', () => Torretas.porGerador(A, false)), botao('Consertar', () => Torretas.porGerador(A, true))));
      l.push(grupoDe(botao('Pegar chip + embaralhador', () => { Inventario.receber({tipo:'chip_' + A.p.fac, n:1}); Inventario.receber({tipo:'embaralhador', n:1}); }), botao('📡 Ligar / desligar', () => { soltarJogo(); Torretas.alternar(); })));
    }

    l.push(titulo('Facções'));
    l.push(grupoDe(escolha('Grupo azul', FACS(), cfg.facA, v => { cfg.facA = v; }), escolha('Quantos', {1:'1', 2:'2', 3:'3', 4:'4', 5:'5'}, String(cfg.qtdA), v => { cfg.qtdA = Number(v); }), botao('Pôr no azul', () => { soltarJogo(); porNPCs(cfg.facA, cfg.qtdA, P.ladoA, P.ladoB); })));
    l.push(grupoDe(escolha('Grupo laranja', FACS(), cfg.facB, v => { cfg.facB = v; }), escolha('Quantos', {1:'1', 2:'2', 3:'3', 4:'4', 5:'5'}, String(cfg.qtdB), v => { cfg.qtdB = Number(v); }), botao('Pôr no laranja', () => { soltarJogo(); porNPCs(cfg.facB, cfg.qtdB, P.ladoB, P.ladoA); })));
    l.push(marca('Guerra de todas contra todas (Asfalto e Serra são rivais sempre)', cfg.guerra, v => { cfg.guerra = v; }));
    l.push(escolha('Armas (próximos)', {padrao:'Só o chefe com pistola', perto:'Só armas de perto', fogo:'Todos com pistola'}, $('npcArmas')?.value || 'padrao', v => { if ($('npcArmas')) $('npcArmas').value = v; }));
    l.push(escolha('Rádio (próximos)', {chefe:'Só o chefe', todos:'Todos', ninguem:'Ninguém: só no grito'}, $('npcRadio')?.value || 'chefe', v => { if ($('npcRadio')) $('npcRadio').value = v; }));
    l.push(grupoDe(botao('Mandar todos ao meio', () => mandarIr(S().lista, P.meio)), botao('Mandar atacar o posto', () => mandarIr(S().lista, {x:0, z:10}))));
    l.push(marca('Eles são amigos meus (vale quando não estou só observando)', Object.values(S().relacao).every(r => r === 'amiga'), v => { for (const id of Object.keys(S().relacao)) S().relacao[id] = v ? 'amiga' : 'hostil'; for (const n of S().lista){ n.relacao = null; n.percep.delete('eu'); } }));

    l.push(titulo('Zumbis e barulho'));
    l.push(grupoDe(escolha('Tipo', NOME_ZUMBI(), cfg.zumbi, v => { cfg.zumbi = v; }), escolha('Quantos', {1:'1', 3:'3', 5:'5', 8:'8', 12:'12'}, String(cfg.qtdZumbi), v => { cfg.qtdZumbi = Number(v); }), botao('Pôr ao sul', () => { soltarJogo(); porZumbis(cfg.zumbi, cfg.qtdZumbi); })));
    l.push(el('span', 'rotulo', 'Isca tocando em:'));
    l.push(grupoDe(botao('Frente do posto', () => { soltarJogo(); porIsca(P.frenteDoPosto); }), botao('Meio', () => { soltarJogo(); porIsca(P.aposFaixa); }), botao('Entrada sul', () => { soltarJogo(); porIsca({x:2, z:-12}); })));

    l.push(titulo('Armadilhas, energia e cachorro'));
    const tipos = Object.fromEntries((Armadilhas.ORDEM || Object.keys(Armadilhas.TIPOS)).filter(t => Armadilhas.TIPOS[t] && Armadilhas.familia(t) !== 'isca').map(t => [t, Armadilhas.TIPOS[t].nome]));
    l.push(grupoDe(escolha('Armadilha', tipos, cfg.armadilha, v => { cfg.armadilha = v; }), botao('Pôr na faixa roxa', () => { soltarJogo(); armadilhaNaFaixa(cfg.armadilha); })));
    l.push(grupoDe(botao('Gerador', () => porEnergia('gerador')), botao('Lâmpada', () => porEnergia('lampada')), botao('Alarme', () => porEnergia('alarme')), botao('Fogueira', () => porEnergia('fogueira')), botao('🐕 Vira-lata', () => { soltarJogo(); porCachorro(); })));
    l.push(grupoDe(botao('Ligar / desligar geradores', () => { for (const p of Energia.postos()) if (p.tipo === 'gerador'){ p.ligado = !p.ligado; if (p.ligado && p.tanque <= 0) p.tanque = 1200; } }), botao('🧹 Limpar o pátio', () => { limpar(); cfg.cena = null; })));
    return l;
  }
  /* a explicação: a cena, cada sistema agora, como ele funciona e o que pode ser ajustado */
  let linhasDosSistemas = {}, listaDoRegistro = null;
  function abaExplica(){
    const C = cfg.cena ? CENAS[cfg.cena] : null, l = [];
    const quadro = el('div', 'quadro');
    quadro.append(el('b', '', C ? C.nome : 'Pátio livre'), el('p', '', C ? C.conta : 'Você está montando a situação pela aba Ajustes. Tudo o que entrar no pátio age pelas mesmas regras do jogo.'));
    if (C){ quadro.append(el('span', 'rotulo', 'Repare em:')); const ul = el('ul'); for (const o of C.observe) ul.append(el('li', '', o)); quadro.append(ul); }
    l.push(quadro, titulo('Sistemas agora (toque para entender)'));
    linhasDosSistemas = {};
    for (const [id, D] of Object.entries(SISTEMAS)){
      const cartao = el('div', 'sistema' + (C?.sistemas.includes(id) ? ' nacena' : '')); cartao.style.setProperty('--cor', D.cor);
      const cabeca = botao('', () => { verComo[id] = !verComo[id]; }, 'cabecaDoSistema');
      const nome = el('b', '', (verComo[id] ? '▾ ' : '▸ ') + D.nome), quantos = el('em', '', ''), estado = el('small', '', '');
      cabeca.append(nome, quantos, estado); cartao.append(cabeca);
      if (verComo[id]){
        const ul = el('ul'); for (const t of D.como()) ul.append(el('li', '', t));
        cartao.append(ul, el('p', 'ajuste', 'Dá para pedir ajuste em: ' + D.ajuste + '.'));
      }
      linhasDosSistemas[id] = {cartao, quantos, estado};
      l.push(cartao);
    }
    l.push(titulo('O que aconteceu (mais novo em cima)'));
    listaDoRegistro = el('div', 'registro'); l.push(listaDoRegistro);
    l.push(grupoDe(botao('📋 Copiar resumo para o Claude', copiar), botao('Esvaziar a lista', () => { registro.length = 0; mudouRegistro = true; })));
    l.push(el('p', 'nota', 'Os números são provisórios. Para mudar um comportamento, cole o resumo na conversa e diga o que quer diferente.'));
    mudouRegistro = true; atualizarExplica();
    return l;
  }
  const horario = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
  const itemDoRegistro = r => { const d = el('div', 'item'); d.style.setProperty('--cor', SISTEMAS[r.sistema].cor); d.append(el('i', '', SISTEMAS[r.sistema].nome), el('span', '', r.texto + (r.vezes > 1 ? '  ×' + r.vezes : '')), el('time', '', horario(r.t))); return d; };
  function atualizarExplica(){
    if (aba !== 'explica' || !aberto) return;
    const linhas = agora();
    for (const [id, x] of Object.entries(linhasDosSistemas)){
      x.estado.textContent = linhas[id]; x.quantos.textContent = contagem[id] ? String(contagem[id]) : '';
      x.cartao.classList.toggle('agindo', ultimaVez[id] !== undefined && relogio - ultimaVez[id] < 2.5);
    }
    if (mudouRegistro && listaDoRegistro){ mudouRegistro = false; listaDoRegistro.replaceChildren(...(registro.length ? registro.slice(0, 30).map(itemDoRegistro) : [el('p', 'nota', 'Nada ainda. Monte uma cena.')])); }
  }
  function resumo(){
    const linhas = agora(), alvos = temTorretas() ? Torretas.N.alvos : {};
    return ['Laboratório de sistemas (WO)', 'Cena: ' + (cfg.cena ? CENAS[cfg.cena].nome : 'pátio livre') + ' · tempo de cena: ' + horario(relogio),
      'Torretas: ' + nomeCurto(cfg.facTorres) + ', ' + MISTURAS[cfg.mistura].nome + ', miram em: ' + [alvos.jogador && 'mim', alvos.zumbis && 'zumbis', alvos.npcs && 'outras facções'].filter(Boolean).join(', '),
      'Só observar: ' + (cfg.fantasma ? 'sim' : 'não') + ' · noite: ' + (cfg.noite ? 'sim' : 'não') + ' · armas: ' + ($('npcArmas')?.value || '') + ' · rádio: ' + ($('npcRadio')?.value || ''),
      '', 'Sistemas agora:', ...Object.entries(SISTEMAS).map(([id, D]) => '- ' + D.nome + ' (' + contagem[id] + ' acontecimentos): ' + linhas[id]),
      '', 'Últimos acontecimentos (do mais antigo ao mais novo):', ...registro.slice(0, 25).reverse().map(r => horario(r.t) + ' [' + SISTEMAS[r.sistema].nome + '] ' + r.texto + (r.vezes > 1 ? ' x' + r.vezes : ''))].join('\n');
  }
  function copiar(){
    const texto = resumo(), pronto = () => f().api.aviso('Resumo copiado: cole na conversa', 2.4);
    const naMao = () => { const t = el('textarea', 'copiaNaMao'); t.value = texto; t.readOnly = true; corpo.append(t); t.focus(); t.select(); try { if (document.execCommand('copy')){ t.remove(); pronto(); } else f().api.aviso('Selecione o texto no fim do menu e copie', 3); } catch (e){ f().api.aviso('Selecione o texto no fim do menu e copie', 3); } };
    if (navigator.clipboard?.writeText) navigator.clipboard.writeText(texto).then(pronto, naMao); else naMao();
  }
  /* as legendas no jogo: os três últimos acontecimentos, mesmo com o menu fechado */
  let legendaAntes = '';
  function atualizarLegendas(){
    const novas = registro.filter(r => relogio - r.t < 7).slice(0, 3);
    const assinatura = novas.map(r => r.texto + r.vezes).join('|') + (aberto && aba === 'explica');
    if (assinatura === legendaAntes) return; legendaAntes = assinatura;
    legendas.replaceChildren(...(aberto && aba === 'explica' && !estreita() ? [] : novas.map(itemDoRegistro).reverse()));
  }
  function desenhar(){
    if (!caixa) return;
    caixa.hidden = !aberto; abridor.hidden = aberto;
    document.body.classList.toggle('lab-aberto', aberto);
    for (const b of abas.children) b.classList.toggle('ligado', b.dataset.aba === aba);
    const rolagem = corpo.scrollTop, mesma = corpo.dataset.aba === aba;
    listaDoRegistro = null; linhasDosSistemas = {};
    corpo.dataset.aba = aba;
    corpo.replaceChildren(...(aba === 'cenas' ? abaCenas() : aba === 'ajustes' ? abaAjustes() : abaExplica()));
    corpo.scrollTop = mesma ? rolagem : 0;
    legendaAntes = '';
  }
  function montarTela(){
    const estilo = el('style');
    estilo.textContent = `#lab{position:absolute;left:8px;top:8px;bottom:8px;width:min(320px,62%);z-index:40;display:flex;flex-direction:column;background:rgba(14,15,18,.95);color:#eceee8;border-top:4px solid #e8741e;font:12.5px/1.4 Inter,system-ui,sans-serif;touch-action:pan-y}
      #lab[hidden],#labAbrir[hidden]{display:none}
      #lab header{display:flex;align-items:center;gap:4px;padding:6px 6px 0}#lab header b{flex:1;font-size:13px}
      #lab nav{display:flex;gap:3px;padding:6px 6px 0}#lab nav button{flex:1}
      #lab .corpo{flex:1;overflow:auto;overscroll-behavior:contain;padding:6px 8px 10px;-webkit-overflow-scrolling:touch}
      #lab button,#labAbrir{background:#2a2c33;color:#fff;border:1px solid rgba(255,255,255,.22);padding:6px 8px;min-height:32px;font:700 12px Inter,system-ui,sans-serif;cursor:pointer;touch-action:manipulation}
      #lab button.ligado{background:#e8741e;color:#17171a;border-color:#e8741e}
      #lab .linha{display:flex;flex-wrap:wrap;gap:4px;align-items:flex-end;margin:4px 0}#lab .linha>button{flex:1 1 auto}
      #lab h4{margin:12px 0 4px;font-size:11px;letter-spacing:.06em;text-transform:uppercase;color:#ffb020}
      #lab .nota{margin:5px 0;color:#b6b9b0;font-size:11.5px}#lab .rotulo{display:block;margin:6px 0 2px;color:#c6c8c0;font-size:11.5px}
      #lab .marca{display:flex;gap:6px;align-items:center;margin:4px 0;min-height:26px;cursor:pointer}#lab .marca input{width:17px;height:17px;flex:none;margin:0}
      #lab .escolha{display:flex;flex-direction:column;flex:1 1 90px;gap:1px;margin:2px 0;font-size:11px;color:#c6c8c0}
      #lab select{width:100%;min-height:30px;background:#1b1c21;color:#fff;border:1px solid rgba(255,255,255,.25);font:600 12px Inter,system-ui,sans-serif;margin:0}
      #lab .cena{display:block;width:100%;text-align:left;margin:5px 0;padding:8px 10px}#lab .cena b{display:block;font-size:13px}#lab .cena small{color:#b6b9b0;font-weight:600}#lab .cena.atual{border-color:#e8741e;border-left-width:4px}
      #lab .quadro{background:#1f2127;border-left:4px solid #e8741e;padding:8px 10px}#lab .quadro>b{font-size:13.5px}#lab .quadro p{margin:4px 0}#lab ul{margin:3px 0;padding-left:17px}#lab li{margin:2px 0}
      #lab .sistema{border-left:4px solid var(--cor);background:#1b1c21;margin:4px 0;opacity:.72}#lab .sistema.nacena,#lab .sistema.agindo{opacity:1}#lab .sistema.agindo{background:#2b2e22;box-shadow:inset 0 0 0 1px var(--cor)}
      #lab .cabecaDoSistema{display:grid;grid-template-columns:1fr auto;width:100%;text-align:left;background:none;border:0}#lab .cabecaDoSistema em{font-style:normal;color:var(--cor)}#lab .cabecaDoSistema small{grid-column:1/-1;font-weight:600;color:#d6d8d0}
      #lab .sistema ul,#lab .sistema .ajuste{font-size:11.5px;padding-right:8px}#lab .sistema .ajuste{margin:5px 0 7px 8px;color:#ffd58a}
      #lab .item,#labLegendas .item{display:grid;grid-template-columns:1fr auto;gap:0 6px;border-left:3px solid var(--cor);padding:3px 7px;margin:3px 0;background:#1b1c21}
      .item i{font-style:normal;font-weight:800;font-size:10px;text-transform:uppercase;color:var(--cor)}.item time{grid-row:1;grid-column:2;color:#8c8f86;font-size:10px}.item span{grid-column:1/-1}
      #lab .copiaNaMao{width:100%;height:120px;font:11px monospace}
      #labAbrir{position:absolute;left:8px;top:8px;z-index:40;border-top:3px solid #e8741e;background:rgba(14,15,18,.92)}
      #labLegendas{position:absolute;right:8px;top:8px;width:min(330px,60%);z-index:39;pointer-events:none;color:#fff;font:600 12px/1.35 Inter,system-ui,sans-serif}#labLegendas .item{background:rgba(14,15,18,.86)}
      body.lab-observando .tela>*:not(canvas):not(#lab):not(#labAbrir):not(#labLegendas):not(#erroDeModulo){visibility:hidden!important}
      body.lab-observando .tela canvas{touch-action:none;cursor:grab}
      @media (max-width:760px),(max-height:520px){#lab{font-size:12px}}
      /* no modo celular, o canto de cima é das barras de vida: o botão do laboratório desce */
      body.celular:not(.lab-observando) #labAbrir{top:auto;bottom:46%;left:8px}body.celular:not(.lab-observando) #labLegendas{top:118px}
      body.celular #labLegendas{right:62px}.tela.lab-estreita #labLegendas{right:6px!important}body.drone-fpv #labAbrir,body.drone-fpv #labLegendas,body.drone-fpv #lab{display:none}
      body.menu-aberto #lab,body.menu-aberto #labAbrir{visibility:hidden}
      body.conversando #lab,body.conversando #labAbrir,body.conversando #labLegendas{visibility:hidden}
      .tela.lab-estreita #lab{left:0;right:0;top:auto;bottom:0;width:100%;height:56%;max-height:calc(100% - 44px)}
      .tela.lab-estreita #labLegendas{left:6px;right:6px;top:46px;width:auto}`;
    document.head.append(estilo);
    const tela = document.querySelector('.tela');
    caixa = el('div'); caixa.id = 'lab';
    const cabeca = el('header'); cabeca.append(el('b', '', '🧪 Laboratório de sistemas'), botao('Esconder ✕', () => { aberto = false; }));
    abas = el('nav');
    for (const [id, nome] of [['cenas', 'Cenas'], ['ajustes', 'Ajustes'], ['explica', 'O que está acontecendo']]){ const b = botao(nome, () => { aba = id; }); b.dataset.aba = id; abas.append(b); }
    corpo = el('div', 'corpo');
    caixa.append(cabeca, abas, corpo);
    abridor = botao('🧪 Menu do laboratório', () => { aberto = true; }); abridor.id = 'labAbrir';
    legendas = el('div'); legendas.id = 'labLegendas';
    for (const x of [caixa, abridor]) for (const t of ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'click', 'wheel', 'touchstart', 'touchmove', 'touchend', 'contextmenu']) x.addEventListener(t, e => e.stopPropagation(), {passive:true});
    tela.append(caixa, abridor, legendas);
    const medir = () => tela.classList.toggle('lab-estreita', tela.clientWidth < 640);
    medir(); if (typeof ResizeObserver === 'function') new ResizeObserver(medir).observe(tela); else addEventListener('resize', medir);
  }
  /* o relógio da tela corre fora do jogo, para o menu seguir vivo com o jogo parado */
  let atras = 0;
  setInterval(() => { atras++; atualizarLegendas(); if (atras % 2 === 0) atualizarExplica(); }, 250);

  function passo(dt){
    relogio += dt;
    const m = mundo();
    m.fantasma = cfg.fantasma;
    if (cfg.fantasma){ m.jog.agarrado = null; }
    S().guerra = cfg.guerra;
    rotina?.(dt);
    observar();
  }

  montarTela(); velocidade(1);
  if (typeof Carisma === 'object' && Carisma) Carisma.ouvir(t_ => anotar(t_, 'conversa'));
  if (vida()){ vida().ouvir(anotar); vida().usarOlho(() => { if (!observando()) return f().api.jog; const o = camera().olho; return {x:o[0], z:o[2]}; }); }
  if (temTorretas()){ Torretas.ouvir(anotar); aplicarTorres(); miras(true, true, true); }
  NPCCena.gancho.extras.push({passo, zerar(){ rotina = null; }});
  desenhar(); aplicarCamera();
  return {CENAS, SISTEMAS, cfg, rodarCena, limpar, resumo, registro:() => registro, porZumbis, porNPCs, porEnergia, porArmadilha, porIsca, orbita, abrir:v => { aberto = v !== false; desenhar(); }, aba:v => { aba = v; aberto = true; desenhar(); }};
})();
