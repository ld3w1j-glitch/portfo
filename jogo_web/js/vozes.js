/* Toca as falas dos NPCs (vozes-dados.js) no lugar onde cada um está. Sem o áudio de uma fala, ela fica só escrita.
   Uma voz só para todos: cada NPC fala um pouco mais grave ou mais agudo. Carregado antes de npc-cena.js. */
const Vozes = (() => {
  /* texto do letreiro -> fala gravada */
  const FALAS = {'!!':'susto', 'Parado! Quem é você?':'parado', 'Vá embora! Último aviso.':'va_embora', 'Eu avisei!':'avisei', 'E não volte.':'nao_volte',
    'Que barulho foi esse?':'barulho', 'Tem alguma coisa ali…':'tem_coisa', 'Não é nada.':'nada', '📻 Tem alguém ali!':'tem_alguem', '📻 Preciso de reforço!':'reforco',
    'EI! ALI!':'ei_ali', 'SOCORRO! AQUI!':'socorro', 'Indo!':'indo', 'Sai de perto!':'sai_de_perto', 'Chegou reforço. Vamos!':'chegou_reforco',
    'Pra onde foi?':'pra_onde', 'Sumiu. De volta ao posto.':'sumiu', 'Zumbi!':'zumbi', 'Acabou a munição!':'municao'};
  const prontas = new Map(), recentes = new Map(), falando = new Map();
  const contagem = {tocadas:0};
  function carregar(ctx, id){
    if (!prontas.has(id)){
      const texto = atob(VOZES_DADOS[id]), bytes = new Uint8Array(texto.length);
      for (let i = 0; i < texto.length; i++) bytes[i] = texto.charCodeAt(i);
      prontas.set(id, ctx.decodeAudioData(bytes.buffer).catch(() => null));
    }
    return prontas.get(id);
  }
  /* som = o Som do jogo (null enquanto o som estiver desligado) */
  function dizer(som, texto, n, meio){
    const id = FALAS[texto];
    if (!som?.voz || !id || typeof VOZES_DADOS !== 'object' || !VOZES_DADOS[id]) return false;
    const agora = performance.now();
    /* ninguém fala duas coisas ao mesmo tempo, e um grupo não repete a mesma frase em coro */
    if (agora < (falando.get(n.id) || 0) || agora - (recentes.get(id) || -1e9) < 900 || [...falando.values()].filter(t => t > agora).length >= 3) return false;
    recentes.set(id, agora); falando.set(n.id, agora + 900);
    carregar(som.ctx, id).then(som_ => {
      if (!som_) return;
      falando.set(n.id, performance.now() + som_.duration * 1000);
      som.voz(som_, [n.x, 1.6, n.z], {radio:meio === 'radio', grito:meio === 'grito', tom:.9 + n.semente * .17});
      contagem.tocadas++;
    });
    return true;
  }
  return {FALAS, dizer, contagem};
})();
