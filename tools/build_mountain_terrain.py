"""Create a walkable TIN from Seoul's public 1:5,000 contours and spot heights.

python -m pip install numpy scipy pyshp pyproj rasterio Pillow meshoptimizer zopfli==0.4.3
python tools/build_mountain_terrain.py --cache /tmp/gwanak-relief
"""

import argparse
import hashlib
import json
from io import BytesIO
import math
from pathlib import Path
import shutil
import struct
import tempfile
from urllib.parse import urlencode
from urllib.request import Request, urlopen
from zipfile import ZipFile

import meshoptimizer as meshopt
import numpy as np
from PIL import Image, ImageDraw
from pyproj import CRS, Transformer
import rasterio
from rasterio.enums import Resampling
from rasterio.windows import from_bounds
from scipy.interpolate import LinearNDInterpolator, RegularGridInterpolator, RBFInterpolator
from scipy.ndimage import distance_transform_edt, map_coordinates
from scipy.spatial import Delaunay, cKDTree
import shapefile
import zopfli.gzip

from build_landcover import SOURCE as COVER
from build_surrounding_terrain import ROOT, heights, perimeter

RADIUS = 3000
ARCHIVES = {
    1: "0243111efc7bc30a03b992e92c419c9a9e891bc7df3094ffe0abf85dae24f44c",
    2: "4fbe3c7e061b5974e7403ec116855304ed8ae321eebcc0d12c31ca8fb7be30bf",
}
DOWNLOAD = "https://datafile.seoul.go.kr/bigfile/iot/inf/nio_download.do?useCache=false"


def smooth(x):
    t = np.clip(x, 0, 1)
    return t * t * (3 - 2 * t)


def archive(cache, edition):
    path = cache / f"seoul{edition}.zip"
    folder = cache / f"seoul-survey-{edition}"
    folder.mkdir(exist_ok=True)
    if not path.exists():
        req = Request(DOWNLOAD, data=urlencode(dict(infId="OA-22241", infSeq=1, seq=edition)).encode())
        with tempfile.TemporaryDirectory(dir=cache) as tmp:
            dest = Path(tmp) / path.name
            with urlopen(req, timeout=150) as r, dest.open("wb") as f:
                shutil.copyfileobj(r, f)
            dest.replace(path)
    if hashlib.sha256(path.read_bytes()).hexdigest() != ARCHIVES[edition]:
        raise ValueError("Seoul Open Data Archive has changed. Verify the source edition.")
    with ZipFile(path) as data:
        for name in data.namelist():
            file = Path(name)
            if file.suffix not in {".shp", ".shx", ".dbf", ".prj"}:
                continue
            (folder / file.name).write_bytes(data.read(name))
    return folder


def read_survey(cache, origin, scale, bounds):
    lon, lat = origin
    kx, kz = scale
    west, north, east, south = bounds
    crs = CRS.from_wkt((cache / "N3L_F001.prj").read_text())
    project = Transformer.from_crs(crs, 4326, always_xy=True)
    inward = Transformer.from_crs(4326, crs, always_xy=True)
    bbox = inward.transform_bounds(
        lon + (west - 160) / kx,
        lat - (south + 160) / kz,
        lon + (east + 160) / kx,
        lat - (north - 160) / kz,
    )
    lines, spots = [], []
    for filename, features in [("N3L_F001", lines), ("N3P_F002", spots)]:
        with shapefile.Reader(str(cache / filename), encoding="cp949") as src:
            for feature in src.iterShapeRecords(bbox=bbox):
                xy = np.asarray(feature.shape.points)
                # Thin oversampled line strings by chainage, independently for each part.
                if features is lines:
                    verts = []
                    for part in np.split(xy, feature.shape.parts[1:]):
                        if not len(part):
                            continue
                        dist = np.r_[0.0, np.cumsum(np.linalg.norm(np.diff(part, axis=0), axis=1))]
                        ind = np.searchsorted(dist, np.arange(0, dist[-1], 6))
                        verts.append(part[np.unique(np.r_[ind, len(part) - 1].astype(int))])
                    xy = np.vstack(verts)
                x, y = project.transform(xy[:, 0], xy[:, 1])
                pts = np.column_stack(
                    ((x - lon) * kx, (lat - y) * kz, np.full(len(x), feature.record.HEIGHT))
                )
                use = (
                    (pts[:, 0] >= west - 150)
                    & (pts[:, 0] <= east + 150)
                    & (pts[:, 1] >= north - 150)
                    & (pts[:, 1] <= south + 150)
                )
                if use.any():
                    features.append(pts[use])
    return np.vstack(lines), np.vstack(spots)


def topo(cache, origin, scale, bounds, lines, spots):
    # The city-boundary clips individual contour lines. Fill gaps with DSM samples
    # before forming the TIN so a triangle cannot span a valley outside the survey.
    w, n, e, s = bounds
    x = np.arange(w - 180, e + 220, 24.0)
    z = np.arange(n - 180, s + 220, 24.0)
    xx, zz = np.meshgrid(x, z)
    raw = heights(origin[0] + xx / scale[0], origin[1] - zz / scale[1], cache)
    dsm = RegularGridInterpolator((z, x), raw)
    candidates = np.column_stack((xx.ravel(), zz.ravel()))
    survey = np.vstack((spots, lines))
    _, keep = np.unique(np.round(survey[:, :2], 2), axis=0, return_index=True)
    survey = survey[keep]
    tree = cKDTree(survey[:, :2])
    dist, nearest = tree.query(candidates)
    mask = dist > 28
    near = survey[nearest[mask]]
    delta = near[:, 2] - dsm(near[:, [1, 0]])
    fill = np.column_stack(
        (candidates[mask], raw.ravel()[mask] + delta * (1 - smooth((dist[mask] - 28) / 110)))
    )
    pts = np.vstack((survey, fill))
    planar = LinearNDInterpolator(pts[:, :2], pts[:, 2])
    # Three vertices of one curving contour can bound a sizeable triangle on
    # the crest of a narrow spur. A planar TIN makes such triangles horizontal.
    # Use a local thin-plate spline from the same observed lines and benchmarks
    # around the two summit rocks, tapering back onto the ordinary TIN.
    sx = np.arange(900, 1371, 2.0)
    sz = np.arange(1520, 2421, 2.0)
    local = survey[
        (survey[:, 0] > sx[0] - 50)
        & (survey[:, 0] < sx[-1] + 50)
        & (survey[:, 1] > sz[0] - 50)
        & (survey[:, 1] < sz[-1] + 50)
    ]
    rx, rz = np.meshgrid(sx, sz)
    samples = np.column_stack((rx.ravel(), rz.ravel()))
    # Neighbourhoods that straddle multiple 5 m contours resolve the shoulders
    # between successive U-shaped lines. Spline units and smoothing are metres.
    fit = RBFInterpolator(local[:, :2], local[:, 2], neighbors=48, smoothing=0.015)
    grid = fit(samples).reshape(rz.shape)
    curved = RegularGridInterpolator((sz, sx), grid)
    ceiling = local[:, 2].max()

    def interpolated(x, z):
        y = planar(x, z)
        active = (x > sx[0]) & (x < sx[-1]) & (z > sz[0]) & (z < sz[-1]) & (y > 500)
        if active.any():
            xx, zz = x[active], z[active]
            weight = smooth(
                np.minimum.reduce((xx - sx[0], sx[-1] - xx, zz - sz[0], sz[-1] - zz)) / 35
            ) * smooth((y[active] - 500) / 45)
            h = curved(np.column_stack((zz, xx)))
            y[active] = np.minimum(y[active] + weight * np.clip(h - y[active], -2.5, 2.5), ceiling)
        return y

    return interpolated


def crop_cover(bounds, origin, scale, source, path):
    w, n, e, s = bounds
    extent = (
        origin[0] + w / scale[0],
        origin[1] - s / scale[1],
        origin[0] + e / scale[0],
        origin[1] - n / scale[1],
    )
    with rasterio.Env(GDAL_DISABLE_READDIR_ON_OPEN="EMPTY_DIR"), rasterio.open(source) as src:
        win = from_bounds(*extent, src.transform)
        img = src.read(
            1, window=win, out_shape=(round(win.height), round(win.width)), resampling=Resampling.nearest
        )
    Image.fromarray(img).save(path, optimize=True)


def campus_heights(d, sample, survey):
    n = d["hm"]["n"]
    x0, z0, x1, z1 = d["bounds"]
    xx, zz = np.meshgrid(np.linspace(x0, x1, n), np.linspace(z0, z1, n))
    previous = np.array(d["hm"]["v"]).reshape(n, n)
    built = Image.new("L", (n, n))
    draw = ImageDraw.Draw(built)

    def pixels(feat):
        return [
            (round((x - x0) * (n - 1) / (x1 - x0)), round((z - z0) * (n - 1) / (z1 - z0)))
            for x, z in feat["p"]
        ]

    for b in d["b"]:
        if len(b["p"]) >= 3:
            draw.polygon(pixels(b), fill=255)
    for road in d["r"]:
        if road["t"] not in {"path", "track", "steps"}:
            draw.line(pixels(road), fill=255, width=2)
    for area in d["a"]:
        if area["t"] in {
            "pitch",
            "parking",
            "track",
            "water",
            "park",
            "grass",
            "stadium",
            "swimming_pool",
            "garden",
        }:
            draw.polygon(pixels(area), fill=255)
    distance = distance_transform_edt(
        np.asarray(built) == 0, sampling=((z1 - z0) / (n - 1), (x1 - x0) / (n - 1))
    )
    weight = smooth((distance - 45) / 85)
    corrected = previous + weight * (sample(xx, zz) - previous)

    # The old urban DEM includes roofs. At 301 and 302 it places a 20–38 m
    # hill directly beneath the facade. Inside the campus use only bare-earth
    # contours and spot heights for the built area, including approach roads.
    # No DSM infill inside a building: interpolate between surveyed ground
    # around its perimeter. Feather sites with sparse controls and join the
    # perimeter to the surrounding mountain mesh without moving the seam.
    nearby = survey[(survey[:, 0] > x0 - 180) & (survey[:, 0] < x1 + 180)
                    & (survey[:, 1] > z0 - 180) & (survey[:, 1] < z1 + 180)]
    _, keep = np.unique(np.round(nearby[:, :2], 2), axis=0, return_index=True)
    nearby = nearby[keep]
    coords = np.column_stack((xx.ravel(), zz.ravel()))
    nearest = cKDTree(nearby[:, :2]).query(coords)[0].reshape(xx.shape)
    ground = LinearNDInterpolator(nearby[:, :2], nearby[:, 2])(coords).reshape(xx.shape)
    margin = np.minimum.reduce((xx - x0, x1 - xx, zz - z0, z1 - zz))
    confidence = (1 - weight) * (1 - smooth((nearest - 45) / 65)) * smooth(margin / 60)
    corrected += confidence * (np.where(np.isfinite(ground), ground, corrected) - corrected)
    # Store signed decimetre deltas against the campus grid.
    delta = np.rint((corrected - previous) * 10).astype("<i2")
    return previous + delta * 0.1, delta


def adaptive_tile(x, z, sample, forced, interior, boundary):
    # Separate Delaunay triangulations with identical vertices on their common edges.
    # Interior candidates are sampled every ~8 m and include native survey heights.
    xx, zz = np.meshgrid(x[1:-1], z[1:-1])
    candidates = np.column_stack((xx.ravel(), zz.ravel()))
    rx = np.arange(max(x[0] + 1.0, 940.0), min(x[-1], 1340.0), 1.6)
    rz = np.arange(max(z[0] + 1.0, 1570.0), min(z[-1], 2370.0), 1.6)
    fx, fz = np.meshgrid(rx, rz)
    refine = np.column_stack((fx.ravel(), fz.ravel()))
    candidates = np.vstack([candidates, interior[:, :2], refine])
    target = sample(candidates[:, 0], candidates[:, 1])
    use = np.zeros(len(candidates), dtype=bool)
    initial = np.zeros(xx.shape, dtype=bool)
    initial[::12, ::12] = True
    use[: xx.size] = initial.ravel()
    surveyed = slice(xx.size, xx.size + len(interior))
    use[surveyed] = True
    # Preserve original surveyed elevations inside the spline field (outside it
    # sample() is also responsible for the campus and far-horizon transitions).
    summit_controls = (
        (interior[:, 0] > 935)
        & (interior[:, 0] < 1335)
        & (interior[:, 1] > 1555)
        & (interior[:, 1] < 2385)
        & (interior[:, 2] > 545)
    )
    target[xx.size + np.flatnonzero(summit_controls)] = interior[summit_controls, 2]
    refined = np.zeros(len(target), dtype=bool)
    refined[xx.size + len(interior) :] = target[xx.size + len(interior) :] > 545
    tolerance = np.where(refined, 0.12, 1.8)
    fixed = np.unique(np.round(forced, 5), axis=0)
    fixed_h = boundary(fixed[:, 0], fixed[:, 1])
    for spacing in (64, 32, 16, 8, 8, 4, 2, 1.6):
        nodes = np.vstack((fixed, candidates[use]))
        vals = np.r_[fixed_h, target[use]]
        tin = Delaunay(nodes)
        actual = LinearNDInterpolator(tin, vals)(candidates)
        errors = np.abs(actual - target)
        select = np.flatnonzero((errors > tolerance) & ~use & (refined | (spacing >= 8)))
        if not select.size:
            break
        # Add just the worst residual in each cell, then re-evaluate the changed TIN.
        cell = ((candidates[select, 1] - z[0]) // spacing).astype(int) * 10000 + (
            (candidates[select, 0] - x[0]) // spacing
        ).astype(int)
        order = np.lexsort((-errors[select], cell))
        _, first = np.unique(cell[order], return_index=True)
        use[select[order[first]]] = True
    nodes = np.vstack((fixed, candidates[use]))
    vals = np.r_[fixed_h, target[use]]
    tin = Delaunay(nodes)
    # scipy returns CCW in the XZ plane. Reverse winding for upward normals.
    return np.column_stack((nodes[:, 0], vals, nodes[:, 1])), tin.simplices[:, [0, 2, 1]]


def encode_faces(stream):
    # Matching an oppositely wound edge gives us two of a triangle's three
    # indices, in their original slots. A tag of zero stores three literals.
    tags, literals = bytearray(), bytearray()
    recent = {}
    next_vertex = 0
    for base in range(0, len(stream), 3):
        face = stream[base:base + 3].tolist()
        distance, slot = min(
            (base - recent.get((face[(j + 1) % 3], face[j]), -65), j) for j in range(3)
        )
        if distance <= 64:
            tags.append(1 + 3 * (distance - 1) + slot)
            explicit = (face[(slot + 2) % 3],)
        else:
            tags.append(0)
            explicit = face
        for vertex in explicit:
            delta = next_vertex - vertex
            value = 2 * delta if delta >= 0 else -2 * delta - 1
            while value >= 128:
                literals.append((value & 127) | 128)
                value >>= 7
            literals.append(value)
            next_vertex = max(next_vertex, vertex + 1)
        for j in range(3):
            recent[(face[j], face[(j + 1) % 3])] = base + j
    return tags, literals


def write_terrain(path, pts, fine, coarse, sizes, delta, bounds):
    payload = BytesIO()
    payload.write(struct.pack(
        "<4sIIIII4f", b"GWM3", len(pts), len(fine), len(coarse), len(sizes), len(delta), *bounds
    ))
    payload.write(np.asarray(sizes, dtype="<u4").tobytes())
    # Adjacent bytes in a plane have the same significance and coordinate.
    # The transpose is reversible even for irregular surveyed points.
    payload.write(pts.view("u1").reshape(-1, 12).T.tobytes())
    payload.write(delta.tobytes())
    for stream in (fine, coarse):
        tags, literals = encode_faces(stream)
        payload.write(tags)
        payload.write(literals)
    path.write_bytes(zopfli.gzip.compress(payload.getvalue(), numiterations=5))


def pack_terrain(path, vertices, faces, delta, bounds):
    # Tiles keep a separate collision index. Lock the actual boundary edges when
    # simplifying the distant mesh so neighbouring LODs meet without skirts.
    center = vertices[faces].mean(axis=1)
    chunks = np.floor((center[:, [0, 2]] - np.array(bounds[:2])) / 460).astype(int)
    keys = chunks[:, 0] + chunks[:, 1] * 100
    order = np.argsort(keys, kind="stable")
    batches = np.split(order, np.flatnonzero(np.diff(keys[order])) + 1)
    fine, coarse, sizes = [], [], []
    for batch in batches:
        ix = np.ascontiguousarray(faces[batch].ravel(), dtype="uint32")
        used, local = np.unique(ix, return_inverse=True)
        local = local.astype("uint32")
        tile_vertices = np.ascontiguousarray(vertices[used])
        reduced = np.empty_like(local)
        count = meshopt.simplify(
            reduced,
            local,
            tile_vertices,
            target_index_count=len(ix) // 10,
            target_error=4.0,
            options=meshopt.SIMPLIFY_LOCK_BORDER | meshopt.SIMPLIFY_ERROR_ABSOLUTE,
        )
        dst = np.empty_like(local)
        meshopt.optimize_vertex_cache(dst, local, vertex_count=len(used))
        fine.append(used[dst])
        coarse.append(used[reduced[:count]])
        sizes.append((len(ix), count))
    fine = np.concatenate(fine)
    coarse = np.concatenate(coarse)
    # First-use vertex order and signed index deltas compress especially well on grid TINs.
    _, first = np.unique(fine, return_index=True)
    sequence = fine[np.sort(first)]
    translate = np.empty(len(vertices), dtype="<u4")
    translate[sequence] = np.arange(len(sequence))
    fine, coarse = translate[fine], translate[coarse]
    pts = np.ascontiguousarray(vertices[sequence], dtype="<f4")
    write_terrain(path, pts, fine, coarse, sizes, delta, bounds)
    print(f"{len(sizes)} chunks; far LOD {len(coarse) // 3:,} triangles; {path.stat().st_size:,} bytes")


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--cache", type=Path, required=True)
    p.add_argument("--worldcover", default=COVER)
    args = p.parse_args()
    args.cache.mkdir(parents=True, exist_ok=True)
    dest = ROOT / "terrain"
    campus = json.loads((ROOT / "campus.json").read_text())
    scale = json.loads((ROOT / "field-map.json").read_text())["k"]
    x0, z0, x1, z1 = campus["bounds"]
    outer = np.array([x0 - RADIUS, z0 - RADIUS, x1 + RADIUS, z1 + RADIUS])
    w, n, e, s = outer
    new, old = [read_survey(archive(args.cache, i), campus["origin"], scale, outer) for i in (2, 1)]
    # The 2025 copy is clipped to the municipal border. Neighbouring map sheets
    # from the 2023 archive cover the second summit rock, Yeonjuam and Samseongsan.
    # Prefer the new survey wherever features overlap within a sampling interval.
    lines, spots = [
        np.vstack((latest, older[cKDTree(latest[:, :2]).query(older[:, :2])[0] > 6]))
        for latest, older in zip(new, old)
    ]
    crags = lines[
        (lines[:, 2] > 580)
        & (lines[:, 0] > 820)
        & (lines[:, 0] < 1380)
        & (lines[:, 1] > 1550)
        & (lines[:, 1] < 2360)
    ]
    control = np.vstack((spots, crags))
    print(f"{len(lines):,} contour vertices, {len(spots):,} surveyed spot heights", flush=True)
    surface = topo(args.cache, campus["origin"], scale, outer, lines, spots)
    campus_h, delta = campus_heights(campus, surface, np.vstack((new[1], new[0])))
    size = campus["hm"]["n"]
    inner = campus["bounds"]
    # The horizon mesh has 180 vertices per rectangular side. Share every one
    # of them and interpolate additional boundary samples on the same straight edges.
    raw = (dest / "gwanak-relief.bin").read_bytes()
    magic, side, rings, _ = struct.unpack_from("<4sHHH", raw)
    assert magic == b"GWK2" and side == size - 1
    radii = np.frombuffer(raw, dtype="<u2", count=rings, offset=10)
    ri = np.flatnonzero(radii == RADIUS).item()
    rimh = np.frombuffer(raw, dtype="<i2", offset=10 + 2 * rings).reshape(rings, side * 4)[ri] * 0.1
    rim = perimeter(inner, side, RADIUS)

    def sample(x, z):
        y = surface(x, z)
        cx, cz = np.clip(x, x0, x1), np.clip(z, z0, z1)
        dist = np.maximum(abs(cx - x), abs(cz - z))
        edge = dist < 60
        if np.any(edge):
            indices = [(cz[edge] - z0) / (z1 - z0) * side, (cx[edge] - x0) / (x1 - x0) * side]
            cap = map_coordinates(campus_h, indices, order=1, mode="nearest")
            # Only bias by the model mismatch across the seam; keep the hillside grade.
            y[edge] += (cap - surface(cx[edge], cz[edge])) * (1 - smooth(dist[edge] / 60))
        # Ease the surveyed surface onto the less detailed far-horizon DSM.
        for a, b, c, h in [(x, w, z, 3), (x, e, z, 1), (z, n, x, 0), (z, s, x, 2)]:
            outer_dist = abs(a - b)
            near = outer_dist < 80
            if not near.any():
                continue
            ring = np.r_[np.arange(h * side, (h + 1) * side), ((h + 1) * side) % (4 * side)]
            axis = 1 if h % 2 else 0
            line = rim[ring, axis]
            ys = rimh[ring]
            if line[0] > line[-1]:
                line, ys = line[::-1], ys[::-1]
            boundary = np.interp(c[near], line, ys)
            edge_y = (
                surface(np.full(near.sum(), b), c[near])
                if h % 2
                else surface(c[near], np.full(near.sum(), b))
            )
            y[near] += (boundary - edge_y) * (1 - smooth(outer_dist[near] / 80))
        return y

    def edge_points(a, b, axis, orth):
        lo, hi = min(a, b), max(a, b)
        coords = list(np.linspace(lo, hi, round((hi - lo) / 12) + 1))
        if orth in ((n, s) if axis == 0 else (w, e)):
            coords.extend(rim[(rim[:, 1 - axis] == orth), axis])
        if orth in ((z0, z1) if axis == 0 else (x0, x1)):
            start, end = (x0, x1) if axis == 0 else (z0, z1)
            if lo == start and hi == end:
                coords = list(np.linspace(start, end, size))
        arr = np.array(sorted(set(round(v, 5) for v in coords if lo - 1e-6 <= v <= hi + 1e-6)))
        return (
            np.column_stack((arr, np.full_like(arr, orth)))
            if axis == 0
            else np.column_stack((np.full_like(arr, orth), arr))
        )

    def seam(x, z):
        y = sample(x, z)
        # Exact horizon interpolation at corners where two outer feather bands meet.
        for a, b, c, h in [(x, w, z, 3), (x, e, z, 1), (z, n, x, 0), (z, s, x, 2)]:
            mask = np.isclose(a, b, rtol=0, atol=0.00002)
            if mask.any():
                ids = np.r_[np.arange(h * side, (h + 1) * side), ((h + 1) * side) % (4 * side)]
                axis = 1 if h % 2 else 0
                order = np.argsort(rim[ids, axis])
                y[mask] = np.interp(c[mask], rim[ids[order], axis], rimh[ids[order]])
        return y

    nodes, tris = [], []
    for left, right in zip([w, x0, x1], [x0, x1, e]):
        for top, bottom in zip([n, z0, z1], [z0, z1, s]):
            if left == x0 and top == z0:
                continue
            fixed = np.vstack(
                (
                    edge_points(left, right, 0, top),
                    edge_points(left, right, 0, bottom),
                    edge_points(top, bottom, 1, left),
                    edge_points(top, bottom, 1, right),
                )
            )
            axes = [
                np.linspace(a, b, math.ceil((b - a) / 8) + 1) for a, b in [(left, right), (top, bottom)]
            ]
            points = control[
                (control[:, 0] > left + 0.02)
                & (control[:, 0] < right - 0.02)
                & (control[:, 1] > top + 0.02)
                & (control[:, 1] < bottom - 0.02),
                :,
            ]
            node, tri = adaptive_tile(*axes, sample, fixed, points, seam)
            tris.append(tri + sum(map(len, nodes)))
            nodes.append(node)
    # Weld common edges for smooth shading and avoid cracks from quantisation.
    all_nodes = np.vstack(nodes)
    _, keep, inverse = np.unique(
        np.round(all_nodes[:, [0, 2]], 4), axis=0, return_index=True, return_inverse=True
    )
    vertices = all_nodes[keep].astype("<f4")
    faces = inverse[np.vstack(tris)].astype("<u4")
    if not np.isfinite(vertices).all():
        raise ValueError("Gap in surface sampling")
    with tempfile.TemporaryDirectory(dir=dest) as tmp:
        built = Path(tmp) / "gwanak-mountain-v3.bin.gz"
        pack_terrain(built, vertices, faces, delta, outer)
        built.replace(dest / built.name)
    crop_cover(outer, campus["origin"], scale, args.worldcover, dest / "gwanak-landcover.png")
    print(
        f"{len(vertices):,} vertices, {len(faces):,} faces, {delta.nonzero()[0].size} corrected campus samples, "
        f"highest {vertices[:, 1].max():.2f} m",
        flush=True,
    )


if __name__ == "__main__":
    main()
