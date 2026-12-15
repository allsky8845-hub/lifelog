# 앱 아이콘(나날)을 그리는 스크립트예요.
# 같은 모양으로 PNG(앱 아이콘)와 SVG(브라우저 탭·머리글 아이콘)를 함께 만들어요.
# 실행: python3 tools/make_icons.py   (Pillow 필요)
import math, os
from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

BG = '#F5EEE4'      # 따뜻한 미색 바탕
SUN = '#F6D3A1'     # 연한 살구색 해
MOUND = '#D9C3A5'   # 흙
STEM = '#4F6B52'    # 줄기
LEAF_L = '#8DB897'  # 왼쪽 잎(세이지 초록)
LEAF_R = '#E8957A'  # 오른쪽 잎(코럴)
VEIN = '#FFF8EE'

# 512 기준 좌표
def leaf(base, tip, width=0.34, bend=0.10, n=48):
    bx, by = base; tx, ty = tip
    dx, dy = tx - bx, ty - by
    L = math.hypot(dx, dy); nx, ny = -dy / L, dx / L
    up, down = [], []
    for i in range(n + 1):
        t = i / n
        w = width * L * math.sin(math.pi * t) ** 0.75
        b = bend * L * math.sin(math.pi * t)
        cx, cy = bx + dx * t + nx * b, by + dy * t + ny * b
        up.append((cx + nx * w / 2, cy + ny * w / 2))
        down.append((cx - nx * w / 2, cy - ny * w / 2))
    return up + down[::-1]

def vein(base, tip, bend=0.10, n=24):
    bx, by = base; tx, ty = tip
    dx, dy = tx - bx, ty - by
    L = math.hypot(dx, dy); nx, ny = -dy / L, dx / L
    pts = []
    for i in range(n + 1):
        t = 0.12 + 0.7 * i / n
        b = bend * L * math.sin(math.pi * t)
        pts.append((bx + dx * t + nx * b, by + dy * t + ny * b))
    return pts

def stem_pts(n=32):
    # 아래(256,392)에서 위(258,236)로 살짝 휘는 줄기
    p0, p1, p2 = (256, 392), (246, 320), (262, 236)
    return [((1-t)**2*p0[0] + 2*(1-t)*t*p1[0] + t*t*p2[0],
             (1-t)**2*p0[1] + 2*(1-t)*t*p1[1] + t*t*p2[1]) for t in (i/n for i in range(n+1))]

LEFT = ((250, 316), (138, 246), 0.08)
RIGHT = ((259, 262), (374, 184), -0.08)

def shapes():
    return {
        'sun': ((256, 232), 122),
        'mound': ((256, 398), 120, 30),
        'stem': stem_pts(),
        'leafL': leaf(LEFT[0], LEFT[1], bend=LEFT[2]),
        'leafR': leaf(RIGHT[0], RIGHT[1], bend=RIGHT[2]),
        'veinL': vein(LEFT[0], LEFT[1], bend=LEFT[2]),
        'veinR': vein(RIGHT[0], RIGHT[1], bend=RIGHT[2]),
    }

def draw(size, rounded, scale_art=1.0):
    S = 4 * size; k = S / 512
    img = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    if rounded:
        d.rounded_rectangle([0, 0, S - 1, S - 1], radius=int(112 * k), fill=BG)
    else:
        d.rectangle([0, 0, S, S], fill=BG)
    sh = shapes()
    def P(p):  # 그림을 가운데 기준으로 줄이기(마스크용 여백)
        x, y = p
        return ((256 + (x - 256) * scale_art) * k, (256 + (y - 256) * scale_art) * k)
    (cx, cy), r = sh['sun']; r *= scale_art * k; cx, cy = P((cx, cy))
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=SUN)
    sw = 18 * scale_art * k
    st = [P(p) for p in sh['stem']]
    d.line(st, fill=STEM, width=int(sw), joint='curve')
    for e in (st[0], st[-1]):
        d.ellipse([e[0] - sw / 2, e[1] - sw / 2, e[0] + sw / 2, e[1] + sw / 2], fill=STEM)
    (mx, my), rx, ry = sh['mound']; mx, my = P((mx, my)); rx *= scale_art * k; ry *= scale_art * k
    d.ellipse([mx - rx, my - ry, mx + rx, my + ry], fill=MOUND)
    d.polygon([P(p) for p in sh['leafL']], fill=LEAF_L)
    d.polygon([P(p) for p in sh['leafR']], fill=LEAF_R)
    vw = int(5 * scale_art * k)
    for key in ('veinL', 'veinR'):
        v = [P(p) for p in sh[key]]
        d.line(v, fill=VEIN, width=vw, joint='curve')
    return img.resize((size, size), Image.LANCZOS)

def path(pts):
    return 'M' + ' L'.join(f'{x:.1f} {y:.1f}' for x, y in pts) + ' Z'

def svg():
    sh = shapes()
    (cx, cy), r = sh['sun']; (mx, my), rx, ry = sh['mound']
    st = ' L'.join(f'{x:.1f} {y:.1f}' for x, y in sh['stem'])
    vl = ' L'.join(f'{x:.1f} {y:.1f}' for x, y in sh['veinL'])
    vr = ' L'.join(f'{x:.1f} {y:.1f}' for x, y in sh['veinR'])
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
<rect width="512" height="512" rx="112" fill="{BG}"/>
<circle cx="{cx}" cy="{cy}" r="{r}" fill="{SUN}"/>
<path d="M{st}" fill="none" stroke="{STEM}" stroke-width="18" stroke-linecap="round" stroke-linejoin="round"/>
<ellipse cx="{mx}" cy="{my}" rx="{rx}" ry="{ry}" fill="{MOUND}"/>
<path d="{path(sh['leafL'])}" fill="{LEAF_L}"/>
<path d="{path(sh['leafR'])}" fill="{LEAF_R}"/>
<path d="M{vl}" fill="none" stroke="{VEIN}" stroke-width="5" stroke-linecap="round"/>
<path d="M{vr}" fill="none" stroke="{VEIN}" stroke-width="5" stroke-linecap="round"/>
</svg>
'''

if __name__ == '__main__':
    draw(192, True).save(os.path.join(ROOT, 'icon-192.png'))
    draw(512, True).save(os.path.join(ROOT, 'icon-512.png'))
    draw(512, False, 0.84).save(os.path.join(ROOT, 'icon-maskable-512.png'))
    draw(180, False).convert('RGB').save(os.path.join(ROOT, 'apple-touch-icon.png'))
    with open(os.path.join(ROOT, 'icon.svg'), 'w') as f:
        f.write(svg())
    print('done')
