"""Build the campus shuttle as an articulated, atlas-mapped glTF (metres, +Z forward)."""

import base64
import io
import json
import math
import struct
from pathlib import Path

from PIL import ImageDraw

from shuttle_livery import build_atlas

OUTPUT = Path(__file__).resolve().parents[1] / "models" / "shuttle.json"
HALF_WIDTH, HALF_LENGTH = 1.25, 5.0
SILL, EAVE, ROOF = 0.35, 2.89, 2.98
AXLES = (-2.8, 2.9)
TIRE_RADIUS, TIRE_SIDES = 0.49, 12


def uv(x, y):
    # glTF image coordinates start at the top left.
    return (x / 1024, y / 1024)


WHITE = uv(990, 740)


def side_uv(side, point):
    _, y, z = point
    u = 0.5 - side * z / (2 * HALF_LENGTH)
    return uv(1 + 1022 * u, (256 if side > 0 else 0) + 1 + 254 * (ROOF - y) / (ROOF - SILL))


def end_uv(end, point):
    x, y, _ = point
    return uv(
        (0 if end > 0 else 256) + 1 + 254 * (0.5 + end * x / (2 * HALF_WIDTH)),
        513 + 254 * (ROOF - y) / (ROOF - SILL),
    )


def roof_uv(point):
    x, _, z = point
    return uv(1 + 1022 * (0.5 + z / (2 * HALF_LENGTH)), 769 + 254 * (0.5 - x / (2 * HALF_WIDTH)))


class Mesh:
    def __init__(self):
        self.vertices = []
        self.indices = []
        self.lookup = {}

    def face(self, points, outward, uvs=None, tint=255):
        a, b, c = points[:3]
        u = [j - i for i, j in zip(a, b)]
        v = [j - i for i, j in zip(a, c)]
        n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]
        length = math.hypot(*n)
        if length < 1e-9:
            raise ValueError(f"Degenerate face: {points}")
        n = tuple(round(x / length, 6) for x in n)
        reverse = sum(x * y for x, y in zip(n, outward)) < 0
        if reverse:
            n = tuple(-x for x in n)
        ids = []
        for p, tex in zip(points, uvs or [WHITE] * len(points)):
            key = (tuple(round(x, 6) for x in p), n, tex, tint)
            if key not in self.lookup:
                self.lookup[key] = len(self.vertices)
                self.vertices.append(key)
            ids.append(self.lookup[key])
        if reverse:
            ids.reverse()
        for i in range(1, len(ids) - 1):
            self.indices.extend((ids[0], ids[i], ids[i + 1]))

    def box(self, center, size, tint):
        for axis in range(3):
            for sign in (-1, 1):
                points = []
                for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
                    p = list(center)
                    for k, s in ((axis, sign), ((axis + 1) % 3, a), ((axis + 2) % 3, b)):
                        p[k] += s * size[k] / 2
                    points.append(p)
                out = [0, 0, 0]
                out[axis] = sign
                self.face(points, out, tint=tint)


# Door bounds come from passenger_door() in shuttle_livery.py. Both use the original UV atlas.
def longitudinal(u):
    return ((u - 1) / 1022 - 0.5) * (2 * HALF_LENGTH)


DOORS = [(longitudinal(a), longitudinal(b)) for a, b in [(910, 989), (442, 551)]]
DOOR_TOP = ROOF - (39 - 1) / 254 * (ROOF - SILL)
DOOR_BOTTOM = ROOF - (251 - 1) / 254 * (ROOF - SILL)


def body(mesh):
    # Arch openings are part of the side outline. The liner extends inboard
    # to the floor, so no painted side panel passes through a wheel.
    w, end_width, end_z = HALF_WIDTH, 1.17, 4.92
    outline = [(-end_z, SILL)]
    for axle in AXLES:
        # Sample a semicircle from skirt to skirt; every strip has positive width.
        for i in range(11):
            a = -math.pi / 2 + math.pi * i / 10
            outline.append((axle + 0.585 * math.sin(a), SILL + 0.715 * math.cos(a)))
    outline.append((end_z, SILL))

    def side_end(y):
        return 4.89 - 0.11 * (y - SILL) / (EAVE - SILL)

    def side_point(x, y, z):
        return (x, y, side_end(y) if z == end_z else z)

    roof_tip = 4.75
    for side in (-1, 1):
        x = side * w
        side_outline = sorted(outline + ([(z, SILL) for bounds in DOORS for z in bounds] if side == -1 else []))
        for (za, ya), (zb, yb) in zip(side_outline, side_outline[1:]):
            door_strip = side == -1 and any(a <= za and zb <= b for a, b in DOORS)
            if door_strip:
                for low, high in ((SILL, DOOR_BOTTOM), (DOOR_TOP, EAVE)):
                    jamb = [(x, low, za), (x, low, zb), (x, high, zb), (x, high, za)]
                    mesh.face(jamb, (side, 0, 0), [side_uv(side, p) for p in jamb])
                continue
            face = [
                side_point(x, ya, za),
                side_point(x, yb, zb),
                side_point(x, EAVE, zb),
                side_point(x, EAVE, za),
            ]
            mesh.face(face, (side, 0, 0), [side_uv(side, p) for p in face])
            inner_x = side * 0.88
            mesh.face(
                [face[0], face[1], side_point(inner_x, yb, zb), side_point(inner_x, ya, za)],
                (0, -1, 0),
                tint=18,
            )
            # Dark inboard walls close the wheel wells when seen from a low camera.
            well = []
            if ya > SILL + 1e-5:
                well.append((inner_x, ya, za))
            if yb > SILL + 1e-5:
                well.append((inner_x, yb, zb))
            if well:
                well.extend([(inner_x, SILL, zb), (inner_x, SILL, za)])
                mesh.face(well, (side, 0, 0), tint=11)
        outer = [
            (x, EAVE, -end_z),
            (x, EAVE, side_end(EAVE)),
            (side * end_width, ROOF, roof_tip),
            (side * end_width, ROOF, -end_z),
        ]
        mesh.face(outer, (side, 1, 0), [side_uv(side, p) for p in outer])

        rear_corner = [
            (x, SILL, -end_z),
            (side * end_width, SILL, -5),
            (side * end_width, EAVE, -5),
            (x, EAVE, -end_z),
        ]
        mesh.face(rear_corner, (side, 0, -1), [side_uv(side, p) for p in rear_corner])
        cap = [rear_corner[3], rear_corner[2], (side * end_width, ROOF, -end_z)]
        mesh.face(cap, (side, 1, -1), [side_uv(side, p) for p in cap])

    back = [
        (x, y, -5) for x, y in ((-end_width, SILL), (end_width, SILL), (end_width, EAVE), (-end_width, EAVE))
    ]
    mesh.face(back, (0, 0, -1), [end_uv(-1, p) for p in back])
    rear_lip = [back[3], back[2], (end_width, ROOF, -end_z), (-end_width, ROOF, -end_z)]
    mesh.face(rear_lip, (0, 1, -1), [end_uv(-1, p) for p in rear_lip])
    mesh.face(
        [(-w, SILL, -end_z), (w, SILL, -end_z), (end_width, SILL, -5), (-end_width, SILL, -5)],
        (0, -1, 0),
        tint=18,
    )

    # The windshield rakes back above the belt line. Two narrow angled cheeks
    # wrap it into the sides; the broad central glass stays in one plane.
    rows = []
    nose_x = (-w, -end_width, -0.96, 0.96, end_width, w)
    for y, center_z in ((SILL, 4.98), (1.47, 5.0), (EAVE, 4.85)):
        nose_z = (side_end(y), center_z - 0.055, center_z, center_z, center_z - 0.055, side_end(y))
        rows.append([(x, y, z) for x, z in zip(nose_x, nose_z)])
    # The bumper underside meets the side skirts/floor along the same straight edge.
    mesh.face(rows[0], (0, -1, 0), tint=18)
    for lower, upper in zip(rows, rows[1:]):
        for i in range(len(nose_x) - 1):
            face = [lower[i], lower[i + 1], upper[i + 1], upper[i]]
            mesh.face(face, (0, 0, 1), [end_uv(1, p) for p in face])
    upper = rows[-1]
    for i in range(1, 4):
        lip = [upper[i], upper[i + 1], (nose_x[i + 1], ROOF, roof_tip), (nose_x[i], ROOF, roof_tip)]
        mesh.face(lip, (0, 1, 1), [end_uv(1, p) for p in lip])
    for side, i, j in ((-1, 0, 1), (1, 5, 4)):
        corner = [upper[i], upper[j], (side * end_width, ROOF, roof_tip)]
        mesh.face(corner, (side, 1, 1), [end_uv(1, p) for p in corner])
    mesh.face(
        [
            (-0.88, SILL, -end_z),
            (0.88, SILL, -end_z),
            (0.88, SILL, side_end(SILL)),
            (-0.88, SILL, side_end(SILL)),
        ],
        (0, -1, 0),
        tint=18,
    )
    roof = [
        (x, ROOF, z)
        for x, z in ((-end_width, -end_z), (end_width, -end_z), (end_width, roof_tip), (-end_width, roof_tip))
    ]
    mesh.face(roof, (0, 1, 0), [roof_uv(p) for p in roof])

    # One raised cover; the fan grilles and service hatches live in the roof UVs.
    top = [(x, 3.1, z) for x, z in ((-0.7, -2.51), (0.7, -2.51), (0.7, 0.01), (-0.7, 0.01))]
    mesh.face(top, (0, 1, 0), [roof_uv(p) for p in top])
    base = [(x, ROOF, z) for x, z in ((-0.75, -2.55), (0.75, -2.55), (0.75, 0.05), (-0.75, 0.05))]
    for i, out in enumerate(((0, 0, -1), (1, 0, 0), (0, 0, 1), (-1, 0, 0))):
        j = (i + 1) % 4
        mesh.face([base[i], base[j], top[j], top[i]], out, tint=130)

    for side in (-1, 1):
        # A fixed arm and a folded-edge housing read as mirrors at driving distance.
        mesh.box((side * 1.32, 2.48, 4.45), (0.19, 0.05, 0.06), 19)
        mesh.box((side * 1.41, 2.37, 4.45), (0.105, 0.28, 0.14), 17)


def disk_point(cx, angle, r):
    return (cx + r * math.sin(angle), 632 - r * math.cos(angle))


def paint_rims(atlas):
    draw = ImageDraw.Draw(atlas)
    for cx in (627, 857):

        def circle(x, y, r, fill):
            draw.ellipse((x - r, y - r, x + r, y + r), fill=fill)

        for radius, color in (
            (96, "#292d30"),
            (82, "#25282a"),
            (77, "#2f3132"),
            (70, "#27292b"),
            (64, "#818589"),
            (61, "#b5b8b7"),
            (57, "#939898"),
            (49, "#697173"),
        ):
            circle(cx, 632, radius, color)
        for i in range(10):
            a = math.tau * i / 10
            x, y = disk_point(cx, a, 48)
            circle(x, y, 6, "#373e43")
            x, y = disk_point(cx, a, 25)
            circle(x, y, 3, "#d2d3cf")
        circle(cx, 632, 19, "#abb0b0" if cx == 627 else "#747d80")
        circle(cx, 632, 14, "#999d9b" if cx == 627 else "#5c6368")


def wheel(mesh, side, axle):
    n = TIRE_SIDES
    angles = [math.tau * i / n for i in range(n)]

    def ring(x, radius):
        return [(side * x, TIRE_RADIUS + radius * math.cos(a), axle + radius * math.sin(a)) for a in angles]

    rings = [
        ring(x, r) for x, r in ((0.915, 0.438), (0.96, TIRE_RADIUS), (1.20, TIRE_RADIUS), (1.245, 0.445))
    ]
    for a, b, tint in zip(rings, rings[1:], (11, 9, 13)):
        for i in range(n):
            j = (i + 1) % n
            angle = angles[i] + math.pi / n
            mesh.face([a[i], a[j], b[j], b[i]], (0, math.cos(angle), math.sin(angle)), tint=tint)
    # A flat wheel face carries the rim, hub and vent pattern.
    cx = 627 if axle > 0 else 857
    mesh.face(rings[-1], (side, 0, 0), [uv(*disk_point(cx, a, 94)) for a in angles])
    mesh.face(rings[0], (-side, 0, 0), tint=11)


def door_leaves():
    for gate, (a, b) in enumerate(DOORS):
        center = (a + b) / 2
        for side, pivot in [(-1, a), (1, b)]:
            name = f"bus-door-{gate}-{side}"
            leaf = Mesh()
            # Pivot-local geometry and unchanged absolute UVs reproduce the original closed livery.
            corners = [(-HALF_WIDTH, y, z) for z, y in (
                (pivot, DOOR_BOTTOM), (center, DOOR_BOTTOM), (center, DOOR_TOP), (pivot, DOOR_TOP))]
            local = [(0, p[1] - DOOR_BOTTOM, p[2] - pivot) for p in corners]
            leaf.face(local, (-1, 0, 0), [side_uv(-1,p) for p in corners])
            inside = [(0.045, y, z) for _, y, z in local]
            leaf.face(inside, (1, 0, 0), [side_uv(-1,p) for p in corners], tint=192)
            for i, out in enumerate([(0,-1,0), (0,0,-side), (0,1,0), (0,0,side)]):
                j = (i+1)%4
                leaf.face([local[i], local[j], inside[j], inside[i]], out, tint=46)
            yield name, leaf, [-HALF_WIDTH, DOOR_BOTTOM, pivot]


def write_gltf(mesh, atlas):
    data = bytearray()
    views, accessors = [], []

    def attribute(rows, fmt, component, kind, target, **extra):
        while len(data) % 4:
            data.append(0)
        start = len(data)
        pack = struct.Struct("<" + fmt).pack
        for row in rows:
            data.extend(pack(*row))
        views.append(dict(buffer=0, byteOffset=start, byteLength=len(data) - start, target=target))
        accessors.append(
            dict(bufferView=len(views) - 1, componentType=component, count=len(rows), type=kind, **extra)
        )
        return len(accessors) - 1

    meshes, nodes = [], []
    for name, piece, pivot in [("body", mesh, [0,0,0]), *door_leaves()]:
        pos, norm, tex, tint = zip(*piece.vertices)
        xyz = list(zip(*pos))
        attributes = {
            "POSITION": attribute(
                pos, "3f", 5126, "VEC3", 34962, min=list(map(min, xyz)), max=list(map(max, xyz))
            ),
            "NORMAL": attribute(norm, "3f", 5126, "VEC3", 34962),
            "TEXCOORD_0": attribute(tex, "2f", 5126, "VEC2", 34962),
            "COLOR_0": attribute([(v, v, v, 255) for v in tint], "4B", 5121, "VEC4", 34962, normalized=True),
        }
        idx = attribute([(v,) for v in piece.indices], "H", 5123, "SCALAR", 34963)

        nodes.append(dict(name=name, mesh=len(meshes), translation=pivot))
        meshes.append(dict(name=name, primitives=[dict(attributes=attributes,indices=idx,material=0)]))

    def encoded(data):
        return base64.b64encode(data).decode("ascii")

    image = io.BytesIO()
    atlas.save(image, "PNG", optimize=True)
    gltf = dict(
        asset=dict(version="2.0", generator="tools/build_shuttle.py"),
        buffers=[dict(byteLength=len(data), uri="data:application/octet-stream;base64," + encoded(data))],
        bufferViews=views,
        accessors=accessors,
        images=[dict(uri="data:image/png;base64," + encoded(image.getvalue()))],
        samplers=[dict(wrapS=33071, wrapT=33071)],
        textures=[dict(sampler=0, source=0)],
        materials=[
            dict(
                pbrMetallicRoughness=dict(
                    baseColorTexture=dict(index=0), metallicFactor=0, roughnessFactor=0.64
                )
            )
        ],
        meshes=meshes,
        nodes=nodes,
        scenes=[dict(nodes=list(range(len(nodes))))],
        scene=0,
    )
    OUTPUT.write_text(json.dumps(gltf, separators=(",", ":")) + "\n")


if __name__ == "__main__":
    mesh = Mesh()
    body(mesh)
    for axle in AXLES:
        for side in (-1, 1):
            wheel(mesh, side, axle)
    triangles = (len(mesh.indices) + sum(len(leaf.indices) for _,leaf,_ in door_leaves())) // 3
    if triangles >= 1000:
        raise ValueError(f"Shuttle exceeds its 999-triangle budget: {triangles}")
    atlas = build_atlas()
    paint_rims(atlas)
    write_gltf(mesh, atlas)
    print(
        f"{OUTPUT.name}: {triangles} triangles, {len(mesh.vertices)} vertices, {OUTPUT.stat().st_size:,} bytes"
    )
