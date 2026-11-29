#!/usr/bin/env python3
"""Colhe hoteis reais do Booking por cidade, com pausa e nova tentativa.

Grava dados/booking_cidades.json:
  { "<cidade>": {"dest_id": "-667681", "titulo": "...", "hoteis": [{"nome","cc","slug"}] } }

Booking derruba requisicoes em rajada (devolve pagina vazia). Por isso: 2,5 s entre
cidades, ate 3 tentativas e validacao pelo titulo.
"""
import json
import os
import re
import sys
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import resolver_links_booking as R

SAIDA = os.path.join(R.RAIZ, "dados", "booking_cidades.json")
GENERICAS = {"Brasil", "Global", "Internacional"}
PAUSA = 2.5


def colher(cidade, tentativas=3):
    if cidade in GENERICAS:
        return {}
    pais = R.PAIS.get(cidade, "br")
    url = f"https://www.booking.com/city/{pais}/{R.slug_cidade(cidade)}.pt-br.html"
    for n in range(tentativas):
        html = R.baixar_html(url)
        mt = re.search(r"<title>([^<]*)", html or "")
        tit = mt.group(1).strip() if mt else ""
        if html and tit:
            hoteis, vistos = [], set()
            for m in re.finditer(
                    r'href="https://www\.booking\.com/hotel/([a-z]{2})/([^"?.]+)\.pt-br\.html(?:\?[^"]*)?"'
                    r'[^>]*?title="([^"]+)"', html):
                cc, slug, t = m.group(1), m.group(2), m.group(3)
                if slug in vistos:
                    continue
                vistos.add(slug)
                nome = re.sub(r"\s+-\s+(Hotel|Pousada|Hostel|Apartamento|Casa|Resort|Alojamento|"
                              r"Aparthotel|Cama|Albergue|Estadia|Casa de).*$", "", t).strip()
                hoteis.append({"nome": nome, "cc": cc, "slug": slug})
            ids = re.findall(r"dest_id=(-?\d+)", html)
            if hoteis:
                return {"url": url, "dest_id": ids[0] if ids else None,
                        "titulo": tit[:80], "hoteis": hoteis}
        time.sleep(3 + n * 3)
    return {}


def main():
    cards = R.cards_do_html()
    cidades = sorted({c["cidade"] for c in cards if c["cidade"]})
    cache = json.load(open(SAIDA, encoding="utf-8")) if os.path.exists(SAIDA) else {}
    for i, cid in enumerate(cidades, 1):
        antigo = cache.get(cid) or {}
        if antigo.get("hoteis"):
            print(f"[{i}/{len(cidades)}] {cid} (cache)")
            continue
        r = colher(cid)
        cache[cid] = r
        print(f"[{i}/{len(cidades)}] {cid:<22} {'%d hoteis' % len(r['hoteis']) if r else 'FALHOU'}",
              flush=True)
        json.dump(cache, open(SAIDA, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
        time.sleep(PAUSA)
    ok = sum(1 for v in cache.values() if (v or {}).get("hoteis"))
    print(f"\ncidades com hoteis: {ok}/{len(cidades)}")


if __name__ == "__main__":
    main()
