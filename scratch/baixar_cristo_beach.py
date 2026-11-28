import urllib.request, urllib.parse, json, time, os
from PIL import Image
import io

headers = {'User-Agent': 'PennerViagensBot/2.0'}

def get_thumb(file_title):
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
    req = urllib.request.Request(url, headers=headers)
    try:
        with urllib.request.urlopen(req) as resp:
            im = Image.open(io.BytesIO(resp.read())).convert('RGB')
            if im.width > 1080:
                h = int(im.height * (1080 / im.width))
                im = im.resize((1080, h), Image.Resampling.LANCZOS)
            im.save(out_path, 'JPEG', quality=85, optimize=True)
            print(f"Salvo: {out_path} ({im.size})")
            return True
    except Exception as e:
        print(f"Erro em {url}: {e}")
        return False

# Cristo Redentor clássico braços abertos
thumb_cristo = get_thumb("File:Christ the Redeemer - Rio de Janeiro, Brazil - panoramio.jpg")
if not thumb_cristo:
    thumb_cristo = get_thumb("File:Cristo Redentor - Rio de Janeiro 2.jpg")
if not thumb_cristo:
    thumb_cristo = get_thumb("File:Cristo Redentor - Rio de Janeiro, Brasil.jpg")

if thumb_cristo:
    download_and_crop(thumb_cristo, r"C:\Users\renat\SitesGithub\viagens-pennertech\img\cristo-redentor-corcovado.jpg")

# Beach Park Insano
thumb_beach = get_thumb("File:Insano - Beach Park - Fortaleza CE - panoramio.jpg")
if not thumb_beach:
    thumb_beach = get_thumb("File:Maior toboagua do mundo.JPG")

if thumb_beach:
    download_and_crop(thumb_beach, r"C:\Users\renat\SitesGithub\viagens-pennertech\img\beach-park-fortaleza.jpg")
