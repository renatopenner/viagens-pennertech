# -*- coding: utf-8 -*-
"""
Coletor de ofertas de voo — PennerTech Viagens (modelo v23)

Fonte: API Travelpayouts (Aviasales) /aviasales/v3/prices_for_dates.
Cada oferta vem com preço, cia, escalas, datas E o link direto da tarifa no
Aviasales (`link`), que é o mesmo link que o site mostra ao usuário. Ou seja:
o preço publicado e o botão que o usuário clica vêm da MESMA fonte.

Saída: dados/precos.json
  {
    "gerado_em": ISO,
    "rotas": {
      "BEL-GRU": {
        "o": "BEL", "d": "GRU", "nome": "São Paulo",
        "ofertas": [ {ida, volta, preco, cia, escalas, duracao, link, visto} ],
        "menor": 1001, "mediana": ..., "n_datas": 8, "data_menor": "2026-12-24",
        "por_mes": {"2026-12": {"min": 1001, "n": 8}},
        "atualizado": ISO
      }
    }
  }

Uso:
  python ferramentas/coletor_precos.py                # rotas pendentes (>=20h)
  python ferramentas/coletor_precos.py --force        # todas as rotas
  python ferramentas/coletor_precos.py --origens BEL,GRU --limite 40
  python ferramentas/coletor_precos.py --meses 3
"""
import argparse
import concurrent.futures
import json
import os
import statistics
import sys
import threading
import time
import urllib.error
import urllib.parse
import urllib.request
from datetime import date, datetime, timedelta

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SAIDA = os.path.join(RAIZ, "dados", "precos.json")
FONTE_DADOS = os.path.join(RAIZ, "data")
TOKEN_ARQ = r"C:\PennerTechVoosAPI\.dev.vars"
API = "https://api.travelpayouts.com/aviasales/v3/prices_for_dates"
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Safari/537.36"
VALIDADE_HORAS = 20


def carregar_token():
    tok = os.environ.get("TP_TOKEN", "").strip()
    if tok:
        return tok
    if os.path.exists(TOKEN_ARQ):
        for linha in open(TOKEN_ARQ, encoding="utf-8", errors="ignore"):
            if linha.strip().startswith("TP_TOKEN"):
                return linha.split("=", 1)[1].strip().strip('"').strip("'")
    raise SystemExit("TP_TOKEN nao encontrado (env ou %s)" % TOKEN_ARQ)


def get_json(url, tentativas=3):
    for i in range(tentativas):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "application/json"})
            with urllib.request.urlopen(req, timeout=35) as r:
                return json.loads(r.read().decode("utf-8", "ignore"))
        except urllib.error.HTTPError as e:
            if e.code in (429, 503):
                espera = 20 * (i + 1)
                print("   [limite] HTTP %d, esperando %ds" % (e.code, espera), flush=True)
                time.sleep(espera)
                continue
            print("   [erro] HTTP %d" % e.code, flush=True)
            return None
        except Exception as e:
            print("   [erro] %s" % str(e)[:90], flush=True)
            time.sleep(3 * (i + 1))
    return None


def destinos_disponiveis():
    """Mapa IATA -> nome bonito, a partir dos catálogos do site."""
    populares = os.path.join(os.path.dirname(os.path.abspath(__file__)), "destinos_populares.json")
    if os.path.exists(populares):
        try:
            lista = json.load(open(populares, encoding="utf-8"))
            return {d["iata"]: d["nome"] for d in lista if d.get("iata")}
        except Exception:
            pass
    mapa = {}
    ordem = ["destinos_mundo.json", "destinos_brasil_200.json"]
    for arq in ordem:
        caminho = os.path.join(FONTE_DADOS, arq)
        if not os.path.exists(caminho):
            continue
        try:
            dados = json.load(open(caminho, encoding="utf-8"))
        except Exception:
            continue
        for d in dados:
            iata = (d.get("iata") or "").strip().upper()
            if len(iata) == 3 and iata not in mapa:
                mapa[iata] = d.get("nome") or iata
    auto = os.path.join(FONTE_DADOS, "cidades_autocomplete.json")
    if os.path.exists(auto):
        try:
            j = json.load(open(auto, encoding="utf-8"))
            for s in j.get("cidades", []):
                # "Roma (FCO), Itália"
                if "(" in s and ")" in s:
                    iata = s.split("(")[1].split(")")[0].split("/")[0].strip().upper()
                    nome = s.split("(")[0].strip()
                    if len(iata) == 3 and iata not in mapa:
                        mapa[iata] = nome
        except Exception:
            pass
    return mapa


CIDADES = {"GRU": "SAO", "CGH": "SAO", "VCP": "SAO", "GIG": "RIO", "SDU": "RIO",
           "FCO": "ROM", "CIA": "ROM", "CDG": "PAR", "ORY": "PAR", "LHR": "LON",
           "LGW": "LON", "JFK": "NYC", "EWR": "NYC", "MXP": "MIL", "LIN": "MIL",
           "NRT": "TYO", "HND": "TYO", "EZE": "BUE", "AEP": "BUE", "MCO": "ORL"}


def codigo_cidade(iata):
    return CIDADES.get(iata, iata)


def meses_futuros(qtd):
    hoje = date.today()
    meses = []
    ano, mes = hoje.year, hoje.month
    for _ in range(qtd):
        meses.append("%04d-%02d" % (ano, mes))
        mes += 1
        if mes > 12:
            mes = 1
            ano += 1
    return meses


def buscar_ofertas(token, orig, dest, mes, ida_volta=True):
    params = {
        "origin": orig, "destination": dest, "departure_at": mes,
        "currency": "brl", "limit": "30", "page": "1",
        "sorting": "price", "unique": "false", "direct": "false",
        "one_way": "false" if ida_volta else "true", "token": token,
    }
    url = API + "?" + urllib.parse.urlencode(params)
    d = get_json(url)
    if not d or not d.get("success"):
        return []
    return d.get("data") or []


def normalizar(o, orig, dest):
    ida = (o.get("departure_at") or "")[:10]
    volta = (o.get("return_at") or "")[:10] or None
    preco = o.get("price")
    link = o.get("link") or ""
    if not ida or not preco or not link:
        return None
    # data muito próxima não é vendável (e polui a página): mínimo 5 dias à frente
    if ida < (date.today() + timedelta(days=5)).isoformat():
        return None
    return {
        "ida": ida, "volta": volta, "preco": int(preco),
        "cia": (o.get("airline") or "").upper()[:3],
        "escalas": int(o.get("transfers") or 0),
        "escalas_volta": int(o.get("return_transfers") or 0),
        "duracao": int(o.get("duration") or 0),
        "voo": str(o.get("flight_number") or ""),
        "link": link if link.startswith("http") else "https://www.aviasales.com" + link,
        "visto": datetime.now().strftime("%Y-%m-%dT%H:%M"),
    }


def agregar(rota):
    limite = (date.today() + timedelta(days=5)).isoformat()
    ofertas = [o for o in (rota.get("ofertas") or []) if (o.get("ida") or "") >= limite]
    precos = [o["preco"] for o in ofertas if o.get("preco")]
    if not precos:
        rota.update({"menor": None, "mediana": None, "n_datas": 0, "data_menor": None, "por_mes": {}})
        return rota
    mais_barata = min(ofertas, key=lambda o: o["preco"])
    por_mes = {}
    for o in ofertas:
        m = (o.get("ida") or "")[:7]
        if not m:
            continue
        atual = por_mes.get(m)
        if not atual or o["preco"] < atual["min"]:
            por_mes[m] = {"min": o["preco"], "n": (atual["n"] if atual else 0) + 1}
        else:
            atual["n"] += 1
    rota.update({
        "menor": mais_barata["preco"],
        "mediana": int(statistics.median(precos)),
        "n_datas": len({o.get("ida") for o in ofertas}),
        "data_menor": mais_barata.get("ida"),
        "mais_barata": mais_barata,
        "por_mes": dict(sorted(por_mes.items())),
    })
    return rota


def atualizado_recente(rota, horas=VALIDADE_HORAS):
    ts = rota.get("atualizado")
    if not ts:
        return False
    try:
        return datetime.now() - datetime.fromisoformat(ts) < timedelta(hours=horas)
    except Exception:
        return False


def salvar(dados):
    os.makedirs(os.path.dirname(SAIDA), exist_ok=True)
    # backup: evita perder o histórico se uma execução começar de um arquivo vazio/corrompido
    try:
        if os.path.exists(SAIDA):
            antigo = json.load(open(SAIDA, encoding="utf-8"))
            novos_preco = sum(1 for v in dados.get("rotas", {}).values() if v.get("menor"))
            velhos_preco = sum(1 for v in antigo.get("rotas", {}).values() if v.get("menor"))
            if velhos_preco >= 0.5 * max(novos_preco, 1):
                json.dump(antigo, open(SAIDA + ".bak", "w", encoding="utf-8"), ensure_ascii=False)
    except Exception:
        pass
    tmp = SAIDA + ".tmp"
    json.dump(dados, open(tmp, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    os.replace(tmp, SAIDA)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--origens", default="BEL")
    ap.add_argument("--limite", type=int, default=0, help="max de rotas nesta execucao")
    ap.add_argument("--meses", type=int, default=3)
    ap.add_argument("--force", action="store_true")
    ap.add_argument("--pausa", type=float, default=0.25)
    ap.add_argument("--paralelo", type=int, default=4)
    args = ap.parse_args()

    token = carregar_token()
    origens = [o.strip().upper() for o in args.origens.split(",") if o.strip()]
    destinos = destinos_disponiveis()
    meses = meses_futuros(args.meses)
    print("origens=%s  destinos=%d  meses=%s" % (origens, len(destinos), ",".join(meses)), flush=True)

    dados = {"gerado_em": None, "rotas": {}}
    copia = SAIDA + ".bak"
    melhor = None
    for fonte in (SAIDA, copia):
        if not os.path.exists(fonte):
            continue
        try:
            cand = json.load(open(fonte, encoding="utf-8"))
            if len(cand.get("rotas") or {}) > len(dados.get("rotas") or {}):
                melhor = cand
        except Exception:
            continue
    if melhor:
        dados = melhor
        dados.setdefault("rotas", {})
        if dados["rotas"]:
            print("base: %d rotas ja registradas" % len(dados["rotas"]), flush=True)

    novas_pendentes = []
    for orig in origens:
        for dest, nome in sorted(destinos.items()):
            if dest == orig:
                continue
            chave = "%s-%s" % (orig, dest)
            rota = dados["rotas"].get(chave)
            if rota and not args.force and atualizado_recente(rota):
                continue
            novas_pendentes.append((chave, orig, dest, nome))

    if args.limite:
        novas_pendentes = novas_pendentes[:args.limite]
    print("rotas a coletar: %d" % len(novas_pendentes), flush=True)

    t0 = time.time()
    lock = threading.Lock()
    estado = {"feitas": 0, "achou": 0}

    def coletar_rota(item):
        chave, orig, dest, nome = item
        rota = dados["rotas"].get(chave) or {"o": orig, "d": dest, "nome": nome, "ofertas": []}
        rota["nome"] = nome
        vistos = {(o.get("ida"), o.get("volta"), o.get("voo"), o.get("preco")) for o in rota["ofertas"]}
        novos = []
        orig_q = codigo_cidade(orig)
        dest_q = codigo_cidade(dest)
        for mes in meses:
            for b in buscar_ofertas(token, orig_q, dest_q, mes, ida_volta=True):
                n = normalizar(b, orig, dest)
                if not n:
                    continue
                ch = (n["ida"], n["volta"], n["voo"], n["preco"])
                if ch in vistos:
                    continue
                vistos.add(ch)
                novos.append(n)
            time.sleep(args.pausa)
        for b in buscar_ofertas(token, orig_q, dest_q, meses[0], ida_volta=False):
            n = normalizar(b, orig, dest)
            if not n:
                continue
            ch = (n["ida"], n["volta"], n["voo"], n["preco"])
            if ch in vistos:
                continue
            vistos.add(ch)
            novos.append(n)
        rota["ofertas"] = sorted(rota["ofertas"] + novos, key=lambda o: (o["preco"], o["ida"]))[:40]
        rota["atualizado"] = datetime.now().strftime("%Y-%m-%dT%H:%M")
        agregar(rota)
        with lock:
            dados["rotas"][chave] = rota
            estado["feitas"] += 1
            if novos:
                estado["achou"] += 1
                print("  [%d/%d] %s %-26s %2d ofertas  min R$ %s" % (
                    estado["feitas"], len(novas_pendentes), chave, nome[:24], len(novos), rota.get("menor")), flush=True)
            if estado["feitas"] % 10 == 0:
                dados["gerado_em"] = datetime.now().strftime("%Y-%m-%dT%H:%M")
                salvar(dados)
        return chave

    with concurrent.futures.ThreadPoolExecutor(max_workers=args.paralelo) as pool:
        list(pool.map(coletar_rota, novas_pendentes))

    coletadas = estado["feitas"]
    dados["gerado_em"] = datetime.now().strftime("%Y-%m-%dT%H:%M")
    rotas_com_preco = {k: v for k, v in dados["rotas"].items() if v.get("menor")}
    dados["resumo"] = {
        "rotas_total": len(dados["rotas"]),
        "rotas_com_preco": len(rotas_com_preco),
        "ofertas_total": sum(len(v.get("ofertas") or []) for v in dados["rotas"].values()),
        "duracao_seg": round(time.time() - t0, 1),
    }
    salvar(dados)
    print("OK: %d rotas coletadas | %d rotas com preco | %d ofertas | %.0fs | %s" % (
        coletadas, len(rotas_com_preco), dados["resumo"]["ofertas_total"],
        time.time() - t0, SAIDA), flush=True)


if __name__ == "__main__":
    main()
