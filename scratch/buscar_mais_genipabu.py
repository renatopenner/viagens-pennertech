import urllib.request, urllib.parse, json

headers = {'User-Agent': 'PennerViagensBot/2.0'}

def search_commons(query):
    url = f"https://commons.wikimedia.org/w/api.php?action=query&list=search&srsearch={urllib.parse.quote(query)}&srnamespace=6&srlimit=8&format=json"
    req = urllib.request.Request(url, headers=headers)
    with urllib.request.urlopen(req) as r:
        data = json.loads(r.read().decode('utf-8'))
        return [item['title'] for item in data.get('query', {}).get('search', [])]

for q in ["Praia de Genipabu", "Lagoa de Genipabu", "Genipabu dunas mar", "Pipa Rio Grande do Norte praia"]:
    print(q, search_commons(q))
