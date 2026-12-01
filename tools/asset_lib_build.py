#!/usr/bin/env python3
"""CC0 에셋 라이브러리 만들기 (models/cc0/lib/*.glb + models/cc0/library.json)

사용: python3 -I tools/asset_lib_build.py SRC_ROOT OUT_DIR
  SRC_ROOT: 내려받은 원본을 풀어 둔 폴더(저장소 밖). 아래 SPEC의 src는 이 폴더 기준 경로.
  주차 차량(car_hatchback, car_sedan, car_wagon)을 생성할 때는 tools/simplify-car.mjs의 Node 의존성을 설치한다.
  OUT_DIR : 저장소의 models/cc0 (lib/ 폴더와 library.json을 쓴다)

주차 3종만 다시 만들기 (KayKit City Builder Bits 1.0, 원본 커밋 63976910):
  git clone https://github.com/KayKit-Game-Assets/KayKit-City-Builder-Bits-1.0 /tmp/gwanak-original/City-Builder-Bits
  git -C /tmp/gwanak-original/City-Builder-Bits checkout 63976910ca04d16f0fc531b9c614244be8128713
  ONLY=car_hatchback,car_sedan,car_wagon python3 -I tools/asset_lib_build.py /tmp/gwanak-original models/cc0

하는 일
  - glTF/GLB(KayKit, Kenney)와 OBJ+MTL(Quaternius 등)을 읽어 장면 계층을 펼치고 메시 하나로 합친다.
  - 텍스처는 버린다. 팔레트(색칸) 텍스처를 삼각형마다 뽑아 정점색으로 굽는다.
    그래서 라이브러리 전체가 텍스처 0장, 재질 1개(assets.js의 정점색 Lambert)를 같이 쓴다.
  - 크기를 미터로 맞추고(높이 h 또는 길이 len), 바닥 y=0, 가운데 x=z=0, 앞이 +Z가 되게 돌린다.
  - 직접 만든 도형(파라솔, 천막, 현수막 틀, 자전거 거치대)도 같은 형식으로 쓴다.
  - library.json에 id, 파일, 크기, 삼각형 수, 출처, 라이선스, 분류, 한국어 이름을 적는다.
"""
import io, json, math, os, struct, subprocess, sys
import numpy as np
from PIL import Image

SRC, OUT = sys.argv[1], sys.argv[2]
os.makedirs(os.path.join(OUT, "lib"), exist_ok=True)

# ───────────── 출처 ─────────────
KK = "Kay Lousberg (KayKit), CC0 1.0"
KN = "Kenney (kenney.nl), CC0 1.0"
QT = "Quaternius, CC0 1.0"
SOURCES = {
    "kk-furn": ("KayKit Furniture Bits 1.0", KK, "https://github.com/KayKit-Game-Assets/KayKit-Furniture-Bits-1.0"),
    "kk-city": ("KayKit City Builder Bits 1.0", KK, "https://github.com/KayKit-Game-Assets/KayKit-City-Builder-Bits-1.0"),
    "kk-rest": ("KayKit Restaurant Bits 1.0", KK, "https://github.com/KayKit-Game-Assets/KayKit-Restaurant-Bits-1.0"),
    "kn-furn": ("Kenney Furniture Kit 1.0", KN, "https://opengameart.org/content/furniture-kit"),
    "kn-food": ("Kenney Food Kit", KN, "https://opengameart.org/content/food-kit"),
    "kn-car": ("Kenney Car Kit 3.1", KN, "https://opengameart.org/content/car-kit"),
    "kn-town": ("Kenney Fantasy Town Kit 2.0", KN, "https://opengameart.org/content/fantasy-town-kit"),
    "kn-shop": ("Kenney Mini Shop 2.1", KN, "https://opengameart.org/content/mini-shop"),
    "kn-sub": ("Kenney City Kit Suburban 2.0", KN, "https://opengameart.org/content/city-kit-suburban"),
    "kn-holi": ("Kenney Holiday Kit", KN, "https://opengameart.org/content/holiday-kit"),
    "qt-anim2": ("Quaternius Animal Pack Vol.2", QT, "https://opengameart.org/content/animated-animales-low-poly"),
    "qt-anim1": ("Quaternius Animals Pack", QT, "https://opengameart.org/content/5-low-poly-animals"),
    "qt-trans": ("Quaternius LowPoly Public Transport", QT, "https://opengameart.org/content/lowpoly-public-transport"),
    "moto": ("fancy motorcycle (Teh_Bucket)", "Teh_Bucket, CC0 1.0", "https://opengameart.org/content/fancy-motorcycle"),
    "camp": ("Low Poly Camping Assets (Saraskau)", "Saraskau, CC0 1.0", "https://opengameart.org/content/low-poly-camping-assets"),
    "own": ("관악 RPG 직접 제작(코드 도형)", "이 저장소, CC0 1.0", ""),
}

D = lambda *p: os.path.join(*p)
KKF = "furn/addons/kaykit_furniture_bits/Assets/gltf/"
KKC = "City-Builder-Bits/addons/kaykit_city_builder_bits/Assets/gltf/"
KKR = "Restaurant-Bits/addons/kaykit_restaurant_bits/Assets/gltf/"
KNF = "oga/x_kenney_furniturePack/Models/"
KNFOOD = "oga/x_kenney_food-kit/Models/GLB format/"
KNCAR = "oga/x_carkit/Models/GLB format/"
KNTOWN = "oga/x_kenney_fantasy-town-kit_2.0/Models/GLB format/"
KNSHOP = "oga/x_kenney_mini-shop_2.1/Models/GLB format/"
KNSUB = "oga/x_kenney_city-kit-suburban_2.0/Models/GLB format/"
KNHOLI = "oga/x_kenney_holiday-kit/Models/GLB format/"
QA2 = "oga/x_Animal_Pack_Vol.2_by_@Quaternius/Animal Pack Vol.2 by @Quaternius/OBJ/"
QA1 = "oga/x_Animals_Pack_by_Quaternius/Animals Pack by Quaternius/OBJ/"
QPT = "oga/x_Public_Transport_0/Public Transport/OBJ/"

# 항목: id, 분류, 이름, src(또는 gen), 출처키, 크기(h=높이 m 또는 len=가장 긴 수평 길이 m), ry=도(앞을 +Z로), 기타
SPEC = [
  # 사람 곁 동물 (해치는 연출 없이 배경용)
  dict(id="cat", cat="animal", name="고양이", src=QA2+"Cat.obj", s="qt-anim2", len=0.62, ry=90),
  dict(id="dog", cat="animal", name="강아지", src=QA2+"Dog.obj", s="qt-anim2", len=0.7, ry=90, colors={"Dog": "#b98b5a"}, note="단색 모델이라 instanceColor로 털색을 바꿔 쓰기 좋다"),
  dict(id="magpie", cat="animal", name="까치", src=QA1+"bird.obj", s="qt-anim1", len=0.42, ry=0, colors={"Material.002": "#1c1f26", "Material.006": "#f2f2f0"}),
  dict(id="pigeon", cat="animal", name="비둘기", src=QA1+"bird.obj", s="qt-anim1", len=0.32, ry=0, colors={"Material.002": "#7d8796", "Material.006": "#b9c0c9"}),
  # 탈것
  dict(id="bicycle", cat="vehicle", name="자전거", src=QPT+"Bicycle.obj", s="qt-trans", len=1.72, ry=0,
       colors={"Bike": "#2f6fb0", "Handle": "#2a2a2a", "Material.003": "#3a3a3a", "Wheel": "#222222"}),
  dict(id="bicycle_b", cat="vehicle", name="자전거(각진 틀)", src=QPT+"SquareFrameBicycle.obj", s="qt-trans", len=1.72, ry=0,
       colors={"Material.001": "#c0392b", "Material.002": "#262626", "Material.003": "#cfcfcf", "Material.005": "#262626"}),
  dict(id="motorcycle", cat="vehicle", name="오토바이", src="oga/moto.obj", s="moto", len=2.0, ry=90, colors={"neta": "#c9ced6", "tire": "#1e1e1e"}),
  dict(id="car_hatchback", cat="vehicle", name="소형차(해치백)", src=KKC+"car_hatchback.gltf", s="kk-city", len=3.9, ry=0),
  dict(id="car_sedan", cat="vehicle", name="승용차", src=KKC+"car_sedan.gltf", s="kk-city", len=4.6, ry=0),
  dict(id="car_wagon", cat="vehicle", name="승합 겸 왜건", src=KKC+"car_stationwagon.gltf", s="kk-city", len=4.7, ry=0),
  dict(id="truck", cat="vehicle", name="트럭(탑차)", src=KNCAR+"truck.glb", s="kn-car", len=6.2, ry=0),
  dict(id="truck_flat", cat="vehicle", name="트럭(짐칸)", src=KNCAR+"truck-flat.glb", s="kn-car", len=6.0, ry=0),
  # 가구 (기숙사 방)
  dict(id="bed_single", cat="furniture", name="1인 침대", src=KKF+"bed_single_A.gltf", s="kk-furn", len=2.05, ry=0),
  dict(id="bed_bunk", cat="furniture", name="2층 침대", src=KNF+"bedBunk.obj", s="kn-furn", h=1.75, ry=0),
  dict(id="desk", cat="furniture", name="책상", src=KNF+"desk.obj", s="kn-furn", h=0.75, ry=0),
  dict(id="chair_desk", cat="furniture", name="책상 의자", src=KNF+"chairDesk.obj", s="kn-furn", h=0.95, ry=0),
  dict(id="chair_wood", cat="furniture", name="나무 의자", src=KKF+"chair_A_wood.gltf", s="kk-furn", h=0.9, ry=0),
  dict(id="bookcase", cat="furniture", name="책장", src=KNF+"bookcaseOpen.obj", s="kn-furn", h=1.8, ry=0),
  dict(id="lamp_desk", cat="furniture", name="탁상 조명", src=KKF+"lamp_table.gltf", s="kk-furn", h=0.45, ry=0),
  dict(id="lamp_floor", cat="furniture", name="스탠드 조명", src=KKF+"lamp_standing.gltf", s="kk-furn", h=1.6, ry=0),
  dict(id="rug", cat="furniture", name="줄무늬 러그", src=KKF+"rug_rectangle_stripes_A.gltf", s="kk-furn", len=1.8, ry=0),
  # 음식, 소품
  dict(id="coffee_cup", cat="prop", name="커피컵", src=KNFOOD+"cup-coffee.glb", s="kn-food", h=0.14, ry=0),
  dict(id="iced_drink", cat="prop", name="아이스 음료", src=KNFOOD+"frappe.glb", s="kn-food", h=0.18, ry=0),
  dict(id="lunchbox", cat="prop", name="도시락", src=KNFOOD+"styrofoam-dinner.glb", s="kn-food", len=0.24, ry=0),
  dict(id="rice_ball", cat="prop", name="삼각김밥", src=KNFOOD+"rice-ball.glb", s="kn-food", h=0.09, ry=0),
  dict(id="books", cat="prop", name="책 묶음", src=KKF+"book_set.gltf", s="kk-furn", len=0.32, ry=0),
  dict(id="laptop", cat="prop", name="노트북", src=KNF+"laptop.obj", s="kn-furn", len=0.34, ry=0),
  # 야외
  dict(id="stall", cat="outdoor", name="나무 노점 부스", src=KNTOWN+"stall-red.glb", s="kn-town", len=2.6, ry=0, ds=True),
  dict(id="canopy", cat="outdoor", name="축제 천막", gen="canopy", s="own", note="3x3m 접이식 천막. 앞 가림막에 글씨는 쓰는 쪽에서 붙인다"),
  dict(id="parasol", cat="outdoor", name="파라솔", gen="parasol", s="own"),
  dict(id="banner_frame", cat="outdoor", name="현수막 틀", gen="banner", s="own", note="4x1m 빈 천. 글씨는 쓰는 쪽에서 CanvasTexture 판을 앞에 붙인다(앞면 z=+0.03)"),
  dict(id="bike_rack", cat="outdoor", name="자전거 거치대", gen="bikerack", s="own", note="U자 5칸, 칸 간격 0.8m, x축 방향"),
  dict(id="tent", cat="outdoor", name="캠핑 텐트", src="oga/x_low_poly_camping_assets/obj/tent.obj", s="camp", h=1.4, ry=0),
  dict(id="trash_bin", cat="outdoor", name="쓰레기통", src=KNF+"trashcan.obj", s="kn-furn", h=0.9, ry=0),
  dict(id="bench_park", cat="outdoor", name="공원 벤치", src=KKC+"bench.gltf", s="kk-city", len=1.8, ry=0),
  dict(id="bench_wood", cat="outdoor", name="나무 벤치", src=KNHOLI+"bench.glb", s="kn-holi", len=1.6, ry=0),
  dict(id="cafe_table", cat="outdoor", name="둥근 탁자", src=KKF+"table_small.gltf", s="kk-furn", h=0.75, ry=0),
  # 식물 (숲 나무 제외)
  dict(id="plant_pot", cat="plant", name="화분", src=KNF+"pottedPlant.obj", s="kn-furn", h=0.9, ry=0),
  dict(id="plant_small", cat="plant", name="작은 화분", src=KNF+"plantSmall1.obj", s="kn-furn", h=0.32, ry=0),
  dict(id="cactus", cat="plant", name="선인장 화분", src=KKF+"cactus_small_A.gltf", s="kk-furn", h=0.3, ry=0),
  dict(id="bush", cat="plant", name="덤불", src=KKC+"bush.gltf", s="kk-city", h=0.9, ry=0),
  dict(id="planter", cat="plant", name="꽃 화단 상자", src=KNSUB+"planter.glb", s="kn-sub", len=1.4, ry=0),
  dict(id="flower_stand", cat="plant", name="꽃 진열대", src=KNSHOP+"display-flowers.glb", s="kn-shop", h=1.1, ry=0),
]
ONLY = set(os.environ.get("ONLY", "").split(",")) - {""}

def hex2lin(h):
    h = h.lstrip("#"); c = np.array([int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)])
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)

def srgb2lin(c):
    c = np.asarray(c, dtype=np.float64)
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)

_img = {}
def load_img(path):
    if path not in _img:
        im = Image.open(path).convert("RGB")
        _img[path] = np.asarray(im, dtype=np.float64) / 255.0
    return _img[path]

def sample(img, uv, flipv):
    H, W = img.shape[:2]
    u = uv[..., 0] % 1.0; v = uv[..., 1] % 1.0
    if flipv: v = 1.0 - v
    x = np.clip((u * W).astype(int), 0, W - 1); y = np.clip((v * H).astype(int), 0, H - 1)
    return img[y, x]

def tri_colors(img, uvs, flipv):
    """uvs: (T,3,2). 무게중심과 각 꼭짓점을 중심 쪽으로 당긴 세 점을 뽑아 평균(sRGB→선형)."""
    c = uvs.mean(axis=1)
    pts = [c] + [uvs[:, i] * 0.35 + c * 0.65 for i in range(3)]
    col = np.mean([srgb2lin(sample(img, p, flipv)) for p in pts], axis=0)
    return col

# ───────────── glTF/GLB 읽기 ─────────────
CT = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}
NC = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4, "MAT4": 16}

def read_gltf(path):
    base = os.path.dirname(path)
    raw = open(path, "rb").read()
    bins = []
    if raw[:4] == b"glTF":
        off, total = 12, struct.unpack_from("<I", raw, 8)[0]; js = None; binc = b""
        while off < total:
            ln, typ = struct.unpack_from("<II", raw, off); off += 8
            ch = raw[off:off + ln]; off += ln
            if typ == 0x4E4F534A: js = json.loads(ch)
            elif typ == 0x004E4942: binc = ch
        for b in js.get("buffers", []):
            bins.append(open(D(base, b["uri"]), "rb").read() if "uri" in b else binc)
    else:
        js = json.loads(raw)
        import base64
        for b in js["buffers"]:
            u = b["uri"]
            bins.append(base64.b64decode(u.split(",", 1)[1]) if u.startswith("data:") else open(D(base, u), "rb").read())

    def acc(i):
        a = js["accessors"][i]; bv = js["bufferViews"][a["bufferView"]]
        dt = CT[a["componentType"]]; n = NC[a["type"]]; cnt = a["count"]
        b = bins[bv["buffer"]]; o = bv.get("byteOffset", 0) + a.get("byteOffset", 0)
        st = bv.get("byteStride", 0); isz = np.dtype(dt).itemsize * n
        if st and st != isz:
            arr = np.array([np.frombuffer(b, dt, n, o + k * st) for k in range(cnt)])
        else:
            arr = np.frombuffer(b, dt, cnt * n, o).reshape(cnt, n)
        arr = arr.astype(np.float64)
        if a.get("normalized"):
            arr = arr / float(np.iinfo(dt).max)
        return arr

    def node_mat(nd):
        if "matrix" in nd: return np.array(nd["matrix"]).reshape(4, 4).T
        t = nd.get("translation", [0, 0, 0]); r = nd.get("rotation", [0, 0, 0, 1]); s = nd.get("scale", [1, 1, 1])
        x, y, z, w = r
        R = np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)],
                      [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)],
                      [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]])
        M = np.eye(4); M[:3, :3] = R * np.array(s); M[:3, 3] = t
        return M

    out = []  # (pos(T,3,3), nrm(T,3,3) or None, col(T,3), name)
    def walk(ni, P):
        nd = js["nodes"][ni]; M = P @ node_mat(nd)
        if "mesh" in nd:
            for pr in js["meshes"][nd["mesh"]]["primitives"]:
                if pr.get("mode", 4) != 4: continue
                at = pr["attributes"]
                pos = acc(at["POSITION"]); nrm = acc(at["NORMAL"]) if "NORMAL" in at else None
                idx = acc(pr["indices"]).astype(int).ravel() if "indices" in pr else np.arange(len(pos))
                tris = idx.reshape(-1, 3)
                p4 = np.c_[pos, np.ones(len(pos))] @ M.T
                P3 = p4[:, :3][tris]
                N3 = None
                if nrm is not None:
                    NM = np.linalg.inv(M[:3, :3]).T
                    nn = nrm @ NM.T; nn /= np.linalg.norm(nn, axis=1, keepdims=True) + 1e-12
                    N3 = nn[tris]
                if np.linalg.det(M[:3, :3]) < 0:
                    P3 = P3[:, ::-1]; N3 = N3[:, ::-1] if N3 is not None else None
                mat = js["materials"][pr["material"]] if "material" in pr else {}
                pbr = mat.get("pbrMetallicRoughness", {})
                f = np.array(pbr.get("baseColorFactor", [1, 1, 1, 1])[:3])
                col = np.tile(f, (len(tris), 1))
                ti = pbr.get("baseColorTexture")
                if ti is not None and "TEXCOORD_0" in at:
                    img_i = js["textures"][ti["index"]]["source"]; im = js["images"][img_i]
                    if "uri" in im: img = load_img(D(base, im["uri"]))
                    else:
                        bv = js["bufferViews"][im["bufferView"]]; o = bv.get("byteOffset", 0)
                        key = path + "#" + str(img_i)
                        if key not in _img:
                            _img[key] = np.asarray(Image.open(io.BytesIO(bins[bv["buffer"]][o:o + bv["byteLength"]])).convert("RGB"), dtype=np.float64) / 255
                        img = _img[key]
                    uv = acc(at["TEXCOORD_0"])
                    tt = ti.get("extensions", {}).get("KHR_texture_transform", {})
                    if "scale" in tt: uv = uv * np.array(tt["scale"])
                    if "offset" in tt: uv = uv + np.array(tt["offset"])
                    col = col * tri_colors(img, uv[tris], False)
                if "COLOR_0" in at:
                    vc = acc(at["COLOR_0"])[:, :3]; col = col * vc[tris].mean(axis=1)
                out.append((P3, N3, col, mat.get("name", "")))
        for c in nd.get("children", []): walk(c, M)
    sc = js["scenes"][js.get("scene", 0)]
    for n in sc["nodes"]: walk(n, np.eye(4))
    return out

# ───────────── OBJ 읽기 ─────────────
def read_obj(path, colors):
    base = os.path.dirname(path)
    V, VT, VN = [], [], []; mats = {}; cur = None; obj = ""
    groups = {}  # (mtl,obj) -> list of (vi,ti,ni) tris
    for line in open(path, errors="ignore"):
        p = line.split()
        if not p: continue
        k = p[0]
        if k == "v": V.append([float(x) for x in p[1:4]])
        elif k == "vt": VT.append([float(x) for x in p[1:3]])
        elif k == "vn": VN.append([float(x) for x in p[1:4]])
        elif k == "mtllib":
            mp = D(base, " ".join(p[1:]))
            if not os.path.exists(mp):
                alt = D(base, "..", "mtl", os.path.basename(mp))
                mp = alt if os.path.exists(alt) else mp
            if os.path.exists(mp):
                m = None
                for l2 in open(mp, errors="ignore"):
                    q = l2.split()
                    if not q: continue
                    if q[0] == "newmtl": m = " ".join(q[1:]); mats[m] = {"Kd": [0.8, 0.8, 0.8], "dir": os.path.dirname(mp)}
                    elif q[0] == "Kd" and m: mats[m]["Kd"] = [float(x) for x in q[1:4]]
                    elif q[0] == "map_Kd" and m: mats[m]["map"] = " ".join(q[1:])
        elif k == "usemtl": cur = " ".join(p[1:])
        elif k in ("o", "g"): obj = " ".join(p[1:])
        elif k == "f":
            fv = []
            for t in p[1:]:
                a = t.split("/")
                vi = int(a[0]); vi = vi - 1 if vi > 0 else len(V) + vi
                ti = (int(a[1]) - 1 if int(a[1]) > 0 else len(VT) + int(a[1])) if len(a) > 1 and a[1] else -1
                ni = (int(a[2]) - 1 if int(a[2]) > 0 else len(VN) + int(a[2])) if len(a) > 2 and a[2] else -1
                fv.append((vi, ti, ni))
            for i in range(1, len(fv) - 1):
                groups.setdefault((cur, obj), []).append((fv[0], fv[i], fv[i + 1]))
    V = np.array(V); VT = np.array(VT) if VT else None; VN = np.array(VN) if VN else None
    out = []
    for (mn, on), tris in groups.items():
        t = np.array(tris)  # (T,3,3)
        P3 = V[t[:, :, 0]]
        N3 = VN[t[:, :, 2]] if VN is not None and (t[:, :, 2] >= 0).all() else None
        m = mats.get(mn, {"Kd": [0.8, 0.8, 0.8]})
        key = mn if mn in colors else (on if on in colors else None)
        if key is not None:
            col = np.tile(hex2lin(colors[key]), (len(t), 1))
        elif "map" in m and VT is not None and (t[:, :, 1] >= 0).all():
            img = load_img(D(m["dir"], m["map"]))
            col = tri_colors(img, VT[t[:, :, 1]], True) * np.array(m["Kd"])
        else:
            col = np.tile(np.array(m["Kd"]), (len(t), 1))
        out.append((P3, N3, col, mn or on))
    return out

# ───────────── 직접 만든 도형 ─────────────
class Builder:
    def __init__(self): self.parts = []
    def tri(self, a, b, c, col):
        self.parts.append((np.array([[a, b, c]], float), None, np.array([hex2lin(col)]), "own"))
    def quad(self, a, b, c, d, col): self.tri(a, b, c, col); self.tri(a, c, d, col)
    def box(self, cx, cy, cz, sx, sy, sz, col):
        x0, x1, y0, y1, z0, z1 = cx - sx / 2, cx + sx / 2, cy - sy / 2, cy + sy / 2, cz - sz / 2, cz + sz / 2
        q = self.quad
        q((x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1), col)
        q((x1, y0, z0), (x0, y0, z0), (x0, y1, z0), (x1, y1, z0), col)
        q((x1, y0, z1), (x1, y0, z0), (x1, y1, z0), (x1, y1, z1), col)
        q((x0, y0, z0), (x0, y0, z1), (x0, y1, z1), (x0, y1, z0), col)
        q((x0, y1, z1), (x1, y1, z1), (x1, y1, z0), (x0, y1, z0), col)
        q((x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1), col)
    def cyl(self, a, b, r, col, n=8):
        a, b = np.array(a, float), np.array(b, float); ax = b - a; L = np.linalg.norm(ax); ax /= L
        t = np.array([1, 0, 0]) if abs(ax[0]) < 0.9 else np.array([0, 0, 1])
        u = np.cross(ax, t); u /= np.linalg.norm(u); v = np.cross(ax, u)
        for i in range(n):
            a0, a1 = 2 * math.pi * i / n, 2 * math.pi * (i + 1) / n
            d0 = (u * math.cos(a0) + v * math.sin(a0)) * r; d1 = (u * math.cos(a1) + v * math.sin(a1)) * r
            self.quad(a + d0, a + d1, b + d1, b + d0, col)
    def done(self): return self.parts

def gen_parasol():
    B = Builder(); n = 8; R = 1.25; top = 2.35; edge = 2.0
    B.cyl((0, 0, 0), (0, top + 0.12, 0), 0.025, "#d9d9d9")
    B.cyl((0, 0.0, 0), (0, 0.06, 0), 0.28, "#5b6066", 10)  # 받침
    for i in range(n):
        a0, a1 = 2 * math.pi * i / n, 2 * math.pi * (i + 1) / n
        p0 = (R * math.cos(a0), edge, R * math.sin(a0)); p1 = (R * math.cos(a1), edge, R * math.sin(a1))
        col = "#2e8b57" if i % 2 else "#f4f1e8"
        B.tri((0, top, 0), p1, p0, col); B.tri((0, top, 0), p0, p1, col)  # 양면
        h0 = (p0[0], edge - 0.14, p0[2]); h1 = (p1[0], edge - 0.14, p1[2])
        B.quad(p0, p1, h1, h0, col); B.quad(h0, h1, p1, p0, col)
        B.cyl((0, top - 0.5, 0), (p0[0] * 0.92, edge + 0.02, p0[2] * 0.92), 0.008, "#bbbbbb", 4)
    return B.done()

def gen_canopy():
    B = Builder(); w = 3.0; h = 2.15; peak = 2.85; legc = "#c8ccd1"; roof = "#f4f6f8"; val = "#2f74c0"
    for sx in (-1, 1):
        for sz in (-1, 1):
            B.box(sx * (w / 2 - 0.03), h / 2, sz * (w / 2 - 0.03), 0.05, h, 0.05, legc)
            B.box(sx * (w / 2 - 0.03), 0.01, sz * (w / 2 - 0.03), 0.22, 0.02, 0.22, "#3b3f45")
    c = [(-w / 2, h, w / 2), (w / 2, h, w / 2), (w / 2, h, -w / 2), (-w / 2, h, -w / 2)]
    for i in range(4):
        a, b = c[i], c[(i + 1) % 4]
        col = roof if i % 2 == 0 else "#e3e8ee"
        B.tri(a, b, (0, peak, 0), col); B.tri(b, a, (0, peak, 0), col)
        a2 = (a[0], h - 0.25, a[2]); b2 = (b[0], h - 0.25, b[2])  # 둘레 가림막(글씨 자리)
        B.quad(a2, b2, b, a, val); B.quad(a, b, b2, a2, val)
    B.box(0, h - 0.03, w / 2 - 0.03, w, 0.04, 0.04, legc); B.box(0, h - 0.03, -w / 2 + 0.03, w, 0.04, 0.04, legc)
    B.box(w / 2 - 0.03, h - 0.03, 0, 0.04, 0.04, w, legc); B.box(-w / 2 + 0.03, h - 0.03, 0, 0.04, 0.04, w, legc)
    return B.done()

def gen_banner():
    B = Builder(); W = 4.0; H0 = 1.25; H1 = 2.25; post = "#8c9298"
    for sx in (-1, 1):
        B.cyl((sx * W / 2, 0, 0), (sx * W / 2, H1 + 0.12, 0), 0.04, post)
        B.box(sx * W / 2, 0.02, 0, 0.36, 0.04, 0.36, "#4a4f55")
    B.cyl((-W / 2, H1 + 0.02, 0), (W / 2, H1 + 0.02, 0), 0.022, post, 6)
    B.cyl((-W / 2, H0 - 0.02, 0), (W / 2, H0 - 0.02, 0), 0.022, post, 6)
    x0, x1 = -W / 2 + 0.06, W / 2 - 0.06
    B.quad((x0, H0, 0.02), (x1, H0, 0.02), (x1, H1, 0.02), (x0, H1, 0.02), "#f7f7f2")
    B.quad((x1, H0, -0.02), (x0, H0, -0.02), (x0, H1, -0.02), (x1, H1, -0.02), "#f7f7f2")
    return B.done()

def gen_bikerack():
    B = Builder(); n = 5; gap = 0.8; col = "#9aa3ab"; r = 0.024; hh = 0.78; half = 0.32
    L = (n - 1) * gap
    B.box(0, 0.02, 0.0, L + 0.5, 0.04, 0.08, "#6e757c")
    for i in range(n):
        x = -L / 2 + i * gap
        # 뒤집은 U자: 두 기둥 + 위쪽 반원(6조각)
        B.cyl((x, 0.02, -half), (x, hh - half, -half), r, col, 6)
        B.cyl((x, 0.02, half), (x, hh - half, half), r, col, 6)
        prev = None
        for k in range(7):
            t = math.pi * k / 6
            p = (x, hh - half + half * math.sin(t), -half * math.cos(t))
            if prev: B.cyl(prev, p, r, col, 6)
            prev = p
    return B.done()

GENS = {"parasol": gen_parasol, "canopy": gen_canopy, "banner": gen_banner, "bikerack": gen_bikerack}

# ───────────── 합치고 쓰기 ─────────────
def build(e):
    if "gen" in e: parts = GENS[e["gen"]]()
    else:
        p = D(SRC, e["src"])
        parts = read_obj(p, e.get("colors", {})) if p.lower().endswith(".obj") else read_gltf(p)
        if e.get("colors") and not p.lower().endswith(".obj"):
            parts = [(P, N, np.tile(hex2lin(e["colors"][nm]), (len(P), 1)) if nm in e["colors"] else C, nm) for P, N, C, nm in parts]
    parts = [q for q in parts if q[3] not in set(e.get("drop", []))]
    P = np.concatenate([q[0] for q in parts]); C = np.concatenate([q[2] for q in parts])
    # 법선: 없으면 면 법선
    Ns = []
    for q in parts:
        if q[1] is not None: Ns.append(q[1])
        else:
            fn = np.cross(q[0][:, 1] - q[0][:, 0], q[0][:, 2] - q[0][:, 0]); fn /= np.linalg.norm(fn, axis=1, keepdims=True) + 1e-12
            Ns.append(np.repeat(fn[:, None, :], 3, axis=1))
    N = np.concatenate(Ns)
    if e.get("zup"):
        R = np.array([[1, 0, 0], [0, 0, 1], [0, -1, 0]], float); P = P @ R.T; N = N @ R.T
    a = math.radians(e.get("ry", 0))
    if a:
        R = np.array([[math.cos(a), 0, math.sin(a)], [0, 1, 0], [-math.sin(a), 0, math.cos(a)]]); P = P @ R.T; N = N @ R.T
    flat = P.reshape(-1, 3); mn, mx = flat.min(0), flat.max(0); size = mx - mn
    if "h" in e: s = e["h"] / size[1]
    elif "len" in e: s = e["len"] / max(size[0], size[2])
    else: s = 1.0
    P = (P - np.array([(mn[0] + mx[0]) / 2, mn[1], (mn[2] + mx[2]) / 2])) * s
    if e.get("ds"):  # 얇은 천 같은 것: 뒷면을 붙인다
        P = np.concatenate([P, P[:, ::-1]]); N = np.concatenate([N, -N[:, ::-1]]); C = np.concatenate([C, C])
    # 정점 합치기 (위치, 법선, 색이 같으면 하나)
    T = len(P)
    pos = P.reshape(-1, 3).astype(np.float32); nrm = N.reshape(-1, 3).astype(np.float32)
    col8 = np.clip(np.round(np.repeat(C, 3, axis=0) * 255), 0, 255).astype(np.uint8)
    key = np.c_[np.round(pos * 2000).astype(np.int64), np.round(nrm * 100).astype(np.int64), col8.astype(np.int64)]
    uk, inv = np.unique(key, axis=0, return_inverse=True)
    inv = inv.ravel()
    first = np.full(len(uk), -1); first[inv[::-1]] = np.arange(len(inv))[::-1]
    vpos, vnrm, vcol = pos[first], nrm[first], col8[first]
    vcol4 = np.c_[vcol, np.full(len(vcol), 255, np.uint8)]
    idx = inv.astype(np.uint16 if len(uk) < 65536 else np.uint32)
    return vpos, vnrm, vcol4, idx, T

def simplify_parked_car(pos, normal, color, idx):
    helper = os.path.join(os.path.dirname(__file__), "simplify-car.mjs")
    data = dict(positions=pos.tolist(), normals=normal.tolist(), colors=color[:, :3].tolist(),
                indices=idx.tolist())
    result = subprocess.run(["node", helper], input=json.dumps(data), text=True,
                            stdout=subprocess.PIPE, check=True)
    faces = json.loads(result.stdout)
    used = list(dict.fromkeys(faces))
    remap = {old: new for new, old in enumerate(used)}
    indices = np.array([remap[i] for i in faces], dtype=idx.dtype)
    return pos[used], normal[used], color[used], indices

def write_glb(path, vpos, vnrm, vcol, idx, name):
    blobs = []; views = []; accs = []
    def add(arr, target, comp, typ, norm=False, minmax=False):
        b = arr.tobytes(); off = sum(len(x) for x in blobs)
        blobs.append(b + b"\0" * ((4 - len(b) % 4) % 4))
        views.append({"buffer": 0, "byteOffset": off, "byteLength": len(b), "target": target})
        a = {"bufferView": len(views) - 1, "componentType": comp, "count": len(arr), "type": typ}
        if norm: a["normalized"] = True
        if minmax: a["min"] = arr.min(0).tolist(); a["max"] = arr.max(0).tolist()
        accs.append(a); return len(accs) - 1
    ip = add(vpos, 34962, 5126, "VEC3", minmax=True); inn = add(vnrm, 34962, 5126, "VEC3"); ic = add(vcol, 34962, 5121, "VEC4", norm=True)
    ii = add(idx, 34963, 5123 if idx.dtype == np.uint16 else 5125, "SCALAR")
    accs[ii]["count"] = len(idx)
    binb = b"".join(blobs)
    js = {"asset": {"version": "2.0", "generator": "gwanak asset_lib_build.py"}, "scene": 0, "scenes": [{"nodes": [0]}],
          "nodes": [{"mesh": 0, "name": name}],
          "meshes": [{"name": name, "primitives": [{"attributes": {"POSITION": ip, "NORMAL": inn, "COLOR_0": ic}, "indices": ii, "material": 0}]}],
          "materials": [{"name": "lib-vertexcolor", "pbrMetallicRoughness": {"metallicFactor": 0, "roughnessFactor": 0.9}}],
          "accessors": accs, "bufferViews": views, "buffers": [{"byteLength": len(binb)}]}
    jb = json.dumps(js, separators=(",", ":")).encode(); jb += b" " * ((4 - len(jb) % 4) % 4)
    total = 12 + 8 + len(jb) + 8 + len(binb)
    with open(path, "wb") as f:
        f.write(struct.pack("<4sII", b"glTF", 2, total)); f.write(struct.pack("<II", len(jb), 0x4E4F534A)); f.write(jb)
        f.write(struct.pack("<II", len(binb), 0x004E4942)); f.write(binb)
    return total

lib_path = D(OUT, "library.json")
old = json.load(open(lib_path)) if os.path.exists(lib_path) and ONLY else {"items": {}}
items = old.get("items", {})
for e in SPEC:
    if ONLY and e["id"] not in ONLY: continue
    vpos, vnrm, vcol, idx, T = build(e)
    if e["id"] in ("car_hatchback", "car_sedan", "car_wagon"):
        vpos, vnrm, vcol, idx = simplify_parked_car(vpos, vnrm, vcol, idx)
    fn = "lib/" + e["id"] + ".glb"
    nbytes = write_glb(D(OUT, fn), vpos, vnrm, vcol, idx, e["id"])
    mn, mx = vpos.min(0), vpos.max(0)
    src = SOURCES[e["s"]]
    it = {"file": fn, "name": e["name"], "cat": e["cat"], "size": [round(float(x), 3) for x in (mx - mn)],
          "tris": int(len(idx) // 3), "verts": int(len(vpos)), "bytes": int(nbytes),
          "source": src[0], "license": "CC0-1.0", "author": src[1].split(",")[0], "url": src[2],
          "orig": os.path.basename(e["src"]) if "src" in e else "gen:" + e["gen"]}
    if e.get("note"): it["note"] = e["note"]
    items[e["id"]] = it
    print(f'{e["id"]:14s} tris={it["tris"]:6d} verts={it["verts"]:6d} {nbytes/1024:7.1f}KB size={it["size"]}')
order = [e["id"] for e in SPEC]
items = {k: items[k] for k in order if k in items}
lib = {"version": 1, "note": "CC0 에셋 라이브러리. asset-lib.js(window.AssetLib)가 읽는다. 텍스처 없이 정점색, 바닥 y=0, 앞 +Z, 단위 m. tools/asset_lib_build.py로 다시 만든다.",
       "dir": "models/cc0/", "items": items}
json.dump(lib, open(lib_path, "w"), ensure_ascii=False, indent=1)
print("total", sum(i["bytes"] for i in items.values()) // 1024, "KB,", len(items), "items")
