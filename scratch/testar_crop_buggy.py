from PIL import Image

im = Image.open(r'C:\Users\renat\SitesGithub\viagens-pennertech\img\cand_natal_1.jpg')
w, h = im.size
print("Original:", w, h)

# O buggy esta no meio (x aprox 450 a 530, y aprox 330 a 390)
# Se cortarmos uma janela focando no buggy, mar e praia:
# proporcao 16:9 ou 3:2
# Caixa de crop:
box = (100, 150, 960, 630) # largura 860, altura 480 (aprox 16:9)
cropped = im.crop(box)
cropped.save(r'C:\Users\renat\SitesGithub\viagens-pennertech\img\natal-pipa-passeio-buggy.jpg', 'JPEG', quality=88, optimize=True)
print("Crop salvo:", cropped.size)
