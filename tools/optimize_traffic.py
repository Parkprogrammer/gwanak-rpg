#!/usr/bin/env python3
"""Rebuild the seven Kenney traffic assets from the existing CC0 glTFs.

Install NumPy, Pillow and meshoptimizer (see simplify-car.mjs). From the repository root:
  mkdir -p /tmp/gwanak-original
  git archive 4781b5c models/kenney/cars | tar -x -C /tmp/gwanak-original
  python3 tools/optimize_traffic.py /tmp/gwanak-original/models/kenney/cars models/kenney/cars
The common source palette is baked onto the simplified vertices. No runtime decoder is needed.
"""
import argparse
import base64
import io
import json
import struct
import subprocess
from pathlib import Path

import numpy as np
from PIL import Image

SIMPLIFY = Path(__file__).with_name("simplify-car.mjs")
MODELS = ("sedan", "suv", "taxi", "van", "delivery", "garbage-truck", "hatchback-sports")


def bake_model(source, output):
    gltf = json.loads(source.read_bytes())
    primitive = gltf["meshes"][0]["primitives"][0]
    if "TEXCOORD_0" not in primitive["attributes"]:
        raise ValueError(f"{source} needs the original textured Kenney mesh")
    attrs = gltf["accessors"]
    raw = base64.b64decode(gltf["buffers"][0]["uri"].split(",", 1)[1])
    image_view, faces_view, vertex_view = gltf["bufferViews"]
    offset = image_view["byteOffset"]
    image = Image.open(io.BytesIO(raw[offset:offset + image_view["byteLength"]])).convert("RGB")
    palette = np.asarray(image, dtype=np.float64) / 255
    palette = np.where(palette <= .04045, palette / 12.92, ((palette + .055) / 1.055) ** 2.4)
    indices = np.frombuffer(raw, "<u2", count=attrs[0]["count"], offset=faces_view["byteOffset"])
    vertex_count, stride = attrs[1]["count"], vertex_view["byteStride"]

    def attribute(i, count, dtype):
        return np.ndarray((vertex_count, count), dtype, raw,
                          vertex_view["byteOffset"] + attrs[i]["byteOffset"], (stride, 2))

    position = attribute(1, 3, "<i2")
    normal = attribute(2, 3, "<i2") / 32767
    uv = attribute(3, 2, "<u2") / 65535
    payload = dict(positions=(position / 32767).tolist(), normals=normal.tolist(),
                   indices=indices.tolist(), uv=uv.tolist())
    result = subprocess.run(["node", SIMPLIFY], input=json.dumps(payload), text=True,
                            stdout=subprocess.PIPE, check=True)
    reduced = json.loads(result.stdout)

    # Sample the same four palette texels the glTF texture filter blended, in linear RGB.
    xy = uv * image.size - .5
    x, y = np.floor(xy).astype(int).T
    fx, fy = (xy - np.floor(xy)).T[:, :, None]
    colors = (palette[y, x] * (1 - fx) + palette[y, x + 1] * fx) * (1 - fy)
    colors += (palette[y + 1, x] * (1 - fx) + palette[y + 1, x + 1] * fx) * fy
    colors = np.rint(colors * 255).astype(np.uint8)
    normals = np.rint(normal * 127).astype(np.int8)

    vertices = bytearray()
    vertex_ids, remap = {}, {}
    for i in dict.fromkeys(reduced):
        record = struct.pack("<3h2x3bx4B", *position[i], *normals[i], *colors[i], 255)
        if record not in vertex_ids:
            vertex_ids[record] = len(vertex_ids)
            vertices.extend(record)
        remap[i] = vertex_ids[record]
    faces = np.array([remap[i] for i in reduced], dtype="<u2").tobytes()
    aligned_faces = faces + bytes(-len(faces) % 4)
    data = aligned_faces + vertices
    gltf["bufferViews"] = [
        dict(buffer=0, byteOffset=0, byteLength=len(faces), target=34963),
        dict(buffer=0, byteOffset=len(aligned_faces), byteLength=len(vertices), byteStride=16, target=34962)
    ]
    attrs[0].update(bufferView=0, count=len(reduced))
    for item in attrs[1:]:
        item.update(bufferView=1, count=len(vertex_ids))
    attrs[2]["componentType"] = 5120
    attrs[3].update(type="VEC4", componentType=5121, byteOffset=12)
    primitive["attributes"]["COLOR_0"] = primitive["attributes"].pop("TEXCOORD_0")
    for key in ("images", "textures", "samplers"):
        gltf.pop(key)
    del gltf["materials"][0]["pbrMetallicRoughness"]["baseColorTexture"]
    gltf["extensionsUsed"] = gltf["extensionsRequired"] = ["KHR_mesh_quantization"]
    uri = "data:application/octet-stream;base64," + base64.b64encode(data).decode()
    gltf["buffers"] = [dict(byteLength=len(data), uri=uri)]
    output.write_text(json.dumps(gltf, separators=(",", ":")))
    print(f"{source.stem}: {len(reduced) // 3} triangles, {len(vertex_ids)} vertices")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    args.output.mkdir(parents=True, exist_ok=True)
    for name in MODELS:
        bake_model(args.source / (name + ".json"), args.output / (name + ".json"))
