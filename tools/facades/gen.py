#!/usr/bin/env python3
"""관악 RPG 건물 외벽 텍스처 생성기 (외벽 텍스처 스레드, 2026-11-29)

한 장 = 가로 12m(창 칸 2개, 칸 6m) x 세로 2개 층(층고 3.8m = 7.6m), 위가 위층.
모든 요소는 주기 경계(가로, 세로 모두 이음매 없음)로 그린다: 노이즈는 FFT 주기 노이즈, 블러도 FFT(wrap).
출력: <key>.jpg(알베도: AO, 빗물 자국, 얼룩을 구움), <key>_n.jpg(노멀맵, OpenGL 방식 +Y 위), 창 사각형 목록.
사진 기반(70, 84)은 CC0 사진에서 정면 패치를 잘라 조명을 평탄화하고 줄눈 단위로 반복시킨다.
사용: python3 gen.py OUTDIR [PHOTODIR]
"""
import sys, json, math
import numpy as np
from PIL import Image, ImageFilter

OUT = sys.argv[1] if len(sys.argv) > 1 else "out"
PHOTO = sys.argv[2] if len(sys.argv) > 2 else "."
TW_M, FL_M = 12.0, 3.8
RNG = np.random.default_rng(20261129)


def hexrgb(h):
    h = h.lstrip("#")
    return np.array([int(h[i:i + 2], 16) / 255.0 for i in (0, 2, 4)])


class Tile:
    def __init__(self, W, floors=2):
        self.W = W
        self.s = W / TW_M  # px per m
        self.H = int(round(FL_M * floors * self.s))
        self.floors = floors
        self.alb = np.zeros((self.H, self.W, 3))
        self.hgt = np.zeros((self.H, self.W))
        self.wins = []  # (x0,y0,x1,y1) fractions
        self.glassmask = np.zeros((self.H, self.W))
        self.sills = []  # (x0,x1,y) px for rain streaks
        yy, xx = np.mgrid[0:self.H, 0:self.W]
        self.yy, self.xx = yy, xx

    # 좌표: x m(왼→오), y m(위→아래, 타일 위 = 0)
    def px(self, v):
        return int(round(v * self.s))

    def noise(self, scale_m, octaves=4, aniso=(1.0, 1.0)):
        """주기 노이즈(평균0, 표준편차1). scale_m = 가장 큰 무늬 크기(m)."""
        H, W = self.H, self.W
        fy = np.fft.fftfreq(H)[:, None] * H / (H / self.s) * aniso[1]
        fx = np.fft.fftfreq(W)[None, :] * W / (W / self.s) * aniso[0]
        f = np.sqrt(fx * fx + fy * fy) + 1e-6  # cycles per m
        f0 = 1.0 / scale_m
        amp = np.where(f < f0 * 0.5, 0, 1.0 / (f ** 1.2))
        amp[f > f0 * (2 ** octaves)] = 0
        ph = RNG.uniform(0, 2 * np.pi, (H, W))
        n = np.real(np.fft.ifft2(amp * np.exp(1j * ph)))
        n -= n.mean()
        return n / (n.std() + 1e-9)

    def blur(self, a, sigma_px):
        H, W = a.shape[:2]
        fy = np.fft.fftfreq(H)[:, None]
        fx = np.fft.fftfreq(W)[None, :]
        g = np.exp(-2 * (np.pi ** 2) * (sigma_px ** 2) * (fx * fx + fy * fy))
        if a.ndim == 2:
            return np.real(np.fft.ifft2(np.fft.fft2(a) * g))
        return np.stack([np.real(np.fft.ifft2(np.fft.fft2(a[..., c]) * g)) for c in range(a.shape[2])], -1)

    def rect(self, x0, y0, x1, y1):
        """m 단위 사각형 → 주기 마스크(가로, 세로 wrap)."""
        X0, X1, Y0, Y1 = self.px(x0), self.px(x1), self.px(y0), self.px(y1)
        m = np.zeros((self.H, self.W), bool)
        xs = np.arange(X0, X1) % self.W
        ys = np.arange(Y0, Y1) % self.H
        m[np.ix_(ys, xs)] = True
        return m

    def fill(self, mask, col, h=None, var=0.0, nz=None):
        col = hexrgb(col) if isinstance(col, str) else np.asarray(col)
        c = np.broadcast_to(col, self.alb.shape).copy()
        if var and nz is not None:
            c = c * (1 + var * nz[..., None])
        self.alb[mask] = c[mask]
        if h is not None:
            self.hgt[mask] = h

    def glass(self, x0, y0, x1, y1, frame="#7c8186", fw=0.06, mullions=(), transoms=(), tint=("#58707f", "#26343f"), h=-0.12, sill=True):
        m = self.rect(x0, y0, x1, y1)
        self.fill(m, frame, h + 0.04)
        gx0, gy0, gx1, gy1 = x0 + fw, y0 + fw, x1 - fw, y1 - fw
        gm = self.rect(gx0, gy0, gx1, gy1)
        # 유리: 위 밝고 아래 어두운 하늘 반사 + 사선 하이라이트
        t = ((self.yy - self.px(gy0)) % self.H) / max(1, self.px(gy1) - self.px(gy0))
        t = np.clip(t, 0, 1)[..., None]
        a, b = hexrgb(tint[0]), hexrgb(tint[1])
        c = a * (1 - t) + b * t
        diag = ((self.xx + self.yy * 0.6) / (self.s * 1.7)) % 1.0
        c = c + (np.abs(diag - 0.5) < 0.08)[..., None] * 0.05
        self.alb[gm] = c[gm]
        self.hgt[gm] = h
        self.glassmask[gm] = 1
        for mx in mullions:
            mm = self.rect(mx - fw / 2, gy0, mx + fw / 2, gy1)
            self.fill(mm, frame, h + 0.03)
        for ty in transoms:
            mm = self.rect(gx0, ty - fw / 2, gx1, ty + fw / 2)
            self.fill(mm, frame, h + 0.03)
        self.wins.append([round(x0 / TW_M, 4), round(y0 / (FL_M * self.floors), 4), round(x1 / TW_M, 4), round(y1 / (FL_M * self.floors), 4)])
        if sill:
            self.sills.append((self.px(x0), self.px(x1), self.px(y1)))

    def finish(self, key, ao=0.55, streak=0.18, grime=0.08, normal_size=None, q=78, grime_col=(0.25, 0.23, 0.2), extra_lin=None):
        H, W = self.H, self.W
        h = self.hgt
        # AO: 주변보다 낮은 곳(창 안, 줄눈, 핀 사이)을 어둡게
        hb = self.blur(h, self.s * 0.35)
        cav = np.clip(hb - h, 0, None)
        aoF = 1 - np.clip(cav * ao * 4.0, 0, 0.55)
        # 위가 튀어나온 곳 바로 아래 그늘(처마, 슬래브 아래)
        dh = np.roll(h, 2, 0) - h
        shade = self.blur(np.clip(dh, 0, None), self.s * 0.12)
        aoF *= 1 - np.clip(shade * 2.2, 0, 0.35)
        alb = self.alb * aoF[..., None]
        # 빗물 자국: 창턱 양 끝에서 아래로 흐르는 세로 줄
        st = np.zeros((H, W))
        for (x0, x1, y) in self.sills:
            for xc in (x0, x1, (x0 + x1) // 2) if streak > 0 else ():
                L = int(self.s * RNG.uniform(1.0, 2.6))
                wpx = max(2, int(self.s * RNG.uniform(0.12, 0.35)))
                for k in range(L):
                    yy = (y + k) % H
                    a = (1 - k / L) ** 1.5
                    xs = np.arange(xc - wpx, xc + wpx) % W
                    st[yy, xs] = np.maximum(st[yy, xs], a)
        vn = self.noise(0.4, 3, aniso=(1.0, 0.15))
        st = self.blur(st, self.s * 0.06) * np.clip(0.6 + 0.4 * vn, 0, 1)
        st *= (1 - self.glassmask)
        # 넓은 얼룩(약하게) + 고운 입자
        gn = self.noise(3.0, 4)
        fn = self.noise(0.08, 2)
        gc = np.array(grime_col)
        k = np.clip(streak * st + grime * np.clip(gn, 0, None) * 0.5, 0, 0.6)[..., None]
        alb = alb * (1 - k) + gc * k * alb * 1.6 * 0.5 + alb * 0.0
        alb *= (1 + 0.025 * fn * (1 - self.glassmask))[..., None]
        if extra_lin is not None:
            alb = extra_lin(alb)
        img = Image.fromarray((np.clip(alb, 0, 1) * 255).astype(np.uint8))
        img.save(f"{OUT}/{key}.jpg", quality=q, optimize=True, progressive=True)
        # 노멀맵
        nsz = normal_size or (W // 2)
        hs = h + 0.004 * fn  # 표면 미세 요철
        gy, gx = np.gradient(hs * self.s)  # m/px*px/m → 무차원
        strength = 1.0
        nx, ny, nz = -gx * strength, gy * strength, np.ones_like(h)
        L = np.sqrt(nx * nx + ny * ny + nz * nz)
        nrm = np.stack([nx / L, ny / L, nz / L], -1) * 0.5 + 0.5
        nimg = Image.fromarray((nrm * 255).astype(np.uint8))
        nimg = nimg.resize((nsz, int(round(nsz * H / W))), Image.LANCZOS)
        nimg.save(f"{OUT}/{key}_n.jpg", quality=82, optimize=True)
        return self.wins


# ───────────── 재질 바탕 ─────────────
def concrete(t, col, var=0.06, ties=True, panel=(1.8, 0.9), tone=0.04):
    n = t.noise(1.5, 5)
    m = np.ones((t.H, t.W), bool)
    t.fill(m, col, 0.0, var, n)
    if ties:  # 거푸집 판 줄눈 + 폼타이 구멍
        pw, ph = panel
        for i in range(int(TW_M / pw)):
            x = i * pw
            t.fill(t.rect(x, 0, x + 0.012, FL_M * t.floors), np.clip(hexrgb(col) * 0.9, 0, 1), -0.004)
        for j in range(int(FL_M * t.floors / ph)):
            y = j * ph
            t.fill(t.rect(0, y, TW_M, y + 0.012), np.clip(hexrgb(col) * 0.92, 0, 1), -0.004)
            for i in range(int(TW_M / pw)):
                for fx in (0.3, pw - 0.3):
                    x = i * pw + fx
                    t.fill(t.rect(x - 0.02, y + ph / 2 - 0.02, x + 0.02, y + ph / 2 + 0.02), np.clip(hexrgb(col) * 0.7, 0, 1), -0.01)
    # 판마다 미세한 색 차
    pw, ph = panel
    for i in range(int(TW_M / pw)):
        for j in range(int(FL_M * t.floors / ph)):
            mm = t.rect(i * pw, j * ph, (i + 1) * pw, (j + 1) * ph)
            t.alb[mm] *= 1 + RNG.uniform(-tone, tone)


def brick(t, col, var=0.08, bw=0.23, bh=0.075, mortar="#b9b2a6", jw=0.012, hue_jit=0.05):
    n = t.noise(2.0, 4)
    base = hexrgb(col)
    t.fill(np.ones((t.H, t.W), bool), mortar, -0.01)
    rows = int(round(FL_M * t.floors / bh))
    bh = FL_M * t.floors / rows
    cols = int(round(TW_M / bw))
    bw = TW_M / cols
    for r in range(rows):
        off = (r % 2) * bw / 2
        for c in range(cols + 1):
            x0 = c * bw + off
            k = base * (1 + RNG.normal(0, var)) + RNG.normal(0, hue_jit * 0.3, 3)
            m = t.rect(x0 + jw / 2, r * bh + jw / 2, x0 + bw - jw / 2, (r + 1) * bh - jw / 2)
            t.alb[m] = np.clip(k, 0, 1)
            t.hgt[m] = 0.0
    t.alb *= (1 + 0.05 * n)[..., None]


def stone_panels(t, col, pw, ph, var=0.05, joint=0.008, stagger=False, speck=0.04):
    n = t.noise(0.6, 4)
    sp = t.noise(0.03, 1)
    t.fill(np.ones((t.H, t.W), bool), np.clip(hexrgb(col) * 0.72, 0, 1), -0.006)
    rows = int(round(FL_M * t.floors / ph)); ph = FL_M * t.floors / rows
    cols = int(round(TW_M / pw)); pw = TW_M / cols
    for r in range(rows):
        off = (r % 2) * pw / 2 if stagger else 0
        for c in range(cols + 1):
            m = t.rect(c * pw + off + joint / 2, r * ph + joint / 2, (c + 1) * pw + off - joint / 2, (r + 1) * ph - joint / 2)
            k = hexrgb(col) * (1 + RNG.uniform(-var, var))
            t.alb[m] = k
            t.hgt[m] = 0.0
    t.alb *= (1 + 0.03 * n + speck * sp)[..., None]


# ───────────── 건물별 ─────────────
FAC = {}


def reg(key, **meta):
    def d(fn):
        FAC[key] = (fn, meta)
        return fn
    return d


@reg("60", W=1024, wall="#bfc1c1", roof="flat", glass=False, floors=5, status="확인",
     note="흰 노출콘크리트 격자 차양: 층마다 두꺼운 슬래브 띠 + 1.5m 간격 세로 핀, 칸 안은 그늘진 짙은 유리. 1층은 들인 유리벽+검은 화강석 기둥(건물 스레드 recess). 측면 끝벽은 적갈색 벽돌.",
     src=["https://commons.wikimedia.org/wiki/File:The_61st_Seoul_National_University_student_council_%22Neil%22_is_conducting_a_press_conference_against_the_appointment_of_Cho_Kuk,_the_nominee_for_justice_minister_(1).jpg",
          "참고만: 서울대 홍보팀 'SNU History in Photos 2018' 2015 항공사진(재사용 불가, 형태, 색 판독에만 사용)"],
     license="절차 생성(사진 픽셀 미사용). 참고 사진: 고려, CC BY 4.0")
def f60(t):
    concrete(t, "#c4c6c5", var=0.05, panel=(1.5, 0.95), ties=False)
    for f in range(2):
        y0 = f * FL_M
        for i in range(8):
            x = i * 1.5
            # 칸 안쪽(들어간 벽) + 창
            t.fill(t.rect(x + 0.14, y0 + 0.5, x + 1.36, y0 + FL_M), "#9a9d9e", -0.55)
            t.glass(x + 0.24, y0 + 0.95, x + 1.26, y0 + FL_M - 0.25, frame="#5d6266", fw=0.05, mullions=(x + 0.75,), tint=("#5a6a76", "#222c35"), h=-0.62)
            # 세로 핀
            t.fill(t.rect(x - 0.14, y0 + 0.5, x + 0.14, y0 + FL_M), "#cfd1d0", 0.05)
        # 층 슬래브 띠(앞으로 나옴)
        t.fill(t.rect(0, y0, TW_M, y0 + 0.5), "#d3d5d4", 0.12)
        t.fill(t.rect(0, y0 + 0.46, TW_M, y0 + 0.5), "#a9acac", 0.08)


@reg("62", W=1024, wall="#b7b2a7", roof="flat", glass=False, floors=None, status="확인",
     note="회베이지 노출콘크리트, 층마다 굵은 수평 띠(스팬드럴)와 1.5m 간격 기둥 사이의 네모 창. 1층은 깊은 열주 회랑(건물 스레드 recess). 층수는 사진상 지상 5~6층으로 보이나 OSM 8층 유지(미확정).",
     src=["https://commons.wikimedia.org/wiki/File:SNU_library_night.jpg",
          "참고만: 서울대 홍보팀 'SNU History in Photos 2018' 2015 항공사진(재사용 불가, 형태, 색 판독에만 사용)"],
     license="절차 생성(사진 픽셀 미사용). 참고 사진: JeongAhn, Public domain")
def f62(t):
    concrete(t, "#b9b4a8", var=0.07, panel=(1.5, 0.95))
    for f in range(2):
        y0 = f * FL_M
        for i in range(8):
            x = i * 1.5
            t.fill(t.rect(x + 0.2, y0 + 1.05, x + 1.3, y0 + FL_M - 0.05), "#8d8a82", -0.3)
            t.glass(x + 0.28, y0 + 1.15, x + 1.22, y0 + FL_M - 0.15, frame="#6b6b66", fw=0.05, transoms=(y0 + 1.75,), tint=("#6b7a82", "#2b3439"), h=-0.36)
        t.fill(t.rect(0, y0, TW_M, y0 + 1.05), "#c2bdb1", 0.06)
        t.fill(t.rect(0, y0 + 1.0, TW_M, y0 + 1.05), "#9b978d", 0.03)


@reg("62-1", W=1024, wall="#b5a684", roof="flat", glass=False, floors=8, status="확인",
     note="샴페인색 아노다이징 패널(16도 기울인 사다리꼴 모듈) + 스틸 커튼월, 좁고 긴 세로 창이 칸마다 엇갈림. 지상 8층, 아래 2층은 들인 유리층, 어두운 석재.",
     src=["https://commons.wikimedia.org/wiki/File:%EA%B0%80%EC%9D%84%EC%9D%98_%EA%B4%80%EC%A0%95%EB%8F%84%EC%84%9C%EA%B4%80.jpeg",
          "https://commons.wikimedia.org/wiki/File:SNU_library_with_Snow.jpg",
          "https://newsroom.posco.com/kr/ (포스코 뉴스룸 '스틸로 만들어낸 반짝이는 도서관, 서울대학교 관정도서관': 이노빌트 스틸커튼월+아노다이징 패널, 16도, 사다리꼴 모듈, 지상 8층)"],
     license="절차 생성(사진 픽셀 미사용). 참고 사진: Tchaikovsky3719, CC BY-SA 4.0")
def f621(t):
    n = t.noise(1.0, 4)
    t.fill(np.ones((t.H, t.W), bool), "#b6a785", 0.0, 0.04, n)
    pw = 1.5
    for i in range(8):
        x = i * pw
        # 패널 기울기(16도): 가로로 높이 경사 → 노멀맵에 면 분할, 밝기 차
        xs = (t.xx - t.px(x)) % t.W
        inside = xs < t.px(pw)
        ramp = np.where(inside, xs / t.px(pw), 0)
        sgn = 1 if i % 2 == 0 else -1
        t.hgt[inside] += (0.18 * (ramp if sgn > 0 else 1 - ramp))[inside]
        t.alb[inside] *= (0.93 + 0.12 * (ramp if sgn > 0 else 1 - ramp))[inside][:, None]
        t.fill(t.rect(x, 0, x + 0.02, FL_M * 2), "#6e624c", -0.02)
        off = (i % 2) * FL_M / 2 + (i % 3) * 0.15
        for k in range(-1, 2):
            y = off + k * FL_M + 0.55
            wx = x + 0.45 + (i % 3) * 0.05
            t.glass(wx, y, wx + 0.55, y + 2.55, frame="#8a7c60", fw=0.04, tint=("#a2b4c2", "#5a6e7e"), h=-0.25, sill=k == 0)
            t.fill(t.rect(wx + 0.55, y, wx + 0.72, y + 2.55), "#7d6d50", -0.2)
    for f in range(2):
        t.fill(t.rect(0, f * FL_M, TW_M, f * FL_M + 0.02), "#8f8366", -0.01)
    t.wins = [w for w in t.wins if 0 <= w[1] < 1]


@reg("103", W=512, wall="#8e908f", roof="hip", glass=False, floors=None, status="확인",
     note="회색 노출콘크리트, 위층은 가로로 긴 띠창(1m 멀리언, 아래 흰 스팬드럴 패널), 전통 기와 모임지붕(우진각) 형태, 아래는 회색 석재 기단.",
     src=["https://commons.wikimedia.org/wiki/File:Kyujanggak_Institute_for_Korean_Studies_2019.jpg"],
     license="절차 생성(사진 픽셀 미사용). 참고 사진: Ismoon, CC BY-SA 4.0")
def f103(t):
    concrete(t, "#8f9190", var=0.06, panel=(1.2, 0.95))
    for f in range(2):
        y0 = f * FL_M
        t.fill(t.rect(0, y0 + 0.7, TW_M, y0 + 1.15), "#d7dad9", -0.02)
        t.glass(0.0, y0 + 1.15, TW_M, y0 + 2.95, frame="#4f5355", fw=0.05,
                mullions=[0.5 + i for i in range(12)], transoms=(y0 + 1.75,), tint=("#7f8d95", "#2f383d"), h=-0.15)
        t.fill(t.rect(0, y0 + 2.95, TW_M, y0 + 3.05), "#6f7271", 0.02)
    t.wins = [[0, w[1], 1, w[3]] for w in t.wins]


@reg("54", W=512, wall="#5e5044", roof="flat", glass=False, floors=None, status="확인",
     note="진갈색 벽돌, 3m 간격 작은 세로 창(0.9x1.6m) 회색 창틀, 맨 위층 적갈색 세로 루버(건물 스레드 louver).",
     src=["https://commons.wikimedia.org/wiki/File:College_of_Music,_Seoul_National_University.jpeg"],
     license="절차 생성(사진 픽셀 미사용). 참고 사진: Maru4u, CC BY-SA 4.0")
def f54(t):
    brick(t, "#5f5146", var=0.1, mortar="#8b8378")
    for f in range(2):
        for i in range(4):
            x = i * 3 + 1.05
            y = f * FL_M + 1.05
            t.fill(t.rect(x - 0.1, y - 0.1, x + 1.0, y + 1.75), "#9aa3a6", 0.02)
            t.glass(x, y, x + 0.9, y + 1.6, frame="#9aa3a6", fw=0.05, transoms=(y + 0.6,), tint=("#6f8a90", "#33454c"), h=-0.12)
            t.fill(t.rect(x - 0.15, y + 1.6, x + 1.05, y + 1.72), "#b7b0a2", 0.04)


@reg("gwanaksa", W=512, wall="#bf9f82", roof="flat", glass=False, floors=None, status="확인",
     note="관악사(2010년 리모델링 단지) 황갈색 벽돌 + 흰 창틀 작은 창(1.2x1.3m, 2단 미닫이+아래 환기창), 일부 칸 사이 갈색 패널. 사진으로 900, 901, 905동 확인. 층수: 사진상 901은 9층 안팎(미확정이라 floors 생략).",
     src=["https://commons.wikimedia.org/wiki/File:%EA%B4%80%EC%95%85%EC%82%AC_%EC%A0%84%EA%B2%BD.jpg",
          "https://commons.wikimedia.org/wiki/File:Newgwanaskacomplete.JPG"],
     license="절차 생성(사진 픽셀 미사용). 참고 사진: Snudormcomp, CC BY-SA 3.0 / Public domain")
def fgw(t):
    brick(t, "#c4aa8f", var=0.05, mortar="#d6cbbb", hue_jit=0.015)
    for f in range(2):
        for i in range(4):
            x = i * 3 + 0.9
            y = f * FL_M + 1.0
            t.glass(x, y, x + 1.2, y + 1.3, frame="#f1f1ec", fw=0.07, mullions=(x + 0.6,), transoms=(y + 0.95,), tint=("#9fb8b8", "#4b6466"), h=-0.1)
            t.fill(t.rect(x - 0.05, y + 1.3, x + 1.25, y + 1.38), "#e6e3dc", 0.03)
        # 칸 사이 갈색 패널(한 칸 걸러)
        x = 1 * 3 + 2.25
        t.fill(t.rect(x, f * FL_M + 1.0, x + 0.6, f * FL_M + 2.3), "#8a5a44", 0.01)


@reg("151", W=512, wall="#cdd3cf", roof="flat", glass=True, floors=3, status="확인",
     note="렘 콜하스(OMA) 설계, 반투명 U자형 채널 유리(LINIT P26/60/7) 외피 뒤로 철골 트러스가 비친다. 지상 3층(+지하 3층), 높이 17.5m, 중앙 코어 위에 떠 있는 상자.",
     src=["https://www.lamberts.info/en/project/national-university-museum-of-art",
          "https://en.wikipedia.org/wiki/Seoul_National_University_Museum_of_Art"],
     license="절차 생성(문헌 기반, 사진 미사용)")
def f151(t):
    n = t.noise(2.0, 3)
    t.fill(np.ones((t.H, t.W), bool), "#cdd4d0", 0.0, 0.03, n)
    cw = 0.262
    k = int(round(TW_M / cw)); cw = TW_M / k
    for i in range(k):
        x = i * cw
        xs = ((t.xx - t.px(x)) % t.W) / t.px(cw)
        inside = xs < 1
        prof = np.sin(np.clip(xs, 0, 1) * np.pi)
        t.hgt[inside] = (0.03 * prof)[inside]
        t.alb[inside] *= (0.9 + 0.12 * prof)[inside][:, None]
        t.fill(t.rect(x, 0, x + 0.012, FL_M * 2), "#9fa8a5", -0.01)
    # 뒤에 비치는 철골 트러스(사선) — 흐릿한 짙은 띠
    tr = np.zeros((t.H, t.W))
    for d in (1, -1):
        u = (t.xx + d * t.yy * (TW_M / (FL_M * 2))) % (t.W / 2)
        tr = np.maximum(tr, (np.abs(u - t.W / 4) < t.s * 0.18).astype(float))
    for y in (0.0, FL_M):
        tr[t.rect(0, y, TW_M, y + 0.35)] = 1
    tr = t.blur(tr, t.s * 0.12)
    t.alb *= (1 - 0.16 * tr)[..., None]
    t.glassmask[:] = 1


def photo_tile(t, path, box, ncols, nrows, flat_sigma=60):
    """사진에서 정면 패치(box: 줄눈에서 줄눈까지 ncols x nrows 판)를 잘라 조명 평탄화 후 타일을 채운다."""
    im = Image.open(path).convert("RGB").crop(box)
    a = np.asarray(im).astype(float) / 255
    # 조명 평탄화: 큰 블러로 나누고 평균 밝기 복원
    low = np.asarray(Image.fromarray((a * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(flat_sigma))).astype(float) / 255
    a = a / np.clip(low, 0.05, None) * low.mean((0, 1))
    pw_m = None
    return np.clip(a, 0, 1)


def grain(t, path, box, patch_w_m, amt):
    """사진 패치의 고운 결(고역 통과)만 뽑아 절차 판 위에 곱한다(줄눈, 얼룩 위치는 절차 기준)."""
    im = Image.open(path).convert("L").crop(box)
    w_px = int(round(patch_w_m * t.s)); h_px = int(round(w_px * im.size[1] / im.size[0]))
    a = np.asarray(im.resize((w_px, h_px), Image.LANCZOS)).astype(float) / 255
    low = np.asarray(Image.fromarray((a * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(3))).astype(float) / 255
    hp = a / np.clip(low, 0.05, None)
    big = np.tile(hp, (t.H // h_px + 2, t.W // w_px + 2))[:t.H, :t.W]
    t.alb *= (1 + amt * (big - 1))[..., None]


def place_photo(t, patch, pw_m, ph_m, ncols, nrows):
    """패치를 판 크기에 맞춰 늘린 뒤 타일 전체에 반복(주기)."""
    pxw = int(round(pw_m * ncols * t.s)); pxh = int(round(ph_m * nrows * t.s))
    im = Image.fromarray((patch * 255).astype(np.uint8)).resize((pxw, pxh), Image.LANCZOS)
    a = np.asarray(im).astype(float) / 255
    reps_x = t.W // pxw + 2; reps_y = t.H // pxh + 2
    big = np.tile(a, (reps_y, reps_x, 1))[:t.H, :t.W]
    return big


@reg("84", W=512, grime=0.03, wall="#c1bbb1", roof="flat", glass=False, floors=None, status="확인",
     note="근대법학교육 100주년 기념관(1995): 베이지 화강석 판(약 0.7x0.5m) 격자, 위층 창 거의 없음, 곡면 벽, 1층 일부 유리.",
     src=["https://commons.wikimedia.org/wiki/File:Memorial_Hall_for_Centennial_of_Modern_Legal_Education_in_Korea.jpg"],
     license="사진 기반(CC0, EllalineSeoul): 정면 패치 잘라 조명 평탄화, 반복. CC0라 표시 의무 없음(출처는 기록)")
def f84(t):
    stone_panels(t, "#c4beb4", 0.6, 0.365, var=0.035, joint=0.014)
    grain(t, f"{PHOTO}/memorial84.jpg", (160, 300, 310, 530), 3.0, 0.3)


@reg("70", W=512, grime=0.03, wall="#c4beb3", roof="flat", glass=False, floors=None, status="확인",
     note="박물관: 베이지 석재 패널(약 1.2x0.6m, 맞댄 줄눈) 외벽, 창 거의 없음, 어두운 갈색 두겁(처마).",
     src=["https://commons.wikimedia.org/wiki/File:Seoul_National_University_Museum_building_and_stele.jpg",
          "https://commons.wikimedia.org/wiki/File:Seoul_National_University_Museum._Main_entrance.jpg"],
     license="사진 기반(CC0, EllalineSeoul): 정면 패치 결을 절차 판에 섞음. 참고: Ismoon CC BY-SA 4.0(픽셀 미사용)")
def f70(t):
    stone_panels(t, "#c6c0b5", 1.2, 0.55, var=0.03, joint=0.01)
    grain(t, f"{PHOTO}/museum70.jpg", (10, 270, 210, 430), 6.0, 0.3)


def main():
    import os
    os.makedirs(OUT, exist_ok=True)
    only = set(sys.argv[3].split(",")) if len(sys.argv) > 3 else None
    res = {}
    for key, (fn, meta) in FAC.items():
        if only and key not in only:
            continue
        t = Tile(meta["W"])
        fn(t)
        wins = t.finish(key, streak=0.0 if key in ("151",) else 0.18, grime=meta.get("grime", 0.08))
        res[key] = dict(meta, windows=wins, px=[t.W, t.H])
        print(key, t.W, t.H, len(wins))
    json.dump(res, open(f"{OUT}/_gen.json", "w"), ensure_ascii=False, indent=1)


if __name__ == "__main__":
    main()
