#!/usr/bin/env python3
"""Build missing 600x600 product JPEGs from the workspace's raw photos."""

from __future__ import annotations

import ast
import csv
import ctypes
import os
import re
import shutil
import tempfile
from collections import Counter
from pathlib import Path
from typing import Any
from uuid import UUID

ROOT = Path(__file__).resolve().parents[1]
PRODUCTS_FILE = ROOT / "js" / "products.js"
IMAGE_DIR = ROOT / "images"
TOOLS_DIR = ROOT / "tools"
MANIFEST_FILE = TOOLS_DIR / "image_build_manifest.csv"
IMAGE_OVERRIDE_FILE = ROOT / "js" / "product_image_overrides.js"
OUTPUT_SIZE = 600
JPEG_QUALITY = 80
MAX_FILE_BYTES = 100 * 1024

PHOTO_GROUPS = {
    "mobile": (
        "pexels-arifsyd15-5337378.jpg",
        "pexels-darya-grey_owl-132130036-27377993.jpg",
        "pexels-luckysam-47261.jpg",
        "pexels-omale03-30639091.jpg",
        "pexels-zeleboba-33797540.jpg",
    ),
    "laptop": (
        "pexels-anna-nekrashevich-8534160.jpg",
        "pexels-cottonbro-5474290.jpg",
    ),
    "tshirt": (
        "pexels-marlon-alves-2016519-8162656.jpg",
        "pexels-akmal-bintang-44055080-7415958.jpg",
    ),
    "earbuds": ("pexels-japy-16240420.jpg",),
    "watch": ("pexels-deise-elen-2149983761-31406895.jpg",),
    "books": ("pexels-dlxmedia-hu-215591835-11911071.jpg",),
    "badminton": ("pexels-bharathkumar-5204828.jpg",),
    "cricket_bat": ("pexels-mir-burhan-859107805-35825595.jpg",),
    "trimmer": ("pexels-cottonbro-3737800.jpg",),
    "mixer": ("pexels-luana-ribeiro-44057245-27009438.jpg",),
    "induction": ("pexels-nathanjhilton-19199230.jpg",),
}

try:
    from PIL import Image, ImageOps

    PIL_IMPORT_ERROR: ImportError | None = None
except ImportError as error:
    Image = None
    ImageOps = None
    PIL_IMPORT_ERROR = error


class _Guid(ctypes.Structure):
    _fields_ = [
        ("Data1", ctypes.c_uint32),
        ("Data2", ctypes.c_uint16),
        ("Data3", ctypes.c_uint16),
        ("Data4", ctypes.c_ubyte * 8),
    ]


class _EncoderParameter(ctypes.Structure):
    _fields_ = [
        ("Guid", _Guid),
        ("NumberOfValues", ctypes.c_uint32),
        ("Type", ctypes.c_uint32),
        ("Value", ctypes.c_void_p),
    ]


class _EncoderParameters(ctypes.Structure):
    _fields_ = [("Count", ctypes.c_uint32), ("Parameter", _EncoderParameter * 1)]


class _GdiplusStartupInput(ctypes.Structure):
    _fields_ = [
        ("GdiplusVersion", ctypes.c_uint32),
        ("DebugEventCallback", ctypes.c_void_p),
        ("SuppressBackgroundThread", ctypes.c_int),
        ("SuppressExternalCodecs", ctypes.c_int),
    ]


def _guid(text: str) -> _Guid:
    return _Guid.from_buffer_copy(UUID(text).bytes_le)


def _parse_product_call(source: str, opening_paren: int) -> list[str]:
    arguments: list[str] = []
    current: list[str] = []
    depth = 1
    quote: str | None = None
    escaped = False

    for character in source[opening_paren + 1 :]:
        if quote:
            current.append(character)
            if escaped:
                escaped = False
            elif character == "\\":
                escaped = True
            elif character == quote:
                quote = None
            continue
        if character in ("'", '"', "`"):
            quote = character
            current.append(character)
        elif character in "([{":
            depth += 1
            current.append(character)
        elif character in ")]}":
            if character == ")" and depth == 1:
                arguments.append("".join(current).strip())
                return arguments
            depth -= 1
            current.append(character)
        elif character == "," and depth == 1:
            arguments.append("".join(current).strip())
            current = []
        else:
            current.append(character)
    raise ValueError("Unterminated P(...) entry in js/products.js")


def _literal(value: str) -> Any:
    if value.startswith(("'", '"')):
        return ast.literal_eval(value)
    if re.fullmatch(r"-?\d+", value):
        return int(value)
    if re.fullmatch(r"-?\d+\.\d+", value):
        return float(value)
    raise ValueError(f"Unexpected product metadata value: {value}")


def load_products() -> list[dict[str, Any]]:
    source = PRODUCTS_FILE.read_text(encoding="utf-8-sig")
    array_start = source.find("const PRODUCTS = [")
    if array_start < 0:
        raise ValueError("Could not find const PRODUCTS in js/products.js")
    product_source = source[array_start:]
    products: list[dict[str, Any]] = []
    for match in re.finditer(r"\bP\(", product_source):
        values = [_literal(value) for value in _parse_product_call(product_source, match.start() + 1)[:10]]
        if len(values) != 10:
            raise ValueError("Product entries must provide id through subcategory.")
        product_id, title, category, price, mrp, brand, rating, reviews, gender, subcategory = values
        products.append(
            {
                "id": str(product_id),
                "title": str(title),
                "category": str(category),
                "subcategory": str(subcategory),
                "gender": str(gender),
            }
        )
    if not products:
        raise ValueError("No products found in js/products.js")
    ids = [product["id"] for product in products]
    if len(ids) != len(set(ids)):
        raise ValueError("Duplicate product IDs found in js/products.js")
    return products


def choose_photo_group(product: dict[str, Any]) -> str | None:
    title = product["title"].casefold()
    category = product["category"].casefold()
    subcategory = product["subcategory"].casefold()
    if category == "mobiles":
        return "mobile"
    if category == "laptops":
        return "laptop"
    if "t-shirt" in title or "t shirt" in title or re.search(r"\btee\b", title):
        return "tshirt"
    if "earbud" in title or "earphone" in title:
        return "earbuds"
    if "smartwatch" in title or subcategory == "watches":
        return "watch"
    if category == "books":
        return "books"
    if "badminton racket" in title:
        return "badminton"
    if re.search(r"\bcricket\s+(?:willow\s+)?bat\b", title):
        return "cricket_bat"
    if "trimmer" in title:
        return "trimmer"
    if "mixer grinder" in title or "mixer blender" in title or "nutri-blend" in title:
        return "mixer"
    if "induction cooktop" in title:
        return "induction"
    return None


def raw_photo_directory() -> Path:
    for name in ("photos-raw", "photos raw"):
        candidate = ROOT / name
        if candidate.is_dir():
            return candidate
    raise FileNotFoundError("Expected photos-raw/ (or the existing photos raw/ folder) in the workspace.")


def gdiplus_resize(source_path: Path, output_path: Path) -> None:
    gdiplus = ctypes.WinDLL("gdiplus.dll")
    gdiplus.GdiplusStartup.argtypes = [
        ctypes.POINTER(ctypes.c_size_t),
        ctypes.POINTER(_GdiplusStartupInput),
        ctypes.c_void_p,
    ]
    gdiplus.GdiplusStartup.restype = ctypes.c_int
    gdiplus.GdiplusShutdown.argtypes = [ctypes.c_size_t]
    gdiplus.GdipLoadImageFromFile.argtypes = [ctypes.c_wchar_p, ctypes.POINTER(ctypes.c_void_p)]
    gdiplus.GdipGetImageWidth.argtypes = [ctypes.c_void_p, ctypes.POINTER(ctypes.c_uint32)]
    gdiplus.GdipGetImageHeight.argtypes = [ctypes.c_void_p, ctypes.POINTER(ctypes.c_uint32)]
    gdiplus.GdipCreateBitmapFromScan0.argtypes = [
        ctypes.c_int,
        ctypes.c_int,
        ctypes.c_int,
        ctypes.c_int,
        ctypes.c_void_p,
        ctypes.POINTER(ctypes.c_void_p),
    ]
    gdiplus.GdipGetImageGraphicsContext.argtypes = [ctypes.c_void_p, ctypes.POINTER(ctypes.c_void_p)]
    gdiplus.GdipGraphicsClear.argtypes = [ctypes.c_void_p, ctypes.c_uint32]
    gdiplus.GdipSetInterpolationMode.argtypes = [ctypes.c_void_p, ctypes.c_int]
    gdiplus.GdipDrawImageRectI.argtypes = [
        ctypes.c_void_p,
        ctypes.c_void_p,
        ctypes.c_int,
        ctypes.c_int,
        ctypes.c_int,
        ctypes.c_int,
    ]
    gdiplus.GdipSaveImageToFile.argtypes = [
        ctypes.c_void_p,
        ctypes.c_wchar_p,
        ctypes.POINTER(_Guid),
        ctypes.POINTER(_EncoderParameters),
    ]
    gdiplus.GdipDeleteGraphics.argtypes = [ctypes.c_void_p]
    gdiplus.GdipDisposeImage.argtypes = [ctypes.c_void_p]

    token = ctypes.c_size_t()
    startup = _GdiplusStartupInput(1, None, 0, 0)
    status = gdiplus.GdiplusStartup(ctypes.byref(token), ctypes.byref(startup), None)
    if status != 0:
        raise RuntimeError(f"GDI+ startup failed with status {status}.")

    source = ctypes.c_void_p()
    canvas = ctypes.c_void_p()
    graphics = ctypes.c_void_p()
    quality_value = ctypes.c_uint32(JPEG_QUALITY)
    parameters = _EncoderParameters()
    parameters.Count = 1
    parameters.Parameter[0] = _EncoderParameter(
        _guid("1D5BE4B5-FA4A-452D-9CDD-5DB35105E7EB"),
        1,
        4,
        ctypes.cast(ctypes.byref(quality_value), ctypes.c_void_p),
    )
    try:
        status = gdiplus.GdipLoadImageFromFile(str(source_path), ctypes.byref(source))
        if status != 0:
            raise RuntimeError(f"Could not load {source_path.name} (GDI+ status {status}).")
        width = ctypes.c_uint32()
        height = ctypes.c_uint32()
        if gdiplus.GdipGetImageWidth(source, ctypes.byref(width)) != 0:
            raise RuntimeError(f"Could not read width for {source_path.name}.")
        if gdiplus.GdipGetImageHeight(source, ctypes.byref(height)) != 0:
            raise RuntimeError(f"Could not read height for {source_path.name}.")
        status = gdiplus.GdipCreateBitmapFromScan0(
            OUTPUT_SIZE, OUTPUT_SIZE, 0, 0x0026200A, None, ctypes.byref(canvas)
        )
        if status != 0:
            raise RuntimeError(f"Could not create the output canvas (GDI+ status {status}).")
        if gdiplus.GdipGetImageGraphicsContext(canvas, ctypes.byref(graphics)) != 0:
            raise RuntimeError("Could not create the output graphics context.")
        if gdiplus.GdipGraphicsClear(graphics, 0xFFFFFFFF) != 0:
            raise RuntimeError("Could not fill the output canvas white.")
        gdiplus.GdipSetInterpolationMode(graphics, 7)
        scale = min(OUTPUT_SIZE / width.value, OUTPUT_SIZE / height.value)
        draw_width = max(1, round(width.value * scale))
        draw_height = max(1, round(height.value * scale))
        left = (OUTPUT_SIZE - draw_width) // 2
        top = (OUTPUT_SIZE - draw_height) // 2
        if gdiplus.GdipDrawImageRectI(
            graphics, source, left, top, draw_width, draw_height
        ) != 0:
            raise RuntimeError(f"Could not resize {source_path.name}.")
        jpeg_encoder = _guid("557CF401-1A04-11D3-9A73-0000F81EF32E")
        status = gdiplus.GdipSaveImageToFile(
            canvas, str(output_path), ctypes.byref(jpeg_encoder), ctypes.byref(parameters)
        )
        if status != 0 or not output_path.is_file():
            raise RuntimeError(f"Could not save {output_path.name} (GDI+ status {status}).")
    finally:
        if graphics.value:
            gdiplus.GdipDeleteGraphics(graphics)
        if canvas.value:
            gdiplus.GdipDisposeImage(canvas)
        if source.value:
            gdiplus.GdipDisposeImage(source)
        gdiplus.GdiplusShutdown(token)


def prepare_jpeg(source_path: Path, output_path: Path) -> None:
    if Image is not None and ImageOps is not None:
        with Image.open(source_path) as source:
            fitted = ImageOps.contain(
                source.convert("RGB"),
                (OUTPUT_SIZE, OUTPUT_SIZE),
                method=Image.Resampling.LANCZOS,
            )
            canvas = Image.new("RGB", (OUTPUT_SIZE, OUTPUT_SIZE), "white")
            canvas.paste(fitted, ((OUTPUT_SIZE - fitted.width) // 2, (OUTPUT_SIZE - fitted.height) // 2))
            canvas.save(output_path, "JPEG", quality=JPEG_QUALITY, optimize=True, progressive=True)
    else:
        if os.name != "nt":
            raise RuntimeError("Pillow is unavailable and the GDI+ fallback requires Windows.")
        gdiplus_resize(source_path, output_path)
    size = output_path.stat().st_size
    if size >= MAX_FILE_BYTES:
        raise ValueError(f"Output is {size:,} bytes; it must be below {MAX_FILE_BYTES:,} bytes.")


def install_without_overwrite(source: Path, destination: Path) -> bool:
    try:
        descriptor = os.open(destination, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o666)
    except FileExistsError:
        return False
    try:
        with os.fdopen(descriptor, "wb") as target, source.open("rb") as image_file:
            shutil.copyfileobj(image_file, target)
    except Exception:
        destination.unlink(missing_ok=True)
        raise
    return True


def write_image_override_script(products: list[dict[str, Any]]) -> None:
    image_ids = sorted(
        product["id"]
        for product in products
        if (IMAGE_DIR / f'{product["id"]}.jpg').is_file()
    )
    serialized_ids = ",\n".join(f"    {product_id!r}" for product_id in image_ids)
    script = f"""// Connect generated product JPGs without changing the catalog or storefront logic.
(function applyProductImageOverrides() {{
  const imageIds = new Set([
{serialized_ids}
  ]);
  const applyImagePath = product => {{
    if (!product.image && imageIds.has(String(product.id))) {{
      product.image = `images/${{product.id}}.jpg`;
      return true;
    }}
    return false;
  }};
  PRODUCTS.forEach(applyImagePath);
  try {{
    const stored = localStorage.getItem('shop_products');
    if (!stored) return;
    const cachedProducts = JSON.parse(stored);
    if (!Array.isArray(cachedProducts)) return;
    let changed = false;
    cachedProducts.forEach(product => {{
      if (applyImagePath(product)) changed = true;
    }});
    if (changed) localStorage.setItem('shop_products', JSON.stringify(cachedProducts));
  }} catch (error) {{
    console.error('Could not connect local product photos to the saved catalog.', error);
  }}
}})();
"""
    IMAGE_OVERRIDE_FILE.write_text(script, encoding="utf-8")


def main() -> int:
    products = load_products()
    raw_dir = raw_photo_directory()
    raw_files = {path.name: path for path in raw_dir.iterdir() if path.is_file()}
    previous_created: set[str] = set()
    if MANIFEST_FILE.is_file():
        with MANIFEST_FILE.open(newline="", encoding="utf-8-sig") as previous_manifest:
            previous_created = {
                row["id"]
                for row in csv.DictReader(previous_manifest)
                if row.get("status") == "created"
            }
    indexes: Counter[str] = Counter()
    created: list[tuple[str, str, str]] = []
    no_match: list[str] = []
    errors: list[tuple[str, str]] = []
    existing_count = 0
    manifest_rows: list[dict[str, str]] = []

    if Image is None:
        print(f"Pillow unavailable ({PIL_IMPORT_ERROR}); using Windows GDI+ for image conversion.")
    print(f"Raw photo folder: {raw_dir.relative_to(ROOT)}")

    with tempfile.TemporaryDirectory(prefix="shop-product-images-") as temp_name:
        temp_dir = Path(temp_name)
        for product in products:
            product_id = product["id"]
            if not re.fullmatch(r"[A-Za-z0-9_-]+", product_id):
                raise ValueError(f"Unsafe product ID in catalog: {product_id!r}")
            group = choose_photo_group(product)
            candidates = PHOTO_GROUPS.get(group or "", ())
            available = [name for name in candidates if name in raw_files]
            photo_name = available[indexes[group] % len(available)] if available else ""
            if available:
                indexes[group] += 1

            destination = IMAGE_DIR / f"{product_id}.jpg"
            status = ""
            if destination.exists():
                existing_count += 1
                status = "created" if product_id in previous_created else "existing; left untouched"
            elif not photo_name:
                no_match.append(product_id)
                status = "no matching raw photo"
            else:
                temp_output = temp_dir / f"{product_id}.jpg"
                try:
                    prepare_jpeg(raw_files[photo_name], temp_output)
                    if install_without_overwrite(temp_output, destination):
                        created.append((product_id, product["title"], photo_name))
                        status = "created"
                    else:
                        existing_count += 1
                        status = "existing; left untouched"
                except (OSError, RuntimeError, ValueError, ctypes.ArgumentError) as error:
                    errors.append((product_id, str(error)))
                    status = f"error: {error}"

            manifest_rows.append(
                {
                    **product,
                    "raw_photo": photo_name,
                    "output": f"images/{product_id}.jpg",
                    "status": status,
                }
            )

    TOOLS_DIR.mkdir(parents=True, exist_ok=True)
    write_image_override_script(products)
    with MANIFEST_FILE.open("w", newline="", encoding="utf-8-sig") as manifest:
        fields = ["id", "title", "category", "subcategory", "gender", "raw_photo", "output", "status"]
        writer = csv.DictWriter(manifest, fieldnames=fields)
        writer.writeheader()
        writer.writerows(manifest_rows)

    print(f"Catalog products: {len(products)}")
    print(f"Images created: {len(created)}")
    print(f"Existing images preserved: {existing_count}")
    print(f"Products without a matching raw photo: {len(no_match)}")
    print(f"Full product inventory and photo assignments: {MANIFEST_FILE.relative_to(ROOT)}")
    print("\nCreated product-to-photo mapping:")
    print("Product ID | Product title | Raw photo")
    for product_id, title, photo_name in created:
        print(f"{product_id} | {title} | {photo_name}")
    print("\nProduct IDs without a matching photo:")
    print(", ".join(no_match) if no_match else "None")
    if errors:
        print("\nImage conversion errors:")
        for product_id, error in errors:
            print(f"{product_id}: {error}")
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
