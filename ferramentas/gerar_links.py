"""Gera todos os links de afiliado do PennerTech Viagens a partir de um destino.

Uso:
  python ferramentas/gerar_links.py --destino Gramado --checkin 2026-12-30 --checkout 2027-01-06 --adultos 2
  python ferramentas/gerar_links.py --destino "Campos do Jordão" --hotel https://www.booking.com/hotel/br/xxx.pt-br.html
  python ferramentas/gerar_links.py --destino Gramado --html > bloco.html
  python ferramentas/gerar_links.py --testar <url>          (checa se o link redireciona com rastreio)
  python ferramentas/gerar_links.py --conferir arquivo.html (varre um HTML e testa todos os links de afiliado)

Regras que o script já aplica:
  * todo destino vai codificado em %XX dentro de u= / ued= (senão o link quebra em acento e espaço);
  * Booking sempre com datas e nº de hóspedes (sem isso o Booking cai na home / dá erro);
  * marca de campanha em cada rede (marker= na Travelpayouts, awinaffid= na Awin).
"""
import argparse
import re
import sys
import html
import urllib.parse
from datetime import date, timedelta

# ---------------------------------------------------------------- IDs reais
MARKER = "812990"           # Travelpayouts (Booking, Aviasales)
AWIN_AFFID = "3169987"      # Awin publisher
UA = ("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
      "(KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36")

PROGRAMAS = {
    # nome: (awinmid, status, site de destino)
    "booking":     ("TP:4115", "via Travelpayouts (marker 812990)", "https://www.booking.com"),
    "aviasales":   ("TP:4114", "via Travelpayouts (marker 812990)", "https://www.aviasales.com"),
    "esim":        ("131908", "ATIVO — comissão liberada", "https://esimprime.com"),
    "trip":        ("119147", "pendente na Awin (não paga até aprovar)", "https://br.trip.com"),
    "rentcars":    ("114348", "pendente na Awin", "https://www.rentcars.com/pt-br/"),
    "seguro":      ("120992", "pendente na Awin", "https://www.melhorseguro.com.br"),
    "viator":      ("10476", "pendente na Awin", "https://www.viator.com/pt-BR"),
}


def enc(url: str) -> str:
    """Codifica a URL de destino — é aqui que 90% dos links quebram."""
    return urllib.parse.quote(url, safe="")


# ------------------------------------------------------------------ Booking
def booking_busca(destino, checkin=None, checkout=None, adultos=2, quartos=1, criancas=0):
    if not checkin:
        d = date.today() + timedelta(days=30)
        checkin = d.isoformat()
        checkout = (d + timedelta(days=3)).isoformat()
    if not checkout:
        checkout = (date.fromisoformat(checkin) + timedelta(days=3)).isoformat()
    alvo = ("https://www.booking.com/searchresults.pt-br.html"
            f"?ss={urllib.parse.quote_plus(destino)}"
            f"&checkin={checkin}&checkout={checkout}"
            f"&group_adults={adultos}&no_rooms={quartos}&group_children={criancas}")
    return f"https://tp.media/r?marker={MARKER}&p=4115&u={enc(alvo)}"


def booking_hotel(url_hotel, checkin=None, checkout=None, adultos=2):
    """Deep link para a ficha do hotel (converte muito melhor que a busca)."""
    q = []
    if checkin:
        q.append(f"checkin={checkin}")
        q.append(f"checkout={checkout or (date.fromisoformat(checkin) + timedelta(days=3)).isoformat()}")
    q.append(f"group_adults={adultos}")
    alvo = url_hotel + (("&" if "?" in url_hotel else "?") + "&".join(q) if q else "")
    return f"https://tp.media/r?marker={MARKER}&p=4115&u={enc(alvo)}"


def booking_cidade(booking_city_slug, checkin=None, checkout=None, adultos=2):
    """Página de cidade do Booking (boa para rota/SEO): /city/br/gramado.pt-br.html"""
    url = f"https://www.booking.com/city/br/{booking_city_slug}.pt-br.html"
    return booking_hotel(url, checkin, checkout, adultos)


# ------------------------------------------------------------------ Awin
def awin(mid, url_destino):
    return f"https://www.awin1.com/cread.php?awinmid={mid}&awinaffid={AWIN_AFFID}&ued={enc(url_destino)}"


def aviasales(origem, destino, ida, volta=None, adultos=1):
    alvo = (f"https://www.aviasales.com/search/{origem}{ida[:2]}{ida[5:7]}"
            f"{destino}{volta[5:7] if volta else ida[5:7]}{volta[:2] if volta else ida[:2]}"
            f"{adultos}")
    return f"https://tp.media/r?marker={MARKER}&p=4114&u={enc('https://www.aviasales.com/')}"


def trip_voos(origem_cidade=None):
    base = "https://br.trip.com/flights/"
    return awin(PROGRAMAS["trip"][0], base)


def rentcars():
    return awin(PROGRAMAS["rentcars"][0], "https://www.rentcars.com/pt-br/")


def esim():
    return awin(PROGRAMAS["esim"][0], "https://esimprime.com/")


def seguro():
    return awin(PROGRAMAS["seguro"][0], "https://www.melhorseguro.com.br/")


def viator():
    return awin(PROGRAMAS["viator"][0], "https://www.viator.com/pt-BR/")


# ------------------------------------------------------------------ saída
def montar(destino, checkin=None, checkout=None, adultos=2, hotel=None):
    itens = [
        ("Booking — busca do destino", booking_busca(destino, checkin, checkout, adultos)),
        ("Aviasales — passagens", aviasales("BEL", "SAO", checkin or (date.today() + timedelta(days=45)).isoformat())),
        ("Trip.com — passagens", trip_voos()),
        ("Rentcars — aluguel de carro", rentcars()),
        ("eSIM Prime — chip internacional", esim()),
        ("Melhor Seguro — seguro viagem", seguro()),
        ("Viator — passeios", viator()),
    ]
    if hotel:
        itens.insert(1, ("Booking — ficha do hotel", booking_hotel(hotel, checkin, checkout, adultos)))
    return itens


def como_html(itens, destino):
    linhas = [f"<!-- Links PennerTech Viagens — {destino} -->"]
    for nome, url in itens:
        linhas.append(f'<a href="{url}" target="_blank" rel="noopener sponsored">{nome}</a>')
    return "\n".join(linhas)


def testar(url):
    """Abre o link e confere o redirecionamento SEM seguir adiante
    (seguir leva a página final, que costuma bloquear robô com 403)."""
    import urllib.error
    import urllib.request

    class SemRedirecionar(urllib.request.HTTPRedirectHandler):
        def redirect_request(self, *a, **k):
            return None

    op = urllib.request.build_opener(SemRedirecionar)
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    try:
        r = op.open(req, timeout=30)
        final = r.headers.get("Location") or r.geturl()
        codigo = r.status
    except urllib.error.HTTPError as e:
        final = e.headers.get("Location") or ""
        codigo = e.code
    except Exception as e:
        print("FALHA " + url[:88] + " :: " + str(e)[:70])
        return False

    rastreio = any(s in final for s in ("marker=", "awc=", "awinaffid", "allianceid", "utm_source=awin", "sv_campaign_id"))
    if codigo in (301, 302, 303, 307, 308) and rastreio:
        print("OK   " + url[:88])
        return True
    print(("SEM RASTREIO " if codigo in (301, 302, 303, 307, 308) else f"HTTP {codigo} ") + url[:88])
    if final:
        print("     -> " + final[:150])
    return False


def conferir(arquivo):
    texto = open(arquivo, encoding="utf-8", errors="ignore").read()
    links = sorted({html.unescape(u) for u in
                    re.findall(r'href="(https://(?:tp\.media|www\.awin1\.com)[^"]+)"', texto)})
    ruins = [u for u in links if not testar(u)]
    print(f"\n{len(links)} links de afiliado, {len(ruins)} com problema")
    for u in ruins:
        print("  quebrado:", u[:120])
    return 0 if not ruins else 1


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--destino")
    ap.add_argument("--checkin")
    ap.add_argument("--checkout")
    ap.add_argument("--adultos", type=int, default=2)
    ap.add_argument("--hotel")
    ap.add_argument("--html", action="store_true")
    ap.add_argument("--testar")
    ap.add_argument("--conferir")
    a = ap.parse_args()

    if a.testar:
        return 0 if testar(a.testar) else 1
    if a.conferir:
        return conferir(a.conferir)
    if not a.destino:
        ap.error("informe --destino")

    itens = montar(a.destino, a.checkin, a.checkout, a.adultos, a.hotel)
    if a.html:
        print(como_html(itens, a.destino))
    else:
        print(f"\n== {a.destino} ({a.adultos} adulto(s)) ==\n")
        for nome, url in itens:
            print(f"{nome}\n  {url}\n")


if __name__ == "__main__":
    sys.exit(main())
