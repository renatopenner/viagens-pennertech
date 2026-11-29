#!/usr/bin/env python3
"""Troca a foto de um card de hotel/atracao por uma imagem real do proprio item.

Uso:
    python ferramentas/trocar_foto_hotel.py --imagem "C:/caminho/foto.png" \
        --slug hotel-tierra-viva-cusco --alt "Tierra Viva Cusco San Blas"

O que faz:
  1. otimiza a imagem para img/<slug>.jpg (max 1400 px, JPEG progressivo)
  2. localiza o <img ... alt="..."> cujo alt comeca com o texto informado e troca o src
  3. relata cada arquivo/pagina alterada

Nao commita: o deploy e feito a parte (git add -A && commit && push).
"""
import argparse
import glob
import os
import re
import sys

from PIL import Image

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def otimizar(origem, destino, largura_max=1400, qualidade=86):
    im = Image.open(origem).convert("RGB")
    if im.width > largura_max:
        im = im.resize((largura_max, round(im.height * largura_max / im.width)), Image.LANCZOS)
    im.save(destino, "JPEG", quality=qualidade, optimize=True, progressive=True)
    return im.size, os.path.getsize(destino)


def trocar(alt_inicio, novo_src, versao):
    padrao = re.compile(
        r'(<img[^>]*src=")([^"]+)(" alt="' + re.escape(alt_inicio) + r')', re.I)
    total, arquivos = 0, []
    for f in sorted(glob.glob(os.path.join(RAIZ, "*.html"))):
        t = open(f, encoding="utf-8").read()
        novo, n = padrao.subn(lambda m: m.group(1) + novo_src + "?v=" + versao + m.group(3), t)
        if n:
            open(f, "w", encoding="utf-8").write(novo)
            arquivos.append((os.path.basename(f), n))
            total += n
    return total, arquivos


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--imagem", required=True, help="arquivo de origem (png/jpg)")
    ap.add_argument("--slug", required=True, help="nome do arquivo final, sem extensao (ex: hotel-tierra-viva-cusco)")
    ap.add_argument("--alt", required=True, help="inicio do alt do card alvo (ex: Tierra Viva Cusco San Blas)")
    ap.add_argument("--versao", default="real1", help="sufixo de cache-bust")
    a = ap.parse_args()

    destino = os.path.join(RAIZ, "img", a.slug + ".jpg")
    if not os.path.exists(a.imagem):
        sys.exit("imagem nao encontrada: " + a.imagem)
    tam, peso = otimizar(a.imagem, destino)
    print("gravado: img/%s.jpg  %dx%d  %d KB" % (a.slug, tam[0], tam[1], peso // 1024))

    total, arquivos = trocar(a.alt, "img/" + a.slug + ".jpg", a.versao)
    if not total:
        sys.exit("nenhum card com alt iniciando em %r" % a.alt)
    for nome, n in arquivos:
        print("  %-34s %d card(s)" % (nome, n))
    print("total: %d card(s) em %d pagina(s)" % (total, len(arquivos)))


if __name__ == "__main__":
    main()
