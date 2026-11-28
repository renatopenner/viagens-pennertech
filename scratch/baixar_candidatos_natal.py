import urllib.request, urllib.parse, json, time, os
from PIL import Image
import io

headers = {'User-Agent': 'PennerViagensBot/2.0'}

def get_thumb(file_title):
    time.sleep(0.5)
    api_url = f"https://commons.wikimedia.org/w/api.php?action=query&titles={urllib.parse.quote(file_title)}&prop=imageinfo&iiprop=url&iiurlwidth=800&format=json"
    req = urllib.request.Request(api_url, headers=headers)
    try:
        with urllib.request.urlopen(req) as resp:
            data = json.loads(resp.read().decode('utf-8'))
            for k, p in data.get('query', {}).get('pages', {}).items():
                ii = p.get('imageinfo', [{}])[0]
                return ii.get('thumburl') or ii.get('url')
    except Exception as e:
        return None

alvos = [
    "File:Praia de Genipabu - 2 (5304431130).jpg",
    "File:Lagoa de Genipabu (5303807037).jpg",
    "File:Genipabu banner Lagoon.jpg",
    "File:Praia de Genipabu - Natal.jpg",
    "File:Chapadão - Nome das falésias da Praia de Pipa, próximo de Natal, Rio Grande do Norte. 01.jpg"
]

for idx, f in enumerate(alvos, 1):
    thumb = get_thumb(f)
    print(idx, f, thumb)
    if thumb:
        try:
            req = urllib.request.Request(thumb, headers=headers)
            with urllib.request.urlopen(req) as r:
                im = Image.open(io.BytesIO(r.read())).convert('RGB')
                out_p = f"C:\\Users\\renat\\SitesGithub\\viagens-pennertech\\img\\cand_natal_{idx}.jpg"
                im.save(out_p, 'JPEG', quality=85)
                print(f"Salvo cand_natal_{idx}.jpg ({im.size})")
        except Exception as e:
            print(f"Erro {idx}: {e}")
