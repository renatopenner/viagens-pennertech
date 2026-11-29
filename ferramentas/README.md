# Modelo v23 — como o site ganha dinheiro agora

Substitui o "motor" v22 (que exibia preço em cache de terceiro, com data errada e rota vazia)
por três camadas simples: **tarifa registrada + botão que abre a mesma tarifa + receita
no que paga mais comissão**.

## Regra única

> Preço na página só existe se vier da mesma fonte que o botão abre.

Nenhum card mostra preço de uma fonte e leva o usuário para outra. Se não há tarifa
registrada para a rota, a página não inventa: mostra o botão do parceiro com rota e datas
já preenchidas.

## Peças

| Peça | Arquivo | O que faz |
|---|---|---|
| Coletor | `ferramentas/coletor_precos.py` | Consulta a API Travelpayouts (Aviasales) rota por rota e grava preço, cia, escalas, datas e o **link da própria tarifa** em `dados/precos.json` |
| Gerador | `ferramentas/gerar_rotas.py` | Cria `rotas/<origem>-<destino>.html` (uma página indexável por rota), `rotas/index.html`, atualiza `sitemap.xml` e `dados/rotas_publicadas.json` |
| Painel | `js/motor-voos.js` | Lê `dados/precos.json` no navegador e monta o resultado da busca + bloco de hotéis/ingressos/eSIM/seguro |
| Consentimento | `js/consentimento.js` | Banner LGPD; o GA4 só carrega depois do "Aceitar" |
| Links | `ferramentas/afiliados.py` | Fonte única dos links comissionados (Awin Trip.com/eSIM/seguro, Travelpayouts Aviasales/Booking/Viator) |
| Automação | `ferramentas/atualizar_tarifas.cmd` + `tarefa-oculta.vbs` | Coleta, regenera, commita e publica todos os dias |

## Operação diária

Tarefa agendada `PennerTech Viagens - tarifas` roda `tarefa-oculta.vbs` às 06:10.
Log em `logs/atualizacao.log`. Se o PC estiver desligado, roda na próxima inicialização
(`StartWhenAvailable`).

Rodar na mão:

```
python ferramentas/coletor_precos.py --origens BEL,GRU,GIG,BSB --meses 3 --paralelo 5
python ferramentas/gerar_rotas.py
```

`--force` recoleta rotas atualizadas há menos de 20 h. Sem `--force`, o coletor pula o que
já está fresco, então dá para rodar várias vezes ao dia sem gastar cota.

## Medição

Evento GA4 `clique_afiliado` com `parceiro` (trip, aviasales, booking, viator, esim, seguro),
`rota` e `destino`. Serve para descobrir qual parceiro converte — e é o número que decide
se vale pedir White Label do Travelpayouts.

## Rollback

- `ferramentas/voltar_modelo_v22.ps1` restaura o site anterior (backup em
  `C:\PennerTech-Auditorias\backup_v22_antes_redesenho_2026-11-29`) e republica.
- Ou `git checkout modelo-v22-2026-11-29 -- .`
- O painel também tem o botão "Abrir parceiro direto", que imita o comportamento antigo
  (abre Trip.com na hora) sem trocar arquivo nenhum.

## O que NÃO é

- Não é metabusca ao vivo: não prometemos "tempo real" nem "menor preço do mercado".
- Não raspa site de companhia (LATAM/Azul/Copa/TAP bloqueiam e isso quebra contrato).
- Não emite passagem: a compra acontece no parceiro, com o preço do parceiro.
