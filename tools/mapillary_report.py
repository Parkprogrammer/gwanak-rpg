#!/usr/bin/env python3
"""Validate per-campus dry runs and summarize fresh metadata, not photo reviews."""
import hashlib
import json
import math
import sys
from pathlib import Path

def load(path):
    return json.loads(Path(path).read_text(encoding="utf-8"))

def validate(campus, dry, region):
    origin = campus["origin"]
    if len(origin) != 2 or not all(math.isfinite(x) for x in origin):
        raise ValueError("Invalid campus origin")
    if not (-180 <= origin[0] <= 180 and -90 <= origin[1] <= 90):
        raise ValueError("Invalid longitude/latitude")
    if region == "yeongeon" and campus.get("campus") != region:
        raise ValueError("Wrong region: expected Yeongeon map")
    if region == "gwanak" and campus.get("campus") == "yeongeon":
        raise ValueError("Wrong region: expected Gwanak map")
    if not campus["b"] or not campus["r"]:
        raise ValueError("Missing buildings or roads")
    samples = dry["samples"]
    if not 0 < dry["queries"] == len(samples):
        raise ValueError("No road samples or inconsistent count")
    for lon, lat in samples:
        if not (math.isfinite(lon) and math.isfinite(lat)
                and abs(lon-origin[0]) < .2 and abs(lat-origin[1]) < .2):
            raise ValueError("Sample outside campus coordinate frame")
    return len(samples)

def validate_inventory(campus, dry, data, region, campus_sha256):
    """Bind a fresh inventory to the exact map and query plan used in this job."""
    validate(campus, dry, region)
    if dry.get("campus_sha256") != campus_sha256 or data.get("campus_sha256") != campus_sha256:
        raise ValueError("Fresh inventory or dry run differs from campus file hash")
    if data.get("samples") != dry["samples"]:
        raise ValueError("Fresh inventory sample coordinates differ from dry run")
    if data.get("query_count") != dry["queries"]:
        raise ValueError("Fresh inventory query count differs from dry run")
    selected = set(dry["buildings"])
    expected = [(b.get("d"), b.get("n"), b["c"]) for b in campus["b"]
                if b.get("c") and (region == "yeongeon" or b.get("d") in selected)]
    actual = [(b.get("building"), b.get("name"), b.get("center"))
              for b in data["buildings"]]
    if len(expected) != len(dry["buildings"]) or [b[0] for b in expected] != dry["buildings"]:
        raise ValueError("Dry run building list differs from campus selection")
    if actual != expected:
        raise ValueError("Fresh inventory building list differs from current campus map")
    return len(actual)

def summarize(data, region):
    queries, images = data["query_count"], data["unique_images"]
    if data.get("provider") != "Mapillary" or type(queries) is not int or type(images) is not int or queries <= 0 or images < 0:
        raise ValueError("Invalid fresh inventory")
    buildings = data["buildings"]
    covered = sum(bool(b["candidates"]) for b in buildings)
    ids = {c["id"] for b in buildings for c in b["candidates"]}
    if len(ids) > images:
        raise ValueError("Candidate IDs exceed returned image count")
    status = "metadata collected" if images else "API responded; no images returned (coverage unknown)"
    lines = [f"# {region}: {status}", f"Queries: {queries}; unique image IDs: {images}",
             f"Buildings with candidates: {covered}/{len(buildings)}",
             "Photo viewing / facade review: not performed by this workflow.",
             "| Building | Candidates | Review |", "|---|---:|---|"]
    for b in buildings:
        # Keep unnumbered neighborhood buildings distinguishable by center.
        label = str(b.get("building") or b.get("name") or b.get("center")).replace("|", "/").replace("\\n", " ")
        lines.append(f"| {label} | {len(b['candidates'])} | Unreviewed |")
    return "\n".join(lines)

def main():
    mode = sys.argv[1]
    if mode == "validate":
        print("Validated road samples:", validate(load(sys.argv[2]), load(sys.argv[3]), sys.argv[4]))
    elif mode == "report":
        data = load(sys.argv[2])
        if len(sys.argv) == 6:
            campus_bytes = Path(sys.argv[4]).read_bytes()
            validate_inventory(json.loads(campus_bytes), load(sys.argv[5]), data, sys.argv[3],
                               hashlib.sha256(campus_bytes).hexdigest())
        elif len(sys.argv) != 4:
            raise SystemExit("report requires both campus and dry-run paths, or neither")
        print(summarize(data, sys.argv[3]))
    else:
        raise SystemExit("Unknown report mode")

if __name__ == "__main__":
    main()
