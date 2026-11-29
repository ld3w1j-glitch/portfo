/* Mochila e bolsos com peso, fome, sede e sono, revista de corpos, roupas e a cobrança do brasão (a tela).
   As reações ao disfarce são decididas em npcs.js. O catálogo dos itens e os objetos no chão ficam em itens.js.
   Abrir: com mochila, ele a tira das costas e mexe nela; sem mochila, põe as mãos nos bolsos.
   Todos os números são provisórios, para testar. A mochila vale por partida. Carregado depois de itens.js. */
const Inventario = (() => {
  if (typeof NPCCena !== 'object' || !NPCCena || typeof Itens !== 'object' || !Itens) return null;
  const $ = id => document.getElementById(id);
  const preso = (v, a, b) => Math.max(a, Math.min(b, v));
  const suave = x => { const t = preso(x, 0, 1); return t * t * (3 - 2 * t); };
  const lerp = (a, b, t) => a + (b - a) * t;
  const N = {
    /* quanto dá para levar: só nos bolsos, ou com a mochila nas costas */
    bolsos:{kg:8, lugares:8}, mochila:{kg:25, lugares:20},
    tabua:.8,                                      /* quilos de cada tábua */
    pesado:.8,                                     /* acima desta parte do limite já não corre */
    /* minutos para cada barra ir de cheia a vazia, no ritmo normal */
    minutos:{fome:22, sede:15, sono:30}, ritmos:{normal:1, rapido:8, parado:0},
    sonoBom:60, tetoMinimo:.45,                    /* abaixo de 60 de sono o fôlego deixa de voltar todo; no zero volta só 45% */
    pouco:30, danoSede:.35, danoFome:.2,           /* vida por segundo com a barra zerada */
    dormir:{dura:5, fome:12, sede:18, perigo:15},
    alcanceCorpo:1.7,
    abre:.95, fecha:.6,                            /* segundos da animação de abrir e de fechar */
  };
  const ITENS = Itens.CAT;
  const RITMO = () => N.ritmos[$('invRitmo')?.value] ?? 1;
  const bonus = chave => typeof Progressao === 'object' && Progressao ? Progressao.bonus(chave) : 0;

  let itens = [], nec = {fome:100, sede:100, sono:100}, vestida = null, nasCostas = null, armaDaMochila = null, municaoAntes = 0;
  let aberto = false, corpo = null, dormindo = null, avisados = {};
  /* a animação: u vai de 0 (fechada) a 1 (aberta) */
  let anim = {u:0, comMochila:false, t:0, semAlcas:null};
  const f = () => NPCCena.ferramentas();
  const mundo = () => f().mundo();
  const S = () => NPCCena.estado();

  /* ---------------------------------------------------------------- peso e lugar */
  const tabuas = () => Cena.mochila()?.madeira || 0;
  const pesoTotal = () => itens.reduce((s, i) => s + Itens.peso(i), 0) + tabuas() * N.tabua;
  const limite = () => nasCostas ? {kg:N.mochila.kg + bonus('carga'), lugares:N.mochila.lugares} : {kg:N.bolsos.kg + bonus('bolsos'), lugares:N.bolsos.lugares};
  function porQueNaoCabe(item){
    const t = ITENS[item.tipo], L = limite();
    if (pesoTotal() + Itens.pesoUm(item) > L.kg + 1e-6) return 'Pesado demais: ' + (nasCostas ? 'a mochila está no limite' : 'nos bolsos não cabe (ache uma mochila)');
    if (t.junta > 1 && itens.some(i => i.tipo === item.tipo && i.n < t.junta)) return null;
    return itens.length < L.lugares ? null : nasCostas ? 'A mochila está cheia' : 'Os bolsos estão cheios';
  }
  const pode = item => !porQueNaoCabe(item);
  /* guarda o que couber (por peso e por lugar) e devolve quantos ficaram de fora */
  function guardar(item){
    const t = ITENS[item.tipo], L = limite(); let resta = item.n || 1;
    const cabemNoPeso = Math.max(0, Math.floor((L.kg - pesoTotal() + 1e-6) / Math.max(.001, Itens.pesoUm(item))));
    let podem = Math.min(resta, cabemNoPeso), sobra = resta - podem;
    if (t.junta > 1) for (const i of itens) if (podem && i.tipo === item.tipo && i.n < t.junta){ const cabe = Math.min(podem, t.junta - i.n); i.n += cabe; podem -= cabe; }
    while (podem > 0 && itens.length < L.lugares){ const n = Math.min(podem, t.junta); itens.push({...item, n}); podem -= n; }
    return sobra + podem;
  }
  /* o que o jogo entrega na mão (recompensa, fabricação): o que não couber fica no chão */
  function receber(item){
    const sobrou = guardar({n:1, ...item});
    if (sobrou){ Itens.largarNaFrente({...item, n:sobrou}); f().api.aviso('Não coube tudo: ficou no chão', 1.6); }
  }
  const contar = tipo => tipo === 'tabua' ? tabuas() : itens.filter(i => i.tipo === tipo).reduce((s, i) => s + i.n, 0);
  function gastar(tipo, q){
    if (tipo === 'tabua'){ Cena.madeira(-Math.min(q, tabuas())); return; }
    for (let k = itens.length - 1; k >= 0 && q > 0; k--){ const i = itens[k]; if (i.tipo !== tipo) continue; const t = Math.min(q, i.n); i.n -= t; q -= t; if (!i.n) itens.splice(k, 1); }
  }
  const municaoGuardada = () => contar('municao');
  const nomeDaArma = id => ARMAS[id]?.nome || (id === 'nenhum' ? 'Mãos livres' : id);
  const nomeDoItem = i => Itens.nome(i);

  function tomar(i){                               /* comer, beber, usar */
    const t = ITENS[i.tipo], j = mundo().jog; if (!t.usa) return;
    for (const [k, v] of Object.entries(t.usa)){ if (k === 'vida') j.vida = Math.min(100, j.vida + v * (1 + bonus('curativo'))); else nec[k] = Math.min(100, nec[k] + v); }
    if (t.cura === 'doenca' && j.doenca > 0){ j.doenca--; f().api.aviso('O remédio ajudou com a doença', 1.8); }
    else f().api.aviso(t.nome + ' usado', 1.1);
    if (--i.n <= 0) itens.splice(itens.indexOf(i), 1);
    f().api.tocar('material', [f().api.jog.x, 1.2, f().api.jog.z], 'nenhum');
  }
  function ler(i){
    if (typeof Progressao !== 'object' || !Progressao){ f().api.aviso('Ainda não dá para ler', 1.4); return; }
    if (Progressao.lerLivro(i)) itens.splice(itens.indexOf(i), 1);
  }
  function equiparArma(i){
    const sel = $('arma'); if (![...sel.options].some(o => o.value === i.arma)){ f().api.aviso('Essa arma não dá para equipar', 1.4); return; }
    /* a que estava na mão volta para a mochila (ou para o chão, se não couber) */
    const naMao = sel.value;
    const antiga = naMao !== 'nenhum' && armaDaMochila && naMao === armaDaMochila.arma ? {...armaDaMochila, balas:armaDaMochila.balas !== undefined ? f().api.estado().municao : undefined} : null;
    itens.splice(itens.indexOf(i), 1); if (antiga) receber(antiga);
    armaDaMochila = {...i};
    sel.value = i.arma; sel.dispatchEvent(new Event('change'));
    /* a troca de arma é na hora: as balas são as que estavam nela */
    const e = f().api.estado(); if (i.balas !== undefined && e.id === i.arma){ e.municao = Math.min(i.balas, e.f.pente || i.balas); municaoAntes = e.municao; }
    f().api.aviso('Na mão: ' + nomeDaArma(i.arma), 1.4);
  }
  /* o que aparece no corpo: a roupa vestida e a mochila das costas */
  const SEM_MOCHILA = cor => ({estilo:'nenhum', cor:cor || '#6F6A4C', camo:false});
  function vestirVisual(){
    Estande.vestir({...(vestida ? vestida.boneco : {}), mochila:nasCostas ? {...nasCostas.visual} : SEM_MOCHILA()});
    anim.semAlcas = null;
  }
  function vestir(i){
    const antiga = vestida;
    if (i) itens.splice(itens.indexOf(i), 1);
    vestida = i ? {...i} : null;
    if (antiga) receber(antiga);
    vestirVisual();
    /* roupa nova: quem tinha descoberto o disfarce volta a se enganar só com outra facção */
    S().disfarceQuebrado = {}; for (const n of S().lista){ n.reparo = 0; n.liberado = false; }
    f().api.aviso(vestida ? 'Vestiu: ' + nomeDoItem(vestida) : 'Voltou às suas roupas', 1.8);
  }
  function porNasCostas(i){
    if (nasCostas){ f().api.aviso('Já há uma mochila nas suas costas', 1.4); return; }
    itens.splice(itens.indexOf(i), 1);
    nasCostas = {visual:i.visual || {estilo:'urbana', cor:'#6F6A4C', camo:false}};
    anim.comMochila = true; vestirVisual(); f().api.aviso('Mochila nas costas: cabe mais peso', 1.8);
  }
  function tirarDasCostas(){
    if (!nasCostas) return;
    const L = {kg:N.bolsos.kg + bonus('bolsos'), lugares:N.bolsos.lugares};
    if (pesoTotal() > L.kg || itens.length > L.lugares){ f().api.aviso('Nos bolsos não cabe tudo: esvazie a mochila antes', 2.2); return; }
    const visual = nasCostas.visual; nasCostas = null; anim.comMochila = false; vestirVisual();
    Itens.largarNaFrente({tipo:'mochila', visual}); f().api.aviso('Você deixou a mochila no chão', 1.6);
  }
  const largar = i => { itens.splice(itens.indexOf(i), 1); Itens.largarNaFrente(i); f().api.aviso('No chão: ' + nomeDoItem(i), 1.1); };
  const largarUm = i => { if (i.n <= 1) return largar(i); i.n--; Itens.largarNaFrente({...i, n:1}); };

  /* ---------------------------------------------------------------- o que há num corpo */
  const sorte = p => Math.random() < p;
  function saqueDe(n){
    if (n.saque) return n.saque;
    const s = [];
    if (n.arma && n.arma !== 'nenhum') s.push({tipo:'arma', arma:n.arma, n:1, ...(n.arma === 'pistola' ? {balas:Math.max(0, n.municao)} : {})});
    if (n.arma === 'pistola' && sorte(.55)) s.push({tipo:'municao', n:1 + Math.floor(Math.random() * 3)});
    if (sorte(.45)) s.push({tipo:sorte(.5) ? 'agua' : 'refri', n:1});
    if (sorte(.5)) s.push({tipo:['lata', 'pao', 'fruta'][Math.floor(Math.random() * 3)], n:1});
    if (sorte(.12)) s.push({tipo:'cafe', n:1});
    if (sorte(.25)) s.push({tipo:'bandagem', n:1});
    if (sorte(.35)) s.push({tipo:['pano', 'sucata', 'pregos', 'fita'][Math.floor(Math.random() * 4)], n:1 + Math.floor(Math.random() * 2)});
    if (!n.civil) s.push({tipo:'roupa', fac:n.fac, chefe:n.papel === 'chefe', boneco:structuredClone(NPCCena.aparencia(n)), n:1});
    return (n.saque = s);
  }
  function pegar(item){
    const k = corpo.saque.indexOf(item); if (k < 0) return;
    const motivo = porQueNaoCabe(item);
    if (motivo){ f().api.aviso(motivo, 1.6); return; }
    const sobrou = guardar({...item});
    if (sobrou) item.n = sobrou; else corpo.saque.splice(k, 1);
  }
  function corpoPerto(){
    const jog = f().api.jog; let melhor = null, menor = N.alcanceCorpo;
    for (const n of S().lista){
      if (NPCs.vivo(n) || n.saque && !n.saque.length) continue;
      const d = Math.hypot(n.x - jog.x, n.z - jog.z); if (d < menor){ menor = d; melhor = n; }
    }
    return melhor;
  }
  const zumbiEm = raio => mundo().zumbis.some(z => Combate.vivo(z) && Math.hypot(z.x - f().api.jog.x, z.z - f().api.jog.z) < raio);

  /* ---------------------------------------------------------------- dormir */
  function motivoParaNaoDormir(){
    const jog = f().api.jog, j = mundo().jog;
    if (j.morto || j.agarrado) return 'agora não dá';
    if (zumbiEm(N.dormir.perigo)) return 'há zumbis por perto';
    if (S().lista.some(n => NPCs.vivo(n) && (NPCs.emAlerta(n) || n.estado === 'cobrando') && Math.hypot(n.x - jog.x, n.z - jog.z) < 25)) return 'tem gente atrás de você';
    return null;
  }
  function dormir(){
    const m = motivoParaNaoDormir(); if (m){ f().api.aviso('Não dá para dormir: ' + m, 2); return false; }
    if (aberto) abrir(false);
    dormindo = {t:0, de:nec.sono}; return true;
  }
  function acordar(cedo){
    const parte = preso(dormindo.t / N.dormir.dura, 0, 1);
    nec.sono = Math.min(100, dormindo.de + (100 - dormindo.de) * parte);
    nec.fome = Math.max(0, nec.fome - N.dormir.fome * parte); nec.sede = Math.max(0, nec.sede - N.dormir.sede * parte);
    const j = mundo().jog; if (!cedo){ j.folegoMax = Combate.J.folego; }
    dormindo = null; escuro.style.opacity = 0; escuro.hidden = true;
    f().api.aviso(cedo ? 'Você acordou no susto!' : 'Você descansou', 2);
  }
  /* o esforço (carregar tora, por exemplo) gasta fome, sede e sono */
  function esforco(fome, sede, sono){
    if (!RITMO()) return;
    nec.fome = Math.max(0, nec.fome - fome); nec.sede = Math.max(0, nec.sede - sede); nec.sono = Math.max(0, nec.sono - sono);
  }

  /* ---------------------------------------------------------------- a cada quadro */
  function passo(dt){
    const m = mundo(), j = m.jog, est = f().api.estado();
    animar(dt);
    if (j.morto){ if (aberto) abrir(false); if (dormindo) acordar(true); return; }
    const k = RITMO(), economia = 1 - Math.min(.5, bonus('resistencia'));
    if (!dormindo) for (const q of ['fome', 'sede', 'sono']) nec[q] = Math.max(0, nec[q] - 100 / (N.minutos[q] * 60) * k * economia * dt);
    /* o sono tira o teto do fôlego; sede e fome atrapalham a volta e, no zero, tiram vida */
    const teto = (nec.sono >= N.sonoBom ? 1 : N.tetoMinimo + (1 - N.tetoMinimo) * nec.sono / N.sonoBom) * (nec.fome < N.pouco ? .85 : 1);
    j.teto = teto; j.ritmoFolego = (nec.sede < 10 ? .45 : nec.sede < N.pouco ? .7 : 1) * (nec.sono < 25 ? .75 : 1) * (1 + bonus('folego'));
    if (k){ const dano = (nec.sede <= 0 ? N.danoSede : 0) + (nec.fome <= 0 ? N.danoFome : 0); if (dano){ j.vida = Math.max(1, j.vida - dano * dt); } }
    for (const [q, texto] of [['sede', 'Você está com sede'], ['fome', 'Você está com fome'], ['sono', 'Você está com sono: o fôlego não volta todo']]){
      if (nec[q] < N.pouco && !avisados[q]){ avisados[q] = true; f().api.aviso(texto, 2.6); }
      if (nec[q] > N.pouco + 15) avisados[q] = false;
    }
    /* o peso nas pernas: perto do limite não corre; acima dele, anda devagar */
    const parte = pesoTotal() / limite().kg;
    Cena.limitar('peso', parte > 1.001 ? 1.3 : parte > N.pesado ? 2.2 : null);
    /* a arma que veio da mochila só recarrega com a munição que está nela */
    if (armaDaMochila){
      if (est.id !== armaDaMochila.arma){ if ($('arma').value !== armaDaMochila.arma) armaDaMochila = null; }
      else if (est.f.tipo === 'tiro' && armaDaMochila.balas !== undefined){
        if (est.municao > municaoAntes){ const quer = est.municao - municaoAntes, tem = municaoGuardada(); if (quer > tem){ est.municao = municaoAntes + tem; } gastar('municao', Math.min(quer, tem)); }
        municaoAntes = est.municao; armaDaMochila.balas = est.municao;
      }
    }
    if (dormindo){
      dormindo.t += dt; escuro.hidden = false; escuro.style.opacity = Math.min(.94, dormindo.t * 1.2);
      if (zumbiEm(6) || S().lista.some(n => NPCs.vivo(n) && NPCs.emAlerta(n) && Math.hypot(n.x - f().api.jog.x, n.z - f().api.jog.z) < 10)) acordar(true);
      else if (dormindo.t >= N.dormir.dura) acordar(false);
    }
    /* zumbi ou gente atacando fecha a mochila na hora */
    if (aberto && (j.agarrado || zumbiEm(2.2))){ abrir(false); f().api.aviso('Sem tempo para mexer na mochila!', 1.4); anim.u = 0; }
    cobranca();
    if (aberto && corpo && Math.hypot(corpo.n.x - f().api.jog.x, corpo.n.z - f().api.jog.z) > N.alcanceCorpo + .8) abrir(false);
    if ((relogio -= dt) <= 0){ relogio = .25; barras(); if (aberto) desenharBarrasDaMochila(); }
    const c = !aberto && !dormindo && corpoPerto(); revistar.hidden = !c || !!NPCCena.gancho.eventos?.conversando();
  }
  let relogio = 0;

  /* ---------------------------------------------------------------- a animação de abrir */
  function animar(dt){
    const antes = anim.u;
    anim.u = aberto ? Math.min(1, anim.u + dt / N.abre) : Math.max(0, anim.u - dt / N.fecha);
    if (anim.u > 0) anim.t += dt; else anim.t = 0;
    if (antes > 0 && !anim.u) Estande.esconderArma(false);
  }
  const eixo = (n, t) => { const r = [0, 0, 0, Math.cos(t / 2)]; r[n] = Math.sin(t / 2); return r; };
  const mul = (p, o) => [p[3]*o[0] + p[0]*o[3] + p[1]*o[2] - p[2]*o[1], p[3]*o[1] - p[0]*o[2] + p[1]*o[3] + p[2]*o[0],
                         p[3]*o[2] + p[0]*o[1] - p[1]*o[0] + p[2]*o[3], p[3]*o[3] - p[0]*o[0] - p[1]*o[1] - p[2]*o[2]];
  const giro = g => mul(eixo(1, g[1] || 0), mul(eixo(0, g[0] || 0), eixo(2, g[2] || 0)));
  const partes = o => Object.fromEntries(Object.entries(o).map(([n, g]) => [n, giro(g)]));
  function pose(rot){
    if (anim.u <= 0) return null;
    const u = anim.u, t = anim.t;
    const base = {...rot, ...partes({quadril:[0], cintura:[0], torax:[.06], cabeca:[.2], braco_d:[-.05, 0, -.08], antebraco_d:[-.15], braco_e:[-.05, 0, .08], antebraco_e:[-.15], coxa_d:[0, 0, -.05], canela_d:[.04], coxa_e:[0, 0, .05], canela_e:[.04]}), mao_d:[0, 0, 0, 1], mao_e:[0, 0, 0, 1]};
    let alvo;
    if (anim.comMochila){
      /* primeiro leva a mão à alça no ombro; depois se ajoelha com a mochila no chão e mexe dentro */
      const puxando = {...base, ...partes({torax:[.14, .35], cabeca:[.15, -.4], braco_d:[-1.25, .85, .1], antebraco_d:[-1.75], braco_e:[.25, 0, .35], antebraco_e:[-.5]})};
      const mexe = Math.sin(t * 7) * .16, outra = Math.sin(t * 5.3) * .12;
      const ajoelhado = {...base, ...partes({torax:[.5, mexe * .25], cabeca:[.3, outra * .6], coxa_d:[-.35, 0, -.1], canela_d:[1.95], coxa_e:[-1.6, 0, .12], canela_e:[1.75], pe_d:[.5],
        braco_d:[-1.0 + mexe, 0, .14], antebraco_d:[-.6 - mexe], braco_e:[-1.0 - outra, 0, -.14], antebraco_e:[-.7 + outra]})};
      alvo = u < .45 ? Animacao.misturar(base, puxando, suave(u / .3)) : Animacao.misturar(puxando, ajoelhado, suave((u - .45) / .45));
    } else {
      /* sem mochila: as mãos entram nos bolsos da calça e remexem */
      const bolso = {...base, ...partes({torax:[.14, Math.sin(t * 1.7) * .08], cabeca:[.42, Math.sin(t * 1.7) * .3]})};
      const s = Animacao.esqueleto(bolso);
      for (const [lado, sinal] of [['d', -1], ['e', 1]]){
        const vai = Math.sin(t * 6.5 + (sinal > 0 ? 2 : 0));
        const onde = [sinal * .165, -.05 + Math.max(0, vai) * .035, .075 + vai * .015];
        const maoQ = mul(eixo(0, -.2), eixo(2, -sinal * .18));
        Object.assign(bolso, Animacao.braco(lado, s.pos['braco_' + lado], Animacao.punhoPara(onde, maoQ, Animacao.pontoDaPeca('mao_' + lado, ESTRUTURA['mao_' + lado].tam.map(v => v / 2))), [sinal, -.15, -.75], maoQ, s.G.torax));
      }
      alvo = Animacao.misturar(base, bolso, suave(u / .55));
    }
    /* os pés acompanham o chão */
    for (const l of ['d', 'e']) if (!(anim.comMochila && l === 'd' && u > .6)){ const q = mul(mul(alvo.quadril || [0, 0, 0, 1], alvo['coxa_' + l]), alvo['canela_' + l]); alvo['pe_' + l] = [-q[0], -q[1], -q[2], q[3]]; }
    return Animacao.misturar(rot, alvo, suave(Math.min(1, u * 2.4)));
  }
  const rumoDoCorpo = () => Cena.estado()?.rumo ?? f().api.jog.rumo;
  /* a câmera passa para a frente dele, de lado, para dar para ver as mãos (a janela fica à direita) */
  function camera(){
    if (!aberto || anim.u <= 0) return null;
    const j = f().api.jog, r = rumoDoCorpo(), a = r + .62, base = Cena.estado()?.y || 0;
    const quer = {x:j.x + Math.sin(a) * 2.15, z:j.z + Math.cos(a) * 2.15};
    const livre = Math.max(.35, NPCCena.ateOnde(j, 1.2, quer, 1.5) - .05);
    const olho = [j.x + (quer.x - j.x) * livre, base + 1.5, j.z + (quer.z - j.z) * livre];
    const frente = [j.x - olho[0], j.z - olho[2]], n = Math.hypot(...frente) || 1, direita = [-frente[1] / n, frente[0] / n];
    const mira = [j.x + direita[0] * .52 * livre, base + .72, j.z + direita[1] * .52 * livre];
    const dir = mira.map((v, i) => v - olho[i]), d = Math.hypot(...dir) || 1;
    return {olho, dir:dir.map(v => v / d)};
  }
  /* enquanto a mochila está fora das costas, o corpo é desenhado sem ela */
  function dono(){
    if (!(anim.comMochila && anim.u > .2)) return null;
    if (!anim.semAlcas){ const b = f().api.boneco(); b.mochila = SEM_MOCHILA(); anim.semAlcas = {boneco:b, modelos:{}}; }
    return anim.semAlcas;
  }
  function desenharMochilaNaMao(){
    if (!(anim.comMochila && anim.u > .2)) return;
    const api = f().api, j = api.jog, r = rumoDoCorpo(), base = Cena.estado()?.y || 0;
    const frente = [Math.sin(r), Math.cos(r)], direita = [-Math.cos(r), Math.sin(r)];
    /* das costas, passando pelo lado direito, até o chão à frente dele */
    const k = suave((anim.u - .2) / .55);
    const P = [[-.22, 0, .98], [.02, .5, .86], [.55, 0, .02]];            /* [para a frente, para a direita, altura] */
    const q = i => (1 - k) * (1 - k) * P[0][i] + 2 * (1 - k) * k * P[1][i] + k * k * P[2][i];
    const onde = [j.x + frente[0] * q(0) + direita[0] * q(1), base + q(2), j.z + frente[1] * q(0) + direita[1] * q(1)];
    api.desenha(Itens.malhaDe({tipo:'mochila'}), api.matriz(onde, api.qm(api.qy(r + Math.PI * k), api.qx(Math.sin(Math.PI * k) * .5))));
  }

  /* o disfarce: quando alguém cobra o brasão, aparecem as respostas */
  let cobrando = null;
  function cobranca(){
    const n = S().lista.find(x => NPCs.vivo(x) && x.estado === 'cobrando') || null;
    if (n === cobrando){ if (n) caixaCobranca.querySelector('i span').style.width = Math.round(preso(1 - n.tempo / NPCs.N.prazoBrasao, 0, 1) * 100) + '%'; return; }
    cobrando = n; caixaCobranca.hidden = !n; if (!n) return;
    if (aberto) abrir(false);
    Estande.soltarMouse?.();
    const tem = typeof Eventos === 'object' && Eventos && Eventos.nivelDe(n.fac) >= 1;
    caixaCobranca.querySelector('b').textContent = NPCs.nomeDaFaccao(n.fac) + ' quer ver o seu brasão';
    const botoes = caixaCobranca.querySelector('div');
    const opcao = (texto, resposta, classe) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = texto; if (classe) b.className = classe; b.addEventListener('click', () => { b.blur(); responder(resposta); }); return b; };
    botoes.replaceChildren(...[tem ? opcao('1. Mostrar o brasão', 'mostrar', 'sim') : null, opcao((tem ? '2' : '1') + '. “Esqueci no abrigo…”', 'enrolar'), opcao((tem ? '3' : '2') + '. Sacar a arma', 'atacar', 'nao')].filter(Boolean));
  }
  function responder(qual){
    const n = cobrando; if (!n || n.estado !== 'cobrando') return;
    NPCCena.responderBrasao(n, qual);
    cobrando = null; caixaCobranca.hidden = true;
    if (typeof Partida === 'object' && Partida.cheia()) Partida.travar();
  }

  /* ---------------------------------------------------------------- a tela */
  let janela = null, revistar = null, escuro = null, caixaCobranca = null;
  function abrir(sim, deQuem = null){
    if (sim && !aberto){
      if (typeof Lenha === 'object' && Lenha?.carregando()) Lenha.soltar();
      anim.comMochila = !!nasCostas; Estande.esconderArma(true);
    }
    aberto = sim; corpo = sim && deQuem ? {n:deQuem, saque:saqueDe(deQuem)} : null; janela.hidden = !sim; document.body.classList.toggle('mochilaAberta', sim);
    if (sim){ f().api.parar(); Estande.soltarMouse?.(); desenhar(); }
    else if (typeof Partida === 'object' && Partida.cheia() && !mundo().jog.morto) Partida.travar();
  }
  const NOMES_NEC = {fome:'Fome', sede:'Sede', sono:'Sono'};
  function barras(){
    for (const q of ['fome', 'sede', 'sono']){ const el = $('barra_' + q); if (!el) continue; el.style.width = nec[q].toFixed(0) + '%'; el.parentElement.classList.toggle('baixo', nec[q] < N.pouco); }
    const t = $('folegoSono'); if (t) t.style.width = Math.round((1 - (mundo().jog.teto ?? 1)) * 100) + '%';
  }
  const virgula = v => v.toFixed(1).replace('.', ',');
  function desenharBarrasDaMochila(){
    const onde = janela.querySelector('.nec'); if (!onde) return;
    onde.textContent = Object.entries(NOMES_NEC).map(([q, nome]) => nome + ' ' + Math.round(nec[q]) + '%').join('  ·  ') + (mundo().jog.teto < .99 ? '  ·  fôlego volta até ' + Math.round(mundo().jog.teto * 100) + '%' : '');
  }
  function botaoDe(texto, faz){ const b = document.createElement('button'); b.type = 'button'; b.textContent = texto; b.addEventListener('click', () => { b.blur(); faz(); if (aberto) desenhar(); }); return b; }
  function linha(i, botoes){
    const d = document.createElement('div'); d.className = 'item';
    const t = document.createElement('span'); t.textContent = ITENS[i.tipo].icone + ' ' + nomeDoItem(i) + (i.n > 1 ? ' ×' + i.n : '');
    const kg = document.createElement('small'); kg.textContent = virgula(Itens.peso(i)) + ' kg'; t.append(' ', kg); d.append(t);
    for (const [texto, faz] of botoes) d.append(botaoDe(texto, () => faz(i)));
    return d;
  }
  const acaoDe = i => ITENS[i.tipo].usa ? ['Usar', tomar] : i.tipo === 'arma' ? ['Equipar', equiparArma] : i.tipo === 'roupa' ? ['Vestir', vestir] : i.tipo === 'mochila' ? ['Pôr nas costas', porNasCostas] : i.tipo === 'livro' ? ['Ler', ler] : null;
  function desenhar(){
    const cx = janela.querySelector('.corpo'), mo = janela.querySelector('.minha'), L = limite(), p = pesoTotal();
    janela.querySelector('h3 span').textContent = (nasCostas ? 'Mochila' : 'Bolsos') + ' (' + itens.length + '/' + L.lugares + ')';
    const barra = janela.querySelector('.peso i'); barra.style.width = Math.min(100, p / L.kg * 100) + '%'; barra.className = p > L.kg ? 'demais' : p > L.kg * N.pesado ? 'muito' : '';
    janela.querySelector('.peso b').textContent = virgula(p) + ' de ' + virgula(L.kg) + ' kg' + (p > L.kg ? ' · pesado demais: anda devagar' : p > L.kg * N.pesado ? ' · pesado: não corre' : '');
    desenharBarrasDaMochila();
    cx.hidden = !corpo;
    if (corpo){
      const t = document.createElement('h4'); t.textContent = 'No corpo: ' + NPCs.nomeDaFaccao(corpo.n.fac) + ', ' + NPCs.NOME_PAPEL[corpo.n.papel];
      const tudo = botaoDe('Pegar tudo', () => { for (const i of [...corpo.saque]) pegar(i); }); tudo.className = 'tudo';
      const vazio = document.createElement('p'); vazio.textContent = 'Nada mais aqui.';
      cx.replaceChildren(t, ...corpo.saque.map(i => linha(i, [['Pegar', pegar]])), corpo.saque.length ? tudo : vazio);
    }
    const veste = document.createElement('p'); veste.className = 'veste';
    veste.textContent = 'Vestindo: ' + (vestida ? nomeDoItem(vestida) : 'suas roupas') + ' · Na mão: ' + nomeDaArma($('arma').value) + ' ';
    if (vestida) veste.append(botaoDe('Tirar a roupa', () => vestir(null)));
    if (nasCostas) veste.append(botaoDe('Deixar a mochila', tirarDasCostas));
    const lista = itens.map(i => linha(i, [acaoDe(i), ['Largar', largar], i.n > 1 ? ['Largar 1', largarUm] : null].filter(Boolean)));
    if (tabuas()){
      const d = document.createElement('div'); d.className = 'item'; const t = document.createElement('span'); t.textContent = '🪵 Tábuas ×' + tabuas();
      const kg = document.createElement('small'); kg.textContent = virgula(tabuas() * N.tabua) + ' kg'; t.append(' ', kg); d.append(t, botaoDe('Largar 1', () => Cena.madeira(-1))); lista.push(d);
    }
    if (!lista.length){ const v = document.createElement('p'); v.textContent = nasCostas ? 'A mochila está vazia.' : 'Os bolsos estão vazios.'; lista.push(v); }
    mo.replaceChildren(veste, ...lista);
  }
  function montarTela(){
    const tela = document.querySelector('.tela');
    janela = document.createElement('div'); janela.id = 'mochila'; janela.hidden = true;
    janela.innerHTML = '<h3><span>Mochila</span><button type="button" class="dormirBt">😴 Dormir</button><button type="button" class="fechar" aria-label="Fechar">✕</button></h3><div class="peso"><i></i><b></b></div><p class="nec"></p><div class="corpo"></div><div class="minha"></div>';
    janela.querySelector('.fechar').addEventListener('click', () => abrir(false));
    janela.querySelector('.dormirBt').addEventListener('click', () => dormir());
    const bt = document.createElement('button'); bt.type = 'button'; bt.id = 'abrirMochila'; bt.textContent = '🎒 Mochila (I)';
    bt.addEventListener('click', () => { bt.blur(); Arena.liberarJogo(); abrir(!aberto); });
    revistar = document.createElement('button'); revistar.type = 'button'; revistar.id = 'revistarCorpo'; revistar.hidden = true; revistar.textContent = 'E: revistar o corpo';
    revistar.addEventListener('click', () => { revistar.blur(); const c = corpoPerto(); if (c) abrir(true, c); });
    escuro = document.createElement('div'); escuro.id = 'escuroDoSono'; escuro.hidden = true; escuro.textContent = 'dormindo…';
    caixaCobranca = document.createElement('div'); caixaCobranca.id = 'cobrancaBrasao'; caixaCobranca.hidden = true; caixaCobranca.innerHTML = '<b></b><i><span></span></i><div></div>';
    for (const el of [janela, bt, revistar, caixaCobranca]){ for (const t of ['pointerdown', 'mousedown', 'click', 'wheel']) el.addEventListener(t, e => e.stopPropagation()); tela.append(el); }
    tela.append(escuro);
    const barrasHud = $('barras');
    if (barrasHud){
      for (const [q, nome] of Object.entries(NOMES_NEC)){
        const l = document.createElement('label'); l.textContent = nome;
        const b = document.createElement('div'); b.className = 'barra ' + q; b.innerHTML = '<span id="barra_' + q + '"></span>';
        barrasHud.append(l, b);
      }
      const em = document.createElement('em'); em.id = 'folegoSono'; em.title = 'Sono: este pedaço do fôlego não volta';
      $('barraFolego')?.parentElement.append(em);
    }
  }
  /* teclas: I abre a mochila; E revista; nas respostas do brasão, 1 a 3 */
  for (const tipo of ['keydown', 'keyup']) addEventListener(tipo, e => {
    if (e.target?.matches?.('input[type=text], input[type=number], textarea') || NPCCena.gancho.eventos?.conversando()) return;
    const k = e.key.toLowerCase(), aperta = tipo === 'keydown' && !e.repeat;
    if (cobrando && /^[1-9]$/.test(k)){ e.stopImmediatePropagation(); if (aperta) caixaCobranca.querySelectorAll('button')[Number(k) - 1]?.click(); return; }
    if (k === 'i' && !e.ctrlKey){ e.stopImmediatePropagation(); if (aperta){ Arena.liberarJogo(); abrir(!aberto); } return; }
    if (aberto){ e.stopImmediatePropagation(); if (aperta && (k === 'escape' || k === 'e')) abrir(false); return; }
    if (k === 'e' && aperta){ const c = corpoPerto(); if (c && !zumbiEm(1.8)){ e.stopImmediatePropagation(); abrir(true, c); } }
  }, true);

  const estilo = document.createElement('style');
  estilo.textContent = `.arena #barras .barra.fome span{background:#c8873a}.arena #barras .barra.sede span{background:#3aa0d6}.arena #barras .barra.sono span{background:#8d7ad9}
    .barra.folego #folegoSono,#folegoSono{position:absolute;right:0;top:0;height:100%;width:0;background:repeating-linear-gradient(45deg,#4b3f7a 0 4px,#241e3d 4px 8px)}
    #abrirMochila{position:absolute;right:12px;bottom:84px;z-index:4;background:rgba(23,23,26,.86);color:#fff;border:1px solid rgba(255,255,255,.35);padding:8px 12px;font:800 13px Inter,system-ui,sans-serif;cursor:pointer}
    body.celular #abrirMochila{right:auto;left:10px;bottom:auto;top:112px;font-size:12px}
    #revistarCorpo{position:absolute;left:50%;top:136px;transform:translateX(-50%);z-index:4;background:var(--laranja);color:#17171a;border:0;padding:8px 14px;font:800 13px Inter,system-ui,sans-serif;cursor:pointer}
    #mochila{position:absolute;right:8px;top:50%;transform:translateY(-50%);width:min(440px,60%);max-height:calc(100% - 20px);overflow:auto;z-index:9;background:rgba(17,17,20,.93);color:#f5f5ef;border-top:4px solid var(--laranja);padding:10px 12px;font:13px Inter,system-ui,sans-serif}
    @media(max-width:620px){#mochila{width:calc(100% - 16px);top:auto;bottom:8px;transform:none;max-height:62%}}
    #mochila h3{display:flex;gap:8px;align-items:center;font-size:15px;margin:0 0 4px}#mochila h3 span{margin-right:auto}#mochila h4{margin:6px 0;color:var(--laranja);font-size:12.5px}
    #mochila .peso{position:relative;height:18px;background:rgba(255,255,255,.12);margin:2px 0 6px}#mochila .peso i{display:block;height:100%;background:#35c768}#mochila .peso i.muito{background:#e8b81e}#mochila .peso i.demais{background:#e0453a}
    #mochila .peso b{position:absolute;left:6px;top:1px;font-size:11.5px;color:#fff;text-shadow:0 0 3px #000}
    #mochila button{background:#2a2a30;color:#fff;border:1px solid rgba(255,255,255,.25);padding:4px 8px;font:700 12px Inter,system-ui,sans-serif;cursor:pointer}#mochila button:hover{background:var(--laranja);color:#17171a}
    #mochila .nec{color:#cfcfcf;margin:0 0 6px;font-size:12px}#mochila .item{display:flex;gap:5px;align-items:center;flex-wrap:wrap;border-top:1px solid rgba(255,255,255,.12);padding:5px 0}#mochila .item span{margin-right:auto}#mochila .item small{color:#a9a9ad}
    #mochila .corpo{border:1px solid rgba(241,106,50,.6);padding:4px 8px 8px;margin-bottom:8px}#mochila .tudo{margin-top:6px;width:100%}
    #escuroDoSono{position:absolute;inset:0;z-index:7;background:#05060c;color:#b9c0e8;display:flex;align-items:center;justify-content:center;font:800 22px Inter,system-ui,sans-serif;opacity:0;pointer-events:none}
    #cobrancaBrasao{position:absolute;left:50%;bottom:10px;transform:translateX(-50%);width:min(460px,calc(100% - 16px));z-index:8;background:rgba(17,17,20,.95);color:#fff;border-top:4px solid #e0453a;padding:10px 12px;font:14px Inter,system-ui,sans-serif}
    #cobrancaBrasao i{display:block;height:6px;background:rgba(255,255,255,.15);margin:7px 0}#cobrancaBrasao i span{display:block;height:100%;background:#e0453a}
    #cobrancaBrasao button{display:block;width:100%;text-align:left;margin-top:4px;background:#2a2a30;color:#fff;border:1px solid rgba(255,255,255,.25);padding:7px 10px;font:700 13px Inter,system-ui,sans-serif;cursor:pointer}
    #cobrancaBrasao button.sim{border-color:#35c768}#cobrancaBrasao button.nao{border-color:#e0453a}
    body.conversando #abrirMochila,body.conversando #revistarCorpo,body.mochilaAberta #revistarCorpo{display:none}
    #mochila[hidden],#revistarCorpo[hidden],#escuroDoSono[hidden],#cobrancaBrasao[hidden]{display:none}`;
  document.head.append(estilo);

  const COMECO = () => [{tipo:'agua', n:1}, {tipo:'refri', n:1}, {tipo:'lata', n:1}, {tipo:'pao', n:1}, {tipo:'bandagem', n:1}];
  function zerar(){
    if (aberto) abrir(false); anim = {u:0, comMochila:false, t:0, semAlcas:null}; Estande.esconderArma(false);
    dormindo = null; if (escuro) escuro.hidden = true; cobrando = null; if (caixaCobranca) caixaCobranca.hidden = true;
    itens = COMECO(); nec = {fome:100, sede:100, sono:100}; avisados = {}; armaDaMochila = null;
    /* começa com mochila só se o personagem criado já usa uma; senão há uma no chão, perto do começo */
    vestida = null; Estande.vestir(null);
    const original = f().api.boneco().mochila;
    nasCostas = original && original.estilo && original.estilo !== 'nenhum' ? {visual:{...original}} : null;
    barras();
  }
  const gancho = {
    passo, pose, camera, dono,
    animando:() => anim.u > 0,
    ocupado:() => aberto || !!dormindo || anim.u > .25,
    disfarce:() => vestida?.fac || null,
    zerar,
  };
  montarTela(); zerar(); NPCCena.gancho.vida = gancho;
  NPCCena.gancho.extras.push({desenhar:desenharMochilaNaMao});
  $('invRitmo')?.addEventListener('change', () => $('invRitmo').blur());
  /* o botão "Dormir" do painel passa a ser este */
  $('dormir')?.addEventListener('click', e => { e.stopImmediatePropagation(); Arena.liberarJogo(); dormir(); $('dormir').blur(); }, true);
  $('invTeste')?.addEventListener('click', () => { $('invTeste').blur(); nec = {fome:22, sede:18, sono:20}; barras(); f().api.aviso('Fome, sede e sono baixos (teste)', 1.6); });
  return {N, ITENS, gancho, abrir, dormir, guardar, receber, contar, gastar, esforco, porQueNaoCabe, pode, pegar, tomar, vestir, equiparArma, porNasCostas, saqueDe, corpoPerto, responder, pesoTotal, limite,
    temMochila:() => !!nasCostas, itens:() => itens, redesenhar:() => { if (aberto) desenhar(); },
    estado:() => ({itens, nec, vestida, aberto, corpo, dormindo, armaDaMochila}), definir:v => Object.assign(nec, v)};
})();
