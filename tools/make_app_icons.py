#!/usr/bin/env python3
"""앱 아이콘, 스플래시 원본 만들기 (PIL만, 네트워크 없이).
   python3 tools/make_app_icons.py
   - app-icons/   PWA 아이콘(manifest.webmanifest, apple-touch-icon): icon-{48..512}.png, maskable-512.png, maskable-192.png, apple-touch-icon.png(180)
   - app/assets/  Capacitor 원본(@capacitor/assets가 읽는 이름): icon-only.png, icon-foreground.png, icon-background.png (1024),
                  splash.png, splash-dark.png (2732)
   그림: 밤하늘 남색 바탕, 관악산 능선 두 겹, 능선 위에 떠오르는 빛알(게임의 수집물). 학교 상징(교표, 정문 모양)은 넣지 않는다."""
import os, math
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
NAVY0, NAVY1 = (34, 49, 61), (20, 30, 40)
AMBER, TEAL, TEAL_D = (240, 179, 58), (94, 194, 176), (52, 120, 112)

def ridge(w, h, base, amp, seed, n=9):
    pts = [(0, h)]
    for i in range(n + 1):
        x = w * i / n
        y = base - amp * (0.55 + 0.45 * math.sin(i * 1.7 + seed)) * (1 - abs(i / n - 0.55) * 1.1)
        pts.append((x, y))
    pts.append((w, h))
    return pts

def art(S, bg=True, fg=True, pad=0.0):
    """S 크기 정사각형. pad: 바깥 여백 비율(마스커블 안전 영역용으로 그림을 안쪽에 모은다)."""
    im = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    if bg:
        g = Image.new("RGBA", (S, S))
        d = ImageDraw.Draw(g)
        for y in range(S):
            t = y / S
            d.line([(0, y), (S, y)], fill=tuple(int(NAVY0[i] * (1 - t) + NAVY1[i] * t) for i in range(3)) + (255,))
        im.alpha_composite(g)
    if not fg:
        return im
    L = int(S * (1 - 2 * pad)); o = int(S * pad)
    lay = Image.new("RGBA", (L, L), (0, 0, 0, 0))
    # 빛알 후광
    glow = Image.new("RGBA", (L, L), (0, 0, 0, 0)); gd = ImageDraw.Draw(glow)
    cx, cy, r = L * 0.5, L * 0.47, L * 0.16
    gd.ellipse([cx - r * 2.1, cy - r * 2.1, cx + r * 2.1, cy + r * 2.1], fill=AMBER + (90,))
    glow = glow.filter(ImageFilter.GaussianBlur(L * 0.06))
    lay.alpha_composite(glow)
    d = ImageDraw.Draw(lay)
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=AMBER + (255,))
    d.ellipse([cx - r * 0.55, cy - r * 0.62, cx - r * 0.05, cy - r * 0.18], fill=(255, 236, 180, 200))
    # 작은 별 셋
    for sx, sy, sr in ((0.2, 0.2, 0.012), (0.8, 0.16, 0.009), (0.72, 0.32, 0.007)):
        d.ellipse([L * (sx - sr), L * (sy - sr), L * (sx + sr), L * (sy + sr)], fill=(243, 236, 217, 230))
    im.alpha_composite(lay, (o, o))
    # 능선 두 겹: 여백과 상관없이 가장자리까지 채운다(마스커블에서 잘린 모서리가 안 보이게). 봉우리는 빛알 아래쪽을 가린다
    d = ImageDraw.Draw(im)
    d.polygon(ridge(S, S, o + L * 0.70, L * 0.22, 0.3), fill=TEAL_D + (255,))
    d.polygon(ridge(S, S, o + L * 0.84, L * 0.16, 2.1, 7), fill=TEAL + (255,))
    return im

def rounded(im, rad):
    m = Image.new("L", im.size, 0)
    ImageDraw.Draw(m).rounded_rectangle([0, 0, im.size[0] - 1, im.size[1] - 1], radius=rad, fill=255)
    out = Image.new("RGBA", im.size, (0, 0, 0, 0)); out.paste(im, (0, 0), m); return out

def font(sz):
    for p in ("/usr/share/fonts/opentype/inter/InterDisplay-Bold.otf", "/usr/share/fonts/opentype/inter/Inter-Bold.otf"):
        if os.path.exists(p): return ImageFont.truetype(p, sz)
    return ImageFont.load_default()

def splash(S, dark):
    im = art(S, fg=False)
    if dark: im = Image.new("RGBA", (S, S), (12, 18, 24, 255))
    a = rounded(art(int(S * 0.26)), int(S * 0.26 * 0.2))
    im.alpha_composite(a, ((S - a.size[0]) // 2, int(S * 0.34)))
    d = ImageDraw.Draw(im); f = font(int(S * 0.045)); t = "SNU Online"
    w = d.textlength(t, font=f); d.text(((S - w) / 2, S * 0.62), t, font=f, fill=(243, 236, 217, 255))
    return im.convert("RGB")

def main():
    pw = os.path.join(ROOT, "app-icons"); ap = os.path.join(ROOT, "app", "assets")
    os.makedirs(pw, exist_ok=True); os.makedirs(ap, exist_ok=True)
    big = art(1024)
    for s in (48, 72, 96, 128, 144, 192, 256, 384, 512):
        rounded(big, int(1024 * 0.2)).resize((s, s), Image.LANCZOS).save(os.path.join(pw, f"icon-{s}.png"), optimize=True)
    mk = art(1024, pad=0.1)
    for s in (192, 512):
        mk.resize((s, s), Image.LANCZOS).convert("RGB").save(os.path.join(pw, f"maskable-{s}.png"), optimize=True)
    big.resize((180, 180), Image.LANCZOS).convert("RGB").save(os.path.join(pw, "apple-touch-icon.png"), optimize=True)
    big.convert("RGB").save(os.path.join(ap, "icon-only.png"), optimize=True)
    art(1024, bg=False, pad=0.17).save(os.path.join(ap, "icon-foreground.png"), optimize=True)
    art(1024, fg=False).convert("RGB").save(os.path.join(ap, "icon-background.png"), optimize=True)
    splash(2732, False).save(os.path.join(ap, "splash.png"), optimize=True)
    splash(2732, True).save(os.path.join(ap, "splash-dark.png"), optimize=True)
    print("ok", sorted(os.listdir(pw)), sorted(os.listdir(ap)))

if __name__ == "__main__":
    main()
