from PIL import Image
import shutil

# 1. Ajustar crop do Cristo Redentor
p_cristo = r'C:\Users\renat\SitesGithub\viagens-pennertech\img\cristo-redentor-corcovado.jpg'
im_c = Image.open(p_cristo)
w, h = im_c.size
box_c = (0, 50, w, int(w * 0.65) + 50)
im_c_crop = im_c.crop(box_c)
im_c_crop.save(p_cristo, 'JPEG', quality=88, optimize=True)
print("Cristo cropado:", im_c_crop.size)

# 2. Copiar fotos para site-renato-penner
fotos = [
    'cataratas-do-iguacu.jpg',
    'beto-carrero-world.jpg',
    'cristo-redentor-corcovado.jpg',
    'beach-park-fortaleza.jpg',
    'belem-ilha-do-combu.jpg'
]

for f in fotos:
    src = rf'C:\Users\renat\SitesGithub\viagens-pennertech\img\{f}'
    dst = rf'C:\Users\renat\SitesGithub\site-renato-penner\img\{f}'
    shutil.copy2(src, dst)
    print(f"Copiado {f} para site-renato-penner")

# 3. Atualizar index.html e viagens.html
def update_files(p):
    with open(p, 'r', encoding='utf-8') as fl:
        t = fl.read()

    # Beto Carrero
    t = t.replace('https://images.unsplash.com/photo-1513889961551-628c1e5e2ee9?auto=format&fit=crop&w=800&q=80', 'img/beto-carrero-world.jpg')
    # Cristo Redentor
    t = t.replace('https://images.unsplash.com/photo-1483729558449-99ef09a8c325?auto=format&fit=crop&w=800&q=80', 'img/cristo-redentor-corcovado.jpg')
    # Cataratas do Iguaçu
    t = t.replace('https://images.unsplash.com/photo-1589553416260-f586c8f1514f?auto=format&fit=crop&w=800&q=80', 'img/cataratas-do-iguacu.jpg')
    # Beach Park
    t = t.replace('https://images.unsplash.com/photo-1584132967334-10e028bd69f7?auto=format&fit=crop&w=800&q=80', 'img/beach-park-fortaleza.jpg')
    # Combu
    t = t.replace('https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?auto=format&fit=crop&w=800&q=80', 'img/belem-ilha-do-combu.jpg')

    with open(p, 'w', encoding='utf-8') as fl:
        fl.write(t)
    print(f"Atualizado HTML em {p}")

update_files(r'C:\Users\renat\SitesGithub\viagens-pennertech\index.html')
update_files(r'C:\Users\renat\SitesGithub\site-renato-penner\viagens.html')

print("Concluído!")
