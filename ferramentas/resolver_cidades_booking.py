#!/usr/bin/env python3
"""Descobre, por cidade, a pagina real do Booking e os hoteis dela.

Booking responde 200 em /city/<pais>/<slug>.pt-br.html quando o slug existe e
301 para /country/<pais> quando nao existe — esse e o teste de existencia.
"""
import json
import os
import re
import sys
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import resolver_links_booking as R

SAIDA = os.path.join(R.RAIZ, "dados", "booking_cidades.json")
UA = R.UA


ESTADO = {"Gramado": "rs", "Penha": "sc", "Cumbuco": "ce", "Maragogi": "al",
          "Pirenópolis": "go", "Praia da Pipa": "rn", "Caldas Novas": "go",
          "Campos do Jordão": "sp", "Canela": "rs", "Paraty": "rj",
          "Porto de Galinhas": "pe", "Ilha de Paquetá": "rj", "Alter do Chão": "pa"}




# slugs que o Booking publica em ingles (ou com outro nome) por cidade
OVERRIDE = {
    "Nova York": ("us", "new-york"), "Roma": ("it", "rome"), "Lisboa": ("pt", "lisbon"),
    "Londres": ("gb", "london"), "Veneza": ("it", "venice"), "Milão": ("it", "milan"),
    "Amsterdã": ("nl", "amsterdam"), "Berlim": ("de", "berlin"), "Zurique": ("ch", "zurich"),
    "Istambul": ("tr", "istanbul"), "Dubai": ("ae", "dubai"), "Tóquio": ("jp", "tokyo"),
    "Miami": ("us", "miami"), "Cancún": ("mx", "cancun"), "Punta Cana": ("do", "punta-cana"),
    "Cidade do México": ("mx", "mexico-city"), "Bogotá": ("co", "bogota"),
    "Lima": ("pe", "lima"), "Montevidéu": ("uy", "montevideo"),
    "Machu Picchu": ("pe", "aguas-calientes"), "Barcelona": ("es", "barcelona"),
    "Madri": ("es", "madrid"), "Paris": ("fr", "paris"), "Dublin": ("ie", "dublin"),
    "Frankfurt": ("de", "frankfurt-am-main"),
}


def candidatos(cidade):
    base = R.norm(cidade).replace(" ", "-")
    lista = [base, base + "-brasil", base.replace("-", "")]
    uf = ESTADO.get(cidade)
    if uf:
        lista = [f"{base}-{uf}", base] + lista
    if cidade.startswith("Ilha de "):
        lista += [base.replace("ilha-de-", "")]
    if cidade.startswith("Praia d"):
        lista += [base.replace("praia-da-", "").replace("praia-de-", "")]
    return list(dict.fromkeys(lista))


def cidade_confere(cidade, html):
    """Exige que o titulo dos hoteis cite a cidade (evita pagina de outra cidade)."""
    alvo = R.norm(cidade).split()[0]
    ms = re.findall(r'title="[^"]+ - (?:Hotel|Pousada|Hostel|Apartamento|Casa|Resort|Alojamento|'
                    r'Aparthotel|Cama|Albergue|Estadia|Casa de) em ([^"]+)"', html)
    return sum(1 for m in ms if alvo in R.norm(m)) >= 3


def buscar_cidade(url):
    """Uma requisicao so: devolve (status, url_efetiva, html)."""
    import subprocess, tempfile
    arq = os.path.join(tempfile.gettempdir(), "bk_cidade.html")
    p = subprocess.run(["curl", "-s", "-L", "-m", "45", "-A", UA, "-o", arq,
                        "-w", "%{http_code} %{url_effective}", url],
                       capture_output=True, text=True, timeout=70)
    cab = (p.stdout or "").strip().split(" ", 1)
    codigo = cab[0] if cab else ""
    efetiva = cab[1] if len(cab) > 1 else ""
    try:
        html = open(arq, encoding="utf-8", errors="ignore").read()
    except OSError:
        html = ""
    return codigo, efetiva, html


def resolver(cidade):
    if cidade in ("Brasil", "Global", "Internacional"):
        return {}
    pais, slugs = R.PAIS.get(cidade, "br"), candidatos(cidade)
    if cidade in OVERRIDE:
        pais, primeiro = OVERRIDE[cidade]
        slugs = [primeiro] + slugs
    for slug in slugs:
        url = f"https://www.booking.com/city/{pais}/{slug}.pt-br.html"
        codigo, efetiva, html = buscar_cidade(url)
        if codigo != "200" or len(html) < 50000 or "/city/" not in efetiva:
            continue
        if not cidade_confere(cidade, html):
            continue
        mt = re.search(r"<title[^>]*>([^<]*)", html)
        tit = mt.group(1).strip() if mt else ""
        hoteis, vistos = [], set()
        for m in re.finditer(
                r'href="https://www\.booking\.com/hotel/([a-z]{2})/([^"?.]+)\.pt-br\.html(?:\?[^"]*)?"'
                r'[^>]*?title="([^"]+)"', html):
            cc, s, t = m.group(1), m.group(2), m.group(3)
            if s in vistos:
                continue
            vistos.add(s)
            nome = re.sub(r"\s+-\s+(Hotel|Pousada|Hostel|Apartamento|Casa|Resort|Alojamento|Aparthotel|"
                          r"Cama|Albergue|Estadia|Casa de).*$", "", t).strip()
            hoteis.append({"nome": nome, "cc": cc, "slug": s})
        return {"url": efetiva.split("?")[0], "slug": slug, "titulo": tit[:90], "hoteis": hoteis}
    return {}


def main():
    cards = R.cards_do_html()
    cidades = sorted({c["cidade"] for c in cards if c["cidade"]})
    cache = json.load(open(SAIDA, encoding="utf-8")) if os.path.exists(SAIDA) else {}
    for i, cid in enumerate(cidades, 1):
        if (cache.get(cid) or {}).get("url"):
            print(f"[{i}/{len(cidades)}] {cid} (cache)")
            continue
        r = resolver(cid)
        cache[cid] = r
        json.dump(cache, open(SAIDA, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
        print(f"[{i}/{len(cidades)}] {cid:<24} {('%d hoteis | %s' % (len(r['hoteis']), r['titulo'][:45])) if r else 'SEM PAGINA'}", flush=True)
        time.sleep(0.8)
    ok = sum(1 for v in cache.values() if (v or {}).get("url"))
    print(f"\ncidades resolvidas: {ok}/{len(cidades)}")


if __name__ == "__main__":
    main()
