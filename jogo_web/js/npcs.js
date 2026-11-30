/* Inteligência dos NPCs: percepção (a barra de desconfiança), reação, aviso ao grupo (rádio ou grito), busca,
   fuga para abrigo, luta e rivalidade entre facções. Só regras: não usa a página. Carregado depois de combate.js.

   Regras pedidas pelo usuário:
   - viu de longe e devagar: avisa o grupo e todos se aproximam do último lugar visto, cercando;
   - viu de perto e de repente: leva um susto, foge, procura abrigo e pede reforço;
   - quem tem rádio avisa à distância; quem não tem grita (e o grito pode chamar zumbis).
   Todos os números são provisórios, para testar. */
const NPCs = (() => {
  const N = {
    alcance:20, alcanceNoite:11, meiaAbertura:1.1,       /* o cone de visão: distância e metade da abertura (rad) */
    encostado:1.6,                                       /* percebe quem está colado, mesmo de lado */
    curioso:.24, calmo:.15, esquece:.2,                    /* níveis da barra e quanto ela esvazia por segundo */
    ouveCorrida:9, ouveTiro:40, grito:18, radioPerto:8, barulhoDoGrito:20,
    susto:{distancia:5.5, tempo:.95, dura:.45},            /* "de perto e de repente" */
    /* pedido do usuário: estavam lentos para agir. Tempos de reação, aviso, andar e golpe apertados (PROVISÓRIOS) */
    aviso:.55, atrasoRadio:.35, repeteRadio:2.5, repeteGrito:7,
    andar:2.15, correr:4.65,
    procura:14, abrigo:9, desconfia:7,
    ouveIsca:18, vaoNaIsca:2, notaArmadilha:.45,         /* quem anda com cuidado nota a armadilha à frente com essa chance */
    soltarComAjuda:3.5, mancando:.45, derrubadoPelaLata:2.6, danoLata:150,
    /* levar tiro (pedido do usuário): impacto, queda conforme a parte atingida, e o aliado que arrasta para um lugar
       seguro e trata. Todos PROVISÓRIOS */
    ferida:{
      grave:40,                 /* com essa vida ou menos, tiro no tronco ou no braço deixa caído */
      forte:55,                 /* um tiro deste dano no tronco já deixa caído */
      sobra:45,                 /* passando disto abaixo de zero, mata em vez de derrubar */
      vidaCaido:30,
      sangra:{perna:100, tronco:50, braco:70, cabeca:70},     /* segundos até morrer sem socorro */
      volta:{perna:55, tronco:45, braco:50, cabeca:55},       /* vida com que se levanta */
      trata:{perna:6, tronco:9, braco:6, cabeca:7},           /* segundos de curativo */
      tombo:1.7,                /* derrubado pelo impacto, mas se levanta sozinho */
      manco:90, bracoRuim:.55,  /* depois do curativo na perna ele manca; com o braço ferido erra mais */
    },
    resgate:{espera:1.1, alcance:24, perigo:2.8, arrasta:1.05, pegada:.55, semAvancar:1.8, maximo:16, vidaMinima:30},
    vida:100, vidaBaixa:35,
    /* aguentar pancada (pedido do usuário): o seu golpe tira menos vida (couro = quanto passa). Em troca, ele cansa:
       apanhando, batendo, desviando e correndo. Sem fôlego, desaba e levanta depressa. PROVISÓRIOS */
    couro:.55,
    folego:{max:100, volta:9, espera:2.2, apanha:1.1, golpe:7, corre:2.4, caido:1.15, levanta:.65, depois:60, pausa:10},
    /* corpo sem roupa: quem é da facção, vendo, chama reforço pelo rádio; a patrulha chega depois */
    vistaDoCorpo:14, notaCorpo:.42, chamada:3.5, reforco:120,
    avisoNaArea:6,                                        /* "defender a área": quanto tempo o invasor tem para sair */
    /* a patrulha de reforço enxerga mais longe e mais aberto, repara mais depressa e procura por mais tempo */
    apurado:{alcance:1.35, abertura:1.25, ritmo:1.5, procura:3, raio:9, disfarce:1.8, armadilha:.8},
    /* reconhecimento: de quão longe ouve passo sem estar abaixado, quanto o alerta aguça os olhos, e o zumbi que ele vê à frente */
    ouvePasso:3.6, aguca:1.35, zumbiNaFrente:11, zumbiLarga:13, baixaFresca:90, brigaOuve:15, brigaRepete:2.6,
    /* quem está num evento larga a conversa para se defender: de quão perto, e quanto de sossego até voltar */
    defendeGente:8, defendeZumbi:5, sossego:2.5,
    /* o chefe conforme o domínio da facção (1 a 4): vida, dano, balas a mais e quanto custa fazê-lo cambalear */
    forca:{chefe:{1:[1, 1, 0], 2:[1.35, 1.1, 1], 3:[1.8, 1.22, 3], 4:[2.4, 1.38, 5]}, chefao:{1:[1, 1, 0], 2:[1.15, 1.05, 1], 3:[1.32, 1.12, 2], 4:[1.55, 1.2, 4]}},
    /* o drone: altura, velocidade, raio que enxerga no chão, tempo para reconhecer e bateria */
    drone:{altura:6.5, velocidade:5, raio:5.5, tempo:1, repete:2, bateria:75, arremessoAlcance:16, arremessoIntervalo:1.4, semAlvo:1.5, descanso:90},
    /* disfarce: com a roupa da facção, primeiro estranham; se você ficar, reconhecem que não é do grupo e cobram o brasão */
    estranha:2.0, reconhece:9, prazoBrasao:9, vistaDoDisfarce:14, fugiu:9,
    preparo:.45, bote:.24, depois:.42, mira:.85, entreTiros:1.05, danoTiro:22, municaoChefe:4,
  };
  const FACCAO_EXTRA = {mantiqueira:{nome:'Força Mantiqueira', cores:['#17191D', '#2C3036', '#D9C27A']}};
  const IDS = ['mandu', 'tropeiros', 'asfalto', 'serra', 'safra', 'viralatas', 'mantiqueira'];
  const COM_DRONE = ['mantiqueira', 'asfalto'];           /* provisório: a unidade especial e quem controla combustível e rodovia */
  const RIVAIS = [['asfalto', 'serra']];                  /* o que já está escrito no guia das facções (vale para o disfarce) */
  const EM_GUERRA = ['viralatas', 'mandu', 'tropeiros', 'asfalto', 'serra', 'safra'];   /* disputam território: não há trégua entre elas */
  const GENTE_DE = {mandu:'do Mandu', tropeiros:'dos Tropeiros', asfalto:'do Asfalto', serra:'da Serra', safra:'da Safra', viralatas:'dos Vira-Latas', mantiqueira:'da Mantiqueira'};
  const RELACOES = {amiga:'amiga', desconfiada:'desconfiada', hostil:'hostil'};
  const PAPEIS = ['chefe', 'frente', 'olheiro'];
  const ROUPA = {mantiqueira:{chefe:'fm_comandante', frente:'fm_operador', olheiro:'fm_noturno'}};
  const DE_PERTO = {mandu:'cano', tropeiros:'facao', asfalto:'pe_de_cabra', serra:'machadinha', safra:'foice', viralatas:'taco_pregos', mantiqueira:'machadinha_tatica'};
  const NOME_PAPEL = {chefe:'chefe', frente:'linha de frente', olheiro:'olheiro'};

  const preso = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const angulo = a => Math.atan2(Math.sin(a), Math.cos(a));
  const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  const rumoAte = (de, para) => Math.atan2(para.x - de.x, para.z - de.z);
  const rivais = (a, b) => RIVAIS.some(r => r.includes(a) && r.includes(b) && a !== b);

  function criar(){
    return {guerra:true, lista:[], recados:[], eventos:[], reforcos:[], drones:[], dono:null, tempo:0, prox:0, grupo:0, conhecidas:new Map(), disfarce:null, disfarceQuebrado:{}, temBrasao:null, relacao:Object.fromEntries(IDS.map(f => [f, 'hostil']))};
  }
  const evento = (S, tipo, mais = {}) => S.eventos.push({tipo, ...mais});
  const vivo = n => n.estado !== 'morto';
  /* a facção que o jogador tomou (S.dono = {fac, regras, area}) é aliada dele */
  const daSuaComunidade = (S, n) => !!S.dono && n.fac === S.dono.fac && !n.traidor && !n.civil;
  function dentroDaArea(area, p){
    if (!area || area.length < 3) return false;
    let dentro = false;
    for (let i = 0, j = area.length - 1; i < area.length; j = i++){
      const a = area[i], b = area[j];
      if ((a.z > p.z) !== (b.z > p.z) && p.x < (b.x - a.x) * (p.z - a.z) / (b.z - a.z) + a.x) dentro = !dentro;
    }
    return dentro;
  }
  /* dois NPCs brigam? As seis facções disputam território, então se atacam. Com a comunidade sua, vale a regra que você escolheu,
     menos para quem veio atacar um território seu (invasor) */
  function inimigos(S, a, b){
    const D = S.dono;
    if (a.civil || b.civil || a.fac === b.fac || a.rendido || b.rendido) return false;           /* quem se rendeu saiu da briga */
    if (D && (a.fac === D.fac) !== (b.fac === D.fac) && !a.invasor && !b.invasor){
      const deles = a.fac === D.fac ? b : a, regra = D.regras.rivais?.[deles.fac] || 'passar';
      return regra === 'atacar' || regra === 'defender' && (deles.invasao || 0) >= N.avisoNaArea;
    }
    return rivais(a.fac, b.fac) || !!S.guerra && EM_GUERRA.includes(a.fac) && EM_GUERRA.includes(b.fac);
  }
  /* "defender a área": quem é de fora e entra leva um aviso; se ficar, vira alvo */
  function passoDaArea(S, dt){
    const D = S.dono; if (!D) return;
    for (const o of S.lista){
      if (!vivo(o) || o.civil || o.fac === D.fac) continue;
      if (D.regras.rivais?.[o.fac] === 'defender' && dentroDaArea(D.area, o)){
        o.invasao = (o.invasao || 0) + dt;
        if (!o.avisadoDaArea){
          const quem = S.lista.find(n => vivo(n) && n.fac === D.fac && !parado(n) && !OCUPADO.includes(n.estado) && dist(n, o) < 16);
          if (quem){ o.avisadoDaArea = true; fala(S, quem, 'Aqui é área nossa! Cai fora!', 2.6, 'voz'); }
        }
      } else { o.invasao = Math.max(0, (o.invasao || 0) - dt * 2); if (!o.invasao) o.avisadoDaArea = false; }
    }
  }

  const alturaDoAlvo = (a, padrao = 1.3) => a.drone ? a.y : (a.y || 0) + (a.deitado ? .32 : a.agachado ? .95 : padrao);
  const rel = (S, n) => {
    if (daSuaComunidade(S, n)) return 'amiga';
    /* a roupa da rival é provocação, a não ser que se tenha o brasão de quem está vendo */
    if (S.disfarce && !n.traidor && rivais(S.disfarce, n.fac) && !S.temBrasao?.(n.fac)) return 'hostil';
    return n.relacao || S.relacao[n.fac];
  };
  /* com a roupa da facção dele (e ninguém tendo descoberto), ele não ataca de cara */
  const enganado = (S, n) => S.disfarce === n.fac && !S.disfarceQuebrado?.[n.fac] && !n.traidor && !n.briga && !daSuaComunidade(S, n);
  /* parados por causa de um evento: o ferido e quem está pedindo ajuda */
  const parado = n => n.estado === 'ferido' || n.estado === 'cliente' || n.estado === 'caido' || n.estado === 'cego' || n.estado === 'execucao';
  const fala = (S, n, texto, t = 2.2, meio = null) => { n.balao = {texto, t}; evento(S, 'fala', {n, texto, meio}); };
  /* o alerta: depois de desconfiar de algo, ele anda com cuidado e enxerga melhor por um tempo */
  /* 'folga' e 'manobra' vêm de faccoes-vida.js: na folga ele continua atento; na manobra cumpre a ordem ensaiada */
  const ALERTA = {curioso:18, investigando:30, estranhando:20, procurando:40, avancando:45, combate:45, susto:45, abrigado:45};
  const suspeitar = (n, t) => { n.suspeita = Math.max(n.suspeita || 0, t); };
  function muda(n, estado, dura = 0){ if (n.estado === 'execucao' || n.estado === 'cego' && estado !== 'caido') return;      /* cego ou sendo finalizado: quem manda é atordoamento.js */
    if (n.estado === 'morto' || n.estado === 'caido') return;       /* quem caiu só sai pelo socorro (ou morre) */ n.estado = estado; n.tempo = 0; n.dura = dura; n.acertou = false; if (ALERTA[estado]) suspeitar(n, ALERTA[estado]); }
  /* está andando como quem desconfia? (a cena usa isto para trocar o jeito de andar) */
  const cauteloso = n => ['curioso', 'investigando', 'procurando'].includes(n.estado) || (n.suspeita || 0) > 0 && ['rotina', 'voltando', 'estranhando'].includes(n.estado);

  /* armas: 'padrao' = quase todos de perto, só o chefe com pistola e pouca munição · 'perto' · 'fogo' */
  function armar(fac, papel, armas){
    if (armas === 'fogo') return {arma:'pistola', municao:6};
    if (armas !== 'perto' && papel === 'chefe') return {arma:'pistola', municao:N.municaoChefe};
    return {arma:papel === 'olheiro' ? 'faca_combate' : papel === 'chefe' ? 'facao' : DE_PERTO[fac], municao:0};
  }
  function novo(S, {fac, papel, x, z, rumo = Math.PI, armas = 'padrao', radio = 'chefe', grupo = 0, semente = Math.random()}){
    const a = armar(fac, papel, armas), reserva = DE_PERTO[fac];
    const n = {npc:true, id:++S.prox, fac, papel, grupo, x, z, rumo, posto:{x, z, rumo}, arma:a.arma, municao:a.municao, reserva,
      radio:radio === 'todos' || radio === 'chefe' && papel === 'chefe', kit:ROUPA[fac]?.[papel] || fac + '_' + papel, semente,
      temDrone:papel === 'olheiro' || COM_DRONE.includes(fac) && papel === 'chefe',
      vida:N.vida, equilibrio:70, estado:'rotina', tempo:0, dura:0, vel:0, fase:semente * 6, quer:{x, z}, espera:semente * 2, descanso:0,
      percep:new Map(), alvo:null, ultimo:null, viuAgora:false, semVer:0, avisos:0, avisouEm:-99, medo:false, balao:null, nivel:0, ouviu:null,
      agarrao:false, semBraco:false, rastejando:false, reparo:0, liberado:false, travado:0, lento:0, notadas:new Set(), socorre:0, pisca:0, correndo:false, andando:false, agachado:false, operandoDroneId:null, partes:null, rag:null, salto:null, alto:0,
      t:{nome:'NPC', vida:N.vida, alcance:a.arma === 'faca_combate' ? 1.1 : 1.3, dano:a.arma === 'faca_combate' ? 11 : 14, bruto:false, escala:1, empurravel:true},
      /* o que os zumbis precisam saber dele para persegui-lo (como um sobrevivente a mais) */
      sombra:{remoto:'n', vida:N.vida, morto:false, agarrado:null, defendendo:false, tDefesa:9, esquiva:0, esquivaPausa:0, levantando:0, atordoado:0, folego:100, folegoMax:100, doenca:0, infectado:false, mordidas:0, agarroes:0, semGasto:9, empurrao:0, ferimentos:[]}};
    n.sombra.remoto = 'n' + n.id;
    if (typeof TaticaNPC === 'object') TaticaNPC.equipar(n);
    S.lista.push(n); return n;
  }
  const nomeDaFaccao = f => (typeof FACCOES === 'object' && FACCOES[f]?.nome) || FACCAO_EXTRA[f]?.nome || f;
  const porId = (S, id) => S.lista.find(n => n.id === id);

  /* ---------------------------------------------------------------- quem é ameaça para quem */
  /* chaves de alvo: 'eu' (o sobrevivente), 'n<id>' (outro NPC) */
  function ameacas(S, n, w){
    const lista = [];
    if (!w.jogador.morto && w.jogador.ativo && !enganado(S, n) && rel(S, n) !== 'amiga') lista.push({chave:'eu', espiando:w.jogador.espiando, coberto:w.jogador.coberto, x:w.jogador.x, z:w.jogador.z, y:w.jogador.y, agachado:w.jogador.agachado, deitado:w.jogador.deitado, correndo:w.jogador.correndo, andando:w.jogador.andando});
    const drone = w.drone?.();
    if (drone?.ativo && !enganado(S, n) && rel(S, n) !== 'amiga') lista.push({chave:'drone', x:drone.x, z:drone.z, y:drone.y, drone:true, altura:drone.y, agachado:false, correndo:false, andando:true});
    for (const o of S.lista) if (o !== n && vivo(o) && !parado(o) && inimigos(S, n, o)) lista.push({chave:'n' + o.id, x:o.x, z:o.z, y:o.y || 0, agachado:o.agachado, correndo:o.correndo, andando:o.andando, npc:o});
    return lista;
  }
  const memoria = (n, chave) => { let p = n.percep.get(chave); if (!p) n.percep.set(chave, p = {v:0, inicio:null}); return p; };

  const alcanceDe = (n, noite) => (noite ? N.alcanceNoite : N.alcance) * (n.apurado ? N.apurado.alcance : 1);
  const aberturaDe = n => N.meiaAbertura * (n.apurado ? N.apurado.abertura : 1) * ((n.suspeita || 0) > 0 ? 1.12 : 1);

  /* entre perceber e reagir passa um instante: calmo demora mais; já em alerta, quase nada (números provisórios) */
  function atrasoDe(n, a, d){
    if (['combate', 'avancando', 'procurando', 'mirando', 'preparando', 'atacando'].includes(n.estado)) return .06;
    return (.24 + Math.random() * .22 + (a.deitado ? .45 : a.agachado ? .2 : 0) + (d > 14 ? .15 : 0) + (n.dormindo ? .8 : 0)) * (n.papel === 'chefe' || n.apurado ? .65 : 1);
  }
  /* quanto ele enxerga daquele alvo neste instante: 0 = nada. Devolve o ritmo da barra (por segundo) */
  function ritmoDeVisao(S, n, a, w){
    if (n.dormindo) return 0;
    /* o quanto de você aparece muda até onde ele enxerga: em pé, o alcance todo; abaixado, a metade; deitado, só de bem perto */
    const d = dist(n, a), todo = alcanceDe(n, w.noite), alcance = a.deitado ? Math.min(todo * .5, N.vistaDeitado ?? 4.2) : a.agachado ? todo * .5 : todo;
    if (d > alcance) return 0;
    const abre = Math.abs(angulo(rumoAte(n, a) - n.rumo)), colado = d < N.encostado && abre < 2.1;
    if (abre > aberturaDe(n) && !colado) return 0;
    /* a linha de visão custa caro com muita gente de pé: cada par é refeito poucas vezes por segundo */
    const p = memoria(n, a.chave);
    if (!(S.tempo - p.quando < .14)){ p.quando = S.tempo; p.livre = w.visao(n, a, alturaDoAlvo(a, 1.45)); }
    if (!p.livre) return 0;
    let r = d < 4 ? 4.8 : lerp(2.5, .38, preso((d - 4) / (alcance - 4), 0, 1));
    r *= a.correndo && a.andando ? 1.8 : a.andando ? 1 : .7;
    if (a.deitado) r *= .45; else if (a.agachado) r *= .75;
    if (a.espiando) r *= .45;                                                 /* só um pedaço à mostra */
    if (abre > .55 && !colado) r *= .55;                                      /* no canto do olho demora mais */
    if (w.noite) r *= .7;
    if (n.apurado) r *= N.apurado.ritmo;
    if ((n.suspeita || 0) > 0) r *= N.aguca;
    if (['procurando', 'avancando', 'investigando', 'abrigado', 'combate'].includes(n.estado)) r *= 2;   /* já está de olho */
    return r;
  }

  /* ---------------------------------------------------------------- aviso ao grupo */
  /* quem recebe: pelo rádio, os outros com rádio (e quem está do lado de um deles); no grito, quem está perto */
  function avisar(S, n, chave, onde, w, pedeReforco){
    const aliados = S.lista.filter(o => o !== n && vivo(o) && o.fac === n.fac);
    let quem;
    if (n.radio){
      const comRadio = aliados.filter(o => o.radio);
      quem = aliados.filter(o => o.radio || [n, ...comRadio].some(r => dist(r, o) < N.radioPerto));
      fala(S, n, pedeReforco ? '📻 Preciso de reforço!' : '📻 Tem alguém ali!', 2.2, 'radio');
    } else {
      quem = aliados.filter(o => dist(n, o) < N.grito);
      fala(S, n, pedeReforco ? 'SOCORRO! AQUI!' : 'EI! ALI!', 2.2, 'grito');
      w.barulho(n, N.barulhoDoGrito);                                        /* o grito também chama zumbis */
    }
    n.avisouEm = S.tempo; n.avisos++;
    for (const o of quem) S.recados.push({para:o.id, de:n.id, chave, onde:{x:onde.x, z:onde.z, y:onde.drone ? 0 : onde.y || 0}, quando:S.tempo + (n.radio ? N.atrasoRadio : .25 + dist(n, o) * .02), reforco:pedeReforco});
    evento(S, 'aviso', {n, quem:quem.map(o => o.id), radio:n.radio});
    return quem;
  }
  /* no chão ou com o pé preso: não sai dali por nada */
  const IMPEDIDO = ['preso', 'derrubado', 'levantando'];
  const OCUPADO = ['cobrando', 'combate', 'preparando', 'atacando', 'recuperando', 'mirando', 'arremessando', 'susto', 'fugindo', 'cambaleando', 'pulando', 'socorrendo', 'resgate', ...IMPEDIDO,
    'desviando', 'mandando_baixar', 'investida', 'surrando', 'saindo', 'bronca',           /* estes: mira-npc.js */
    'lancando', 'armando', 'recuando', 'executando'];                                      /* e estes: tatica-npc.js */
  function receber(S, n, r){
    if (!vivo(n) || parado(n) || n.estado === 'operando' || n.rendido) return;
    const p = memoria(n, r.chave); p.v = Math.max(p.v, .75); p.sabe = true;
    if (n.estado === 'manobra') return;                                  /* já está na formação: guarda a notícia e segue a ordem */
    if (OCUPADO.includes(n.estado)) return;
    n.alvo = r.chave; n.ultimo = {...r.onde, t:S.tempo};
    if (n.estado === 'abrigado') return;
    if (n.estado !== 'avancando'){ n.vaga = vagaDeCerco(S, n, r); muda(n, 'avancando'); if (!n.balao) fala(S, n, 'Indo!', 1.2); }
    else n.vaga = vagaDeCerco(S, n, r);
  }
  /* o cerco: um vai reto e os outros abrem para os lados do último lugar visto */
  const ABERTURAS = [0, 1.15, -1.15, 2.2, -2.2, 3.1];
  function vagaDeCerco(S, n, r){
    const grupo = S.lista.filter(o => vivo(o) && o.fac === n.fac && o.id !== r.de).sort((a, b) => a.id - b.id);
    const k = (grupo.indexOf(n) + 1) % ABERTURAS.length, quemViu = porId(S, r.de) || n;
    const base = rumoAte(r.onde, quemViu) + ABERTURAS[k];
    return {x:r.onde.x + Math.sin(base) * 3.6, z:r.onde.z + Math.cos(base) * 3.6, y:r.onde.y || 0, esperou:0};
  }

  /* ---------------------------------------------------------------- abrigo: um ponto de onde a ameaça não me vê */
  function acharAbrigo(n, ameaca, w){
    let melhor = null, nota = 1e9;
    for (let r = 2.5; r <= 14; r += 1.5) for (let a = 0; a < 6.28; a += .35){
      const q = {x:n.x + Math.sin(a) * r, z:n.z + Math.cos(a) * r};
      if (!w.livre(q.x, q.z) || w.visao(ameaca, q, .95)) continue;      /* .95 = a altura de quem está abaixado */
      const longe = dist(q, ameaca); if (longe < 3.5) continue;
      /* perto de mim, sem precisar passar do lado de quem me assustou */
      const v = r + Math.max(0, 8 - longe) * 1.4 + (Math.abs(angulo(a - rumoAte(n, ameaca))) < .8 ? 6 : 0);
      if (v < nota){ nota = v; melhor = q; }
    }
    if (melhor) return {...melhor, coberto:true};
    for (let a = 0; a < 3; a += .3) for (const s of [1, -1]){                   /* sem cobertura: só se afasta */
      const g = rumoAte(ameaca, n) + a * s, q = {x:n.x + Math.sin(g) * 7, z:n.z + Math.cos(g) * 7};
      if (w.livre(q.x, q.z)) return {...q, coberto:false};
    }
    return {x:n.x, z:n.z, coberto:false};
  }

  /* ---------------------------------------------------------------- detectou */
  function detectar(S, n, a, w, rapido){
    n.alvo = a.chave; n.ultimo = {x:a.x, z:a.z, y:a.drone ? 0 : a.y || 0, t:S.tempo}; n.semVer = 0;
    const relacao = a.chave === 'eu' ? rel(S, n) : 'hostil';
    if (relacao === 'desconfiada'){ muda(n, 'desconfiado'); n.paciencia = N.desconfia * (n.rancor ? .6 : 1); fala(S, n, n.rancor && typeof Carisma === 'object' && Carisma ? Carisma.falaDe(n, 'rancor') : 'Parado! Quem é você?', 2.4, 'voz'); return; }
    if (dist(n, a) < N.susto.distancia && rapido){ muda(n, 'susto', N.susto.dura); n.medo = true; fala(S, n, '!!', 1, 'voz'); evento(S, 'susto', {n}); return; }
    const temAliado = S.lista.some(o => o !== n && vivo(o) && o.fac === n.fac);
    if (a.npc && !n.balao && GENTE_DE[a.npc.fac]) fala(S, n, 'Gente ' + GENTE_DE[a.npc.fac] + '!', 1.8, 'voz');
    if (temAliado && S.tempo - n.avisouEm > 4){ muda(n, 'avisando', N.aviso); evento(S, 'avisando', {n}); }
    else muda(n, 'combate');
  }

  /* quando a facção desconfiada perde a paciência, ou quando é agredida */
  function virarHostil(S, fac, motivo){
    if (S.dono?.fac === fac || S.relacao[fac] === 'hostil') return;
    S.relacao[fac] = 'hostil'; evento(S, 'relacao', {fac, motivo});
  }

  /* ---------------------------------------------------------------- o disfarce */
  const REPARAM = ['rotina', 'folga', 'curioso', 'voltando', 'investigando', 'estranhando'];
  function desconfiarDoDisfarce(S, n, dt, w){
    if (!enganado(S, n) || n.liberado || w.jogador.morto || !REPARAM.includes(n.estado)){
      if (n.estado === 'estranhando') muda(n, 'voltando'); return;
    }
    const j = w.jogador, d = dist(n, j), abre = Math.abs(angulo(rumoAte(n, j) - n.rumo));
    const ve = d < N.vistaDoDisfarce && (abre < N.meiaAbertura || d < 2 || n.estado === 'estranhando' && abre < 2.2) && w.visao(n, j, (j.y || 0) + (j.agachado ? .95 : 1.45));
    /* de perto repara mais depressa; o chefe, que conhece cada um, mais ainda; abaixado ou de longe, menos */
    if (ve) n.reparo += dt * (d < 4 ? 1.6 : d > 9 ? .5 : 1) * (n.papel === 'chefe' ? 1.5 : 1) * (j.agachado ? .75 : 1) * (n.apurado ? N.apurado.disfarce : 1);
    else n.reparo = Math.max(0, n.reparo - dt * .8);
    if (n.estado !== 'estranhando'){
      if (n.reparo >= N.estranha){ muda(n, 'estranhando'); fala(S, n, w.temBrasao?.(n.fac) ? 'Ué… de que turma você é?' : 'Estranho… nunca te vi por aqui.', 2.6, 'voz'); }
      return;
    }
    if (n.reparo < .4){ muda(n, 'voltando'); return; }
    girar(n, rumoAte(n, j), 4, dt);
    if (d > 3.4 && d < N.vistaDoDisfarce) andar(S, n, j, N.andar * .55, dt, w, rumoAte(n, j));
    if (!n.meio && n.reparo > (N.estranha + N.reconhece) / 2){ n.meio = true; fala(S, n, 'Peraí… você não é dos nossos, é?', 2.4, 'voz'); }
    if (n.reparo >= N.reconhece && d < 8){
      /* um só cobra por vez */
      if (S.lista.some(o => o !== n && vivo(o) && o.estado === 'cobrando')) return;
      muda(n, 'cobrando'); fala(S, n, 'Parado! Mostra o seu brasão.', 3, 'voz'); evento(S, 'cobrar', {n});
    }
  }
  function descobriu(S, n, w, texto){
    (S.disfarceQuebrado ||= {})[n.fac] = true; n.meio = false;
    virarHostil(S, n.fac, 'disfarce'); for (const o of S.lista) if (o.fac === n.fac) o.relacao = null;
    n.estado = 'combate'; n.tempo = 0; fala(S, n, texto, 2.2, 'voz');
    n.alvo = 'eu'; n.ultimo = {x:w.jogador.x, z:w.jogador.z, y:w.jogador.y || 0, t:S.tempo}; n.semVer = 0; const p = memoria(n, 'eu'); p.v = 1; p.sabe = true;
    avisar(S, n, 'eu', w.jogador, w, false);
  }
  /* mostrar · atacar · e, na lábia (carisma.js): convenceu · duvidou (ainda dá uma chance) · enrolar (não colou) */
  function responderBrasao(S, n, qual, w, texto){
    if (!vivo(n) || n.estado !== 'cobrando') return;
    if (qual === 'mostrar' && w.temBrasao?.(n.fac) || qual === 'convenceu'){
      /* quem conferiu, e quem está junto, deixa de reparar */
      for (const o of S.lista) if (o.fac === n.fac && dist(o, n) < 16){ o.liberado = true; o.reparo = 0; if (o.estado === 'estranhando') muda(o, 'voltando'); }
      muda(n, 'voltando'); n.meio = false; fala(S, n, texto || 'Ah, é dos nossos. Foi mal, pode passar.', 2.6, 'voz');
    } else if (qual === 'duvidou'){ n.tempo = 0; fala(S, n, texto || 'Hm. Não colou. Fala direito.', 2.6, 'voz'); }
    else descobriu(S, n, w, qual === 'atacar' ? 'Arma na mão?! Pega!' : texto || 'Mentira! Essa roupa não é sua!');
  }
  /* uma conversa que acabou mal: quem está ali parte para cima, mas a facção inteira não muda.
     Dá para fugir (eles se acalmam depois de perder você de vista); matar um deles põe a facção contra você */
  function provocar(S, n, onde, descanso = 1.4){
    if (!vivo(n) || n.estado === 'morto') return;
    Object.assign(n, {relacao:'hostil', briga:true, passe:0, evento:false, emPapo:false, voltaAoEvento:false, reacaoE:null, gesto:null, alvo:'eu', ultimo:{x:onde.x, z:onde.z, y:onde.y || 0, t:S.tempo}, semVer:0});
    if (n.arma === 'nenhum') n.arma = 'faca_combate';
    const p = memoria(n, 'eu'); p.v = 1; p.sabe = true; muda(n, 'combate'); n.descanso = descanso;
  }
  const acalmouDaBriga = (S, n) => { if (n.briga){ n.briga = false; n.rancor = true; n.relacao = S.relacao[n.fac] === 'hostil' ? null : 'desconfiada'; } };

  /* ---------------------------------------------------------------- armadilhas */
  const conhecidas = (S, fac) => { let c = S.conhecidas.get(fac); if (!c) S.conhecidas.set(fac, c = new Set()); return c; };
  function armadilhaNoCaminho(S, n, para, w){
    const sabe = conhecidas(S, n.fac);
    if (!sabe.size) return null;
    for (const i of w.armadilhas?.() || []) if (sabe.has(i) && dist(n, i) < 1.5 && Math.abs(angulo(rumoAte(n, i) - para)) < .75) return i;
    return null;
  }
  /* andando com cuidado (desconfiado, procurando), às vezes ele vê a armadilha antes de pisar; correndo, não vê */
  function olharOChao(S, n, w){
    if (n.correndo || !['curioso', 'investigando', 'procurando', 'avancando', 'desconfiado'].includes(n.estado)) return;
    for (const i of w.armadilhas?.() || []){
      if (n.notadas.has(i) || dist(n, i) > 2.8 || Math.abs(angulo(rumoAte(n, i) - n.rumo)) > .9) continue;
      n.notadas.add(i);
      if (conhecidas(S, n.fac).has(i) || Math.random() >= (n.apurado ? N.apurado.armadilha : N.notaArmadilha)) continue;
      conhecidas(S, n.fac).add(i); fala(S, n, 'Cuidado! Armadilha aqui!', 2, 'voz');
    }
  }
  /* a isca: só os dois mais próximos de cada grupo vão ver o que está tocando */
  function ouvirIsca(S, n, w){
    if (!['rotina', 'folga', 'curioso', 'voltando'].includes(n.estado)) return;
    for (const isca of w.iscas?.() || []){
      const d = dist(n, isca); if (d > N.ouveIsca || n.iscaVista === isca) continue;
      const grupo = S.lista.filter(o => vivo(o) && !parado(o) && o.fac === n.fac && dist(o, isca) < N.ouveIsca);
      if (grupo.filter(o => dist(o, isca) < d).length >= N.vaoNaIsca) continue;
      n.iscaVista = isca; n.ouviu = {x:isca.x, z:isca.z, t:S.tempo, isca:true}; n.nivel = Math.max(n.nivel, .5); muda(n, 'investigando'); fala(S, n, !isca.item || isca.item.tipo === 'isca' ? 'Que barulho é esse? Um celular?' : 'Que barulho é esse?', 2);
      return;
    }
  }
  /* pisou numa armadilha (ou a lata estourou perto). Devolve true se caiu de vez. forca = 0..1, para a lata */
  function armadilha(S, n, item, tipo, A, forca = 1, w){
    if (!vivo(n)) return false;
    if (rel(S, n) === 'amiga' && !n.traidor){                              /* só a lata alcança um amigo: aí é agressão */
      for (const o of S.lista) if (o.fac === n.fac) o.relacao = null;
      virarHostil(S, n.fac, 'agressao');
    }
    conhecidas(S, n.fac).add(item);
    const familia = A.como || tipo;
    const dano = tipo === 'pregos' ? N.danoLata * forca : A.dano || 0;                 /* o fio só derruba */
    const antes = n.estado; if (IMPEDIDO.includes(antes)) n.estado = 'combate';
    const r = ferir(S, n, dano, 'perna', 'armadilha', w);
    if (r.matou) return true;
    n.equilibrio = 70; n.contraZumbi = null;
    if (familia === 'urso'){ n.travado = A.prende; muda(n, 'preso'); fala(S, n, A.grito || 'AAH! Meu pé!', 2, 'voz'); }
    else if (familia === 'fio'){ if (A.queda) muda(n, 'derrubado', A.queda); else if (IMPEDIDO.includes(antes)) n.estado = antes; fala(S, n, A.grito || 'Opa! Um fio!', 1.6, 'voz'); }
    else if (familia === 'tabua'){ if (IMPEDIDO.includes(antes)) n.estado = antes; n.lento = A.lento; fala(S, n, A.grito || 'Ai! Prego!', 1.6, 'voz'); }
    else { n.lento = 8; muda(n, 'derrubado', N.derrubadoPelaLata); }
    /* alguém pôs isso aqui: ele procura quem foi */
    const procuraJa = (familia === 'tabua' || familia === 'fio' && !A.queda) && !parado(n) && !OCUPADO.includes(n.estado);
    /* o grupo fica sabendo e vem procurar */
    if (!parado(n)){
      n.alvo = 'eu'; n.ultimo = {x:item.x, z:item.z, t:S.tempo}; memoria(n, 'eu').sabe = true;
      if (S.tempo - n.avisouEm > 3) avisar(S, n, 'eu', item, w, familia !== 'tabua');             /* um prego no pé não é caso de socorro */
      /* quem está preso ganha um companheiro para ajudar a soltar */
      if (familia === 'urso'){
        const ajuda = S.lista.filter(o => o !== n && vivo(o) && !parado(o) && !IMPEDIDO.includes(o.estado) && o.fac === n.fac && dist(o, n) < 24).sort((a, b) => dist(a, n) - dist(b, n))[0];
        if (ajuda){ ajuda.socorre = n.id; muda(ajuda, 'socorrendo'); fala(S, ajuda, 'Aguenta, vou te soltar!', 2.2, 'voz'); }
      }
    }
    if (procuraJa) retomar(S, n);
    return false;
  }
  /* depois de se soltar ou levantar, procura quem armou */
  const retomar = (S, n) => { n.busca = null; n.vaga = null; muda(n, n.ultimo ? 'procurando' : 'voltando'); };

  /* ---------------------------------------------------------------- o caminho de volta de quem saiu do forte
     Longe das comunidades não há cálculo de caminho. Quem sai vai deixando pontos por onde passou
     e volta por eles: se o corpo coube na ida, cabe na volta */
  const RASTRO = {folga:.3, passo:.6, perto:.55, atalho:14};
  /* o rastro só acaba do lado de dentro dos muros: assim a volta passa pelo mesmo portão da ida */
  const noForte = (n, p) => Math.abs(p.x - n.cerca.x) < n.cerca.meio - RASTRO.folga && Math.abs(p.z - n.cerca.z) < n.cerca.meio - RASTRO.folga;
  function marcarRastro(n){
    if (noForte(n, n)){ n.trilha = null; n.dentroEm = {x:n.x, z:n.z}; return; }
    /* "trilha" é o caminho de volta; "rastro", mais abaixo, é a última pista de quem ele persegue: nomes diferentes de propósito */
    if (!n.trilha) n.trilha = [n.dentroEm || {x:n.cerca.x, z:n.cerca.z}];
    const R = n.trilha;
    if (dist(n, R[R.length - 1]) < RASTRO.passo) return;
    /* passou de novo por um lugar: a volta que ele deu sai do rastro */
    for (let i = 0; i < R.length - 3; i++) if (dist(n, R[i]) < RASTRO.passo){ R.length = i + 1; return; }
    R.push({x:n.x, z:n.z});
  }
  /* o próximo ponto da volta, ou null quando o rastro não serve (ele não está voltando para casa) */
  function pontoDaVolta(n, meta, w){
    const R = n.trilha;
    if (!R || !noForte(n, meta)) return null;
    while (R.length > 1 && dist(n, R[R.length - 1]) < RASTRO.perto) R.pop();
    /* corta caminho: mira o ponto mais adiantado que dá para alcançar em linha reta, e esquece o resto */
    if (w.passaReto){
      let k = R.length - 1;
      while (k > 0 && R.length - k < RASTRO.atalho && w.passaReto(n, R[k - 1])) k--;
      R.length = k + 1;
    }
    return R[R.length - 1];
  }

  /* ---------------------------------------------------------------- andar até um ponto, desviando das paredes */
  /* travado: querendo andar e quase sem sair do lugar. Marca o ponto, para a próxima rota passar por outro lado */
  function vigiarTravado(S, n){
    const m = n.marca;
    if (!m){ n.marca = {x:n.x, z:n.z, y:n.y || 0, t:S.tempo, quis:0, amostras:0}; return; }
    m.quis += n.querVel || 0; m.amostras++;
    if (S.tempo - m.t < .75) return;
    const andou = Math.hypot(n.x - m.x, n.z - m.z) + Math.abs((n.y || 0) - m.y), queria = m.amostras ? m.quis / m.amostras : 0;
    if (queria > .45 && andou < Math.min(.28, queria * .22)){
      n.travou = (n.travou || 0) + 1; n.rota = null; n.rotaEm = 0;
      (n.evitar ||= []).push({x:n.x + Math.sin(n.rumo) * .4, z:n.z + Math.cos(n.rumo) * .4, ate:S.tempo + 9});
      if (n.evitar.length > 8) n.evitar.shift();
      /* três vezes seguidas: dá um passo para trás e para o lado antes de tentar de novo; na busca, escolhe outro ponto */
      if (n.travou >= 3){ n.recuo = {ate:S.tempo + .65, rumo:n.rumo + Math.PI + (Math.random() - .5) * 1.8}; n.busca = null; n.quer = {x:n.x, z:n.z}; n.travou = 1; }
    } else if (andou > .45) n.travou = 0;
    n.marca = {x:n.x, z:n.z, y:n.y || 0, t:S.tempo, quis:0, amostras:0};
  }
  /* quando seguir a rota em 3D (nav-npc.js): outro andar, alvo atrás de parede sem caminho conhecido, ou travado */
  function pontoDaRota(S, n, meta, w){
    if (!w.rota) return null;
    const outroAndar = Math.abs((meta.y || 0) - (n.y || 0)) > .75;
    let R = n.rota;
    if (R?.pontos[R.i]?.escada) return R.pontos[R.i];                    /* no meio da escada não se muda de ideia */
    if (R && (R.i >= R.pontos.length || Math.hypot(R.meta.x - meta.x, R.meta.z - meta.z) > 1.8 || Math.abs((R.meta.y || 0) - (meta.y || 0)) > .75 || S.tempo > R.ate)) R = n.rota = null;
    if (!R){
      if (S.tempo >= (n.verReto || 0)){ n.verReto = S.tempo + .35 + (n.id % 5) * .02; n.reto = !w.passaReto || w.passaReto(n, meta); }
      const precisa = outroAndar || n.travou > 0 || !n.reto && ((n.y || 0) > .5 || !w.guiar(n, meta));
      if (!precisa || S.tempo < (n.rotaEm || 0) || S.planoNoQuadro === S.tempo) return null;   /* um caminho novo por quadro, para o jogo não engasgar */
      S.planoNoQuadro = S.tempo;
      const achada = w.rota(n, meta, n.evitar);
      n.rotaEm = S.tempo + (achada ? .7 : 1.4) + Math.random() * .3;
      if (!achada) return null;
      R = n.rota = {pontos:achada.pontos, i:0, meta:{x:meta.x, z:meta.z, y:meta.y || 0}, ate:S.tempo + 6};
    }
    const perto = p => !p.escada && Math.hypot(p.x - n.x, p.z - n.z) < .24 && Math.abs((p.y || 0) - (n.y || 0)) < .6;
    while (R.i < R.pontos.length && perto(R.pontos[R.i])) R.i++;
    /* corta o canto quando o ponto seguinte já está à vista, no mesmo nível */
    const a = R.pontos[R.i], b = R.pontos[R.i + 1];
    if (a && b && !a.porta && !a.escada && !b.escada && Math.abs(b.y - (n.y || 0)) < .06 && Math.abs(a.y - (n.y || 0)) < .06 && w.passaReto?.(n, b)) R.i++;
    if (R.i >= R.pontos.length){ n.rota = null; return null; }
    return R.pontos[R.i];
  }
  function andar(S, n, meta, velocidade, dt, w, olhar){
    const d = dist(n, meta), outroAndar = !!w.rota && Math.abs((meta.y || 0) - (n.y || 0)) > .75;
    let rumo = olhar ?? null, quer = 0;
    if (d > .3 || outroAndar){
      let alvo = meta, parado = false;
      vigiarTravado(S, n);
      const recuando = n.recuo && S.tempo < n.recuo.ate;
      const passo = recuando ? null : pontoDaRota(S, n, meta, w);
      const volta = !passo && !recuando && n.cerca ? pontoDaVolta(n, meta, w) : null;
      const guia = volta || passo || recuando || (n.y || 0) > .5 ? null : w.guiar(n, meta);
      if (recuando) alvo = {x:n.x + Math.sin(n.recuo.rumo) * 1.5, z:n.z + Math.cos(n.recuo.rumo) * 1.5};
      else if (passo){ alvo = passo; if (passo.porta && Math.hypot(passo.x - n.x, passo.z - n.z) < 1.1) parado = !w.abrirPorta(passo.porta, n); }
      else if (volta) alvo = volta;
      if (guia){
        if (guia.pular){ n.salto = {de:{x:n.x, z:n.z}, ate:guia.pular.ate, sill:guia.pular.sill, volta:n.estado}; muda(n, 'pulando', 1.2); return d; }
        alvo = guia.alvo;
        if (guia.bater){ parado = !w.abrirPorta(guia.bater, n); }
      }
      let para = rumoAte(n, alvo);
      const perigo = armadilhaNoCaminho(S, n, para, w);
      if (perigo){ const lado = Math.sign(angulo(rumoAte(n, perigo) - para)) || n.id % 2 * 2 - 1; para = angulo(para - lado * 1.2); }
      const torto = Math.abs(angulo(para - n.rumo));
      quer = parado ? 0 : velocidade * (torto < .7 ? 1 : torto < 1.7 ? .45 : .12) * Math.min(1, d / .8 + .35);
      if (olhar === undefined || torto < 1.2) rumo = para;
    }
    if (rumo !== null) girar(n, rumo, 9.5, dt);
    n.querVel = quer;
    return d;
  }
  const girar = (n, rumo, giro, dt) => { n.rumo = angulo(n.rumo + preso(angulo(rumo - n.rumo), -giro * dt, giro * dt)); };

  /* ---------------------------------------------------------------- luta */
  const zumbiPerto = (n, w, raio) => { let melhor = null, menor = raio; for (const z of w.zumbis) if (w.zumbiVivo(z)){ const d = dist(n, z); if (d < menor && w.visao(n, z, 1.2)){ menor = d; melhor = z; } } return melhor; };
  const zumbiAFrente = (n, w) => { let melhor = null, menor = N.zumbiNaFrente; for (const z of w.zumbis) if (w.zumbiVivo(z)){ const d = dist(n, z); if (d < menor && Math.abs(angulo(rumoAte(n, z) - n.rumo)) < aberturaDe(n) && w.visao(n, z, 1.2)){ menor = d; melhor = z; } } return melhor; };
  function alvoAtual(S, n, w){
    if (n.contraZumbi && w.zumbiVivo(n.contraZumbi) && dist(n, n.contraZumbi) < N.zumbiLarga) return {chave:'z', x:n.contraZumbi.x, z:n.contraZumbi.z, zumbi:n.contraZumbi};
    return ameacas(S, n, w).find(a => a.chave === n.alvo) || null;
  }
  function bater(S, n, a, w){
    const d = dist(n, a); if (d > n.t.alcance + .34 || Math.abs(angulo(rumoAte(n, a) - n.rumo)) > .85 || !a.drone && Math.abs((a.y || 0) - (n.y || 0)) > 1.15) return;
    if (a.chave === 'eu') w.golpearJogador(n);
    else if (a.zumbi) w.golpearZumbi(n, a.zumbi);
    else if (a.npc){
      barulhoDeBriga(S, n, w);
      if (Math.random() < .25){ evento(S, 'bloqueou', {n:a.npc}); revidar(S, a.npc, n, w); return; }
      const zona_ = Math.random() < .12 ? 'cabeca' : 'tronco';
      evento(S, 'apanhou', {n:a.npc, de:n, zona:zona_});
      ferir(S, a.npc, n.t.dano, zona_, n, w); revidar(S, a.npc, n, w);
    }
    if (a.zumbi) barulhoDeBriga(S, n, w);
  }
  /* quem apanha de outro NPC se vira para ele (sem o susto: na disputa de território, ninguém foge no primeiro golpe) */
  function revidar(S, v, quem, w){
    if (!vivo(v)) return;
    if (v.estado === 'cliente'){ if (v.evento && !v.civil) defender(S, v, {npc:quem}, w); return; }
    const chave = 'n' + quem.id, p = memoria(v, chave); p.v = 1; p.sabe = true;
    if (IMPEDIDO.includes(v.estado) || parado(v) || ['susto', 'fugindo', 'cambaleando', 'pulando', 'operando', 'preparando', 'atacando', 'mirando'].includes(v.estado)) return;
    const atual = v.estado === 'combate' && S.lista.find(o => 'n' + o.id === v.alvo && vivo(o));
    if (atual && dist(v, atual) <= dist(v, quem) + .6) return;
    v.alvo = chave; v.ultimo = {x:quem.x, z:quem.z, y:quem.y || 0, t:S.tempo}; v.semVer = 0; v.contraZumbi = null;
    if (v.estado !== 'combate') muda(v, 'combate');
  }
  /* a briga é ouvida por quem está por perto, e também chama zumbi */
  function barulhoDeBriga(S, n, w){
    if (S.tempo - (n.fezBarulho ?? -99) < N.brigaRepete) return;
    n.fezBarulho = S.tempo; w.barulho(n, 9);
    for (const o of S.lista){
      if (!vivo(o) || parado(o) || o.fac === n.fac || o.civil || !['rotina', 'folga', 'curioso', 'voltando'].includes(o.estado) || dist(o, n) > N.brigaOuve) continue;
      if (o.cerca && (Math.abs(n.x - o.cerca.x) > o.cerca.meio || Math.abs(n.z - o.cerca.z) > o.cerca.meio)) continue;   /* vigia de forte não sai por causa disso */
      o.ouviu = {x:n.x, z:n.z, t:S.tempo}; o.nivel = Math.max(o.nivel, .55); muda(o, 'investigando'); if (!o.balao) fala(S, o, 'Tem briga ali!', 1.6, 'voz');
    }
  }
  /* quem está num evento (parado pedindo ajuda) para tudo para se defender, e volta quando o perigo passa */
  function defender(S, n, de, w){
    if (!vivo(n) || n.voltaAoEvento) return;
    n.voltaAoEvento = true; n.sossego = 0;
    if (n.arma === 'nenhum'){ n.arma = n.reserva; n.t.alcance = 1.3; n.t.dano = 14 * (n.fatorDano || 1); }
    if (de.zumbi) n.contraZumbi = de.zumbi;
    else { const chave = 'n' + de.npc.id, p = memoria(n, chave); p.v = 1; p.sabe = true; n.alvo = chave; n.ultimo = {x:de.npc.x, z:de.npc.z, y:de.npc.y || 0, t:S.tempo}; n.semVer = 0; }
    muda(n, 'combate'); fala(S, n, de.zumbi ? 'Zumbi! Me ajuda aqui!' : 'Estão atacando! Ajuda aqui!', 2.2, 'voz');
  }
  function perigoPerto(S, n, w){
    const gente = S.lista.filter(o => o !== n && vivo(o) && !parado(o) && inimigos(S, n, o) && dist(n, o) < N.defendeGente && w.visao(n, o, 1.3)).sort((a, b) => dist(a, n) - dist(b, n))[0];
    if (gente) return {npc:gente};
    const z = zumbiPerto(n, w, N.defendeZumbi);
    return z ? {zumbi:z} : null;
  }
  function atirar(S, n, a, w){
    n.municao--;
    const d = dist(n, a), chance = preso(.8 - d * .037 - (a.correndo && a.andando ? .25 : 0) - (a.agachado ? .12 : 0), .12, .75) * (n.bracoFerido ? N.ferida.bracoRuim : 1) * (n.fraco ? .8 : 1);
    const acertou = Math.random() < chance;
    evento(S, 'tiro', {n, alvo:a, acertou});
    w.barulho(n, N.ouveTiro);
    ouvir(S, n, N.ouveTiro, w, n.fac);
    if (!acertou) return;
    if (a.chave === 'eu') w.tiroNoJogador(n, N.danoTiro);
    else if (a.drone) w.tiroNoDrone?.(n, a);
    else if (a.zumbi) w.tiroNoZumbi(n, a.zumbi);
    else if (a.npc){ const zona = zonaDoTiro(); ferir(S, a.npc, N.danoTiro * 1.5 * (zona === 'cabeca' ? 2 : 1), zona, n, w, true); revidar(S, a.npc, n, w); }
  }
  function semMunicao(S, n){
    n.arma = n.reserva; n.t.alcance = 1.3; n.t.dano = 14 * (n.fatorDano || 1); fala(S, n, 'Acabou a munição!', 1.8, 'voz');
  }

  /* o barulho de um tiro (ou de alguma coisa alta): quem ouve vai ficar de olho naquele ponto */
  function ouvir(S, onde, raio, w, menosFac = null){
    for (const n of S.lista){
      if (!vivo(n) || parado(n) || n.fac === menosFac || dist(n, onde) > raio || OCUPADO.includes(n.estado)) continue;
      n.ouviu = {x:onde.x, z:onde.z, t:S.tempo}; n.nivel = Math.max(n.nivel, .6);
      if (n.estado === 'rotina' || n.estado === 'folga' || n.estado === 'curioso' || n.estado === 'voltando'){ muda(n, 'investigando'); fala(S, n, 'Que barulho foi esse?', 1.8); }
    }
  }

  /* ---------------------------------------------------------------- ferido no chão e o socorro */
  const sorteiaDe = l => l[Math.floor(Math.random() * l.length)];
  const GRITOS = {
    perna:['Minha perna!', 'Não consigo levantar!', 'Pegaram a minha perna!'],
    tronco:['Tô sangrando muito…', 'Alguém… me ajuda…', 'Não… consigo respirar…'],
    braco:['Meu braço! Tô fora!', 'Socorro aqui!'],
    esperando:['Anda logo!', 'Não me deixa aqui!', 'Tô aqui!'],
    puxado:['Aaai! Devagar!', 'Não solta!', 'Isso, me tira daqui!'],
  };
  const zonaDoTiro = () => { const r = Math.random(); return r < .6 ? 'tronco' : r < .82 ? 'perna' : r < .96 ? 'braco' : 'cabeca'; };
  /* de onde veio o tiro: é de lá que o socorro precisa esconder o ferido */
  const ondeEsta = (quem, w) => quem === 'eu' ? w?.jogador ? {x:w.jogador.x, z:w.jogador.z} : null : quem && typeof quem === 'object' ? {x:quem.x, z:quem.z} : null;

  function morrer(S, n, quem){
    largar(S, n);
    n.vida = 0; n.estado = 'morto'; n.tempo = 0; n.sombra.vida = 0; n.sombra.morto = true; n.balao = null; n.voltaAoEvento = false; n.puxado = null; n.tratando = false;
    evento(S, 'morreu', {n, quem});
    /* quem derrubou: serve para os fortes e a guerra saberem se foi obra sua */
    n.mortoPor = quem === 'eu' || quem === 'armadilha' || quem?.daComunidade ? 'eu' : quem === 'zumbi' ? 'zumbi' : 'npc';
  }
  /* o que um tiro faz com quem continua de pé, conforme a parte atingida. null = só o tranco normal */
  function efeitoDoTiro(S, n, zona, dano, quem, w, protegido){
    const F = N.ferida;
    const cambaleia = () => { if (IMPEDIDO.includes(n.estado)) return null; largar(S, n); muda(n, 'cambaleando', .68); return 'cambaleou'; };
    if (zona === 'cabeca'){ cairFerido(S, n, 'cabeca', quem, w); return 'caiu'; }               /* o capacete segurou: apaga */
    if (zona === 'perna'){
      if (protegido && n.vida > F.grave) return cambaleia();
      cairFerido(S, n, 'perna', quem, w); return 'caiu';
    }
    if (zona === 'braco'){
      n.bracoFerido = true;
      if (n.vida <= F.grave){ cairFerido(S, n, 'braco', quem, w); return 'caiu'; }
      return cambaleia();
    }
    if (n.vida <= F.grave || dano >= F.forte){ cairFerido(S, n, 'tronco', quem, w); return 'caiu'; }
    if (protegido) return cambaleia();
    tombar(S, n); return 'tombo';
  }
  /* o impacto derruba, mas ele se levanta sozinho */
  function tombar(S, n){
    largar(S, n); n.queda = true; muda(n, 'derrubado', N.ferida.tombo); fala(S, n, sorteiaDe(['Argh!', 'Ugh!', 'Me acertaram!']), 1.2, 'voz');
    evento(S, 'caiu', {n, zona:'tombo'});
  }
  function cairFerido(S, n, zona, quem, w){
    const de = ondeEsta(quem, w), F = N.ferida;
    largar(S, n);
    Object.assign(n, {estado:'caido', tempo:0, dura:0, ferimento:zona, derrubadoPor:quem, feridoDe:de, queda:true, vida:F.vidaCaido,
      sangra:F.sangra[zona] * (.85 + Math.random() * .3), resgatador:null, puxado:null, tratando:false, curado:0, esperaResgate:N.resgate.espera, gemeEm:1.6,
      voltaAoEvento:false, reacaoE:null, gesto:null, ordem:null, emPapo:false, vel:0, querVel:0, agachado:false, correndo:false, andando:false, contraZumbi:null, balao:null});
    n.sombra.vida = n.vida;
    evento(S, 'caiu', {n, zona, quem});
    /* o grupo fica sabendo de onde veio */
    const chave = quem === 'eu' ? 'eu' : quem?.id ? 'n' + quem.id : null;
    if (chave && de && w) avisar(S, n, chave, de, w, true);
    n.balao = null; if (zona !== 'cabeca') fala(S, n, sorteiaDe(GRITOS[zona]), 2.4, 'voz');
  }
  function passoDoCaido(S, n, dt){
    if (!n.tratando) n.sangra -= dt;                          /* o curativo segura o sangramento */
    if (n.sangra <= 0){ n.sangrou = true; morrer(S, n, n.derrubadoPor); return; }
    if (n.ferimento !== 'cabeca' && !n.tratando && !n.balao && (n.gemeEm -= dt) <= 0){
      n.gemeEm = 3.5 + Math.random() * 3;
      fala(S, n, sorteiaDe(GRITOS[n.puxado ? 'puxado' : n.resgatador ? 'esperando' : n.ferimento]), 2.2, 'voz');
    }
  }
  /* solta o ferido que ele estava socorrendo */
  function largar(S, m){
    const r = m.resgate; if (!r) return; m.resgate = null;
    const c = porId(S, r.id);
    if (c && c.resgatador === m.id){ c.resgatador = null; c.puxado = null; c.tratando = false; c.esperaResgate = N.resgate.espera; }
  }
  /* inimigo (gente ou zumbi) em cima de um ponto: ali não dá para socorrer */
  function ameacaPerto(S, n, w, raio){
    for (const o of S.lista) if (o !== n && vivo(o) && !parado(o) && !IMPEDIDO.includes(o.estado) && inimigos(S, n, o) && dist(n, o) < raio) return {chave:'n' + o.id, x:o.x, z:o.z};
    const j = w.jogador;
    if (!j.morto && j.ativo && !enganado(S, n) && rel(S, n) === 'hostil' && dist(n, j) < raio) return {chave:'eu', x:j.x, z:j.z};
    for (const z of w.zumbis) if (w.zumbiVivo(z) && dist(n, z) < raio) return {chave:'z', x:z.x, z:z.z, zumbi:z};
    return null;
  }
  const PODE_SOCORRER = ['rotina', 'folga', 'curioso', 'voltando', 'investigando', 'avancando', 'procurando', 'combate', 'abrigado', 'avisando', 'recuperando'];
  /* de pouco em pouco: cada ferido sem socorro chama o aliado mais perto que puder ir */
  function chamarResgate(S, dt, w){
    if ((S.olhaFeridos = (S.olhaFeridos || 0) - dt) > 0) return;
    S.olhaFeridos = .25;
    for (const o of S.lista) if (o.resgate && o.estado !== 'resgate') largar(S, o);
    for (const c of S.lista){
      if (c.estado !== 'caido') continue;
      const atual = c.resgatador && porId(S, c.resgatador);
      if (atual && atual.estado === 'resgate' && atual.resgate?.id === c.id) continue;
      if (c.resgatador){ c.resgatador = null; c.puxado = null; c.tratando = false; }
      if ((c.esperaResgate -= .4) > 0 || ameacaPerto(S, c, w, N.resgate.perigo)) continue;
      const m = S.lista.filter(o => o !== c && vivo(o) && !parado(o) && o.fac === c.fac && !o.civil && !o.rendido && !o.evento && !o.resgate && !o.contraZumbi
          && PODE_SOCORRER.includes(o.estado) && o.vida >= N.resgate.vidaMinima && dist(o, c) < N.resgate.alcance && !ameacaPerto(S, o, w, N.resgate.perigo))
        .sort((a, b) => dist(a, c) - dist(b, c))[0];
      if (!m) continue;
      m.vaga = null; muda(m, 'resgate'); if (m.estado !== 'resgate') continue;
      m.resgate = {id:c.id, fase:'ir', t:0}; c.resgatador = m.id; m.balao = null;
      fala(S, m, sorteiaDe(['Aguenta! Vou te buscar!', 'Tô indo! Não se mexe!', 'Homem no chão! Vou buscar!']), 2.4, 'voz');
      const cobre = S.lista.find(o => o !== m && o !== c && vivo(o) && !parado(o) && o.fac === c.fac && !o.balao && ['combate', 'avancando', 'mirando'].includes(o.estado) && dist(o, c) < 16);
      if (cobre) fala(S, cobre, sorteiaDe(['Eu te cubro!', 'Vai que eu seguro!']), 2, 'voz');
      evento(S, 'resgate', {n:m, ferido:c});
    }
  }
  /* o ponto para onde arrastar: em linha livre, longe de quem atirou e, de preferência, fora da vista */
  function lugarSeguro(c, m, w, ameaca){
    let melhor = null, nota = -1e9;
    const base = ameaca ? rumoAte(ameaca, c) : m.rumo + Math.PI;
    for (let a = 0; a < 6.28; a += .3) for (const r of [5, 7, 9, 11]){
      const g = base + a, q = {x:c.x + Math.sin(g) * r, z:c.z + Math.cos(g) * r};
      if (!w.livre(q.x, q.z) || w.passaReto && !w.passaReto(c, q)) continue;
      let v = -r * .6 + Math.cos(a) * 3;
      if (ameaca){
        if (dist(ameaca, q) < 4) continue;
        v += (w.visao(ameaca, q, .5) ? 0 : 22) + (dist(ameaca, q) - dist(ameaca, c)) * 1.5;
      }
      if (v > nota){ nota = v; melhor = q; }
    }
    return melhor;
  }
  /* ir até o ferido, arrastar pelos ombros andando de costas e fazer o curativo */
  function passoDoSocorro(S, m, dt, w){
    const R = m.resgate, c = R && porId(S, R.id);
    if (!c || c.estado !== 'caido' || c.resgatador !== m.id){ largar(S, m); retomar(S, m); return; }
    R.t += dt;
    const perigo = ameacaPerto(S, m, w, N.resgate.perigo);
    if (perigo){
      largar(S, m); m.alvo = perigo.chave; m.ultimo = {x:perigo.x, z:perigo.z, t:S.tempo}; m.semVer = 0; if (perigo.zumbi) m.contraZumbi = perigo.zumbi;
      else { const p = memoria(m, perigo.chave); p.v = 1; p.sabe = true; }
      muda(m, 'combate'); fala(S, m, 'Contato! Já volto!', 1.8, 'voz'); return;
    }
    const eixo = c.eixo || {x:0, z:1};                            /* da bacia para a cabeça (a cena informa) */
    if (R.fase === 'ir'){
      const pega = {x:c.x + eixo.x * .8, z:c.z + eixo.z * .8}, meta = w.livre(pega.x, pega.z) ? pega : c;
      const d = andar(S, m, meta, N.correr * .85, dt, w);
      if (d < .4 || dist(m, c) < 1.05){
        const ameaca = c.feridoDe || m.ultimo || null;
        R.destino = lugarSeguro(c, m, w, ameaca); R.t = 0; m.vel = 0;
        if (R.destino){ R.fase = 'arrastar'; R.pego = 0; R.melhor = dist(m, R.destino); R.parado = 0; fala(S, m, sorteiaDe(['Te peguei! Vem comigo!', 'Segura firme!']), 2, 'voz'); }
        else R.fase = 'curar';                                    /* sem para onde levar: trata ali mesmo */
      } else if (R.t > 14){ largar(S, m); retomar(S, m); }
    } else if (R.fase === 'arrastar'){
      const d = dist(m, R.destino);
      girar(m, rumoAte(R.destino, m), 7, dt);                      /* de costas para o destino, de frente para o ferido */
      R.pego = Math.min(1, R.pego + dt / .6);
      m.vel = 0;
      if (R.pego >= 1 && d > .25){
        const anda = Math.min(d, N.resgate.arrasta * dt);
        m.x += (R.destino.x - m.x) / d * anda; m.z += (R.destino.z - m.z) / d * anda; R.passos = (R.passos || 0) + anda;
      }
      c.puxado = {x:m.x + Math.sin(m.rumo) * N.resgate.pegada, z:m.z + Math.cos(m.rumo) * N.resgate.pegada, rumo:m.rumo, k:R.pego};
      if (!w.comCorpo){ c.x = c.puxado.x + Math.sin(m.rumo) * .3; c.z = c.puxado.z + Math.cos(m.rumo) * .3; }     /* sem a cena, o ferido segue as mãos */
      if (d < R.melhor - .15){ R.melhor = d; R.parado = 0; } else if (R.pego >= 1) R.parado += dt;
      if (d <= .3 || R.parado > N.resgate.semAvancar || R.t > N.resgate.maximo){ R.fase = 'curar'; R.t = 0; c.puxado = null; fala(S, m, 'Aqui tá bom. Deixa eu ver isso.', 2.2, 'voz'); }
    } else {
      c.puxado = null;
      /* ajoelha ao lado, na altura do peito */
      const lado = (m.x - c.x) * eixo.z - (m.z - c.z) * eixo.x >= 0 ? 1 : -1;
      const meta = {x:c.x + eixo.z * .62 * lado, z:c.z - eixo.x * .62 * lado};
      R.chegou = R.chegou || dist(m, meta) < .35 || R.t > 2.5;
      if (!R.chegou) andar(S, m, w.livre(meta.x, meta.z) ? meta : c, N.andar, dt, w);
      else {
        m.vel = 0; girar(m, rumoAte(m, c), 7, dt);
        if (dist(m, c) < 1.9){
          c.tratando = true; c.curado += dt / N.ferida.trata[c.ferimento];
          if (c.curado >= 1) tratar(S, m, c);
        } else { R.chegou = false; R.t = 0; }
      }
    }
  }
  /* o curativo terminou: ele se levanta, ainda machucado */
  function tratar(S, m, c){
    const F = N.ferida, onde = c.ferimento;
    largar(S, m);
    c.tratando = false; c.vida = F.volta[onde]; c.sombra.vida = c.vida; c.equilibrio = c.equilibrioMax || 70;
    if (onde === 'perna') c.lento = F.manco;
    if (onde === 'braco') c.bracoFerido = true;
    Object.assign(c, {estado:'levantando', tempo:0, dura:1.5, queda:true, tratado:onde, ferimento:null, derrubadoPor:null, alvo:m.alvo, ultimo:m.ultimo ? {...m.ultimo} : c.ultimo});
    fala(S, c, onde === 'perna' ? 'Valeu. Vou mancando, mas vou.' : onde === 'cabeca' ? 'Ahn… o que houve?' : 'Valeu… dá para continuar.', 2.4, 'voz');
    evento(S, 'curou', {n:m, ferido:c});
    retomar(S, m);
  }

  /* ---------------------------------------------------------------- levar dano */
  function ferir(S, n, dano, zona, quem, w, tiro = false){
    if (!vivo(n)) return {matou:false, cambaleou:false};
    if (n.dormindo && (quem === 'eu' || quem?.npc)) dano *= 2;
    const protege = n.protecao?.[zona] ?? 1;
    if (protege < 1){ dano *= protege; if (quem === 'eu') evento(S, 'protegido', {n, zona}); }
    n.vida -= dano; n.pisca = .12; n.sombra.vida = n.vida;
    if (tiro) n.baque = {zona, de:ondeEsta(quem, w), t:S.tempo, dano};          /* a cena usa para o tranco do corpo */
    if (n.estado === 'caido'){
      n.sangra -= dano * .4;
      if (n.vida <= 0){ morrer(S, n, quem); return {matou:true, cambaleou:false}; }
      return {matou:false, cambaleou:false, noChao:true};
    }
    /* quem está parado num evento não cai ferido: segue as regras do evento */
    const podeCair = tiro && !parado(n);
    if (n.vida <= 0){
      /* um tiro que não é na cabeça nem passa muito do limite derruba em vez de matar */
      if (podeCair && zona !== 'cabeca' && -n.vida <= N.ferida.sobra){ cairFerido(S, n, zona, quem, w); return {matou:false, cambaleou:false, caiu:zona}; }
      morrer(S, n, quem);
      return {matou:true, cambaleou:false};
    }
    if (podeCair){ const efeito = efeitoDoTiro(S, n, zona, dano, quem, w, protege < 1); if (efeito) return {matou:false, cambaleou:efeito === 'cambaleou', caiu:efeito === 'caiu' ? zona : null, tombo:efeito === 'tombo'}; }
    if (IMPEDIDO.includes(n.estado) || parado(n) && (quem === 'zumbi' || quem?.npc)) return {matou:false, cambaleou:false};
    n.equilibrio -= dano * 1.6 + (zona === 'cabeca' ? 25 : 0);
    if (n.equilibrio <= 0){ n.equilibrio = n.equilibrioMax || 70; muda(n, 'cambaleando', .68); return {matou:false, cambaleou:true}; }
    return {matou:false, cambaleou:false};
  }
  /* o fôlego do NPC. Zerou: as pernas falham, ele desaba solto (ragdoll) e levanta depressa. Devolve true se desabou */
  function cansar(S, n, quanto){
    const F = N.folego;
    if (!vivo(n) || parado(n)) return false;
    n.folego = Math.max(0, (n.folego ?? F.max) - quanto); n.semEsforco = 0;
    if (n.folego > 0 || S.tempo < (n.cansouAte || 0) || IMPEDIDO.includes(n.estado) || ['pulando', 'operando', 'surrando', 'saindo', 'entregue'].includes(n.estado)) return false;
    largar(S, n);
    n.folego = F.depois; n.cansouAte = S.tempo + F.pausa; n.queda = true; n.cansou = true; n.desvio = null; n.cobranca = null;
    muda(n, 'derrubado', F.caido); n.balao = null; fala(S, n, sorteiaDe(['Ufa… perdi o ar!', 'Ai… minhas pernas!', 'Peraí… não aguento!']), 1.5, 'voz');
    evento(S, 'caiu', {n, zona:'tombo'});
    return true;
  }
  /* agora ele sabe onde você está */
  function saber(S, n, onde){
    n.alvo = 'eu'; n.ultimo = {x:onde.x, z:onde.z, y:onde.y || 0, t:S.tempo}; n.semVer = 0;
    const p = memoria(n, 'eu'); p.v = 1; p.sabe = true;
  }

  /* reação a quem atacou: se não sabia dele, é o caso "de perto e de repente" */
  function reagirA(S, n, chave, onde, w, zumbi = null){
    if (!vivo(n) || n.estado === 'caido') return;
    if (zumbi){ n.contraZumbi = zumbi; if (!OCUPADO.includes(n.estado)) muda(n, 'combate'); return; }
    if (IMPEDIDO.includes(n.estado)){ n.alvo = chave; n.ultimo = {x:onde.x, z:onde.z, y:onde.y || 0, t:S.tempo}; memoria(n, chave).sabe = true; return; }
    const p = memoria(n, chave), sabia = p.v >= 1 || p.sabe || ['combate', 'preparando', 'atacando', 'recuperando', 'mirando'].includes(n.estado);
    p.v = 1; p.sabe = true; n.alvo = chave; n.ultimo = {x:onde.x, z:onde.z, y:onde.y || 0, t:S.tempo}; n.semVer = 0;
    if (!sabia && dist(n, onde) < N.susto.distancia && n.estado !== 'cambaleando'){ muda(n, 'susto', N.susto.dura * .6); n.medo = true; fala(S, n, '!!', 1, 'voz'); evento(S, 'susto', {n}); }
    else if (!OCUPADO.includes(n.estado)) muda(n, 'combate');
  }
  /* golpe ou tiro do sobrevivente. parte = nome da peça do corpo. golpe = {dano, forte, tiro} */
  function acertar(S, n, parte, golpe, w){
    if (!vivo(n)) return null;
    const zona = parte === 'cabeca' ? 'cabeca' : /^(coxa|canela|pe)/.test(parte) ? 'perna' : /^(braco|antebraco|mao)/.test(parte) ? 'braco' : 'tronco';
    let dano = golpe.dano * (golpe.forca ?? 1) * (zona === 'cabeca' ? 2 : zona === 'tronco' ? 1 : .55);
    const pancada = dano;                                      /* a força do golpe cansa por inteiro, mesmo tirando menos vida */
    if (!golpe.tiro) dano *= N.couro;
    /* o capacete reforçado segura o primeiro tiro na cabeça */
    if (golpe.tiro) dano = zona === 'cabeca' ? ((n.protecao?.cabeca ?? 1) < 1 ? 130 : 999) : Math.max(golpe.dano, 34);
    n.voltaAoEvento = false;                                                                  /* se foi você que bateu, o evento acabou */
    if (S.disfarce === n.fac) (S.disfarceQuebrado ||= {})[n.fac] = true;                      /* quem apanha descobre o disfarce */
    if (!n.traidor && !n.briga){                                          /* defender-se de traidor, ou de quem partiu para cima por causa da conversa, não conta */
      for (const o of S.lista) if (o.fac === n.fac && !o.traidor && !o.briga) o.relacao = null;
      if (S.relacao[n.fac] !== 'hostil') virarHostil(S, n.fac, 'agressao');
    }
    const r = ferir(S, n, dano, zona, 'eu', w, !!golpe.tiro);
    if (r.matou && n.briga) virarHostil(S, n.fac, 'agressao');            /* mas matar um deles a facção não perdoa */
    if (!r.matou && n.estado !== 'caido' && daSuaComunidade(S, n)) fala(S, n, 'Ei! Sou eu, chefe!', 2, 'voz');
    else if (!r.matou) reagirA(S, n, 'eu', w.jogador, w);
    if (!golpe.tiro && !r.matou && !r.caiu && cansar(S, n, pancada * N.folego.apanha)) r.cambaleou = false;
    return {zona,dano:Math.round(dano), matou:r.matou, derrubou:false, cambaleou:r.cambaleou, membro:null, caiu:r.caiu || null, tombo:!!r.tombo, noChao:!!r.noChao};
  }
  /* um zumbi mordeu ou arranhou um NPC */
  function atacadoPorZumbi(S, idSombra, z, w){
    const n = S.lista.find(o => o.sombra.remoto === idSombra); if (!n || !vivo(n)) return false;
    if (dist(n, z) > z.t.alcance + .34 || !w.visao(z, n, 1.2)) return false;
    const r = ferir(S, n, z.t.dano * .8, 'tronco', 'zumbi', w);
    if (!r.matou && n.estado === 'cliente' && n.evento && !n.civil) defender(S, n, {zumbi:z}, w);
    else if (!r.matou && !parado(n)) reagirA(S, n, null, z, w, z);
    return true;
  }

  /* ---------------------------------------------------------------- o corpo sem roupa, o reforço e o drone */
  const PODE_REPARAR = ['rotina', 'folga', 'curioso', 'investigando', 'voltando', 'procurando', 'avancando', 'desconfiado', 'estranhando'];
  function olharOsCorpos(S, n, dt, w){
    if (!PODE_REPARAR.includes(n.estado) || n.contraZumbi) return;
    const calmo = ['rotina', 'curioso', 'voltando'].includes(n.estado);
    const corpo = S.lista.find(o => {
      if (vivo(o) || o.fac !== n.fac || o.civil) return false;
      if (o.despido ? o.achado : o.visto || !calmo || o.tempo > N.baixaFresca) return false;
      const d = dist(n, o), abre = Math.abs(angulo(rumoAte(n, o) - n.rumo));
      return d < N.vistaDoCorpo * (n.apurado ? N.apurado.alcance : 1) && (abre < aberturaDe(n) || d < 2) && w.visao(n, o, .3);
    });
    if (!corpo){ n.notando = 0; return; }
    n.notando = (n.notando || 0) + dt;
    if (n.notando >= N.notaCorpo){ n.notando = 0; if (corpo.despido) acharCorpo(S, n, corpo, w); else acharBaixa(S, n, corpo, w); }
  }
  /* um dos seus caído (com a roupa): avisa quem está perto e todos vasculham em volta, em alerta */
  function acharBaixa(S, n, corpo, w){
    corpo.visto = true;
    fala(S, n, 'Pegaram um dos nossos!', 2.4, 'grito'); w.barulho(n, N.barulhoDoGrito);
    for (const o of [n, ...S.lista.filter(o => o !== n && vivo(o) && !parado(o) && o.fac === n.fac && ['rotina', 'curioso', 'voltando'].includes(o.estado) && dist(o, n) < N.grito)]){
      o.ultimo = {x:corpo.x, z:corpo.z, y:corpo.y || 0, t:S.tempo}; o.alvo = null; o.busca = null; suspeitar(o, 60); muda(o, 'procurando');
    }
  }
  function acharCorpo(S, n, corpo, w){
    corpo.achado = true;
    const onde = {x:corpo.x, z:corpo.z, y:corpo.y || 0}, aliados = S.lista.filter(o => o !== n && vivo(o) && !parado(o) && o.fac === n.fac);
    /* chama quem tem rádio: ele mesmo ou um do lado, que ouve o grito */
    /* na sua comunidade, a sua regra pode proibir pedir reforço */
    const proibido = daSuaComunidade(S, n) && !S.dono.regras.reforco;
    const quem = proibido ? null : n.radio ? n : aliados.filter(o => o.radio && dist(o, n) < N.grito).sort((a, b) => dist(a, n) - dist(b, n))[0] || null;
    if (quem === n) fala(S, n, '📻 Achei um dos nossos sem a roupa! Manda reforço!', N.chamada, 'radio');
    else { fala(S, n, 'ACHARAM UM DOS NOSSOS! LEVARAM A ROUPA!', 2.6, 'grito'); w.barulho(n, N.barulhoDoGrito); }
    if (quem){
      quem.chamada = {t:N.chamada + (quem === n ? 0 : 1.2), onde, falou:quem === n};
      evento(S, 'chamando', {n:quem});
    } else if (!proibido) evento(S, 'semRadio', {n});
    /* quem está perto vem ver; quem achou vai até o corpo e procura em volta */
    for (const o of aliados) if (dist(o, n) < N.grito || o.radio && n.radio) S.recados.push({para:o.id, de:n.id, chave:'eu', onde, quando:S.tempo + 1.2, reforco:false});
    n.alvo = 'eu'; n.ultimo = {...onde, t:S.tempo}; n.vaga = null; n.busca = null; muda(n, 'avancando');
  }
  /* a chamada leva uns segundos: se quem fala cair antes de terminar, ninguém vem */
  function passoDaChamada(S, n, dt){
    const c = n.chamada; if (!c || n.estado === 'cambaleando' || IMPEDIDO.includes(n.estado)) return;
    c.t -= dt;
    if (!c.falou && c.t <= N.chamada){ c.falou = true; fala(S, n, '📻 Acharam um dos nossos sem a roupa! Manda reforço!', N.chamada, 'radio'); }
    if (c.t > 0) return;
    n.chamada = null;
    if (S.reforcos.some(r => r.fac === n.fac)){ fala(S, n, '📻 Entendido, já estão a caminho.', 2.2, 'radio'); return; }
    S.reforcos.push({fac:n.fac, onde:c.onde, quando:S.tempo + N.reforco});
    evento(S, 'reforcoPedido', {n, fac:n.fac});
  }
  /* a patrulha que chega: todos com rádio e com o olhar apurado, indo direto para onde está o corpo */
  function patrulha(S, fac, pontos, onde, armas = 'padrao', briga = null){
    const grupo = ++S.grupo;
    return pontos.map((q, i) => {
      const n = novo(S, {fac, papel:PAPEIS[i % 3], x:q.x, z:q.z, rumo:rumoAte(q, onde), armas, radio:'todos', grupo});
      n.apurado = true; n.relacao = S.relacao[fac] === 'amiga' ? 'desconfiada' : 'hostil';
      n.posto = {x:onde.x, z:onde.z, rumo:n.rumo}; n.ultimo = {x:onde.x, z:onde.z, t:S.tempo}; n.alvo = 'eu';
      const a = i * 2.1; n.vaga = {x:onde.x + Math.sin(a) * 2.4, z:onde.z + Math.cos(a) * 2.4, esperou:0};
      /* reforço de uma briga: chega valendo a relação normal da facção, atrás de quem estava ganhando */
      if (briga){ n.relacao = null; n.alvo = briga.rival; if (briga.rival !== 'eu'){ const p = memoria(n, briga.rival); p.v = .8; p.sabe = true; } }
      muda(n, 'avancando');
      return n;
    });
  }
  function soltarDrone(S, fac, de, onde, operador){
    if (!COM_DRONE.includes(fac) && !operador?.temDrone || S.dono?.fac === fac && !S.dono.regras.drone || !operador || !vivo(operador) || operador.fac !== fac || operador.operandoDroneId) return null;
    const d = {id:++S.prox, fac, operadorId:operador.id, x:de.x, z:de.z, y:1.5, centro:{x:onde.x, z:onde.z}, giro:0, abre:2, sentido:1, bateria:N.drone.bateria, vendo:0, viu:false, avisouEm:-99, rumo:0};
    operador.operandoDroneId = d.id;
    operador.vel = 0;
    operador.rumo = rumoAte(operador, onde);
    muda(operador, 'operando');
    S.drones.push(d); return d;
  }
  function encerrarOperacao(S, d){
    const operador = porId(S, d.operadorId);
    if (operador?.operandoDroneId === d.id){
      operador.operandoDroneId = null;
      if (operador.estado === 'operando') muda(operador, 'procurando');
    }
  }
  /* quando eles sobem o drone (pedido do usuário: não estavam usando): o grupo perdeu o alvo de vista, ou foi conferir um
     barulho, e há um batedor com drone sem ninguém em cima dele. Um drone por facção de cada vez. PROVISÓRIO */
  function decidirDrones(S, dt, w){
    if ((S.olhaDrone = (S.olhaDrone || 0) - dt) > 0) return;
    S.olhaDrone = .4;
    for (const n of S.lista){
      if (!vivo(n) || !n.temDrone || n.civil || n.rendido || parado(n) || S.tempo < (n.droneDe || 0)) continue;
      if (!['procurando', 'avancando', 'abrigado', 'investigando', 'combate'].includes(n.estado)){ n.semAlvoT = 0; continue; }
      if (S.drones.some(d => d.fac === n.fac)) continue;
      const onde = n.alvo === 'eu' && rel(S, n) !== 'hostil' ? null : n.ultimo || n.ouviu;
      if (!onde) continue;
      const alguemVe = S.lista.some(o => vivo(o) && o.fac === n.fac && o.viuAgora && dist(o, n) < 22);
      n.semAlvoT = alguemVe ? 0 : (n.semAlvoT || 0) + .4;
      if (n.semAlvoT < N.drone.semAlvo || n.estado === 'combate' && dist(n, onde) < 9) continue;
      if (S.lista.some(o => o !== n && vivo(o) && !parado(o) && inimigos(S, n, o) && dist(n, o) < 6) || n.alvo === 'eu' && !w.jogador.morto && dist(n, w.jogador) < 6) continue;
      const d = soltarDrone(S, n.fac, n, onde, n);
      if (d){ n.droneDe = S.tempo + N.drone.descanso; n.semAlvoT = 0; n.balao = null; fala(S, n, '📻 Subindo o drone. Me cubram!', 2.4, 'radio'); evento(S, 'droneNoAr', {n, d}); }
    }
  }
  /* o drone voa em voltas cada vez mais abertas em volta do último lugar. w.escondidoDoAlto diz se há telhado ou copa em cima */
  function passoDosDrones(S, dt, w){
    const D = N.drone;
    for (let i = S.drones.length - 1; i >= 0; i--){
      const d = S.drones[i];
      const operador = porId(S, d.operadorId);
      if (!operador || operador.estado !== 'operando' || operador.operandoDroneId !== d.id){
        S.drones.splice(i, 1); encerrarOperacao(S, d); evento(S, 'droneSemOperador', {d}); continue;
      }
      d.bateria -= dt;
      if (d.bateria <= 0){ S.drones.splice(i, 1); encerrarOperacao(S, d); evento(S, 'droneFoi', {d}); continue; }
      const j = w.jogador, com = S.dono?.fac === d.fac || S.disfarce === d.fac && !S.disfarceQuebrado?.[d.fac];          /* com a roupa deles, do alto parece um deles */
      const raio = D.raio * (j.agachado ? .75 : 1);
      /* os adversários de outra facção também aparecem na câmera dele */
      const rival = S.lista.find(o => vivo(o) && !parado(o) && inimigos(S, operador, o) && Math.hypot(o.x - d.x, o.z - d.z) < D.raio && !w.escondidoDoAlto?.(o));
      if (rival){
        d.centro = {x:rival.x, z:rival.z}; d.abre = 1.5; d.sentido = 1;
        if (S.tempo - (d.avisouRival ?? -99) > D.repete){
          d.avisouRival = S.tempo;
          for (const o of S.lista) if (vivo(o) && !parado(o) && o.estado !== 'operando' && o.fac === d.fac) S.recados.push({para:o.id, de:o.id, chave:'n' + rival.id, onde:{x:rival.x, z:rival.z, y:rival.y || 0}, quando:S.tempo + .4, reforco:false});
        }
      }
      d.viu = !j.morto && !com && rel(S, operador) === 'hostil' && Math.hypot(j.x - d.x, j.z - d.z) < raio && !w.escondidoDoAlto?.(j);
      d.vendo = d.viu ? Math.min(D.tempo, d.vendo + dt) : Math.max(0, d.vendo - dt * .6);
      const achou = d.viu && d.vendo >= D.tempo;
      if (achou){
        d.centro = {x:j.x, z:j.z}; d.abre = 1.2; d.sentido = 1;
        if (S.tempo - d.avisouEm > D.repete){
          if (d.avisouEm < 0 || S.tempo - d.avisouEm > 12) evento(S, 'droneViu', {d});
          d.avisouEm = S.tempo;
          for (const o of S.lista) if (vivo(o) && !parado(o) && o.estado !== 'operando' && o.fac === d.fac) S.recados.push({para:o.id, de:o.id, chave:'eu', onde:{x:j.x, z:j.z}, quando:S.tempo + .4, reforco:false});
        }
      }
      d.giro += dt * D.velocidade * .8 / Math.max(2, d.abre);
      if (!d.viu){ d.abre += dt * .45 * d.sentido; if (d.abre > 15) d.sentido = -1; else if (d.abre < 2) d.sentido = 1; }
      const alvo = d.viu ? d.centro : {x:d.centro.x + Math.sin(d.giro) * d.abre, z:d.centro.z + Math.cos(d.giro) * d.abre};
      const dx = alvo.x - d.x, dz = alvo.z - d.z, falta = Math.hypot(dx, dz), anda = Math.min(falta, D.velocidade * dt);
      if (falta > .01){ d.x += dx / falta * anda; d.z += dz / falta * anda; d.rumo = Math.atan2(dx, dz); }
      d.y += (D.altura - d.y) * (1 - Math.exp(-1.2 * dt));
    }
  }

  /* ---------------------------------------------------------------- a cabeça de cada um */
  function pensar(S, n, dt, w){
    n.tempo += dt; n.pisca = Math.max(0, n.pisca - dt); n.descanso = Math.max(0, n.descanso - dt);
    n.equilibrio = Math.min(n.equilibrioMax || 70, n.equilibrio + 20 * dt);
    if (n.balao && (n.balao.t -= dt) <= 0) n.balao = null;
    if (!vivo(n)) return;
    n.suspeita = Math.max(0, (n.suspeita || 0) - dt);
    if ((n.semEsforco = (n.semEsforco ?? 9) + dt) > N.folego.espera) n.folego = Math.min(N.folego.max, (n.folego ?? N.folego.max) + N.folego.volta * dt);
    if (n.passe&& S.tempo > n.passe){ n.passe = 0; if (n.relacao === 'amiga') n.relacao = null; }   /* o "pode passar" venceu */
    /* quem se rendeu (rendicao.js) não olha nem decide nada: só vai aonde mandam e olha para você */
    if (n.estado === 'cego' || n.estado === 'execucao'){ n.querVel = 0; n.agachado = false; return; }       /* não vê nada (atordoamento.js) */
    if (n.estado === 'entregue'){
      n.querVel = 0; n.agachado = false;
      if (n.vai) andar(S, n, n.vai, n.vai.vel || N.andar, dt, w); else if (n.olha) girar(n, rumoAte(n, n.olha), 4, dt);
      return;
    }
    if (parado(n)){
      n.querVel = 0; n.vel = 0;
      if (n.estado === 'caido'){ passoDoCaido(S, n, dt); return; }
      if (n.estado === 'cliente' && (n.evento || n.emPapo) && !n.civil && !n.exposto && (n.olhaPerigo = (n.olhaPerigo || 0) - dt) <= 0){
        n.olhaPerigo = .2; const p = perigoPerto(S, n, w); if (p) defender(S, n, p, w);
      }
      if (parado(n)) return;                                                          /* quem cuida deles são os eventos */
    }
    /* o perigo passou: volta a esperar por você */
    if (n.voltaAoEvento && ['rotina', 'voltando', 'procurando', 'avancando', 'investigando', 'curioso'].includes(n.estado)){
      n.sossego = perigoPerto(S, n, w) ? 0 : (n.sossego || 0) + dt;
      if (n.sossego >= N.sossego){ n.voltaAoEvento = false; n.alvo = null; n.ultimo = null; n.contraZumbi = null; muda(n, 'cliente'); n.vel = 0; return; }
    }
    n.querVel = 0; n.agachado = false;
    if (n.estado === 'operando'){
      const drone = S.drones.find(d => d.id === n.operandoDroneId);
      if (drone) n.rumo = rumoAte(n, drone);
      n.vel = 0;
      return;
    }
    const lista = ameacas(S, n, w);

    /* ---- os olhos e os ouvidos ---- */
    let vendo = null, menor = 1e9, nivel = 0, doNivel = null;
    for (const a of lista){
      const p = memoria(n, a.chave), r = ritmoDeVisao(S, n, a, w);
      if (r > 0){
        if (p.v < N.calmo && p.inicio === null) p.inicio = S.tempo;
        p.v = Math.min(1, p.v + r * dt); p.visto = {x:a.x, z:a.z};
        if (p.v >= 1 && a.chave === 'eu' && p.percebeu === undefined){ p.percebeu = S.tempo; p.atraso = atrasoDe(n, a, dist(n, a)); if (!p.sabe && !n.balao && p.atraso > .3) n.balao = {texto:'?', t:p.atraso}; }
        const reagiu = a.chave !== 'eu' || p.sabe || p.percebeu !== undefined && S.tempo - p.percebeu >= p.atraso;
        if (dist(n, a) < menor && p.v >= 1 && reagiu){ menor = dist(n, a); vendo = a; }
      } else {
        /* passos correndo são ouvidos mesmo de costas; andando em pé, só bem perto. Abaixado, não se ouve */
        if (a.correndo && a.andando && dist(n, a) < (n.dormindo ? 3.5 : N.ouveCorrida) && p.v < .6){ p.v = Math.min(.6, p.v + .55 * dt); p.visto = {x:a.x, z:a.z}; }
        else if (!n.dormindo && a.andando && !a.agachado && !a.drone && dist(n, a) < N.ouvePasso && p.v < .45){ p.v = Math.min(.45, p.v + .35 * dt); p.visto = {x:a.x, z:a.z}; }
        else p.v = Math.max(0, p.v - N.esquece * dt * (p.sabe ? .35 : 1));
        if (p.v < N.calmo){ p.inicio = null; p.sabe = false; p.percebeu = undefined; }
      }
      if (p.v > nivel){ nivel = p.v; doNivel = {a, p, vendoAgora:r > 0}; }
    }
    n.nivel = nivel;
    for (const [chave, p] of n.percep) if (!lista.some(a => a.chave === chave)){ p.v = Math.max(0, p.v - dt); }
    n.viuAgora = !!vendo;
    if (vendo){ memoria(n, vendo.chave).sabe = true; }

    /* zumbi perto fala mais alto que o resto */
    if (n.contraZumbi && (!w.zumbiVivo(n.contraZumbi) || dist(n, n.contraZumbi) > N.zumbiLarga)) n.contraZumbi = null;
    olharOChao(S, n, w); ouvirIsca(S, n, w);
    desconfiarDoDisfarce(S, n, dt, w);
    olharOsCorpos(S, n, dt, w); passoDaChamada(S, n, dt);
    if (!n.contraZumbi && !['susto', 'fugindo', 'cambaleando', 'pulando', 'socorrendo', 'resgate', ...IMPEDIDO].includes(n.estado)){
      /* o que encosta, de qualquer lado; ou, sem gente à vista, o que ele enxerga à frente */
      const z = zumbiPerto(n, w, 4.2) || (!vendo ? zumbiAFrente(n, w) : null);
      if (z && !(vendo && dist(n, vendo) < dist(n, z))){
        n.contraZumbi = z;
        if (!OCUPADO.includes(n.estado)){
          muda(n, 'combate'); fala(S, n, 'Zumbi!', 1.2, 'voz');
          for (const o of S.lista) if (o !== n && vivo(o) && !parado(o) && o.fac === n.fac && !o.contraZumbi && !OCUPADO.includes(o.estado) && dist(o, n) < 9){ o.contraZumbi = z; muda(o, 'combate'); }
        }
      }
    }

    const calmos = ['rotina', 'folga', 'curioso', 'investigando', 'voltando'];
    const longeDemais = vendo && vendo.chave === 'eu' && rel(S, n) === 'desconfiada' && dist(n, vendo) > 10;
    if (calmos.includes(n.estado) && vendo && !longeDemais && !n.contraZumbi){
      const p = memoria(n, vendo.chave);
      detectar(S, n, vendo, w, p.inicio === null || S.tempo - p.inicio < N.susto.tempo);
    }
    /* quem está procurando ou cercando e reencontra o alvo parte para cima e atualiza o grupo */
    else if (['avancando', 'procurando'].includes(n.estado) && vendo && (vendo.chave !== 'eu' || rel(S, n) === 'hostil')){
      n.alvo = vendo.chave; n.ultimo = {x:vendo.x, z:vendo.z, y:vendo.drone ? 0 : vendo.y || 0, t:S.tempo}; n.semVer = 0;
      if (S.tempo - n.avisouEm > (n.radio ? N.repeteRadio : N.repeteGrito)) avisar(S, n, vendo.chave, vendo, w, false);
      muda(n, 'combate');
    }
    /* viu a sua arma apontada: o inimigo sai da mira; o amigo e o desconfiado mandam abaixar */
    if (typeof MiraNPC === 'object' && MiraNPC && !n.contraZumbi) MiraNPC.reagir(S, n, dt, w);

    switch (n.estado){
      case 'lancando': case 'armando': case 'recuando': case 'executando':
        if (typeof TaticaNPC === 'object') TaticaNPC.pensar(S, n, dt, w); else muda(n, 'combate');
        break;
      case 'desviando': case 'mandando_baixar': case 'investida': case 'surrando': case 'saindo': case 'bronca':
        if (typeof MiraNPC === 'object' && MiraNPC) MiraNPC.pensar(S, n, dt, w); else muda(n, 'voltando');
        break;
      case 'rotina': {
        if (n.fazendo){ if (nivel >= N.curioso) muda(n, 'curioso'); break; }
        n.espera -= dt;
        if (n.espera <= 0){
          const a = Math.random() * 6.28, r = Math.random() * 3, q = {x:n.posto.x + Math.sin(a) * r, z:n.posto.z + Math.cos(a) * r};
          if (w.livre(q.x, q.z) && (!n.cerca || Math.abs(q.x - n.cerca.x) < n.cerca.meio - .8 && Math.abs(q.z - n.cerca.z) < n.cerca.meio - .8)) n.quer = q;
          n.espera = 4 + Math.random() * 4;
        }
        if (dist(n, n.quer) > .35) andar(S, n, n.quer, N.andar * .55, dt, w);
        /* amiga: vira para quem chega perto */
        else if (rel(S, n) === 'amiga' && !w.jogador.morto && dist(n, w.jogador) < 3.5) girar(n, rumoAte(n, w.jogador), 3, dt);
        if (nivel >= N.curioso){ muda(n, 'curioso'); }
        break;
      }
      case 'folga': case 'manobra': {
        const o = n.ordem;
        if (!o){ muda(n, n.estado === 'folga' ? 'rotina' : 'voltando'); break; }
        const d = dist(n, o), perto = o.perto || .35;
        if (d > perto){ andar(S, n, o, o.vel || N.andar, dt, w, o.olharAndando ? o.rumo : undefined); if (o.vel > 2.8) n.correndo = true; }
        else if (o.rumo !== undefined) girar(n, o.rumo, 6, dt);
        o.chegou = d <= perto + .3; n.agachado = !!o.agachado;
        if (n.estado === 'folga' && nivel >= N.curioso && doNivel && doNivel.a.chave !== 'eu') muda(n, 'curioso');
        else if (n.estado === 'folga' && nivel >= N.curioso && doNivel?.a.chave === 'eu' && rel(S, n) !== 'amiga') muda(n, 'curioso');
        break;
      }
      case 'curioso': {
        if (doNivel?.p.visto) girar(n, rumoAte(n, doNivel.p.visto), 3.2, dt);
        if (nivel < N.calmo) muda(n, 'rotina');
        /* ouviu (ou viu de relance) o bastante e perdeu de vista: vai conferir */
        else if (n.tempo > .7 && nivel > .42 && !doNivel.vendoAgora){ n.ouviu = {...doNivel.p.visto, t:S.tempo}; muda(n, 'investigando'); fala(S, n, 'Tem alguma coisa ali…', 1.8); }
        break;
      }
      case 'investigando': {
        const q = n.ouviu; if (!q){ muda(n, 'voltando'); break; }
        const d = andar(S, n, q, N.andar * (q.isca ? .9 : 1.15), dt, w);
        if (d < 1.2){
          girar(n, n.rumo + 1, 1.6, dt);
          if (n.tempo > 5 && q.isca){ fala(S, n, 'É uma isca! Tem alguém por perto!', 2.2, 'voz'); n.ultimo = {x:q.x, z:q.z, t:S.tempo}; n.ouviu = null; if (S.tempo - n.avisouEm > 4) avisar(S, n, 'eu', q, w, false); retomar(S, n); }
          else if (n.tempo > 5){ n.ouviu = null; fala(S, n, 'Não é nada.', 1.4); muda(n, 'voltando'); }
        }
        else if (n.tempo > 14) muda(n, 'voltando');
        break;
      }
      case 'voltando': {
        if (andar(S, n, n.posto, N.andar * .7, dt, w) < .5 || n.tempo > 20){ n.quer = {x:n.x, z:n.z}; n.alvo = null; n.ultimo = null; n.medo = false; muda(n, 'rotina'); acalmouDaBriga(S, n); }
        if (nivel >= N.curioso && n.tempo > 1) muda(n, 'curioso');
        break;
      }
      case 'desconfiado': {
        const j = w.jogador, d = dist(n, j);
        if (rel(S, n) === 'hostil'){ muda(n, 'combate'); break; }
        if (rel(S, n) === 'amiga' || j.morto){ muda(n, 'voltando'); break; }
        girar(n, rumoAte(n, j), 5, dt);
        if (d > 4.5 && d < 12) andar(S, n, j, N.andar * .6, dt, w, rumoAte(n, j));
        if (d < 8 && n.viuAgora){ n.paciencia -= dt * (d < 4 ? 1.4 : 1); if (n.paciencia < N.desconfia * .5 && !n.avisouSaia){ n.avisouSaia = true; fala(S, n, 'Vá embora! Último aviso.', 2.4, 'voz'); } }
        /* quem já tinha mandado você embora parte para cima sozinho: a facção inteira não muda */
        if (n.rancor && (d < 2.1 || n.paciencia <= 0)){ n.avisouSaia = false; provocar(S, n, j, .9); fala(S, n, 'Eu avisei!', 1.4, 'voz'); }
        else if (d < 2.1 || n.paciencia <= 0){ n.avisouSaia = false; virarHostil(S, n.fac, 'paciencia'); fala(S, n, 'Eu avisei!', 1.4, 'voz'); reagirA(S, n, 'eu', j, w); memoria(n, 'eu').sabe = true; avisar(S, n, 'eu', j, w, false); }
        else if (d > 12){ n.avisouSaia = false; fala(S, n, 'E não volte.', 1.6, 'voz'); memoria(n, 'eu').v = 0; muda(n, 'voltando'); }
        break;
      }
      case 'susto': {
        if (n.ultimo) girar(n, rumoAte(n, n.ultimo), 7, dt);
        if (n.tempo >= n.dura){
          const ameaca = n.ultimo || w.jogador;
          /* quem guarda um forte não larga o posto: pede ajuda e parte para cima */
          if (n.firme) muda(n, 'combate'); else { n.abrigo = acharAbrigo(n, ameaca, w); muda(n, 'fugindo'); }
          avisar(S, n, n.alvo, ameaca, w, true);
        }
        break;
      }
      case 'fugindo': {
        n.correndo = true;
        const d = andar(S, n, n.abrigo, N.correr, dt, w);
        if (d < .55 || n.tempo > 7) muda(n, 'abrigado');
        const a = alvoAtual(S, n, w);
        if (a && dist(n, a) < 1.7 && n.tempo > 1){ muda(n, 'combate'); fala(S, n, 'Sai de perto!', 1.2, 'voz'); }
        break;
      }
      case 'abrigado': {
        n.agachado = true;
        if (n.ultimo) girar(n, rumoAte(n, n.ultimo), 4, dt);
        const a = alvoAtual(S, n, w), chegou = S.lista.some(o => o !== n && vivo(o) && o.fac === n.fac && dist(o, n) < 5.5 && o.estado !== 'fugindo' && o.estado !== 'abrigado');
        if (a && dist(n, a) < 3 && w.visao(n, a, 1.2)){ muda(n, 'combate'); break; }
        if (chegou && n.tempo > 1.2){ n.medo = false; fala(S, n, 'Chegou reforço. Vamos!', 1.8, 'voz'); n.vaga = null; muda(n, n.viuAgora ? 'combate' : 'procurando'); }
        else if (n.tempo > N.abrigo){
          n.medo = false;
          if (S.lista.some(o => o !== n && vivo(o) && o.fac === n.fac)){ if (S.tempo - n.avisouEm > 6) avisar(S, n, n.alvo, n.ultimo || n, w, true); muda(n, 'procurando'); }
          else muda(n, 'procurando');
        }
        break;
      }
      case 'avisando': {
        if (n.ultimo) girar(n, rumoAte(n, n.ultimo), 4, dt);
        if (n.tempo >= n.dura){ avisar(S, n, n.alvo, n.ultimo, w, false); n.vaga = null; muda(n, n.viuAgora ? 'combate' : 'avancando'); }
        break;
      }
      case 'avancando': {
        if (!n.ultimo){ muda(n, 'voltando'); break; }
        /* a notícia é fresca: vai correndo; esfriando, vai andando depressa */
        const pressa_ = S.tempo - (n.ultimo.t ?? -99) < 8 ? N.correr * .74 : N.andar * 1.15;
        const meta = n.vaga || n.ultimo, d = andar(S, n, meta, dist(n, meta) > 2.4 ? pressa_ : N.andar, dt, w, n.vaga && dist(n, meta) < .8 ? rumoAte(n, n.ultimo) : undefined);
        if (d < .7 || n.tempo > (n.apurado ? 40 : 16)){
          if (n.vaga){ girar(n, rumoAte(n, n.ultimo), 4, dt); n.vaga.esperou += dt; if (n.vaga.esperou > 1.2){ n.vaga = null; muda(n, 'procurando'); } }
          else muda(n, 'procurando');
        }
        break;
      }
      case 'procurando': {
        if (!n.ultimo){ muda(n, 'voltando'); break; }
        if (!n.busca || dist(n, n.busca) < .6 || (n.busca.t -= dt) < 0){
          const primeiro = !n.busca && dist(n, n.ultimo) > 1;
          let q = n.ultimo;
          if (!primeiro) for (let k = 0; k < 8; k++){ const a = Math.random() * 6.28, r = 1.5 + Math.random() * (n.apurado ? N.apurado.raio : 4.5), c = {x:n.ultimo.x + Math.sin(a) * r, z:n.ultimo.z + Math.cos(a) * r, y:n.ultimo.y || 0}; if ((c.y > .5 ? w.cabe?.(c.x, c.z, c.y) : w.livre(c.x, c.z))){ q = c; break; } }
          n.busca = {x:q.x, z:q.z, y:q.y || 0, t:4.5};
        }
        andar(S, n, n.busca, N.andar * 1.12, dt, w);
        if (n.tempo > N.procura * (n.apurado ? N.apurado.procura : 1)){ n.busca = null; for (const p of n.percep.values()){ p.v = 0; p.sabe = false; p.inicio = null; } fala(S, n, 'Sumiu. De volta ao posto.', 1.8); muda(n, 'voltando'); }
        break;
      }
      case 'combate': {
        const a = alvoAtual(S, n, w);
        /* o inimigo cego sai da lista de ameaças, mas ainda dá para ir finalizar */
        if (!a && !n.contraZumbi && typeof TaticaNPC === 'object' && TaticaNPC.executar(S, n, dt, w)) break;
        if (!a){
          n.contraZumbi = null;
          /* o adversário caiu: passa para o próximo que estiver à vista, em vez de procurar quem já não está */
          const caiu = n.alvo?.[0] === 'n' && !S.lista.some(o => 'n' + o.id === n.alvo && vivo(o));
          const outro = lista.filter(x => x.npc && dist(n, x) < 14 && w.visao(n, x, 1.3)).sort((x, y) => dist(n, x) - dist(n, y))[0];
          if (outro){ n.alvo = outro.chave; n.ultimo = {x:outro.x, z:outro.z, y:outro.y || 0, t:S.tempo}; n.semVer = 0; const p = memoria(n, outro.chave); p.v = 1; p.sabe = true; break; }
          if (caiu){ n.alvo = null; n.ultimo = null; suspeitar(n, 40); muda(n, 'voltando'); break; }
          muda(n, n.ultimo ? 'procurando' : 'voltando'); break;
        }
        if (a.chave === 'eu' && rel(S, n) === 'desconfiada'){ n.paciencia = N.desconfia; muda(n, 'desconfiado'); break; }
        const d = dist(n, a), enxerga = w.visao(n, a, alturaDoAlvo(a, 1.3));
        if (enxerga && d < alcanceDe(n, false)){
          n.semVer = 0;
          if (!a.zumbi){
            n.ultimo = {x:a.x, z:a.z, y:a.drone ? 0 : a.y || 0, t:S.tempo};
            if (!n.rastro || S.tempo - n.rastro.t > .5){ n.rastroAntes = n.rastro; n.rastro = {x:a.x, z:a.z, t:S.tempo}; }
          }
        }
        else n.semVer += dt;
        if (n.semVer > 1.6){
          /* lembra para onde o alvo ia e procura um pouco adiante */
          const r = n.rastro, r0 = n.rastroAntes;
          if (n.ultimo && r && r0 && r.t - r0.t < 1.2){
            const dx = r.x - r0.x, dz = r.z - r0.z, L = Math.hypot(dx, dz);
            if (L > .4){ const q = {x:n.ultimo.x + dx / L * 3, z:n.ultimo.z + dz / L * 3, y:n.ultimo.y || 0}; if (w.livre(q.x, q.z)) n.ultimo = {...q, t:S.tempo}; }
          }
          n.rastro = n.rastroAntes = null; n.busca = null; n.vaga = null; muda(n, 'procurando'); fala(S, n, 'Pra onde foi?', 1.4, 'voz'); break; }
        /* o grupo fica sabendo onde o alvo está */
        if (!a.zumbi && enxerga && S.tempo - n.avisouEm > (n.radio ? 5 : 9) && S.lista.some(o => o !== n && vivo(o) && o.fac === n.fac && !OCUPADO.includes(o.estado))) avisar(S, n, a.chave, a, w, false);
        /* como eles brigam: recuar e chamar reforço, cobertura, um de cada vez, granada, armadilha e execução (tatica-npc.js) */
        if (typeof TaticaNPC === 'object' && TaticaNPC.combate(S, n, a, d, enxerga, dt, w)) break;
        /* muito ferido: foge uma vez e pede ajuda */
        if (n.vida < N.vidaBaixa && !n.jaFugiu && !n.firme && !a.zumbi){ n.jaFugiu = true; n.abrigo = acharAbrigo(n, a, w); muda(n, 'fugindo'); avisar(S, n, a.chave, a, w, true); break; }
        const para = rumoAte(n, a);
        if (n.arma === 'pistola' && n.municao <= 0) semMunicao(S, n);
        if (a.drone && n.arma !== 'pistola'){
          if (d > N.drone.arremessoAlcance || !enxerga) andar(S, n, a, d > N.drone.arremessoAlcance ? N.correr * .7 : N.andar, dt, w, para);
          else if (d < 3.2){ const recuo = para + Math.PI, q = {x:n.x + Math.sin(recuo) * 2, z:n.z + Math.cos(recuo) * 2}; if (w.livre(q.x, q.z)) andar(S, n, q, N.andar, dt, w, para); }
          else { girar(n, para, 9.5, dt); if (n.descanso <= 0 && Math.abs(angulo(para - n.rumo)) < .38){ n.arremesso = {tipo:Math.random() < .6 ? 'pedra' : 'garrafa'}; muda(n, 'arremessando', .55); } }
          break;
        }
        if (n.arma === 'pistola'){
          if (d < 3.2 && enxerga){ const r = para + Math.PI, q = {x:n.x + Math.sin(r) * 2, z:n.z + Math.cos(r) * 2}; if (w.livre(q.x, q.z)){ andar(S, n, q, N.andar, dt, w, para); break; } }
          if (d > 13 || !enxerga) andar(S, n, a, N.correr * .7, dt, w);
          else { girar(n, para, 9.5, dt); if (n.descanso <= 0 && Math.abs(angulo(para - n.rumo)) < .25){ muda(n, 'mirando', N.mira); } }
          break;
        }
        if (d > n.t.alcance * .92 || !enxerga || !a.drone && Math.abs((a.y || 0) - (n.y || 0)) > .9){ n.correndo = d > 4; andar(S, n, a, d > 4 ? N.correr : N.andar * 1.15, dt, w); }
        else {
          girar(n, para, 9.5, dt);
          const batendo = S.lista.filter(o => o !== n && o.alvo === n.alvo && (o.estado === 'preparando' || o.estado === 'atacando')).length;
          if (n.descanso <= 0 && batendo < 2 && Math.abs(angulo(para - n.rumo)) < .6 && !(a.y > .8)) muda(n, 'preparando', N.preparo * (.9 + Math.random() * .3));
        }
        break;
      }
      case 'arremessando': {
        const a = alvoAtual(S, n, w);
        if (!a?.drone){ n.arremesso = null; muda(n, 'combate'); break; }
        girar(n, rumoAte(n, a), 3.5, dt);
        if (!n.acertou && n.tempo >= .27){ n.acertou = true; w.arremessarNoDrone?.(n, a, n.arremesso?.tipo || 'pedra'); }
        if (n.tempo >= n.dura){ n.descanso = N.drone.arremessoIntervalo; n.arremesso = null; muda(n, 'combate'); }
        break;
      }
      case 'preparando': {
        const a = alvoAtual(S, n, w); if (!a){ muda(n, 'combate'); break; }
        /* perdeu a vez antes de bater: desiste do golpe */
        if (a.npc && n.arma !== 'pistola' && typeof TaticaNPC === 'object' && TaticaNPC.foraDaVez(S, n, a)){ muda(n, 'combate'); break; }
        girar(n, rumoAte(n, a), 2.2, dt);
        if (n.tempo >= n.dura) muda(n, 'atacando', N.bote);
        break;
      }
      case 'atacando': {
        const a = alvoAtual(S, n, w);
        if (a && dist(n, a) > .85) n.querVel = 1.3;
        if (!n.acertou && n.tempo >= .1){ n.acertou = true; if (a) bater(S, n, a, w); if (typeof TaticaNPC === 'object') TaticaNPC.golpeou(S, n); cansar(S, n, N.folego.golpe); }
        if (n.estado === 'atacando' && n.tempo >= n.dura){ muda(n, 'recuperando', N.depois); }
        break;
      }
      case 'recuperando': if (n.tempo >= n.dura){ n.descanso = .12 + Math.random() * .32; muda(n, 'combate'); } break;
      case 'mirando': {
        const a = alvoAtual(S, n, w);
        if (!a || !w.visao(n, a, alturaDoAlvo(a, 1.3))){ muda(n, 'combate'); break; }
        girar(n, rumoAte(n, a), 2.4, dt);
        if (n.tempo >= n.dura){ if (Math.abs(angulo(rumoAte(n, a) - n.rumo)) < .3) atirar(S, n, a, w); n.descanso = N.entreTiros; muda(n, 'combate'); }
        break;
      }
      case 'cambaleando': if (n.tempo >= n.dura) muda(n, 'combate'); break;
      case 'estranhando': break;                                              /* cuidado em desconfiarDoDisfarce */
      case 'cobrando': {
        const j = w.jogador;
        if (j.morto || !enganado(S, n)){ muda(n, 'voltando'); break; }
        girar(n, rumoAte(n, j), 6, dt);
        if (dist(n, j) > 3.2) andar(S, n, j, N.andar, dt, w, rumoAte(n, j));
        if (dist(n, j) > N.fugiu) descobriu(S, n, w, 'Volta aqui! Impostor!');
        else if (n.tempo > N.prazoBrasao) descobriu(S, n, w, 'Sem brasão, sem conversa!');
        break;
      }
      case 'preso': {
        /* puxa o pé; enquanto isso se defende de quem chega perto (e atira, se tiver pistola) */
        const a = n.contraZumbi && w.zumbiVivo(n.contraZumbi) ? {chave:'z', x:n.contraZumbi.x, z:n.contraZumbi.z, zumbi:n.contraZumbi} : lista.find(x => memoria(n, x.chave).v >= 1) || null;
        const z = zumbiPerto(n, w, 2); if (z) n.contraZumbi = z;
        if (a){
          girar(n, rumoAte(n, a), 3, dt);
          if (n.descanso <= 0 && dist(n, a) <= n.t.alcance + .2){ n.descanso = 1.3; bater(S, n, a, w); }
          else if (n.descanso <= 0 && n.arma === 'pistola' && n.municao > 0 && w.visao(n, a, alturaDoAlvo(a, 1.2))){ n.descanso = 2.4; atirar(S, n, a, w); }
        }
        if (n.travado <= 0){ fala(S, n, 'Soltei! Vou achar quem fez isso.', 2, 'voz'); n.lento = Math.max(n.lento, 7); retomar(S, n); }
        break;
      }
      case 'derrubado': if (n.tempo >= n.dura) muda(n, 'levantando', n.cansou ? N.folego.levanta : .8); break;
      case 'levantando': if (n.tempo >= n.dura){ if (n.cansou){ n.ofegaAte = S.tempo + 2.6; n.descanso = 1.6; n.paradoAte = S.tempo + 1.3; } n.queda = false; n.cansou = false; retomar(S, n); } break;      /* de pé depressa, mas toma fôlego antes de atacar */
      case 'resgate': passoDoSocorro(S, n, dt, w); break;
      case 'socorrendo': {
        const o = porId(S, n.socorre);
        if (!o || !vivo(o) || o.estado !== 'preso'){ n.socorre = 0; if (o?.ultimo){ n.ultimo = {...o.ultimo}; n.alvo = o.alvo; } retomar(S, n); break; }      /* solto: os dois vão procurar */
        if (n.viuAgora && lista.some(a => dist(n, a) < 4)){ n.socorre = 0; muda(n, 'combate'); break; }
        if (andar(S, n, o, N.correr * .8, dt, w) < 1.25){ n.querVel = 0; girar(n, rumoAte(n, o), 6, dt); n.agachado = true; o.travado -= dt * (N.soltarComAjuda - 1); n.ajudando = true; }
        if (n.tempo > 20) retomar(S, n);
        break;
      }
      case 'pulando': {
        const s = n.salto, u = preso(n.tempo / n.dura, 0, 1), k = u * u * (3 - 2 * u);
        n.x = lerp(s.de.x, s.ate.x, k); n.z = lerp(s.de.z, s.ate.z, k); n.alto = Math.sin(Math.PI * u) * s.sill * .82;
        if (u >= 1){ n.alto = 0; n.salto = null; muda(n, s.volta); }
        break;
      }
    }
  }

  /* adianta o tempo. w = o mundo: {jogador, zumbis, noite, visao, guiar, abrirPorta, livre, empurra, barulho, zumbiVivo,
     golpearJogador, tiroNoJogador, golpearZumbi, tiroNoZumbi} */
  function passo(S, dt, w){
    S.tempo += dt; S.disfarce = w.jogador.disfarce || null; S.temBrasao = w.temBrasao || null;
    for (let i = S.reforcos.length - 1; i >= 0; i--) if (S.reforcos[i].quando <= S.tempo){ const r = S.reforcos.splice(i, 1)[0]; evento(S, 'reforco', {fac:r.fac, onde:r.onde, briga:r.briga, rival:r.rival}); }
    if (typeof TaticaNPC === 'object') TaticaNPC.conferirVitimas(S);
    decidirDrones(S, dt, w);
    passoDosDrones(S, dt, w);
    passoDaArea(S, dt);
    for (let i = S.recados.length - 1; i >= 0; i--) if (S.recados[i].quando <= S.tempo){ const r = S.recados.splice(i, 1)[0], n = porId(S, r.para); if (n) receber(S, n, r); }
    chamarResgate(S, dt, w);
    for (const n of S.lista){
      const eraCorrendo = n.estado === 'fugindo';
      n.correndo = eraCorrendo;
      pensar(S, n, dt, w);
      if (!vivo(n)) continue;
      n.travado = Math.max(0, n.travado - dt); n.lento = Math.max(0, n.lento - dt);
      const imovel = IMPEDIDO.includes(n.estado);
      const cuidado = cauteloso(n);
      n.escutando = cuidado && ['investigando', 'procurando'].includes(n.estado) && !n.contraZumbi && (S.tempo + n.semente * 7) % 3.8 < .5;
      if (n.acordando > 0) n.acordando -= dt;
      const quer = imovel || n.fazendo || n.acordando > 0 || n.escutando || S.tempo < (n.paradoAte || 0) || n.estado === 'cambaleando' || n.estado === 'susto' ? 0 : (n.querVel || 0) * (n.lento > 0 ? N.mancando : 1) * (n.fraco ? .74 : 1) * (cuidado ? .86 : 1);
      n.vel = imovel || n.fazendo ? 0 : n.vel + (quer - n.vel) * (1 - Math.exp(-11 * dt));
      const degrau = n.rota?.pontos[n.rota.i];
      n.naEscada = !!degrau?.escada && !imovel && n.estado !== 'pulando' && quer > 0;
      if (n.naEscada){
        /* na escada ele segue degrau por degrau, sem o empurrão das paredes */
        const dx = degrau.x - n.x, dy = degrau.y - (n.y || 0), dz = degrau.z - n.z, d = Math.hypot(dx, dy, dz), anda = Math.min(d, Math.max(1, Math.min(2.4, n.vel)) * dt);
        if (d > .001){ n.x += dx / d * anda; n.y = (n.y || 0) + dy / d * anda; n.z += dz / d * anda; }
        if (Math.hypot(dx, dz) > .05) n.rumo = Math.atan2(dx, dz);
        if (d - anda < .04) n.rota.i++;
      }
      else if (n.estado !== 'pulando'){ n.x += Math.sin(n.rumo) * n.vel * dt; n.z += Math.cos(n.rumo) * n.vel * dt; }
      n.andando = n.vel > .25; n.correndo = n.vel > 2.8;
      if (n.correndo && emAlerta(n)){ n.folego = Math.max(12, (n.folego ?? N.folego.max) - N.folego.corre * dt); n.semEsforco = 0; }    /* correr cansa, mas sozinho não derruba */
      n.fase += n.vel * dt / (n.correndo ? 2.5 : 1.45) * Math.PI * 2;
    }
    /* ninguém ocupa o mesmo lugar */
    const de_pe = S.lista.filter(n => vivo(n) && !n.naEscada && !n.fazendo?.fixo && n.estado !== 'pulando' && n.estado !== 'surrando' && n.estado !== 'saindo' && !parado(n) && !IMPEDIDO.includes(n.estado));
    for (let i = 0; i < de_pe.length; i++){
      const a = de_pe[i];
      for (let k = i + 1; k < de_pe.length; k++){
        const b = de_pe[k], dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz) || .001, falta = .62 - d;
        if (falta > 0 && Math.abs((a.y || 0) - (b.y || 0)) < .9){ a.x -= dx / d * falta / 2; a.z -= dz / d * falta / 2; b.x += dx / d * falta / 2; b.z += dz / d * falta / 2; }
      }
      const j = w.jogador, dx = a.x - j.x, dz = a.z - j.z, d = Math.hypot(dx, dz) || .001;
      if (!j.morto && d < .66 && Math.abs((j.y || 0) - (a.y || 0)) < .8){ a.x = j.x + dx / d * .66; a.z = j.z + dz / d * .66; }
      w.empurra(a, .3);
    }
    /* o chão debaixo de cada um: é assim que sobem e descem escada e degrau */
    if (w.chao) for (const n of S.lista){
      if (!vivo(n) || n.naEscada || n.estado === 'pulando' || parado(n)) continue;
      const piso = w.chao(n.x, n.z, n.y || 0);
      n.y = piso >= (n.y || 0) ? piso : Math.max(piso, (n.y || 0) - 4.5 * dt);
    }
    for (const n of S.lista) if (n.cerca && vivo(n) && n.estado !== 'pulando') marcarRastro(n);
  }

  /* nivel = 1 a 4 (o domínio da facção). tipo = 'chefao', 'chefe' ou 'elite' (a escolta fica um nível abaixo).
     protege = por quanto o dano é multiplicado em cada parte (vem da armadura, protecao.js) */
  function fortalecer(n, nivel, tipo, protege){
    const forca = N.forca[tipo === 'chefao' ? 'chefao' : 'chefe'][nivel] || [1, 1, 0], meia = tipo === 'elite' ? .5 : 1;
    const vida = 1 + (forca[0] - 1) * meia, dano = 1 + (forca[1] - 1) * meia, cheio = n.t.vida || N.vida;
    n.vida = n.sombra.vida = Math.round(n.vida * vida); n.t.vida = Math.round(cheio * vida);
    n.fatorDano = dano; n.t.dano = n.t.dano * dano;
    if (n.arma === 'pistola' && tipo !== 'elite') n.municao += forca[2];
    n.equilibrioMax = n.equilibrio = Math.round(70 * (1 + (nivel - 1) * .3 * meia));
    n.protecao = protege || null; n.forcaAplicada = nivel;
  }

  /* o que ele está fazendo, em palavras (para o letreiro de teste) */
  const TEXTOS = {lancando:'jogando granada de luz', armando:'armando uma armadilha', recuando:'CORRENDO PARA CHAMAR REFORÇO', executando:'executando', desviando:'saindo da sua mira', mandando_baixar:'MANDANDO ABAIXAR A ARMA', investida:'VINDO TE DERRUBAR', surrando:'te socando', saindo:'saindo de cima', bronca:'dando bronca', cego:'CEGO pela granada',execucao:'sendo finalizado', folga:'à vontade', manobra:'seguindo a ordem', rotina:'de ronda', curioso:'viu algo…', investigando:'foi conferir', voltando:'voltando ao posto', desconfiado:'desconfiado', susto:'SUSTO', fugindo:'fugindo para o abrigo', abrigado:'no abrigo, esperando reforço',
    avisando:'avisando o grupo', avancando:'cercando o último lugar visto', procurando:'procurando', operando:'operando drone', combate:'em luta', preparando:'vai golpear', arremessando:'arremessando no drone', atacando:'golpeando', recuperando:'em luta', mirando:'MIRANDO', cambaleando:'cambaleou', pulando:'pulando', preso:'preso na armadilha', derrubado:'derrubado', levantando:'levantando', socorrendo:'indo soltar um companheiro', resgate:'socorrendo um ferido', caido:'caído, ferido', entregue:'rendido, pedindo ajuda', estranhando:'estranhando você', cobrando:'COBRANDO O BRASÃO', ferido:'ferido, pedindo ajuda', cliente:'pedindo ajuda', morto:'caído'};
  const emAlerta = n => !['folga', 'estranhando', 'cobrando', 'rotina', 'curioso', 'investigando', 'voltando', 'desconfiado', 'operando', 'ferido', 'cliente', 'caido', 'entregue', 'morto'].includes(n.estado);

  return {muda, andar, girar, fala, saber, cansar, EM_GUERRA, cauteloso,fortalecer, defender, inimigos, dentroDaArea, patrulha, soltarDrone, COM_DRONE, alcanceDe, aberturaDe, responderBrasao, provocar, relacaoDe:rel, enganado, armadilha, conhecidas, IMPEDIDO, N, IDS, PAPEIS, NOME_PAPEL, RELACOES, TEXTOS, criar, novo, passo, vivo, acertar, ferir, ouvir, avisar, atacadoPorZumbi, virarHostil, nomeDaFaccao, rivais, emAlerta, zonaDoTiro, cairFerido};
})();
