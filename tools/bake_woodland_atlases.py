"""Bake the woodland materials' existing crown (upper 3/4) and bark UV regions."""
from pathlib import Path

from PIL import Image

TEXTURES = Path(__file__).resolve().parents[1] / "tex"


def bake(species, photo, bark, size, suffix):
    width, height = size
    crown_height = height * 3 // 4
    crown = photo.resize((width, crown_height), Image.Resampling.LANCZOS)
    trunk = bark.resize((width, height - crown_height), Image.Resampling.BILINEAR)
    if species == "pine":
        trunk = Image.blend(trunk, Image.new("RGB", trunk.size, (42, 34, 28)), 0.43)
    atlas = Image.new("RGBA", size)
    atlas.paste(crown)
    atlas.paste(trunk, (0, crown_height))
    atlas.save(TEXTURES / f"woodland-{species}-atlas{suffix}.webp",
               quality=83, alpha_quality=65, method=6)


if __name__ == "__main__":
    bark = Image.open(TEXTURES / "woodland-bark.jpg").convert("RGB")
    for species, source, normal, small in [
        ("pine", "woodland-pine.webp", (1024, 1024), (512, 512)),
        ("broad", "gate-zelkova.webp", (512, 680), (384, 340)),
    ]:
        photo = Image.open(TEXTURES / source).convert("RGBA")
        bake(species, photo, bark, normal, "")
        bake(species, photo, bark, small, "-small")
