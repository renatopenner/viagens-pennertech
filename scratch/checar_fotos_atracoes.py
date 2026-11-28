with open(r'C:\Users\renat\SitesGithub\viagens-pennertech\index.html', 'r', encoding='utf-8') as f:
    text = f.read()

import re
pattern = re.compile(r'<article class="hotel-card" data-cidade=.*?>(.*?)</article>', re.DOTALL)
m_grid = re.search(r'<div class="grid-hoteis-luxe" id="gridAtracoes">(.*?)</div>\s*</section>', text, re.DOTALL)
if m_grid:
    atr_cards = pattern.findall(m_grid.group(1))
    print(f"Total cards em #gridAtracoes: {len(atr_cards)}")
    for i, c in enumerate(atr_cards, 1):
        title = re.search(r'<h3 class="hotel-title-luxe">(.*?)</h3>', c)
        img = re.search(r'<img src="(.*?)"', c)
        print(f"[{i:02d}] {title.group(1) if title else 'Sem titulo'} -> {img.group(1) if img else 'Sem img'}")
