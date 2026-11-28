import json, shutil

# 1. Copiar as fotos para site-renato-penner
shutil.copy2(r'C:\Users\renat\SitesGithub\viagens-pennertech\img\natal-pipa-buggy-dunas-genipabu.jpg',
             r'C:\Users\renat\SitesGithub\site-renato-penner\img\natal-pipa-buggy-dunas-genipabu.jpg')
shutil.copy2(r'C:\Users\renat\SitesGithub\viagens-pennertech\img\natal-pipa-passeio-buggy.jpg',
             r'C:\Users\renat\SitesGithub\site-renato-penner\img\natal-pipa-passeio-buggy.jpg')

# 2. Atualizar HTMLs
def update_html(p):
    with open(p, 'r', encoding='utf-8') as f:
        t = f.read()
    
    # Substituir a foto antiga do buggy
    antiga_wiki = 'https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b1/Passeio_de_Buggy_nas_dunas_de_Genipabu_01.jpg/960px-Passeio_de_Buggy_nas_dunas_de_Genipabu_01.jpg'
    nova_foto = 'img/natal-pipa-buggy-dunas-genipabu.jpg'
    
    if antiga_wiki in t:
        t = t.replace(antiga_wiki, nova_foto)
        print(f"Foto atualizada no card de Natal & Pipa em {p}")
    else:
        print(f"Aviso: antiga_wiki nao encontrada em {p}")

    with open(p, 'w', encoding='utf-8') as f:
        f.write(t)

update_html(r'C:\Users\renat\SitesGithub\viagens-pennertech\index.html')
update_html(r'C:\Users\renat\SitesGithub\site-renato-penner\viagens.html')

# 3. Atualizar destinos_brasil_200.json
json_path = r'C:\Users\renat\SitesGithub\viagens-pennertech\data\destinos_brasil_200.json'
with open(json_path, 'r', encoding='utf-8') as f:
    destinos = json.load(f)

for d in destinos:
    n = d.get('nome', '')
    if n == 'Natal':
        d['foto'] = 'img/natal-pipa-buggy-dunas-genipabu.jpg'
        for a in d.get('atracoes', []):
            if 'Buggy' in a.get('nome', ''):
                a['foto'] = 'img/natal-pipa-buggy-dunas-genipabu.jpg'
    elif n == 'Genipabu':
        d['foto'] = 'img/natal-pipa-buggy-dunas-genipabu.jpg'
        for a in d.get('atracoes', []):
            if 'Buggy' in a.get('nome', ''):
                a['foto'] = 'img/natal-pipa-buggy-dunas-genipabu.jpg'
            elif 'Lagoa' in a.get('nome', ''):
                a['foto'] = 'img/natal-pipa-passeio-buggy.jpg'
    elif n == 'Praia da Pipa':
        for a in d.get('atracoes', []):
            if 'Buggy' in a.get('nome', ''):
                a['foto'] = 'img/natal-pipa-buggy-dunas-genipabu.jpg'

with open(json_path, 'w', encoding='utf-8') as f:
    json.dump(destinos, f, ensure_ascii=False, indent=2)

print("JSON atualizado com sucesso!")
