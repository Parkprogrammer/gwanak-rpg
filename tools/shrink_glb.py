#!/usr/bin/env python3
"""GLB 텍스처 줄이기: 내장 이미지를 최대 SIZE px로 줄이고 JPEG(알파가 있으면 PNG)로 다시 넣는다.
사용: python3 shrink_glb.py in.glb out.glb [SIZE=1024] [QUALITY=82]"""
import io, json, struct, sys
from PIL import Image

src, dst = sys.argv[1], sys.argv[2]
SIZE = int(sys.argv[3]) if len(sys.argv) > 3 else 1024
Q = int(sys.argv[4]) if len(sys.argv) > 4 else 82
data = open(src, "rb").read()
magic, ver, total = struct.unpack_from("<4sII", data, 0)
assert magic == b"glTF", "not a GLB"
off, js, bin_ = 12, None, b""
while off < total:
    ln, typ = struct.unpack_from("<II", data, off); off += 8
    chunk = data[off:off + ln]; off += ln
    if typ == 0x4E4F534A: js = json.loads(chunk)
    elif typ == 0x004E4942: bin_ = chunk
assert len(js.get("buffers", [])) <= 1, "single buffer only"
img_views = {}
for im in js.get("images", []):
    if "bufferView" in im: img_views[im["bufferView"]] = im
new_bin = bytearray()
for i, bv in enumerate(js.get("bufferViews", [])):
    raw = bin_[bv.get("byteOffset", 0): bv.get("byteOffset", 0) + bv["byteLength"]]
    if i in img_views:
        im = Image.open(io.BytesIO(raw)); im.load()
        alpha = im.mode in ("RGBA", "LA") and im.getchannel("A").getextrema()[0] < 250
        if max(im.size) > SIZE: im.thumbnail((SIZE, SIZE), Image.LANCZOS)
        out = io.BytesIO()
        if alpha: im.save(out, "PNG", optimize=True); img_views[i]["mimeType"] = "image/png"
        else: im.convert("RGB").save(out, "JPEG", quality=Q, optimize=True); img_views[i]["mimeType"] = "image/jpeg"
        raw = out.getvalue()
    while len(new_bin) % 4: new_bin.append(0)
    bv["byteOffset"] = len(new_bin); bv["byteLength"] = len(raw); bv.pop("byteStride", None) if i in img_views else None
    new_bin += raw
while len(new_bin) % 4: new_bin.append(0)
if js.get("buffers"): js["buffers"][0]["byteLength"] = len(new_bin)
jb = json.dumps(js, separators=(",", ":")).encode()
while len(jb) % 4: jb += b" "
out = struct.pack("<4sII", b"glTF", 2, 12 + 8 + len(jb) + 8 + len(new_bin)) + struct.pack("<II", len(jb), 0x4E4F534A) + jb + struct.pack("<II", len(new_bin), 0x004E4942) + bytes(new_bin)
open(dst, "wb").write(out)
print(f"{src}: {len(data)/1e6:.2f}MB -> {dst}: {len(out)/1e6:.2f}MB, images {len(img_views)}")
