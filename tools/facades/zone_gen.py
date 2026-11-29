#!/usr/bin/env python3
"""구역 사진 대조 스레드(zone-match, 2026-11-29)용 외벽 텍스처. gen.py 의 Tile, concrete, brick, stone_panels 를 그대로 쓴다.
사진 픽셀은 쓰지 않는다(절차 생성). 근거 사진 목록은 project/docs/zone-photos.md.
사용: python3 tools/facades/zone_gen.py tex/facades
"""
import sys, os, json
OUTDIR = sys.argv[1] if len(sys.argv) > 1 else "out"
sys.argv = [sys.argv[0], OUTDIR]
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import gen
from gen import Tile, concrete, brick, stone_panels, FL_M, TW_M

ZF = {}
def reg(key, **meta):
    def d(fn):
        ZF[key] = (fn, meta)
        return fn
    return d

# 인문대 1, 2동(자하연 물가): 흰 회색 콘크리트, 층마다 앞으로 나온 슬래브 띠 + 1.5m 간격 얕은 세로 핀, 그 사이 띠창(푸른 유리)
@reg("hum", W=512, wall="#d3d0c8")
def fhum(t):
    concrete(t, "#d2cfc7", var=0.04, panel=(1.5, 0.95), ties=False)
    for f in range(2):
        y0 = f * FL_M
        t.fill(t.rect(0, y0 + 0.55, TW_M, y0 + 2.75), "#b9b6ae", -0.4)
        for i in range(8):
            x = i * 1.5
            t.glass(x + 0.12, y0 + 0.7, x + 1.38, y0 + 2.6, frame="#5f6468", fw=0.04, mullions=(x + 0.75,), tint=("#7d97ab", "#2e3d4a"), h=-0.45)
            t.fill(t.rect(x - 0.09, y0 + 0.55, x + 0.09, y0 + 2.75), "#dad7cf", 0.04)
        t.fill(t.rect(0, y0 + 2.75, TW_M, y0 + 3.05), "#e2dfd8", 0.14)   # 창 아래 턱(앞으로 나온 띠)
        t.fill(t.rect(0, y0 + 3.02, TW_M, y0 + 3.08), "#a8a59d", 0.06)

# 사회대 16동: 흰 콘크리트 + 수평 띠창(창틀 1.5m)
@reg("soc16", W=512, wall="#dcdad4")
def fsoc(t):
    concrete(t, "#dddbd5", var=0.035, panel=(3.0, 1.9), ties=False)
    for f in range(2):
        y0 = f * FL_M
        mull = tuple(x * 1.5 for x in range(1, 8))
        t.glass(0.05, y0 + 1.05, TW_M - 0.05, y0 + 2.75, frame="#6a6f73", fw=0.04, mullions=mull, tint=("#6f8796", "#2a3640"), h=-0.12)
        t.fill(t.rect(0, y0 + 2.75, TW_M, y0 + 2.85), "#c8c6c0", 0.03)

# 우석경제관 223동: 밝은 회색 석재 패널 + 네모 창(1.4 x 2m, 3m 간격, 짙은 창틀)
@reg("ws223", W=512, wall="#c8c8c4")
def fws(t):
    stone_panels(t, "#c9c9c5", 1.5, 0.95, var=0.03, joint=0.012)
    for f in range(2):
        y0 = f * FL_M
        for i in range(4):
            x = i * 3 + 0.8
            t.glass(x, y0 + 0.9, x + 1.4, y0 + 2.9, frame="#3d4246", fw=0.06, mullions=(x + 0.7,), tint=("#788a96", "#2b333a"), h=-0.18)

# 예술계복합연구동 74동: 주황 벽돌(테라코타), 좁은 세로 창(0.7 x 1.7m) 드문드문
@reg("art74", W=512, wall="#c26a46")
def fart(t):
    brick(t, "#c56a45", var=0.07, mortar="#c9a690", hue_jit=0.02)
    for f in range(2):
        y0 = f * FL_M
        for i, x in enumerate((1.2, 4.6, 8.1)):
            xo = x + (0.5 if f else 0)
            t.glass(xo, y0 + 0.95, xo + 0.7, y0 + 2.65, frame="#4a4643", fw=0.05, tint=("#6d7f8a", "#262d33"), h=-0.2)

# 법학도서관 72동: 초록빛 유리 커튼월, 층마다 은회색 스팬드럴 띠
@reg("law72", W=512, wall="#7fa69b")
def flaw(t):
    concrete(t, "#a9b4b0", var=0.02, panel=(1.5, 0.95), ties=False)
    for f in range(2):
        y0 = f * FL_M
        mull = tuple(x * 1.5 for x in range(1, 8))
        t.glass(0.02, y0 + 0.75, TW_M - 0.02, y0 + FL_M - 0.02, frame="#8d9a97", fw=0.035, mullions=mull, transoms=(y0 + 2.5,), tint=("#8fc2b4", "#2f5a55"), h=-0.05, sill=False)
        t.fill(t.rect(0, y0, TW_M, y0 + 0.75), "#9fb0ab", 0.02)

def main():
    os.makedirs(OUTDIR, exist_ok=True)
    res = {}
    for key, (fn, meta) in ZF.items():
        t = Tile(meta["W"])
        fn(t)
        wins = t.finish(key, streak=0.12, grime=0.06)
        res[key] = dict(windows=wins, px=[t.W, t.H], wall=meta["wall"])
        print(key, t.W, t.H, len(wins))
    json.dump(res, open(os.path.join(OUTDIR, "_zone_gen.json"), "w"), ensure_ascii=False, indent=1)

if __name__ == "__main__":
    main()
