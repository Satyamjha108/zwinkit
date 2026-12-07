import math
import os
import struct
import zlib


def write_png(path, width, height, pixels_rgba):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    raw = bytearray()
    for y in range(height):
        raw.append(0)
        row_start = y * width * 4
        raw.extend(pixels_rgba[row_start : row_start + width * 4])

    def chunk(tag, data):
        return (
            struct.pack(">I", len(data))
            + tag
            + data
            + struct.pack(">I", zlib.crc32(tag + data) & 0xFFFFFFFF)
        )

    ihdr = struct.pack(">IIBBBBB", width, height, 8, 6, 0, 0, 0)
    idat = zlib.compress(bytes(raw), 9)
    with open(path, "wb") as f:
        f.write(b"\x89PNG\r\n\x1a\n")
        f.write(chunk(b"IHDR", ihdr))
        f.write(chunk(b"IDAT", idat))
        f.write(chunk(b"IEND", b""))


def point_in_poly(x, y, poly):
    inside = False
    n = len(poly)
    j = n - 1
    for i in range(n):
        xi, yi = poly[i]
        xj, yj = poly[j]
        if ((yi > y) != (yj > y)) and (x < (xj - xi) * (y - yi) / (yj - yi + 1e-9) + xi):
            inside = not inside
        j = i
    return inside


def make_icon(path, c1, c2, badge_color):
    size = 192
    pixels = bytearray(size * size * 4)
    radius = 40
    # Z-bolt polygon normalized in [0..1]
    bolt = [
        (0.25, 0.28),
        (0.75, 0.28),
        (0.49, 0.50),
        (0.72, 0.50),
        (0.45, 0.74),
        (0.51, 0.56),
        (0.28, 0.56),
        (0.52, 0.36),
        (0.25, 0.36),
    ]

    for y in range(size):
        ny = y / (size - 1)
        for x in range(size):
            nx = x / (size - 1)
            # Rounded square mask
            dx = max(0, radius - x, x - (size - 1 - radius))
            dy = max(0, radius - y, y - (size - 1 - radius))
            dist = math.hypot(dx, dy)
            if dist > radius + 0.5:
                alpha = 0
            elif dist > radius - 0.5:
                alpha = int(255 * (radius + 0.5 - dist))
            else:
                alpha = 255

            t = 0.5 * (nx + ny)
            r = int(c1[0] * (1 - t) + c2[0] * t)
            g = int(c1[1] * (1 - t) + c2[1] * t)
            b = int(c1[2] * (1 - t) + c2[2] * t)

            if point_in_poly(nx, ny, bolt):
                r, g, b = badge_color

            idx = (y * size + x) * 4
            pixels[idx] = r
            pixels[idx + 1] = g
            pixels[idx + 2] = b
            pixels[idx + 3] = alpha

    write_png(path, size, size, pixels)


if __name__ == "__main__":
    base = os.path.dirname(__file__)
    make_icon(
        os.path.join(base, "variants", "student", "res", "mipmap-xxxhdpi", "ic_launcher.png"),
        (255, 107, 0),
        (225, 29, 72),
        (255, 255, 255),
    )
    make_icon(
        os.path.join(base, "variants", "shopkeeper", "res", "mipmap-xxxhdpi", "ic_launcher.png"),
        (15, 23, 42),
        (16, 185, 129),
        (253, 224, 71),
    )
    print("Generated launcher icons cleanly.")
