# -*- coding: utf-8 -*-
"""
Construtor de links de afiliado — PennerTech Viagens (modelo v23)
Todos os links saem com o identificador do Renato:
  - Awin (Trip.com voos, eSIM, seguro): awinaffid=3169987
  - Travelpayouts (Booking, Aviasales, Viator): marker=812990
Regra do modelo v23: só publicamos preço que veio da MESMA fonte que o botão abre.
"""
from urllib.parse import quote

AWIN_AFFID = "3169987"
AWIN_TRIP = "119147"
AWIN_ESIM = "131908"
AWIN_SEGURO = "120992"
MARKER = "812990"
P_BOOKING = "4115"
P_AVIASALES = "4114"
P_VIATOR = "3249"


def _awin(mid, target):
    return "https://www.awin1.com/cread.php?awinmid=%s&awinaffid=%s&ued=%s" % (
        mid, AWIN_AFFID, quote(target, safe=""))


def _tp(p, target):
    return "https://tp.media/r?marker=%s&p=%s&u=%s" % (MARKER, p, quote(target, safe=""))


def trip_voos(orig, dest, ida, volta=None, classe="y"):
    """Busca de voos na Trip.com com rota e datas preenchidas (Awin)."""
    u = ("https://br.trip.com/flights/showfarefirst?dcity=%s&acity=%s&ddate=%s"
         % (orig.lower(), dest.lower(), ida))
    u += "&rdate=%s&triptype=rt" % volta if volta else "&triptype=ow"
    u += "&class=%s&quantity=1" % classe
    return _awin(AWIN_TRIP, u)


def aviasales(orig, dest, ida, volta=None):
    """Busca no Aviasales com rota e datas (formato path: ORIG+DDMM+DEST+DDMM+PAX)."""
    ddmm_ida = ida[8:10] + ida[5:7]
    if volta:
        raw = "https://br.aviasales.com/search/%s%s%s%s1" % (
            orig, ddmm_ida, dest, volta[8:10] + volta[5:7])
    else:
        raw = "https://br.aviasales.com/search/%s%s%s1" % (orig, ddmm_ida, dest)
    return _tp(P_AVIASALES, raw)


def booking_hotel(destino_nome, checkin=None, checkout=None, adultos=2, quartos=1):
    """Busca de hospedagem no Booking (Travelpayouts p=4115)."""
    raw = ("https://www.booking.com/searchresults.pt-br.html?ss=%s&label=pennertech-voos"
           % quote(destino_nome, safe=""))
    if checkin:
        raw += "&checkin=%s" % checkin
    if checkout:
        raw += "&checkout=%s" % checkout
    raw += "&group_adults=%d&no_rooms=%d&group_children=0" % (adultos, quartos)
    return _tp(P_BOOKING, raw)


def viator(caminho):
    """Atrações/ingressos (Viator via Travelpayouts). caminho ex.: 'Rome/d511-ttd'."""
    return _tp(P_VIATOR, "https://www.viator.com/" + caminho.lstrip("/"))


def esim(regiao="europe"):
    return _awin(AWIN_ESIM, "https://esimprime.com/" + regiao.lstrip("/"))


def seguro():
    return _awin(AWIN_SEGURO, "https://www.melhorseguro.com.br/")


def carros(caminho):
    if not caminho:
        return "https://www.rentcars.com/pt-br/"
    return "https://www.rentcars.com/" + caminho.lstrip("/")


if __name__ == "__main__":
    print("Trip  :", trip_voos("BEL", "FCO", "2026-12-15", "2026-12-22")[:120], "...")
    print("Avia  :", aviasales("BEL", "FCO", "2026-12-15", "2026-12-22")[:120], "...")
    print("Hotel :", booking_hotel("Roma, Itália", "2026-12-15", "2026-12-22")[:120], "...")
