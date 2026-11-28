import json

with open(r'C:\Users\renat\SitesGithub\viagens-pennertech\data\destinos_brasil_200.json', 'r', encoding='utf-8') as f:
    destinos = json.load(f)

for d in destinos:
    n = d.get('nome', '')
    if any(k in n for k in ['Natal', 'Pipa', 'Genipabu']):
        print(f"=== {n} ===")
        print("Capa:", d.get('foto'))
        for a in d.get('atracoes', []):
            print(f"  Atração {a.get('nome')}: {a.get('foto')}")
