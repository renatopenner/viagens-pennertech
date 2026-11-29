# -*- coding: utf-8 -*-
"""Auditoria de imagens do PennerTech Viagens.

Verifica:
  1. arquivos locais referenciados em <img src="img/..."> que nao existem (foto em branco)
  2. URLs remotas que nao respondem 200
  3. a mesma URL usada em varios destinos (foto generica no lugar da cidade)

Uso:
  python ferramentas/auditar_imagens.py            # relatorio
  python ferramentas/auditar_imagens.py --json out.json
"""
import argparse
import glob
import json
import os
import re
import sys
import urllib.error
import urllib.request
from collections import defaultdict

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Safari/537.36"


def htmls():
    arquivos = []
    for padrao in ("*.html", "rotas/*.html"):
        arquivos.extend(glob.glob(os.path.join(RAIZ, padrao)))
    return sorted(arquivos)


def refs_locais():
    """img/x.jpg -> lista de (arquivo_html, linha)"""
    usos = defaultdict(list)
    for arq in htmls():
        try:
            txt = open(arq, encoding="utf-8", errors="ignore").read()
        except Exception:
            continue
        for m in re.finditer(r'src="(img/[^"?#]+)', txt):
            usos[m.group(1)].append(os.path.basename(arq))
    return usos


def refs_remotas():
    usos = defaultdict(list)
    for arq in htmls():
        try:
            txt = open(arq, encoding="utf-8", errors="ignore").read()
        except Exception:
            continue
        for m in re.finditer(r'src="(https?://[^"?#\s]+)', txt):
            usos[m.group(1)].append(os.path.basename(arq))
    for arq in glob.glob(os.path.join(RAIZ, "data", "*.json")):
        try:
            dados = json.load(open(arq, encoding="utf-8"))
        except Exception:
            continue
        if not isinstance(dados, list):
            continue
        for d in dados:
            for campo in ("imagem", "foto", "img"):
                v = d.get(campo)
                if isinstance(v, str) and v.startswith("http"):
                    usos[v].append("data:%s:%s" % (os.path.basename(arq), d.get("nome")))
    return usos


def status_url(url, timeout=12):
    try:
        req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "image/*,*/*"})
        with urllib.request.urlopen(req, timeout=timeout) as r:
            tipo = r.headers.get("content-type", "")
            n = len(r.read(2048))
            return r.status, tipo, n
    except urllib.error.HTTPError as e:
        return e.code, "", 0
    except Exception as e:
        return None, str(e)[:60], 0


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--json", default="")
    ap.add_argument("--sem-rede", action="store_true")
    args = ap.parse_args()

    locais = refs_locais()
    faltando = {k: v for k, v in locais.items() if not os.path.exists(os.path.join(RAIZ, k))}
    print("=== 1. IMAGENS LOCAIS ===")
    print("referencias locais: %d | arquivos ausentes: %d" % (len(locais), len(faltando)))
    for k, v in sorted(faltando.items()):
        print("  FALTA %-55s usado em %s" % (k, ", ".join(sorted(set(v)))[:70]))

    remotas = refs_remotas()
    print("\n=== 2. IMAGENS REMOTAS ===")
    print("URLs distintas: %d" % len(remotas))
    quebradas = {}
    if not args.sem_rede:
        for i, url in enumerate(sorted(remotas), 1):
            st, tipo, n = status_url(url)
            if st != 200 or "image" not in (tipo or ""):
                quebradas[url] = (st, tipo, rotulos(remotas[url]))
            if i % 25 == 0:
                print("  ... %d/%d" % (i, len(remotas)), flush=True)
    print("quebradas/invalidas: %d" % len(quebradas))
    for url, (st, tipo, rot) in quebradas.items():
        print("  %-4s %-22s %s  -> %s" % (st, (tipo or "")[:20], url[:80], rot))

    print("\n=== 3. FOTO REPETIDA EM VARIOS DESTINOS ===")
    repetidas = {u: v for u, v in remotas.items() if len({x for x in v if x.startswith("data:")}) >= 3}
    for u, v in sorted(repetidas.items(), key=lambda kv: -len(kv[1]))[:15]:
        print("  %2dx %s" % (len(v), u[:90]))

    if args.json:
        json.dump({"locais_ausentes": faltando,
                   "remotas_quebradas": {k: v[0] for k, v in quebradas.items()},
                   "repetidas": {k: len(v) for k, v in repetidas.items()}},
                  open(args.json, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
        print("\nrelatorio salvo em", args.json)

    return 0


def rotulos(lista):
    nomes = [x.split(":")[-1] for x in lista if x.startswith("data:")]
    return ", ".join(nomes[:4]) + ("..." if len(nomes) > 4 else "")


if __name__ == "__main__":
    sys.exit(main())
