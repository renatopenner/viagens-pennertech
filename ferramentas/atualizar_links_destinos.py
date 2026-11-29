#!/usr/bin/env python3
"""Troca os link_booking dos destinos (data/destinos_*.json) por links que abrem.

Antes: busca solta por nome (ss=<destino>) -> o Booking devolve "0 propriedade".
Depois: pagina da cidade no Booking (/city/<pais>/<slug>), que lista hospedagens
com preco; sem pagina de cidade, mantem a busca mas com ss=<cidade> (nao a UF).

Todos passam pelo redirecionador do Travelpayouts (marker=812990, p=4115).
"""
import json
import os
import re
import sys
import unicodedata
import urllib.parse

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CACHE = os.path.join(RAIZ, "dados", "booking_cidades.json")
ARQUIVOS = ["data/destinos_brasil_200.json", "data/destinos_mundo.json"]


def norm(s):
    s = unicodedata.normalize("NFKD", s or "")
    s = "".join(c for c in s if not unicodedata.combining(c)).lower()
    return re.sub(r"[^a-z0-9 ]", " ", s).strip()


def tp(url):
    return ("https://tp.media/r?marker=812990&p=4115&u=%s"
            % urllib.parse.quote(url, safe=""))


def main():
    cache = json.load(open(CACHE, encoding="utf-8"))
    por_nome = {norm(k): v for k, v in cache.items() if v.get("url")}
    for rel in ARQUIVOS:
        p = os.path.join(RAIZ, rel)
        dados = json.load(open(p, encoding="utf-8"))
        mudou = 0
        for d in dados:
            cidade = (d.get("cidade_uf") or d.get("nome") or "").split(",")[0]
            info = por_nome.get(norm(cidade))
            if info:
                novo = tp(info["url"])
            else:
                novo = tp("https://www.booking.com/searchresults.pt-br.html?ss=%s"
                          % urllib.parse.quote_plus(cidade))
            if d.get("link_booking") != novo:
                d["link_booking"] = novo
                mudou += 1
        json.dump(dados, open(p, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
        print(f"{rel}: {mudou}/{len(dados)} link_booking atualizados")


if __name__ == "__main__":
    main()
