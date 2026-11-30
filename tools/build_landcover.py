"""Crop ESA WorldCover classes to campus.json's north-up, metre-based map.

Requires rasterio and Pillow. Optionally pass a downloaded source GeoTIFF.
"""
import argparse
import json
import math
from pathlib import Path

import rasterio
from PIL import Image
from rasterio.enums import Resampling
from rasterio.windows import from_bounds

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ("https://esa-worldcover.s3.eu-central-1.amazonaws.com/v200/2021/map/"
          "ESA_WorldCover_10m_2021_v200_N36E126_Map.tif")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", default=SOURCE, nargs="?")
    args = parser.parse_args()
    data = json.loads((ROOT / "campus.json").read_text())
    lon, lat = data["origin"]
    kx = 111320 * math.cos(math.radians(lat))
    x0, z0, x1, z1 = data["bounds"]
    bounds = (lon + x0 / kx, lat - z1 / 110574, lon + x1 / kx, lat - z0 / 110574)
    with rasterio.Env(GDAL_DISABLE_READDIR_ON_OPEN="EMPTY_DIR"), rasterio.open(args.source) as src:
        window = from_bounds(*bounds, src.transform)
        classes = src.read(1, window=window,
                           out_shape=(round(window.height), round(window.width)),
                           resampling=Resampling.nearest)
    output = ROOT / "terrain" / "campus-landcover.png"
    output.parent.mkdir(exist_ok=True)
    Image.fromarray(classes).save(output, optimize=True)
    print(f"{output.name}: {classes.shape[1]} × {classes.shape[0]}")


if __name__ == "__main__":
    main()
