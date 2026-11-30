/* CARISMA: o quanto o sobrevivente sabe falar com os outros. Pedido do usuário: as conversas dão certo ou errado
   conforme o carisma; com carisma baixo, a conversa azeda e pode virar agressão.
   - nível de 0 a 10: base + habilidades + prática + brasão da facção - o que atrapalha (arma na mão, fome, doença);
   - quatro jeitos de falar; cada facção gosta mais de um e detesta outro;
   - cada resposta ruim irrita quem ouve: atravessado, no limite e, por fim, a conversa acaba em expulsão ou em briga.
   Todos os números são PROVISÓRIOS, para testar. Textos em carisma-falas.js. Carregado depois de eventos-falas.js. */
const Carisma = (() => {
  if (typeof NPCCena !== 'object' || !NPCCena || typeof CARISMA_FALAS !== 'object') return null;
  const F = CARISMA_FALAS;
  const preso = (v, a, b) => Math.max(a, Math.min(b, v));
  const sorteia = l => l[Math.floor(Math.random() * l.length)];
  const N = {
    base:4, max:10,                  /* começa no médio; basta uma arma na mão para cair no baixo */
    porPonto:8,                      /* cada ponto de carisma acima ou abaixo de 5 muda a chance em tantos % */
    porGosto:10,                     /* o jeito de falar combinando (ou não) com a facção */
    porIrritacao:7,                  /* quem já está irritado é mais difícil */
    patente:{olheiro:6, frente:0, chefe:-8},
    praticaPorPonto:5, praticaMax:3, /* a cada tantas conversas que deram certo, +1 */
    faminto:22,
    esfria:60,                       /* segundos de jogo para a irritação baixar um degrau */
    testemunhas:14,                  /* quem está a até tantos metros entra na briga */
    passe:180,                       /* por quanto tempo vale um "pode passar" */
  };
  const TONS = {amistoso:'Na boa', direto:'Papo reto', esperto:'Na lábia', duro:'Pressionando'};
  /* gosto: -2 detesta ... +2 gosta muito · paciencia: respostas ruins que aguenta · pavio: chance de partir para a briga */
  const JEITOS = {
    mandu:{gosto:{amistoso:2, direto:0, esperto:-1, duro:-2}, paciencia:4, pavio:.2},
    tropeiros:{gosto:{amistoso:0, direto:0, esperto:2, duro:-1}, paciencia:4, pavio:.35},
    asfalto:{gosto:{amistoso:-1, direto:2, esperto:1, duro:0}, paciencia:3, pavio:.75},
    serra:{gosto:{amistoso:-1, direto:2, esperto:-2, duro:-1}, paciencia:3, pavio:.6},
    safra:{gosto:{amistoso:1, direto:0, esperto:-1, duro:-2}, paciencia:3, pavio:.5},
    viralatas:{gosto:{amistoso:2, direto:0, esperto:1, duro:-2}, paciencia:3, pavio:.65},
    mantiqueira:{gosto:{amistoso:0, direto:2, esperto:-1, duro:-2}, paciencia:5, pavio:.25},
    civil:{gosto:{amistoso:2, direto:0, esperto:0, duro:-2}, paciencia:3, pavio:0},
  };
  const jeitoDe = (fac, civil) => JEITOS[civil ? 'civil' : fac] || JEITOS.civil;
  /* a dificuldade de cada assunto: a chance com carisma 5, jeito indiferente e ninguém irritado */
  const DIF = {saudar:75, area:70, passar:45, pedir:45, abordagem:55, blefe:42, confianca:55, verdade:42, mais:40, destino:68, discordo:62, desculpa:65};

  const CHAVE = typeof Modo === 'object' ? Modo.chave('wo-carisma') : 'wo-carisma';
  const G = {pratica:0, teste:null};
  try {
    const s = JSON.parse(localStorage.getItem(CHAVE));
    if (s){ if (Number.isFinite(s.pratica)) G.pratica = preso(s.pratica | 0, 0, 999); if (Number.isFinite(s.teste)) G.teste = preso(s.teste | 0, 0, 10); }
  } catch (e){}
  const salvar = () => { try { localStorage.setItem(CHAVE, JSON.stringify(G)); } catch (e){} };

  const S = () => NPCCena.estado();
  const prog = () => typeof Progressao === 'object' && Progressao ? Progressao : null;
  const inv = () => typeof Inventario === 'object' && Inventario ? Inventario : null;

  /* ---------------------------------------------------------------- o nível */
  function armaNaMao(){
    const id = document.getElementById('arma')?.value;
    if (!id || id === 'nenhum') return null;
    const tiro = typeof Primeira === 'object' ? Primeira.FOGO?.[id] : null;
    return tiro && !['flecha', 'besta'].includes(tiro.modo) ? 'fogo' : 'mao';
  }
  /* de onde sai o número: [rótulo, quanto]. Sem facção, o brasão não entra */
  function parcelas(fac){
    if (G.teste !== null) return [['Fixado para teste', G.teste]];
    const l = [['Jeito natural', N.base]];
    const hab = prog()?.bonus('carisma') || 0; if (hab) l.push(['Habilidades de conversa', hab]);
    const pra = Math.min(N.praticaMax, Math.floor(G.pratica / N.praticaPorPonto)); if (pra) l.push(['Prática', pra]);
    const bra = fac && typeof Eventos === 'object' && Eventos ? Eventos.nivelDe(fac) : 0; if (bra) l.push(['Brasão deles', bra]);
    const arma = armaNaMao(); if (arma) l.push([arma === 'fogo' ? 'Arma de fogo na mão' : 'Arma na mão', arma === 'fogo' ? -2 : -1]);
    const nec = inv()?.estado().nec; if (nec && Object.values(nec).some(v => v < N.faminto)) l.push(['Com fome, sede ou sono', -1]);
    if (inv()?.doente()) l.push(['Doente', -1]);
    return l;
  }
  const nivel = fac => preso(parcelas(fac).reduce((s, p) => s + p[1], 0), 0, N.max);
  const faixaDe = c => c <= 3 ? 'baixo' : c <= 6 ? 'medio' : 'alto';
  const NOME_FAIXA = {baixo:'baixo', medio:'médio', alto:'alto'};
  /* a fala do sobrevivente muda com o carisma: [atrapalhada, comum, bem dita]. Com duas, a segunda vale para médio e alto */
  const dito = (frases, c) => !Array.isArray(frases) ? frases : frases[c <= 3 ? 0 : c <= 6 ? 1 : Math.min(2, frases.length - 1)] ?? frases[frases.length - 1];
  /* quem tem carisma alto (ou a habilidade) percebe do que a pessoa gosta */
  const percebe = fac => nivel(fac) >= 7 || !!prog()?.sabe('leitura');
  function leitura(fac, civil){
    const g = jeitoDe(fac, civil).gosto, por = Object.entries(g).sort((a, b) => b[1] - a[1]);
    return 'Você percebe: com essa pessoa funciona “' + TONS[por[0][0]] + '” e vai mal “' + TONS[por[por.length - 1][0]] + '”.';
  }

  /* ---------------------------------------------------------------- o humor de quem escuta */
  function humor(n){
    const j = jeitoDe(n.fac, n.civil);
    if (!n.humor) n.humor = {irrit:0, t:S().tempo};
    const esfriou = Math.floor((S().tempo - n.humor.t) / N.esfria);
    if (esfriou > 0){ n.humor.irrit = Math.max(0, n.humor.irrit - esfriou); n.humor.t = S().tempo; }
    const c = nivel(n.civil ? null : n.fac);
    n.humor.max = preso(j.paciencia + (c >= 8 ? 1 : 0) + (prog()?.bonus('calma') || 0) - (c <= 1 ? 1 : 0), 2, 7);
    return n.humor;
  }
  const NOMES_HUMOR = ['de boa', 'atravessado', 'no limite', 'perdeu a paciência'];
  function degrau(n){
    const h = humor(n);
    return h.irrit <= 0 ? 0 : h.irrit >= h.max ? 3 : h.irrit >= h.max - 1 ? 2 : 1;
  }

  /* ---------------------------------------------------------------- tentar */
  /* ctx: {fac, papel, civil, irrit} · tom opcional · extra: pontos a somar ou tirar */
  function chance(assunto, tom, ctx, extra = 0){
    const c = nivel(ctx.civil ? null : ctx.fac), gosto = tom ? jeitoDe(ctx.fac, ctx.civil).gosto[tom] : 0;
    return Math.round(preso((DIF[assunto] ?? 50) + (c - 5) * N.porPonto + gosto * N.porGosto - (ctx.irrit || 0) * N.porIrritacao + (N.patente[ctx.papel] || 0) + extra, 5, 95));
  }
  const ctxDe = n => ({fac:n.fac, papel:n.papel, civil:!!n.civil, irrit:humor(n).irrit});
  const ouvintes = [];
  let ultima = null;
  const avisar = texto => { for (const fn of ouvintes) fn(texto); };
  function tentar(n, assunto, tom, extra = 0){
    const ctx = ctxDe(n), p = chance(assunto, tom, ctx, extra), c = nivel(n.civil ? null : n.fac), gosto = tom ? jeitoDe(n.fac, n.civil).gosto[tom] : 0;
    const ok = Math.random() * 100 < p;
    if (ok && p < 95){ G.pratica = Math.min(999, G.pratica + 1); salvar(); }
    ultima = {assunto, tom, chance:p, ok, carisma:c, gosto};
    avisar('Conversa (' + (tom ? TONS[tom].toLowerCase() : assunto) + ', chance ' + p + '%): ' + (ok ? 'deu certo' : 'deu errado'));
    return ultima;
  }
  /* a resposta caiu mal. Devolve o degrau em que o humor ficou: 1 atravessado, 2 no limite, 3 acabou a paciência */
  function irritar(n, {tom = null, peso = 0, direto = false} = {}){
    const h = humor(n), c = nivel(n.civil ? null : n.fac), gosto = tom ? jeitoDe(n.fac, n.civil).gosto[tom] : 0;
    let quanto = 1 + peso + (c <= 2 ? 1 : 0) + (gosto <= -2 ? 1 : 0);
    const novo = h.irrit + quanto;
    /* a primeira resposta ruim sempre avisa antes: só quem provoca de propósito pula o aviso */
    h.irrit = !direto && h.irrit === 0 ? Math.min(novo, h.max - 1) : novo;
    h.t = S().tempo; n.desculpou = false;                          /* cada vez que azeda, dá para pedir desculpa de novo */
    const d = degrau(n);
    avisar(NPCs.nomeDaFaccao(n.fac) + ': ficou ' + NOMES_HUMOR[d] + ' (' + Math.min(h.irrit, h.max) + ' de ' + h.max + ')');
    return d;
  }
  function acalmar(n, quanto = 1){ const h = humor(n); h.irrit = Math.max(0, h.irrit - quanto); h.t = S().tempo; }
  /* com carisma baixo, até uma pergunta simples pode sair atravessada */
  const tropecou = n => { const c = nivel(n.civil ? null : n.fac); return c <= 3 && Math.random() * 100 < (4 - c) * 10; };

  /* ---------------------------------------------------------------- quando acaba a paciência */
  function chanceDeAtaque(n){
    if (n.civil || n.daComunidade || S().dono?.fac === n.fac) return 0;
    return preso(jeitoDe(n.fac).pavio + (5 - nivel(n.fac)) * .08, .05, .95);
  }
  const desfecho = n => Math.random() < chanceDeAtaque(n) ? 'ataca' : 'expulsa';
  const falaDe = (n, qual) => { const x = F.faccoes[n.civil ? 'civil' : n.fac] || F.faccoes.civil; return sorteia(x[qual] || F.faccoes.civil[qual]); };
  /* quem está ali com ele (e viu) parte para cima junto */
  function brigar(quem){
    const eu = NPCCena.ferramentas().api.jog;
    const junto = S().lista.filter(o => o !== quem && o.fac === quem.fac && NPCs.vivo(o) && !o.civil && !o.daComunidade && o.estado !== 'ferido' && o.estado !== 'cliente' && Math.hypot(o.x - quem.x, o.z - quem.z) < N.testemunhas);
    for (const o of [quem, ...junto]) NPCs.provocar(S(), o, eu, o === quem ? 1.2 : 1.9);
    quem.balao = {texto:falaDe(quem, 'ataca'), t:2.4};
    NPCCena.gancho.posar?.(1);
    avisar(NPCs.nomeDaFaccao(quem.fac) + ': a conversa virou briga (' + (junto.length + 1) + ' contra você)');
  }
  /* manda embora: fica de olho em você, e quem insiste em ficar perto arruma briga */
  function expulsar(quem){
    quem.rancor = true; quem.relacao = 'desconfiada';
    quem.balao = {texto:falaDe(quem, 'expulsa'), t:3};
    avisar(NPCs.nomeDaFaccao(quem.fac) + ': mandou você sair');
  }
  /* o gesto do corpo durante a conversa (poses de faccoes-poses.js) */
  function gesto(n, nome){ n.gesto = nome ? {nome, desde:S().tempo, dono:'conversa'} : null; }
  const GESTO_DO_DEGRAU = [null, 'raiva', 'apontar', 'grito'];

  /* a faixa que aparece na caixa de conversa */
  function estado(n){
    const c = nivel(n.civil ? null : n.fac), h = humor(n), d = degrau(n);
    let t = 'Carisma ' + c + ' de 10 (' + NOME_FAIXA[faixaDe(c)] + ') · ' + (n.civil ? 'a pessoa está ' : 'quem ouve está ') + NOMES_HUMOR[d] + ' ' + '▮'.repeat(Math.min(h.irrit, h.max)) + '▯'.repeat(Math.max(0, h.max - h.irrit));
    if (d === 2) t += ' · mais uma e acaba mal';
    return {texto:t, degrau:d, dica:percebe(n.civil ? null : n.fac) ? leitura(n.fac, n.civil) : ''};
  }

  /* ---------------------------------------------------------------- o teste, no painel */
  function fixar(v){ G.teste = v === null || v === '' || v === 'auto' ? null : preso(Math.round(Number(v)) || 0, 0, 10); salvar(); resumo(); }
  function resumo(){
    const el = document.getElementById('carResumo');
    if (el) el.textContent = 'Carisma agora: ' + nivel(null) + ' de 10 (' + parcelas(null).map(([r, v]) => r.toLowerCase() + ' ' + (v > 0 ? '+' : '') + v).join(', ') + ').';
  }
  const sel = document.getElementById('carTeste');
  if (sel){
    sel.append(new Option('Do jogo (habilidades, prática e situação)', 'auto'), ...Array.from({length:11}, (_, i) => new Option('Fixar em ' + i + ' (' + NOME_FAIXA[faixaDe(i)] + ')', String(i))));
    sel.value = G.teste === null ? 'auto' : String(G.teste);
    sel.addEventListener('change', () => { fixar(sel.value); sel.blur(); });
    sel.addEventListener('focus', resumo);
  }
  resumo(); setTimeout(resumo, 1500);

  return {N, TONS, JEITOS, DIF, parcelas, nivel, faixaDe, NOME_FAIXA, dito, percebe, leitura, humor, degrau, NOMES_HUMOR, chance, ctxDe, tentar, irritar, acalmar, tropecou,
    chanceDeAtaque, desfecho, falaDe, brigar, expulsar, gesto, GESTO_DO_DEGRAU, estado, fixar, resumo, ouvir:fn => ouvintes.push(fn),
    ultima:() => ultima, teste:() => G.teste, praticas:() => G.pratica, zerar(){ G.pratica = 0; salvar(); resumo(); }};
})();
