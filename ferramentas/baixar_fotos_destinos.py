# -*- coding: utf-8 -*-
"""
Fotos reais por destino — PennerTech Viagens

Problema que resolve: o catálogo tinha 328 destinos e apenas 39 imagens distintas
(uma foto genérica repetida em 70 cidades). Aqui cada destino recebe a foto real
do lugar, vinda da Wikipédia/Wikimedia Commons (licença livre, URL estável).

Uso:
  python ferramentas/baixar_fotos_destinos.py --limite 20     # teste
  python ferramentas/baixar_fotos_destinos.py                 # todos os que faltam
  python ferramentas/baixar_fotos_destinos.py --aplicar       # grava nos JSON do site

Saída:
  img/dest/<slug>.jpg            (1200x800, ~80 KB)
  dados/fotos_destinos.json      (mapa nome -> arquivo, pagina, credito, url original)
"""
import argparse
import json
import os
import re
import sys
import time
import unicodedata
import urllib.parse
import urllib.error
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from io import BytesIO

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DIR_FOTOS = os.path.join(RAIZ, "img", "dest")
MAPA = os.path.join(RAIZ, "dados", "fotos_destinos.json")
UA = "PennerTechViagens/1.0 (contato@pennertech.com.br)"

ARQS_JSON = ["data/destinos_brasil_200.json", "data/destinos_mundo.json"]

RUIM = re.compile(r"(map|mapa|flag|bandeira|bandera|coat|bras[aã]o|escudo|seal|locator|location|"
                  r"logo|icon|sprite|\.svg$|\.gif$|diagram|chart|arte_|escudo_)", re.I)


def normalizar(t):
    t = unicodedata.normalize("NFKD", t or "").encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z0-9]+", " ", t).strip()


def get_json(url, tentativas=3):
    for i in range(tentativas):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "application/json"})
            with urllib.request.urlopen(req, timeout=30) as r:
                return json.loads(r.read().decode("utf-8", "ignore"))
        except Exception:
            time.sleep(1.5 * (i + 1))
    return None


def get_bytes(url, tentativas=4):
    for i in range(tentativas):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "image/*",
                                                       "Referer": "https://pt.wikipedia.org/"})
            with urllib.request.urlopen(req, timeout=45) as r:
                return r.read()
        except urllib.error.HTTPError as e:
            if e.code in (429, 503):
                time.sleep(8 * (i + 1))
            else:
                time.sleep(2 * (i + 1))
        except Exception:
            time.sleep(2 * (i + 1))
    return None


def buscar_pagina(idioma, consulta):
    """Retorna (titulo, url_imagem, largura, altura) da imagem principal do artigo."""
    qs = urllib.parse.urlencode({
        "action": "query", "format": "json", "generator": "search",
        "gsrsearch": consulta, "gsrlimit": "3", "gsrnamespace": "0",
        "prop": "pageimages|coordinates", "piprop": "original|thumbnail|name",
        "pithumbsize": "1400", "pilimit": "3",
    })
    d = get_json("https://%s.wikipedia.org/w/api.php?%s" % (idioma, qs))
    if not d:
        return None
    paginas = (d.get("query") or {}).get("pages") or {}
    if not paginas:
        return None
    lista = sorted(paginas.values(), key=lambda p: p.get("index", 99))
    for p in lista:
        if not p.get("coordinates"):
            continue  # não é um lugar (pessoa, empresa, lista...)
        nome_arq = (p.get("pageimage") or "")
        if nome_arq and RUIM.search(nome_arq):
            continue
        orig = p.get("original") or {}
        thumb = p.get("thumbnail") or {}
        url = orig.get("source") or thumb.get("source")
        if not url:
            continue
        return {
            "titulo": p.get("title"),
            "arquivo": nome_arq,
            "url": url,
            "largura": orig.get("width") or thumb.get("width") or 0,
            "altura": orig.get("height") or thumb.get("height") or 0,
        }
    return None


def imagens_do_artigo(idioma, titulo, nome_cidade):
    """Fallback: pega imagens do corpo do artigo e escolhe a maior que cite a cidade."""
    qs = urllib.parse.urlencode({
        "action": "query", "format": "json", "titles": titulo,
        "prop": "images", "imlimit": "25",
    })
    d = get_json("https://%s.wikipedia.org/w/api.php?%s" % (idioma, qs))
    if not d:
        return None
    paginas = (d.get("query") or {}).get("pages") or {}
    nomes = []
    for p in paginas.values():
        for im in p.get("images") or []:
            t = im.get("title") or ""
            if RUIM.search(t) or not re.search(r"\.(jpg|jpeg|png)$", t, re.I):
                continue
            nomes.append(t)
    if not nomes:
        return None
    # prioriza arquivos que citam a cidade
    alvo = normalizar(nome_cidade).split()[0]
    nomes.sort(key=lambda t: (alvo not in normalizar(t), len(t)))
    for bloco in [nomes[:8], nomes[8:16]]:
        if not bloco:
            continue
        qs2 = urllib.parse.urlencode({
            "action": "query", "format": "json", "titles": "|".join(bloco),
            "prop": "imageinfo", "iiprop": "url|size", "iiurlwidth": "1400",
        })
        d2 = get_json("https://%s.wikipedia.org/w/api.php?%s" % (idioma, qs2))
        if not d2:
            continue
        for p in ((d2.get("query") or {}).get("pages") or {}).values():
            for ii in p.get("imageinfo") or []:
                if (ii.get("width") or 0) >= 900 and not RUIM.search(ii.get("url", "")):
                    return {"titulo": titulo, "arquivo": p.get("title"), "url": ii.get("url"),
                            "largura": ii.get("width"), "altura": ii.get("height"), "idioma": idioma}
    return None


def buscar_commons(consulta):
    """Último recurso: busca a foto direto no Wikimedia Commons (namespace 6 = arquivo)."""
    qs = urllib.parse.urlencode({
        "action": "query", "format": "json", "generator": "search",
        "gsrsearch": consulta + " filetype:bitmap", "gsrnamespace": "6", "gsrlimit": "6",
        "prop": "imageinfo", "iiprop": "url|size", "iiurlwidth": "1400",
    })
    d = get_json("https://commons.wikimedia.org/w/api.php?%s" % qs)
    if not d:
        return None
    paginas = (d.get("query") or {}).get("pages") or {}
    candidatos = []
    for p in paginas.values():
        t = p.get("title") or ""
        if RUIM.search(t):
            continue
        for ii in p.get("imageinfo") or []:
            if (ii.get("width") or 0) >= 1000:
                candidatos.append({"titulo": t, "arquivo": t,
                                   "url": ii.get("thumburl") or ii.get("url"),
                                   "largura": ii.get("width"), "altura": ii.get("height"),
                                   "idioma": "commons"})
    candidatos.sort(key=lambda c: -c["largura"])
    return candidatos[0] if candidatos else None


def variantes_de_nome(nome):
    """'Lençóis / Chapada Diamantina' -> ['Lençóis', 'Chapada Diamantina']."""
    v = [nome]
    for sep in [" / ", " & ", "/", "&", " e "]:
        if sep in nome:
            partes = [p.strip() for p in nome.split(sep) if p.strip()]
            v.extend(partes)
            break
    baixo = nome.lower()
    if baixo.startswith("praia da "):
        v.append(nome[9:])
    if baixo.startswith("praia dos ") or baixo.startswith("praia do "):
        v.append(nome[10:])
    if baixo.startswith("ilha de "):
        v.append(nome[8:])
    vistos = set()
    saida = []
    for x in v:
        if x and x.lower() not in vistos:
            vistos.add(x.lower())
            saida.append(x)
    return saida


def resolver(destino):
    nome = destino["nome"]
    uf = destino.get("uf") or destino.get("estado") or ""
    consultas = []
    for variante in variantes_de_nome(nome):
        consultas.extend([
            ("pt", '"%s" %s' % (variante, uf)),
            ("pt", '"%s" Brasil' % variante),
            ("pt", variante),
        ])
    alvo = normalizar(nome.split("/")[0].split("&")[0])
    for idioma, consulta in consultas:
        r = buscar_pagina(idioma, consulta)
        if not r:
            continue
        # a página encontrada precisa falar do lugar certo
        if alvo not in normalizar(r["titulo"] or ""):
            continue
        if (r.get("largura") or 0) < 900:
            alt = imagens_do_artigo(idioma, r["titulo"], nome)
            if alt:
                return alt
            continue
        r["idioma"] = idioma
        return r
    # último recurso: Commons pelo nome do lugar
    for variante in variantes_de_nome(nome):
        for termo in ['%s %s' % (variante, uf), '%s Brasil' % variante, '%s Brazil' % variante]:
            c = buscar_commons(termo)
            if c and normalizar(variante).split()[0] in normalizar(c["titulo"]):
                return c
    return None


def preparar_imagem(bruto, destino_saida):
    try:
        from PIL import Image
        im = Image.open(BytesIO(bruto))
        im = im.convert("RGB")
        largura, altura = im.size
        if largura < 700:
            return False
        alvo = (1200, 800)
        escala = max(alvo[0] / largura, alvo[1] / altura)
        nova = (max(alvo[0], int(largura * escala)), max(alvo[1], int(altura * escala)))
        im = im.resize(nova, Image.LANCZOS)
        esq = (im.width - alvo[0]) // 2
        topo = (im.height - alvo[1]) // 2
        im = im.crop((esq, topo, esq + alvo[0], topo + alvo[1]))
        im.save(destino_saida, "JPEG", quality=80, optimize=True, progressive=True)
        return True
    except Exception as e:
        print("  [img] falha em %s: %s" % (os.path.basename(destino_saida), str(e)[:60]))
        return False


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--limite", type=int, default=0)
    ap.add_argument("--aplicar", action="store_true")
    ap.add_argument("--paralelo", type=int, default=2)
    ap.add_argument("--pausa", type=float, default=0.4)
    ap.add_argument("--refazer", action="store_true")
    args = ap.parse_args()

    os.makedirs(DIR_FOTOS, exist_ok=True)
    mapa = {}
    if os.path.exists(MAPA):
        try:
            mapa = json.load(open(MAPA, encoding="utf-8"))
        except Exception:
            mapa = {}

    destinos = []
    vistos = set()
    for arq in ARQS_JSON:
        caminho = os.path.join(RAIZ, arq)
        if not os.path.exists(caminho):
            continue
        for d in json.load(open(caminho, encoding="utf-8")):
            chave = (d.get("id") or d["nome"], d["nome"])
            if d["nome"] in vistos:
                continue
            vistos.add(d["nome"])
            destinos.append(d)

    pendentes = []
    for d in destinos:
        registro = mapa.get(d["nome"]) or {}
        arquivo = os.path.join(RAIZ, "img", "dest", (d.get("id") or normalizar(d["nome"]).replace(" ", "-")) + ".jpg")
        if not args.refazer and registro.get("ok") and os.path.exists(arquivo):
            continue
        pendentes.append(d)

    if args.limite:
        pendentes = pendentes[:args.limite]
    print("destinos: %d | a resolver agora: %d" % (len(destinos), len(pendentes)), flush=True)

    def trabalhar(d):
        nome = d["nome"]
        slug = d.get("id") or normalizar(nome).replace(" ", "-")
        destino_arquivo = os.path.join(DIR_FOTOS, slug + ".jpg")
        r = resolver(d)
        if not r:
            return nome, {"ok": False, "motivo": "sem artigo/foto"}
        bruto = get_bytes(r["url"])
        if not bruto:
            return nome, {"ok": False, "motivo": "download falhou"}
        if not preparar_imagem(bruto, destino_arquivo):
            return nome, {"ok": False, "motivo": "imagem pequena/invalida"}
        return nome, {
            "ok": True,
            "arquivo": "img/dest/%s.jpg" % slug,
            "pagina": r["titulo"],
            "idioma": r.get("idioma"),
            "consumo_original": r["url"],
            "credito": "Wikimedia Commons / Wikipédia (%s)" % r.get("idioma", "pt"),
            "baixado_em": time.strftime("%Y-%m-%dT%H:%M"),
        }

    def trabalhar_com_pausa(d):
        time.sleep(args.pausa)
        return trabalhar(d)

    feitos = 0
    with ThreadPoolExecutor(max_workers=args.paralelo) as pool:
        for nome, res in pool.map(trabalhar_com_pausa, pendentes):
            mapa[nome] = res
            feitos += 1
            if feitos % 10 == 0 or not res.get("ok"):
                print("  [%d/%d] %-28s %s" % (feitos, len(pendentes), nome[:28],
                                              "ok" if res.get("ok") else res.get("motivo")), flush=True)
                json.dump(mapa, open(MAPA, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    json.dump(mapa, open(MAPA, "w", encoding="utf-8"), ensure_ascii=False, indent=1)

    ok = [k for k, v in mapa.items() if v.get("ok")]
    print("\ncom foto: %d/%d destinos" % (len(ok), len(destinos)))
    faltam = [k for k, v in mapa.items() if not v.get("ok")]
    if faltam:
        print("sem foto:", ", ".join(faltam[:40]))

    if args.aplicar:
        alterados = 0
        for arq in ARQS_JSON:
            caminho = os.path.join(RAIZ, arq)
            if not os.path.exists(caminho):
                continue
            dados = json.load(open(caminho, encoding="utf-8"))
            for d in dados:
                reg = mapa.get(d["nome"])
                if reg and reg.get("ok"):
                    if d.get("imagem") != reg["arquivo"] or d.get("foto") != reg["arquivo"]:
                        alterados += 1
                    d["imagem"] = reg["arquivo"]
                    d["foto"] = reg["arquivo"]
                    d["imagem_credito"] = reg.get("credito", "")
            json.dump(dados, open(caminho, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
        print("JSONs atualizados: %d destinos" % alterados)
    return 0


if __name__ == "__main__":
    sys.exit(main())
