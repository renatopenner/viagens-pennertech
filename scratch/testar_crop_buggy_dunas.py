from PIL import Image

im2 = Image.open(r'C:\Users\renat\SitesGithub\viagens-pennertech\img\cand_buggy_2.jpg')
w, h = im2.size
# Os buggies estao na faixa y: 350 a 600, x: 50 a 920
box2 = (40, 260, 940, 680)
cropped2 = im2.crop(box2)
cropped2.save(r'C:\Users\renat\SitesGithub\viagens-pennertech\img\natal-pipa-buggy-dunas-genipabu.jpg', 'JPEG', quality=88, optimize=True)
print("Crop 2 salvo:", cropped2.size)
