/* A VIDA DAS FACÇÕES: o humor de cada bando, o que fazem quando está tudo calmo, e como confrontam as rivais com
   táticas ensaiadas. Pedido do usuário: eles felizes, tristes, comemorando, brincando, lutando e treinando.
   Este módulo só dá ORDENS; quem anda, enxerga, apanha e bate continua sendo a inteligência de npcs.js:
   - 'folga'  = atividade. Ele continua atento: vendo um inimigo ou ouvindo barulho, larga tudo.
   - 'manobra' = parte ensaiada de um confronto (formar, encarar, avançar, recuar, comemorar). Se apanhar, volta a lutar.
   Um BANDO são os NPCs da mesma facção que estão juntos. Não entram: moradores com rotina, vigias de forte, gente de
   evento e civis. Os jeitos de cada facção, as falas e os números são provisórios e não são história do jogo
   (o grito de guerra é o lema que cada facção já tinha). Carregado depois de torretas.js e antes de laboratorio.js. */
const FaccoesVida = (() => {
  if (typeof NPCCena !== 'object' || !NPCCena || typeof NPCs !== 'object' || typeof FaccoesPoses !== 'object') return null;
  const $ = id => document.getElementById(id);
  const f = () => NPCCena.ferramentas();
  const S = () => NPCCena.estado();
  const mundo = () => f().mundo();
  const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  const rumoAte = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
  const preso = (v, a, b) => Math.max(a, Math.min(b, v));
  const sorte = (a, b) => a + Math.random() * (b - a);
  const um = l => l[Math.floor(Math.random() * l.length)];
  const N = {
    ativo:true, junta:12, veRival:19, esperaCalmo:[3, 8], duraAtividade:[16, 28],
    reunir:5, encarar:4.6, atacarMax:14, semInimigo:2.5, inimigoPerto:20,
    festa:12, luto:11, retirada:6, descansoEntreEncontros:14,
    moral:{inicio:65, caiuUm:-18, caiuChefe:-30, derrubouRival:12, venceu:22, recuou:-8, volta:.5},
  };

  /* ---------------------------------------------------------------- o jeito de cada facção
     furia = chance de a perda virar raiva · quebra = abaixo desta moral, perdendo, recua · rende = chance de o último se render */
  const PERFIS = {
    mandu:{jeito:'disciplinada e protetora', atividades:['marcha', 'inspecao', 'mira', 'roda', 'fogueira', 'flexoes'], taticas:['linha', 'circulo', 'revezamento'], festa:['aplaudir', 'toca_aqui', 'punho_alto'], provoca:['guarda', 'bater_arma', 'sentido'], furia:.25, quebra:34, rende:.3,
      falas:['Água primeiro.', 'Cobre o do lado.', 'Ninguém fica pra trás.']},
    tropeiros:{jeito:'de boa conversa, bate e sai', atividades:['cartas', 'roda', 'fogueira', 'bola', 'soneca', 'danca'], taticas:['bater_recuar', 'pinca', 'linha'], festa:['dancar', 'rir', 'toca_aqui'], provoca:['provocar', 'apontar', 'rir'], furia:.25, quebra:45, rende:.65,
      falas:['Dá pra negociar...', 'Tudo tem um preço.', 'Calma, parceiro.']},
    asfalto:{jeito:'agressiva e barulhenta', atividades:['treino_golpes', 'flexoes', 'cartas', 'roda', 'mira', 'danca'], taticas:['cunha', 'pinca', 'bater_recuar'], festa:['comemorar', 'bater_arma', 'grito'], provoca:['provocar', 'bater_arma', 'grito', 'raiva'], furia:.75, quebra:24, rende:.2,
      falas:['Vai pagar pedágio!', 'Aqui manda a gente!', 'Perdeu, perdeu!']},
    serra:{jeito:'fechada e paciente', atividades:['treino_golpes', 'fogueira', 'mira', 'roda', 'flexoes', 'soneca'], taticas:['emboscada', 'circulo', 'pinca'], festa:['punho_alto', 'aplaudir', 'toca_aqui'], provoca:['guarda', 'apontar', 'bater_arma'], furia:.5, quebra:28, rende:.15,
      falas:['Aqui não passa.', 'Quieto. Espera.', 'A serra é nossa casa.']},
    safra:{jeito:'ritmada, avança junto', atividades:['fogueira', 'roda', 'danca', 'marcha', 'soneca', 'treino_golpes'], taticas:['linha', 'revezamento', 'circulo'], festa:['dancar', 'aplaudir', 'punho_alto'], provoca:['bater_arma', 'guarda', 'apontar'], furia:.4, quebra:30, rende:.3,
      falas:['No mesmo passo.', 'Sem pressa.', 'Cada um no seu lugar.']},
    viralatas:{jeito:'brincalhona e rápida', atividades:['bola', 'pega', 'danca', 'roda', 'treino_golpes', 'cartas'], taticas:['bater_recuar', 'pinca', 'emboscada'], festa:['dancar', 'comemorar', 'rir', 'toca_aqui'], provoca:['provocar', 'rir', 'dancar', 'apontar'], furia:.5, quebra:42, rende:.45,
      falas:['Pega se for capaz!', 'Olha a cara dele!', 'Corre, corre!']},
    mantiqueira:{jeito:'treinada e silenciosa', atividades:['marcha', 'mira', 'flexoes', 'inspecao', 'treino_golpes', 'fogueira'], taticas:['revezamento', 'linha', 'cunha'], festa:['aplaudir', 'continencia', 'toca_aqui'], provoca:['sinal', 'guarda', 'sentido'], furia:.2, quebra:30, rende:.1,
      falas:['Posição.', 'Em silêncio.', 'No meu sinal.']},
  };
  const perfil = fac => PERFIS[fac] || PERFIS.mandu;
  const LEMA = fac => (typeof FACCOES === 'object' && FACCOES[fac]?.lema) || 'Em frente!';
  const nomeFac = fac => NPCs.nomeDaFaccao(fac);
  const TATICAS = {
    linha:{nome:'Linha', grito:'Formação em LINHA!', como:'avançam ombro a ombro, no mesmo passo, e só abrem a luta de perto'},
    cunha:{nome:'Cunha', grito:'Em CUNHA, atrás de mim!', como:'o chefe na ponta; correm juntos para rachar o grupo rival ao meio'},
    pinca:{nome:'Pinça', grito:'PINÇA! Fecha pelos lados!', como:'duas pontas dão a volta pelos lados enquanto o meio segura e depois avança'},
    emboscada:{nome:'Emboscada', grito:'Todo mundo escondido...', como:'abaixam atrás das coberturas e só saltam quando o rival chega perto'},
    bater_recuar:{nome:'Bater e recuar', grito:'Bate e volta!', como:'atacam correndo, voltam para o ponto de encontro, provocam e atacam de novo'},
    revezamento:{nome:'Revezamento', grito:'Um avança, outro cobre!', como:'metade avança enquanto a outra metade fica em guarda, e trocam'},
    circulo:{nome:'Círculo de defesa', grito:'Costas com costas!', como:'fecham uma roda olhando para fora; só sai do lugar quem tiver um rival em cima'},
  };
  const ATIVIDADES = {
    roda:{nome:'conversa em roda', min:2}, treino_golpes:{nome:'treino de golpes', min:2}, flexoes:{nome:'exercício: flexões e polichinelos', min:2}, marcha:{nome:'marcha em formação', min:2},
    inspecao:{nome:'inspeção do chefe', min:2}, mira:{nome:'treino de pontaria', min:2}, bola:{nome:'jogo de bola', min:2}, danca:{nome:'roda de dança com música', min:2},
    fogueira:{nome:'roda em volta da fogueira', min:1}, cartas:{nome:'jogo de cartas', min:2}, pega:{nome:'pega-pega', min:2}, soneca:{nome:'um cochilando, os outros de olho', min:2},
  };
  const HUMORES = {tranquilo:'tranquilo', alegre:'alegre', euforico:'eufórico', triste:'abatido', luto:'de luto', furioso:'furioso', medo:'com medo', tenso:'tenso'};

  /* ---------------------------------------------------------------- contar o que acontece (a explicação do laboratório) */
  const ouvintes = [];
  const contar = texto => { for (const fn of ouvintes) try { fn(texto, 'vida'); } catch (erro){ console.error(erro); } };
  /* fala de enfeite: aparece no balão, mas não entra no registro (conversa: true) */
  const falar = (n, texto, t = 2, conversa = true) => { if (n && NPCs.vivo(n)) n.balao = {texto, t, conversa}; };
  const icone = (n, nome, dura = 2.4) => { if (n) n.emocao = {nome, ate:relogio + dura}; };

  /* ---------------------------------------------------------------- mandar no corpo */
  const gesto = (n, nome) => { if (!nome){ n.gesto = null; return; } if (n.gesto?.nome === nome && n.gesto.dono === 'vida') return; n.gesto = {nome, desde:S().tempo, dono:'vida'}; };
  /* um lugar livre perto do pedido */
  function livrePerto(x, z){
    if (NPCCena.livre(x, z)) return {x, z};
    for (let r = .5; r < 4; r += .5) for (let a = 0; a < 6.28; a += .7){ const q = {x:x + Math.sin(a) * r, z:z + Math.cos(a) * r}; if (NPCCena.livre(q.x, q.z)) return q; }
    return {x, z};
  }
  function ordenar(n, estado, q, mais = {}){
    const novo = n.estado !== estado;
    if (novo){ n.estado = estado; n.tempo = 0; n.alvo = null; n.vaga = null; n.busca = null; }
    n.ordem = {x:q.x, z:q.z, rumo:mais.rumo, vel:mais.vel || NPCs.N.andar * .8, perto:mais.perto, agachado:mais.agachado, olharAndando:mais.olharAndando, chegou:false};
  }
  /* larga a ordem: volta para a ronda (aqui mesmo, se pedido) */
  function dispensar(n, ficaAqui){
    if (!NPCs.vivo(n) || n.rendido) return;
    n.gesto = null; n.ordem = null;
    if (n.estado === 'folga' || n.estado === 'manobra'){ n.estado = 'rotina'; n.tempo = 0; n.quer = {x:n.x, z:n.z}; n.espera = 2; }
    if (ficaAqui){ n.posto = {x:n.x, z:n.z, rumo:n.rumo}; n.quer = {x:n.x, z:n.z}; }
  }
  /* sai do ensaio e entra na briga de verdade, mirando o rival mais perto */
  function soltar(n, rival){
    if (!NPCs.vivo(n) || n.rendido) return;
    n.gesto = null; n.ordem = null; n.agachado = false;
    if (!rival){ if (n.estado === 'manobra'){ n.estado = 'combate'; n.tempo = 0; } return; }
    const chave = 'n' + rival.id, p = n.percep.get(chave) || {v:0, inicio:null};
    p.v = 1; p.sabe = true; n.percep.set(chave, p);
    n.estado = 'combate'; n.tempo = 0; n.alvo = chave; n.ultimo = {x:rival.x, z:rival.z, t:S().tempo}; n.semVer = 0; n.suspeita = 45;
  }

  /* ---------------------------------------------------------------- os bandos */
  let bandos = [], numero = 0, relogio = 0, reagrupar = 0, rendidos = [], voando = [];
  const CALMO = ['rotina', 'folga', 'voltando'];
  const LUTANDO = ['combate', 'preparando', 'atacando', 'recuperando', 'mirando', 'cambaleando', 'susto', 'fugindo', 'abrigado', 'avisando', 'avancando', 'procurando'];
  const FORA = ['entregue', 'caido', 'resgate', 'ferido', 'cliente', 'operando', 'cobrando', 'estranhando', 'desconfiado'];
  const entra = n => NPCs.vivo(n) && !n.civil && !n.evento && !n.traidor && !n.briga && !n.emPapo && !n.acao && !n.fazendo && !n.cerca && !n.rendido && !FORA.includes(n.estado);
  const calmo = n => CALMO.includes(n.estado) && !n.contraZumbi;
  const OCUPADO_DE_BANDO = ['encontro', 'luta', 'festa', 'luto', 'retirada', 'julgando'];
  const meio = l => ({x:l.reduce((s, n) => s + n.x, 0) / l.length, z:l.reduce((s, n) => s + n.z, 0) / l.length});
  const chefeDe = B => B.membros.find(n => n.papel === 'chefe') || B.membros[0];
  const novoBando = fac => ({id:++numero, fac, membros:[], estado:'calmo', t:0, prox:sorte(...N.esperaCalmo), atividade:null, props:[], moral:N.moral.inicio, perdas:0, abates:0, caidos:[], inicio:0, rival:null, tatica:null, fase:null, sossego:0, proximoEncontro:0, vars:{}, forcado:null, humor:'tranquilo', recuou:false});

  function agrupar(){
    const presos = new Set(bandos.filter(B => OCUPADO_DE_BANDO.includes(B.estado)).flatMap(B => B.membros));
    const soltos = S().lista.filter(n => entra(n) && !presos.has(n));
    /* junta quem está perto (da mesma facção) */
    const grupos = [], visto = new Set();
    for (const n of soltos){
      if (visto.has(n)) continue;
      const g = [n]; visto.add(n);
      for (let i = 0; i < g.length; i++) for (const o of soltos) if (!visto.has(o) && o.fac === n.fac && dist(o, g[i]) < N.junta){ visto.add(o); g.push(o); }
      grupos.push(g);
    }
    /* cada grupo continua sendo o bando que mais tinha gente dele, para não perder a moral nem a atividade */
    const livres = bandos.filter(B => !OCUPADO_DE_BANDO.includes(B.estado)), usados = new Set();
    for (const g of grupos.sort((a, b) => b.length - a.length)){
      let B = livres.filter(b => !usados.has(b) && b.fac === g[0].fac).map(b => [b, g.filter(n => b.membros.includes(n)).length]).filter(p => p[1] > 0).sort((a, b) => b[1] - a[1])[0]?.[0];
      if (!B){ B = novoBando(g[0].fac); bandos.push(B); }
      usados.add(B);
      const mudou = B.membros.length !== g.length || g.some(n => !B.membros.includes(n));
      for (const n of B.membros) if (!g.includes(n) && n.gesto?.dono === 'vida') dispensar(n);
      B.membros = g;
      if (mudou && B.estado === 'atividade') encerrarAtividade(B);
    }
    bandos = bandos.filter(B => usados.has(B) || OCUPADO_DE_BANDO.includes(B.estado) && B.membros.length);
  }

  /* quem caiu: mexe na moral dos dois lados */
  function conferirBaixas(){
    for (const B of bandos){
      for (const n of [...B.membros]){
        if (NPCs.vivo(n)) continue;
        B.membros.splice(B.membros.indexOf(n), 1); B.perdas++; B.caidos.push({x:n.x, z:n.z, t:relogio, chefe:n.papel === 'chefe'});
        B.moral = preso(B.moral + (n.papel === 'chefe' ? N.moral.caiuChefe : N.moral.caiuUm), 0, 100);
        for (const o of B.membros) icone(o, Math.random() < perfil(B.fac).furia ? 'raiva' : 'triste', 3);
        if (B.membros.length){
          const quem = um(B.membros);
          falar(quem, n.papel === 'chefe' ? 'O chefe caiu!' : um(['Não! Levanta!', 'Perdemos um!', 'Ah, não...']), 2.2, false);
          if (n.papel === 'chefe') contar(nomeFac(B.fac) + ' perdeu o chefe: a moral despencou');
        }
        for (const R of bandos) if (R !== B && R.fac !== B.fac && R.membros.some(o => dist(o, n) < N.inimigoPerto)){
          R.abates++; R.moral = preso(R.moral + N.moral.derrubouRival, 0, 100);
          for (const o of R.membros) if (dist(o, n) < 8) icone(o, 'alegre', 1.8);
        }
      }
      B.membros = B.membros.filter(n => NPCs.vivo(n) && !n.rendido);
    }
  }
  function humorDe(B){
    if (B.estado === 'encontro' || B.estado === 'julgando') return 'tenso';
    if (B.estado === 'luto') return 'luto';
    if (B.estado === 'festa') return 'euforico';
    if (B.moral < 30) return 'medo';
    const perdaRecente = B.caidos.some(c => relogio - c.t < 25);
    if (perdaRecente && perfil(B.fac).furia >= .5) return 'furioso';
    if (perdaRecente) return 'triste';
    if (B.estado === 'luta') return 'tenso';
    if (B.moral >= 85) return 'euforico';
    if (B.moral >= 72) return 'alegre';
    return 'tranquilo';
  }

  /* os rivais de um bando: quem ele atacaria */
  const saoRivais = (A, B) => A.fac !== B.fac && A.membros.some(a => B.membros.some(b => NPCs.inimigos(S(), a, b)));
  const seVeem = (A, B) => { let menor = 1e9, ve = false; for (const a of A.membros) for (const b of B.membros){ const d = dist(a, b); if (d < menor) menor = d; if (d < N.veRival && !ve && NPCCena.ateOnde(a, 1.5, b, 1.3) >= 1) ve = true; } return ve ? menor : null; };
  const inimigosDe = B => { const c = B.membros.length ? meio(B.membros) : null; return c ? S().lista.filter(o => NPCs.vivo(o) && !o.rendido && B.membros.some(a => NPCs.inimigos(S(), a, o)) && dist(o, c) < N.inimigoPerto) : []; };
  const maisPerto = (n, lista) => lista.reduce((m, o) => !m || dist(n, o) < dist(n, m) ? o : m, null);

  /* ================================================================ O DIA A DIA */
  /* um lugar no meio do bando com espaço em volta */
  function palco(B, raio){
    const c = meio(B.membros);
    for (let r = 0; r < 9; r += .8) for (let a = 0; a < 6.28; a += r ? .6 : 7){
      const q = {x:c.x + Math.sin(a) * r, z:c.z + Math.cos(a) * r};
      if ([[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [.7, .7], [-.7, -.7], [.7, -.7], [-.7, .7]].every(([x, z]) => NPCCena.livre(q.x + x * raio, q.z + z * raio))) return q;
    }
    return livrePerto(c.x, c.z);
  }
  const naRoda = (c, i, total, raio, giro = 0) => { const a = i / total * 6.2832 + giro; return livrePerto(c.x + Math.sin(a) * raio, c.z + Math.cos(a) * raio); };
  const emFolga = (n, q, olhar, mais) => ordenar(n, 'folga', q, {rumo:olhar ? rumoAte(q, olhar) : undefined, ...mais});
  const chegou = n => !!n.ordem && dist(n, n.ordem) < .75;
  const prop = (B, tipo, q, mais = {}) => { const p = {tipo, x:q.x, z:q.z, desde:relogio, fac:B.fac, ...mais}; B.props.push(p); return p; };
  /* de tempos em tempos: devolve true uma vez a cada "cada" segundos */
  const cadaTanto = (v, nome, cada, dt) => { v[nome] = (v[nome] ?? cada * .4) - dt; if (v[nome] > 0) return false; v[nome] = cada; return true; };

  const COMO = {
    roda:{comecar(B, v){ v.c = palco(B, 1.6); B.membros.forEach((n, i) => emFolga(n, naRoda(v.c, i, B.membros.length, .75 + B.membros.length * .13), v.c)); v.vez = 0; },
      seguir(B, v, dt){
        if (cadaTanto(v, 'fala', 2.6, dt)){
          if (Math.random() < .24){ v.riso = 2.2; falar(um(B.membros), 'HAHAHA!', 1.8); for (const n of B.membros) icone(n, 'alegre', 2); }
          else { v.vez = (v.vez + 1 + Math.floor(Math.random() * 2)) % B.membros.length; falar(B.membros[v.vez], um([...perfil(B.fac).falas, 'Cê viu aquilo ontem?', 'Não foi bem assim, não.', 'Escuta essa.', 'Tô falando sério!', 'E depois?', 'Sei, sei...']), 2.2); }
        }
        v.riso = Math.max(0, (v.riso || 0) - dt);
        B.membros.forEach((n, i) => { if (chegou(n)) gesto(n, v.riso ? 'rir' : i === v.vez ? 'conversar' : 'ouvir'); });
      }},
    treino_golpes:{comecar(B, v){
        v.c = palco(B, 2); const l = [...B.membros].sort((a, b) => (a.papel === 'chefe') - (b.papel === 'chefe'));
        v.juiz = l.length % 2 ? l.pop() : null; v.pares = [];
        for (let i = 0; i < l.length; i += 2){
          const z = v.c.z + (i / 2 - (l.length / 2 - 1) / 2) * 1.7, p = [livrePerto(v.c.x - .6, z), livrePerto(v.c.x + .6, z)];
          emFolga(l[i], p[0], p[1], {perto:.18}); emFolga(l[i + 1], p[1], p[0], {perto:.18}); v.pares.push([l[i], l[i + 1]]);
        }
        if (v.juiz) emFolga(v.juiz, livrePerto(v.c.x, v.c.z + v.pares.length * .95 + 1), v.c);
        v.golpes = 0; v.turno = 0;
      },
      seguir(B, v, dt){
        if (cadaTanto(v, 'golpe', 1.5, dt)){
          if (++v.golpes % 3 === 0) v.turno ^= 1;
          const par = um(v.pares); if (par) falar(par[v.turno], um(['Rá!', 'Toma!', 'Hã!', 'Ói!']), .9);
          if (v.golpes % 4 === 0 && par) falar(par[v.turno ^ 1], um(['Boa!', 'Quase!', 'De novo.', 'Essa passou perto!']), 1.4);
          if (v.juiz && v.golpes % 5 === 0) falar(v.juiz, um(['Levanta a guarda!', 'Mais força!', 'Isso aí.', 'Pé firme!']), 1.8);
        }
        for (const par of v.pares) if (par.every(chegou)){ gesto(par[v.turno], 'golpear'); gesto(par[v.turno ^ 1], 'defender'); }
        if (v.juiz && chegou(v.juiz)) gesto(v.juiz, 'ouvir');
      }},
    flexoes:{comecar(B, v){
        v.c = palco(B, 2.4); v.chefe = chefeDe(B); v.turma = B.membros.filter(n => n !== v.chefe);
        v.turma.forEach((n, i) => { const q = livrePerto(v.c.x + (i - (v.turma.length - 1) / 2) * 1.5, v.c.z); emFolga(n, q, {x:q.x, z:q.z + 3}, {perto:.2}); });
        emFolga(v.chefe, livrePerto(v.c.x, v.c.z + 2.6), v.c); v.conta = 0; v.serie = 'flexao'; falar(v.chefe, 'Todo mundo pro chão!', 2, false);
      },
      seguir(B, v, dt){
        if (cadaTanto(v, 'rep', v.serie === 'flexao' ? 1.85 : 1, dt) && v.turma.every(chegou)){
          v.conta++; falar(v.chefe, ['Um!', 'Dois!', 'Três!', 'Quatro!', 'Cinco!', 'Seis!', 'Sete!', 'Oito!', 'Nove!', 'Dez!'][(v.conta - 1) % 10], .9);
          if (v.conta % 8 === 0){ v.serie = v.serie === 'flexao' ? 'polichinelo' : 'flexao'; falar(v.chefe, v.serie === 'flexao' ? 'Chão de novo!' : 'De pé! Polichinelo!', 1.8); if (Math.random() < .6) icone(um(v.turma), 'cansado', 2); }
        }
        for (const n of v.turma) if (chegou(n)) gesto(n, v.serie);
        if (chegou(v.chefe)) gesto(v.chefe, v.serie === 'flexao' ? 'ordem' : 'polichinelo');
      }},
    marcha:{comecar(B, v){
        v.c = palco(B, 2.5); v.chefe = chefeDe(B); v.turma = B.membros.filter(n => n !== v.chefe); v.perna = 0; v.t = 0;
        v.pontos = [[-3, -3], [3, -3], [3, 3], [-3, 3]].map(([x, z]) => livrePerto(v.c.x + x, v.c.z + z)); falar(v.chefe, 'Em forma! Marchando!', 2.2, false);
      },
      seguir(B, v, dt){
        const alvo = v.pontos[v.perna % 4], dirx = Math.sin(rumoAte(v.chefe, alvo)), dirz = Math.cos(rumoAte(v.chefe, alvo));
        if (v.alinha > 0){
          v.alinha -= dt;
          B.membros.forEach((n, i) => { const q = livrePerto(v.c.x + (i - (B.membros.length - 1) / 2) * 1.15, v.c.z); emFolga(n, q, {x:q.x, z:q.z + 4}, {perto:.2}); if (chegou(n)) gesto(n, v.alinha < 2.4 ? 'continencia' : 'sentido'); });
          return;
        }
        emFolga(v.chefe, alvo, null, {vel:1.25, perto:.5});
        /* duas colunas atrás do chefe, olhando para onde ele vai */
        v.turma.forEach((n, i) => { const atras = 1.3 + Math.floor(i / 2) * 1.2, lado = (i % 2 ? .62 : -.62), q = {x:v.chefe.x - dirx * atras + dirz * lado, z:v.chefe.z - dirz * atras - dirx * lado}; emFolga(n, NPCCena.livre(q.x, q.z) ? q : v.chefe, null, {vel:dist(n, q) > 1 ? 2.2 : 1.3, perto:.25}); gesto(n, null); });
        gesto(v.chefe, null);
        if (dist(v.chefe, alvo) < .8){ v.perna++; falar(v.chefe, um(['Direita, volver!', 'No passo!', 'Um, dois, um, dois!', 'Mantém a coluna!']), 1.8); if (v.perna % 4 === 0){ v.alinha = 5; falar(v.chefe, 'Alto! Em linha!', 2); } }
      }},
    inspecao:{comecar(B, v){
        v.c = palco(B, 2); v.chefe = chefeDe(B); v.turma = B.membros.filter(n => n !== v.chefe); v.i = 0; v.para = 0;
        v.turma.forEach((n, i) => { const q = livrePerto(v.c.x + (i - (v.turma.length - 1) / 2) * 1.2, v.c.z); emFolga(n, q, {x:q.x, z:q.z + 4}, {perto:.2}); }); falar(v.chefe, 'Inspeção! Em linha!', 2.2, false);
      },
      seguir(B, v, dt){
        const n = v.turma[v.i % Math.max(1, v.turma.length)]; if (!n) return;
        const q = livrePerto(n.x, n.z + 1.15); emFolga(v.chefe, q, n, {vel:1.1, perto:.3});
        for (const o of v.turma) if (chegou(o)) gesto(o, o === n && chegou(v.chefe) ? 'continencia' : 'sentido');
        if (chegou(v.chefe) && v.turma.every(chegou)){
          gesto(v.chefe, 'ouvir');
          if ((v.para += dt) > 2){ v.para = 0; v.i++; falar(v.chefe, um(['Arruma esse colete.', 'Muito bem.', 'Postura!', 'Tá pronto.', 'Dormiu pouco, hein?']), 1.8); }
        } else gesto(v.chefe, null);
      }},
    mira:{comecar(B, v){
        v.c = palco(B, 2.5); v.alvo = livrePerto(v.c.x, v.c.z + 4.2); v.marca = livrePerto(v.c.x, v.c.z - 1); prop(B, 'alvo', v.alvo);
        v.vez = 0; v.t = 0;
      },
      seguir(B, v, dt){
        const atirador = B.membros[v.vez % B.membros.length];
        B.membros.forEach((n, i) => {
          if (n === atirador){ emFolga(n, v.marca, v.alvo, {perto:.2}); return; }
          const q = livrePerto(v.c.x + (i % 2 ? 1 : -1) * (1.5 + Math.floor(i / 2) * .9), v.c.z - 1.4); emFolga(n, q, v.alvo);
          if (chegou(n)) gesto(n, v.reage > 0 ? v.reacao : 'ouvir');
        });
        v.reage = Math.max(0, (v.reage || 0) - dt);
        if (!chegou(atirador)){ gesto(atirador, null); return; }
        if (!v.jogando){ v.jogando = true; v.t = 0; gesto(atirador, null); gesto(atirador, 'arremessar'); }
        v.t += dt;
        if (v.t > 1.5 && !v.saiu){ v.saiu = true; const acerta = Math.random() < .55; v.acerta = acerta; voando.push({tipo:'pedra', de:[atirador.x, 1.55, atirador.z], ate:[v.alvo.x + (acerta ? 0 : sorte(-1, 1)), acerta ? 1.15 : sorte(.1, 1.8), v.alvo.z + (acerta ? 0 : sorte(.2, 1))], t:0, dura:.55, arco:.5}); }
        if (v.t > 2.2 && !v.julgou){
          v.julgou = true; v.reage = 1.8; v.reacao = v.acerta ? 'aplaudir' : 'rir';
          const outro = um(B.membros.filter(n => n !== atirador)); falar(outro, v.acerta ? um(['Na mosca!', 'Aí sim!', 'Que mira!']) : um(['Errou feio, hein!', 'Passou longe!', 'Quer um alvo maior?']), 1.8);
          icone(atirador, v.acerta ? 'alegre' : 'triste', 2);
        }
        if (v.t > 3.4){ v.vez++; v.jogando = v.saiu = v.julgou = false; gesto(atirador, null); }
      }},
    bola:{comecar(B, v){ v.c = palco(B, 2.6); const r = 1.7 + B.membros.length * .12; B.membros.forEach((n, i) => emFolga(n, naRoda(v.c, i, B.membros.length, r), v.c, {perto:.25})); v.com = 0; v.bola = prop(B, 'bola', B.membros[0], {y:.14}); v.passes = 0; },
      seguir(B, v, dt){
        const dono = B.membros[v.com % B.membros.length];
        if (!B.membros.every(chegou)) return;
        for (const n of B.membros) if (n !== dono && !(v.alegre > 0)) gesto(n, 'esperar');
        v.alegre = Math.max(0, (v.alegre || 0) - dt);
        if (v.alegre > 0) return;
        v.t = (v.t || 0) + dt;
        if (!v.passe){
          const frente = {x:dono.x + Math.sin(dono.rumo) * .45, z:dono.z + Math.cos(dono.rumo) * .45}; v.bola.x = frente.x; v.bola.z = frente.z; v.bola.y = .14;
          if (v.t > .55){ gesto(dono, 'chute'); dono.gesto.desde = S().tempo - .1; }
          if (v.t > .95){ let alvo = v.com; while (alvo === v.com) alvo = Math.floor(Math.random() * B.membros.length); v.passe = {de:{...frente}, para:alvo, t:0}; if (Math.random() < .4) falar(dono, um(['Passa!', 'Vai, vai!', 'Segura essa!', 'Ó a bomba!']), 1.1); }
        } else {
          const p = v.passe, quem = B.membros[p.para % B.membros.length]; p.t += dt; const u = Math.min(1, p.t / .8);
          v.bola.x = p.de.x + (quem.x - p.de.x) * u; v.bola.z = p.de.z + (quem.z - p.de.z) * u; v.bola.y = .14 + Math.sin(Math.PI * u) * 1.1;
          emFolga(quem, quem.ordem, p.de, {perto:.25});
          if (u >= 1){
            v.com = p.para; v.passe = null; v.t = 0; gesto(dono, null);
            if (++v.passes % 7 === 0){ v.alegre = 2.4; falar(quem, 'GOOOL!', 2); for (const n of B.membros){ gesto(n, n === quem ? 'comemorar' : um(['aplaudir', 'rir'])); icone(n, 'alegre', 2.2); } }
          }
        }
      }},
    danca:{comecar(B, v){ v.c = palco(B, 2.2); prop(B, 'radio', v.c); v.giro = 0; },
      seguir(B, v, dt){
        v.giro += dt * .35;
        B.membros.forEach((n, i) => { const q = naRoda(v.c, i, B.membros.length, 1.05 + B.membros.length * .12, v.giro); emFolga(n, q, v.c, {vel:.9, perto:.15}); n.ordem.rumo = rumoAte(n, v.c) + Math.sin(relogio * 1.4 + i) * 1.1; gesto(n, 'dancar'); if (Math.random() < dt * .25) icone(n, 'musica', 1.6); });
        if (cadaTanto(v, 'fala', 3.4, dt)) falar(um(B.membros), um(['Aumenta o som!', 'Essa é boa!', 'Olha o passinho!', 'Vem pra roda!', 'Ê!']), 1.6);
      }},
    fogueira:{comecar(B, v){ v.c = palco(B, 2); prop(B, 'fogo', v.c); B.membros.forEach((n, i) => emFolga(n, naRoda(v.c, i, Math.max(3, B.membros.length), 1.55 + Math.max(0, B.membros.length - 3) * .14), v.c, {perto:.2})); v.vez = 0; },
      seguir(B, v, dt){
        if (cadaTanto(v, 'fala', 3.2, dt) && B.membros.length > 1){
          if (Math.random() < .28){ v.riso = 2; falar(um(B.membros.filter((n, i) => i !== v.vez % B.membros.length)), 'Mentira! Hahaha!', 1.8); }
          else { if (Math.random() < .35) v.vez++; falar(B.membros[v.vez % B.membros.length], um(['Aí o barulho veio de dentro da casa...', 'Eu tava sozinho, hein.', 'Quando virei, não tinha nada.', 'Juro por tudo!', 'Passa a água aí.', 'Hoje a noite tá calma.', ...perfil(B.fac).falas]), 2.6); }
        }
        v.riso = Math.max(0, (v.riso || 0) - dt);
        B.membros.forEach((n, i) => { if (chegou(n)) gesto(n, i === v.vez % B.membros.length && !v.riso ? 'contar_caso' : v.riso && i % 2 ? 'sentado' : 'aquecer'); });
      }},
    cartas:{comecar(B, v){ v.c = palco(B, 1.8); prop(B, 'caixote', v.c); B.membros.forEach((n, i) => emFolga(n, naRoda(v.c, i, Math.max(2, B.membros.length), 1.22 + Math.max(0, B.membros.length - 3) * .12), v.c, {perto:.2})); },
      seguir(B, v, dt){
        v.festa = Math.max(0, (v.festa || 0) - dt);
        if (cadaTanto(v, 'fala', 2.8, dt)){
          const n = um(B.membros);
          if (Math.random() < .22){ v.festa = 2.2; v.ganhou = n; falar(n, um(['GANHEI!', 'Bati!', 'Passa pra cá!']), 1.8); icone(n, 'alegre', 2); const outro = um(B.membros.filter(o => o !== n)); if (outro){ falar(outro, um(['Ladrão!', 'Baralho marcado!', 'De novo não...']), 1.8); icone(outro, 'raiva', 2); } }
          else falar(n, um(['Truco!', 'Seis!', 'Desce a carta.', 'Tá blefando.', 'Sua vez.']), 1.4);
        }
        for (const n of B.membros) if (chegou(n)) gesto(n, v.festa && n === v.ganhou ? 'contar_caso' : 'cartas');
      }},
    pega:{comecar(B, v){ v.c = palco(B, 3); v.pega = 0; v.corre = new Map(); v.folego = 0; falar(B.membros[0], 'Tá com um de vocês!', 1.8, false); },
      seguir(B, v, dt){
        const p = B.membros[v.pega % B.membros.length];
        v.folego = Math.max(0, v.folego - dt);
        const presa = maisPerto(p, B.membros.filter(n => n !== p));
        if (!presa) return;
        if (v.folego > 0){ emFolga(p, p, presa); gesto(p, 'rir'); } else { emFolga(p, presa, null, {vel:3.35, perto:.5}); gesto(p, null); }
        B.membros.forEach(n => {
          if (n === p) return;
          let alvo = v.corre.get(n);
          if (!alvo || dist(n, alvo) < .7 || (alvo.t -= dt) < 0){
            let melhor = null, nota = -1;
            for (let k = 0; k < 8; k++){ const a = Math.random() * 6.28, r = sorte(1.5, 4.5), q = {x:v.c.x + Math.sin(a) * r, z:v.c.z + Math.cos(a) * r}; if (NPCCena.livre(q.x, q.z) && dist(q, p) > nota){ nota = dist(q, p); melhor = q; } }
            alvo = {...(melhor || v.c), t:1.6}; v.corre.set(n, alvo);
          }
          emFolga(n, alvo, null, {vel:dist(n, p) < 3 ? 3.05 : 1.5, perto:.4}); gesto(n, null);
        });
        if (v.folego <= 0 && dist(p, presa) < .85){ v.pega = B.membros.indexOf(presa); v.folego = 1.4; falar(p, um(['Peguei!', 'Tá com você!']), 1.4); falar(presa, um(['Ah, não vale!', 'Volta aqui!']), 1.4); icone(p, 'alegre', 1.6); }
      }},
    soneca:{comecar(B, v){ v.c = palco(B, 1.8); v.dorme = um(B.membros.filter(n => n.papel !== 'chefe')) || B.membros[0]; emFolga(v.dorme, v.c, {x:v.c.x, z:v.c.z + 3}, {perto:.2}); B.membros.filter(n => n !== v.dorme).forEach((n, i) => emFolga(n, naRoda(v.c, i, B.membros.length - 1, 1.5, 1.2), v.c, {perto:.2})); },
      seguir(B, v, dt){
        if (chegou(v.dorme)){ gesto(v.dorme, 'dormir'); if (cadaTanto(v, 'ronco', 3, dt)){ falar(v.dorme, 'Zzz...', 2.2); icone(v.dorme, 'sono', 2.2); } }
        for (const n of B.membros) if (n !== v.dorme && chegou(n)) gesto(n, 'sentado');
        if (cadaTanto(v, 'fala', 5.5, dt)) falar(um(B.membros.filter(n => n !== v.dorme)), um(['Fala baixo, deixa dormir.', 'Olha como ronca...', 'Depois é minha vez.', 'Fica de olho na rua.']), 2);
      }},
  };

  function comecarAtividade(B, qual){
    const lista = perfil(B.fac).atividades.filter(a => ATIVIDADES[a].min <= B.membros.length && a !== B.ultimaAtividade);
    const nome = qual && COMO[qual] && ATIVIDADES[qual].min <= B.membros.length ? qual : um(lista.length ? lista : ['fogueira']);
    limparProps(B); B.estado = 'atividade'; B.atividade = nome; B.ultimaAtividade = nome; B.t = 0; B.vars = {}; B.dura = qual ? 40 : sorte(...N.duraAtividade);
    COMO[nome].comecar(B, B.vars);
    /* quem ainda não recebeu lugar já entra de folga onde está */
    for (const n of B.membros) if (n.estado !== 'folga') emFolga(n, {x:n.x, z:n.z});
    contar(nomeFac(B.fac) + ' começou: ' + ATIVIDADES[nome].nome);
  }
  const limparProps = B => { B.props.length = 0; };
  function encerrarAtividade(B){
    if (B.estado !== 'atividade') return;
    for (const n of B.membros) if (n.estado === 'folga') dispensar(n); else n.gesto = null;
    limparProps(B); B.estado = 'calmo'; B.atividade = null; B.t = 0; B.prox = sorte(...N.esperaCalmo);
  }

  /* ================================================================ O CONFRONTO ENSAIADO */
  function escolherTatica(A, B){
    if (A.forcado && TATICAS[A.forcado]) return A.forcado;
    const meus = A.membros.length, deles = B.membros.length;
    if (meus * 2 <= deles) return perfil(A.fac).taticas.includes('emboscada') ? 'emboscada' : 'circulo';
    if (meus < 3) return um(['bater_recuar', 'linha']);
    return um(perfil(A.fac).taticas);
  }
  /* os lugares de cada um, medidos do ponto de encontro: lado (+ = direita de quem olha o rival) e frente */
  function vagas(tatica, total){
    const l = [];
    for (let i = 0; i < total; i++){
      const k = Math.ceil(i / 2), s = i % 2 ? 1 : -1;
      if (tatica === 'linha') l.push({lado:s * k * 1.35, frente:0});
      else if (tatica === 'cunha') l.push({lado:s * k * 1.05, frente:1.2 - k * 1.1});
      else if (tatica === 'pinca') l.push({lado:i === 0 ? 0 : s * (1.2 + k * 1.2), frente:i === 0 ? -.4 : .2, ponta:i === 0 || total > 3 && i === total - 1 && total % 2 === 1 ? 0 : s});
      else if (tatica === 'revezamento') l.push({lado:(i % 2 ? 1.5 : -1.5) + (Math.floor(i / 2) % 2 ? .35 : 0), frente:-Math.floor(i / 2) * 1.15, turma:i % 2});
      else if (tatica === 'circulo'){ const a = i / total * 6.2832; l.push({lado:Math.sin(a) * 1.15, frente:Math.cos(a) * 1.15, olha:a}); }
      else l.push({lado:s * k * 1.2 + sorte(-.4, .4), frente:sorte(-1.2, .4)});
    }
    return l;
  }
  /* para a emboscada: pontos atrás de alguma coisa, de onde quem está abaixado não é visto pelo rival */
  function esconderijos(R, rival, quantos){
    const achados = [];
    for (let r = .8; r < 8 && achados.length < quantos; r += .7) for (let a = 0; a < 6.28 && achados.length < quantos; a += .35){
      const q = {x:R.x + Math.sin(a) * r, z:R.z + Math.cos(a) * r};
      if (NPCCena.livre(q.x, q.z) && NPCCena.ateOnde(rival, 1.5, q, .85) < 1 && achados.every(o => dist(o, q) > 1)) achados.push(q);
    }
    return achados;
  }
  const emEixo = (E, lado, frente) => livrePerto(E.R.x + E.f.x * frente + E.d.x * lado, E.R.z + E.f.z * frente + E.d.z * lado);
  function prepararLado(A, B, centroA, centroB){
    const dx = centroB.x - centroA.x, dz = centroB.z - centroA.z, L = Math.hypot(dx, dz) || 1, fr = {x:dx / L, z:dz / L};
    const meioDoCaminho = {x:(centroA.x + centroB.x) / 2, z:(centroA.z + centroB.z) / 2};
    /* cada lado para a uns 5,5 m da linha do meio */
    const E = {R:livrePerto(meioDoCaminho.x - fr.x * 5.6, meioDoCaminho.z - fr.z * 5.6), f:fr, d:{x:fr.z, z:-fr.x}, rival:B, ciclos:0};
    limparProps(A);
    A.estado = 'encontro'; A.fase = 'reunir'; A.t = 0; A.vars = {}; A.atividade = null; A.inicio = A.membros.length; A.perdas = 0; A.abates = 0; A.caidos.length = 0; A.recuou = false; A.escolheuFim = false;
    A.tatica = escolherTatica(A, B); A.rival = B; A.E = E;
    const chefe = chefeDe(A), ordem = [chefe, ...A.membros.filter(n => n !== chefe)], v = vagas(A.tatica, ordem.length);
    const covas = A.tatica === 'emboscada' ? esconderijos(E.R, {x:centroB.x, z:centroB.z}, ordem.length) : [];
    E.lugares = new Map(ordem.map((n, i) => {
      const s = v[i], q = covas[i] || emEixo(E, s.lado, s.frente);
      const olhar = s.olha !== undefined ? Math.atan2(E.d.x * Math.sin(s.olha) + fr.x * Math.cos(s.olha), E.d.z * Math.sin(s.olha) + fr.z * Math.cos(s.olha)) : Math.atan2(fr.x, fr.z);
      return [n, {...s, q, rumo:olhar}];
    }));
    for (const [n, l] of E.lugares) ordenar(n, 'manobra', l.q, {rumo:l.rumo, vel:3.1, perto:.3, agachado:A.tatica === 'emboscada'});
    falar(chefe, TATICAS[A.tatica].grito, 2.6, false); if (A.tatica !== 'emboscada') gesto(chefe, 'ordem');
    contar(nomeFac(A.fac) + ' escolheu a tática ' + TATICAS[A.tatica].nome.toUpperCase() + ': ' + TATICAS[A.tatica].como);
  }
  function iniciarEncontro(A, B){
    const ca = meio(A.membros), cb = meio(B.membros);
    contar('Confronto: ' + nomeFac(A.fac) + ' × ' + nomeFac(B.fac) + '. Os dois lados param para se organizar');
    prepararLado(A, B, ca, cb); prepararLado(B, A, cb, ca);
  }
  function atacarAgora(A){
    if (A.fase === 'atacar') return;
    A.fase = 'atacar'; A.t = 0; A.vars = {};
    for (const n of A.membros) n.gesto = null;
    if (A.tatica !== 'emboscada') contar(nomeFac(A.fac) + (A.tatica === 'circulo' ? ' fechou a roda e espera o ataque' : ' partiu para o ataque'));
  }
  function passoDoEncontro(A, dt){
    const E = A.E, rivais = inimigosDe(A);
    if (!A.membros.length) return;
    if (!rivais.length){ A.estado = 'luta'; A.sossego = 0; for (const n of A.membros) if (n.estado === 'manobra'){ n.estado = 'combate'; n.gesto = null; n.ordem = null; } return; }
    A.t += dt;
    /* alguém já está apanhando de um rival: acabou o ensaio, é briga */
    const atacado = A.membros.some(n => ['cambaleando', 'derrubado'].includes(n.estado) || ['combate', 'preparando', 'atacando'].includes(n.estado) && !n.contraZumbi);
    if (atacado && A.fase !== 'atacar') atacarAgora(A);
    const chefe = chefeDe(A), noPosto = A.membros.filter(n => n.estado === 'manobra');
    if (A.fase === 'reunir'){
      for (const n of noPosto) if (chegou(n)){ if (n !== chefe) gesto(n, A.tatica === 'emboscada' ? null : 'sentido'); }
      if (A.tatica === 'emboscada' && A.t > 1.5){ A.fase = 'atacar'; A.t = 0; A.vars = {}; falar(chefe, 'Quietos... deixa chegar.', 2.4, false); for (const n of noPosto) gesto(n, null); return; }
      /* quem está de tocaia não se mostra para encarar */
      if (A.tatica !== 'emboscada' && (A.t > N.reunir || noPosto.every(chegou))){ A.fase = 'encarar'; A.t = 0; A.vars = {}; }
    }
    else if (A.fase === 'encarar'){
      const v = A.vars, P = perfil(A.fac);
      for (const n of noPosto){ icone(n, 'tenso', .5); if (n.ordem) n.ordem.rumo = rumoAte(n, meio(rivais)); }
      if (!v.provocou && A.t > .3){ v.provocou = true; falar(chefe, um(P.falas), 2.2, false); for (const n of noPosto) gesto(n, n === chefe ? um(['provocar', 'apontar']) : um(P.provoca)); }
      if (!v.gritou && A.t > 2.4){ v.gritou = true; falar(chefe, LEMA(A.fac).toUpperCase(), 2.2, false); contar(nomeFac(A.fac) + ' soltou o grito de guerra: “' + LEMA(A.fac) + '”'); for (const n of noPosto){ gesto(n, A.fac === 'mantiqueira' ? 'sinal' : um(['grito', 'punho_alto', 'bater_arma'])); if (n !== chefe && A.fac !== 'mantiqueira') falar(n, um(['É!', 'Bora!', 'Vamo!', 'Rá!']), 1.4); } }
      if (A.t > N.encarar) atacarAgora(A);
    }
    else {
      AVANCAR[A.tatica](A, E, dt, rivais, noPosto, chefe);
      if (A.estado === 'encontro') conferirSituacao(A, rivais);
      if (A.estado !== 'encontro') return;
    }
    /* todo mundo já está na briga, ou o ensaio durou demais: agora vale a luta de verdade */
    if (A.fase === 'atacar' && !['bater_recuar', 'circulo', 'emboscada'].includes(A.tatica) && (A.t > N.atacarMax || !A.membros.some(n => n.estado === 'manobra'))){
      for (const n of A.membros) if (n.estado === 'manobra') soltar(n, maisPerto(n, rivais));
      A.estado = 'luta'; A.sossego = 0;
    }
  }
  /* quem chega perto de um rival sai da formação e briga */
  const abrirDePerto = (lista, rivais, raio = 3.2) => { for (const n of lista){ const r = maisPerto(n, rivais); if (r && dist(n, r) < raio) soltar(n, r); } };
  const AVANCAR = {
    linha(A, E, dt, rivais, lista){
      const alvo = meio(rivais), andou = Math.max(0, (alvo.x - E.R.x) * E.f.x + (alvo.z - E.R.z) * E.f.z - 1), passo = Math.min(andou, A.t * 1.5);
      for (const n of lista){ const l = E.lugares.get(n); if (l){ ordenar(n, 'manobra', emEixo(E, l.lado, l.frente + passo), {rumo:rumoAte(n, alvo), vel:1.9, perto:.2}); gesto(n, 'guarda'); } }
      if (cadaTanto(A.vars, 'voz', 2.4, dt) && lista.length) falar(chefeDe(A), um(['No passo!', 'Segura a linha!', 'Junto!']), 1.4);
      abrirDePerto(lista, rivais);
    },
    cunha(A, E, dt, rivais, lista){
      const alvo = meio(rivais), dir = rumoAte(E.R, alvo), fx = Math.sin(dir), fz = Math.cos(dir), passo = A.t * 3.4;
      for (const n of lista){ const l = E.lugares.get(n); if (l){ const q = {x:E.R.x + fx * (l.frente + passo) + fz * l.lado, z:E.R.z + fz * (l.frente + passo) - fx * l.lado}; ordenar(n, 'manobra', dist(n, alvo) < 4.5 ? alvo : livrePerto(q.x, q.z), {vel:3.9, perto:.2}); gesto(n, null); } }
      if (cadaTanto(A.vars, 'voz', 1.8, dt) && lista.length) falar(um(lista), um(['RÁÁÁ!', 'Pra cima!', 'Racha eles!']), 1.2);
      abrirDePerto(lista, rivais, 2.8);
    },
    pinca(A, E, dt, rivais, lista){
      const alvo = meio(rivais), D = Math.max(4, (alvo.x - E.R.x) * E.f.x + (alvo.z - E.R.z) * E.f.z);
      for (const n of lista){
        const l = E.lugares.get(n); if (!l) continue;
        const ponta = l.ponta || 0;
        if (!ponta){ if (A.t > 2.8) ordenar(n, 'manobra', alvo, {vel:1.8}); else gesto(n, um(['guarda', 'guarda', 'guarda'])); continue; }
        /* as pontas: primeiro abrem para o lado, na altura do rival; depois fecham */
        l.passou ||= false;
        const lado = emEixo(E, ponta * 7.5, D * .72), fim = {x:alvo.x + E.d.x * ponta * 1.6 + E.f.x * 1.2, z:alvo.z + E.d.z * ponta * 1.6 + E.f.z * 1.2};
        if (!l.passou && (dist(n, lado) < 1.4 || A.t > 5)) l.passou = true;
        ordenar(n, 'manobra', l.passou ? livrePerto(fim.x, fim.z) : lado, {vel:3.5, perto:.4}); gesto(n, null);
      }
      if (!A.vars.avisou && A.t > 2.8){ A.vars.avisou = true; falar(chefeDe(A), 'Fecha! Fecha agora!', 2, false); }
      abrirDePerto(lista, rivais, 2.9);
    },
    revezamento(A, E, dt, rivais, lista){
      const v = A.vars; v.turma ??= 0; v.andou ??= [0, 0];
      if (cadaTanto(v, 'troca', 2.1, dt)){ v.turma ^= 1; v.andou[v.turma] += 2.6; falar(chefeDe(A), um(['Avança! Eu cubro!', 'Vai a outra metade!', 'Cobrindo!', 'Sua vez!']), 1.5); }
      const alvo = meio(rivais), teto = Math.max(0, (alvo.x - E.R.x) * E.f.x + (alvo.z - E.R.z) * E.f.z - 1);
      for (const n of lista){
        const l = E.lugares.get(n); if (!l) continue;
        const t = l.turma ?? 0, q = emEixo(E, l.lado, l.frente + Math.min(teto, v.andou[t]));
        const andando = dist(n, q) > .5;
        ordenar(n, 'manobra', q, {rumo:rumoAte(n, alvo), vel:2.7, perto:.25, agachado:!andando && t !== v.turma});
        gesto(n, andando ? null : t === v.turma ? 'guarda' : 'sinal');
      }
      abrirDePerto(lista, rivais, 3.3);
    },
    emboscada(A, E, dt, rivais, lista, chefe){
      const perto = lista.some(n => rivais.some(r => dist(n, r) < 5.2));
      for (const n of lista){ const l = E.lugares.get(n); if (l){ ordenar(n, 'manobra', l.q, {rumo:rumoAte(n, meio(rivais)), vel:2.4, perto:.3, agachado:true}); gesto(n, chegou(n) && n === chefe && A.t % 3 > 1.8 ? 'sinal' : null); icone(n, 'quieto', .4); } }
      if (perto || A.t > N.atacarMax){
        falar(chefe, 'AGORAAA!', 1.8, false); contar('Emboscada! ' + nomeFac(A.fac) + (perto ? ' saltou de trás das coberturas quando o rival chegou perto' : ' cansou de esperar e saiu da cobertura'));
        for (const n of lista){ soltar(n, maisPerto(n, rivais)); icone(n, 'raiva', 1.5); }
        A.estado = 'luta'; A.sossego = 0;
      }
    },
    bater_recuar(A, E, dt, rivais, lista){
      const v = A.vars; v.modo ??= 'vai'; v.m = (v.m || 0) + dt;
      if (v.modo === 'vai'){
        for (const n of lista){ const r = maisPerto(n, rivais); ordenar(n, 'manobra', r, {vel:3.8, perto:.2}); gesto(n, null); }
        abrirDePerto(lista, rivais, 2.8);
        if (!lista.some(n => n.estado === 'manobra') || v.m > 6){ v.modo = 'bate'; v.m = 0; }
      } else if (v.modo === 'bate'){
        if (v.m > 3.6){ if (++E.ciclos > 3){ for (const n of A.membros) if (n.estado === 'manobra') soltar(n, maisPerto(n, rivais)); A.estado = 'luta'; A.sossego = 0; return; }
          v.modo = 'volta'; v.m = 0; falar(chefeDe(A), 'RECUA! Volta, volta!', 2, false); contar(nomeFac(A.fac) + ' bateu e recuou (' + E.ciclos + 'ª vez)'); for (const n of A.membros) if (n.estado !== 'derrubado' && n.estado !== 'preso'){ const l = E.lugares.get(n); if (l) ordenar(n, 'manobra', l.q, {vel:3.9, perto:.5}); n.gesto = null; } }
      } else if (v.modo === 'volta'){
        for (const n of lista){ const l = E.lugares.get(n); if (l && chegou(n)){ n.ordem.rumo = rumoAte(n, meio(rivais)); if (!n.gesto) gesto(n, um(perfil(A.fac).provoca)); } }
        if (v.m > 3.8 || lista.length && lista.every(chegou) && v.m > 2.2){ v.modo = 'vai'; v.m = 0; falar(um(lista.length ? lista : A.membros), um(['Vem pegar!', 'Só isso?', 'De novo!']), 1.6, false); }
      }
    },
    circulo(A, E, dt, rivais, lista){
      /* a roda se mantém: sai para bater só quem tem rival em cima; sem rival por perto, volta para o lugar */
      for (const n of A.membros){
        const r = maisPerto(n, rivais), l = E.lugares.get(n); if (!l) continue;
        if (n.estado === 'manobra'){
          if (r && dist(n, r) < 2.3) soltar(n, r);
          else { ordenar(n, 'manobra', l.q, {rumo:l.rumo, vel:2.6, perto:.25}); if (chegou(n)) gesto(n, 'guarda'); }
        } else if (['combate', 'procurando'].includes(n.estado) && !n.contraZumbi && (!r || dist(n, r) > 3.4)) ordenar(n, 'manobra', l.q, {rumo:l.rumo, vel:2.6, perto:.25});
      }
      if (cadaTanto(A.vars, 'voz', 3.6, dt)) falar(chefeDe(A), um(['Não abre a roda!', 'Cobre minhas costas!', 'Fica junto!']), 1.6);
      if (A.t > N.atacarMax * 1.6){ for (const n of A.membros) if (n.estado === 'manobra') soltar(n, maisPerto(n, rivais)); A.estado = 'luta'; A.sossego = 0; }
    },
  };

  /* ---------------------------------------------------------------- durante a luta: recuar ou se render */
  function passoDaLuta(B, dt){
    const rivais = inimigosDe(B), zumbi = B.membros.some(n => n.contraZumbi && Combate.vivo(n.contraZumbi));
    const brigando = B.membros.some(n => ['combate', 'preparando', 'atacando', 'recuperando', 'mirando', 'susto', 'fugindo'].includes(n.estado));
    /* você não entra em "rivais" (ali só há NPCs): enquanto alguém do bando ainda está atrás de você, inclusive caído ou
       desviando, a briga não acabou */
    const comVoce = B.membros.some(n => n.alvo === 'eu' && ['combate', 'preparando', 'atacando', 'recuperando', 'mirando', 'arremessando', 'susto', 'fugindo', 'abrigado', 'avisando', 'avancando', 'procurando', 'cambaleando', 'derrubado', 'levantando', 'desviando', 'pulando'].includes(n.estado));
    B.sossego = !zumbi && !comVoce && (!rivais.length || !brigando && !rivais.some(r => B.membros.some(n => dist(n, r) < 9))) ? B.sossego + dt : 0;
    if (B.sossego > N.semInimigo){ fimDaLuta(B, !rivais.length); return; }
    conferirSituacao(B, rivais);
  }
  /* perdendo feio: o último pode se render; os outros recuam juntos. Vale na luta e também no meio de uma formação */
  function conferirSituacao(B, rivais){
    const P = perfil(B.fac);
    if (!rivais.length || B.inicio < 2 || !B.membros.length) return;
    if (B.membros.length === 1 && rivais.length >= 2 && B.perdas > 0 && B.moral < 60 && !B.escolheuFim){
      B.escolheuFim = true;
      if (Math.random() < P.rende) render(B, B.membros[0], rivais); else { falar(B.membros[0], um(['Não vou me entregar!', 'Pode vir!']), 2.2, false); icone(B.membros[0], 'raiva', 3); contar(nomeFac(B.fac) + ': o último se recusou a se render'); }
    } else if (!B.recuou && B.membros.length > 1 && B.membros.length <= Math.ceil(B.inicio / 2) && B.perdas > 0 && B.moral < P.quebra + 10 && rivais.length > B.membros.length){
      B.recuou = true; B.estado = 'retirada'; B.t = 0; B.moral = preso(B.moral + N.moral.recuou, 0, 100);
      const c = meio(B.membros), r = meio(rivais), L = Math.hypot(c.x - r.x, c.z - r.z) || 1;
      B.fuga = livrePerto(preso(c.x + (c.x - r.x) / L * 10, -Cena.MEIO + 2, Cena.MEIO - 2), preso(c.z + (c.z - r.z) / L * 10, -Cena.MEIO + 2, Cena.MEIO - 2));
      /* o mais inteiro fica para segurar; o resto corre */
      B.cobre = B.membros.length > 1 ? [...B.membros].sort((a, b) => b.vida - a.vida)[0] : null;
      B.membros.forEach((n, i) => { if (n === B.cobre) return; ordenar(n, 'manobra', livrePerto(B.fuga.x + (i % 3 - 1) * 1.2, B.fuga.z + Math.floor(i / 3)), {vel:3.9, perto:.8}); n.gesto = null; icone(n, 'medo', 3); });
      falar(chefeDe(B), B.cobre ? 'Recua! Um segura!' : 'Vaza! Vaza!', 2.4, false);
      contar(nomeFac(B.fac) + ' está perdendo e bateu em retirada' + (B.cobre ? ', com um cobrindo os outros' : ''));
    }
  }
  function passoDaRetirada(B, dt){
    B.t += dt;
    if (B.t > N.retirada){
      for (const n of B.membros) dispensar(n, true);
      B.estado = 'calmo'; B.t = 0; B.prox = 6; B.proximoEncontro = relogio + N.descansoEntreEncontros * 1.5; B.cobre = null;
      if (B.membros.length){ const n = chefeDe(B); falar(n, um(['Escapamos por pouco.', 'Respira. A gente volta.']), 2.4, false); icone(n, 'triste', 3); }
    }
  }
  function render(B, n, rivais){
    B.membros.splice(B.membros.indexOf(n), 1);
    n.rendido = true; n.estado = 'manobra'; n.tempo = 0; n.ordem = {x:n.x, z:n.z, rumo:rumoAte(n, meio(rivais)), vel:1, chegou:true}; n.alvo = null; n.contraZumbi = null;
    gesto(n, 'rendido'); falar(n, 'Chega! Chega! Eu me rendo!', 3, false); icone(n, 'medo', 4);
    for (const o of S().lista) if (o.alvo === 'n' + n.id){ o.alvo = null; }
    rendidos.push({n, t:0, etapa:'espera', captor:null});
    contar(nomeFac(B.fac) + ': o último largou a luta e se rendeu, de mãos para o alto');
  }
  function passoDosRendidos(dt){
    for (const r of rendidos){
      const n = r.n; if (!NPCs.vivo(n)) continue;
      r.t += dt;
      if (n.estado !== 'manobra' && r.etapa !== 'foi'){ n.estado = 'manobra'; n.ordem = {x:n.x, z:n.z, vel:1, chegou:true}; }
      if (r.etapa === 'espera'){
        gesto(n, 'rendido');
        /* quem venceu vem até ele decidir */
        const B = bandos.filter(b => b.fac !== n.fac && b.membros.length && ['calmo', 'atividade', 'festa'].includes(b.estado)).sort((a, b) => dist(meio(a.membros), n) - dist(meio(b.membros), n))[0];
        if (B && r.t > 3 && dist(meio(B.membros), n) < 18){ r.etapa = 'decide'; r.captor = chefeDe(B); r.bandoCaptor = B; r.t = 0; if (B.estado === 'atividade') encerrarAtividade(B); if (B.estado === 'festa') limparProps(B); B.estado = 'julgando'; B.t = 0; }
      } else if (r.etapa === 'decide'){
        const c = r.captor;
        if (!NPCs.vivo(c)){ r.etapa = 'espera'; r.t = 0; continue; }
        const q = livrePerto(n.x + Math.sin(rumoAte(n, c)) * 1.5, n.z + Math.cos(rumoAte(n, c)) * 1.5);
        ordenar(c, 'manobra', q, {rumo:rumoAte(q, n), vel:1.7, perto:.35}); n.ordem.rumo = rumoAte(n, c);
        if (chegou(c)){ gesto(c, 'apontar'); if (!r.perguntou){ r.perguntou = true; r.t = 0; falar(c, um(['Larga isso. Devagar.', 'Me dá um motivo.']), 2.4, false); } }
        if (r.perguntou && r.t > 2.6 && !r.respondeu){ r.respondeu = true; falar(n, um(['Me deixa ir... por favor.', 'Não quero mais briga.']), 2.4, false); }
        if (r.perguntou && r.t > 5.2){
          falar(c, um(['Some daqui. E não volta.', 'Hoje é seu dia de sorte. Vai.']), 2.6, false); gesto(c, 'ordem');
          contar(nomeFac(c.fac) + ' poupou quem se rendeu e mandou embora');
          r.etapa = 'foi'; r.t = 0;
          const L = dist(n, c) || 1; let q2 = null;
          for (let d = 12; d > 3 && !q2; d -= 2){ const p = {x:preso(n.x + (n.x - c.x) / L * d, -Cena.MEIO + 2, Cena.MEIO - 2), z:preso(n.z + (n.z - c.z) / L * d, -Cena.MEIO + 2, Cena.MEIO - 2)}; if (NPCCena.livre(p.x, p.z)) q2 = p; }
          n.ordem = {...(q2 || {x:n.x, z:n.z}), vel:3.6, perto:.8, chegou:false}; n.gesto = null; icone(n, 'medo', 3);
        }
      } else {
        if (n.ordem && chegou(n)) gesto(n, 'cabeca_baixa');
        /* um instante depois, o bando que decidiu volta à vida normal */
        if (r.bandoCaptor && r.t > 1.8){ const B = r.bandoCaptor; r.bandoCaptor = null; if (B.estado === 'julgando'){ for (const o of B.membros) dispensar(o, true); B.estado = 'calmo'; B.t = 0; B.prox = 7; } }
      }
    }
    rendidos = rendidos.filter(r => NPCs.vivo(r.n));
  }

  /* ---------------------------------------------------------------- depois da briga */
  function fimDaLuta(B, venceu){
    for (const n of B.membros){ n.contraZumbi = null; n.alvo = null; n.ultimo = null; n.gesto = null; if (n.estado !== 'folga') { n.estado = 'rotina'; n.tempo = 0; n.quer = {x:n.x, z:n.z}; } n.ordem = null; n.percep.clear(); }
    B.proximoEncontro = relogio + N.descansoEntreEncontros;
    if (venceu && B.abates > 0 && B.membros.length){
      B.moral = preso(B.moral + N.moral.venceu, 0, 100);
      /* se perdeu mais gente do que sobrou, primeiro é o luto */
      if (B.perdas >= B.membros.length && B.caidos.length) comecarLuto(B, false); else comecarFesta(B, B.perdas > 0 && B.caidos.length > 0);
    } else if (B.perdas > 0 && B.caidos.length && B.membros.length) comecarLuto(B, false);
    else { B.estado = 'calmo'; B.t = 0; B.prox = sorte(...N.esperaCalmo); }
  }
  function comecarFesta(B, depoisLuto){
    limparProps(B); B.estado = 'festa'; B.t = 0; B.vars = {depoisLuto, c:palco(B, 1.8)};
    B.membros.forEach((n, i) => ordenar(n, 'manobra', n === chefeDe(B) && B.membros.length > 2 ? B.vars.c : naRoda(B.vars.c, i, B.membros.length, 1.5), {vel:2.8, perto:.35}));
    contar(nomeFac(B.fac) + ' venceu e começou a comemorar');
  }
  function passoDaFesta(B, dt){
    const v = B.vars, chefe = chefeDe(B); B.t += dt;
    for (const n of B.membros){ if (n.estado !== 'manobra') continue; if (n.ordem && chegou(n)) n.ordem.rumo = n === chefe ? n.rumo : rumoAte(n, v.c); }
    const prontos = B.membros.filter(n => n.estado === 'manobra');
    if (B.t < 2.6){ if (!v.a){ v.a = true; falar(chefe, 'GANHAMOS!', 2.2, false); } for (const n of prontos){ gesto(n, n === chefe ? 'bater_arma' : 'punho_alto'); icone(n, 'festa', .5); } }
    else if (B.t < 6){ if (!v.b){ v.b = true; falar(chefe, LEMA(B.fac).toUpperCase(), 2.6, false); prop(B, 'bandeira', livrePerto(v.c.x + 1.9, v.c.z)); } for (const n of prontos){ gesto(n, 'comemorar'); icone(n, 'festa', .5); } if (cadaTanto(v, 'voz', 1.1, dt) && prontos.length) falar(um(prontos.filter(n => n !== chefe).length ? prontos.filter(n => n !== chefe) : prontos), um(['É NOSSO!', 'UHUUU!', 'Isso!!', 'Chora!', 'Aêêê!']), 1.1); }
    else if (B.t < N.festa){
      if (!v.c3){ v.c3 = true; v.gestos = new Map(prontos.map(n => [n, um(perfil(B.fac).festa)])); }
      for (const n of prontos){ gesto(n, v.gestos.get(n) || 'rir'); icone(n, 'alegre', .5); }
      if (cadaTanto(v, 'voz2', 1.8, dt) && prontos.length) falar(um(prontos), um(['Mandamos bem!', 'Viu a cara deles?', 'Hoje eu pago!', 'Ninguém segura a gente.', 'Bate aqui!']), 1.7);
    } else if (v.depoisLuto) comecarLuto(B, true);
    else encerrarCerimonia(B);
  }
  function comecarLuto(B, depoisDaFesta){
    limparProps(B); B.estado = 'luto'; B.t = 0;
    const c = B.caidos.find(x => x.chefe) || B.caidos[B.caidos.length - 1];
    B.vars = {c, chora:um(B.membros)};
    B.membros.forEach((n, i) => ordenar(n, 'manobra', naRoda(c, i, Math.max(3, B.membros.length), 1.35), {vel:1.15, perto:.3}));
    falar(chefeDe(B), depoisDaFesta ? 'Espera... e os nossos?' : 'Não...', 2.6, false);
    contar(nomeFac(B.fac) + ' parou para se despedir de quem caiu');
  }
  function passoDoLuto(B, dt){
    const v = B.vars, chefe = chefeDe(B); B.t += dt;
    const furia = v.furia ?? (v.furia = Math.random() < perfil(B.fac).furia);
    for (const n of B.membros){
      if (n.estado !== 'manobra' || !chegou(n)) continue;
      n.ordem.rumo = rumoAte(n, v.c);
      if (B.t > N.luto - 3.4 && furia){ gesto(n, n === chefe ? 'bater_arma' : um(['raiva', 'punho_alto'])); icone(n, 'raiva', .5); }
      else { gesto(n, n === chefe ? 'luto_joelho' : n === v.chora ? 'chorar' : 'cabeca_baixa'); icone(n, 'triste', .5); }
    }
    if (!v.velas && B.t > 2.5){ v.velas = true; prop(B, 'velas', v.c); }
    if (!v.f1 && B.t > 3.2){ v.f1 = true; falar(chefe, um(['Descansa. A gente não esquece.', 'Era um dos bons.', 'Foi lutando do nosso lado.']), 3, false); }
    if (!v.f2 && B.t > 5.6 && B.membros.length > 1){ v.f2 = true; falar(um(B.membros.filter(n => n !== chefe)), um(['Ontem mesmo a gente tava rindo...', 'Não é justo.', 'Eu devia ter ajudado.']), 2.8, false); }
    if (!v.f3 && B.t > N.luto - 3.4){ v.f3 = true; falar(chefe, furia ? 'Isso NÃO vai ficar assim!' : 'Vamos. Ele queria a gente de pé.', 2.8, false); contar(nomeFac(B.fac) + (furia ? ': a tristeza virou raiva' : ': se levantou e seguiu em frente')); }
    if (B.t > N.luto){ B.moral = preso(B.moral + (furia ? 14 : 4), 0, 100); encerrarCerimonia(B); }
  }
  function encerrarCerimonia(B){
    for (const n of B.membros) dispensar(n, true);
    limparProps(B); B.estado = 'calmo'; B.t = 0; B.prox = sorte(...N.esperaCalmo); B.perdas = 0; B.abates = 0; B.proximoEncontro = Math.max(B.proximoEncontro, relogio + 6);
  }

  /* ================================================================ o passo */
  function passo(dt){
    relogio += dt;
    if (!N.ativo){ if (bandos.length) desligar(); return; }
    conferirBaixas();
    if ((reagrupar -= dt) <= 0){ reagrupar = .5; agrupar(); }
    /* encontros: dois bandos rivais que se veem param para se organizar antes de brigar */
    for (let i = 0; i < bandos.length; i++){
      const A = bandos[i];
      if (!['calmo', 'atividade'].includes(A.estado) || !A.membros.length || relogio < A.proximoEncontro || A.semEnsaio) continue;
      for (let k = i + 1; k < bandos.length; k++){
        const B = bandos[k];
        if (!['calmo', 'atividade'].includes(B.estado) || !B.membros.length || relogio < B.proximoEncontro || !saoRivais(A, B)) continue;
        const d = seVeem(A, B);
        if (d === null || d < 3.5) continue;                                   /* já em cima um do outro: não há tempo para ensaio */
        if (A.membros.length + B.membros.length < 3) continue;
        iniciarEncontro(A, B); break;
      }
    }
    for (const B of bandos){
      B.moral += preso(N.moral.inicio - B.moral, -N.moral.volta * dt, N.moral.volta * dt);
      B.humor = humorDe(B);
      if (!B.membros.length) continue;
      if (B.estado === 'calmo' || B.estado === 'atividade'){
        const zumbi = B.membros.some(n => n.contraZumbi);
        const lutando = B.membros.some(n => ['combate', 'preparando', 'atacando', 'mirando', 'susto', 'fugindo'].includes(n.estado));
        if (lutando || zumbi){
          encerrarAtividade(B); B.estado = 'luta'; B.sossego = 0; B.inicio = B.membros.length; B.perdas = 0; B.abates = 0; B.caidos.length = 0; B.recuou = false; B.escolheuFim = false;
          continue;
        }
        if (B.estado === 'atividade'){
          B.t += dt;
          /* um se distraiu (viu ou ouviu alguma coisa): todos param para olhar */
          if (B.membros.some(n => n.estado !== 'folga') || B.t > B.dura){ const distraido = B.t <= B.dura; if (distraido) contar(nomeFac(B.fac) + ' parou a atividade: alguém percebeu alguma coisa'); encerrarAtividade(B); }
          else COMO[B.atividade].seguir(B, B.vars, dt);
        } else if (B.membros.every(calmo)){
          B.t += dt;
          if (B.t > B.prox && !inimigosDe(B).length) comecarAtividade(B);
        } else B.t = 0;
      }
      else if (B.estado === 'encontro') passoDoEncontro(B, dt);
      else if (B.estado === 'luta') passoDaLuta(B, dt);
      else if (B.estado === 'retirada') passoDaRetirada(B, dt);
      else if (B.estado === 'festa') passoDaFesta(B, dt);
      else if (B.estado === 'luto') passoDoLuto(B, dt);
      else if (B.estado === 'julgando' && (B.t += dt) > 25){ for (const n of B.membros) dispensar(n, true); B.estado = 'calmo'; B.t = 0; }
      /* o humor aparece de vez em quando em cima da cabeça */
      if (['calmo', 'luta'].includes(B.estado) && ['medo', 'furioso', 'triste', 'alegre', 'euforico'].includes(B.humor)) for (const n of B.membros) if (Math.random() < dt * .22) icone(n, {medo:'medo', furioso:'raiva', triste:'triste', alegre:'alegre', euforico:'festa'}[B.humor], 1.6);
    }
    passoDosRendidos(dt);
    for (const n of S().lista) if (n.gesto?.dono === 'vida' && (!NPCs.vivo(n) || !['folga', 'manobra'].includes(n.estado))) n.gesto = null;
    for (let i = voando.length - 1; i >= 0; i--) if ((voando[i].t += dt) >= voando[i].dura) voando.splice(i, 1);
  }
  function desligar(){ for (const B of bandos) for (const n of B.membros) dispensar(n); for (const r of rendidos){ r.n.rendido = false; r.n.gesto = null; if (NPCs.vivo(r.n)){ r.n.estado = 'rotina'; r.n.ordem = null; } } bandos = []; rendidos = []; voando = []; }
  function zerar(){ bandos = []; rendidos = []; voando = []; relogio = 0; reagrupar = 0; }

  /* ================================================================ o desenho: os objetos das atividades e o ícone do humor */
  const ICONES = {
    alegre:{cor:'#FFD23A', px:['01010', '01010', '00000', '10001', '01110']},
    triste:{cor:'#4FA8F0', px:['00100', '00100', '01110', '11111', '01110']},
    raiva:{cor:'#FF3B24', px:['11011', '10001', '00000', '10001', '11011']},
    medo:{cor:'#B8E4FF', px:['00100', '00100', '00100', '00000', '00100']},
    musica:{cor:'#C77DFF', px:['00111', '00101', '00100', '11100', '11100']},
    sono:{cor:'#D8E4FF', px:['11111', '00010', '00100', '01000', '11111']},
    festa:{cor:'#FFE45C', px:['00100', '10101', '01110', '10101', '00100']},
    tenso:{cor:'#FF8A1E', px:['10101', '10101', '10101', '00000', '10101']},
    cansado:{cor:'#7FD8FF', px:['01000', '11100', '01010', '00111', '00010']},
    quieto:{cor:'#8CE88C', px:['00000', '01110', '00000', '01110', '00000']},
  };
  let olho = () => f().api.jog;
  function desenharIcone(api, n){
    const I = ICONES[n.emocao.nome]; if (!I) return;
    const topo = n.cabeca ? n.cabeca[1] + .52 : 2.25, o = olho(), dx = n.x - o.x, dz = n.z - o.z, L = Math.hypot(dx, dz) || 1, rx = -dz / L, rz = dx / L, p = .052;
    const q = api.qy(Math.atan2(dx, dz)), sobe = Math.sin(relogio * 4 + n.id) * .03;
    I.px.forEach((linha, l) => { for (let i = 0; i < 5; i++) if (linha[i] === '1') api.cubo([n.x + rx * (i - 2) * p, topo + (4 - l) * p + sobe, n.z + rz * (i - 2) * p], q, [p * .9, p * .9, .02], I.cor, 1); });
  }
  function desenharProp(api, B, p){
    const c = (x, y, z, w, h, d, cor, brilha = 0, q = null) => api.cubo([p.x + x, y + h / 2, p.z + z], q, [w, h, d], cor, brilha);
    const cores = typeof FACCOES === 'object' && FACCOES[p.fac]?.cores || ['#2C3036', '#4A4E55', '#D9C27A'];
    if (p.tipo === 'bola'){ const y = (p.y || .14) + .02; c(0, y - .15, 0, .3, .3, .3, '#E9E7DD'); c(0, y - .08, 0, .33, .16, .16, '#1D1E21'); c(0, y - .08, 0, .16, .16, .33, '#2E6FB0'); c(0, y - .17, 0, .15, .34, .15, '#C23A34'); }
    else if (p.tipo === 'alvo'){ c(0, 0, 0, .12, .85, .12, '#8A6136'); c(0, .8, 0, .62, .62, .1, '#E9E7DD'); c(0, .9, 0, .42, .42, .13, '#C23A34'); c(0, 1, 0, .22, .22, .16, '#E9E7DD'); c(0, 1.07, 0, .08, .08, .19, '#C23A34'); c(0, 0, 0, .5, .08, .3, '#5E442F'); }
    else if (p.tipo === 'caixote'){ c(0, 0, 0, .78, .4, .6, '#8A6136'); c(0, .4, 0, .84, .05, .66, '#A87C4A'); for (let i = 0; i < 6; i++) c(-.22 + (i % 3) * .21, .452 + i * .002, -.12 + Math.floor(i / 3) * .22, .09, .012, .13, i % 2 ? '#F1F0EA' : '#E4D6B0'); c(.28, .45, .18, .09, .14, .09, '#2E6FB0'); c(-.3, .45, -.19, .1, .1, .1, '#C23A34'); }
    else if (p.tipo === 'radio'){ api.luz?.([p.x, .32, p.z + .18], [.28, 1, .46], 1.3, .3); c(0, 0, 0, .52, .3, .2, '#2A2C30'); for (const x of [-.14, .14]) c(x, .06, .02, .16, .16, .2, '#6C727A'); c(0, .2, .02, .08, .06, .2, '#3AD26A', 1); c(.18, .3, 0, .02, .26, .02, '#B9BEC6'); for (let i = 0; i < 4; i++){ const u = (relogio * .45 + i / 4) % 1, a = i * 1.7; c(Math.sin(a + u * 3) * .35 * u, .45 + u * 1.2, Math.cos(a) * .3 * u, .06 * (1 - u * .5), .06 * (1 - u * .5), .06 * (1 - u * .5), ['#C77DFF', '#FFD23A', '#4FD8F0', '#FF6A8A'][i], 1); c(Math.sin(a + u * 3) * .35 * u + .045 * (1 - u * .5), .48 + u * 1.2, Math.cos(a) * .3 * u, .022, .13 * (1 - u * .5), .022, ['#C77DFF', '#FFD23A', '#4FD8F0', '#FF6A8A'][i], 1); } }
    else if (p.tipo === 'fogo'){
      api.luz?.([p.x, .6, p.z], [1, .52, .17], 8, 1.45 * (.87 + .08 * Math.sin(relogio * 9.3 + p.x) + .05 * Math.sin(relogio * 23.1)));
      for (let i = 0; i < 9; i++){ const a = i / 9 * 6.2832; c(Math.sin(a) * .36, 0, Math.cos(a) * .36, .16, .11 + (i % 3) * .02, .16, i % 2 ? '#827E76' : '#6E6A63'); }
      c(0, .005, 0, .46, .06, .1, '#3E2A1A'); c(0, .06, 0, .1, .06, .46, '#54382A');
      if (typeof Montados === 'object' && Montados) for (const [x, y, z, w, h, d, cor, brilha] of Montados.vivos('fogueira', {ligado:true, forte:.75}, relogio * 9)) c(x * .85, y, z * .85, w * .85, h, d * .85, cor, brilha);
    }
    else if (p.tipo === 'bandeira'){ const u = Math.min(1, (relogio - p.desde) / 2.2); c(0, 0, 0, .07, 2.5, .07, '#9AA0A8'); c(0, 0, 0, .34, .1, .34, '#4D5661'); const alto = .55 + u * 1.35; for (let i = 0; i < 6; i++){ const onda = Math.sin(relogio * 7 - i * .9) * .035 * (i / 5); c(.09 + i * .13, alto, onda, .128, .46, .035, cores[0]); c(.09 + i * .13, alto + .16, onda, .13, .12, .045, i % 5 === 2 || i === 3 ? cores[2] : cores[1]); } }
    else if (p.tipo === 'velas'){ for (let i = 0; i < 5; i++){ const a = i * 1.26, x = Math.sin(a) * .42, z = Math.cos(a) * .42, h = .1 + (i % 3) * .04; c(x, 0, z, .07, h, .07, '#E9E1C8'); const t = .035 + Math.sin(relogio * 9 + i * 2) * .008; c(x, h + .008, z, .03, t, .03, '#FFC62E', 1); } c(0, 0, 0, .3, .02, .3, cores[2]); c(0, .02, 0, .2, .02, .2, cores[0]); }
  }
  function desenhar(){
    if (!N.ativo) return;
    const api = f().api, j = olho();
    for (const B of bandos) for (const p of B.props) if (Math.hypot(p.x - j.x, p.z - j.z) < 70) desenharProp(api, B, p);
    for (const n of S().lista) if (n.emocao && NPCs.vivo(n) && relogio < n.emocao.ate && Math.hypot(n.x - j.x, n.z - j.z) < 60) desenharIcone(api, n);
    for (const v of voando){ const u = v.t / v.dura; api.cubo([v.de[0] + (v.ate[0] - v.de[0]) * u, v.de[1] + (v.ate[1] - v.de[1]) * u + Math.sin(Math.PI * u) * v.arco, v.de[2] + (v.ate[2] - v.de[2]) * u], null, [.09, .09, .09], '#7E8288', 0); }
  }

  /* ---------------------------------------------------------------- a opção no painel de NPCs, e os comandos do laboratório */
  try { const g = localStorage.getItem('wo-vida-faccoes'); if (g !== null) N.ativo = g === '1'; } catch (e){}
  if (Cena.nomeDoMapa === 'laboratorio') N.ativo = true;
  const antesDe = $('npcVisao')?.closest('label');
  if (antesDe){
    const l = document.createElement('label'); l.className = 'marcar'; const c = document.createElement('input'); c.type = 'checkbox'; c.id = 'vidaDasFaccoes'; c.checked = N.ativo;
    c.addEventListener('change', () => { N.ativo = c.checked; c.blur(); if (Cena.nomeDoMapa !== 'laboratorio') try { localStorage.setItem('wo-vida-faccoes', c.checked ? '1' : '0'); } catch (e){} });
    l.append(c, ' Vida das facções: humor, atividades e táticas de confronto'); antesDe.before(l);
  }
  NPCCena.gancho.extras.push({passo, desenhar, zerar});

  const bandoDe = fac => { agrupar(); return bandos.filter(B => B.fac === fac && B.membros.length).sort((a, b) => b.membros.length - a.membros.length)[0] || null; };
  return {N, PERFIS, TATICAS, ATIVIDADES, HUMORES, bandos:() => bandos, ouvir:fn => ouvintes.push(fn), zerar, ligar:v => { N.ativo = v; }, usarOlho:fn => { olho = fn; },
    atividade(fac, qual){ const B = bandoDe(fac); if (!B) return false; if (B.estado !== 'calmo') { if (B.estado === 'atividade') encerrarAtividade(B); else return false; } comecarAtividade(B, qual); return true; },
    taticaDe(fac, tatica){ const B = bandoDe(fac); if (B){ B.forcado = tatica || null; B.proximoEncontro = 0; } return !!B; },
    festejar(fac){ const B = bandoDe(fac); if (!B) return false; encerrarAtividade(B); comecarFesta(B, false); return true; },
    lamentar(fac){ const B = bandoDe(fac); if (!B) return false; encerrarAtividade(B); if (!B.caidos.length){ const c = meio(B.membros), q = livrePerto(c.x + 1.2, c.z + 1.2); B.caidos.push({x:q.x, z:q.z, t:relogio, chefe:false}); } comecarLuto(B, false); return true; },
    humor(fac, moral){ const B = bandoDe(fac); if (B) B.moral = preso(moral, 0, 100); return !!B; },
    /* um treino ou uma pausa não deve virar confronto enquanto o laboratório quiser */
    semEnsaio(fac, v){ for (const B of bandos) if (B.fac === fac) B.semEnsaio = v; },
  };
})();
