"""Testa as salas: python testar_servidor.py  (com o servidor ligado)"""
import asyncio, json
from websockets.asyncio.client import connect

URL = "ws://127.0.0.1:8765"

async def ler(ws, tipo):
    while True:
        m = json.loads(await asyncio.wait_for(ws.recv(), 4))
        if m["t"] == tipo:
            return m

async def principal():
    ok = []
    def confere(nome, certo):
        ok.append(certo); print(("ok   " if certo else "FALHOU ") + nome)
    async with connect(URL) as a:
        await a.send(json.dumps({"t": "criar", "nome": "<b>Ana</b>", "semente": 272}))
        sala = await ler(a, "sala")
        confere("criou a sala com código de 5 letras e a semente", len(sala["codigo"]) == 5 and sala["semente"] == 272)
        confere("nome sem marcações", sala["jogadores"][0]["nome"] == "bAna/b")
        outros = []
        for i in range(3):
            ws = await connect(URL); outros.append(ws)
            await ws.send(json.dumps({"t": "entrar", "codigo": sala["codigo"].lower(), "nome": f"j{i}"}))
            r = await ler(ws, "sala")
        confere("entraram 4, cada um numa vaga", sorted(j["vaga"] for j in r["jogadores"]) == [0, 1, 2, 3])
        quinto = await connect(URL)
        await quinto.send(json.dumps({"t": "entrar", "codigo": sala["codigo"], "nome": "x"}))
        confere("o quinto não entra", "cheia" in (await ler(quinto, "erro"))["motivo"])
        for _ in range(3): await ler(a, "entrou")
        await outros[0].send(json.dumps({"t": "estado", "d": {"x": 1}, "de": 1}))
        m = await ler(a, "estado")
        confere("o estado chega com o remetente certo", m["de"] == 2 and m["d"] == {"x": 1})
        await a.send(json.dumps({"t": "evento", "para": 3, "d": {"tipo": "dano"}}))
        confere("evento direto chega só ao destino", (await ler(outros[1], "evento"))["de"] == 1)
        try:
            await asyncio.wait_for(ler(outros[2], "evento"), .5); confere("os outros não recebem o evento direto", False)
        except asyncio.TimeoutError:
            confere("os outros não recebem o evento direto", True)
        await outros[0].close()
        confere("avisa quando alguém sai", (await ler(a, "saiu"))["id"] == 2)
        for ws in outros[1:] + [quinto]: await ws.close()
    async with connect(URL) as c:
        await c.send(json.dumps({"t": "entrar", "codigo": sala["codigo"], "nome": "y"}))
        confere("sala vazia deixa de existir", "Não achei" in (await ler(c, "erro"))["motivo"])
    try:
        async with connect(URL, origin="https://site-estranho.example"): confere("recusa outro site", False)
    except Exception:
        confere("recusa outro site", True)
    print(f"{sum(ok)}/{len(ok)}")

asyncio.run(principal())
