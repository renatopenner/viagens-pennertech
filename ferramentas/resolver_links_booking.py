#!/usr/bin/env python3
"""Resolve o link de afiliado de cada card de hotel para uma pagina real do Booking.

Estrategia:
  1. le todos os *.html e extrai os cards (nome no alt, cidade no data-cidade, href atual)
  2. para cada cidade, baixa a pagina de cidade do Booking (/city/<pais>/<slug>.pt-br.html),
     que responde a requisoes normais e lista os hoteis com nome + slug + dest_id
  3. casa o nome do card com o nome do hotel no Booking (normalizacao + similaridade)
  4. monta o link final: tp.media/r?marker=812990&p=4115&u=<url do hotel>
     - sem par: cai na busca da cidade com dest_id (sempre abre com resultados)
  5. grava o plano em dados/links_booking.json (dry-run) ou reescreve os hrefs (--aplicar)

Uso:
  python ferramentas/resolver_links_booking.py            # so relatorio
  python ferramentas/resolver_links_booking.py --aplicar  # reescreve os HTMLs
"""
import argparse
import glob
import json
import os
import re
import sys
import unicodedata
import urllib.parse

import requests
from difflib import SequenceMatcher

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
UA = ("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
      "(KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36")
MARKER = "812990"
PROGRAMA = "4115"
CACHE = os.path.join(RAIZ, "dados", "booking_cidades.json")

PAIS = {
    "Buenos Aires": "ar", "Cusco": "pe", "Machu Picchu": "pe", "Uyuni": "bo",
    "Cartagena": "co", "Santiago": "cl", "Montevidéu": "uy", "Lisboa": "pt",
    "Barcelona": "es", "Madri": "es", "Paris": "fr", "Londres": "gb",
    "Roma": "it", "Veneza": "it", "Milão": "it", "Amsterdã": "nl",
    "Berlim": "de", "Frankfurt": "de", "Zurique": "ch", "Dublin": "ie",
    "Istambul": "tr", "Dubai": "ae", "Tóquio": "jp", "Nova York": "us",
    "Miami": "us", "Orlando": "us", "Cancún": "mx", "Punta Cana": "do",
    "Cidade do México": "mx", "Bogotá": "co", "Lima": "pe",
}

VAZIAS = {"pousada", "hotel", "hostel", "hostelaria", "inn", "suites", "suite", "e",
          "da", "de", "do", "das", "dos", "the", "eco", "resort", "chales", "chalés",
          "apart", "apartamento", "flat", "casa", "pousada.", "boutique", "hotel,"}


def norm(s):
    s = unicodedata.normalize("NFKD", s or "")
    s = "".join(c for c in s if not unicodedata.combining(c))
    s = s.lower()
    s = re.sub(r"\([^)]*\)", " ", s)
    s = re.sub(r"[^a-z0-9 ]", " ", s)
    return re.sub(r"\s+", " ", s).strip()


def tokens(s):
    return [t for t in norm(s).split() if t not in VAZIAS and len(t) > 2]


def similaridade(a, b):
    ta, tb = set(tokens(a)), set(tokens(b))
    if not ta or not tb:
        return 0.0
    jac = len(ta & tb) / len(ta | tb)
    seq = SequenceMatcher(None, " ".join(tokens(a)), " ".join(tokens(b))).ratio()
    return max(jac, seq * 0.95)


def slug_cidade(cidade):
    s = norm(cidade).replace(" ", "-")
    return s


def baixar_html(url):
    """Baixa via curl (mesmos headers do navegador); requests fica como reserva."""
    import subprocess, tempfile
    arq = os.path.join(tempfile.gettempdir(), "bk_cidade.html")
    try:
        subprocess.run(["curl", "-s", "-L", "-m", "40", "-A", UA,
                        "-H", "Accept: text/html,application/xhtml+xml",
                        "-H", "Accept-Language: pt-BR,pt;q=0.9", "-o", arq, url],
                       timeout=60, check=False)
        txt = open(arq, encoding="utf-8", errors="ignore").read()
        if len(txt) > 20000:
            return txt
    except Exception:
        pass
    try:
        r = requests.get(url, headers={"User-Agent": UA, "Accept-Language": "pt-BR,pt;q=0.9"}, timeout=35)
        return r.text if r.status_code == 200 else ""
    except Exception:
        return ""


def baixar_cidade(cidade):
    """Devolve {'dest_id':..., 'hoteis':[{'nome','cc','slug'}]} ou None."""
    if cidade in ("Brasil", "Global", "Internacional"):
        return None
    pais = PAIS.get(cidade, "br")
    alvo = slug_cidade(cidade)
    for u in (f"https://www.booking.com/city/{pais}/{alvo}.pt-br.html",
              f"https://www.booking.com/city/{pais}/{alvo}/index.pt-br.html"):
        html = baixar_html(u)
        if not html:
            continue
        hoteis, vistos = [], set()
        for m in re.finditer(r'href="https://www\.booking\.com/hotel/([a-z]{2})/([^"?.]+)\.pt-br\.html'
                             r'(?:\?[^"]*)?"[^>]*?title="([^"]+)"', html):
            cc, slug, titulo = m.group(1), m.group(2), m.group(3)
            if slug in vistos:
                continue
            vistos.add(slug)
            nome = re.sub(r"\s+-\s+(Hotel|Pousada|Hostel|Apartamento|Casa|Resort|Alojamento).*$", "", titulo).strip()
            hoteis.append({"nome": nome, "cc": cc, "slug": slug})
        ids = re.findall(r"dest_id=(-?\d+)", html)
        if hoteis:
            tit = re.search(r"<title>([^<]*)", html)
            return {"url": u, "dest_id": ids[0] if ids else None, "hoteis": hoteis,
                    "nome_pagina": (tit.group(1)[:80] if tit else "")}
    return None


def cards_do_html():
    cards = []
    for f in sorted(glob.glob(os.path.join(RAIZ, "*.html"))):
        t = open(f, encoding="utf-8").read()
        for m in re.finditer(r'<article class="hotel-card".*?</article>', t, re.S):
            bloco = m.group(0)
            alt = re.search(r'alt="([^"]*)"', bloco)
            href = re.search(r'href="([^"]*)"', bloco)
            cid = re.search(r'data-cidade="([^"]*)"', bloco)
            if not alt or not href:
                continue
            cidade = cid.group(1) if cid else ""
            if not cidade:
                par = re.search(r"\(([^)/]+)\s*/", alt.group(1))
                cidade = par.group(1).strip() if par else ""
            cards.append({"arquivo": f, "nome": alt.group(1), "cidade": cidade,
                          "href": href.group(1).replace("&amp;", "&"), "bloco": bloco})
    return cards


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--aplicar", action="store_true")
    a = ap.parse_args()

    cards = cards_do_html()
    cidades = sorted({c["cidade"] for c in cards if c["cidade"]})
    print(f"{len(cards)} cards | {len(cidades)} cidades")

    cache = json.load(open(CACHE, encoding="utf-8")) if os.path.exists(CACHE) else {}
    for i, cid in enumerate(cidades, 1):
        if cid in cache:
            continue
        r = baixar_cidade(cid)
        cache[cid] = r or {}
        print(f"  [{i}/{len(cidades)}] {cid:<28} {'ok: %d hoteis' % len(r['hoteis']) if r else 'sem pagina de cidade'}")
    json.dump(cache, open(CACHE, "w", encoding="utf-8"), ensure_ascii=False, indent=1)

    plano, sem = [], []
    for c in cards:
        info = cache.get(c["cidade"]) or {}
        melhor, score = None, 0.0
        for h in info.get("hoteis", []):
            if not h.get("nome"):
                continue
            s = similaridade(c["nome"], h["nome"])
            if s > score:
                melhor, score = h, s
        cc = PAIS.get(c["cidade"], "br")
        if melhor and score >= 0.72:
            url = f"https://www.booking.com/hotel/{melhor['cc']}/{melhor['slug']}.pt-br.html?selected_currency=BRL"
            tipo = "hotel"
        elif info.get("dest_id"):
            url = ("https://www.booking.com/searchresults.pt-br.html?dest_id=%s&dest_type=city"
                   "&ss=%s&selected_currency=BRL" % (info["dest_id"], urllib.parse.quote_plus(c["nome"])))
            tipo = "busca-cidade"
        else:
            url = ("https://www.booking.com/searchresults.pt-br.html?ss=%s&selected_currency=BRL"
                   % urllib.parse.quote_plus(c["nome"]))
            tipo = "busca-solta"
        final = ("https://tp.media/r?marker=%s&p=%s&u=%s"
                 % (MARKER, PROGRAMA, urllib.parse.quote(url, safe="")))
        plano.append({**{k: v for k, v in c.items() if k != "bloco"}, "destino": tipo,
                      "score": round(score, 2), "casado": (melhor or {}).get("nome", ""), "novo": final})
        if tipo != "hotel":
            sem.append((c["nome"], c["cidade"], tipo, round(score, 2)))

    json.dump(plano, open(os.path.join(RAIZ, "dados", "links_booking.json"), "w", encoding="utf-8"),
              ensure_ascii=False, indent=1)
    por_tipo = {}
    for p in plano:
        por_tipo[p["destino"]] = por_tipo.get(p["destino"], 0) + 1
    print("\nplano:", por_tipo)
    print("\nsem pagina propria (%d):" % len(sem))
    for n, cid, t, s in sem[:40]:
        print("   %-46s %-18s %s (%.2f)" % (n[:46], cid[:18], t, s))

    if not a.aplicar:
        print("\n(dry-run) use --aplicar para reescrever os hrefs")
        return
    mudou = 0
    por_arquivo = {}
    for p in plano:
        por_arquivo.setdefault(p["arquivo"], []).append(p)
    for arq, itens in por_arquivo.items():
        t = open(arq, encoding="utf-8").read()
        for it in itens:
            antigo = it["href"].replace("&", "&amp;")
            novo = it["novo"].replace("&", "&amp;")
            if antigo in t:
                t = t.replace(antigo, novo)
                mudou += 1
        open(arq, "w", encoding="utf-8").write(t)
    print("hrefs reescritos:", mudou)


if __name__ == "__main__":
    main()
