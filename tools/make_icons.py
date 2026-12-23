# 앱 아이콘: 솔숲 바탕 + 노란 텐트 + 모닥불.  python -X utf8 tools/make_icons.py
from PIL import Image, ImageDraw
S = 1024
def scene(pad):
    im = Image.new("RGBA", (S, S), "#17352f"); d = ImageDraw.Draw(im); k = (S - 2 * pad) / S
    P = lambda pts: [(pad + x * k, pad + y * k) for x, y in pts]
    d.rectangle([0, P([(0, 800)])[0][1], S, S], fill="#8fbf5f")
    d.polygon(P([(110, 800), (512, 190), (914, 800)]), fill="#ffc53d")
    d.polygon(P([(320, 800), (512, 420), (704, 800)]), fill="#14261f")
    d.polygon(P([(410, 800), (430, 690), (480, 640), (520, 540), (600, 680), (614, 800)]), fill="#f0592b")
    d.polygon(P([(465, 800), (480, 730), (520, 660), (562, 740), (562, 800)]), fill="#ffe08a")
    return im
def save(size, rnd, name, pad):
    im = scene(pad)
    if rnd:
        m = Image.new("L", (S, S), 0); ImageDraw.Draw(m).rounded_rectangle([0, 0, S - 1, S - 1], radius=225, fill=255); im.putalpha(m)
    im.resize((size, size), Image.LANCZOS).save(name)
save(192, True, "icon-192.png", 60); save(512, True, "icon-512.png", 60)
save(512, False, "icon-maskable-512.png", 190); save(180, False, "apple-touch-icon.png", 110)
