"""Vigia as relacoes de afiliado na Awin (programas aprovados x pendentes).

Uso:
  python ferramentas/awin_status.py            # relatorio completo
  python ferramentas/awin_status.py --mudo     # silencio quando nada mudou (cron)

Token: ~/.awin/token (primeira linha) ou variavel de ambiente AWIN_TOKEN.
Estado anterior: ~/.awin/estado.json — serve para detectar aprovacao nova.
"""
from __future__ import annotations

import json
import os
import sys
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

PUBLISHER = "3169987"
BASE = f"https://api.awin.com/publishers/{PUBLISHER}/programmes"
CASA = Path.home() / ".awin"
ARQ_TOKEN = CASA / "token"
ARQ_ESTADO = CASA / "estado.json"

# programas que interessam para o site (aparecem destacados no relatorio)
ALVO = {
    102459: "Decolar BR",
    105937: "Trivago BR",
    119147: "Trip.com BR",
    114348: "Rentcars BR",
    70066: "Unidas BR",
    106065: "Localiza BR",
    120992: "Melhor Seguro BR",
    131908: "eSIM Prime",
    10476: "Viator ES & LATAM",
    32843: "GOL",
    75746: "Azul",
}


def token() -> str:
    t = os.environ.get("AWIN_TOKEN", "").strip()
    if t:
        return t
    if ARQ_TOKEN.exists():
        return ARQ_TOKEN.read_text(encoding="utf-8").strip().splitlines()[0]
    raise SystemExit("sem token da Awin (~/.awin/token)")


def consultar(relacao: str) -> list[dict]:
    req = urllib.request.Request(
        f"{BASE}?relationship={relacao}",
        headers={"Authorization": "Bearer " + token()},
    )
    with urllib.request.urlopen(req, timeout=45) as r:
        return json.load(r)


def resumo(itens: list[dict]) -> dict:
    return {str(p.get("id")): (p.get("name") or "") for p in itens}


def main() -> None:
    mudo = "--mudo" in sys.argv
    joined = resumo(consultar("joined"))
    pending = resumo(consultar("pending"))

    anterior = {}
    if ARQ_ESTADO.exists():
        try:
            anterior = json.loads(ARQ_ESTADO.read_text(encoding="utf-8"))
        except Exception:
            anterior = {}

    aprovados_novos = [i for i in joined if i not in anterior.get("joined", {})]
    saiu = [i for i in anterior.get("joined", {}) if i not in joined]
    pendentes_novos = [i for i in pending if i not in anterior.get("pending", {})]

    linhas: list[str] = []
    primeiro = not anterior
    if primeiro:
        linhas.append(
            f"Awin: {len(joined)} programa(s) aprovado(s) e {len(pending)} pendente(s)."
        )
        pend_alvo = [f"{ALVO[int(i)]} ({i})" for i in pending if i.isdigit() and int(i) in ALVO]
        if pend_alvo:
            linhas.append("Aguardando aprovação: " + ", ".join(pend_alvo))
    else:
        for i in aprovados_novos:
            linhas.append(f"APROVADO: {joined[i]} (mid {i}) — já dá para usar os links.")
        for i in saiu:
            linhas.append(f"PERDIDO: {anterior['joined'][i]} (mid {i}) saiu dos aprovados.")
        for i in pendentes_novos:
            linhas.append(f"Novo pedido pendente: {pending[i]} (mid {i}).")

    if linhas:
        agora = datetime.now(timezone.utc).astimezone().strftime("%d/%m %H:%M")
        print(f"📋 Awin · {agora}\n" + "\n".join("• " + l for l in linhas))
    elif not mudo:
        print(f"Sem mudanças: {len(joined)} aprovado(s), {len(pending)} pendente(s).")

    CASA.mkdir(parents=True, exist_ok=True)
    ARQ_ESTADO.write_text(
        json.dumps({"joined": joined, "pending": pending}, ensure_ascii=False, indent=1),
        encoding="utf-8",
    )


if __name__ == "__main__":
    main()
