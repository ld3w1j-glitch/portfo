"""Servidor das salas do multiplayer (cooperativo, até 4 jogadores).

Ele só junta os jogadores e repassa as mensagens entre quem está na mesma sala: não calcula o jogo,
não guarda nada em disco e não registra nomes nem o conteúdo das mensagens.

Rodar no computador:   python servidor.py            (porta 8765)
No Railway:            a porta vem da variável PORT; ORIGENS lista os sites que podem conectar.
"""
import asyncio
import json
import os
import secrets
import time
from http import HTTPStatus

from websockets.asyncio.server import broadcast, serve
from websockets.exceptions import ConnectionClosed

PORTA = int(os.environ.get("PORT", "8765"))
SITE = "https://portfo-production-6addc197.up.railway.app"
ORIGENS = [o.strip().rstrip("/") for o in os.environ.get("ORIGENS", SITE).split(",") if o.strip()]

MAX_JOGADORES = 4
MAX_SALAS = 100
MAX_CONEXOES = 400
MAX_BYTES = 24 * 1024            # a maior mensagem é o personagem de um jogador
POR_SEGUNDO = 80                 # mensagens por jogador; o jogo manda cerca de 16
CODIGOS_ERRADOS = 8              # depois disso a conexão cai (para ninguém ficar adivinhando salas)
LETRAS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"   # sem 0/O e 1/I/L, que se confundem

salas = {}                       # código -> {"semente": int, "jogadores": {id: jogador}, "proximo": int}
conexoes = 0


def limpar_nome(nome):
    texto = "".join(c for c in str(nome) if c.isprintable() and c not in "<>&\"'`").strip()
    return texto[:16] or "Sobrevivente"


def texto(dados):
    return json.dumps(dados, ensure_ascii=False, separators=(",", ":"))


def lista(sala):
    return [{"id": i, "nome": j["nome"], "vaga": j["vaga"]} for i, j in sala["jogadores"].items()]


def outros(sala, eu):
    return [j["ws"] for i, j in sala["jogadores"].items() if i != eu]


async def mandar(ws, dados):
    try:
        await ws.send(texto(dados))
    except ConnectionClosed:
        pass


def entrar_na_sala(codigo, ws, nome):
    sala = salas[codigo]
    sala["proximo"] += 1
    eu = sala["proximo"]
    usadas = {j["vaga"] for j in sala["jogadores"].values()}
    vaga = next(v for v in range(MAX_JOGADORES) if v not in usadas)
    sala["jogadores"][eu] = {"ws": ws, "nome": nome, "vaga": vaga}
    return sala, eu


def sair_da_sala(codigo, eu):
    sala = salas.get(codigo)
    if not sala or eu not in sala["jogadores"]:
        return
    sala["jogadores"].pop(eu)
    if not sala["jogadores"]:
        salas.pop(codigo, None)
        return
    broadcast(outros(sala, eu), texto({"t": "saiu", "id": eu, "jogadores": lista(sala)}))


async def atender(ws):
    global conexoes
    if conexoes >= MAX_CONEXOES:
        await ws.close(1013, "servidor cheio")
        return
    conexoes += 1
    codigo = eu = None
    fichas, antes, erros, excesso = POR_SEGUNDO, time.monotonic(), 0, 0
    try:
        async for bruto in ws:
            agora = time.monotonic()
            fichas = min(POR_SEGUNDO, fichas + (agora - antes) * POR_SEGUNDO)
            antes = agora
            if fichas < 1:
                excesso += 1
                if excesso > POR_SEGUNDO * 3:
                    await ws.close(1008, "mensagens demais")
                    return
                continue
            fichas -= 1
            if not isinstance(bruto, str):
                continue
            try:
                m = json.loads(bruto)
                tipo = m.get("t")
            except (ValueError, AttributeError):
                continue

            if tipo == "ping":
                await mandar(ws, {"t": "pong", "n": m.get("n")})

            elif tipo in ("criar", "entrar") and eu is None:
                nome = limpar_nome(m.get("nome", ""))
                if tipo == "criar":
                    if len(salas) >= MAX_SALAS:
                        await mandar(ws, {"t": "erro", "motivo": "O servidor está com salas demais. Tente daqui a pouco."})
                        continue
                    codigo = "".join(secrets.choice(LETRAS) for _ in range(5))
                    while codigo in salas:
                        codigo = "".join(secrets.choice(LETRAS) for _ in range(5))
                    semente = m.get("semente")
                    semente = semente if isinstance(semente, int) and 0 < semente < 100000 else 7
                    salas[codigo] = {"semente": semente, "jogadores": {}, "proximo": 0}
                else:
                    pedido = str(m.get("codigo", "")).strip().upper()[:8]
                    if pedido not in salas:
                        erros += 1
                        await mandar(ws, {"t": "erro", "motivo": "Não achei essa sala. Confira o código."})
                        if erros >= CODIGOS_ERRADOS:
                            await ws.close(1008, "tentativas demais")
                            return
                        continue
                    if len(salas[pedido]["jogadores"]) >= MAX_JOGADORES:
                        await mandar(ws, {"t": "erro", "motivo": "A sala está cheia (4 jogadores)."})
                        continue
                    codigo = pedido
                sala, eu = entrar_na_sala(codigo, ws, nome)
                await mandar(ws, {"t": "sala", "codigo": codigo, "eu": eu, "semente": sala["semente"], "jogadores": lista(sala)})
                broadcast(outros(sala, eu), texto({"t": "entrou", "id": eu, "jogadores": lista(sala)}))

            elif tipo in ("estado", "evento") and eu is not None:
                dados = m.get("d")
                if not isinstance(dados, dict):
                    continue
                sala = salas.get(codigo)
                if not sala:
                    continue
                # quem manda é sempre o servidor que diz: ninguém consegue se passar por outro
                pacote = texto({"t": tipo, "de": eu, "d": dados})
                para = m.get("para")
                if para is None:
                    broadcast(outros(sala, eu), pacote)
                elif para != eu and para in sala["jogadores"]:
                    broadcast([sala["jogadores"][para]["ws"]], pacote)

            elif tipo == "sair" and eu is not None:
                sair_da_sala(codigo, eu)
                codigo = eu = None
    except ConnectionClosed:
        pass
    finally:
        conexoes -= 1
        if eu is not None:
            sair_da_sala(codigo, eu)


def conferir_pedido(ws, pedido):
    """/healthz para o Railway; nas conexões, só aceita os sites da lista (ou o próprio computador/rede de casa)."""
    if pedido.path.split("?")[0] == "/healthz":
        return ws.respond(HTTPStatus.OK, "ok\n")
    origem = (pedido.headers.get("Origin") or "").rstrip("/")
    # "null" é a página aberta direto do arquivo, no próprio computador
    if origem and origem not in ORIGENS and not (LOCAL and (origem == "null" or origem_de_casa(origem))):
        return ws.respond(HTTPStatus.FORBIDDEN, "origem não permitida\n")
    return None


def origem_de_casa(origem):
    maquina = origem.split("://", 1)[-1].rsplit(":", 1)[0]
    return maquina in ("localhost", "127.0.0.1", "[::1]") or maquina.startswith(("192.168.", "10."))


LOCAL = "PORT" not in os.environ     # no computador aceita as páginas locais; no Railway, só o site


async def principal():
    async with serve(atender, "0.0.0.0", PORTA, process_request=conferir_pedido, max_size=MAX_BYTES,
                     ping_interval=20, ping_timeout=20, compression="deflate"):
        print(f"Salas no ar na porta {PORTA}" + (" (modo do computador)" if LOCAL else ""), flush=True)
        await asyncio.Future()


if __name__ == "__main__":
    try:
        asyncio.run(principal())
    except KeyboardInterrupt:
        pass
