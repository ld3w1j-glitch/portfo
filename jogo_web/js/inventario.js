/* INVENTÁRIO no estilo do DayZ, com fome, sede, sono, doença, revista de corpos e a cobrança do brasão.
   - Não há "mochila mágica": o espaço vem das peças vestidas (blusa, calça, colete, cinto, bolsa de perna, bota e
     mochila), cada uma com a própria grade. Arma comprida vai nos ombros. Cada item ocupa um tamanho.
   - A tela tem três colunas: o que está PERTO (ou no corpo), o que você VESTE e as GRADES. Arraste, ou clique no item.
   - Comida tem estado em %: quanto pior, menos enche e maior o risco de adoecer. Doença trava parte da barra de vida
     e só passa com remédio, que leva alguns minutos para fazer efeito.
   O catálogo fica em itens.js e as peças em pecas.js. As reações ao disfarce são decididas em npcs.js.
   Todos os números são provisórios. O inventário vale por partida. Carregado depois de itens.js. */
const Inventario = (() => {
  if (typeof NPCCena !== 'object' || !NPCCena || typeof Itens !== 'object' || !Itens) return null;
  const $ = id => document.getElementById(id);
  const preso = (v, a, b) => Math.max(a, Math.min(b, v));
  const suave = x => { const t = preso(x, 0, 1); return t * t * (3 - 2 * t); };
  const N = {
    /* peso carregado, em quilos (conta o que está dentro e o que se veste) */
    semCorrer:24, devagar:34, maximo:48,
    tabua:.8,
    /* minutos para cada barra ir de cheia a vazia, no ritmo normal */
    minutos:{fome:22, sede:15, sono:30}, ritmos:{normal:1, rapido:8, parado:0},
    sonoBom:60, tetoMinimo:.45,                    /* abaixo de 60 de sono o fôlego deixa de voltar todo; no zero volta só 45% */
    pouco:30, danoSede:.35, danoFome:.2,           /* vida por segundo com a barra zerada */
    dormir:{dura:5, fome:12, sede:18, perigo:15},
    alcanceCorpo:1.7,
    abre:.95, fecha:.6,                            /* segundos da animação de abrir e de fechar */
    /* comida abaixo deste estado pode fazer mal; quanto da barra de vida cada grau de doença trava */
    comidaSegura:65, chanceDeAdoecer:.75, travaDaVida:[0, 18, 34, 50],
  };
  const ITENS = Itens.CAT;
  const RITMO = () => N.ritmos[$('invRitmo')?.value] ?? 1;
  const bonus = chave => typeof Progressao === 'object' && Progressao ? Progressao.bonus(chave) : 0;
  const criativo = () => typeof Modo === 'object' && Modo.criativo;

  /* as grades são preenchidas nesta ordem */
  const COM_GRADE = ['calca', 'camisa', 'cinto', 'colete', 'coxa', 'calcado', 'mochila'];
  const NAS_COSTAS = ['mochila'];
  let eq = {}, ombros = [null, null], naMao = null, original = null;
  let nec = {fome:100, sede:100, sono:100}, mal = {grau:0, trata:null}, municaoAntes = 0;
  let aberto = false, corpo = null, dormindo = null, avisados = {}, apodrece = 0, aparenciaAntes = null;
  /* a animação: u vai de 0 (fechada) a 1 (aberta) */
  let anim = {u:0, comMochila:false, t:0, semAlcas:null};
  const f = () => NPCCena.ferramentas();
  const mundo = () => f().mundo();
  const S = () => NPCCena.estado();
  const aviso = (t, d = 1.6) => f().api.aviso(t, d);

  /* ---------------------------------------------------------------- onde as coisas estão */
  const gradeDe = slot => {
    const p = eq[slot], g = p && Pecas.grade(p); if (!g) return null;
    /* bolsos bem arrumados: uma fileira a mais na blusa e na calça */
    return {w:g[0], h:g[1] + (slot === 'camisa' || slot === 'calca' ? bonus('bolsos') : 0)};
  };
  const containers = () => COM_GRADE.filter(s => gradeDe(s)).map(slot => ({slot, ...gradeDe(slot), itens:eq[slot].carga || (eq[slot].carga = [])}));
  const vestidas = () => Pecas.SLOTS.map(s => eq[s.id]).filter(Boolean);
  const guardados = () => [...containers().flatMap(c => c.itens), ...ombros.filter(Boolean)];
  const tabuas = () => Cena.mochila()?.madeira || 0;
  const pesoNaMao = () => naMao && $('arma').value === naMao.arma ? Itens.peso(naMao) : 0;
  /* o que se veste (com o que há dentro), os ombros, a mão e as tábuas amarradas */
  const pesoTotal = () => vestidas().reduce((s, p) => s + Itens.peso(p), 0) + ombros.filter(Boolean).reduce((s, i) => s + Itens.peso(i), 0) + pesoNaMao() + tabuas() * N.tabua;
  const folgaDePeso = () => N.maximo + bonus('carga') - pesoTotal();
  const limite = () => ({kg:N.maximo + bonus('carga'), semCorrer:N.semCorrer + bonus('carga'), devagar:N.devagar + bonus('carga')});

  /* o tamanho do item, deitado (r = 1) ou em pé */
  const medida = (i, r) => { const [w, h] = Itens.tamanho(i); return r ? [h, w] : [w, h]; };
  function cabeEm(cont, i, x, y, r, ignora = null){
    const [w, h] = medida(i, r);
    if (x < 0 || y < 0 || x + w > cont.w || y + h > cont.h) return false;
    return cont.itens.every(o => { if (o === i || o === ignora) return true; const [ow, oh] = medida(o, o.gr); return x + w <= o.gx || o.gx + ow <= x || y + h <= o.gy || o.gy + oh <= y; });
  }
  function vagaEm(cont, i){
    for (const r of [0, 1]) for (let y = 0; y < cont.h; y++) for (let x = 0; x < cont.w; x++) if (cabeEm(cont, i, x, y, r)) return {x, y, r};
    return null;
  }
  const cheia = i => !!i.carga?.length;
  function achar(i){
    if (cheia(i)) return null;                           /* peça com coisas dentro não cabe dentro de outra */
    for (const cont of containers()){ if (eq[cont.slot] === i) continue; const v = vagaEm(cont, i); if (v) return {cont, ...v}; }
    return null;
  }
  const mesmo = (a, b) => a.tipo === b.tipo && Itens.junta(a) > 1 && a.n < Itens.junta(a);
  const ombroLivre = () => ombros.findIndex(o => !o);
  const servenoOmbro = i => i.tipo === 'arma';

  function porQueNaoCabe(item){
    const um = {...item, n:1};
    if (!criativo() && Itens.peso(um) > folgaDePeso() + 1e-6) return 'Peso demais: largue alguma coisa antes';
    if (item.tipo === 'peca' && !eq[item.slot]) return null;
    if (guardados().some(o => mesmo(o, item))) return null;
    if (achar(um)) return null;
    if (servenoOmbro(item) && ombroLivre() >= 0) return null;
    if (item.tipo === 'peca' && cheia(item)) return 'Está com coisas dentro: arraste para o lugar de vestir, ou esvazie antes';
    return containers().length ? 'Não há espaço: libere a grade ou consiga um colete ou uma mochila' : 'Você não tem onde guardar: ache uma roupa com bolsos ou uma mochila';
  }
  const pode = item => !porQueNaoCabe(item);
  /* guarda o que couber (peso e espaço) e devolve quantos ficaram de fora. Peça de um lugar vazio já é vestida */
  function guardar(item){
    let resta = item.n || 1;
    const quantosNoPeso = criativo() ? resta : Math.max(0, Math.floor((folgaDePeso() + 1e-6) / Math.max(.001, Itens.peso({...item, n:1}))));
    let podem = Math.min(resta, quantosNoPeso); const sobra = resta - podem;
    if (podem && item.tipo === 'peca' && !eq[item.slot]){ const p = {...item, n:1}; delete p.gx; eq[item.slot] = p; mudouAparencia(); return sobra + podem - 1; }
    for (const o of guardados()) if (podem && mesmo(o, item)){ const q = Math.min(podem, Itens.junta(o) - o.n); o.n += q; podem -= q; }
    while (podem > 0){
      const q = Math.min(podem, Itens.junta(item)), novo = {...item, n:q}, v = achar(novo);
      if (v){ Object.assign(novo, {gx:v.x, gy:v.y, gr:v.r}); v.cont.itens.push(novo); podem -= q; continue; }
      const k = ombroLivre();
      if (servenoOmbro(item) && k >= 0){ ombros[k] = {...item, n:1}; podem -= 1; continue; }
      break;
    }
    return sobra + podem;
  }
  /* o que o jogo entrega (recompensa, fabricação): o que não couber fica no chão */
  function receber(item){
    const um = Itens.novo(item.tipo, {n:1, ...item}), sobrou = guardar(um);
    if (sobrou){ Itens.largarNaFrente({...um, n:sobrou}); aviso('Não coube tudo: ficou no chão', 1.6); }
    if (aberto) desenhar();
  }
  const contar = tipo => tipo === 'tabua' ? tabuas() : guardados().filter(i => i.tipo === tipo).reduce((s, i) => s + i.n, 0);

  /* onde um item está: devolve uma função que o tira de lá */
  function lugarDe(i){
    for (const c of containers()){ const k = c.itens.indexOf(i); if (k >= 0) return {tipo:'grade', slot:c.slot, tirar:() => c.itens.splice(c.itens.indexOf(i), 1)}; }
    for (const s of Pecas.SLOTS) if (eq[s.id] === i) return {tipo:'slot', slot:s.id, tirar:() => { delete eq[s.id]; }};
    const o = ombros.indexOf(i); if (o >= 0) return {tipo:'ombro', k:o, tirar:() => { ombros[o] = null; }};
    if (corpo?.saque.includes(i)) return {tipo:'corpo', tirar:() => { const k = corpo.saque.indexOf(i); if (k >= 0) corpo.saque.splice(k, 1); }};
    if (Itens.lista().includes(i)) return {tipo:'chao', tirar:() => Itens.tirar(i)};
    return null;
  }
  const deFora = l => l && (l.tipo === 'chao' || l.tipo === 'corpo');
  function remover(i, q = 1){ const l = lugarDe(i); if (!l) return false; if (i.n > q) i.n -= q; else { l.tirar(); if (l.tipo === 'slot') mudouAparencia(); } return true; }
  function gastar(tipo, q){
    if (tipo === 'tabua'){ Cena.madeira(-Math.min(q, tabuas())); return; }
    /* gasta primeiro o que está em pior estado */
    for (const i of guardados().filter(x => x.tipo === tipo).sort((a, b) => (a.pct ?? 100) - (b.pct ?? 100))){ if (q <= 0) break; const t = Math.min(q, i.n); remover(i, t); q -= t; }
  }
  const municaoGuardada = () => contar('municao');
  const nomeDaArma = id => ARMAS[id]?.nome || (id === 'nenhum' ? 'Mãos livres' : id);

  /* ---------------------------------------------------------------- vestir, tirar, largar */
  const SEM_MOCHILA = () => ({estilo:'nenhum', cor:'#6F6A4C', camo:false});
  function vestirVisual(){
    if (!original) return;
    Estande.vestir(Pecas.compor(original, eq)); anim.semAlcas = null;
  }
  function mudouAparencia(){
    vestirVisual();
    /* com outra aparência, quem tinha descoberto o disfarce volta a se enganar (ou não) */
    const agora = Pecas.disfarce(eq);
    if (agora !== aparenciaAntes){ aparenciaAntes = agora; S().disfarceQuebrado = {}; for (const n of S().lista){ n.reparo = 0; n.liberado = false; } }
  }
  /* o que sai do corpo vai para a grade; se não couber, fica no chão com o que tiver dentro */
  function devolver(item){
    const v = achar(item);
    if (v){ Object.assign(item, {gx:v.x, gy:v.y, gr:v.r}); v.cont.itens.push(item); return true; }
    if (item.tipo === 'arma' && ombroLivre() >= 0){ ombros[ombroLivre()] = item; return true; }
    Itens.largarNaFrente(item); return false;
  }
  function vestir(i){
    const l = lugarDe(i); if (!l || i.tipo !== 'peca') return false;
    if (deFora(l) && !criativo() && Itens.peso(i) > folgaDePeso()){ aviso('Peso demais para vestir isso'); return false; }
    const antiga = eq[i.slot];
    l.tirar(); delete i.gx; eq[i.slot] = i;
    if (antiga && antiga !== i && !devolver(antiga)) aviso('O que você vestia ficou no chão');
    mudouAparencia(); aviso('Vestiu: ' + Itens.nome(i), 1.4); return true;
  }
  function tirar(slot){
    const p = eq[slot]; if (!p) return;
    delete eq[slot];
    if (!devolver(p)) aviso(Itens.nome(p) + (cheia(p) ? ' ficou no chão, com o que estava dentro' : ' ficou no chão'), 2);
    mudouAparencia();
  }
  function largar(i){
    const l = lugarDe(i); if (!l || l.tipo === 'chao') return;
    l.tirar(); Itens.largarNaFrente(i); if (l.tipo === 'slot') mudouAparencia();
    aviso('No chão: ' + Itens.nome(i), 1);
  }
  const largarUm = i => { if (i.n <= 1) return largar(i); i.n--; Itens.largarNaFrente({...i, n:1}); };
  function pegar(i){
    const l = lugarDe(i); if (!deFora(l)) return false;
    const motivo = porQueNaoCabe(i); if (motivo){ aviso(motivo, 2); return false; }
    l.tirar();
    const copia = l.tipo === 'chao' ? Itens.solto(i) : {...i}, sobrou = guardar(copia);
    if (sobrou){ const resto = {...copia, n:sobrou}; if (l.tipo === 'corpo') corpo.saque.push(resto); else Itens.largarNaFrente(resto); }
    f().api.tocar('material', [f().api.jog.x, 1, f().api.jog.z], 'nenhum');
    return true;
  }

  /* ---------------------------------------------------------------- a arma na mão */
  function trocarNaMao(id){ const sel = $('arma'); sel.value = id; sel.dispatchEvent(new Event('change')); aplicarMods(naMao && naMao.arma === id ? naMao.mods : null); }
  /* as quatro peças da arma na mão são as que estão guardadas nela */
  const PECAS_DA_ARMA = ['mira', 'ponta', 'baixo', 'carregador'];
  function aplicarMods(mods){
    let mudou = null;
    for (const slot of PECAS_DA_ARMA){
      const s = $('peca_' + slot); if (!s) continue;
      const quer = mods?.[slot] || 'nenhum', antes = s.value;
      s.value = quer; if (s.value !== quer) s.value = 'nenhum';
      if (s.value !== antes) mudou = s;
    }
    mudou?.dispatchEvent(new Event('change'));
  }
  const cabeNa = (arma, i) => typeof modServe === 'function' && modServe(arma, i.slot, i.mod);
  function instalar(i){
    const item = itemDaMao();
    if (!item){ aviso('Ponha na mão a arma onde quer instalar', 2.2); return false; }
    if (!cabeNa(naMao.arma, i)){ aviso('Não encaixa em: ' + nomeDaArma(naMao.arma), 2.2); return false; }
    const velha = naMao.mods?.[i.slot];
    naMao.mods = {...(naMao.mods || {}), [i.slot]:i.mod};
    remover(i, 1);
    if (velha) receber({tipo:'acessorio', slot:i.slot, mod:velha, n:1});
    aplicarMods(naMao.mods);
    aviso('Instalado na ' + nomeDaArma(naMao.arma) + ': ' + Itens.nome(i), 2.4); return true;
  }
  /* tira tudo o que está preso na arma e guarda */
  function tirarPecas(i){
    const mods = i.mods || {}; delete i.mods;
    if (naMao && i.arma === naMao.arma && !lugarDe(i)){ delete naMao.mods; aplicarMods(null); }
    for (const [slot, mod] of Object.entries(mods)) receber({tipo:'acessorio', slot, mod, n:1});
  }
  function itemDaMao(){ return naMao && $('arma').value === naMao.arma ? {...naMao, balas:naMao.balas !== undefined ? f().api.estado().municao : undefined} : null; }
  function equiparArma(i){
    const sel = $('arma'); if (![...sel.options].some(o => o.value === i.arma)){ aviso('Essa arma não dá para equipar'); return; }
    const l = lugarDe(i); if (!l) return;
    const antiga = itemDaMao();
    l.tirar(); delete i.gx; naMao = null;
    if (antiga && !devolver(antiga)) aviso('A arma que estava na mão ficou no chão');
    naMao = {...i, n:1};
    trocarNaMao(i.arma);
    /* a troca de arma é na hora: as balas são as que estavam nela */
    const e = f().api.estado(); if (i.balas !== undefined && e.id === i.arma){ e.municao = Math.min(i.balas, e.f.pente || i.balas); municaoAntes = e.municao; }
    aviso('Na mão: ' + nomeDaArma(i.arma), 1.4);
  }
  function guardarDaMao(noChao = false){
    const item = itemDaMao();
    if (item){ naMao = null; if (noChao) Itens.largarNaFrente(item); else if (!devolver(item)) aviso('Não coube: ficou no chão'); }
    naMao = null; if ($('arma').value !== 'nenhum') trocarNaMao('nenhum');
  }

  /* ---------------------------------------------------------------- comer, beber, remédio e doença */
  const VIRA_LATA = ['lata', 'refri', 'sardinha', 'milho', 'energetico'], VIRA_GARRAFA = ['agua', 'cha', 'cafe'];
  const tetoDaVida = () => {
    if (!mal.grau) return 100;
    const teto = 100 - N.travaDaVida[mal.grau];
    return mal.trata ? teto + (100 - teto) * preso(mal.trata.t / mal.trata.dura, 0, 1) : teto;
  };
  function adoecer(graus, motivo){
    if (criativo()) return;
    mal.grau = preso(mal.grau + graus, 1, 3); mal.trata = null;
    aviso('🤒 ' + (motivo || 'Você passou mal') + ': a vida não volta além de ' + Math.round(tetoDaVida()) + '% até tomar remédio', 4);
  }
  const doente = () => mal.grau > 0 || mundo().jog.doenca > 0;
  function comecarTratamento(dura){
    if (mundo().jog.doenca > 0 && !mal.grau) mal.grau = Math.min(2, mundo().jog.doenca);
    mal.trata = {t:0, dura:dura * (1 - Math.min(.5, bonus('medicina')))};
    aviso('💊 O remédio começou a agir: leva cerca de ' + Math.ceil(mal.trata.dura / 60) + ' min para curar de todo', 3.4);
  }
  /* comer, beber, remédio e curativo primeiro são feitos no corpo (consumo.js); o item só é gasto no fim.
     Sem a animação (ou item sem gesto), vale na hora, como antes */
  function tomar(i){
    const d = Itens.def(i), jeito = typeof Consumo === 'object' && Consumo && (d.usa || d.tratamento) ? Consumo.jeitoDe(i.tipo, d) : null;
    if (!jeito) return consumir(i);
    if (d.tratamento && !doente()){ aviso('Você não está doente: guarde o remédio'); return; }
    if (d.tratamento && mal.trata){ aviso('O remédio anterior ainda está fazendo efeito'); return; }
    if (Consumo.ativo()){ aviso('Termine o que está fazendo primeiro', 1.4); return; }
    if (Consumo.comecar({tipo:i.tipo, jeito, nome:d.nome, fim:() => { if (lugarDe(i) || i === naMao) consumir(i); else aviso('O item não está mais com você', 1.6); }}) && aberto) abrir(false);
  }
  function consumir(i){
    const d = Itens.def(i), j = mundo().jog;
    if (d.tratamento){
      if (!doente()){ aviso('Você não está doente: guarde o remédio'); return; }
      if (mal.trata){ aviso('O remédio anterior ainda está fazendo efeito'); return; }
      const eraGarrafa = VIRA_GARRAFA.includes(i.tipo);
      remover(i, 1); comecarTratamento(d.tratamento); if (eraGarrafa) receber({tipo:'garrafa_vazia'});
      return;
    }
    if (!d.usa) return;
    const pct = d.comida ? i.pct ?? 100 : 100, rende = d.comida ? .25 + .75 * pct / 100 : 1;
    for (const [k, v] of Object.entries(d.usa)){
      if (k === 'vida') j.vida = Math.min(tetoDaVida(), j.vida + v * (1 + bonus('curativo')));
      else nec[k] = preso(nec[k] + v * (v > 0 ? rende : 1), 0, 100);
    }
    const tipo = i.tipo;
    remover(i, 1);
    f().api.tocar('material', [f().api.jog.x, 1.2, f().api.jog.z], 'nenhum');
    let passouMal = false;
    if (d.comida && pct < N.comidaSegura){
      const chance = (N.comidaSegura - pct) / N.comidaSegura * N.chanceDeAdoecer * (d.risco ?? 1) * (1 - Math.min(.8, bonus('estomago')));
      if (Math.random() < chance){ passouMal = true; adoecer(pct < 25 || (d.risco || 1) > 2.5 ? 2 : 1, d.nome + ' ' + Itens.estadoDe(pct)[0] + ' fez mal'); }
    } else if (d.comida && d.risco > 2.5 && Math.random() < .3 * (1 - Math.min(.8, bonus('estomago')))){ passouMal = true; adoecer(1, d.nome + ' fez mal'); }
    if (!passouMal) aviso(d.nome + (d.comida ? ' (' + Math.round(pct) + '%)' : '') + (rende < .7 ? ': encheu pouco' : ''), 1.6);
    if (VIRA_LATA.includes(tipo)) receber({tipo:'lata_vazia'});
    else if (VIRA_GARRAFA.includes(tipo)) receber({tipo:'garrafa_vazia'});
  }
  function ler(i){
    if (typeof Progressao !== 'object' || !Progressao){ aviso('Ainda não dá para ler'); return; }
    if (Progressao.lerLivro(i)) remover(i, 1);
  }
  function montarNoChao(i){
    if (typeof Energia !== 'object' || !Energia){ aviso('Ainda não dá para montar'); return; }
    if (Energia.montar(ITENS[i.tipo].monta)){ remover(i, 1); abrir(false); }
  }

  /* ---------------------------------------------------------------- o que há num corpo */
  const sorte = p => Math.random() < p;
  const achado = (tipo, n = 1) => { const pct = Itens.pctAchado(tipo); return {tipo, n, ...(pct !== undefined ? {pct} : {})}; };
  const um = lista => lista[Math.floor(Math.random() * lista.length)];
  function saqueDe(n){
    if (n.saque) return n.saque;
    const s = [];
    if (n.arma && n.arma !== 'nenhum') s.push({tipo:'arma', arma:n.arma, n:1, ...(n.arma === 'pistola' ? {balas:Math.max(0, n.municao)} : {})});
    if (n.arma === 'pistola' && sorte(.55)) s.push({tipo:'municao', n:1 + Math.floor(Math.random() * 3)});
    /* o chip das torretas: quem manda sempre leva; um soldado, de vez em quando */
    if (!n.civil && Itens.CAT['chip_' + n.fac] && (n.papel === 'chefe' || n.elite || n.chefao || sorte(.12))) s.push({tipo:'chip_' + n.fac, n:1});
    if (sorte(.4)) s.push(achado(um(['agua', 'refri', 'suco'])));
    if (sorte(.5)) s.push(achado(um(['lata', 'sardinha', 'pao', 'fruta', 'biscoito', 'carne', 'rapadura', 'chocolate'])));
    if (sorte(.22)) s.push({tipo:'bandagem', n:1});
    if (sorte(.08)) s.push({tipo:'remedio', n:1});
    if (sorte(.45)) s.push({tipo:um(['pano', 'sucata', 'pregos', 'fita', 'linha', 'pilha']), n:1 + Math.floor(Math.random() * 2)});
    /* tudo o que ele veste dá para levar: o que se vê no corpo é o que está na lista. O npc-cena.js usa n.vestia para despir o corpo */
    n.vestia = Pecas.doBoneco(NPCCena.aparencia(n), {fac:n.civil ? null : n.fac, chefe:n.papel === 'chefe' || !!n.elite});
    s.push(...n.vestia);
    return (n.saque = s);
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
    const m = motivoParaNaoDormir(); if (m){ aviso('Não dá para dormir: ' + m, 2); return false; }
    if (aberto) abrir(false);
    dormindo = {t:0, de:nec.sono}; return true;
  }
  function acordar(cedo){
    const parte = preso(dormindo.t / N.dormir.dura, 0, 1);
    nec.sono = Math.min(100, dormindo.de + (100 - dormindo.de) * parte);
    nec.fome = Math.max(0, nec.fome - N.dormir.fome * parte); nec.sede = Math.max(0, nec.sede - N.dormir.sede * parte);
    const j = mundo().jog; if (!cedo){ j.folegoMax = Combate.J.folego; }
    dormindo = null; escuro.style.opacity = 0; escuro.hidden = true;
    aviso(cedo ? 'Você acordou no susto!' : 'Você descansou', 2);
  }
  /* o esforço (carregar tora, por exemplo) gasta fome, sede e sono */
  function esforco(fome, sede, sono){
    if (!RITMO() || criativo()) return;
    nec.fome = Math.max(0, nec.fome - fome); nec.sede = Math.max(0, nec.sede - sede); nec.sono = Math.max(0, nec.sono - sono);
  }

  /* ---------------------------------------------------------------- a cada quadro */
  function passo(dt){
    const m = mundo(), j = m.jog, est = f().api.estado();
    animar(dt);
    if (j.morto){ if (aberto) abrir(false); if (dormindo) acordar(true); return; }
    if (criativo()){
      /* no criativo nada machuca nem acaba */
      j.vida = 100; j.folego = j.folegoMax; j.doenca = 0; j.infectado = false; j.teto = 1; j.ritmoFolego = 1; nec = {fome:100, sede:100, sono:100}; mal = {grau:0, trata:null};
      if (Cena.mochila() && tabuas() < 99) Cena.madeira(99 - tabuas());
      const a = Cena.armadilhas(); if (a && Object.values(a.estoque).some(v => v < 1)) Armadilhas.repor(a);
      Cena.limitar('peso', null);
    } else {
      const k = RITMO(), economia = 1 - Math.min(.5, bonus('resistencia'));
      if (!dormindo) for (const q of ['fome', 'sede', 'sono']) nec[q] = Math.max(0, nec[q] - 100 / (N.minutos[q] * 60) * k * economia * dt);
      /* o sono tira o teto do fôlego; sede e fome atrapalham a volta e, no zero, tiram vida */
      const teto = (nec.sono >= N.sonoBom ? 1 : N.tetoMinimo + (1 - N.tetoMinimo) * nec.sono / N.sonoBom) * (nec.fome < N.pouco ? .85 : 1);
      j.teto = teto; j.ritmoFolego = (nec.sede < 10 ? .45 : nec.sede < N.pouco ? .7 : 1) * (nec.sono < 25 ? .75 : 1) * (1 + bonus('folego')) * (mal.grau ? 1 - mal.grau * .1 : 1);
      if (k){ const dano = (nec.sede <= 0 ? N.danoSede : 0) + (nec.fome <= 0 ? N.danoFome : 0); if (dano){ j.vida = Math.max(1, j.vida - dano * dt); } }
      /* a doença trava a parte de cima da barra de vida; só o remédio, com o tempo, devolve */
      if (mal.trata && (mal.trata.t += dt * Math.max(1, k)) >= mal.trata.dura){ mal = {grau:0, trata:null}; j.doenca = 0; aviso('Você está curado: a vida volta por inteiro', 3); }
      if (mal.grau){ j.vida = Math.min(j.vida, tetoDaVida()); if (mal.grau >= 2 && !mal.trata) j.doenca = Math.max(j.doenca, 1); }
      for (const [q, texto] of [['sede', 'Você está com sede'], ['fome', 'Você está com fome'], ['sono', 'Você está com sono: o fôlego não volta todo']]){
        if (nec[q] < N.pouco && !avisados[q]){ avisados[q] = true; aviso(texto, 2.6); }
        if (nec[q] > N.pouco + 15) avisados[q] = false;
      }
      /* o peso nas pernas */
      const p = pesoTotal(), L = limite();
      Cena.limitar('peso', p > L.devagar ? 1.3 : p > L.semCorrer ? 2.2 : null);
      /* o que é fresco estraga com o tempo */
      if ((apodrece += dt) >= 10){ Itens.envelhecer([...vestidas(), ...ombros.filter(Boolean)], apodrece / 60 / .8 * Math.max(0, Math.min(1, k))); apodrece = 0; }
    }
    /* a arma que veio do inventário só recarrega com a munição que está nele */
    if (naMao){
      if (est.id !== naMao.arma){ if ($('arma').value !== naMao.arma) naMao = null; }
      else if (est.f.tipo === 'tiro' && naMao.balas !== undefined){
        if (!criativo() && est.municao > municaoAntes){ const quer = est.municao - municaoAntes, tem = municaoGuardada(); if (quer > tem){ est.municao = municaoAntes + tem; } gastar('municao', Math.min(quer, tem)); }
        municaoAntes = est.municao; naMao.balas = est.municao;
      }
    }
    if (dormindo){
      dormindo.t += dt; escuro.hidden = false; escuro.style.opacity = Math.min(.94, dormindo.t * 1.2);
      if (zumbiEm(6) || S().lista.some(n => NPCs.vivo(n) && NPCs.emAlerta(n) && Math.hypot(n.x - f().api.jog.x, n.z - f().api.jog.z) < 10)) acordar(true);
      else if (dormindo.t >= N.dormir.dura) acordar(false);
    }
    /* zumbi em cima fecha o inventário na hora */
    if (aberto && !criativo() && (j.agarrado || zumbiEm(2.2))){ abrir(false); aviso('Sem tempo para mexer nas coisas!', 1.4); anim.u = 0; }
    cobranca();
    if (aberto && corpo && Math.hypot(corpo.n.x - f().api.jog.x, corpo.n.z - f().api.jog.z) > N.alcanceCorpo + .8) corpo = null;
    if ((relogio -= dt) <= 0){ relogio = .25; barras(); if (aberto){ desenharNecessidades(); if (!arrasto && assinatura() !== ultimaAssinatura) desenhar(); } }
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
  /* a câmera passa para a frente dele, de lado, e o deixa à esquerda: o inventário ocupa a direita */
  function camera(){
    if (!aberto || anim.u <= 0) return null;
    const j = f().api.jog, r = rumoDoCorpo(), a = r + .62, base = Cena.estado()?.y || 0;
    const quer = {x:j.x + Math.sin(a) * 2.3, z:j.z + Math.cos(a) * 2.3};
    const livre = Math.max(.35, NPCCena.ateOnde(j, 1.2, quer, 1.5) - .05);
    const olho = [j.x + (quer.x - j.x) * livre, base + 1.5, j.z + (quer.z - j.z) * livre];
    const frente = [j.x - olho[0], j.z - olho[2]], n = Math.hypot(...frente) || 1, direita = [-frente[1] / n, frente[0] / n];
    const mira = [j.x + direita[0] * .95 * livre, base + .72, j.z + direita[1] * .95 * livre];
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
    if (!(anim.comMochila && anim.u > .2 && eq.mochila)) return;
    const api = f().api, j = api.jog, r = rumoDoCorpo(), base = Cena.estado()?.y || 0;
    const frente = [Math.sin(r), Math.cos(r)], direita = [-Math.cos(r), Math.sin(r)];
    /* das costas, passando pelo lado direito, até o chão à frente dele */
    const k = suave((anim.u - .2) / .55);
    const P = [[-.22, 0, .98], [.02, .5, .86], [.55, 0, .02]];            /* [para a frente, para a direita, altura] */
    const q = i => (1 - k) * (1 - k) * P[0][i] + 2 * (1 - k) * k * P[1][i] + k * k * P[2][i];
    const onde = [j.x + frente[0] * q(0) + direita[0] * q(1), base + q(2), j.z + frente[1] * q(0) + direita[1] * q(1)];
    api.desenha(Itens.malhaDe(eq.mochila), api.matriz(onde, api.qm(api.qy(r + Math.PI * k), api.qx(Math.sin(Math.PI * k) * .5))));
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
    const opcao = (texto, resposta, classe) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = texto; if (classe) b.className = classe; b.addEventListener('click', () => { b.blur(); typeof resposta === 'function' ? resposta() : responder(resposta); }); return b; };
    /* sem o brasão, dá para tentar na lábia: três jeitos, com a chance conforme o carisma (carisma.js) */
    const K = typeof Carisma === 'object' && Carisma ? Carisma : null;
    const labia = K ? ['amistoso', 'direto', 'esperto'].map(tom => {
      const frase = K.dito(CARISMA_FALAS.assuntos.blefe[tom], K.nivel(n.fac)), chance = K.chance('blefe', tom, K.ctxDe(n), n.duvidou ? -12 : 0);
      return opcao(K.TONS[tom] + ': “' + frase + '” — ' + chance + '%', () => tentarBlefe(tom));
    }) : [opcao('“Esqueci no abrigo…”', 'enrolar')];
    const lista = [tem ? opcao('Mostrar o brasão', 'mostrar', 'sim') : null, ...labia, opcao('Sacar a arma', 'atacar', 'nao')].filter(Boolean);
    lista.forEach((b, i) => { b.textContent = (i + 1) + '. ' + b.textContent; });
    botoes.replaceChildren(...lista);
    if (K) caixaCobranca.querySelector('b').textContent += ' · seu carisma: ' + K.nivel(n.fac) + ' de 10';
  }
  /* colou: passa. Não colou: com carisma de médio para cima ele ainda dá uma segunda chance; com carisma baixo, vem para cima */
  function tentarBlefe(tom){
    const n = cobrando, K = Carisma, A = CARISMA_FALAS.assuntos.blefe; if (!n || n.estado !== 'cobrando') return;
    const r = K.tentar(n, 'blefe', tom, n.duvidou ? -12 : 0);
    if (r.ok) return responder('convenceu', A.deu);
    if (!n.duvidou && r.carisma >= 6){ n.duvidou = true; return responder('duvidou', A.quase); }
    responder('enrolar', A.nao);
  }
  function responder(qual, texto){
    const n = cobrando; if (!n || n.estado !== 'cobrando') return;
    NPCCena.responderBrasao(n, qual, texto);
    cobrando = null; caixaCobranca.hidden = true;
    if (qual !== 'duvidou' && typeof Partida === 'object' && Partida.cheia()) Partida.travar();
  }

  /* ================================================================ a tela */
  let janela = null, revistar = null, escuro = null, caixaCobranca = null, avisoDoente = null;
  let selecionado = null, arrasto = null, ultimoClique = {i:null, t:0}, abaEsquerda = 'perto', categoria = 'Comida', busca = '', ultimaAssinatura = '';
  const CASA = 27;                                   /* o lado de cada quadrado da grade, em pixels */
  const virgula = v => v.toFixed(1).replace('.', ',');
  const el = (tag, classe, texto) => { const x = document.createElement(tag); if (classe) x.className = classe; if (texto !== undefined) x.textContent = texto; return x; };
  const botao = (texto, faz) => { const b = el('button', '', texto); b.type = 'button'; b.addEventListener('click', () => { b.blur(); faz(); if (aberto) desenhar(); }); return b; };

  function abrir(sim, deQuem = null){
    if (sim && !aberto){
      if (typeof Lenha === 'object' && Lenha?.carregando()) Lenha.soltar();
      anim.comMochila = NAS_COSTAS.some(s => eq[s]); Estande.esconderArma(true); selecionado = null;
    }
    if (!sim) pararDeArrastar();
    aberto = sim; corpo = sim && deQuem ? {n:deQuem, saque:saqueDe(deQuem)} : null; janela.hidden = !sim; document.body.classList.toggle('mochilaAberta', sim);
    if (sim){ abaEsquerda = 'perto'; f().api.parar(); Estande.soltarMouse?.(); desenhar(); }
    else if (typeof Partida === 'object' && Partida.cheia() && !mundo().jog.morto) Partida.travar();
  }
  const NOMES_NEC = {fome:'Fome', sede:'Sede', sono:'Sono'};
  function barras(){
    for (const q of ['fome', 'sede', 'sono']){ const x = $('barra_' + q); if (!x) continue; x.style.width = nec[q].toFixed(0) + '%'; x.parentElement.classList.toggle('baixo', nec[q] < N.pouco); }
    const t = $('folegoSono'); if (t) t.style.width = Math.round((1 - (mundo().jog.teto ?? 1)) * 100) + '%';
    const v = $('vidaDoente'); if (v) v.style.width = Math.round(100 - tetoDaVida()) + '%';
    if (avisoDoente){
      const resta = mal.trata ? Math.max(0, mal.trata.dura - mal.trata.t) : 0;
      avisoDoente.hidden = !mal.grau;
      if (mal.grau) avisoDoente.textContent = mal.trata ? '💊 Remédio fazendo efeito: falta ' + Math.floor(resta / 60) + ':' + String(Math.ceil(resta % 60) % 60).padStart(2, '0') : '🤒 Doente: a vida vai até ' + Math.round(tetoDaVida()) + '% · tome remédio';
    }
  }
  function desenharNecessidades(){
    const onde = janela.querySelector('.nec'); if (!onde) return;
    onde.textContent = Object.entries(NOMES_NEC).map(([q, nome]) => nome + ' ' + Math.round(nec[q]) + '%').join(' · ') + (mal.grau ? ' · ' + (mal.trata ? 'tratando' : 'DOENTE') + ' (vida até ' + Math.round(tetoDaVida()) + '%)' : '');
  }
  /* muda quando muda o que está por perto: aí a tela é redesenhada */
  const assinatura = () => Itens.emVolta(f().api.jog.x, f().api.jog.z).map(o => o.uid + ':' + o.n).join(',') + '|' + (corpo ? corpo.saque.length : '') + '|' + guardados().length + '|' + tabuas();

  /* ---- um item desenhado como um bloco da grade, ou como uma linha */
  function bloco(i, [w, h]){
    const b = el('div', 'bloco' + (i === selecionado ? ' marcado' : ''));
    b.style.width = w * CASA - 2 + 'px'; b.style.height = h * CASA - 2 + 'px';
    b.title = Itens.nome(i);
    b.append(el('em', '', Itens.icone(i)));
    if (w > 1) b.append(el('span', '', i.tipo === 'peca' ? Pecas.NOME_DO_SLOT[i.slot] : Itens.nome(i)));
    if (i.n > 1) b.append(el('b', '', '×' + i.n));
    if (i.pct !== undefined){ const p = el('i', '', Math.round(i.pct) + '%'); p.style.background = Itens.estadoDe(i.pct)[1]; b.append(p); }
    if (cheia(i)) b.append(el('b', 'dentro', '▣' + i.carga.length));
    ligarItem(b, i);
    return b;
  }
  function linha(i){
    const d = el('div', 'linha' + (i === selecionado ? ' marcado' : ''));
    d.append(el('em', '', Itens.icone(i)));
    const t = el('span', '', Itens.nome(i) + (i.n > 1 ? ' ×' + i.n : ''));
    const [w, h] = Itens.tamanho(i);
    const s = el('small', '', virgula(Itens.peso(i)) + ' kg · ' + w + '×' + h + (cheia(i) ? ' · com ' + i.carga.length + ' dentro' : ''));
    if (i.pct !== undefined){ const p = el('i', '', Math.round(i.pct) + '%'); p.style.background = Itens.estadoDe(i.pct)[1]; s.append(' ', p); }
    t.append(s); d.append(t); ligarItem(d, i);
    return d;
  }

  /* ---- a coluna da esquerda: perto, corpo e (no criativo) o catálogo */
  function colunaPerto(){
    const partes_ = [];
    if (corpo){
      partes_.push(el('h4', '', 'No corpo: ' + NPCs.nomeDaFaccao(corpo.n.fac) + ', ' + (corpo.n.titulo || NPCs.NOME_PAPEL[corpo.n.papel])));
      for (const i of corpo.saque) partes_.push(linha(i));
      partes_.push(corpo.saque.length ? botao('Pegar o que couber', () => { for (const i of [...corpo.saque]) if (!porQueNaoCabe(i)) pegar(i); }) : el('p', 'nota', 'Nada mais aqui.'));
    }
    partes_.push(el('h4', '', 'No chão, ao alcance'));
    const perto = Itens.emVolta(f().api.jog.x, f().api.jog.z);
    for (const i of perto) partes_.push(linha(i));
    if (!perto.length) partes_.push(el('p', 'nota', 'Nada por perto. Arraste um item para cá para largar.'));
    return partes_;
  }
  function catalogo(){
    const itensDe = filtro => Object.keys(ITENS).filter(t => filtro(ITENS[t], t)).map(t => Itens.novo(t, {n:Math.min(Itens.junta({tipo:t}), t === 'municao' ? 10 : 5)}));
    const FORA = ['montao', 'arma', 'peca_de_roupa', 'acessorio'];
    const roupas = () => {
      const lista = [], cores = id => Object.fromEntries(Object.entries(ROUPAS[id].cores).map(([k, v]) => [k, v[1]]));
      for (const [tabela, slot] of [[CHAPEUS, 'cabeca'], [COLETES, 'colete'], [MOCHILAS, 'mochila']]) for (const id of Object.keys(tabela)) if (id !== 'nenhum') lista.push(Pecas.nova(slot, {dados:{estilo:id, cor:slot === 'mochila' ? '#6F6A4C' : '#4B5340', camo:false, visao:true, fones:false, goggles:false}}));
      lista.push(Pecas.nova('cinto', {dados:{cor:'#55523A'}}), Pecas.nova('coxa', {dados:{cor:'#55523A'}}), Pecas.nova('luvas', {dados:{estilo:'taticas', cor:'#39413A'}}), Pecas.nova('joelhos', {dados:{cor:'#39413A'}}), Pecas.nova('cotovelos', {dados:{cor:'#39413A'}}), Pecas.nova('calcado', {cor:'#4A3426', bota:true}), Pecas.nova('calcado', {cor:'#F16A32', bota:false}),
        Pecas.nova('rosto', {dados:{mascara:{usa:true, cor:'#6E6A5E'}, facial:{estilo:'nenhum', cor:'#1B1C20'}}}));
      for (const id of Object.keys(ROUPAS)) if (!Pecas.semRoupa(id)) lista.push(Pecas.nova('camisa', {estilo:id, cores:cores(id)}), Pecas.nova('calca', {estilo:id, cores:cores(id)}));
      /* peças que identificam uma facção, para testar o disfarce */
      for (const fac of NPCs.IDS) if (typeof FACCOES === 'object' && FACCOES[fac]) lista.push(Pecas.nova('camisa', {estilo:'casual', cores:{...cores('casual'), camisa:FACCOES[fac].cores[1]}, emblema:{estilo:fac, grande:true}, fac}));
      return lista;
    };
    const CATEGORIAS = {
      'Comida':() => itensDe(d => d.comida), 'Materiais':() => itensDe(d => d.material), 'Remédios':() => itensDe((d, t) => d.tratamento || t === 'bandagem' || t === 'kit'),
      'Armas':() => Object.keys(ARMAS).map(a => ({tipo:'arma', arma:a, n:1, ...(a === 'pistola' ? {balas:8} : {})})),
      'Acessórios':() => ['mira', 'ponta', 'baixo', 'carregador'].flatMap(slot => Object.keys(MODS_ARMA?.[slot] || {}).map(mod => ({tipo:'acessorio', slot, mod, n:1}))),
      'Roupas':roupas, 'Montar':() => itensDe(d => d.monta), 'Outros':() => itensDe((d, t) => !d.comida && !d.material && !d.tratamento && !d.monta && !d.missao && !FORA.includes(t) && t !== 'bandagem' && t !== 'kit' && t !== 'livro'),
    };
    const topo = el('div', 'categorias');
    for (const c of Object.keys(CATEGORIAS)){ const b = botao(c, () => { categoria = c; }); if (c === categoria) b.classList.add('ativa'); topo.append(b); }
    const campo = el('input'); campo.type = 'text'; campo.placeholder = 'procurar…'; campo.value = busca;
    const lista = el('div');
    const encher = () => {
      const todas = (CATEGORIAS[categoria] || CATEGORIAS.Comida)().filter(i => !busca || Itens.nome(i).toLowerCase().includes(busca.toLowerCase()));
      lista.replaceChildren(...todas.map(i => { const d = el('div', 'linha'); d.append(el('em', '', Itens.icone(i)), el('span', '', Itens.nome(i)), botao('Pegar', () => receber(structuredClone(i)))); return d; }));
    };
    campo.addEventListener('input', () => { busca = campo.value; encher(); });
    encher();
    return [el('p', 'nota', 'Criativo: o que você pega vai para o inventário (ou para o chão, se não couber).'), topo, campo, lista];
  }

  /* ---- a coluna do meio: o que se veste, os ombros e a mão */
  function lugarDeVestir(rotulo, i, dados){
    const d = el('div', 'vaga' + (i ? '' : ' vazia') + (i && i === selecionado ? ' marcado' : ''));
    Object.assign(d.dataset, dados);
    d.append(el('label', '', rotulo));
    if (i){ const t = el('span', '', Itens.icone(i) + ' ' + Itens.nome(i)); const g = i.tipo === 'peca' && Pecas.grade(i); if (g) t.append(el('small', '', ' ' + g[0] + '×' + g[1])); d.append(t); ligarItem(d, i); }
    else d.append(el('span', '', '—'));
    return d;
  }
  function colunaVeste(){
    const lista = Pecas.SLOTS.map(s => lugarDeVestir(s.nome, eq[s.id], {alvo:'slot', slot:s.id}));
    lista.push(el('h4', '', 'Armas'));
    ombros.forEach((a, k) => lista.push(lugarDeVestir('Ombro ' + (k + 1), a, {alvo:'ombro', k})));
    const id = $('arma').value, mao = el('div', 'vaga' + (id === 'nenhum' ? ' vazia' : ''));
    mao.dataset.alvo = 'mao';
    mao.append(el('label', '', 'Na mão'), el('span', '', nomeDaArma(id)));
    if (id !== 'nenhum') mao.append(botao('Guardar', () => guardarDaMao(false)), botao('Largar', () => guardarDaMao(true)));
    lista.push(mao);
    return lista;
  }

  /* ---- a coluna da direita: a grade de cada peça */
  function colunaGrades(){
    const lista = [];
    for (const c of containers()){
      const usadas = c.itens.reduce((s, i) => { const [w, h] = medida(i, i.gr); return s + w * h; }, 0);
      const titulo = el('h4', '', Itens.nome(eq[c.slot])); titulo.append(el('small', '', ' ' + usadas + '/' + c.w * c.h));
      const g = el('div', 'grade'); g.style.width = c.w * CASA + 1 + 'px'; g.style.height = c.h * CASA + 1 + 'px'; g.style.backgroundSize = CASA + 'px ' + CASA + 'px';
      Object.assign(g.dataset, {alvo:'grade', slot:c.slot});
      for (const i of c.itens){ const b = bloco(i, medida(i, i.gr)); b.style.left = i.gx * CASA + 1 + 'px'; b.style.top = i.gy * CASA + 1 + 'px'; g.append(b); }
      lista.push(titulo, g);
    }
    if (!lista.length) lista.push(el('p', 'nota', 'Nenhuma peça com bolsos. Vista uma blusa, uma calça, um colete ou uma mochila.'));
    if (tabuas()){ const d = el('div', 'linha'); d.append(el('em', '', '🪵'), el('span', '', 'Tábuas amarradas ×' + tabuas() + ' · ' + virgula(tabuas() * N.tabua) + ' kg'), botao('Largar 1', () => Cena.madeira(-1))); lista.push(d); }
    return lista;
  }

  /* ---- embaixo: o item escolhido e o que dá para fazer com ele */
  function acoesDe(i){
    const l = lugarDe(i), d = Itens.def(i), a = [];
    if (!l) return a;
    if (deFora(l)) a.push(['Pegar', () => pegar(i)]);
    if (i.tipo === 'peca'){ if (l.tipo === 'slot') a.push(['Tirar', () => tirar(l.slot)]); else a.push(['Vestir', () => vestir(i)]); }
    else if (i.tipo === 'arma'){ a.push(['Pôr na mão', () => equiparArma(i)]); if (i.mods && Object.keys(i.mods).length) a.push(['Tirar os acessórios', () => tirarPecas(i)]); }
    else if (!deFora(l)){
      if (d.usa || d.tratamento) a.push([d.tratamento ? 'Tomar' : d.comida ? 'Comer ou beber' : 'Usar', () => tomar(i)]);
      if (i.tipo === 'livro') a.push(['Ler', () => ler(i)]);
      if (d.monta) a.push(['Montar aqui', () => montarNoChao(i)]);
      if (d.embaralha && typeof Torretas === 'object' && Torretas) a.push(['Ligar ou desligar', () => { abrir(false); Torretas.alternar(); }]);
      if (d.drone && typeof DroneFPV === 'object' && DroneFPV) a.push(['Usar o drone', () => { abrir(false); DroneFPV.ligar(i.tipo); }]);
      if (d.acessorio) a.push(['Instalar na arma da mão', () => instalar(i)]);
    }
    if (typeof Materiais === 'object' && Materiais?.podeDesmontar(i) && !deFora(l)) a.push([i.tipo === 'peca' ? 'Rasgar / desmontar' : 'Desmontar', () => Materiais.desmontar(i)]);
    if (l.tipo === 'grade') a.push(['Girar', () => girar(i)]);
    if (l.tipo !== 'chao') a.push(['Largar', () => largar(i)]);
    if (i.n > 1 && !deFora(l)) a.push(['Largar 1', () => largarUm(i)]);
    return a;
  }
  function girar(i){
    const l = lugarDe(i); if (l?.tipo !== 'grade') return;
    const c = containers().find(x => x.slot === l.slot), r = i.gr ? 0 : 1;
    if (cabeEm(c, i, i.gx, i.gy, r)) i.gr = r;
    else { for (let y = 0; y < c.h; y++) for (let x = 0; x < c.w; x++) if (cabeEm(c, i, x, y, r)){ Object.assign(i, {gx:x, gy:y, gr:r}); return; } aviso('Não cabe girado aí'); }
  }
  function detalhe(){
    const i = selecionado && lugarDe(selecionado) ? selecionado : (selecionado = null);
    if (!i) return [el('span', 'nota', 'Clique num item para ver o que dá para fazer. Duplo clique usa, veste ou pega. Arraste para mudar de lugar (R ou botão direito giram).')];
    const d = Itens.def(i), [w, h] = Itens.tamanho(i), texto = el('div');
    texto.append(el('b', '', Itens.icone(i) + ' ' + Itens.nome(i) + (i.n > 1 ? ' ×' + i.n : '')));
    const info = [virgula(Itens.peso(i)) + ' kg', 'ocupa ' + w + '×' + h];
    const g = i.tipo === 'peca' && Pecas.grade(i); if (g) info.push('guarda ' + g[0] + '×' + g[1]);
    if (i.pct !== undefined) info.push('estado ' + Math.round(i.pct) + '% (' + Itens.estadoDe(i.pct)[0] + ')' + (i.pct < N.comidaSegura ? ' · pode fazer mal' : ''));
    if (d.usa) info.push(Object.entries(d.usa).map(([k, v]) => (v > 0 ? '+' : '') + Math.round(v * (d.comida && v > 0 && k !== 'vida' ? .25 + .75 * (i.pct ?? 100) / 100 : 1)) + ' ' + ({fome:'fome', sede:'sede', sono:'sono', vida:'vida'}[k] || k)).join(', '));
    if (d.tratamento) info.push('cura a doença em cerca de ' + Math.round(d.tratamento / 60) + ' min');
    if (d.drone && typeof DroneFPV === 'object' && DroneFPV) info.push(DroneFPV.ficha(i.tipo));
    if (d.acessorio && typeof MODS_ARMA === 'object'){ const m = MODS_ARMA[i.slot]?.[i.mod]; if (m?.ideia) info.push(m.ideia); const mao = itemDaMao(); info.push(mao ? (cabeNa(mao.arma, i) ? 'encaixa na arma da mão' : 'não encaixa na arma da mão') : 'serve em armas de tiro e bestas'); }
    if (i.tipo === 'arma' && i.mods) info.push('com: ' + Object.entries(i.mods).map(([s, m]) => MODS_ARMA?.[s]?.[m]?.nome || m).join(', '));
    texto.append(el('span', '', info.join(' · ')));
    if (d.material && d.onde) texto.append(el('span', 'nota', 'Onde achar: ' + d.onde));
    const acoes = el('div', 'acoes'); for (const [t, faz] of acoesDe(i)) acoes.append(botao(t, faz));
    return [texto, acoes];
  }

  function desenhar(){
    if (!aberto) return;
    const p = pesoTotal(), L = limite();
    const barra = janela.querySelector('.peso i'); barra.style.width = Math.min(100, p / L.kg * 100) + '%'; barra.className = p > L.devagar ? 'demais' : p > L.semCorrer ? 'muito' : '';
    janela.querySelector('.peso b').textContent = virgula(p) + ' kg' + (criativo() ? ' (criativo: sem limite)' : ' de ' + virgula(L.kg) + (p > L.devagar ? ' · pesado demais: anda devagar' : p > L.semCorrer ? ' · pesado: não corre' : ''));
    desenharNecessidades();
    const esquerda = janela.querySelector('.perto'), meio = janela.querySelector('.veste'), direita = janela.querySelector('.grades'), baixo = janela.querySelector('.detalhe');
    const rolagens = [esquerda, meio, direita].map(x => x.scrollTop);
    const abas = el('div', 'categorias');
    if (criativo()) for (const [id, nome] of [['perto', 'Perto'], ['criativo', 'Catálogo']]){ const b = botao(nome, () => { abaEsquerda = id; }); if (abaEsquerda === id) b.classList.add('ativa'); abas.append(b); }
    esquerda.replaceChildren(abas, ...(criativo() && abaEsquerda === 'criativo' ? catalogo() : colunaPerto()));
    meio.replaceChildren(el('h4', '', 'Vestindo'), ...colunaVeste());
    direita.replaceChildren(...colunaGrades());
    baixo.replaceChildren(...detalhe());
    [esquerda, meio, direita].forEach((x, k) => { x.scrollTop = rolagens[k]; });
    ultimaAssinatura = assinatura();
  }

  /* ---------------------------------------------------------------- clicar e arrastar */
  const padraoDe = i => { const a = acoesDe(i); return a.find(([t]) => t !== 'Largar' && t !== 'Girar') || null; };
  function ligarItem(elemento, i){
    elemento.classList.add('pegavel');
    elemento.addEventListener('contextmenu', ev => { ev.preventDefault(); girar(i); desenhar(); });
    elemento.addEventListener('pointerdown', ev => {
      if (ev.button !== 0 || ev.target.closest('button')) return;
      ev.preventDefault();
      arrasto = {i, x:ev.clientX, y:ev.clientY, r:i.gr || 0, andando:false, fantasma:null, id:ev.pointerId};
    });
  }
  function fantasma(){
    if (!arrasto) return;
    const [w, h] = medida(arrasto.i, arrasto.r);
    if (!arrasto.fantasma){ arrasto.fantasma = el('div'); arrasto.fantasma.id = 'fantasmaDoItem'; document.body.append(arrasto.fantasma); }
    const g = arrasto.fantasma; g.textContent = Itens.icone(arrasto.i); g.style.width = w * CASA + 'px'; g.style.height = h * CASA + 'px'; g.style.left = arrasto.ax - CASA / 2 + 'px'; g.style.top = arrasto.ay - CASA / 2 + 'px';
  }
  function pararDeArrastar(){ arrasto?.fantasma?.remove(); arrasto = null; }
  addEventListener('pointermove', ev => {
    if (!arrasto) return;
    arrasto.ax = ev.clientX; arrasto.ay = ev.clientY;
    if (!arrasto.andando && Math.hypot(ev.clientX - arrasto.x, ev.clientY - arrasto.y) < 6) return;
    arrasto.andando = true; fantasma();
  });
  addEventListener('pointercancel', pararDeArrastar);
  addEventListener('pointerup', ev => {
    if (!arrasto) return;
    const a = arrasto; pararDeArrastar();
    if (!aberto) return;
    if (!a.andando){
      const agora = performance.now();
      if (ultimoClique.i === a.i && agora - ultimoClique.t < 380){ ultimoClique = {i:null, t:0}; selecionado = a.i; padraoDe(a.i)?.[1](); }
      else { ultimoClique = {i:a.i, t:agora}; selecionado = a.i; }
      desenhar(); return;
    }
    const alvo = document.elementFromPoint(ev.clientX, ev.clientY);
    soltarEm(a, alvo, ev.clientX, ev.clientY); desenhar();
  });
  function soltarEm(a, alvo, px, py){
    const i = a.i, l = lugarDe(i); if (!l || !alvo) return;
    selecionado = i;
    const destino = alvo.closest('[data-alvo]');
    if (!destino){
      if (alvo.closest('#inventario .perto') && l.tipo !== 'chao') largar(i);
      return;
    }
    const {alvo:tipo, slot, k} = destino.dataset;
    if (tipo === 'slot'){
      if (i.tipo === 'peca' && i.slot === slot){ if (eq[slot] !== i) vestir(i); }
      else if (eq[slot] && eq[slot] !== i && Pecas.grade(eq[slot])){ const c = containers().find(x => x.slot === slot), v = c && vagaEm(c, i); if (v) porNaGrade(i, l, c, v.x, v.y, v.r); else aviso('Não cabe aí'); }
      else aviso('Isso não se veste nesse lugar');
      return;
    }
    if (tipo === 'ombro'){
      if (i.tipo !== 'arma'){ aviso('No ombro só vai arma'); return; }
      const n = Number(k), outra = ombros[n]; if (outra === i) return;
      if (deFora(l) && !criativo() && Itens.peso(i) > folgaDePeso()){ aviso('Peso demais'); return; }
      l.tirar(); ombros[n] = i; delete i.gx;
      if (outra) devolver(outra);
      return;
    }
    if (tipo === 'mao'){ if (i.tipo === 'arma') equiparArma(i); else aviso('Só arma vai na mão'); return; }
    if (tipo === 'grade'){
      const c = containers().find(x => x.slot === slot); if (!c) return;
      const caixa_ = destino.getBoundingClientRect();
      porNaGrade(i, l, c, Math.floor((px - caixa_.left) / CASA), Math.floor((py - caixa_.top) / CASA), a.r);
    }
  }
  function porNaGrade(i, l, c, x, y, r){
    if (eq[c.slot] === i){ aviso('Não dá para guardar a peça dentro dela mesma'); return; }
    if (cheia(i)){ aviso('Esvazie a peça antes de guardar dentro de outra'); return; }
    if (deFora(l) && !criativo() && Itens.peso(i) > folgaDePeso()){ aviso('Peso demais'); return; }
    const em = c.itens.find(o => { if (o === i) return false; const [w, h] = medida(o, o.gr); return x >= o.gx && x < o.gx + w && y >= o.gy && y < o.gy + h; });
    if (em && mesmo(em, i)){ const q = Math.min(i.n, Itens.junta(em) - em.n); em.n += q; if (i.n > q) i.n -= q; else { l.tirar(); if (l.tipo === 'slot') mudouAparencia(); } return; }
    /* o lugar soltado; se não couber ali, tenta o quadrado encostado na borda */
    const [w, h] = medida(i, r), tentativas = [[x, y], [Math.min(x, c.w - w), Math.min(y, c.h - h)], [x - Math.floor(w / 2), y - Math.floor(h / 2)]];
    const certa = tentativas.find(([a, b]) => cabeEm(c, i, a, b, r));
    if (!certa){ aviso('Não cabe aí'); return; }
    l.tirar();
    const posto = l.tipo === 'chao' ? Itens.solto(i) : i;
    Object.assign(posto, {gx:certa[0], gy:certa[1], gr:r}); c.itens.push(posto); selecionado = posto;
    if (l.tipo === 'slot') mudouAparencia();
  }

  function montarTela(){
    const tela = document.querySelector('.tela');
    janela = el('div'); janela.id = 'inventario'; janela.hidden = true;
    janela.innerHTML = '<div class="cabeca"><b>Inventário</b><div class="peso"><i></i><b></b></div><button type="button" class="dormirBt">😴 Dormir</button><button type="button" class="fechar" aria-label="Fechar">✕</button><p class="nec"></p></div><div class="colunas"><div class="perto"></div><div class="veste"></div><div class="grades"></div></div><div class="detalhe"></div>';
    janela.querySelector('.fechar').addEventListener('click', () => abrir(false));
    janela.querySelector('.dormirBt').addEventListener('click', () => dormir());
    janela.addEventListener('contextmenu', ev => ev.preventDefault());
    const bt = el('button', '', '🎒 Inventário (I)'); bt.type = 'button'; bt.id = 'abrirMochila';
    bt.addEventListener('click', () => { bt.blur(); Arena.liberarJogo(); abrir(!aberto); });
    revistar = el('button', '', 'E: revistar o corpo'); revistar.type = 'button'; revistar.id = 'revistarCorpo'; revistar.hidden = true;
    revistar.addEventListener('click', () => { revistar.blur(); const c = corpoPerto(); if (c) abrir(true, c); });
    escuro = el('div', '', 'dormindo…'); escuro.id = 'escuroDoSono'; escuro.hidden = true;
    avisoDoente = el('div'); avisoDoente.id = 'avisoDoente'; avisoDoente.hidden = true;
    caixaCobranca = el('div'); caixaCobranca.id = 'cobrancaBrasao'; caixaCobranca.hidden = true; caixaCobranca.innerHTML = '<b></b><i><span></span></i><div></div>';
    for (const x of [janela, bt, revistar, caixaCobranca]){ for (const t of ['pointerdown', 'mousedown', 'click', 'wheel']) x.addEventListener(t, ev => ev.stopPropagation()); tela.append(x); }
    tela.append(escuro, avisoDoente);
    const barrasHud = $('barras');
    if (barrasHud){
      for (const [q, nome] of Object.entries(NOMES_NEC)){
        const l = el('label', '', nome), b = el('div', 'barra ' + q); b.innerHTML = '<span id="barra_' + q + '"></span>';
        barrasHud.append(l, b);
      }
      const em = el('em'); em.id = 'folegoSono'; em.title = 'Sono: este pedaço do fôlego não volta';
      $('barraFolego')?.parentElement.append(em);
      const dor = el('em'); dor.id = 'vidaDoente'; dor.title = 'Doença: este pedaço da vida não volta sem remédio';
      $('barraVida')?.parentElement.append(dor);
    }
  }
  /* teclas: I abre; E revista; R gira o que está sendo arrastado; nas respostas do brasão, 1 a 3 */
  for (const tipo of ['keydown', 'keyup']) addEventListener(tipo, e => {
    if (e.target?.matches?.('input[type=text], input[type=number], textarea') || NPCCena.gancho.eventos?.conversando()) return;
    const k = e.key.toLowerCase(), aperta = tipo === 'keydown' && !e.repeat;
    if (cobrando && /^[1-9]$/.test(k)){ e.stopImmediatePropagation(); if (aperta) caixaCobranca.querySelectorAll('button')[Number(k) - 1]?.click(); return; }
    if (k === 'i' && !e.ctrlKey){ e.stopImmediatePropagation(); if (aperta){ Arena.liberarJogo(); abrir(!aberto); } return; }
    if (aberto){
      e.stopImmediatePropagation();
      if (aperta && k === 'r'){ if (arrasto?.andando){ arrasto.r = arrasto.r ? 0 : 1; fantasma(); } else if (selecionado){ girar(selecionado); desenhar(); } }
      if (aperta && (k === 'escape' || k === 'e')) abrir(false);
      return;
    }
    if (k === 'e' && aperta && !(typeof Fortes === 'object' && Fortes?.temAcao()) && !(typeof Guerra === 'object' && Guerra?.temAcao()) && !(typeof Baus === 'object' && Baus?.temAcao())){ const c = corpoPerto(); if (c && !zumbiEm(1.8)){ e.stopImmediatePropagation(); abrir(true, c); } }
  }, true);

  const estilo = document.createElement('style');
  estilo.textContent = `.arena #barras .barra.fome span{background:#c8873a}.arena #barras .barra.sede span{background:#3aa0d6}.arena #barras .barra.sono span{background:#8d7ad9}
    .barra.folego #folegoSono,#folegoSono{position:absolute;right:0;top:0;height:100%;width:0;background:repeating-linear-gradient(45deg,#4b3f7a 0 4px,#241e3d 4px 8px)}
    .barra.vida{position:relative}#vidaDoente{position:absolute;right:0;top:0;height:100%;width:0;background:repeating-linear-gradient(45deg,#6b7a1e 0 4px,#2e340c 4px 8px)}
    #avisoDoente{position:absolute;left:12px;bottom:190px;z-index:3;background:rgba(60,66,16,.92);color:#f0f6b0;border-left:4px solid #b9d23c;padding:6px 10px;font:800 12px Inter,system-ui,sans-serif;pointer-events:none}
    #abrirMochila{position:absolute;right:12px;bottom:84px;z-index:4;background:rgba(23,23,26,.86);color:#fff;border:1px solid rgba(255,255,255,.35);padding:8px 12px;font:800 13px Inter,system-ui,sans-serif;cursor:pointer}
    body.celular #abrirMochila{right:auto;left:10px;bottom:auto;top:112px;font-size:12px}
    #revistarCorpo{position:absolute;left:50%;top:136px;transform:translateX(-50%);z-index:4;background:var(--laranja);color:#17171a;border:0;padding:8px 14px;font:800 13px Inter,system-ui,sans-serif;cursor:pointer}
    #inventario{position:absolute;right:0;top:0;bottom:0;width:min(780px,76%);z-index:9;display:flex;flex-direction:column;background:rgba(14,15,17,.94);color:#eceee8;border-left:3px solid var(--laranja);font:12px Inter,system-ui,sans-serif;user-select:none}
    @media(max-width:700px){#inventario{width:100%;top:18%}}
    #inventario .cabeca{display:flex;flex-wrap:wrap;gap:6px;align-items:center;padding:6px 8px 4px}#inventario .cabeca>b{font-size:14px}#inventario .nec{flex-basis:100%;margin:0;color:#c6c8c0;font-size:11.5px}
    #inventario .peso{position:relative;flex:1;min-width:120px;height:17px;background:rgba(255,255,255,.12)}#inventario .peso i{display:block;height:100%;background:#35c768}#inventario .peso i.muito{background:#e8b81e}#inventario .peso i.demais{background:#e0453a}#inventario .peso b{position:absolute;left:6px;top:1px;font-size:11px;text-shadow:0 0 3px #000}
    #inventario .colunas{flex:1;min-height:0;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr) minmax(232px,1.25fr);gap:1px;background:rgba(255,255,255,.1)}
    #inventario .colunas>div{overflow:auto;background:rgba(17,18,21,.97);padding:4px 7px 8px}
    #inventario h4{margin:7px 0 4px;color:var(--laranja);font-size:11.5px;text-transform:uppercase;letter-spacing:.04em}#inventario h4 small{color:#a9aca2;text-transform:none}
    #inventario button{background:#2a2c31;color:#fff;border:1px solid rgba(255,255,255,.24);padding:3px 7px;font:700 11.5px Inter,system-ui,sans-serif;cursor:pointer}#inventario button:hover,#inventario button.ativa{background:var(--laranja);color:#17171a}
    #inventario .categorias{display:flex;flex-wrap:wrap;gap:3px;margin:3px 0}#inventario input{width:100%;box-sizing:border-box;margin:3px 0;padding:5px 7px;background:#101114;color:#fff;border:1px solid rgba(255,255,255,.25);font:12px Inter,system-ui,sans-serif}
    #inventario .nota{color:#9da096;font-size:11px;line-height:1.35}
    #inventario .pegavel{cursor:grab;touch-action:none}
    #inventario .linha{display:flex;gap:6px;align-items:center;border:1px solid rgba(255,255,255,.1);background:#202227;padding:3px 5px;margin-bottom:3px}#inventario .linha em{font-style:normal;font-size:16px}#inventario .linha span{flex:1;min-width:0;line-height:1.25}#inventario .linha small{display:block;color:#a9aca2;font-size:10.5px}
    #inventario i{font-style:normal;color:#101114;font-weight:800;font-size:9.5px;padding:0 3px}
    #inventario .vaga{display:flex;gap:5px;align-items:center;border:1px dashed rgba(255,255,255,.22);padding:3px 5px;margin-bottom:3px;min-height:20px}#inventario .vaga:not(.vazia){border-style:solid;background:#23262c}#inventario .vaga label{width:66px;flex:none;color:#a9aca2;font-size:10.5px}#inventario .vaga span{flex:1;min-width:0;line-height:1.25}#inventario .vaga small{color:#7fd69b}
    #inventario .grade{position:relative;background-color:#191b1f;background-image:linear-gradient(to right,rgba(255,255,255,.14) 1px,transparent 1px),linear-gradient(to bottom,rgba(255,255,255,.14) 1px,transparent 1px);border-right:1px solid rgba(255,255,255,.14);border-bottom:1px solid rgba(255,255,255,.14);margin-bottom:4px}
    #inventario .bloco{position:absolute;overflow:hidden;background:#33383f;border:1px solid rgba(255,255,255,.35);display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center}
    #inventario .bloco em{font-style:normal;font-size:15px;line-height:1}#inventario .bloco span{font-size:8.5px;line-height:1.05;max-height:20px;overflow:hidden;padding:0 1px}#inventario .bloco b{position:absolute;right:2px;top:0;font-size:10px}#inventario .bloco b.dentro{left:2px;right:auto;color:#7fd69b}#inventario .bloco i{position:absolute;left:1px;bottom:1px}
    #inventario .marcado{outline:2px solid var(--laranja);outline-offset:-2px;background:#3e4650}
    #inventario .detalhe{border-top:1px solid rgba(255,255,255,.18);padding:6px 8px;min-height:44px;display:flex;gap:8px;flex-wrap:wrap;align-items:center}#inventario .detalhe>div:first-child{flex:1;min-width:200px}#inventario .detalhe b{display:block}#inventario .detalhe span{display:block;color:#c6c8c0;font-size:11.5px;line-height:1.35}#inventario .acoes{display:flex;gap:4px;flex-wrap:wrap}
    #fantasmaDoItem{position:fixed;z-index:9999;pointer-events:none;border:2px solid #f16a32;background:rgba(241,106,50,.28);display:flex;align-items:center;justify-content:center;font-size:20px}
    #escuroDoSono{position:absolute;inset:0;z-index:7;background:#05060c;color:#b9c0e8;display:flex;align-items:center;justify-content:center;font:800 22px Inter,system-ui,sans-serif;opacity:0;pointer-events:none}
    #cobrancaBrasao{position:absolute;left:50%;bottom:10px;transform:translateX(-50%);width:min(460px,calc(100% - 16px));z-index:8;background:rgba(17,17,20,.95);color:#fff;border-top:4px solid #e0453a;padding:10px 12px;font:14px Inter,system-ui,sans-serif}
    #cobrancaBrasao i{display:block;height:6px;background:rgba(255,255,255,.15);margin:7px 0}#cobrancaBrasao i span{display:block;height:100%;background:#e0453a}
    #cobrancaBrasao button{display:block;width:100%;text-align:left;margin-top:4px;background:#2a2a30;color:#fff;border:1px solid rgba(255,255,255,.25);padding:7px 10px;font:700 13px Inter,system-ui,sans-serif;cursor:pointer}
    #cobrancaBrasao button.sim{border-color:#35c768}#cobrancaBrasao button.nao{border-color:#e0453a}
    body.conversando #abrirMochila,body.conversando #revistarCorpo,body.mochilaAberta #revistarCorpo,body.mochilaAberta #abrirMochila,body.mochilaAberta #abrirProgresso,body.mochilaAberta #abrirControles,body.mochilaAberta #seloDoModo{display:none}
    #inventario[hidden],#revistarCorpo[hidden],#escuroDoSono[hidden],#cobrancaBrasao[hidden],#avisoDoente[hidden]{display:none}`;
  document.head.append(estilo);

  /* ---------------------------------------------------------------- o começo de cada partida */
  function zerar(){
    if (aberto) abrir(false); anim = {u:0, comMochila:false, t:0, semAlcas:null}; Estande.esconderArma(false);
    dormindo = null; if (escuro) escuro.hidden = true; cobrando = null; if (caixaCobranca) caixaCobranca.hidden = true;
    nec = {fome:100, sede:100, sono:100}; mal = {grau:0, trata:null}; avisados = {}; naMao = null; ombros = [null, null]; apodrece = 0; selecionado = null;
    Estande.vestir(null); original = f().api.boneco();
    eq = {};
    /* nos dois modos ele começa de roupa casual: camiseta, jeans e tênis */
    for (const p of Pecas.casual(original)) eq[p.slot] = p;
    /* no criativo, o drone já vem na mochila. Na sobrevivência, é preciso montar ou achar */
    if (criativo()) guardar(Itens.novo('drone'));
    /* nos dois modos começa sem arma nenhuma */
    if ($('arma').value !== 'nenhum') trocarNaMao('nenhum');
    aparenciaAntes = Pecas.disfarce(eq);
    vestirVisual();
    barras();
  }
  const gancho = {
    passo, pose, camera, dono,
    animando:() => anim.u > 0,
    ocupado:() => aberto || !!dormindo || anim.u > .25,
    disfarce:() => Pecas.disfarce(eq),
    zerar,
  };
  montarTela(); zerar(); NPCCena.gancho.vida = gancho;
  NPCCena.gancho.extras.push({desenhar:desenharMochilaNaMao});
  $('invRitmo')?.addEventListener('change', () => $('invRitmo').blur());
  /* o botão "Dormir" do painel passa a ser este */
  $('dormir')?.addEventListener('click', e => { e.stopImmediatePropagation(); Arena.liberarJogo(); dormir(); $('dormir').blur(); }, true);
  $('invTeste')?.addEventListener('click', () => { $('invTeste').blur(); nec = {fome:22, sede:18, sono:20}; barras(); aviso('Fome, sede e sono baixos (teste)'); });
  /* a bagagem que viaja de uma quadra para outra (cidade-viagem.js): só dados */
  const fotografar = () => JSON.parse(JSON.stringify({eq, ombros, naMao, nec, mal}));
  function restaurar(foto){
    if (!foto || typeof foto !== 'object') return false;
    if (!original) original = f().api.boneco();
    eq = foto.eq || {}; ombros = Array.isArray(foto.ombros) ? foto.ombros : [null, null]; naMao = foto.naMao || null;
    Object.assign(nec, foto.nec || {}); mal = foto.mal || {grau:0, trata:null}; selecionado = null;
    vestirVisual();
    const lista = document.getElementById('arma');
    if (lista && naMao?.arma && [...lista.options].some(o => o.value === naMao.arma)){ lista.value = naMao.arma; Estande.pecas(); Estande.montarArma(); }
    desenhar();
    return true;
  }
  return {fotografar, restaurar, N, ITENS, gancho, abrir, dormir, guardar, receber, contar, gastar, remover, esforco, porQueNaoCabe, pode, pegar, tomar, vestir, tirar, largar, equiparArma, guardarDaMao, saqueDe, corpoPerto, responder, pesoTotal, limite,
    adoecer, comecarTratamento, doente, tetoDaVida,
    temMochila:() => !!eq.mochila, itens:guardados, equipamento:() => eq, redesenhar:() => desenhar(),
    estado:() => ({itens:guardados(), eq, ombros, naMao, nec, mal, aberto, corpo, dormindo}), definir:v => Object.assign(nec, v)};
})();
