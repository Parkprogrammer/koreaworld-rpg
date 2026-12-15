"""
scripts/blender/gen_palaces.py, Blender 4.x 헤드리스 궁궐 전각 생성기 (MIT License)

입력: build/palaces/<id>.json (scripts/palaces/prepare_palaces.py, Overture/OSM footprint 기반)
출력: public/models/heroes/palace-<id>.glb + build/palaces/<id>.meta.json (충돌, 원거리 실루엣)

한국 궁궐 건축 문법 (치수는 footprint 비례 추정, 실측 아님):
  - 기단(장대석), 월대(근정전 2단, 중화전 등), 초석과 붉은 기둥(석간주), 창방과 공포 단청 띠,
  - 정면 분합문, 측면 회벽, 대문 판문, 행각은 복랑 가운데 벽, 정자와 누각은 개방 + 계자난간,
  - 지붕: 팔작, 우진각, 맞배, 모임. 오목한 지붕 물매, 안허리곡, 추녀 앙곡, 양성 바른 흰 용마루,
    내림, 추녀마루와 잡상, 합각벽, 서까래 단청 처마 밑면, 막새 줄. 무량각(강녕전 등)은 용마루 없음,
  - 중층(근정전, 근정문, 흥례문 등)은 아래 차양 지붕 + 위층 몸체 + 위 지붕, 경회루는 돌기둥 위 누마루,
  - 백골집(건청궁, 낙선재, 연경당 등)은 단청 없이 나무색, 선정전은 청기와,
  - 궁장(city_wall)과 내부 담: 장대석 하단, 회벽 상단, 기와 지붕 담장.
재질 3종 (그리기 3회): Palace_Atlas(단청, 문살, 석재 아틀라스 + 정점색), Palace_Giwa(반복 기와 텍스처 + 정점색),
  Night_Emissive(야간 처마 조명, A25 TOD 연동). LOD: 근거리 GLB + landmarks-meta farShapes 원거리 실루엣.

사용: blender --background --python-exit-code 1 --python scripts/blender/gen_palaces.py -- gyeongbokgung [...]
     또는 python(bpy 모듈) scripts/blender/gen_palaces.py gyeongbokgung
"""
import json
import math
import os
import sys

import bpy
import numpy as np

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
BUILD = os.path.join(ROOT, 'build', 'palaces')
OUT = os.path.join(ROOT, 'public', 'models', 'heroes')

# ── 색 (sRGB hex) ─────────────────────────────────────────────────────────────
C_STONE = 0xcfc8bb
C_STONE_D = 0xb3ab9d
C_STONE_TOP = 0xd9d3c7
C_COLUMN = 0x8c3626      # 석간주 기둥
C_COLUMN_PLAIN = 0x8a6748
C_BASE = 0xc9c2b4        # 초석
C_WHITE = 0xffffff
C_RIDGE_W = 0xe9e5dc     # 양성 바름
C_RIDGE_T = 0x3e4348
C_GIWA = 0x8f949a        # 기와 텍스처 곱 (텍스처 자체가 어두움)
C_GIWA_BLUE = 0x6fa0a8
C_WALL_UP = 0xd9cdb6
C_WALL_TOP = 0x8b8f94
C_RAIL = 0x7c2c20
C_RAIL_PLAIN = 0x7a5d42
C_JAPSANG = 0x5e646b
C_FLOOR = 0x9c7a58       # 마루
C_GLOW = 0xffd08a
BLUE_V = 0x2c4f8a


def lin(h):
    c = [((h >> 16) & 255) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255]
    return tuple((v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4) for v in c) + (1.0,)


# ── 띠 아틀라스 (1024², 아래가 v=0): 띠마다 가로 전체 폭, u는 반복(REPEAT)이라 긴 면도 사각형 하나 ──
AT = 1024
STRIPS = [  # 이름, 높이(px), u 1회 = 실제 길이(m) 의미
    ('white', 16), ('plaster', 32), ('floorwood', 32), ('plainband', 32), ('tileend', 48), ('ashlar', 80),
    ('band', 96), ('gongpo', 160), ('rafter', 96), ('wall', 128), ('gate', 96), ('gable', 48), ('doors', 160),
]
REG = {}
_y = 0
for _n, _h in STRIPS:
    REG[_n] = (0, _y, AT, _y + _h)
    _y += _h
assert _y <= AT


def make_atlas():
    rng = np.random.default_rng(7)
    img = np.ones((AT, AT, 3), np.float32)

    def rect(x0, y0, x1, y1, col):
        img[max(0, int(y0)):int(y1), max(0, int(x0)):int(x1)] = np.array(col, np.float32) / 255

    def fill(name, col):
        x0, y0, x1, y1 = REG[name]
        rect(x0, y0, x1, y1, col)

    def noise(name, amp):
        x0, y0, x1, y1 = REG[name]
        img[y0:y1, x0:x1] *= (1 + amp * (rng.random((y1 - y0, x1 - x0, 1)) - 0.5)).astype(np.float32)

    def disk(cx, cy, rr, col, clip):
        x0, y0, x1, y1 = clip
        yy, xx = np.ogrid[y0:y1, x0:x1]
        m = (xx - cx) ** 2 + (yy - cy) ** 2 <= rr * rr
        sub = img[y0:y1, x0:x1]
        sub[m] = np.array(col, np.float32) / 255

    GREEN = (64, 124, 98); DGREEN = (38, 86, 70); BLUE = (44, 78, 128); RED = (164, 52, 38)
    YEL = (214, 168, 70); WHITE = (236, 232, 220); BLACK = (34, 34, 36); PINK = (204, 120, 112)
    fill('white', (255, 255, 255))
    fill('plaster', (238, 232, 218)); noise('plaster', 0.06)
    fill('floorwood', (168, 132, 96)); noise('floorwood', 0.12)
    for gx in range(0, AT, 128): rect(gx, REG['floorwood'][1], gx + 3, REG['floorwood'][3], (120, 92, 66))
    fill('plainband', (156, 120, 84)); noise('plainband', 0.15)
    # 막새 줄 (1024 px = 4 m, 수막새 원 32개)
    x0, y0, x1, y1 = REG['tileend']
    fill('tileend', (70, 74, 78))
    for gx in range(0, AT, 32):
        disk(gx + 16, y0 + 30, 12, (118, 122, 126), REG['tileend'])
        disk(gx + 16, y0 + 30, 5, (88, 92, 96), REG['tileend'])
    rect(0, y0, AT, y0 + 12, (52, 56, 60))
    # 장대석 2켜 (1024 px = 4 m)
    x0, y0, x1, y1 = REG['ashlar']
    fill('ashlar', (206, 200, 188))
    mid = (y0 + y1) // 2
    rect(0, mid - 2, AT, mid + 2, (150, 144, 134)); rect(0, y1 - 3, AT, y1, (150, 144, 134))
    for gx in range(0, AT, 256): rect(gx, y0, gx + 3, mid, (150, 144, 134))
    for gx in range(128, AT, 256): rect(gx, mid, gx + 3, y1, (150, 144, 134))
    noise('ashlar', 0.12)
    # 창방 단청 (1024 px = 한 칸): 녹색 바탕, 양끝 머리초, 가운데 금문
    x0, y0, x1, y1 = REG['band']
    fill('band', GREEN)
    rect(0, y0, AT, y0 + 7, DGREEN); rect(0, y1 - 7, AT, y1, DGREEN)
    cy = (y0 + y1) // 2
    for ex in (0, AT - 230):
        rect(ex, y0 + 7, ex + 230, y1 - 7, BLUE)
        for k, col in enumerate((WHITE, RED, YEL, WHITE, BLUE)):
            disk(ex + 115, cy, 38 - k * 8, col, (ex, y0, ex + 230, y1))
        for k in range(5):
            rect(ex + 10 + k * 45, y0 + 10, ex + 24 + k * 45, y0 + 22, PINK)
            rect(ex + 10 + k * 45, y1 - 22, ex + 24 + k * 45, y1 - 10, PINK)
    for k in range(260, AT - 260, 44): rect(k, cy - 9, k + 26, cy + 9, YEL)
    rect(0, y0, 6, y1, BLACK); rect(AT - 6, y0, AT, y1, BLACK)
    # 다포 공포대 (1024 px = 한 칸, 공포 3조)
    x0, y0, x1, y1 = REG['gongpo']
    fill('gongpo', (30, 58, 50))
    cw = AT // 3
    for i in range(3):
        bx = i * cw + cw // 2
        for lvl, (hw, col) in enumerate(((120, GREEN), (92, BLUE), (66, GREEN), (40, RED))):
            yb = y0 + 10 + lvl * 36
            rect(bx - hw, yb, bx + hw, yb + 26, col)
            rect(bx - hw, yb, bx + hw, yb + 5, DGREEN)
            rect(bx - hw - 10, yb + 5, bx - hw, yb + 22, (200, 180, 120))
            rect(bx + hw, yb + 5, bx + hw + 10, yb + 22, (200, 180, 120))
        rect(bx - 22, y0 + 2, bx + 22, y0 + 10, YEL)
    rect(0, y1 - 12, AT, y1, DGREEN)
    noise('gongpo', 0.08)
    # 서까래 밑면 (1024 px = 4 m, 서까래 0.32 m 간격)
    x0, y0, x1, y1 = REG['rafter']
    fill('rafter', (204, 196, 176))
    for gx in range(0, AT, 80):
        rect(gx + 10, y0, gx + 58, y1, GREEN)
        rect(gx + 10, y0, gx + 58, y0 + 18, BLUE)
        rect(gx + 16, y0 + 4, gx + 52, y0 + 13, YEL)
        rect(gx + 10, y0 + 18, gx + 58, y0 + 24, RED)
    noise('rafter', 0.06)
    # 회벽 칸 (1024 px = 한 칸): 붉은 기둥선, 인방, 흰 벽, 아래 화방
    x0, y0, x1, y1 = REG['wall']
    fill('wall', (128, 46, 34))
    rect(40, y0 + 34, AT - 40, y1 - 26, (236, 230, 214))
    rect(40, y0 + 6, AT - 40, y0 + 28, (190, 174, 150))
    rect(40, (y0 + y1) // 2 + 4, AT - 40, (y0 + y1) // 2 + 12, (128, 46, 34))
    noise('wall', 0.05)
    # 판문 (1024 px = 한 칸, 두 짝)
    x0, y0, x1, y1 = REG['gate']
    fill('gate', (150, 48, 34))
    for gx in range(0, AT, 64): rect(gx, y0, gx + 4, y1, (110, 34, 26))
    for gy in (y0 + 16, y0 + 48, y0 + 80):
        for gx in range(24, AT - 16, 60): rect(gx, gy, gx + 10, gy + 6, (210, 176, 96))
    rect(AT // 2 - 5, y0, AT // 2 + 5, y1, (60, 24, 20))
    noise('gate', 0.06)
    # 합각 (1024 px = 4 m)
    x0, y0, x1, y1 = REG['gable']
    # 합각 널판: 짙은 석간주 바탕에 세로 널 이음, 아래쪽 띠만 밝은 테 (화려한 무늬 대신 실제 합각처럼 차분하게)
    fill('gable', (112, 42, 32))
    for gx in range(0, AT, 26): rect(gx, y0, gx + 2, y1, (78, 28, 22))
    rect(0, y0, AT, y0 + 4, (196, 184, 156))
    noise('gable', 0.04)
    # 분합문 (1024 px = 한 칸, 4짝 띠살 + 궁판)
    x0, y0, x1, y1 = REG['doors']
    fill('doors', (128, 46, 34))
    lw = AT // 4
    for i in range(4):
        lx0, lx1 = i * lw + 14, (i + 1) * lw - 14
        rect(lx0, y0 + 40, lx1, y1 - 8, (226, 214, 190))
        for gx in range(lx0 + 6, lx1, 14): rect(gx, y0 + 40, gx + 3, y1 - 8, (120, 44, 32))
        for gy in (y0 + 58, y0 + 64, y0 + 98, y0 + 104, y1 - 32, y1 - 26): rect(lx0, gy, lx1, gy + 3, (120, 44, 32))
        rect(lx0, y0 + 6, lx1, y0 + 34, (112, 40, 30))
        rect(lx0 + 12, y0 + 12, lx1 - 12, y0 + 28, (140, 56, 40))
    rect(0, y0, AT, y0 + 4, (70, 30, 24))
    rect(0, y0, 10, y1, (90, 34, 26)); rect(AT - 10, y0, AT, y1, (90, 34, 26))
    noise('doors', 0.05)
    a = np.ones((AT, AT, 4), np.float32)
    a[:, :, :3] = np.clip(img, 0, 1)
    return a


def make_giwa():
    """반복 기와 (256², u: 골 4줄, v: 경사 방향 4켜)."""
    S = 256
    u = (np.arange(S) + 0.5) / S
    v = (np.arange(S) + 0.5) / S
    U, V = np.meshgrid(u, v)
    ph = (U * 4) % 1.0
    ridge = np.clip(np.cos((ph - 0.5) * math.pi) ** 0.7, 0, 1)        # 수키와 볼록
    gut = np.clip(1 - np.abs(ph - 0.0) * 8, 0, 1) + np.clip(1 - np.abs(ph - 1.0) * 8, 0, 1)
    course = (V * 4) % 1.0
    lap = np.clip((course - 0.86) * 10, 0, 1)                          # 켜 이음 그림자
    base = 0.34 + 0.30 * ridge - 0.16 * gut - 0.10 * lap
    rng = np.random.default_rng(3)
    base *= 1 + 0.06 * (rng.random((S, S)) - 0.5)
    a = np.ones((S, S, 4), np.float32)
    for k, t in enumerate((1.0, 1.02, 1.06)):
        a[:, :, k] = np.clip(base * t, 0, 1)
    return a


def save_png(name, arr):
    h, w = arr.shape[:2]
    img = bpy.data.images.new(name, w, h, alpha=False)
    img.pixels.foreach_set(arr.ravel())
    p = os.path.join(BUILD, name + '.png')
    img.filepath_raw = p
    img.file_format = 'PNG'
    img.save()
    return img


def uvr(name, u, v):
    """u: 반복 좌표(1 = 띠 한 벌), v: 0..1 띠 안 (가장자리 2 px 여백)."""
    x0, y0, x1, y1 = REG[name]
    m = 2.0
    return (u, (y0 + m + (y1 - y0 - 2 * m) * min(1, max(0, v))) / AT)


def quad_uv(name, u0, u1):
    return [uvr(name, u0, 0), uvr(name, u1, 0), uvr(name, u1, 1), uvr(name, u0, 1)]


# ── 지오메트리 누적기 (three 좌표: X 동, Y 위, Z 남) ───────────────────────────
class Acc:
    def __init__(self):
        self.v, self.f, self.c, self.uv, self.sm = [], [], [], [], []

    def poly(self, pts, col, uvs=None, hint=None, smooth=False):
        pts = [tuple(map(float, p)) for p in pts]
        if hint is not None and len(pts) >= 3:
            n = None
            for i in range(1, len(pts) - 1):
                a = np.subtract(pts[i], pts[0]); b = np.subtract(pts[i + 1], pts[0])
                cr = np.cross(a, b)
                if np.linalg.norm(cr) > 1e-9: n = cr; break
            if n is None: return
            if np.dot(n, hint) < 0:
                pts = pts[::-1]
                if uvs: uvs = uvs[::-1]
        b = len(self.v)
        self.v.extend(pts)
        self.f.append(tuple(range(b, b + len(pts))))
        self.sm.append(smooth)
        cc = lin(col) if isinstance(col, int) else col
        self.c.extend([cc] * len(pts))
        self.uv.extend(uvs if uvs else [(0.03, 0.03)] * len(pts))


ATL, GIWA, GLOW = Acc(), Acc(), Acc()
COLL = []
FAR = []


class Frame:
    """직사각형 로컬 프레임: u 주축(용마루 방향), v 깊이, 원점 (x, z), 각 a."""

    def __init__(self, x, z, a):
        self.x, self.z, self.ca, self.sa = x, z, math.cos(a), math.sin(a)

    def p(self, u, y, v):
        return (self.x + u * self.ca - v * self.sa, y, self.z + u * self.sa + v * self.ca)

    def d(self, du, dv):
        return (du * self.ca - dv * self.sa, 0.0, du * self.sa + dv * self.ca)


def box(F, u0, u1, v0, v1, y0, y1, col, reg='white', top=True, sides=(1, 1, 1, 1), tile=0.0, topcol=None, topreg=None, bottom=False):
    """프레임 정렬 상자. tile>0이면 옆면을 tile m마다 나눠 아틀라스 영역을 반복."""
    def side(pa, pb, n):  # pa, pb: (u, v)
        L = math.hypot(pb[0] - pa[0], pb[1] - pa[1])
        ku = L / tile if tile > 0 else 1
        ATL.poly([F.p(pa[0], y0, pa[1]), F.p(pb[0], y0, pb[1]), F.p(pb[0], y1, pb[1]), F.p(pa[0], y1, pa[1])], col,
                 quad_uv(reg, 0, ku), F.d(*n))
    if sides[0]: side((u0, v1), (u1, v1), (0, 1))
    if sides[1]: side((u1, v0), (u0, v0), (0, -1))
    if sides[2]: side((u1, v1), (u1, v0), (1, 0))
    if sides[3]: side((u0, v0), (u0, v1), (-1, 0))
    if top:
        tr = topreg or 'white'
        ATL.poly([F.p(u0, y1, v0), F.p(u1, y1, v0), F.p(u1, y1, v1), F.p(u0, y1, v1)], topcol or col,
                 [uvr(tr, 0, 0), uvr(tr, 1, 0), uvr(tr, 1, 1), uvr(tr, 0, 1)], (0, 1, 0))
    if bottom:
        ATL.poly([F.p(u0, y0, v0), F.p(u1, y0, v0), F.p(u1, y0, v1), F.p(u0, y0, v1)], col, None, (0, -1, 0))


def column(F, u, v, y0, y1, r, col, n=8):
    pts = [(u + r * math.cos(2 * math.pi * (i + 0.5) / n), v + r * math.sin(2 * math.pi * (i + 0.5) / n)) for i in range(n)]
    for i in range(n):
        a, b = pts[i], pts[(i + 1) % n]
        nm = ((a[0] + b[0]) / 2 - u, (a[1] + b[1]) / 2 - v)
        ATL.poly([F.p(a[0], y0, a[1]), F.p(b[0], y0, b[1]), F.p(b[0], y1, b[1]), F.p(a[0], y1, a[1])], col, None, F.d(*nm), smooth=True)


def grid_columns(W, D, bay_u, bay_v):
    nu = max(1, round(W / bay_u))
    nv = max(1, round(D / bay_v))
    us = [-W / 2 + W * i / nu for i in range(nu + 1)]
    vs = [-D / 2 + D * j / nv for j in range(nv + 1)]
    return us, vs


# ── 지붕 ──────────────────────────────────────────────────────────────────────
def g_prof(t):
    return 0.52 * t + 0.48 * t * t


def roof(F, W, D, ye, yr, kind, tint=C_GIWA, ridge=True, thick=0.32, soffit_to=0.3, japsang=0, plain=False, gable_inset=0.4, lift=None):
    """W×D 처마 외곽, ye 처마 높이(가운데), yr 용마루 높이. kind: paljak, ujingak, matbae, pyramid."""
    # lift: 추녀 끝 솟음(m). 주지 않으면 궁궐 비례, 민가(minga)는 낮게 준다
    if lift is None: lift = min(1.6, 0.045 * W + 0.15) if kind != 'matbae' else 0.12
    bowL = 0.02 * W if kind != 'matbae' else 0.0
    bowS = 0.02 * D
    if kind == 'paljak':
        tg = 0.58; xg = max(0.8, W / 2 - D * 0.5 * 0.7)
    elif kind == 'ujingak':
        tg = 1.0; xg = max(0.4, W / 2 - D / 2 * 0.9)
    elif kind == 'pyramid':
        tg = 1.0; xg = 0.0
    else:
        tg = 0.0; xg = W / 2
    zg = D / 2 * (1 - tg)
    H = yr - ye

    def Y(s, t, lifted=True):
        L = lift * abs(s) ** 2.6 * max(0.0, 1 - t / (tg if tg > 0 else 1)) ** 2 if lifted else 0
        return ye + H * g_prof(t) + L

    gcol = lin(tint)
    nsL = 1 if kind == 'matbae' else max(3, min(8, round(W / 5.5)))
    nsS = max(2, min(5, round(D / 5.0)))
    NT = 4 if kind != 'matbae' else 2
    under = lin(0xffffff)

    def emit_face(P, ns, nt, t0, t1, outward, uscale, vlen, soff=True, sreg='rafter'):
        # P(s, t) -> point; 그리드
        rows = []
        for j in range(nt + 1):
            t = t0 + (t1 - t0) * j / nt
            rows.append([P(-1 + 2 * i / ns, t) for i in range(ns + 1)])
        for j in range(nt):
            for i in range(ns):
                a, b, c, d = rows[j][i], rows[j][i + 1], rows[j + 1][i + 1], rows[j + 1][i]
                ta = t0 + (t1 - t0) * j / nt; tb = t0 + (t1 - t0) * (j + 1) / nt
                sa = -1 + 2 * i / ns; sb = -1 + 2 * (i + 1) / ns
                uvs = [(sa * uscale, ta * vlen), (sb * uscale, ta * vlen), (sb * uscale, tb * vlen), (sa * uscale, tb * vlen)]
                n = np.cross(np.subtract(b, a), np.subtract(d, a))
                if np.linalg.norm(n) < 1e-8:
                    n = np.cross(np.subtract(c, b), np.subtract(a, b))
                hint = (n[0], abs(n[1]) + 1e-3, n[2])
                GIWA.poly([a, b, c, d], gcol, uvs, (outward[0] * 0.3 + hint[0] * 0, 1.0, outward[2] * 0.3))
        if soff and soffit_to > 0:
            # 처마 밑면 (서까래)
            r0 = rows[0]
            tw = t0 + (t1 - t0) * min(1, soffit_to / max(1e-3, (t1 - t0)))
            r1 = [P(-1 + 2 * i / ns, tw) for i in range(ns + 1)]
            for i in range(ns):
                a, b = r0[i], r0[i + 1]
                c, d = r1[i + 1], r1[i]
                q = [(a[0], a[1] - thick, a[2]), (b[0], b[1] - thick, b[2]), (c[0], c[1] - thick, c[2]), (d[0], d[1] - thick, d[2])]
                wl = math.dist((a[0], a[2]), (b[0], b[2])) / 4.0
                ATL.poly(q, under if not plain else lin(0xc8b49a), quad_uv(sreg, 0, wl), (0, -1, 0))
                # 막새 (처마 끝 세움면)
                f = [a, b, (b[0], b[1] - thick, b[2]), (a[0], a[1] - thick, a[2])]
                ATL.poly(f, C_WHITE, [uvr('tileend', 0, 1), uvr('tileend', wl, 1), uvr('tileend', wl, 0), uvr('tileend', 0, 0)], outward)

    for sg in (1, -1):  # 앞(+v), 뒤(-v) 긴 면
        out = F.d(0, sg)

        def PL(s, t, sg=sg):
            if tg > 0 and t <= tg:
                k = t / tg
                eu, ev = s * W / 2, sg * (D / 2 - bowL * (1 - s * s))
                tu, tv = s * xg, sg * zg
                u = eu + (tu - eu) * k; v = ev + (tv - ev) * k
            else:
                k = (t - tg) / (1 - tg) if tg < 1 else 1
                u = s * (xg if tg > 0 else W / 2); v = sg * zg * (1 - k) if tg > 0 else sg * (D / 2) * (1 - t)
            return F.p(u, Y(s, t), v)
        slope = math.hypot(D / 2, H)
        if kind == 'matbae':
            emit_face(PL, nsL, NT, 0, 1, out, W / 2 / 1.35, slope / 1.35)
        else:
            emit_face(PL, nsL, max(2, round(NT * tg)) if tg < 1 else NT, 0, tg, out, W / 2 / 1.35, slope * tg / 1.35)
            if tg < 1:
                emit_face(PL, max(2, round(nsL * xg / (W / 2))), max(2, NT - round(NT * tg)), tg, 1, out, xg / 1.35, slope * (1 - tg) / 1.35, soff=False)
    if kind != 'matbae':
        for sg in (1, -1):  # 좌우 합각/추녀 면
            out = F.d(sg, 0)

            def PS(s, t, sg=sg):
                k = t / tg
                eu, ev = sg * (W / 2 - bowS * (1 - s * s)), s * D / 2
                tu, tv = sg * xg, s * zg
                return F.p(eu + (tu - eu) * k, Y(s, t), ev + (tv - ev) * k)
            emit_face(PS, nsS, NT if tg >= 1 else max(2, round(NT * tg)), 0, tg, out, D / 2 / 1.35, math.hypot(W / 2 - xg, H * g_prof(tg)) / 1.35)
    # 합각벽 / 맞배 박공
    if kind in ('paljak', 'matbae'):
        for sg in (1, -1):
            gu = sg * (xg - gable_inset) if kind == 'paljak' else sg * (W / 2 - 0.55)
            t0 = tg
            steps = 4
            pts_l, pts_r = [], []
            for j in range(steps + 1):
                t = t0 + (1 - t0) * j / steps
                vz = zg * (1 - (t - t0) / (1 - t0)) if kind == 'paljak' else D / 2 * (1 - t)
                y = Y(1, t, False) - 0.15
                pts_l.append(F.p(gu, y, -vz)); pts_r.append(F.p(gu, y, vz))
            for j in range(steps):
                quad = [pts_l[j], pts_r[j], pts_r[j + 1], pts_l[j + 1]]
                gw = 2 * zg / 4.0 if kind == 'paljak' else D / 4.0
                vv = [(0, j / steps), (gw, j / steps), (gw, (j + 1) / steps), (0, (j + 1) / steps)]
                ATL.poly(quad, C_WHITE if not plain else lin(0xa98a68), [uvr('gable' if not plain else 'plainband', a, b) for a, b in vv], F.d(sg, 0))
    # 용마루
    hr = min(1.1, 0.35 + 0.025 * D)
    if ridge and kind != 'pyramid':
        ru = (xg if tg > 0 else W / 2) + 0.15
        wr = 0.30 + 0.01 * D
        box(F, -ru, ru, -wr, wr, yr - 0.25, yr + hr, C_RIDGE_W, topcol=C_RIDGE_T)
        for sg in ((1, -1) if japsang else ()):  # 취두: 기와색, 아래 넓고 위로 좁아지며 바깥으로 살짝 들린 2단
            th = 0.28 + 0.012 * D
            box(F, sg * ru - 0.28, sg * ru + 0.28, -wr, wr, yr + hr - 0.1, yr + hr + th, C_JAPSANG)
            box(F, sg * (ru + 0.06) - 0.17, sg * (ru + 0.06) + 0.17, -wr * 0.7, wr * 0.7, yr + hr + th, yr + hr + th * 1.7, C_JAPSANG)
    elif kind == 'pyramid':
        box(F, -0.35, 0.35, -0.35, 0.35, yr - 0.1, yr + 0.9, C_RIDGE_T)
    elif not ridge and kind != 'matbae':
        # 무량각: 둥근 마루 대신 낮은 회색 덮개
        ru = xg + 0.1
        box(F, -ru, ru, -0.4, 0.4, yr - 0.2, yr + 0.18, 0x6b7076)
    # 추녀마루 (+ 잡상)
    if kind in ('paljak', 'ujingak', 'pyramid'):
        for su in (1, -1):
            for sv in (1, -1):
                tt = tg if kind == 'paljak' else 1.0
                path = []
                nseg_h = 2 if japsang else 1
                for j in range(nseg_h + 1):
                    t = tt * j / nseg_h
                    k = t / tg if tg > 0 else 0
                    u = su * (W / 2 + (xg - W / 2) * k)
                    v = sv * (D / 2 + (zg - D / 2) * k)
                    path.append((u, Y(1, t), v))
                ridge_strip(F, path, 0.22, 0.32)
                if japsang:
                    for m in range(japsang):
                        k = (m + 1.3) / (japsang + 3) * 0.55
                        tj = tt * k
                        kj = tj / tg if tg > 0 else 0
                        u = su * (W / 2 + (xg - W / 2) * kj)
                        v = sv * (D / 2 + (zg - D / 2) * kj)
                        y = Y(1, tj)
                        if japsang == 11:  # 경회루: 꺾인 추녀마루 위에 몸통과 머리 실루엣
                            box(F, u - 0.14, u + 0.14, v - 0.14, v + 0.14, y + 0.18, y + 0.56, C_JAPSANG)
                            box(F, u - 0.11, u + 0.11, v - 0.11, v + 0.11, y + 0.56, y + 0.76, C_JAPSANG)
                        else:
                            box(F, u - 0.10, u + 0.10, v - 0.10, v + 0.10, y + 0.16, y + 0.48, C_JAPSANG, top=False)
        if kind == 'paljak':  # 내림마루 (합각 위 박공선)
            for su in (1, -1):
                for sv in (1, -1):
                    ng = 2 if japsang else 1
                    path = [(su * xg, Y(1, tg + (1 - tg) * j / ng, False), sv * zg * (1 - j / ng)) for j in range(ng + 1)]
                    ridge_strip(F, path, 0.2, 0.3)
    return xg, tg


def ridge_strip(F, path, hw, h):
    for j in range(len(path) - 1):
        (u0, y0, v0), (u1, y1, v1) = path[j], path[j + 1]
        du, dv = u1 - u0, v1 - v0
        L = math.hypot(du, dv) or 1
        nu, nv = -dv / L * hw, du / L * hw
        a0, a1 = F.p(u0 + nu, y0 + 0.05, v0 + nv), F.p(u1 + nu, y1 + 0.05, v1 + nv)
        b0, b1 = F.p(u0 - nu, y0 + 0.05, v0 - nv), F.p(u1 - nu, y1 + 0.05, v1 - nv)
        t0, t1 = F.p(u0, y0 + h, v0), F.p(u1, y1 + h, v1)
        ATL.poly([a0, a1, t1, t0], C_RIDGE_W, None, F.d(nu, nv))
        ATL.poly([b1, b0, t0, t1], C_RIDGE_W, None, F.d(-nu, -nv))


# ── 몸체 ──────────────────────────────────────────────────────────────────────
def bays_panels(F, us, vs, y0, y1, r, front, kind, plain):
    """둘레 기둥선 안쪽 벽, 문 (면마다 사각형 하나, u = 칸 수만큼 반복)."""
    if kind in ('pavilion', 'raised', 'corridor'): return
    inset = r * 0.4
    col = C_WHITE if not plain else 0xd9c8b0
    nb = len(us) - 1
    for sg in (1, -1):
        pv = (vs[-1] if sg > 0 else vs[0]) - sg * inset
        reg = 'doors' if kind == 'hall' or (kind == 'annex' and sg == front) else 'wall'
        spans = [(0, nb)]
        if kind == 'gate':
            reg = 'wall'
            m0 = nb // 2 if nb % 2 else nb // 2 - 1
            m1 = nb // 2 + 1
            spans = [(0, m0), (m1, nb)]
        for i0, i1 in spans:
            if i1 <= i0: continue
            ATL.poly([F.p(us[i0], y0, pv), F.p(us[i1], y0, pv), F.p(us[i1], y1, pv), F.p(us[i0], y1, pv)], col, quad_uv(reg, 0, i1 - i0), F.d(0, sg))
    for sg in (1, -1):
        pu = (us[-1] if sg > 0 else us[0]) - sg * inset
        ATL.poly([F.p(pu, y0, vs[0]), F.p(pu, y0, vs[-1]), F.p(pu, y1, vs[-1]), F.p(pu, y1, vs[0])], col, quad_uv('wall', 0, len(vs) - 1), F.d(sg, 0))


def band(F, us, vs, y0, y1, reg, out=0.12):
    """기둥 위 창방, 공포 띠 (면마다 사각형 하나, 칸마다 무늬 한 벌)."""
    u0, u1, v0, v1 = us[0] - out, us[-1] + out, vs[0] - out, vs[-1] + out
    nu, nv = len(us) - 1, len(vs) - 1
    for sg in (1, -1):
        vv = v1 if sg > 0 else v0
        ATL.poly([F.p(u0, y0, vv), F.p(u1, y0, vv), F.p(u1, y1, vv), F.p(u0, y1, vv)], C_WHITE, quad_uv(reg, 0, nu), F.d(0, sg))
        uu = u1 if sg > 0 else u0
        ATL.poly([F.p(uu, y0, v0), F.p(uu, y0, v1), F.p(uu, y1, v1), F.p(uu, y1, v0)], C_WHITE, quad_uv(reg, 0, max(1, nv)), F.d(sg, 0))
    ATL.poly([F.p(u0, y0, v0), F.p(u1, y0, v0), F.p(u1, y0, v1), F.p(u0, y0, v1)], lin(0x2f4f44), None, (0, -1, 0))


def railing(F, us, vs, y, plain, gap_front=None):
    col = C_RAIL if not plain else C_RAIL_PLAIN
    u0, u1, v0, v1 = us[0], us[-1], vs[0], vs[-1]
    edges = [((u0, v1), (u1, v1)), ((u1, v0), (u0, v0)), ((u1, v1), (u1, v0)), ((u0, v0), (u0, v1))]
    for (a, b) in edges:
        L = math.hypot(b[0] - a[0], b[1] - a[1])
        n = max(1, round(L / 0.9))
        du, dv = (b[0] - a[0]) / L, (b[1] - a[1]) / L
        for k in range(n + 1):
            pu, pv = a[0] + du * L * k / n, a[1] + dv * L * k / n
            box(F, pu - 0.05, pu + 0.05, pv - 0.05, pv + 0.05, y, y + 0.8, col, top=False)
        # 난간대
        for hh in (0.78, 0.3):
            pa, pb = (a[0], a[1]), (b[0], b[1])
            nu, nv = -dv * 0.06, du * 0.06
            ATL.poly([F.p(pa[0] + nu, y + hh, pa[1] + nv), F.p(pb[0] + nu, y + hh, pb[1] + nv), F.p(pb[0] + nu, y + hh + 0.1, pb[1] + nv), F.p(pa[0] + nu, y + hh + 0.1, pa[1] + nv)], col, None, F.d(nu, nv))
            ATL.poly([F.p(pa[0] - nu, y + hh, pa[1] - nv), F.p(pb[0] - nu, y + hh, pb[1] - nv), F.p(pb[0] - nu, y + hh + 0.1, pb[1] - nv), F.p(pa[0] - nu, y + hh + 0.1, pa[1] - nv)], col, None, F.d(-nu, -nv))


def stone_rail(F, u0, u1, v0, v1, y, skip_front=None):
    """월대 돌난간 (동자주 + 난간석)."""
    for (a, b, n) in (((u0, v1), (u1, v1), (0, 1)), ((u1, v0), (u0, v0), (0, -1)), ((u1, v1), (u1, v0), (1, 0)), ((u0, v0), (u0, v1), (-1, 0))):
        L = math.hypot(b[0] - a[0], b[1] - a[1])
        k = max(1, round(L / 3.0))
        du, dv = (b[0] - a[0]) / L, (b[1] - a[1]) / L
        for i in range(k + 1):
            pu, pv = a[0] + du * L * i / k, a[1] + dv * L * i / k
            if skip_front is not None and n == (0, skip_front) and abs(pu) < 3.2: continue
            box(F, pu - 0.13, pu + 0.13, pv - 0.13, pv + 0.13, y, y + 0.95, 0xd6cfc2)
        for i in range(k):
            pu0, pv0 = a[0] + du * L * i / k, a[1] + dv * L * i / k
            pu1, pv1 = a[0] + du * L * (i + 1) / k, a[1] + dv * L * (i + 1) / k
            if skip_front is not None and n == (0, skip_front) and min(abs(pu0), abs(pu1)) < 3.2: continue
            uu0, uu1 = sorted((pu0, pu1)); vv0, vv1 = sorted((pv0, pv1))
            box(F, uu0 - 0.05 * abs(dv), uu1 + 0.05 * abs(dv), vv0 - 0.05 * abs(du) - 0.06, vv1 + 0.05 * abs(du) + 0.06, y + 0.55, y + 0.7, 0xdcd5c8) if abs(du) > 0.5 else \
                box(F, uu0 - 0.06, uu1 + 0.06, vv0, vv1, y + 0.55, y + 0.7, 0xdcd5c8)


def add_coll(F, u0, u1, v0, v1, top):
    COLL.append({'pts': [list(map(lambda q: round(q, 2), (F.p(u, 0, v)[0], F.p(u, 0, v)[2]))) for u, v in ((u0, v0), (u1, v0), (u1, v1), (u0, v1))], 'h': round(top, 2)})


def glow_strip(F, u0, u1, v, y):
    GLOW.poly([F.p(u0, y, v), F.p(u1, y, v), F.p(u1, y + 0.16, v), F.p(u0, y + 0.16, v)], lin(C_GLOW), None, F.d(0, 1 if v > 0 else -1))


def building(b, r, idx_total):
    name = b['name']
    kind = b['kind']
    W, D = r['w'], r['d']
    F = Frame(r['x'], r['z'], r['a'])
    front = r.get('f', 1)
    plain = b['plain']
    slender = min(W, D) < 7.2 and max(W, D) >= 2.4 * min(W, D)
    if kind in ('hall', 'annex') and slender and not b['woldae']: kind = 'corridor'
    if kind == 'corridor' and not slender and min(W, D) >= 7.2: kind = 'annex'
    if kind == 'pavilion' and len(b['rects']) > 1: kind = 'pavilion'
    gmin, gmax = b['g0'], b['g1']
    major = b['woldae'] > 0 or b['double'] or (kind == 'hall' and W * D > 260) or kind == 'raised'
    # 처마 내밀기와 기둥 칸
    if kind == 'corridor':
        e = min(1.1, 0.17 * D)
    elif kind in ('pavilion', 'hex'):
        e = min(2.0, max(0.8, 0.2 * min(W, D)))
    else:
        e = min(2.6, max(0.9, 0.15 * D))
    Wc, Dc = max(1.5, W - 2 * e), max(1.2, D - 2 * e)
    # 기단, 월대
    hs = 0.45 if kind == 'corridor' else min(1.1, max(0.55, 0.035 * D + 0.4))
    floor = gmax + hs
    ws, ds = Wc / 2 + 0.9, Dc / 2 + 0.9
    if b['woldae']:
        wt = b['woldae']
        for k in range(wt, 0, -1):
            ext = 2.4 * k + 1.0
            fu0, fu1 = -ws - ext * 0.6, ws + ext * 0.6
            fv0, fv1 = (-ds - ext * 0.5, ds + ext * 2.2) if front > 0 else (-ds - ext * 2.2, ds + ext * 0.5)
            ytop = gmax + 1.05 * (wt - k + 1)
            box(F, fu0, fu1, fv0, fv1, gmin - 0.6, ytop, C_STONE, 'ashlar', tile=4.0, topcol=C_STONE_TOP)
            if wt >= 2 or k == 1:
                stone_rail(F, fu0 + 0.2, fu1 - 0.2, fv0 + 0.2, fv1 - 0.2, ytop, skip_front=front)
            sv = fv1 if front > 0 else fv0
            for s in range(3):  # 계단
                d0 = sv + front * (s * 0.35)
                box(F, -2.8, 2.8, min(d0, d0 + front * 0.35), max(d0, d0 + front * 0.35), gmin - 0.4, ytop - (s + 1) * (ytop - gmin) / 4, C_STONE_D, 'ashlar', tile=4.0)
            add_coll(F, fu0, fu1, fv0, fv1, ytop)
        floor = gmax + 1.05 * wt + hs
    fort = b.get('fort', 0)
    if fort:
        # 도성 문루 석축 (홍예 통로 하나, 위에 여장): 성곽 방향 u, 통로 방향 v
        bu, bv = W / 2 + 4.5, D / 2 + 1.7
        ytop = gmax + fort
        ow = min(2.3, W * 0.18)
        oh = gmin + min(fort - 0.9, ow + 2.6)
        yb = gmin - 3.0
        box(F, -bu, -ow, -bv, bv, yb, ytop, C_STONE, 'ashlar', tile=4.0, topcol=C_STONE_TOP)
        box(F, ow, bu, -bv, bv, yb, ytop, C_STONE, 'ashlar', tile=4.0, topcol=C_STONE_TOP)
        box(F, -ow, ow, -bv, bv, oh, ytop, C_STONE, 'ashlar', tile=4.0, topcol=C_STONE_TOP, bottom=True)
        # 홍예 반원 머리: 통로 위를 얇은 조각으로 채워 반지름 ow 반원 (홍예 기석 띠는 어두운 돌)
        nsl = 10
        for i in range(nsl):
            u0, u1 = -ow + 2 * ow * i / nsl, -ow + 2 * ow * (i + 1) / nsl
            uc = (u0 + u1) / 2
            yb0 = oh - ow + math.sqrt(max(0.0, ow * ow - uc * uc))
            box(F, u0, u1, -bv, bv, yb0, oh, C_STONE, 'ashlar', tile=4.0, bottom=True, top=False, sides=(1, 1, 0, 0))
            yr = yb0 + 0.45
            for vv in (-bv - 0.04, bv - 0.01):
                box(F, u0, u1, vv, vv + 0.05, yb0, min(oh, yr), C_STONE_D, 'ashlar', tile=4.0, top=False)
        FAR.append(('b', r['x'], gmin - 0.5, r['z'], 2 * bu, ytop + 1.1 - gmin + 0.5, 2 * bv, -r['a']))
        add_coll(F, -bu, -ow, -bv, bv, ytop)
        add_coll(F, ow, bu, -bv, bv, ytop)
        # 여장 (석축 위 낮은 담): 네 변, 문루 바로 앞뒤는 비운다
        pt, ph = 0.6, 1.1
        for v0, v1 in ((-bv, -bv + pt), (bv - pt, bv)):
            box(F, -bu, -W / 2 - 0.4, v0, v1, ytop, ytop + ph, C_STONE, 'ashlar', tile=4.0, topcol=C_STONE_TOP)
            box(F, W / 2 + 0.4, bu, v0, v1, ytop, ytop + ph, C_STONE, 'ashlar', tile=4.0, topcol=C_STONE_TOP)
        for u0, u1 in ((-bu, -bu + pt), (bu - pt, bu)):
            box(F, u0, u1, -bv, bv, ytop, ytop + ph, C_STONE, 'ashlar', tile=4.0, topcol=C_STONE_TOP)
        floor = ytop + 0.35
        box(F, -ws, ws, -ds, ds, ytop - 0.1, floor, C_STONE, 'ashlar', tile=4.0, topcol=C_STONE_TOP)
    else:
        drop = floor - gmin
        if drop > 1.8 and kind != 'corridor':
            # 비탈: 높은 석축 한 덩어리 대신 계단식 축대 여러 단 (아랫단일수록 넓게, 단 높이 1.2 m 안팎)
            nt = min(4, math.ceil(drop / 1.25))
            for k in range(nt):
                m = (nt - 1 - k) * 0.7
                y1 = floor if k == nt - 1 else gmin + drop * (k + 1) / nt
                box(F, -ws - m, ws + m, -ds - m, ds + m, gmin - 0.6, y1, C_STONE, 'ashlar', tile=4.0, topcol=C_STONE_TOP)
        else:
            box(F, -ws, ws, -ds, ds, gmin - 0.6, floor, C_STONE, 'ashlar', tile=4.0, topcol=C_STONE_TOP)
    if kind not in ('corridor',) and not fort:
        sv = ds if front > 0 else -ds
        nst = max(2, round((floor - gmin) / 0.22))
        sw = min(2.6, Wc / 6 + 0.8)
        nst = min(nst, 4)
        for s in range(nst):
            d0 = sv + front * s * 0.34
            box(F, -sw, sw, min(d0, d0 + front * 0.34), max(d0, d0 + front * 0.34), gmin - 0.3, floor - (s + 1) * (floor - gmin) / (nst + 0.5), C_STONE_D, 'ashlar', tile=4.0, sides=(1, 1, 1, 1) if s == 0 else ((1, 0, 1, 1) if front > 0 else (0, 1, 1, 1)))
    # 기둥
    colc = C_COLUMN if not plain else C_COLUMN_PLAIN
    base_frame = F
    if kind == 'raised':
        # 경회루: 돌기둥 위 누마루 (바깥 네모 기둥 + 안쪽 둥근 기둥)
        # Overture 윤곽에는 남북으로 긴 석축도 포함된다. 석축/동쪽 계단은
        # 원래대로 두고 누각만 동서 장축으로 정렬. 7×5칸 및 48주, 3단 마루는
        # 국가유산포털 ‘경복궁 경회루’ 기준. 개별 부재 치수는 비례 추정.
        F = Frame(r['x'], r['z'], r['a'] + math.pi / 2)
        front = 1
        Wc, Dc = D - 3.6, (D - 3.6) * 5 / 7
        W, D = Wc + 2 * e, Dc + 2 * e
        us, vs = grid_columns(Wc, Dc, Wc / 7, Dc / 5)
        ytop = floor + b['raise']
        for u in us:
            for v in vs:
                if u in (us[0], us[-1]) or v in (vs[0], vs[-1]):
                    box(F, u - 0.42, u + 0.42, v - 0.42, v + 0.42, floor, ytop, 0xd2cbbd, top=False)
                else:
                    column(F, u, v, floor, ytop, 0.46, 0xd2cbbd, 10)
        # 기둥머리를 잇는 가로, 세로 보와 단청을 두른 마루 끝.
        for v in vs:
            box(F, us[0] - 0.6, us[-1] + 0.6, v - 0.21, v + 0.21, ytop - 0.32, ytop, 0x654331, bottom=True, top=False)
        for u in us:
            box(F, u - 0.18, u + 0.18, vs[0] - 0.6, vs[-1] + 0.6, ytop - 0.27, ytop, 0x764c32, bottom=True, top=False)
        floor = ytop + 0.55
        for i in range(3):
            y = floor + i * 0.21
            edge = 0.6 if i == 0 else 0
            box(F, us[i] - edge, -us[i] + edge, vs[i] - edge, -vs[i] + edge,
                ytop if i == 0 else y - 0.21, y, C_WHITE if i == 0 else C_FLOOR,
                'band' if i == 0 else 'white', tile=4.6, topreg='floorwood', topcol=C_WHITE, bottom=i == 0)
        railing(F, [us[0] - 0.5, us[-1] + 0.5], [vs[0] - 0.5, vs[-1] + 0.5], floor, plain)
    r_col = 0.2 if kind == 'corridor' else min(0.38, 0.16 + 0.012 * Dc)
    bay_u = 3.8 if kind == 'corridor' else (3.6 if kind != 'gate' else Wc / 3)
    bay_v = Dc if kind == 'corridor' else 3.3
    if name == '근정전':
        bay_u, bay_v = Wc / 5, Dc / 5
    if kind != 'raised':
        us, vs = grid_columns(Wc, Dc, bay_u, bay_v)
    if kind == 'gate':
        nb = 3 if Wc < 14 else 5
        us = [-Wc / 2 + Wc * i / nb for i in range(nb + 1)]
        vs = [-Dc / 2, 0, Dc / 2] if Dc > 4.5 else [-Dc / 2, Dc / 2]
    hc = 2.6 if kind == 'corridor' else min(5.6, max(3.0, 0.24 * Dc + 2.0))
    if kind in ('pavilion', 'hex', 'raised'): hc = min(3.8, max(2.8, 0.2 * Dc + 2.2))
    if kind == 'pavilion' and not b['raise']:
        floor += 0.0
    y_band0 = floor + hc
    bandh = 0.5 if kind in ('corridor', 'annex') or plain else min(1.5, 0.45 + 0.07 * Dc)
    y_band1 = y_band0 + bandh
    perim = [(u, v) for u in us for v in vs if u in (us[0], us[-1]) or v in (vs[0], vs[-1])]
    if kind == 'raised':
        # 누마루 안쪽에도 아래 석주와 같은 축으로 목주를 세운다.
        for u in us[1:-1]:
            for v in vs[1:-1]:
                column(F, u, v, floor, y_band0, 0.32, colc)
        box(F, us[0], us[-1], vs[0], vs[-1], y_band0 - 0.03, y_band0, 0x345b4b, top=False, bottom=True)
    if kind == 'corridor':  # 단랑: 마당 쪽 기둥열 + 바깥 쪽 벽
        bv = vs[0] if front > 0 else vs[-1]
        perim = [(u, v) for (u, v) in perim if v != bv or u in (us[0], us[-1])]
    elif kind in ('hall', 'annex') and not major:  # 뒷면, 옆면은 벽 (기둥은 벽 무늬), 정면 기둥열 + 모서리만
        fv = vs[-1] if front > 0 else vs[0]
        perim = [(u, v) for (u, v) in perim if v == fv or (u in (us[0], us[-1]) and v in (vs[0], vs[-1]))]
    nseg = 8 if major else 6
    for (u, v) in perim:
        if major:
            box(F, u - r_col - 0.12, u + r_col + 0.12, v - r_col - 0.12, v + r_col + 0.12, floor - 0.05, floor + 0.12, C_BASE, top=True)
        column(F, u, v, floor + (0.12 if major else 0), y_band0 + 0.05, r_col, colc, nseg)
    if kind == 'corridor':
        # 바깥 벽 (칸마다 회벽 + 인방, 양면)
        for sg in (1, -1):
            pv = bv + sg * 0.14
            pts = [F.p(us[0], floor - 0.05, pv), F.p(us[-1], floor - 0.05, pv), F.p(us[-1], y_band0, pv), F.p(us[0], y_band0, pv)]
            ATL.poly(pts, C_WHITE if not plain else 0xd9c8b0, quad_uv('wall', 0, len(us) - 1), F.d(0, sg))
    bays_panels(F, us, vs, floor, y_band0, r_col, front, kind, plain)
    if kind in ('pavilion',) and not b['raise']:
        box(F, us[0] - 0.3, us[-1] + 0.3, vs[0] - 0.3, vs[-1] + 0.3, floor, floor + 0.45, C_FLOOR, 'white', topreg='floorwood', topcol=C_WHITE)
        railing(F, us, vs, floor + 0.45, plain)
    breg = 'plainband' if plain else ('gongpo' if major and kind != 'corridor' else 'band')
    band(F, us, vs, y_band0, y_band1, breg)
    # 지붕
    if kind == 'corridor':
        rk = 'matbae'
    elif kind == 'gate':
        rk = 'ujingak' if b['ujingak'] else ('matbae' if Wc < 9 and not b['double'] else 'paljak')
    elif kind == 'pavilion' and max(W, D) < 1.25 * min(W, D):
        rk = 'pyramid'
    elif kind == 'annex':
        rk = 'matbae' if W > 1.4 * D else 'paljak'
    else:
        rk = 'paljak'
    tint = C_GIWA_BLUE if b['blue'] else C_GIWA
    jap = 4 if (major and not plain) else (3 if kind == 'gate' and not plain else 0)
    if kind == 'raised':
        jap = 11
    top = y_band1
    y_glow = y_band0
    rw, rd = W, D
    if b['double'] and kind in ('hall', 'gate'):
        # 아래 차양 지붕
        inset = max(1.6, 0.17 * Dc)
        Wu, Du = Wc - 2 * inset, Dc - 2 * inset
        y_pent = y_band1 + 0.35 - e * 0.35
        y_pent_top = y_pent + (e + inset) * 0.55
        lift = min(1.2, 0.04 * W)
        # 차양: 바깥 처마 → 위층 벽선
        pent_skirt(F, W, D, Wu, Du, y_pent, y_pent_top, lift, plain)
        # 위층
        us2, vs2 = grid_columns(Wu, Du, Wu / 5, Du / 5) if name == '근정전' else grid_columns(Wu, Du, 3.6, 3.3)
        hc2 = max(2.4, hc * 0.62)
        f2 = y_pent_top - 0.2
        for (u, v) in [(u, v) for u in us2 for v in vs2 if u in (us2[0], us2[-1]) or v in (vs2[0], vs2[-1])]:
            column(F, u, v, f2 - 0.3, f2 + hc2, r_col * 0.85, colc, 6)
        for sg in (1, -1):
            for i in range(len(us2) - 1):
                pv = sg * (Du / 2 - 0.12)
                if i == 0:
                    ATL.poly([F.p(us2[0], f2 - 0.3, pv), F.p(us2[-1], f2 - 0.3, pv), F.p(us2[-1], f2 + hc2, pv), F.p(us2[0], f2 + hc2, pv)], C_WHITE,
                             quad_uv('doors', 0, len(us2) - 1), F.d(0, sg))
            for j in range(len(vs2) - 1):
                pu = sg * (Wu / 2 - 0.12)
                if j == 0:
                    ATL.poly([F.p(pu, f2 - 0.3, vs2[0]), F.p(pu, f2 - 0.3, vs2[-1]), F.p(pu, f2 + hc2, vs2[-1]), F.p(pu, f2 + hc2, vs2[0])], C_WHITE,
                             quad_uv('wall', 0, len(vs2) - 1), F.d(sg, 0))
        y2b0 = f2 + hc2
        y2b1 = y2b0 + bandh * 0.9
        y_glow = y2b0
        band(F, us2, vs2, y2b0, y2b1, breg)
        top = y2b1
        e2 = min(2.4, max(1.2, 0.18 * Du + 0.6))
        rw, rd = Wu + 2 * e2, Du + 2 * e2
        if kind == 'hall':
            glow_strip(F, -Wc / 2, Wc / 2, front * (Dc / 2 + 0.25), y_band1 - 0.15)
    ye = top + 0.35 - min(rd, D) * 0.16 * 0.42 - 0.2
    yr = ye + (0.44 if kind != 'corridor' else 0.42) * rd
    # 경회루의 깊은 팔작지붕에서 공포 띠가 기와 위로 삐져나오지 않게
    # 중앙 처마만 올리고 용마루 높이는 보존한다.
    if kind == 'raised':
        ye = top - 0.5
    if rk == 'pyramid': yr = ye + 0.55 * rd
    soff = min(0.45, (min(e, 2.2) + 0.4) / (rd / 2))
    roof(F, rw, rd, ye, yr, rk, tint=tint, ridge=not b['noRidge'], soffit_to=soff, japsang=jap, plain=plain)
    if major:
        glow_strip(F, -Wc / 2, Wc / 2, front * (Dc / 2 + 0.25), y_glow + 0.05)
    # 충돌
    if kind == 'gate':
        mid_w = (us[1] - us[0]) * (1 if len(us) <= 4 else 1) / 2
        add_coll(F, -ws, -mid_w, -ds, ds, yr)
        add_coll(F, mid_w, ws, -ds, ds, yr)
    else:
        add_coll(base_frame, -ws, ws, -ds, ds, yr)
    if (major or W * D > 150) and kind != 'corridor':
        far_angle = -r['a'] - (math.pi / 2 if kind == 'raised' else 0)
        FAR.append(('b', r['x'], gmin, r['z'], Wc, top - gmin, Dc, far_angle))
        FAR.append(('f', r['x'], ye, r['z'], W / 2 * 1.4142, D / 2 * 1.4142, (xg_of(rk, W, D)) * 1.4142 + 0.3, 0.6, yr - ye, far_angle))
    return yr


# ── 민가(초가, 기와 민가): 민속 마을(prepare_palaces FOLK_VILLAGE, 안동 하회) 집. 궁궐 부속채(장대석 기단, 계단, 석간주 기둥, 살창 문,
# 단청 띠, 높은 팔작) 대신 낮은 토석 기단, 댓돌 하나, 칠 안 한 네모 기둥, 흙벽(기와집은 회벽), 종이 바른 작은 문,창,
# 둥근 초가지붕(볏짚 이엉, 우진각 둥근 꼴) 또는 낮은 민가 기와지붕. 초가,기와 가름과 모든 치수는 일반 민가 비례 추정(실측 아님)
C_THATCH = 0x9f8b63     # 묵은 볏짚 이엉
C_THATCH_R = 0x7d6a48   # 용마름(용구새)
C_EARTH_W = 0xa98d66    # 흙벽
C_LIME_W = 0xddd3c0     # 회벽(기와 민가)
C_POST = 0x6e5a44       # 칠 안 한 기둥,도리
C_PAPER = 0xe6dfcc      # 창호지
C_FRAME = 0x4f3f30      # 문살,문틀
C_PLINTH = 0x8a8072     # 토석 기단 옆(막돌)
C_PLINTH_T = 0x96836a   # 기단 윗면(다진 흙)
C_STEP = 0x6f6b64       # 댓돌


def folk_tiled(b):
    """기와 민가 여부(추정): 큰 집(본채 100 m² 이상)은 기와, 55 m² 이상은 osm id 해시로 4채 중 1채, 나머지 초가."""
    a = b['area']
    hsh = (sum(ord(c) * (i + 7) for i, c in enumerate(str(b['osm']))) % 997) / 997
    return a >= 100 or (a >= 55 and hsh < 0.25)


def thatch_roof(F, A, B, ye, H, seed):
    """초가지붕(우진각, 둥근 모서리): 처마 반폭 A(u, 긴 쪽) x B(v). 용마루 반길이 Lr = max(A - B, 0.42 A) (네모난 집에도 용마루가 보임:
    용마루 없이 사방으로 모이던 앞 꼴은 반구(버섯, 이글루)로 보였음, gpu-a shots-1215-c 하회 hh0, hh1). 고리 s(1 처마 -> 0 용마루)마다
    둘레(초타원 p=4, 모서리만 둥근 네모): u = Lr + (A - Lr) s, v = B s, 높이 ye + H (1 - s^1.2)(거의 곧은 물매, 처마 약 35도: 처마가 수직으로 떨어지던 돔 꼴이 아님,
    용마루 쪽만 조금 둥긂). 처마 끝은 0.32 m 두께로 자르고 밑면은 벽선까지. 이엉 결: 둘레 칸마다 색 조금씩 다르게(경사 따라 줄).
    용마름(용구새): 용마루 따라 볏짚 띠(폭 0.44 m)와 양끝 덮개. 치수는 일반 초가 비례 추정(실측 아님)"""
    Lr = min(max(0.0, A - B, 0.42 * A), A - 0.6)
    M, p = 12, 4.0
    def ring(s):
        a, bb = Lr + (A - Lr) * s, B * s
        out = []
        for m in range(M):
            th = 2 * math.pi * (m + 0.5) / M
            c, sn = math.cos(th), math.sin(th)
            out.append((a * math.copysign(abs(c) ** (2 / p), c), bb * math.copysign(abs(sn) ** (2 / p), sn)))
        return out
    ss = [1.0, 0.72, 0.46, 0.24, 0.07]
    K = len(ss) - 1
    rings = [(ring(s), ye + H * (1 - s ** 1.2)) for s in ss]
    def col(m, k):
        t = 0.9 + 0.16 * (((m * 37 + seed) % 11) / 10) - 0.03 * k / K
        c = lin(C_THATCH)
        return (c[0] * t, c[1] * t, c[2] * t, 1.0)
    for k in range(len(rings) - 1):
        (r0, y0), (r1, y1) = rings[k], rings[k + 1]
        for m in range(M):
            n = (m + 1) % M
            ATL.poly([F.p(r0[m][0], y0, r0[m][1]), F.p(r0[n][0], y0, r0[n][1]), F.p(r1[n][0], y1, r1[n][1]), F.p(r1[m][0], y1, r1[m][1])],
                     col(m, k), None, (0, 1, 0), smooth=True)
    # 꼭대기 덮개(마지막 고리 안, 용마름이 덮음)
    rt, yt = rings[-1]
    ATL.poly([F.p(u, yt, v) for u, v in rt], col(0, K), None, (0, 1, 0), smooth=True)
    # 처마 두께(바깥 고리 아래로 0.32 m)와 밑면(바깥 고리 다각형 하나)
    r0, y0 = rings[0]
    edge = tuple(c * 0.72 for c in lin(C_THATCH)[:3]) + (1.0,)
    for m in range(M):
        n = (m + 1) % M
        nu, nv = (r0[m][0] + r0[n][0]) / 2, (r0[m][1] + r0[n][1]) / 2
        ATL.poly([F.p(r0[m][0], y0 - 0.32, r0[m][1]), F.p(r0[n][0], y0 - 0.32, r0[n][1]), F.p(r0[n][0], y0, r0[n][1]), F.p(r0[m][0], y0, r0[m][1])],
                 edge, None, F.d(nu, nv), smooth=True)
    ATL.poly([F.p(u, y0 - 0.32, v) for u, v in r0], tuple(c * 0.55 for c in lin(C_THATCH)[:3]) + (1.0,), None, (0, -1, 0))
    # 용마름: 용마루 따라 볏짚 띠(꼭대기 고리 위로 0.16 m), 양끝은 비탈 따라 조금 내려온 덮개
    top = ye + H
    box(F, -Lr - 0.12, Lr + 0.12, -0.22, 0.22, yt - 0.06, top + 0.16, C_THATCH_R, top=True)
    for su in (-1, 1):
        box(F, su * (Lr + 0.12) - 0.18, su * (Lr + 0.12) + 0.18, -0.16, 0.16, yt - 0.25, top + 0.06, C_THATCH_R, top=True)
    return top + 0.16


def minga(b, r):
    W, D = r['w'], r['d']
    # 여러 사각형으로 나뉜 외곽(ㄱ, ㄷ자 집, 33채): 사각형마다 기단, 댓돌, 지붕을 따로 지어서 좁은 조각(깊이 3.2 m 미만, 7개: 복도나 담 같은 띠)의
    # 기단과 댓돌이 큰 채 기단을 비껴 가로지름(gpu-a shots-1215-c 하회 hh2 270도: 기단이 계단과 어긋나 검은 판이 나옴). 좁은 조각은 짓지 않고,
    # 댓돌과 디딤돌은 가장 큰 사각형(본채)에만 놓음
    main = max(b['rects'], key=lambda q: q['w'] * q['d']) is r
    if not main and min(W, D) < 3.2:
        return 0.0
    F = Frame(r['x'], r['z'], r['a'])
    front = r.get('f', 1)
    gmin, gmax = b['g0'], b['g1']
    tiled = folk_tiled(b)
    # 벽선: 외곽(지붕 처마 끝 근사)에서 처마만큼 안쪽, 아주 작은 헛간도 2 x 1.6 m 이상
    e = 0.75 if not tiled else min(1.1, max(0.8, 0.13 * D))
    Wc, Dc = max(2.0, W - 2 * e), max(1.6, D - 2 * e)
    # 토석 기단: 낮고 벽선 밖 0.45 m, 비탈이면 막돌 축대가 아래까지(위가 다진 흙)
    hp = 0.32 if not tiled else 0.5
    floor = gmax + hp
    ws, ds = Wc / 2 + 0.45, Dc / 2 + 0.45
    box(F, -ws, ws, -ds, ds, gmin - 0.6, floor, C_PLINTH, 'plaster', tile=3.0, topcol=C_PLINTH_T, topreg='plaster')
    # 댓돌: 앞쪽 가운데 기단 위 넓적한 돌 하나(본채만)
    sv = front * (Dc / 2 + 0.24)
    if main:
        box(F, -0.55, 0.55, sv - 0.2, sv + 0.2, floor, floor + 0.14, C_STEP, sides=(1, 0, 1, 1) if front > 0 else (0, 1, 1, 1))
    # 기단이 높으면(땅에서 0.4 m 넘게: 비탈, 기와집 0.5 m 기단) 앞 가운데에 막돌 계단(댓돌 아래로 곧게 이어짐, 한 단 0.3 m 이하, 디딤 0.3 m,
    # 기단 앞면에 붙음). 앞 꼴은 기단 중간 높이 상자 하나라 위 댓돌과 이어지지 않고 어긋나 보였음(gpu-a shots-1215-c 하회 hh2 270도). 본채만
    rise = floor - gmin
    if main and rise > 0.4:
        ns = math.ceil(rise / 0.3)
        for k in range(1, ns):
            va, vb = ds + (k - 1) * 0.3, ds + k * 0.3
            v0, v1 = (va, vb) if front > 0 else (-vb, -va)
            box(F, -0.6, 0.6, v0, v1, gmin - 0.3, floor - rise * k / ns, C_PLINTH, 'plaster', tile=2.0, topcol=C_PLINTH_T, topreg='plaster')
    # 벽: 기단 위 벽높이(초가 2.0 m, 기와 2.4 m), 흙벽 또는 회벽. 기와집은 앞에 툇마루(깊이 0.9 m, 기둥은 앞선)
    hw = 2.0 if not tiled else min(2.6, 2.3 + 0.03 * Dc)
    porch = 0.9 if tiled and Dc >= 4.6 else 0.0
    wv0, wv1 = -Dc / 2, Dc / 2
    if porch:
        if front > 0: wv1 -= porch
        else: wv0 += porch
    wall_c = C_LIME_W if tiled else C_EARTH_W
    box(F, -Wc / 2, Wc / 2, wv0, wv1, floor, floor + hw, wall_c, 'plaster', tile=2.5, top=False)
    # 기와집 화방벽: 옆,뒷벽 아래 0.8 m 막돌 띠(벽에서 0.03 m 나옴, 앞벽 없음): 흰 벽 한 덩이가 막사 벽처럼 보이지 않게(일반 한옥 꼴 추정)
    if tiled:
        bv0, bv1 = (wv0 - 0.03, wv1 - 0.4) if front > 0 else (wv0 + 0.4, wv1 + 0.03)
        box(F, -Wc / 2 - 0.03, Wc / 2 + 0.03, bv0, bv1, floor, floor + 0.8, C_PLINTH, 'plaster', tile=2.0, top=False)
    if porch:  # 툇마루 마루판
        pv0, pv1 = (wv1, Dc / 2) if front > 0 else (-Dc / 2, wv0)
        box(F, -Wc / 2, Wc / 2, pv0, pv1, floor, floor + 0.42, C_FLOOR, 'white', topreg='floorwood', topcol=C_WHITE)
    # 기둥(네모, 칠 안 함): 칸 2.4 m 안팎, 앞,뒤 줄 + 양 옆 끝. 벽면에서 0.04 m 나옴
    nb = max(1, round(Wc / 2.4))
    us = [-Wc / 2 + Wc * i / nb for i in range(nb + 1)]
    pr = 0.1 if not tiled else 0.12
    fv = Dc / 2 if front > 0 else -Dc / 2
    bvv = -fv
    # 기둥은 벽에서 0.04 m 나온 면(가운데 기둥 바깥면 하나, 모서리 기둥 두 면)
    for u in us:
        for v in (fv, bvv):
            sv_ = 1 if v > 0 else -1
            vo = v + sv_ * 0.04
            ATL.poly([F.p(u - pr, floor, vo), F.p(u + pr, floor, vo), F.p(u + pr, floor + hw, vo), F.p(u - pr, floor + hw, vo)], C_POST, None, F.d(0, sv_))
            if u in (us[0], us[-1]):
                su = 1 if u > 0 else -1
                uo = u + su * 0.04
                ATL.poly([F.p(uo, floor, v - pr), F.p(uo, floor, v + pr), F.p(uo, floor + hw, v + pr), F.p(uo, floor + hw, v - pr)], C_POST, None, F.d(su, 0))
    # 도리,인방: 벽 위 둘레 띠, 문 높이 아래 인방(앞면)
    box(F, -Wc / 2 - 0.06, Wc / 2 + 0.06, -Dc / 2 - 0.06, Dc / 2 + 0.06, floor + hw - 0.2, floor + hw, C_POST, top=False)
    # 창호: 앞 벽(툇마루면 안쪽 벽) 칸마다 가운데 칸들은 외여닫이 종이문, 양끝 칸은 작은 봉창. 뒤 벽은 두 칸에 하나 작은 창
    wf = (wv1 if front > 0 else wv0) + front * 0.03
    for i in range(nb):
        uc = (us[i] + us[i + 1]) / 2
        bw = us[i + 1] - us[i]
        door = 0 < i < nb - 1 or nb <= 2
        # 기와집은 칸마다 같은 문이 줄지어(막사 창 줄) 보이지 않게: 가운데 칸 셋 중 하나는 봉창, 열 칸 중 둘은 막힌 벽(집,칸 해시, 추정)
        if tiled and door and nb > 2:
            hb = (sum(ord(c) for c in str(b['osm'])) * 31 + i * 17) % 10
            if hb < 2: continue
            if hb < 5: door = False
        if door:
            dw, y0, y1 = min(0.85, bw * 0.45), floor + (0.42 if porch else 0.05), floor + min(hw - 0.3, 1.75)
        else:
            dw, y0, y1 = min(0.6, bw * 0.35), floor + 0.8, floor + 1.35
        # 문틀(어두운 판, 종이보다 0.06 m 크게) + 창호지 + 가운데 가로 살 하나(띠살 근사), 모두 벽에서 조금씩 나온 판
        def fq(x0, x1, ya, yb, off, c):
            ATL.poly([F.p(x0, ya, wf + front * off), F.p(x1, ya, wf + front * off), F.p(x1, yb, wf + front * off), F.p(x0, yb, wf + front * off)], c, None, F.d(0, front))
        fq(uc - dw / 2 - 0.06, uc + dw / 2 + 0.06, y0 - 0.06, y1 + 0.06, 0.02, C_FRAME)
        fq(uc - dw / 2, uc + dw / 2, y0, y1, 0.035, C_PAPER)
        ym = (y0 + y1) / 2
        fq(uc - dw / 2, uc + dw / 2, ym - 0.025, ym + 0.025, 0.045, C_FRAME)
    wb = (-Dc / 2 if front > 0 else Dc / 2) - front * 0.03
    for i in range(0, nb, 2):
        uc = (us[i] + us[i + 1]) / 2
        y0, y1 = floor + 0.9, floor + 1.4
        ATL.poly([F.p(uc - 0.3, y0, wb - front * 0.01), F.p(uc + 0.3, y0, wb - front * 0.01), F.p(uc + 0.3, y1, wb - front * 0.01), F.p(uc - 0.3, y1, wb - front * 0.01)],
                 C_PAPER, None, F.d(0, -front))
    # 지붕
    yw = floor + hw
    if tiled:
        rw, rd = Wc + 2 * e, Dc + 2 * e
        # 팔작(합각, 처마 끝 들림)이 기본, 맞배는 본채 아닌 좁은 날개(깊이 4.2 m 미만: 행랑,부속채)만. 전엔 길이 1.3 배 넘는 채가 모두 곧은 맞배라
        # 긴 회색 막사처럼 읽힘(gpu-a shots-1215-k 하회 hh2 270도, hh3 90도, hh4 90도). 하회 기와 민가 본채,사랑채 팔작 + 행랑 맞배(일반 비례 추정)
        rk = 'matbae' if not main and rd < 4.2 else 'paljak'
        ye = yw + 0.15
        # 지붕 높이 상한 2.6 m: 넓은 덩어리 외곽(ㅁ자 집 한 조각 등, 하회 hh4)에 0.36 rd 를 그대로 주면 궁궐처럼 높고 가파른 팔작이 됨
        yr = ye + min(2.6, 0.36 * rd)
        soff = min(0.45, (e + 0.4) / (rd / 2))
        roof(F, rw, rd, ye, yr, rk, tint=C_GIWA, ridge=True, soffit_to=soff, japsang=0, plain=True, lift=0.35 if rk == 'paljak' else None)
        top = yr
    else:
        A, B = Wc / 2 + 0.7, Dc / 2 + 0.7
        # 물매 약 30 ~ 35도(초가 일반 추정): 앞 0.5 B(약 27도, 처마가 수직인 돔 꼴과 겹쳐 낮고 둥근 반구로 보임)보다 높게
        H = min(2.6, max(1.5, 0.62 * B))
        top = thatch_roof(F, A, B, yw - 0.1, H, sum(ord(c) for c in str(b['osm'])) % 11)
    add_coll(F, -ws, ws, -ds, ds, top)
    if W * D > 150:
        FAR.append(('b', r['x'], gmin, r['z'], Wc, yw - gmin, Dc, -r['a']))
    return top


def xg_of(kind, W, D):
    return {'paljak': max(0.8, W / 2 - D * 0.5 * 0.62), 'ujingak': max(0.4, W / 2 - D / 2 * 0.9), 'pyramid': 0.2}.get(kind, W / 2)


def pent_skirt(F, W, D, Wu, Du, y0, y1, lift, plain):
    gcol = lin(C_GIWA)
    ns_l, ns_s, nt = 8, 6, 3

    def ring(s, side, t):
        # side 0:+v,1:-v,2:+u,3:-u ; s in [-1,1]
        if side in (0, 1):
            sg = 1 if side == 0 else -1
            eu, ev = s * W / 2, sg * (D / 2 - 0.02 * W * (1 - s * s))
            iu, iv = s * Wu / 2, sg * Du / 2
        else:
            sg = 1 if side == 2 else -1
            eu, ev = sg * (W / 2 - 0.02 * D * (1 - s * s)), s * D / 2
            iu, iv = sg * Wu / 2, s * Du / 2
        y = y0 + (y1 - y0) * g_prof(t) + lift * abs(s) ** 2.6 * (1 - t) ** 2
        return F.p(eu + (iu - eu) * t, y, ev + (iv - ev) * t)
    for side in range(4):
        ns = ns_l if side < 2 else ns_s
        out = F.d(0, 1) if side == 0 else F.d(0, -1) if side == 1 else F.d(1, 0) if side == 2 else F.d(-1, 0)
        for j in range(nt):
            for i in range(ns):
                sa, sb = -1 + 2 * i / ns, -1 + 2 * (i + 1) / ns
                ta, tb = j / nt, (j + 1) / nt
                q = [ring(sa, side, ta), ring(sb, side, ta), ring(sb, side, tb), ring(sa, side, tb)]
                GIWA.poly(q, gcol, [(sa * 3, ta * 2), (sb * 3, ta * 2), (sb * 3, tb * 2), (sa * 3, tb * 2)], (out[0] * 0.3, 1, out[2] * 0.3))
            if True:
                a, b = ring(sa if False else -1 + 2 * 0 / ns, side, 0), None
        for i in range(ns):
            sa, sb = -1 + 2 * i / ns, -1 + 2 * (i + 1) / ns
            a, b = ring(sa, side, 0), ring(sb, side, 0)
            c, d = ring(sb, side, 0.45), ring(sa, side, 0.45)
            q = [(p[0], p[1] - 0.3, p[2]) for p in (a, b, c, d)]
            wl = math.dist((a[0], a[2]), (b[0], b[2])) / 4.0
            ATL.poly(q, C_WHITE if not plain else 0xc8b49a, quad_uv('rafter', 0, wl), (0, -1, 0))
            ATL.poly([a, b, (b[0], b[1] - 0.3, b[2]), (a[0], a[1] - 0.3, a[2])], C_WHITE, [uvr('tileend', 0, 1), uvr('tileend', wl, 1), uvr('tileend', wl, 0), uvr('tileend', 0, 0)], out)
    # 차양 위 마루 (흰 띠)
    for side, (pa, pb) in enumerate((((-Wu / 2, Du / 2), (Wu / 2, Du / 2)), ((Wu / 2, -Du / 2), (-Wu / 2, -Du / 2)), ((Wu / 2, Du / 2), (Wu / 2, -Du / 2)), ((-Wu / 2, -Du / 2), (-Wu / 2, Du / 2)))):
        ridge_strip(F, [(pa[0], y1, pa[1]), (pb[0], y1, pb[1])], 0.22, 0.4)


def hex_pavilion(b):
    """향원정, 존덕정 등 다각 정자 (모임지붕, 중층 가능)."""
    pts = b['poly']
    cx = sum(p[0] for p in pts) / len(pts)
    cz = sum(p[1] for p in pts) / len(pts)
    R = max(math.hypot(p[0] - cx, p[1] - cz) for p in pts)
    n = b['hex']
    F = Frame(cx, cz, 0)
    gmin, gmax = b['g0'], b['g1']
    floor = gmax + 0.8
    Rs = R * 0.72
    poly_n = lambda rr: [(rr * math.cos(2 * math.pi * i / n + math.pi / n), rr * math.sin(2 * math.pi * i / n + math.pi / n)) for i in range(n)]
    base = poly_n(Rs + 0.4)
    for i in range(n):
        a, c = base[i], base[(i + 1) % n]
        ATL.poly([F.p(a[0], gmin - 0.5, a[1]), F.p(c[0], gmin - 0.5, c[1]), F.p(c[0], floor, c[1]), F.p(a[0], floor, a[1])], C_STONE,
                 [uvr('ashlar', 0, 0), uvr('ashlar', 1, 0), uvr('ashlar', 1, 1), uvr('ashlar', 0, 1)], ((a[0] + c[0]) / 2, 0, (a[1] + c[1]) / 2))
    ATL.poly([F.p(p[0], floor, p[1]) for p in base], C_STONE_TOP, None, (0, 1, 0))
    colc = C_COLUMN_PLAIN if b['plain'] else C_COLUMN
    cols = poly_n(Rs - 0.5)
    hc = 3.0
    y = floor
    for story in range(2 if b['double'] else 1):
        rr = Rs - 0.5 - story * 0.25
        cs = poly_n(rr)
        for (u, v) in cs:
            column(F, u, v, y, y + hc, 0.2, colc)
        # 난간
        for i in range(n):
            a, c = cs[i], cs[(i + 1) % n]
            for hh in (0.75,):
                ATL.poly([F.p(a[0], y + hh, a[1]), F.p(c[0], y + hh, c[1]), F.p(c[0], y + hh + 0.1, c[1]), F.p(a[0], y + hh + 0.1, a[1])], C_RAIL, None, ((a[0] + c[0]), 0, (a[1] + c[1])))
            mu, mv = (a[0] + c[0]) / 2, (a[1] + c[1]) / 2
            ATL.poly([F.p(a[0], y + hc - 0.6, a[1]), F.p(c[0], y + hc - 0.6, c[1]), F.p(c[0], y + hc, c[1]), F.p(a[0], y + hc, a[1])], C_WHITE,
                     [uvr('band' if not b['plain'] else 'plainband', 0, 0), uvr('band' if not b['plain'] else 'plainband', 1, 0), uvr('band' if not b['plain'] else 'plainband', 1, 1), uvr('band' if not b['plain'] else 'plainband', 0, 1)], (mu, 0, mv))
        ATL.poly([F.p(p[0], y + 0.02, p[1]) for p in cs], lin(C_FLOOR), None, (0, 1, 0))
        y += hc
        # 지붕 (아래층은 차양, 위층은 모임)
        Re = rr + 1.3
        last = story == (1 if b['double'] else 0)
        ytop = y + (Re * 0.95 if last else 0.9)
        er = poly_n(Re)
        tr = poly_n(0.35 if last else rr - 0.35)
        for i in range(n):
            a, c = er[i], er[(i + 1) % n]
            ta, tc = tr[i], tr[(i + 1) % n]
            ye = y - 0.1
            for j in range(3):
                k0, k1 = j / 3, (j + 1) / 3
                p = lambda e, t, k: F.p(e[0] + (t[0] - e[0]) * k, ye + (ytop - ye) * g_prof(k) + (0.45 * (1 - k) ** 2 if True else 0), e[1] + (t[1] - e[1]) * k)
                GIWA.poly([p(a, ta, k0), p(c, tc, k0), p(c, tc, k1), p(a, ta, k1)], lin(C_GIWA), [(0, k0 * 2), (1.5, k0 * 2), (1.5, k1 * 2), (0, k1 * 2)], ((a[0] + c[0]), 1, (a[1] + c[1])))
            q = [F.p(a[0], ye + 0.45, a[1]), F.p(c[0], ye + 0.45, c[1]), F.p(c[0], ye + 0.15, c[1]), F.p(a[0], ye + 0.15, a[1])]
            ATL.poly(q, C_WHITE, [uvr('tileend', 0, 1), uvr('tileend', 1, 1), uvr('tileend', 1, 0), uvr('tileend', 0, 0)], ((a[0] + c[0]), 0, (a[1] + c[1])))
            ridge_strip(F, [(a[0], ye + 0.45, a[1]), (ta[0], ytop, ta[1])], 0.15, 0.25)
        if last:
            box(F, -0.25, 0.25, -0.25, 0.25, ytop - 0.1, ytop + 1.0, C_RIDGE_T)
        y = ytop - 0.2
    COLL.append({'pts': [[round(F.p(p[0], 0, p[1])[0], 2), round(F.p(p[0], 0, p[1])[2], 2)] for p in base], 'h': round(y + 1, 2)})
    FAR.append(('f', cx, gmin, cz, Rs, Rs, Rs, Rs, floor + hc - gmin, 0.0))
    return y


def simplify3(pts, tol):
    """더글러스 포커 (평면 + 높이), 담장 정점 수 축소."""
    if len(pts) < 3: return pts
    a, b = np.array(pts[0], float), np.array(pts[-1], float)
    ab = b - a
    L2 = float(np.dot(ab, ab)) or 1e-9
    best, bi = -1, -1
    for i in range(1, len(pts) - 1):
        p = np.array(pts[i], float)
        t = max(0, min(1, float(np.dot(p - a, ab)) / L2))
        d = float(np.linalg.norm(p - (a + ab * t)))
        if d > best: best, bi = d, i
    if best <= tol and math.hypot(ab[0], ab[1]) < 40: return [pts[0], pts[-1]]
    if best <= tol: bi = len(pts) // 2
    return simplify3(pts[:bi + 1], tol)[:-1] + simplify3(pts[bi:], tol)


# == 창덕궁 후원(비원) 유네스코 전용 건축, 수경 빌더 (ATL, GIWA, GLOW 3드로우콜 유지) ==
C_WATER_DEEP = 0x1c4a42
C_WATER_EDGE = 0x2e6859
C_POND_BED = 0x15352d
C_LOTUS_A = 0x3b743a
C_LOTUS_B = 0x4c8745
C_LOTUS_PINK = 0xe8a0b2
C_LOTUS_CREAM = 0xf4e3e8
C_PINE_BARK = 0x764530
C_PINE_DARK = 0x5c3626
C_PINE_N1 = 0x2a5230
C_PINE_N2 = 0x37663a
C_PINE_N3 = 0x457842
C_MOSS = 0x4e6c38
C_MOSS_D = 0x3f582e
C_FINIAL = 0x484e54
C_FINIAL_GOLD = 0xc5a255
C_WOOD_DARK = 0x543828
C_ROCK = 0x868178
UV_W = uvr('white', 0.5, 0.5)


def _wpoly(acc, pts, col, hint=None, smooth=False):
    acc.poly(pts, col, [UV_W] * len(pts), hint, smooth=smooth)


def _lathe(F, u, v, profile, n, col, smooth=True, cap_top=True, cap_bot=False):
    """profile: [(y, r), ...] 회전체."""
    rings = [[F.p(u + r * math.cos(2 * math.pi * i / n), y, v + r * math.sin(2 * math.pi * i / n)) for i in range(n)] for y, r in profile]
    for k in range(len(rings) - 1):
        r0, r1 = rings[k], rings[k + 1]
        for i in range(n):
            j = (i + 1) % n
            ang = 2 * math.pi * (i + 0.5) / n
            _wpoly(ATL, [r0[i], r0[j], r1[j], r1[i]], col, F.d(math.cos(ang), math.sin(ang)), smooth=smooth)
    if cap_top and profile[-1][1] > 1e-4:
        ct = F.p(u, profile[-1][0], v)
        rt = rings[-1]
        for i in range(n):
            j = (i + 1) % n
            _wpoly(ATL, [ct, rt[i], rt[j]], col, (0, 1, 0), smooth=False)
    if cap_bot and profile[0][1] > 1e-4:
        cb = F.p(u, profile[0][0], v)
        rb = rings[0]
        for i in range(n):
            j = (i + 1) % n
            _wpoly(ATL, [cb, rb[j], rb[i]], col, (0, -1, 0), smooth=False)


def oct_pier(F, u, v, y0, y1, r_bot=0.34, r_top=0.27, col=C_STONE):
    """연못 속 장초석 팔각 돌기둥 (하부 받침 + 팔각 몸통 + 상부 주두)."""
    h_foot = min(0.45, max(0.15, (y1 - y0) * 0.2))
    h_cap = 0.22
    box(F, u - r_bot - 0.14, u + r_bot + 0.14, v - r_bot - 0.14, v + r_bot + 0.14, y0, y0 + h_foot, C_STONE_D, 'ashlar', tile=2.0, topcol=C_STONE_TOP)
    _lathe(F, u, v, [(y0 + h_foot - 0.02, r_bot), (y1 - h_cap + 0.02, r_top)], 8, col, smooth=False, cap_top=False)
    box(F, u - r_top - 0.10, u + r_top + 0.10, v - r_top - 0.10, v + r_top + 0.10, y1 - h_cap, y1, C_STONE_TOP)


def turned_col(F, u, v, y0, y1, r=0.18, col=C_COLUMN, n=10, base=True):
    """배흘림 원기둥 + 초석 + 주두."""
    yb = y0
    if base:
        box(F, u - r - 0.12, u + r + 0.12, v - r - 0.12, v + r + 0.12, y0 - 0.04, y0 + 0.10, C_BASE, topcol=C_STONE_TOP)
        _lathe(F, u, v, [(y0 + 0.08, r * 1.25), (y0 + 0.20, r * 1.06)], 8, C_STONE_TOP, smooth=False, cap_top=True)
        yb = y0 + 0.18
    H = max(0.3, y1 - yb)
    _lathe(F, u, v, [(yb, r * 1.00), (yb + H * 0.35, r * 1.07), (yb + H * 0.85, r * 0.96), (y1, r * 0.92)], n, col, smooth=True, cap_top=False)
    box(F, u - r * 1.35, u + r * 1.35, v - r * 1.35, v + r * 1.35, y1 - 0.12, y1 + 0.06, C_WOOD_DARK)


def gyejanangan_seg(F, p0, p1, y, out_dir, col=C_RAIL):
    """한국 전통 계자난간 구간 (하엽, 계자각, 동자주, 돌란대, 두겁대)."""
    u0, v0 = p0
    u1, v1 = p1
    du, dv = u1 - u0, v1 - v0
    L = math.hypot(du, dv)
    if L < 0.25: return
    tx, tz = du / L, dv / L
    # 바깥 법선 정렬
    nx, nz = -tz, tx
    if nx * out_dir[0] + nz * out_dir[1] < 0:
        nx, nz = -nx, -nz

    def rail_bar(off_n, y_lo, y_hi, half_t, c):
        for sg in (1, -1):
            a = F.p(u0 + nx * (off_n + sg * half_t), y_lo, v0 + nz * (off_n + sg * half_t))
            b = F.p(u1 + nx * (off_n + sg * half_t), y_lo, v1 + nz * (off_n + sg * half_t))
            c1 = F.p(u1 + nx * (off_n + sg * half_t), y_hi, v1 + nz * (off_n + sg * half_t))
            d = F.p(u0 + nx * (off_n + sg * half_t), y_hi, v0 + nz * (off_n + sg * half_t))
            _wpoly(ATL, [a, b, c1, d], c, F.d(sg * nx, sg * nz))
        t0 = F.p(u0 + nx * (off_n - half_t), y_hi, v0 + nz * (off_n - half_t))
        t1 = F.p(u1 + nx * (off_n - half_t), y_hi, v1 + nz * (off_n - half_t))
        t2 = F.p(u1 + nx * (off_n + half_t), y_hi, v1 + nz * (off_n + half_t))
        t3 = F.p(u0 + nx * (off_n + half_t), y_hi, v0 + nz * (off_n + half_t))
        _wpoly(ATL, [t0, t1, t2, t3], c, (0, 1, 0))

    rail_bar(0.0, y + 0.14, y + 0.22, 0.065, col)
    rail_bar(0.04, y + 0.46, y + 0.56, 0.065, col)
    rail_bar(0.09, y + 0.72, y + 0.82, 0.075, C_WOOD_DARK)
    n_post = max(2, int(round(L / 1.05)) + 1)
    for k in range(n_post):
        t = k / (n_post - 1)
        pu, pv = u0 + du * t, v0 + dv * t
        # 바깥으로 살짝 젖힌 계자각
        for s_lo, s_hi, y_a, y_b in ((0.0, 0.04, y, y + 0.42), (0.04, 0.09, y + 0.42, y + 0.74)):
            p_a = (pu + nx * s_lo, pv + nz * s_lo)
            p_b = (pu + nx * s_hi, pv + nz * s_hi)
            w_p = 0.05
            _wpoly(ATL, [F.p(p_a[0] - tx * w_p, y_a, p_a[1] - tz * w_p), F.p(p_a[0] + tx * w_p, y_a, p_a[1] + tz * w_p),
                         F.p(p_b[0] + tx * w_p, y_b, p_b[1] + tz * w_p), F.p(p_b[0] - tx * w_p, y_b, p_b[1] - tz * w_p)], col, F.d(nx, nz))
            _wpoly(ATL, [F.p(p_a[0] + tx * w_p, y_a, p_a[1] + tz * w_p), F.p(p_a[0] - tx * w_p, y_a, p_a[1] - tz * w_p),
                         F.p(p_b[0] - tx * w_p, y_b, p_b[1] - tz * w_p), F.p(p_b[0] + tx * w_p, y_b, p_b[1] + tz * w_p)], col, F.d(-nx, -nz))
        if k < n_post - 1:
            mu, mv = u0 + du * (t + 0.5 / (n_post - 1)), v0 + dv * (t + 0.5 / (n_post - 1))
            box(F, mu - 0.045, mu + 0.045, mv - 0.045, mv + 0.045, y + 0.22, y + 0.72, col, top=False)


def finial_jeolbyeongtong(F, u, v, y0, sc=1.0):
    """정자 지붕 꼭대기 절병통."""
    _lathe(F, u, v, [
        (y0, 0.34 * sc), (y0 + 0.16 * sc, 0.28 * sc), (y0 + 0.28 * sc, 0.18 * sc),
        (y0 + 0.44 * sc, 0.30 * sc), (y0 + 0.62 * sc, 0.28 * sc), (y0 + 0.78 * sc, 0.15 * sc),
    ], 8, C_FINIAL, smooth=True, cap_top=True)
    _lathe(F, u, v, [
        (y0 + 0.78 * sc, 0.17 * sc), (y0 + 0.90 * sc, 0.13 * sc),
    ], 8, C_FINIAL_GOLD, smooth=True, cap_top=False)
    n = 8
    r_cone = 0.13 * sc
    y_cone = y0 + 0.90 * sc
    apex = F.p(u, y0 + 1.18 * sc, v)
    ring = [F.p(u + r_cone * math.cos(2 * math.pi * i / n), y_cone, v + r_cone * math.sin(2 * math.pi * i / n)) for i in range(n)]
    for i in range(n):
        j = (i + 1) % n
        ang = 2 * math.pi * (i + 0.5) / n
        _wpoly(ATL, [ring[i], ring[j], apex], C_FINIAL_GOLD, F.d(math.cos(ang), math.sin(ang)), smooth=True)


def hanging_lantern(F, u, v, y_top, drop=0.42):
    """전통 초롱등 (목재 틀 ATL + 온백색 내부 등불 GLOW)."""
    yc = y_top - drop
    box(F, u - 0.04, u + 0.04, v - 0.04, v + 0.04, yc + 0.18, y_top + 0.06, C_WOOD_DARK, top=False)
    _lathe(F, u, v, [(yc + 0.14, 0.24), (yc + 0.22, 0.08)], 6, C_WOOD_DARK, smooth=False, cap_top=True)
    _lathe(F, u, v, [(yc - 0.18, 0.14), (yc - 0.14, 0.20)], 6, C_WOOD_DARK, smooth=False, cap_top=False)
    n = 6
    r = 0.17
    r0 = [F.p(u + r * math.cos(2 * math.pi * i / n), yc - 0.14, v + r * math.sin(2 * math.pi * i / n)) for i in range(n)]
    r1 = [F.p(u + r * math.cos(2 * math.pi * i / n), yc + 0.14, v + r * math.sin(2 * math.pi * i / n)) for i in range(n)]
    for i in range(n):
        j = (i + 1) % n
        ang = 2 * math.pi * (i + 0.5) / n
        GLOW.poly([r0[i], r0[j], r1[j], r1[i]], lin(C_GLOW), None, F.d(math.cos(ang), math.sin(ang)), smooth=True)
    GLOW.poly(r0[::-1], lin(C_GLOW), None, (0, -1, 0))


def _tube_seg(F, p0, p1, r0, r1, col, n=6):
    a = np.array(F.p(*p0), float)
    b = np.array(F.p(*p1), float)
    d = b - a
    L = float(np.linalg.norm(d))
    if L < 1e-4: return
    ax = d / L
    ref = np.array([0.0, 1.0, 0.0]) if abs(ax[1]) < 0.9 else np.array([1.0, 0.0, 0.0])
    e1 = np.cross(ax, ref); e1 /= np.linalg.norm(e1)
    e2 = np.cross(ax, e1)
    ring0 = [tuple(a + r0 * (math.cos(2 * math.pi * i / n) * e1 + math.sin(2 * math.pi * i / n) * e2)) for i in range(n)]
    ring1 = [tuple(b + r1 * (math.cos(2 * math.pi * i / n) * e1 + math.sin(2 * math.pi * i / n) * e2)) for i in range(n)]
    for i in range(n):
        j = (i + 1) % n
        nm = tuple(math.cos(2 * math.pi * (i + 0.5) / n) * e1 + math.sin(2 * math.pi * (i + 0.5) / n) * e2)
        _wpoly(ATL, [ring0[i], ring0[j], ring1[j], ring1[i]], col, nm, smooth=True)


def _needle_pad(F, u, y, v, rx, ry, rz, col, n=8):
    """소나무 솔잎 구름 덩어리 (가지 끝과 밀착된 납작한 돔)."""
    r_bot = [F.p(u + rx * 0.72 * math.cos(2 * math.pi * i / n), y - ry * 0.25, v + rz * 0.72 * math.sin(2 * math.pi * i / n)) for i in range(n)]
    r_mid = [F.p(u + rx * math.cos(2 * math.pi * i / n), y + ry * 0.15, v + rz * math.sin(2 * math.pi * i / n)) for i in range(n)]
    r_top = [F.p(u + rx * 0.52 * math.cos(2 * math.pi * i / n), y + ry * 0.72, v + rz * 0.52 * math.sin(2 * math.pi * i / n)) for i in range(n)]
    apex = F.p(u, y + ry, v)
    col_d = C_PINE_N1 if col != C_PINE_N1 else 0x224428
    for i in range(n):
        j = (i + 1) % n
        ang = 2 * math.pi * (i + 0.5) / n
        nm = F.d(math.cos(ang), math.sin(ang))
        _wpoly(ATL, [r_bot[i], r_bot[j], r_mid[j], r_mid[i]], col_d, (nm[0], -0.3, nm[2]), smooth=True)
        _wpoly(ATL, [r_mid[i], r_mid[j], r_top[j], r_top[i]], col, (nm[0], 0.5, nm[2]), smooth=True)
        _wpoly(ATL, [r_top[i], r_top[j], apex], col, (nm[0] * 0.3, 1.0, nm[2] * 0.3), smooth=True)
    _wpoly(ATL, r_bot[::-1], col_d, (0, -1, 0))


def sculpted_pine(F, u0, v0, y0, sc=1.0):
    """부용지 원도 한국 적송(소나무): 굽은 줄기, 뻗은 가지, 다층 솔잎 구름, 괴석."""
    trunk = [
        (u0, y0 - 0.15, v0, 0.42 * sc),
        (u0 + 0.25 * sc, y0 + 1.0 * sc, v0 + 0.18 * sc, 0.31 * sc),
        (u0 + 0.75 * sc, y0 + 2.15 * sc, v0 + 0.45 * sc, 0.26 * sc),
        (u0 + 0.45 * sc, y0 + 3.35 * sc, v0 + 0.25 * sc, 0.22 * sc),
        (u0 - 0.15 * sc, y0 + 4.45 * sc, v0 - 0.15 * sc, 0.17 * sc),
        (u0 + 0.15 * sc, y0 + 5.25 * sc, v0 + 0.05 * sc, 0.10 * sc),
    ]
    for i in range(len(trunk) - 1):
        p0, p1 = trunk[i], trunk[i + 1]
        _tube_seg(F, p0[:3], p1[:3], p0[3], p1[3], C_PINE_BARK if i > 0 else C_PINE_DARK, n=7)
    # 4개 주가지 + 가지 끝 밀착 솔잎 구름
    branches = [
        ([(trunk[2][:3]), (u0 + 2.0 * sc, y0 + 2.45 * sc, v0 + 1.15 * sc), (u0 + 3.2 * sc, y0 + 2.35 * sc, v0 + 1.65 * sc)], 0.17 * sc,
         [(2.1, 2.55, 1.2, 1.4, 0.62, 1.2, C_PINE_N2), (3.25, 2.45, 1.7, 1.5, 0.58, 1.25, C_PINE_N3), (2.7, 2.85, 1.4, 1.2, 0.52, 1.0, C_PINE_N2)]),
        ([(trunk[2][:3]), (u0 - 1.15 * sc, y0 + 2.8 * sc, v0 + 1.45 * sc), (u0 - 2.3 * sc, y0 + 2.95 * sc, v0 + 2.1 * sc)], 0.16 * sc,
         [(-1.25, 2.95, 1.5, 1.35, 0.58, 1.15, C_PINE_N1), (-2.35, 3.05, 2.15, 1.45, 0.55, 1.25, C_PINE_N2), (-1.75, 3.35, 1.85, 1.15, 0.50, 1.0, C_PINE_N3)]),
        ([(trunk[3][:3]), (u0 + 1.65 * sc, y0 + 3.75 * sc, v0 - 1.35 * sc), (u0 + 2.55 * sc, y0 + 3.85 * sc, v0 - 2.15 * sc)], 0.15 * sc,
         [(1.7, 3.9, -1.4, 1.35, 0.56, 1.15, C_PINE_N2), (2.6, 3.95, -2.15, 1.35, 0.54, 1.2, C_PINE_N3), (2.05, 4.25, -1.75, 1.1, 0.48, 0.95, C_PINE_N2)]),
        ([(trunk[4][:3]), (u0 - 1.55 * sc, y0 + 4.65 * sc, v0 - 1.15 * sc), (u0 - 2.45 * sc, y0 + 4.7 * sc, v0 - 1.55 * sc)], 0.14 * sc,
         [(-1.6, 4.75, -1.2, 1.3, 0.55, 1.1, C_PINE_N2), (-2.45, 4.8, -1.55, 1.35, 0.52, 1.15, C_PINE_N3), (-1.05, 5.1, -0.75, 1.2, 0.52, 1.05, C_PINE_N2)]),
    ]
    for pts, r_start, pads in branches:
        for i in range(len(pts) - 1):
            _tube_seg(F, pts[i], pts[i + 1], r_start * (0.65 ** i), r_start * (0.65 ** (i + 1)), C_PINE_BARK, n=6)
        for du, dy, dv, rx, ry, rz, col in pads:
            _needle_pad(F, u0 + du * sc, y0 + dy * sc, v0 + dv * sc, rx * sc, ry * sc, rz * sc, col, n=8)
    # 정상부 솔잎 구름
    for du, dy, dv, rx, ry, rz, col in (
        (0.15, 5.25, 0.05, 1.75, 0.72, 1.55, C_PINE_N2),
        (0.75, 5.05, 0.55, 1.25, 0.55, 1.15, C_PINE_N3),
        (-0.55, 5.15, -0.35, 1.30, 0.55, 1.15, C_PINE_N1),
        (0.20, 5.65, 0.10, 1.15, 0.52, 1.05, C_PINE_N3),
    ):
        _needle_pad(F, u0 + du * sc, y0 + dy * sc, v0 + dv * sc, rx * sc, ry * sc, rz * sc, col, n=8)
    # 뿌리 주변 괴석 3개
    for du, dv, rx, ry, rz in ((-0.95, 0.65, 0.65, 0.55, 0.50), (0.95, -0.85, 0.75, 0.68, 0.58), (-0.55, -1.15, 0.55, 0.45, 0.48)):
        _needle_pad(F, u0 + du * sc, y0 + 0.05 * sc, v0 + dv * sc, rx * sc, ry * sc, rz * sc, C_ROCK, n=6)


def _lotus_pad(F, u, v, y_w, r, bloom=False, idx=0):
    n = 7
    col = C_LOTUS_A if idx % 2 == 0 else C_LOTUS_B
    # -vp 14 양자화 격자(약 4.15 cm) 이상 띄워 수면과 Z-fighting 방지
    pts = [F.p(u + r * math.cos(2 * math.pi * i / n + idx * 0.4), y_w + 0.095, v + r * math.sin(2 * math.pi * i / n + idx * 0.4)) for i in range(n)]
    _wpoly(ATL, pts, col, (0, 1, 0))
    if bloom:
        pcol = C_LOTUS_PINK if idx % 3 != 0 else C_LOTUS_CREAM
        for k in range(5):
            a = 2 * math.pi * k / 5 + idx * 0.3
            a1 = a + 0.55
            p0 = F.p(u, y_w + 0.12, v)
            p1 = F.p(u + r * 0.55 * math.cos(a), y_w + 0.25, v + r * 0.55 * math.sin(a))
            p2 = F.p(u + r * 0.55 * math.cos(a1), y_w + 0.25, v + r * 0.55 * math.sin(a1))
            _wpoly(ATL, [p0, p1, p2], pcol, (0, 1, 0))


def huwon_pond(f):
    """부용지(원도+적송) 및 애련지: 다단 장대석 호안, 갑석, 옹벽 스커트, 비취색 수면, 연잎/연꽃."""
    F = Frame(f['x'], f['z'], f['a'])
    W, D = f['w'], f['d']
    hw, hd = W / 2, D / 2
    g = f.get('g', 0)
    if 'bankY' in f:
        y_bank = f['bankY']
        y_water = f['waterY']
        y_skirt = f['skirtY']
    else:
        y_bank = g + f.get('bankOffset', 0.30)
        y_water = y_bank - f.get('waterDrop', 0.55)
        y_skirt = g - f.get('skirtDepth', 2.4)
    y_bed = y_water - 0.90
    wt = 1.25  # 석축 호안 두께
    # 4면 장대석 석축 호안 + 상부 갑석 (모서리 비겹침 분할로 Z-fighting 제거)
    walls_spec = [
        (-hw - wt, hw + wt, -hd - wt, -hd, -hw - wt - 0.12, hw + wt + 0.12, -hd - wt - 0.12, -hd + 0.12),
        (-hw - wt, hw + wt, hd, hd + wt, -hw - wt - 0.12, hw + wt + 0.12, hd - 0.12, hd + wt + 0.12),
        (-hw - wt, -hw, -hd, hd, -hw - wt - 0.12, -hw + 0.12, -hd + 0.12, hd - 0.12),
        (hw, hw + wt, -hd, hd, hw - 0.12, hw + wt + 0.12, -hd + 0.12, hd - 0.12),
    ]
    for u0, u1, v0, v1, cu0, cu1, cv0, cv1 in walls_spec:
        box(F, u0, u1, v0, v1, y_skirt, y_bank - 0.18, C_STONE, 'ashlar', tile=4.0, topcol=C_STONE_D)
        box(F, cu0, cu1, cv0, cv1, y_bank - 0.18, y_bank, C_STONE_TOP, 'ashlar', tile=4.0, topcol=C_STONE_TOP)
    # 외곽 옹벽 하부 보강턱 (경사지 안정)
    box(F, -hw - wt - 0.25, hw + wt + 0.25, -hd - wt - 0.25, hd + wt + 0.25, y_skirt, min(y_bank - 0.9, y_skirt + 1.4), C_STONE_D, 'ashlar', tile=4.0, top=True)
    # 북측 어정 입수구 석조 수로
    box(F, -1.1, 1.1, -hd - wt - 0.5, -hd + 0.55, y_water - 0.2, y_bank + 0.12, C_STONE_TOP, 'ashlar', tile=2.0)
    box(F, -0.55, 0.55, -hd - wt - 0.55, -hd + 0.65, y_water + 0.08, y_bank - 0.16, C_WATER_EDGE)
    # 연못 바닥 (깊이감)
    _wpoly(ATL, [F.p(-hw, y_bed, -hd), F.p(hw, y_bed, -hd), F.p(hw, y_bed, hd), F.p(-hw, y_bed, hd)], C_POND_BED, (0, 1, 0))
    # 비취색 수면 (10x8 분할, 중앙 짙은 에메랄드 -> 가장자리 맑은 옥빛)
    nu, nv = 10, 8
    c_deep = lin(C_WATER_DEEP)
    c_edge = lin(C_WATER_EDGE)
    isl_r = f.get('islandR', 0.0)
    for j in range(nv):
        va, vb = -hd + D * j / nv, -hd + D * (j + 1) / nv
        for i in range(nu):
            ua, ub = -hw + W * i / nu, -hw + W * (i + 1) / nu
            um, vm = (ua + ub) / 2, (va + vb) / 2
            de = min(hw - abs(um), hd - abs(vm))
            if isl_r > 0:
                de = min(de, max(0.0, math.hypot(um, vm) - isl_r))
            t = max(0.0, min(1.0, de / 4.2))
            col = tuple(c_edge[k] * (1 - t) + c_deep[k] * t for k in range(3)) + (1.0,)
            _wpoly(ATL, [F.p(ua, y_water, va), F.p(ub, y_water, va), F.p(ub, y_water, vb), F.p(ua, y_water, vb)], col, (0, 1, 0))
    # 연잎, 연꽃
    if f.get('lotus'):
        for idx in range(28):
            ang = idx * 2.39996 + 0.4
            rad_u = (0.35 + 0.55 * ((idx * 37) % 19) / 18) * (hw - 1.8)
            rad_v = (0.35 + 0.55 * ((idx * 53) % 17) / 16) * (hd - 1.8)
            lu = math.cos(ang) * rad_u
            lv = math.sin(ang) * rad_v
            if isl_r > 0 and math.hypot(lu, lv) < isl_r + 1.6:
                continue
            # 부용정/애련정 기둥 진입부 비우기
            if isl_r > 0 and abs(lu) < 4.5 and lv > hd - 4.0:
                continue
            if isl_r == 0 and abs(lu) < 4.5 and lv < -hd + 3.8:
                continue
            _lotus_pad(F, lu, lv, y_water, 0.28 + 0.14 * (idx % 3), bloom=(idx % 3 == 0), idx=idx)
    # 부용지 원도(둥근 돌섬) + 소나무
    if isl_r > 0:
        ni = 24
        yi_top = y_bank + 0.16
        for i in range(ni):
            a0, a1 = 2 * math.pi * i / ni, 2 * math.pi * (i + 1) / ni
            p0, p1 = (isl_r * math.cos(a0), isl_r * math.sin(a0)), (isl_r * math.cos(a1), isl_r * math.sin(a1))
            ATL.poly([F.p(p0[0], y_bed, p0[1]), F.p(p1[0], y_bed, p1[1]), F.p(p1[0], yi_top, p1[1]), F.p(p0[0], yi_top, p0[1])],
                     C_STONE, quad_uv('ashlar', 0, 2 * math.pi * isl_r / ni / 3.2), F.d(math.cos((a0 + a1) / 2), math.sin((a0 + a1) / 2)))
            # 갑석 원형 링
            ro = isl_r + 0.18
            ri = isl_r - 0.62
            po0, po1 = (ro * math.cos(a0), ro * math.sin(a0)), (ro * math.cos(a1), ro * math.sin(a1))
            pi0, pi1 = (ri * math.cos(a0), ri * math.sin(a0)), (ri * math.cos(a1), ri * math.sin(a1))
            ATL.poly([F.p(po0[0], yi_top, po0[1]), F.p(po1[0], yi_top, po1[1]), F.p(po1[0], yi_top + 0.18, po1[1]), F.p(po0[0], yi_top + 0.18, po0[1])],
                     C_STONE_TOP, quad_uv('ashlar', 0, 0.4), F.d(math.cos((a0 + a1) / 2), math.sin((a0 + a1) / 2)))
            _wpoly(ATL, [F.p(po0[0], yi_top + 0.18, po0[1]), F.p(po1[0], yi_top + 0.18, po1[1]), F.p(pi1[0], yi_top + 0.18, pi1[1]), F.p(pi0[0], yi_top + 0.18, pi0[1])],
                   C_STONE_TOP, (0, 1, 0))
        # 섬 중앙 이끼/잔디 마운드
        r_m = [isl_r - 0.58, (isl_r - 0.58) * 0.55, 0.0]
        y_m = [yi_top + 0.14, yi_top + 0.68, yi_top + 0.92]
        for k in range(2):
            for i in range(ni):
                a0, a1 = 2 * math.pi * i / ni, 2 * math.pi * (i + 1) / ni
                q0 = F.p(r_m[k] * math.cos(a0), y_m[k], r_m[k] * math.sin(a0))
                q1 = F.p(r_m[k] * math.cos(a1), y_m[k], r_m[k] * math.sin(a1))
                col_m = C_MOSS if k == 1 else C_MOSS_D
                if k == 1:
                    _wpoly(ATL, [q0, q1, F.p(0, y_m[2], 0)], col_m, (0, 1, 0), smooth=True)
                else:
                    q2 = F.p(r_m[k + 1] * math.cos(a1), y_m[k + 1], r_m[k + 1] * math.sin(a1))
                    q3 = F.p(r_m[k + 1] * math.cos(a0), y_m[k + 1], r_m[k + 1] * math.sin(a0))
                    _wpoly(ATL, [q0, q1, q2, q3], col_m, (0, 1, 0), smooth=True)
        if f.get('pine'):
            sculpted_pine(F, 0.15, -0.20, yi_top + 0.85, sc=1.12)
        add_coll(F, -isl_r, isl_r, -isl_r, isl_r, yi_top + 1.0)
        FAR.append(('b', f['x'], yi_top, f['z'], 5.0, 6.2, 5.0, 0.0))
    return y_bank + (7.0 if f.get('pine') else 0.5)


def huwon_bandoji(f):
    """관람정 앞 반도지: 곡선 자연석 호안, 깊은 경사 옹벽 스커트, 비취색 수면, 연잎."""
    F = Frame(f['x'], f['z'], f.get('a', 0.0))
    rx, rz = f.get('rx', 7.2), f.get('rz', 6.4)
    y_bank = f.get('bankY', f.get('g', 0) + 0.25)
    y_water = f.get('waterY', y_bank - 0.50)
    y_skirt = f.get('skirtY', y_water - 3.4)
    y_bed = y_water - 0.90
    N = 28
    # 북쪽 관람정 외곽 기둥 아래로 자연스럽게 감싸는 곡선 호안
    inner = []
    outer = []
    for i in range(N):
        th = 2 * math.pi * i / N
        lobe = 1.0 + 0.10 * math.cos(2 * th + 0.5) + 0.08 * math.sin(3 * th - 0.3)
        # 북북서(관람정 외곽 기둥 아래, th ~ -1.65 rad) 완만한 만곡 확장
        d_n = math.atan2(math.sin(th + 1.65), math.cos(th + 1.65))
        lobe += 0.16 * math.exp(-(d_n / 0.60) ** 2)
        ru, rv = rx * lobe, rz * lobe
        inner.append((ru * math.cos(th), rv * math.sin(th)))
        outer.append(((ru + 1.15) * math.cos(th), (rv + 1.15) * math.sin(th)))
    # 곡선 장대석 호안벽 + 갑석 + 깊은 경사 스커트
    for i in range(N):
        j = (i + 1) % N
        pi0, pi1 = inner[i], inner[j]
        po0, po1 = outer[i], outer[j]
        L_in = math.hypot(pi1[0] - pi0[0], pi1[1] - pi0[1])
        L_out = math.hypot(po1[0] - po0[0], po1[1] - po0[1])
        nx_in, nz_in = -(pi1[1] - pi0[1]), (pi1[0] - pi0[0])
        if nx_in * pi0[0] + nz_in * pi0[1] > 0:
            nx_in, nz_in = -nx_in, -nz_in
        ATL.poly([F.p(pi0[0], y_bed, pi0[1]), F.p(pi1[0], y_bed, pi1[1]), F.p(pi1[0], y_bank - 0.16, pi1[1]), F.p(pi0[0], y_bank - 0.16, pi0[1])],
                 C_STONE, quad_uv('ashlar', 0, L_in / 3.5), F.d(nx_in, nz_in))
        ATL.poly([F.p(po0[0], y_skirt, po0[1]), F.p(po1[0], y_skirt, po1[1]), F.p(po1[0], y_bank - 0.16, po1[1]), F.p(po0[0], y_bank - 0.16, po0[1])],
                 C_STONE_D, quad_uv('ashlar', 0, L_out / 3.5), F.d(-nx_in, -nz_in))
        ATL.poly([F.p(po0[0], y_bank - 0.16, po0[1]), F.p(po1[0], y_bank - 0.16, po1[1]), F.p(po1[0], y_bank, po1[1]), F.p(po0[0], y_bank, po0[1])],
                 C_STONE_TOP, quad_uv('ashlar', 0, L_out / 3.5), F.d(-nx_in, -nz_in))
        ATL.poly([F.p(pi0[0], y_bank - 0.16, pi0[1]), F.p(pi1[0], y_bank - 0.16, pi1[1]), F.p(pi1[0], y_bank, pi1[1]), F.p(pi0[0], y_bank, pi0[1])],
                 C_STONE_TOP, quad_uv('ashlar', 0, L_in / 3.5), F.d(nx_in, nz_in))
        _wpoly(ATL, [F.p(pi0[0], y_bank, pi0[1]), F.p(pi1[0], y_bank, pi1[1]), F.p(po1[0], y_bank, po1[1]), F.p(po0[0], y_bank, po0[1])], C_STONE_TOP, (0, 1, 0))
    # 동심원 비취색 수면 (중앙 짙은 비취 -> 중간 -> 가장자리 맑은 옥빛, 줄무늬 없음)
    c_deep = lin(C_WATER_DEEP)
    c_edge = lin(C_WATER_EDGE)
    c_mid = tuple(c_deep[k] * 0.55 + c_edge[k] * 0.45 for k in range(3)) + (1.0,)
    ring_m1 = [(p[0] * 0.48, p[1] * 0.48) for p in inner]
    ring_m2 = [(p[0] * 0.78, p[1] * 0.78) for p in inner]
    ctr = F.p(0, y_water, 0)
    for i in range(N):
        j = (i + 1) % N
        _wpoly(ATL, [ctr, F.p(ring_m1[i][0], y_water, ring_m1[i][1]), F.p(ring_m1[j][0], y_water, ring_m1[j][1])], c_deep, (0, 1, 0))
        _wpoly(ATL, [F.p(ring_m1[i][0], y_water, ring_m1[i][1]), F.p(ring_m2[i][0], y_water, ring_m2[i][1]), F.p(ring_m2[j][0], y_water, ring_m2[j][1]), F.p(ring_m1[j][0], y_water, ring_m1[j][1])], c_mid, (0, 1, 0))
        _wpoly(ATL, [F.p(ring_m2[i][0], y_water, ring_m2[i][1]), F.p(inner[i][0], y_water, inner[i][1]), F.p(inner[j][0], y_water, inner[j][1]), F.p(ring_m2[j][0], y_water, ring_m2[j][1])], c_edge, (0, 1, 0))
        _wpoly(ATL, [F.p(0, y_bed, 0), F.p(inner[i][0], y_bed, inner[i][1]), F.p(inner[j][0], y_bed, inner[j][1])], C_POND_BED, (0, 1, 0))
    if f.get('lotus'):
        for idx in range(14):
            a = idx * 2.39996 + 0.9
            frac = 0.25 + 0.45 * ((idx * 29) % 11) / 10
            lu, lv = rx * frac * math.cos(a), rz * frac * math.sin(a)
            if lv < -3.2: continue  # 관람정 기둥 근처 비움
            _lotus_pad(F, lu, lv, y_water, 0.26 + 0.10 * (idx % 3), bloom=(idx % 3 == 0), idx=idx)
    return y_bank + 0.4


def buyongjeong_pavilion(b):
    """부용정 (보물): 십자형(十) 평면, 부용지 수면 위 팔각 장초석 두 기둥, 계자난간, 4방향 교차 팔작지붕."""
    pts = b['poly']
    cx = sum(p[0] for p in pts) / len(pts)
    cz = sum(p[1] for p in pts) / len(pts)
    # 부용지 남안과 정확히 직교하도록 실제 외곽선 변 방향(-0.4406 rad) 정렬
    a = -0.4406
    F = Frame(cx, cz, a)
    F90 = Frame(cx, cz, a + math.pi / 2)
    y_bank = -24.22
    y_water = -24.72
    y_skirt = -26.80
    y_floor = -23.02  # 호안 위 1.20 m, 수면 위 1.70 m
    # 1. 남/동/서 육지측 십자 기단 (비겹침 3조각) + 남측 진입 돌계단과 소맷돌
    box(F, -1.95, 1.95, -1.35, 3.65, y_skirt, y_bank + 0.22, C_STONE, 'ashlar', tile=3.0, topcol=C_STONE_TOP)
    box(F, -3.65, -1.95, -1.35, 1.95, y_skirt, y_bank + 0.22, C_STONE, 'ashlar', tile=3.0, topcol=C_STONE_TOP)
    box(F, 1.95, 3.65, -1.35, 1.95, y_skirt, y_bank + 0.22, C_STONE, 'ashlar', tile=3.0, topcol=C_STONE_TOP)
    # 남측(+v) 5단 화강석 계단 + 양옆 소맷돌
    for s in range(5):
        ys = y_floor - 0.12 - (s + 1) * (y_floor - 0.12 - (y_bank - 0.65)) / 5.5
        box(F, -1.15, 1.15, 3.55 + s * 0.30, 3.55 + (s + 1) * 0.30, y_skirt, ys, C_STONE_D, 'ashlar', tile=2.5, topcol=C_STONE_TOP)
    for su in (-1, 1):
        _wpoly(ATL, [F.p(su * 1.28, y_bank - 0.8, 5.15), F.p(su * 1.28, y_bank - 0.8, 3.45),
                     F.p(su * 1.28, y_floor + 0.22, 3.45), F.p(su * 1.28, y_bank + 0.15, 5.15)], C_STONE_TOP, F.d(su, 0))
        box(F, su * 1.15, su * 1.40, 3.45, 5.15, y_skirt, y_bank + 0.10, C_STONE, topcol=C_STONE_TOP)
    # 2. 북측(-v) 부용지 수면 속 상징 팔각 장초석 돌기둥 2기 + 육지측 누하주 석주
    for su in (-1, 1):
        oct_pier(F, su * 1.42, -3.22, y_skirt, y_floor - 0.16, r_bot=0.36, r_top=0.28, col=C_STONE)
        oct_pier(F, su * 1.42, -1.55, y_skirt, y_floor - 0.16, r_bot=0.30, r_top=0.25, col=C_STONE_D)
        oct_pier(F, su * 3.22, -1.42, y_bank - 0.2, y_floor - 0.16, r_bot=0.26, r_top=0.22, col=C_STONE_D)
        oct_pier(F, su * 3.22, 1.42, y_bank - 0.2, y_floor - 0.16, r_bot=0.26, r_top=0.22, col=C_STONE_D)
        oct_pier(F, su * 1.42, 3.22, y_bank - 0.2, y_floor - 0.16, r_bot=0.26, r_top=0.22, col=C_STONE_D)
    # 3. 십자형 누마루(비겹침 3조각으로 Z-fighting 완전 제거)
    box(F, -1.72, 1.72, -3.48, 3.48, y_floor - 0.28, y_floor, C_WOOD_DARK, topreg='floorwood', topcol=C_WHITE, bottom=True)
    box(F, -3.48, -1.72, -1.72, 1.72, y_floor - 0.28, y_floor, C_WOOD_DARK, topreg='floorwood', topcol=C_WHITE, bottom=True)
    box(F, 1.72, 3.48, -1.72, 1.72, y_floor - 0.28, y_floor, C_WOOD_DARK, topreg='floorwood', topcol=C_WHITE, bottom=True)
    # 4. 십자 둘레 계자난간 (남측 계단 진입구 개방)
    rail_segs = [
        ((-1.62, -3.40), (1.62, -3.40), (0, -1)),
        ((1.62, -3.40), (1.62, -1.62), (1, 0)),
        ((1.62, -1.62), (3.40, -1.62), (0, -1)),
        ((3.40, -1.62), (3.40, 1.62), (1, 0)),
        ((3.40, 1.62), (1.62, 1.62), (0, 1)),
        ((1.62, 1.62), (1.62, 3.40), (1, 0)),
        ((-1.62, 3.40), (-1.62, 1.62), (-1, 0)),
        ((-1.62, 1.62), (-3.40, 1.62), (0, 1)),
        ((-3.40, 1.62), (-3.40, -1.62), (-1, 0)),
        ((-3.40, -1.62), (-1.62, -1.62), (0, -1)),
        ((-1.62, -1.62), (-1.62, -3.40), (-1, 0)),
    ]
    for p0, p1, od in rail_segs:
        gyejanangan_seg(F, p0, p1, y_floor, od, C_RAIL)
    # 5. 배흘림 석간주 기둥 (십자 둘레 12주 + 내부 4주) + 단청 창방/공포대
    hc = 2.95
    yb0 = y_floor + hc
    yb1 = yb0 + 0.72
    cross_cols = [
        (-1.42, -3.22), (1.42, -3.22), (-1.42, 3.22), (1.42, 3.22),
        (-3.22, -1.42), (-3.22, 1.42), (3.22, -1.42), (3.22, 1.42),
        (-1.42, -1.42), (1.42, -1.42), (-1.42, 1.42), (1.42, 1.42),
    ]
    for cu, cv in cross_cols:
        turned_col(F, cu, cv, y_floor, yb0, r=0.17, col=C_COLUMN, n=10, base=True)
    band(F, [-1.52, 1.52], [-3.32, 3.32], yb0, yb0 + 0.34, 'band', out=0.10)
    band(F, [-3.32, 3.32], [-1.52, 1.52], yb0, yb0 + 0.34, 'band', out=0.10)
    band(F, [-1.58, 1.58], [-3.38, 3.38], yb0 + 0.34, yb1, 'gongpo', out=0.14)
    band(F, [-3.38, 3.38], [-1.58, 1.58], yb0 + 0.34, yb1, 'gongpo', out=0.14)
    # 6. 4방향 교차 팔작지붕 (동서 + 남북 직교) + 중앙 절병통
    ye = yb1 - 0.12
    yr = ye + 2.38
    roof(F, 9.6, 5.2, ye, yr, 'paljak', tint=C_GIWA, ridge=True, soffit_to=0.42, japsang=3, plain=False, lift=0.45)
    roof(F90, 9.6, 5.2, ye, yr + 0.018, 'paljak', tint=C_GIWA, ridge=True, soffit_to=0.42, japsang=3, plain=False, lift=0.45)
    finial_jeolbyeongtong(F, 0.0, 0.0, yr + 0.42, sc=0.85)
    # 7. 야간 등불 (Night_Emissive)
    for lu, lv in ((0.0, -2.35), (0.0, 2.35), (-2.35, 0.0), (2.35, 0.0)):
        hanging_lantern(F, lu, lv, yb0 - 0.02, drop=0.46)
    glow_strip(F, -1.4, 1.4, -3.45, yb0 + 0.15)
    glow_strip(F, -1.4, 1.4, 3.45, yb0 + 0.15)
    add_coll(F, -3.5, 3.5, -1.7, 1.7, yr + 1.0)
    add_coll(F, -1.7, 1.7, -3.5, 3.5, yr + 1.0)
    FAR.append(('b', cx, y_bank, cz, 7.2, yr - y_bank + 1.0, 7.2, -a))
    return yr + 1.5


def eosumun_gate(b):
    """어수문 (보물): 높은 중앙 어문 + 양옆 낮은 협문 2칸, 화강석 다단 기단과 남측 계단, 팔작지붕."""
    r = b['rects'][0]
    F = Frame(r['x'], r['z'], r['a'])
    gmin, gmax = b['g0'], b['g1']
    y_base = gmax + 0.55
    y_skirt = gmin - 2.2
    # 1. 다단 장대석 축대 기단 + 남측(+v, 부용지 방향) 넓은 돌계단 + 북측(-v, 주합루 방향) 계단
    box(F, -5.8, 5.8, -2.55, 2.55, y_skirt, y_base, C_STONE, 'ashlar', tile=3.5, topcol=C_STONE_TOP)
    for s in range(6):
        ys = y_base - (s + 1) * (y_base - gmin + 0.3) / 6.5
        box(F, -2.05, 2.05, 2.55 + s * 0.36, 2.55 + (s + 1) * 0.36, y_skirt, ys, C_STONE_D, 'ashlar', tile=3.0, topcol=C_STONE_TOP)
    for su in (-1, 1):
        box(F, su * 2.05, su * 2.42, 2.55, 4.75, y_skirt, y_base - 0.15, C_STONE_TOP, 'ashlar', tile=2.5)
    for s in range(3):
        ys = y_base - (s + 1) * 0.25
        box(F, -1.85, 1.85, -2.55 - (s + 1) * 0.36, -2.55 - s * 0.36, y_skirt, ys, C_STONE_D, 'ashlar', tile=3.0, topcol=C_STONE_TOP)
    # 2. 중앙 높은 어문 (1칸 웅장한 통로 + 높은 팔각 화강석 주초석 + 판문 + 상부 홍살/공포)
    hc_mid = 3.85
    ym0 = y_base + hc_mid
    ym1 = ym0 + 0.85
    for su in (-2.05, 2.05):
        for sv in (-1.35, 1.35):
            # 어수문 특유의 높은 화강석 받침주초
            box(F, su - 0.36, su + 0.36, sv - 0.36, sv + 0.36, y_base - 0.05, y_base + 0.62, C_STONE_TOP, 'ashlar', tile=1.5)
            turned_col(F, su, sv, y_base + 0.60, ym0, r=0.22, col=C_COLUMN, n=10, base=False)
    # 중앙 판문 (반쯤 열린 쌍문)
    for su in (-1, 1):
        F_door = Frame(*F.p(su * 1.88, 0, 0)[::2], r['a'] + su * 0.95)
        box(F_door, -0.04, 0.04, -1.45, 0.0, y_base + 0.10, y_base + 2.95, C_WHITE, 'gate', tile=1.45)
    # 상부 홍살(창방 아래 붉은 살) + 단청 공포대
    box(F, -2.10, 2.10, -0.14, 0.14, y_base + 3.05, y_base + 3.28, C_COLUMN)
    for k in range(11):
        uk = -1.75 + 3.50 * k / 10
        box(F, uk - 0.04, uk + 0.04, -0.04, 0.04, y_base + 3.28, ym0, C_COLUMN, top=False)
    band(F, [-2.12, 2.12], [-1.42, 1.42], ym0, ym0 + 0.38, 'band', out=0.14)
    band(F, [-2.18, 2.18], [-1.48, 1.48], ym0 + 0.38, ym1, 'gongpo', out=0.18)
    # 중앙 팔작지붕
    ye_m = ym1 - 0.10
    yr_m = ye_m + 2.45
    roof(F, 7.6, 5.6, ye_m, yr_m, 'paljak', tint=C_GIWA, ridge=True, soffit_to=0.42, japsang=3, plain=False, lift=0.45)
    # 3. 좌우 낮은 협문 2기 + 연결 궁장 날개벽
    hc_s = 2.40
    ys0 = y_base + hc_s
    ys1 = ys0 + 0.45
    for sg in (-1, 1):
        uc = sg * 3.85
        Fs = Frame(*F.p(uc, 0, 0)[::2], r['a'])
        for su in (-1.10, 1.10):
            for sv in (-0.95, 0.95):
                turned_col(Fs, su, sv, y_base, ys0, r=0.14, col=C_COLUMN, n=8, base=True)
        # 협문 판문 + 문턱
        box(Fs, -1.02, 1.02, -0.12, 0.12, y_base, y_base + 0.18, C_STONE_D)
        ATL.poly([Fs.p(-1.02, y_base + 0.18, 0.05), Fs.p(1.02, y_base + 0.18, 0.05), Fs.p(1.02, y_base + 2.10, 0.05), Fs.p(-1.02, y_base + 2.10, 0.05)], C_WHITE, quad_uv('gate', 0, 1), Fs.d(0, 1))
        ATL.poly([Fs.p(1.02, y_base + 0.18, -0.05), Fs.p(-1.02, y_base + 0.18, -0.05), Fs.p(-1.02, y_base + 2.10, -0.05), Fs.p(1.02, y_base + 2.10, -0.05)], C_WHITE, quad_uv('gate', 0, 1), Fs.d(0, -1))
        band(Fs, [-1.15, 1.15], [-1.00, 1.00], ys0, ys1, 'band', out=0.08)
        roof(Fs, 3.6, 3.2, ys1 - 0.08, ys1 + 1.15, 'matbae', tint=C_GIWA, ridge=True, soffit_to=0.35, japsang=0, plain=False)
        # 양끝 궁장 날개벽
        w0, w1 = (4.95, 6.45) if sg > 0 else (-6.45, -4.95)
        box(F, w0, w1, -0.35, 0.35, y_skirt, y_base + 0.75, C_STONE, 'ashlar', tile=2.5)
        box(F, w0, w1, -0.32, 0.32, y_base + 0.75, y_base + 1.95, C_WALL_UP, 'plaster', tile=2.5)
        box(F, w0 - 0.15, w1 + 0.15, -0.58, 0.58, y_base + 1.95, y_base + 2.28, C_WALL_TOP)
    # 4. 야간 등불
    hanging_lantern(F, 0.0, 0.0, ym0 - 0.05, drop=0.45)
    glow_strip(F, -2.1, 2.1, 1.55, ym0 + 0.20)
    add_coll(F, -5.8, -1.65, -2.2, 2.2, yr_m)
    add_coll(F, 1.65, 5.8, -2.2, 2.2, yr_m)
    FAR.append(('b', r['x'], gmin, r['z'], 11.2, yr_m - gmin + 0.8, 4.8, -r['a']))
    return yr_m + 1.0


def aeryeonjeong_pavilion(b):
    """애련정: 애련지 북안에서 연못 속 두 장초석 기둥으로 내민 사각 정자, 사모지붕 + 절병통."""
    pts = b['poly']
    cx = sum(p[0] for p in pts) / len(pts)
    cz = sum(p[1] for p in pts) / len(pts)
    a = -0.0181  # +v = 남쪽(애련지 수면), -v = 북쪽(육지 진입)
    F = Frame(cx, cz, a)
    y_bank = -21.35
    y_water = -21.85
    y_skirt = -26.20
    y_floor = -20.32
    # 1. 북측(-v) 육지 화강석 기단 + 진입 계단
    box(F, -3.35, 3.35, -3.35, 1.25, y_skirt, y_bank + 0.18, C_STONE, 'ashlar', tile=3.2, topcol=C_STONE_TOP)
    for s in range(5):
        ys = y_floor - 0.12 - (s + 1) * (y_floor - 0.12 - (y_bank - 0.85)) / 5.5
        box(F, -1.05, 1.05, -3.35 - (s + 1) * 0.30, -3.35 - s * 0.30, y_skirt, ys, C_STONE_D, 'ashlar', tile=2.0, topcol=C_STONE_TOP)
    # 2. 남측(+v) 애련지 수면 속 팔각 장초석 2기 + 중간/북측 주초석
    for su in (-2.42, 2.42):
        oct_pier(F, su, 2.62, y_water - 1.25, y_floor - 0.14, r_bot=0.35, r_top=0.28, col=C_STONE)
        oct_pier(F, su, 0.0, y_bank - 0.15, y_floor - 0.14, r_bot=0.26, r_top=0.22, col=C_STONE_D)
        oct_pier(F, su, -2.42, y_bank - 0.15, y_floor - 0.14, r_bot=0.26, r_top=0.22, col=C_STONE_D)
    # 3. 사각 누마루 데크 + 계자난간 (동, 남, 서 3면; 북측 계단 개방)
    box(F, -2.85, 2.85, -2.85, 2.85, y_floor - 0.26, y_floor, C_WOOD_DARK, topreg='floorwood', topcol=C_WHITE, bottom=True)
    gyejanangan_seg(F, (-2.75, 2.75), (2.75, 2.75), y_floor, (0, 1), C_RAIL)
    gyejanangan_seg(F, (2.75, -2.75), (2.75, 2.75), y_floor, (1, 0), C_RAIL)
    gyejanangan_seg(F, (-2.75, 2.75), (-2.75, -2.75), y_floor, (-1, 0), C_RAIL)
    # 4. 8개 배흘림 원기둥 + 단청 창방/공포
    hc = 3.05
    yb0 = y_floor + hc
    yb1 = yb0 + 0.68
    for cu in (-2.42, 0.0, 2.42):
        for cv in (-2.42, 0.0, 2.42):
            if cu == 0.0 and cv == 0.0: continue
            turned_col(F, cu, cv, y_floor, yb0, r=0.17, col=C_COLUMN, n=10, base=True)
    band(F, [-2.52, 0.0, 2.52], [-2.52, 0.0, 2.52], yb0, yb0 + 0.32, 'band', out=0.10)
    band(F, [-2.58, 0.0, 2.58], [-2.58, 0.0, 2.58], yb0 + 0.32, yb1, 'gongpo', out=0.14)
    # 5. 사모지붕(모임지붕) + 절병통
    ye = yb1 - 0.14
    yr = ye + 3.45
    roof(F, 8.8, 8.8, ye, yr, 'pyramid', tint=C_GIWA, ridge=True, soffit_to=0.45, japsang=3, plain=False, lift=0.48)
    finial_jeolbyeongtong(F, 0.0, 0.0, yr + 0.65, sc=0.95)
    # 6. 야간 등불
    hanging_lantern(F, 0.0, 0.0, yb0 - 0.04, drop=0.48)
    glow_strip(F, -2.2, 2.2, 2.62, yb0 + 0.15)
    add_coll(F, -2.9, 2.9, -2.9, 2.9, yr + 1.0)
    FAR.append(('b', cx, y_bank, cz, 6.2, yr - y_bank + 1.0, 6.2, -a))
    return yr + 1.5


def jondeokjeong_pavilion(b):
    """존덕정: 한국 유일 육각 겹지붕 정자 (내부 6주 + 외부 12쌍주, 2단 육각 기단, 이중 육각 모임지붕, 절병통)."""
    pts = b['poly']
    cx = sum(p[0] for p in pts) / len(pts)
    cz = sum(p[1] for p in pts) / len(pts)
    F = Frame(cx, cz, 0.0)
    gmin, gmax = b['g0'], b['g1']
    y_skirt = min(gmin - 3.6, -11.5)
    y_t1 = gmax + 0.45
    y_t2 = gmax + 0.92
    y_floor = y_t2 + 0.40
    n = 6
    hex_pts = lambda r: [(r * math.cos(2 * math.pi * i / n + math.pi / 6), r * math.sin(2 * math.pi * i / n + math.pi / 6)) for i in range(n)]

    # 1. 2단 육각 장대석 기단 + 남측 진입 계단
    for r_tier, y_lo, y_hi in ((3.95, y_skirt, y_t1), (3.25, y_t1 - 0.05, y_t2)):
        hp = hex_pts(r_tier)
        for i in range(n):
            p0, p1 = hp[i], hp[(i + 1) % n]
            nm = ((p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2)
            L = math.hypot(p1[0] - p0[0], p1[1] - p0[1])
            ATL.poly([F.p(p0[0], y_lo, p0[1]), F.p(p1[0], y_lo, p1[1]), F.p(p1[0], y_hi - 0.14, p1[1]), F.p(p0[0], y_hi - 0.14, p0[1])],
                     C_STONE, quad_uv('ashlar', 0, L / 3.0), F.d(*nm))
            ATL.poly([F.p(p0[0] * 1.02, y_hi - 0.14, p0[1] * 1.02), F.p(p1[0] * 1.02, y_hi - 0.14, p1[1] * 1.02),
                      F.p(p1[0] * 1.02, y_hi, p1[1] * 1.02), F.p(p0[0] * 1.02, y_hi, p0[1] * 1.02)], C_STONE_TOP, quad_uv('ashlar', 0, L / 3.0), F.d(*nm))
        _wpoly(ATL, [F.p(p[0] * 1.02, y_hi, p[1] * 1.02) for p in hp], C_STONE_TOP, (0, 1, 0))
    # 남측 육각 변(v = 2.81..3.42)에 딱 맞춘 5단 돌계단
    for s in range(5):
        ys = y_floor - 0.06 - (s + 1) * (y_floor - gmax) / 5.4
        box(F, -0.82, 0.82, 2.75 + s * 0.34, 2.75 + (s + 1) * 0.34, y_skirt, ys, C_STONE_D, 'ashlar', tile=2.0, topcol=C_STONE_TOP)
    # 2. 육각 누마루 + 계자난간 (남측 1변 진입구 개방)
    dk = hex_pts(2.96)
    for i in range(n):
        p0, p1 = dk[i], dk[(i + 1) % n]
        nm = ((p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2)
        _wpoly(ATL, [F.p(p0[0], y_t2, p0[1]), F.p(p1[0], y_t2, p1[1]), F.p(p1[0], y_floor, p1[1]), F.p(p0[0], y_floor, p0[1])], C_WOOD_DARK, F.d(*nm))
        if nm[1] < 1.8:  # 남측 계단 방향 제외
            gyejanangan_seg(F, p0, p1, y_floor, nm, C_RAIL)
    ATL.poly([F.p(p[0], y_floor, p[1]) for p in dk], C_WHITE, [uvr('floorwood', p[0] / 3.0, (p[1] + 3.0) / 6.0) for p in dk], (0, 1, 0))
    # 3. 이중 동심 육각 열주 (내부 6주 + 외부 12쌍주) + 단청 창방/공포
    y_low0 = y_floor + 2.72
    y_low1 = y_low0 + 0.56
    y_up0 = y_floor + 4.25
    y_up1 = y_up0 + 0.60
    h_in = hex_pts(1.58)
    h_out = hex_pts(2.74)
    for pu, pv in h_in:
        turned_col(F, pu, pv, y_floor, y_up0, r=0.16, col=C_COLUMN, n=10, base=True)
    for i in range(n):
        pu, pv = h_out[i]
        # 존덕정 특유의 바깥 모서리 쌍기둥 (원기둥 + 보조 기둥)
        ang = 2 * math.pi * i / n + math.pi / 6
        tx, tz = -math.sin(ang), math.cos(ang)
        turned_col(F, pu - tx * 0.19, pv - tz * 0.19, y_floor, y_low0, r=0.11, col=C_COLUMN, n=8, base=True)
        turned_col(F, pu + tx * 0.19, pv + tz * 0.19, y_floor, y_low0, r=0.11, col=C_COLUMN, n=8, base=True)
    # 하부/상부 육각 단청 띠
    for r_b, yb_a, yb_b, reg in ((2.82, y_low0, y_low0 + 0.26, 'band'), (2.86, y_low0 + 0.26, y_low1, 'gongpo'),
                                 (1.66, y_up0 - 0.55, y_up0, 'wall'), (1.72, y_up0, y_up1, 'gongpo')):
        bp = hex_pts(r_b)
        for i in range(n):
            p0, p1 = bp[i], bp[(i + 1) % n]
            nm = ((p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2)
            ATL.poly([F.p(p0[0], yb_a, p0[1]), F.p(p1[0], yb_a, p1[1]), F.p(p1[0], yb_b, p1[1]), F.p(p0[0], yb_b, p0[1])],
                     C_WHITE, quad_uv(reg, 0, 1.0), F.d(*nm))

    # 4. 이중 육각 겹지붕 (하층 차양 육각 + 상층 우산 육각 모임지붕)
    def hex_roof_tier(r_eave, r_top, y_e, y_t, lift, japsang_n):
        er = hex_pts(r_eave)
        tr = hex_pts(r_top)
        ns = 4
        for i in range(n):
            a0, c0 = er[i], er[(i + 1) % n]
            ta, tc = tr[i], tr[(i + 1) % n]
            nm_out = ((a0[0] + c0[0]) / 2, (a0[1] + c0[1]) / 2)
            for j in range(ns):
                k0, k1 = j / ns, (j + 1) / ns
                def hp(e, t, k, is_corner):
                    y_val = y_e + (y_t - y_e) * g_prof(k) + (lift * (1 - k) ** 2.2 if is_corner else lift * 0.25 * (1 - k) ** 2.2)
                    return F.p(e[0] + (t[0] - e[0]) * k, y_val, e[1] + (t[1] - e[1]) * k)
                # 2등분 가로 분할로 처마 앙곡(안허리곡) 표현
                ma, mc = ((a0[0] + c0[0]) * 0.485, (a0[1] + c0[1]) * 0.485), ((ta[0] + tc[0]) * 0.5, (ta[1] + tc[1]) * 0.5)
                for eL, eR, tL, tR, cL, cR, u0, u1 in (
                    (a0, ma, ta, mc, True, False, 0.0, 1.1),
                    (ma, c0, mc, tc, False, True, 1.1, 2.2),
                ):
                    GIWA.poly([hp(eL, tL, k0, cL), hp(eR, tR, k0, cR), hp(eR, tR, k1, cR), hp(eL, tL, k1, cL)],
                              lin(C_GIWA), [(u0, k0 * 2.2), (u1, k0 * 2.2), (u1, k1 * 2.2), (u0, k1 * 2.2)], (nm_out[0] * 0.4, 1.0, nm_out[1] * 0.4))
            # 막새 + 서까래 밑면
            eA = F.p(a0[0], y_e + lift, a0[1]); eC = F.p(c0[0], y_e + lift, c0[1])
            eM = F.p((a0[0] + c0[0]) * 0.485, y_e + lift * 0.25, (a0[1] + c0[1]) * 0.485)
            inA = F.p(a0[0] * 0.72 + ta[0] * 0.28, y_e + (y_t - y_e) * 0.18 - 0.18, a0[1] * 0.72 + ta[1] * 0.28)
            inC = F.p(c0[0] * 0.72 + tc[0] * 0.28, y_e + (y_t - y_e) * 0.18 - 0.18, c0[1] * 0.72 + tc[1] * 0.28)
            inM = F.p(((a0[0] + c0[0]) * 0.485) * 0.72 + ((ta[0] + tc[0]) * 0.5) * 0.28,
                      y_e + (y_t - y_e) * 0.18 - 0.20,
                      ((a0[1] + c0[1]) * 0.485) * 0.72 + ((ta[1] + tc[1]) * 0.5) * 0.28)
            for pL, pR in ((eA, eM), (eM, eC)):
                ATL.poly([pL, pR, (pR[0], pR[1] - 0.22, pR[2]), (pL[0], pL[1] - 0.22, pL[2])], C_WHITE,
                         [uvr('tileend', 0, 1), uvr('tileend', 0.65, 1), uvr('tileend', 0.65, 0), uvr('tileend', 0, 0)], F.d(*nm_out))
            eAb = (eA[0], eA[1] - 0.22, eA[2])
            eMb = (eM[0], eM[1] - 0.22, eM[2])
            eCb = (eC[0], eC[1] - 0.22, eC[2])
            ATL.poly([eAb, eMb, inM, inA], C_WHITE, quad_uv('rafter', 0, 1.0), (0, -1, 0))
            ATL.poly([eMb, eCb, inC, inM], C_WHITE, quad_uv('rafter', 0, 1.0), (0, -1, 0))
            # 육각 추녀마루 (기와 곡면과 밀착) + 잡상
            rpath = [(a0[0] + (ta[0] - a0[0]) * (m / 4), y_e + (y_t - y_e) * g_prof(m / 4) + lift * (1 - m / 4) ** 2.2 - 0.04, a0[1] + (ta[1] - a0[1]) * (m / 4)) for m in range(5)]
            ridge_strip(F, rpath, 0.13, 0.21)
            for jm in range(japsang_n):
                kk = 0.16 + 0.16 * jm
                ju = a0[0] + (ta[0] - a0[0]) * kk
                jv = a0[1] + (ta[1] - a0[1]) * kk
                jy = y_e + (y_t - y_e) * g_prof(kk) + lift * (1 - kk) ** 2.2
                box(F, ju - 0.08, ju + 0.08, jv - 0.08, jv + 0.08, jy + 0.14, jy + 0.38, C_JAPSANG, top=False)

    hex_roof_tier(4.25, 1.72, y_low1 - 0.10, y_up0 - 0.10, 0.36, 0)
    y_peak = y_up1 + 2.55
    hex_roof_tier(3.35, 0.18, y_up1 - 0.08, y_peak, 0.42, 2)
    finial_jeolbyeongtong(F, 0.0, 0.0, y_peak - 0.02, sc=0.92)
    # 5. 야간 등불 (육각 내부 초롱등 + 상부 처마 안쪽 육각 등불)
    hanging_lantern(F, 0.0, 0.0, y_low0 + 0.10, drop=0.52)
    hanging_lantern(F, 0.0, 0.0, y_up0 - 0.10, drop=0.35)
    COLL.append({'pts': [[round(F.p(p[0], 0, p[1])[0], 2), round(F.p(p[0], 0, p[1])[2], 2)] for p in hex_pts(3.6)], 'h': round(y_peak + 1.0, 2)})
    FAR.append(('f', cx, gmin, cz, 3.6, 3.6, 0.4, 0.4, y_peak - gmin, 0.0))
    return y_peak + 1.2


def gwallamjeong_pavilion(b):
    """관람정: 한국 유일 부채꼴 정자. 실제 Overture 호 중심(203.85, 65.15)에 맞춘 곡선 기단, 반도지 수면 위 곡선 장초석 4기, 부채꼴 기와지붕."""
    # 실제 Overture 12정점 부채꼴(cf00aa0f)에서 맞춘 호 중심과 각도 범위
    cx_arc, cz_arc = 203.85, 65.15
    F = Frame(cx_arc, cz_arc, 0.0)
    R_in, R_out = 1.88, 3.86
    th0, th1 = 1.46, 2.96  # ~83.6 deg .. 169.6 deg (남 -> 서남서, 반도지 위로 돌출)
    y_bank = -12.80
    y_water = -13.30
    y_skirt = -18.50
    y_floor = -11.80
    N = 12
    pt_r = lambda r, th: (r * math.cos(th), r * math.sin(th))
    # 1. 북동 안쪽 곡선 호안 기단 (R=1.25..2.45) + 진입 돌계단
    for i in range(N):
        ta = th0 + (th1 - th0) * i / N
        tb = th0 + (th1 - th0) * (i + 1) / N
        tm = (ta + tb) / 2
        pi0, pi1 = pt_r(1.25, ta), pt_r(1.25, tb)
        po0, po1 = pt_r(2.45, ta), pt_r(2.45, tb)
        ATL.poly([F.p(pi0[0], y_skirt, pi0[1]), F.p(pi1[0], y_skirt, pi1[1]), F.p(pi1[0], y_bank, pi1[1]), F.p(pi0[0], y_bank, pi0[1])],
                 C_STONE, quad_uv('ashlar', 0, 0.4), F.d(-math.cos(tm), -math.sin(tm)))
        ATL.poly([F.p(po0[0], y_skirt, po0[1]), F.p(po1[0], y_skirt, po1[1]), F.p(po1[0], y_bank, po1[1]), F.p(po0[0], y_bank, po0[1])],
                 C_STONE_D, quad_uv('ashlar', 0, 0.5), F.d(math.cos(tm), math.sin(tm)))
        _wpoly(ATL, [F.p(pi0[0], y_bank, pi0[1]), F.p(pi1[0], y_bank, pi1[1]), F.p(po1[0], y_bank, po1[1]), F.p(po0[0], y_bank, po0[1])], C_STONE_TOP, (0, 1, 0))
    # 2. 외곽 호(반도지 수면 속) 팔각 장초석 4기 + 안쪽 호 받침 석주 3기
    th_out = [th0 + (th1 - th0) * (0.06 + 0.88 * i / 3) for i in range(4)]
    th_in = [th0 + (th1 - th0) * (0.08 + 0.84 * i / 2) for i in range(3)]
    for th in th_out:
        pu, pv = pt_r(3.68, th)
        oct_pier(F, pu, pv, y_skirt, y_floor - 0.14, r_bot=0.33, r_top=0.25, col=C_STONE)
    for th in th_in:
        pu, pv = pt_r(2.02, th)
        oct_pier(F, pu, pv, y_bank - 0.2, y_floor - 0.14, r_bot=0.25, r_top=0.20, col=C_STONE_D)
    # 3. 부채꼴 곡선 목재 마루 데크
    for i in range(N):
        ta = th0 + (th1 - th0) * i / N
        tb = th0 + (th1 - th0) * (i + 1) / N
        tm = (ta + tb) / 2
        pi0, pi1 = pt_r(R_in, ta), pt_r(R_in, tb)
        po0, po1 = pt_r(R_out, ta), pt_r(R_out, tb)
        ATL.poly([F.p(pi0[0], y_floor, pi0[1]), F.p(pi1[0], y_floor, pi1[1]), F.p(po1[0], y_floor, po1[1]), F.p(po0[0], y_floor, po0[1])],
                 C_WHITE, [uvr('floorwood', i / N * 2, 0), uvr('floorwood', (i + 1) / N * 2, 0), uvr('floorwood', (i + 1) / N * 2, 1), uvr('floorwood', i / N * 2, 1)], (0, 1, 0))
        _wpoly(ATL, [F.p(pi0[0], y_floor - 0.24, pi0[1]), F.p(po0[0], y_floor - 0.24, po0[1]), F.p(po1[0], y_floor - 0.24, po1[1]), F.p(pi1[0], y_floor - 0.24, pi1[1])], C_WOOD_DARK, (0, -1, 0))
        _wpoly(ATL, [F.p(po0[0], y_floor - 0.24, po0[1]), F.p(po1[0], y_floor - 0.24, po1[1]), F.p(po1[0], y_floor, po1[1]), F.p(po0[0], y_floor, po0[1])], C_WOOD_DARK, F.d(math.cos(tm), math.sin(tm)))
        _wpoly(ATL, [F.p(pi1[0], y_floor - 0.24, pi1[1]), F.p(pi0[0], y_floor - 0.24, pi0[1]), F.p(pi0[0], y_floor, pi0[1]), F.p(pi1[0], y_floor, pi1[1])], C_WOOD_DARK, F.d(-math.cos(tm), -math.sin(tm)))
    # 양 방사형 끝면 마루 마감 + 곡선 계자난간 (외곽 호 + 양 끝변)
    for idx_e, th in enumerate((th0, th1)):
        pi, po = pt_r(R_in, th), pt_r(R_out, th)
        sg = -1 if idx_e == 0 else 1
        nd = (-sg * math.sin(th), sg * math.cos(th))
        _wpoly(ATL, [F.p(pi[0], y_floor - 0.24, pi[1]), F.p(po[0], y_floor - 0.24, po[1]), F.p(po[0], y_floor, po[1]), F.p(pi[0], y_floor, pi[1])], C_WOOD_DARK, F.d(*nd))
        gyejanangan_seg(F, pt_r(R_in + 0.10, th), pt_r(R_out - 0.08, th), y_floor, nd, C_RAIL)
    for i in range(6):
        ta = th0 + (th1 - th0) * i / 6
        tb = th0 + (th1 - th0) * (i + 1) / 6
        tm = (ta + tb) / 2
        gyejanangan_seg(F, pt_r(R_out - 0.08, ta), pt_r(R_out - 0.08, tb), y_floor, (math.cos(tm), math.sin(tm)), C_RAIL)
    # 4. 곡선 배흘림 원기둥 (외곽 4주 + 안쪽 3주) + 곡선 단청 창방/공포대
    hc = 2.85
    yb0 = y_floor + hc
    yb1 = yb0 + 0.58
    for th in th_out:
        pu, pv = pt_r(3.68, th)
        turned_col(F, pu, pv, y_floor, yb0, r=0.145, col=C_COLUMN, n=10, base=True)
    for th in th_in:
        pu, pv = pt_r(2.02, th)
        turned_col(F, pu, pv, y_floor, yb0, r=0.145, col=C_COLUMN, n=10, base=True)
    for r_b, out_sg in ((3.76, 1), (1.94, -1)):
        for i in range(N):
            ta = th0 + (th1 - th0) * i / N
            tb = th0 + (th1 - th0) * (i + 1) / N
            tm = (ta + tb) / 2
            p0, p1 = pt_r(r_b, ta), pt_r(r_b, tb)
            ATL.poly([F.p(p0[0], yb0, p0[1]), F.p(p1[0], yb0, p1[1]), F.p(p1[0], yb0 + 0.26, p1[1]), F.p(p0[0], yb0 + 0.26, p0[1])],
                     C_WHITE, quad_uv('band', i / 4, (i + 1) / 4), F.d(out_sg * math.cos(tm), out_sg * math.sin(tm)))
            ATL.poly([F.p(p0[0], yb0 + 0.26, p0[1]), F.p(p1[0], yb0 + 0.26, p1[1]), F.p(p1[0], yb1, p1[1]), F.p(p0[0], yb1, p0[1])],
                     C_WHITE, quad_uv('gongpo', i / 4, (i + 1) / 4), F.d(out_sg * math.cos(tm), out_sg * math.sin(tm)))
    for idx_e, th in enumerate((th0, th1)):
        sg = -1 if idx_e == 0 else 1
        nd = (-sg * math.sin(th), sg * math.cos(th))
        p0, p1 = pt_r(1.94, th), pt_r(3.76, th)
        ATL.poly([F.p(p0[0], yb0, p0[1]), F.p(p1[0], yb0, p1[1]), F.p(p1[0], yb1, p1[1]), F.p(p0[0], yb1, p0[1])], C_WHITE, quad_uv('gongpo', 0, 1.0), F.d(*nd))
    # 5. 부채꼴 곡면 기와지붕 (방사형 골 기와 + 곡선 용마루 + 4 추녀마루 + 단청 서까래)
    Rr_in, Rr_mid, Rr_out = 1.02, 2.88, 4.78
    tr0, tr1 = th0 - 0.14, th1 + 0.14
    ye = yb1 - 0.10
    yr = ye + 1.82
    NA, NR = 14, 4

    def fan_pt(r_val, th_val, side_t):
        # side_t: 0(처마) -> 1(중앙 용마루), 양끝(s=+-1)에서 우아하게 치켜올림
        s = -1.0 + 2.0 * (th_val - tr0) / (tr1 - tr0)
        lift = 0.34 * (abs(s) ** 2.4) * ((1.0 - side_t) ** 1.8) + 0.16 * (abs(s) ** 2.2) * side_t
        y_val = ye + (yr - ye) * g_prof(side_t) + lift
        return F.p(r_val * math.cos(th_val), y_val, r_val * math.sin(th_val))

    for r_eave, out_sg in ((Rr_out, 1), (Rr_in, -1)):
        for j in range(NR):
            k0, k1 = j / NR, (j + 1) / NR
            ra = r_eave + (Rr_mid - r_eave) * k0
            rb = r_eave + (Rr_mid - r_eave) * k1
            for i in range(NA):
                ta = tr0 + (tr1 - tr0) * i / NA
                tb = tr0 + (tr1 - tr0) * (i + 1) / NA
                tm = (ta + tb) / 2
                qa, qb, qc, qd = fan_pt(ra, ta, k0), fan_pt(ra, tb, k0), fan_pt(rb, tb, k1), fan_pt(rb, ta, k1)
                u0, u1 = i * 0.42, (i + 1) * 0.42
                GIWA.poly([qa, qb, qc, qd], lin(C_GIWA), [(u0, k0 * 1.8), (u1, k0 * 1.8), (u1, k1 * 1.8), (u0, k1 * 1.8)],
                          (out_sg * math.cos(tm) * 0.35, 1.0, out_sg * math.sin(tm) * 0.35))
        # 처마 막새 + 서까래 밑면
        for i in range(NA):
            ta = tr0 + (tr1 - tr0) * i / NA
            tb = tr0 + (tr1 - tr0) * (i + 1) / NA
            tm = (ta + tb) / 2
            e0, e1 = fan_pt(r_eave, ta, 0.0), fan_pt(r_eave, tb, 0.0)
            in0, in1 = fan_pt(r_eave + (Rr_mid - r_eave) * 0.45, ta, 0.45), fan_pt(r_eave + (Rr_mid - r_eave) * 0.45, tb, 0.45)
            ATL.poly([e0, e1, (e1[0], e1[1] - 0.22, e1[2]), (e0[0], e0[1] - 0.22, e0[2])], C_WHITE,
                     [uvr('tileend', 0, 1), uvr('tileend', 0.35, 1), uvr('tileend', 0.35, 0), uvr('tileend', 0, 0)], F.d(out_sg * math.cos(tm), out_sg * math.sin(tm)))
            ATL.poly([(e0[0], e0[1] - 0.22, e0[2]), (e1[0], e1[1] - 0.22, e1[2]), (in1[0], in1[1] - 0.22, in1[2]), (in0[0], in0[1] - 0.22, in0[2])],
                     C_WHITE, quad_uv('rafter', 0, 0.35), (0, -1, 0))
    # 곡선 주 용마루 (R = Rr_mid)
    r_main = []
    for i in range(NA + 1):
        th = tr0 + (tr1 - tr0) * i / NA
        s = -1.0 + 2.0 * i / NA
        y_val = yr + 0.16 * (abs(s) ** 2.2)
        r_main.append((Rr_mid * math.cos(th), y_val, Rr_mid * math.sin(th)))
    ridge_strip(F, r_main, 0.16, 0.30)
    # 양끝 박공 합각벽 + 방사형 내림마루 4줄
    for idx_e, th in enumerate((tr0, tr1)):
        sg = -1 if idx_e == 0 else 1
        nd = (-sg * math.sin(th), sg * math.cos(th))
        p_in = fan_pt(Rr_in, th, 0.0)
        p_out = fan_pt(Rr_out, th, 0.0)
        p_top = fan_pt(Rr_mid, th, 1.0)
        ATL.poly([p_in, p_out, p_top], C_WHITE, [uvr('gable', 0, 0), uvr('gable', 1, 0), uvr('gable', 0.5, 1)], F.d(*nd))
        for r_eave in (Rr_in, Rr_out):
            path_e = []
            for j in range(4):
                k = j / 3
                rv = r_eave + (Rr_mid - r_eave) * k
                p = fan_pt(rv, th, k)
                path_e.append((p[0] - cx_arc, p[1], p[2] - cz_arc))
            ridge_strip(F, path_e, 0.12, 0.22)
    # 6. 야간 등불 2기
    for th in (th0 + (th1 - th0) * 0.30, th0 + (th1 - th0) * 0.70):
        lu, lv = pt_r(2.86, th)
        hanging_lantern(F, lu, lv, yb0 - 0.02, drop=0.45)
    # 충돌 및 원거리 실루엣
    cpts = [pt_r(R_out, th0 + (th1 - th0) * i / 4) for i in range(5)] + [pt_r(R_in, th1 - (th1 - th0) * i / 4) for i in range(5)]
    COLL.append({'pts': [[round(F.p(p[0], 0, p[1])[0], 2), round(F.p(p[0], 0, p[1])[2], 2)] for p in cpts], 'h': round(yr + 0.8, 2)})
    mc = pt_r(2.88, (th0 + th1) / 2)
    FAR.append(('b', cx_arc + mc[0], y_bank, cz_arc + mc[1], 4.5, yr - y_bank + 0.5, 2.8, -(th0 + th1) / 2))
    return yr + 0.8


def features(data):
    """제단(altar), 홍살문(hongsal), 후원 연못(pond, pond_bandoji) 등 건물 외 시설."""
    top = 0
    ga = max([f.get('g', 0) for f in data.get('features', []) if f['t'] == 'altar'] or [0])
    for f in data.get('features', []):
        if f['t'] == 'pond':
            top = max(top, huwon_pond(f))
            continue
        if f['t'] == 'pond_bandoji':
            top = max(top, huwon_bandoji(f))
            continue
        F = Frame(f['x'], f['z'], f['a'])
        g = ga if f['t'] == 'altar' else f.get('g', 0)
        if f['t'] == 'altar':
            hs, h = f['s'] / 2, f['h']
            box(F, -hs, hs, -hs, hs, g - 0.6, g + h, C_STONE, 'ashlar', tile=3.0, topcol=lin(0xb59b6a))
            for k in range(3):  # 사방 3단 돌계단 (폭 2.4 m)
                y1 = g + h * (k + 1) / 4
                o = hs + 0.35 * (3 - k)
                for su, sv in ((0, 1), (0, -1), (1, 0), (-1, 0)):
                    if sv: box(F, -1.2, 1.2, *sorted((sv * hs, sv * o)), g - 0.3, y1, C_STONE_D)
                    else: box(F, *sorted((su * hs, su * o)), -1.2, 1.2, g - 0.3, y1, C_STONE_D)
            add_coll(F, -hs, hs, -hs, hs, g + h)
            FAR.append(('b', f['x'], g, f['z'], f['s'], h, f['s'], -f['a']))
            top = max(top, g + h)
        elif f['t'] == 'mound':  # 왕릉 봉분: 잔디 반구 + 병풍석 띠 + 난간석 (위치, 크기 추정)
            R, Hm = f['r'], f['h']
            nseg, nring = 20, 5
            gr = lin(0x6f8a3c)
            ring = lambda k: [(R * math.cos(math.pi / 2 * k / nring) * math.cos(2 * math.pi * j / nseg), g + 1.0 + Hm * math.sin(math.pi / 2 * k / nring), R * math.cos(math.pi / 2 * k / nring) * math.sin(2 * math.pi * j / nseg)) for j in range(nseg)]
            rings = [ring(k) for k in range(nring + 1)]
            for k in range(nring):
                for j in range(nseg):
                    q = [rings[k][j], rings[k][(j + 1) % nseg], rings[k + 1][(j + 1) % nseg], rings[k + 1][j]]
                    q = [F.p(p[0], p[1], p[2]) for p in q]
                    mid = (sum(p[0] for p in q) / 4 - f['x'], 0.6, sum(p[2] for p in q) / 4 - f['z'])
                    ATL.poly(q, gr, None, mid, smooth=True)
            for j in range(nseg):  # 병풍석 (봉분 아래 1 m 돌 띠)
                a0, a1 = 2 * math.pi * j / nseg, 2 * math.pi * (j + 1) / nseg
                p0, p1 = (R * math.cos(a0), R * math.sin(a0)), (R * math.cos(a1), R * math.sin(a1))
                ATL.poly([F.p(p0[0], g - 0.6, p0[1]), F.p(p1[0], g - 0.6, p1[1]), F.p(p1[0], g + 1.0, p1[1]), F.p(p0[0], g + 1.0, p0[1])], C_STONE,
                         quad_uv('ashlar', 0, 2 * math.pi * R / nseg / 4.0), F.d(math.cos((a0 + a1) / 2), math.sin((a0 + a1) / 2)))
            for j in range(12):  # 난간석 기둥 (반지름 R + 2)
                a = 2 * math.pi * j / 12
                u, v = (R + 2) * math.cos(a), (R + 2) * math.sin(a)
                box(F, u - 0.15, u + 0.15, v - 0.15, v + 0.15, g - 0.3, g + 1.1, C_STONE_TOP)
            for sv in (1, -1):  # 문인석, 무인석 (앞쪽 좌우, 사각 기둥으로 단순화)
                for du in (5.0, 8.0):
                    box(F, -R - du - 0.35, -R - du + 0.35, sv * 4.5 - 0.3, sv * 4.5 + 0.3, g - 0.3, g + 2.4, C_STONE_D)
            add_coll(F, -R, R, -R, R, g + 1.0 + Hm * 0.7)
            FAR.append(('b', f['x'], g, f['z'], 2 * R, Hm + 1.0, 2 * R, -f['a']))
            top = max(top, g + 1 + Hm)
        elif f['t'] == 'hongsal':
            hw, H = f['w'] / 2, f['h']
            for su in (1, -1):
                column(F, su * hw, 0, g - 0.3, g + H, 0.17, C_COLUMN, n=8)
                box(F, su * hw - 0.3, su * hw + 0.3, -0.3, 0.3, g - 0.3, g + 0.35, C_BASE)  # 받침돌
                add_coll(F, su * hw - 0.2, su * hw + 0.2, -0.2, 0.2, g + H)
            yb = g + H - 1.55
            box(F, -hw - 0.35, hw + 0.35, -0.12, 0.12, yb, yb + 0.26, C_COLUMN)
            box(F, -hw, hw, -0.1, 0.1, yb + 0.95, yb + 1.12, C_COLUMN)
            n = 11
            for k in range(n):  # 붉은 살
                u = -hw + 0.3 + (2 * hw - 0.6) * k / (n - 1)
                box(F, u - 0.035, u + 0.035, -0.035, 0.035, yb + 0.26, yb + 1.45 + (0.12 if k % 2 == 0 else 0), C_COLUMN, top=False)
            # 가운데 태극 판 (빨강, 파랑 반원 대신 두 색 판)
            box(F, -0.3, 0, -0.13, 0.13, yb + 0.35, yb + 0.85, lin(0xb8302a))
            box(F, 0, 0.3, -0.13, 0.13, yb + 0.35, yb + 0.85, BLUE_V)
            top = max(top, g + H)
    return top


def walls(data):
    for wl in data['walls']:
        city = wl['cls'] == 'city_wall'
        H = 4.2 if city else (data.get('wallH') or 2.9)
        T = 1.1 if city else 0.6
        ST = 1.5 if city else min(0.9, H * 0.35)
        CW = T / 2 + (0.45 if city else 0.32)
        pts = simplify3(wl['pts'], 0.45)
        # 직선 구간 병합 (충돌용)
        seg_start = 0
        for i in range(len(pts) - 1):
            (x0, z0, g0), (x1, z1, g1) = pts[i], pts[i + 1]
            L = math.hypot(x1 - x0, z1 - z0)
            if L < 0.3: continue
            a = math.atan2(z1 - z0, x1 - x0)
            F = Frame((x0 + x1) / 2, (z0 + z1) / 2, a)
            hl = L / 2 + T * 0.25
            # 지형 따라 기울어진 벽: 양끝 높이 다름 → 사각형 4점 직접
            def wp(u, y_rel, v):
                g = g0 + (g1 - g0) * (u + hl) / (2 * hl)
                return F.p(u, g + y_rel, v)
            for sg in (1, -1):
                v = sg * T / 2
                ATL.poly([wp(-hl, -0.6, v), wp(hl, -0.6, v), wp(hl, ST, v), wp(-hl, ST, v)], C_STONE, quad_uv('ashlar', 0, 2 * hl / 4.0), F.d(0, sg))
                ATL.poly([wp(-hl, ST, v), wp(hl, ST, v), wp(hl, H - 0.45, v), wp(-hl, H - 0.45, v)], C_WALL_UP, quad_uv('plaster', 0, 2 * hl / 4.0), F.d(0, sg))
                # 기와 덮개
                q = [wp(-hl, H - 0.5, sg * CW), wp(hl, H - 0.5, sg * CW), wp(hl, H + 0.05, 0), wp(-hl, H + 0.05, 0)]
                GIWA.poly(q, lin(C_GIWA), [(0, 0), (L / 1.3, 0), (L / 1.3, 0.6), (0, 0.6)], (F.d(0, sg)[0] * 0.4, 1, F.d(0, sg)[2] * 0.4))
                tl = 2 * hl / 4.0
                ATL.poly([wp(-hl, H - 0.5, sg * CW), wp(hl, H - 0.5, sg * CW), wp(hl, H - 0.68, sg * CW), wp(-hl, H - 0.68, sg * CW)], C_WHITE, [uvr('tileend', 0, 1), uvr('tileend', tl, 1), uvr('tileend', tl, 0), uvr('tileend', 0, 0)], F.d(0, sg))
                ATL.poly([wp(-hl, H - 0.68, sg * CW), wp(hl, H - 0.68, sg * CW), wp(hl, H - 0.45, sg * T / 2), wp(-hl, H - 0.45, sg * T / 2)], lin(0x5a5e62), None, (0, -1, 0))
            ATL.poly([wp(-hl, H + 0.02, -0.2), wp(hl, H + 0.02, -0.2), wp(hl, H + 0.3, 0), wp(-hl, H + 0.3, 0)], C_RIDGE_W, None, F.d(0, -1))
            ATL.poly([wp(-hl, H + 0.02, 0.2), wp(hl, H + 0.02, 0.2), wp(hl, H + 0.3, 0), wp(-hl, H + 0.3, 0)], C_RIDGE_W, None, F.d(0, 1))
        # 충돌: 거의 곧은 구간끼리 묶음
        i0 = 0
        while i0 < len(pts) - 1:
            i1 = i0 + 1
            a0 = math.atan2(pts[i1][1] - pts[i0][1], pts[i1][0] - pts[i0][0])
            while i1 + 1 < len(pts):
                a1 = math.atan2(pts[i1 + 1][1] - pts[i1][1], pts[i1 + 1][0] - pts[i1][0])
                if abs((a1 - a0 + math.pi) % (2 * math.pi) - math.pi) > 0.12: break
                i1 += 1
            (x0, z0, _), (x1, z1, _) = pts[i0], pts[i1]
            L = math.hypot(x1 - x0, z1 - z0)
            if L > 0.5:
                F = Frame((x0 + x1) / 2, (z0 + z1) / 2, math.atan2(z1 - z0, x1 - x0))
                add_coll(F, -L / 2, L / 2, -T / 2, T / 2, max(p[2] for p in pts[i0:i1 + 1]) + H)
            i0 = i1


# ── Blender 조립, 내보내기 ─────────────────────────────────────────────────────
def to_b(p):
    return (p[0], -p[2], p[1])


def make_obj(name, acc, mat, smooth=False):
    if not acc.f: return None
    me = bpy.data.meshes.new(name)
    me.from_pydata([to_b(p) for p in acc.v], [], acc.f)
    me.update()
    col = me.color_attributes.new('Col', 'BYTE_COLOR', 'CORNER')
    uv = me.uv_layers.new(name='UVMap')
    loops_v = np.zeros(len(me.loops), np.int64)
    me.loops.foreach_get('vertex_index', loops_v)
    C = np.array(acc.c, np.float32)[loops_v]
    U = np.array(acc.uv, np.float32)[loops_v]
    col.data.foreach_set('color', C.ravel())
    uv.data.foreach_set('uv', U.ravel())
    me.polygons.foreach_set('use_smooth', [bool(smooth or q) for q in acc.sm])
    me.materials.append(mat)
    import bmesh
    bm = bmesh.new(); bm.from_mesh(me)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.002)
    bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    return ob


def material(name, img=None, rough=0.8, emissive=None, repeat=True):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    m.use_backface_culling = True
    nt = m.node_tree
    bsdf = nt.nodes['Principled BSDF']
    bsdf.inputs['Roughness'].default_value = rough
    bsdf.inputs['Metallic'].default_value = 0.0
    vc = nt.nodes.new('ShaderNodeVertexColor'); vc.layer_name = 'Col'
    if img is not None:
        tx = nt.nodes.new('ShaderNodeTexImage'); tx.image = img
        tx.extension = 'REPEAT' if repeat else 'EXTEND'
        mix = nt.nodes.new('ShaderNodeMix'); mix.data_type = 'RGBA'; mix.blend_type = 'MULTIPLY'
        mix.inputs['Factor'].default_value = 1.0
        nt.links.new(tx.outputs['Color'], mix.inputs[6])
        nt.links.new(vc.outputs['Color'], mix.inputs[7])
        nt.links.new(mix.outputs[2], bsdf.inputs['Base Color'])
    else:
        nt.links.new(vc.outputs['Color'], bsdf.inputs['Base Color'])
    if emissive:
        bsdf.inputs['Emission Color'].default_value = lin(emissive)
        bsdf.inputs['Emission Strength'].default_value = 1.0
    return m


SPECIAL_BUILDERS = {
    'buyongjeong': buyongjeong_pavilion,
    'eosumun': eosumun_gate,
    'aeryeonjeong': aeryeonjeong_pavilion,
    'jondeokjeong': jondeokjeong_pavilion,
    'gwallamjeong': gwallamjeong_pavilion,
}


def load_canonical_tex(name, fallback_fn):
    """공유 JPEG(tex/palace-*.jpg)를 그대로 읽어 MD5를 유지한다. 없을 때만 새로 생성."""
    p = os.path.join(OUT, 'tex', name + '.jpg')
    if os.path.exists(p):
        img = bpy.data.images.load(p, check_existing=True)
        img.name = name
        return img, True
    return save_png(name, fallback_fn()), False


def run(pid, atlas_img, giwa_img, use_auto_img=False):
    global ATL, GIWA, GLOW, COLL, FAR
    ATL, GIWA, GLOW, COLL, FAR = Acc(), Acc(), Acc(), [], []
    data = json.load(open(os.path.join(BUILD, pid + '.json')))
    top = 0
    for b in data['buildings']:
        try:
            k = b['kind']
            if k in SPECIAL_BUILDERS:
                top = max(top, SPECIAL_BUILDERS[k](b))
                continue
            if k == 'hex':
                top = max(top, hex_pavilion(b))
                continue
            rects = b['rects']
            if k == 'raised':
                rects = [max(rects, key=lambda r: r['w'] * r['d'])]
            for r in rects:
                top = max(top, minga(b, r) if b.get('folk') else building(b, r, len(rects)))
        except Exception as ex:  # 한 동 실패가 전체를 막지 않게
            print('skip', b['name'], ex)
    walls(data)
    top = max(top, features(data))
    for ob in list(bpy.context.scene.objects): bpy.data.objects.remove(ob)
    mA = material('Palace_Atlas', atlas_img, 0.78, repeat=True)
    mG = material('Palace_Giwa', giwa_img, 0.72)
    mE = material('Night_Emissive', None, 0.4, emissive=C_GLOW)
    obs = [make_obj('palace_atlas', ATL, mA), make_obj('palace_giwa', GIWA, mG, smooth=True), make_obj('palace_glow', GLOW, mE)]
    out = os.path.join(OUT, f'palace-{pid}.glb')
    bpy.ops.object.select_all(action='DESELECT')
    for ob in obs:
        if ob: ob.select_set(True)
    props = bpy.ops.export_scene.gltf.get_rna_type().properties
    ex_kw = dict(
        filepath=out, export_format='GLB', use_selection=True, export_yup=True, export_apply=True,
        export_normals=True, export_texcoords=True, export_materials='EXPORT',
    )
    if use_auto_img:
        ex_kw['export_image_format'] = 'AUTO'
    else:
        ex_kw['export_image_format'] = 'JPEG'
        if 'export_jpeg_quality' in props:
            ex_kw['export_jpeg_quality'] = 86
        if 'export_image_quality' in props:
            ex_kw['export_image_quality'] = 86
    if 'export_vertex_color' in props:
        ex_kw['export_vertex_color'] = 'ACTIVE'
        if 'export_all_vertex_colors' in props:
            ex_kw['export_all_vertex_colors'] = False
    elif 'export_colors' in props:
        ex_kw['export_colors'] = True
    bpy.ops.export_scene.gltf(**ex_kw)
    tri = sum(len(a.f) for a in (ATL, GIWA, GLOW))
    meta = {'id': pid, 'coll': COLL, 'far': FAR, 'top': round(top, 2), 'faces': tri, 'verts': len(ATL.v) + len(GIWA.v) + len(GLOW.v)}
    json.dump(meta, open(os.path.join(BUILD, pid + '.meta.json'), 'w'))
    print(pid, 'faces', tri, 'verts', meta['verts'], 'coll', len(COLL), 'far', len(FAR), '->', out)


if __name__ == '__main__':
    argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
    ids = argv or [f[:-5] for f in sorted(os.listdir(BUILD)) if f.endswith('.json') and not f.endswith('.meta.json')]
    os.makedirs(OUT, exist_ok=True)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    atlas, auto_a = load_canonical_tex('palace-atlas', make_atlas)
    giwa, auto_g = load_canonical_tex('palace-giwa', make_giwa)
    for pid in ids:
        run(pid, atlas, giwa, use_auto_img=(auto_a and auto_g))
