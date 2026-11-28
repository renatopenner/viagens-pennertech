import urllib.request, urllib.parse, json, time, os
from PIL import Image
import io

headers = {'User-Agent': 'PennerViagensBot/2.0'}

def search_commons(query):
    time.sleep(0.5)
    url = f"https://commons.wikimedia.org/w/api.php?action=query&list=search&srsearch={urllib.parse.quote(query)}&srnamespace=6&srlimit=5&format=json"
    req = urllib.request.Request(url, headers=headers)
    try:
        with urllib.request.urlopen(req) as r:
            data = json.loads(r.read().decode('utf-8'))
            return [item['title'] for item in data.get('query', {}).get('search', [])]
    except Exception as e:
        return []

def get_thumb(file_title):
    time.sleep(0.5)
    api_url = f"https://commons.wikimedia.org/w/api.php?action=query&titles={urllib.parse.quote(file_title)}&prop=imageinfo&iiprop=url&iiurlwidth=960&format=json"
    req = urllib.request.Request(api_url, headers=headers)
    try:
        with urllib.request.urlopen(req) as resp:
            data = json.loads(resp.read().decode('utf-8'))
            for k, p in data.get('query', {}).get('pages', {}).items():
                ii = p.get('imageinfo', [{}])[0]
                return ii.get('thumburl') or ii.get('url')
    except Exception as e:
        return None

def download_and_crop(url, out_path):
    time.sleep(0.5)
    req = urllib.request.Request(url, headers=headers)
    try:
        with urllib.request.urlopen(req) as resp:
            im = Image.open(io.BytesIO(resp.read())).convert('RGB')
            # max largura 1080
            if im.width > 1080:
                h = int(im.height * (1080 / im.width))
                im = im.resize((1080, h), Image.Resampling.LANCZOS)
            im.save(out_path, 'JPEG', quality=85, optimize=True)
            print(f"Salvo: {out_path} ({im.size})")
            return True
    except Exception as e:
        print(f"Erro em {url}: {e}")
        return False

consultas = {
    "cataratas-do-iguacu.jpg": "Cataratas do Iguaçu Garganta do Diabo",
    "beto-carrero-world.jpg": "Castelo das Nações Beto Carrero World",
    "cristo-redentor-corcovado.jpg": "Cristo Redentor Rio de Janeiro Corcovado",
    "beach-park-fortaleza.jpg": "Beach Park Fortaleza Aquiraz",
    "belem-ilha-do-combu.jpg": "Ilha do Combu Belém Rio Guamá"
}

out_dir = r"C:\Users\renat\SitesGithub\viagens-pennertech\img"

for filename, q in consultas.items():
    print(f"Consultando: {q}...")
    res = search_commons(q)
    print(f"Resultados: {res}")
    for title in res:
        thumb = get_thumb(title)
        if thumb and ('jpg' in thumb.lower() or 'jpeg' in thumb.lower()):
            if download_and_crop(thumb, os.path.join(out_dir, filename)):
                break
