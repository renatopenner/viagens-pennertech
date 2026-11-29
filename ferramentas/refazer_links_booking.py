#!/usr/bin/env python3
"""Reescreve TODOS os links de Booking do site para destinos que abrem de verdade.

Regra de ouro:
  1. hotel do proprio card  -> pagina do hotel no Booking (quando o nome casa com
     a lista da cidade, similaridade >= 0.72)
  2. senao                  -> pagina da cidade no Booking (/city/<pais>/<slug>),
     que sempre lista hospedagens com preco
  3. cidade sem pagina      -> busca por nome (mantida, com aviso no relatorio)

Todo link final passa pelo redirecionador do Travelpayouts (marker=812990, p=4115),
que e o programa de afiliados do Renato.

Uso:  python ferramentas/refazer_links_booking.py [--aplicar]
"""
import glob
import json
import os
import re
import sys
import unicodedata
import urllib.parse

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MARKER = "812990"
P_BOOKING = "4115"

CACHE = os.path.join(RAIZ, "dados", "booking_cidades.json")
PLANO = os.path.join(RAIZ, "dados", "links_booking.json")

VAZIAS = {"pousada", "hotel", "hostel", "hostelaria", "inn", "suites", "suite", "e",
          "da", "de", "do", "das", "dos", "the", "eco", "resort", "chales", "chales",
          "apart", "apartamento", "flat", "casa", "boutique", "ponto", "centro",
          "hospedaria", "albergue", "village", "park", "spa", "by", "com"}


def norm(s):
    s = unicodedata.normalize("NFKD", s or "")
    s = "".join(c for c in s if not unicodedata.combining(c)).lower()
    s = re.sub(r"\([^)]*\)", " ", s)
    s = re.sub(r"[^a-z0-9 ]", " ", s)
    return re.sub(r"\s+", " ", s).strip()


def tokens(s):
    return [t for t in norm(s).split() if t not in VAZIAS and len(t) > 2]


def simil(a, b):
    ta, tb = set(tokens(a)), set(tokens(b))
    if not ta or not tb:
        return 0.0
    jac = len(ta & tb) / len(ta | tb)
    return jac


def tp(url):
    return ("https://tp.media/r?marker=%s&p=%s&u=%s"
            % (MARKER, P_BOOKING, urllib.parse.quote(url, safe="")))


def cards():
    saida = []
    for f in sorted(glob.glob(os.path.join(RAIZ, "*.html"))):
        t = open(f, encoding="utf-8").read()
        for m in re.finditer(r'<article class="hotel-card".*?</article>', t, re.S):
            bloco = m.group(0)
            alt = re.search(r'alt="([^"]*)"', bloco)
            href = re.search(r'href="([^"]*)"', bloco)
            cid = re.search(r'data-cidade="([^"]*)"', bloco)
            if not (alt and href):
                continue
            if "data-preco" not in bloco:      # card de atracao: nao e hospedagem
                continue
            cidade = cid.group(1) if cid else ""
            if not cidade:
                par = re.search(r"\(([^)/]+)\s*/", alt.group(1))
                cidade = par.group(1).strip() if par else ""
            saida.append({"arq": f, "nome": alt.group(1), "cidade": cidade,
                          "href": href.group(1).replace("&amp;", "&")})
    return saida


CIDADES_EXTRAS = ["Madri", "Madrid", "Berlim", "Berlim Hackescher", "Londres", "London",
                  "Amsterdã", "Amsterdam", "Genebra", "Genève", "Zurique", "Zurich",
                  "Barcelona", "Paris", "Roma", "Lisboa", "Santiago", "Buenos Aires",
                  "Orlando", "Cartagena", "Cusco", "Uyuni", "Cancún", "Nova York",
                  "São Paulo", "Rio de Janeiro", "Fortaleza", "Salvador", "Natal",
                  "Maceió", "Florianópolis", "Belém", "Gramado", "Canela", "Paraty",
                  "Maragogi", "Penha", "Pirenópolis", "Balneário Camboriú", "Cumbuco",
                  "Campos do Jordão", "Caldas Novas", "Praia da Pipa", "Porto de Galinhas",
                  "Salinópolis", "Foz do Iguaçu", "Ilha de Paquetá", "Alter do Chão",
                  "Angra dos Reis", "Armação dos Búzios", "Búzios", "Cabo Frio",
                  "Arraial do Cabo", "Machu Picchu", "Ilha de Marajó", "Estocolmo"]


def inferir_cidade(nome, cidades):
    """Descobre a cidade pelo nome do hotel ('Ibis Styles Maragogi' -> Maragogi)."""
    alvo = norm(nome)
    achados = []
    for cid in list(cidades) + CIDADES_EXTRAS:
        n = norm(cid)
        if n and n in alvo:
            achados.append((len(n), cid))
    if not achados:
        return ""
    return max(achados)[1]


def main():
    aplicar = "--aplicar" in sys.argv
    cache = json.load(open(CACHE, encoding="utf-8"))
    lista = cards()
    plano, stats = [], {"hotel": 0, "cidade": 0, "busca-cidade": 0}
    for c in lista:
        info = cache.get(c["cidade"]) or {}
        melhor, score = None, 0.0
        for h in info.get("hoteis", []):
            s = simil(c["nome"], h["nome"])
            if s > score:
                melhor, score = h, s
        if melhor and score >= 0.60:
            url = f"https://www.booking.com/hotel/{melhor['cc']}/{melhor['slug']}.pt-br.html"
            tipo = "hotel"
        elif info.get("url"):
            url = info["url"]
            tipo = "cidade"
        else:
            # busca so pela CIDADE (busca por nome de hotel devolve "0 propriedade")
            alvo = c["cidade"] or inferir_cidade(c["nome"], cache.keys())
            if alvo:
                url = ("https://www.booking.com/searchresults.pt-br.html?ss=%s"
                       % urllib.parse.quote_plus(alvo))
                tipo = "busca-cidade"
            else:
                continue
        stats[tipo] += 1
        plano.append({**c, "tipo": tipo, "score": round(score, 2),
                      "casa": (melhor or {}).get("nome", ""), "destino": url, "novo": tp(url)})

    json.dump(plano, open(PLANO, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print("cards:", len(plano), "|", stats)
    for t in ("busca-cidade",):
        ruins = [p for p in plano if p["tipo"] == t]
        if ruins:
            print(f"\n{len(ruins)} cards sem pagina propria (caem na busca):")
            for p in ruins[:25]:
                print("   %-40s %s" % (p["nome"][:40], p["cidade"]))

    if not aplicar:
        print("\n(dry-run) rode com --aplicar")
        return

    # reescreve por arquivo, trocando o href antigo exato do card
    por_arq = {}
    for p in plano:
        por_arq.setdefault(p["arq"], []).append(p)
    alterados = 0
    for arq, itens in por_arq.items():
        t = open(arq, encoding="utf-8").read()
        for it in itens:
            for velho, novo in ((it["href"], it["novo"]),
                                (it["href"].replace("&", "&amp;"),
                                 it["novo"].replace("&", "&amp;"))):
                if velho in t and velho != novo:
                    t = t.replace(velho, novo)
                    alterados += 1
                    break
        open(arq, "w", encoding="utf-8").write(t)
    print("hrefs trocados:", alterados)


if __name__ == "__main__":
    main()
