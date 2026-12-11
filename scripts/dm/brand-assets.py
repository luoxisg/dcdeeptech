"""Derive DM brand files from the approved transparent artwork (requires Pillow)."""
from pathlib import Path
from PIL import Image

root = Path(__file__).resolve().parents[2]
target = root / "dm/assets/brand"
target.mkdir(parents=True, exist_ok=True)
original = Image.open(root / "image/DCdeeptech_logo-removebg-preview.png").convert("RGBA")


def trim(image):
    return image.crop(image.getchannel("A").getbbox())


def save(image, name):
    image.save(target / name, lossless=True, exact=True)


def resized(image, maximum):
    copy = image.copy()
    copy.thumbnail(maximum, Image.Resampling.LANCZOS)
    return copy


cube = trim(original.crop((0, 0, original.width, 295)))
wordmark = trim(original.crop((0, 295, original.width, original.height)))
save(original, "DCdeeptech_logo.webp")
save(trim(original), "logo-trimmed.webp")
save(cube, "cube.webp")
mark = resized(cube, (95, 95))
name = resized(wordmark, (388, 48))
horizontal = Image.new("RGBA", (mark.width + name.width + 18, mark.height))
horizontal.alpha_composite(mark, (0, 0))
horizontal.alpha_composite(name, (mark.width + 18, (mark.height - name.height) // 2))
save(horizontal, "logo-horizontal.webp")

for size in (16, 32, 192, 512):
    tile = Image.new("RGBA", (size, size))
    mark = resized(cube, (round(size * .86), round(size * .86)))
    tile.alpha_composite(mark, ((size - mark.width) // 2, (size - mark.height) // 2))
    tile.save(target / f"icon-{size}.png", optimize=True)
