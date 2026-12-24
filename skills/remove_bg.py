import argparse
from collections import deque
from pathlib import Path

from PIL import Image, ImageOps


OUTPUT = Path(__file__).resolve().parents[1] / 'assets' / 'sprites'


def remove_bg(image):
    result = image.convert('RGBA')
    width, height = result.size
    pixels = result.load()
    seen = bytearray(width * height)
    queue = deque()

    def visit(x, y):
        index = y * width + x
        if seen[index]:
            return
        seen[index] = 1
        r, g, b, a = pixels[x, y]
        white = min(r, g, b)
        if not a or white >= 240:
            pixels[x, y] = (0, 0, 0, 0)
            queue.append((x, y))
        elif max(r, g, b) - white <= 12 and white > 0:
            # Undo white matte on the outermost antialiased black contour only.
            pixels[x, y] = (0, 0, 0, round(a * (255 - white) / 255))

    for x in (0, width - 1):
        for y in (0, height - 1):
            visit(x, y)
    while queue:
        x, y = queue.popleft()
        if x:
            visit(x - 1, y)
        if x + 1 < width:
            visit(x + 1, y)
        if y:
            visit(x, y - 1)
        if y + 1 < height:
            visit(x, y + 1)
    return result


def main():
    parser = argparse.ArgumentParser(description='Hapus latar gambar raster ke assets/sprites.')
    parser.add_argument('input', type=Path)
    folder = parser.parse_args().input
    if not folder.is_dir() or folder.resolve() == OUTPUT.resolve():
        parser.error('Pilih folder input yang berbeda dari assets/sprites.')
    formats = Image.registered_extensions()
    images = sorted(p for p in folder.iterdir() if p.is_file() and formats.get(p.suffix.lower()) in Image.OPEN)
    if not images:
        parser.error('Tidak ditemukan gambar raster yang didukung Pillow.')
    OUTPUT.mkdir(parents=True, exist_ok=True)
    for source in images:
        target = OUTPUT / (source.stem + '.png')
        if target.exists():
            target = OUTPUT / (source.name + '.png')
        with Image.open(source) as image:
            sprite = remove_bg(ImageOps.exif_transpose(image))
            with target.open('xb') as out:
                sprite.save(out, 'PNG')
        print(target)


if __name__ == '__main__':
    main()
