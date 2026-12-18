#!/usr/bin/env python3
"""Find openly licensed product photos and prepare local 600px JPEGs.

Image conversion uses the Windows GDI+ codec through Python's standard library.
Optional API keys can be placed in the workspace-root .env file.
"""

from __future__ import annotations

import argparse
import ctypes
import html
import json
import math
import os
import re
import tempfile
import time
import unicodedata
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path
from typing import Any
from uuid import UUID


ROOT = Path(__file__).resolve().parents[1]
PRODUCTS_FILE = ROOT / "js" / "products.js"
IMAGE_DIR = ROOT / "images"
TOOLS_DIR = ROOT / "tools"
REPORT_FILE = TOOLS_DIR / "image_report.txt"
CREDITS_FILE = IMAGE_DIR / "CREDITS.txt"
STATE_FILE = TOOLS_DIR / ".fetch_images_progress.json"
MAX_IMAGE_BYTES = 20 * 1024 * 1024
MAX_IMAGE_FILE_BYTES = 100 * 1024
USER_AGENT = "shopImageFetcher/1.0 (local product-photo downloader)"
LICENSE_FILTER = "cc0,pdm,by,by-sa"
ALLOWED_LICENSES = ("cc0", "pdm", "by", "by-sa", "public domain")
BLOCKED_TERMS = (
    "watermark", "watermarked", "shutterstock", "gettyimages", "getty images",
    "istockphoto", "i stock", "depositphotos", "dreamstime", "alamy",
    "adobe stock", "stock photo", "preview only", "sample image",
    "text overlay", "logo overlay", "screenshot", "advertisement",
    "advertising banner", "poster", "close-up face", "close up face",
    "face close-up", "face close up", "headshot", "selfie", "portrait",
    "person wearing", "woman wearing", "man wearing", "people wearing",
    "fashion shoot",
)
BLOCKED_HOSTS = (
    "amazon.", "flipkart.", "myntra.", "google.", "pexels.", "unsplash.",
    "shutterstock.", "gettyimages.", "istockphoto.", "depositphotos.",
    "dreamstime.", "alamy.", "adobestock.",
)
SINGLE_PRODUCT_TYPES = {
    "atta", "backpack", "backpacks", "bag", "bags", "basket", "biscuits", "block",
    "blocks", "book", "books", "bowl", "bowls", "cargo", "cars", "chair", "chairs",
    "cream", "cooker", "dal", "dictionary", "earbud", "earbuds", "earphone",
    "earphones", "football", "flask", "gloves", "handbag", "jeans", "jug", "kajal",
    "kettle", "kurta", "kurta", "lipstick", "lunchbox", "mat", "milk", "moisturizer",
    "mouse", "masala", "noodles", "oil", "palazzo", "palazzos", "pants", "pan",
    "pillow", "rope", "saree", "sarees", "serum", "shampoo", "shirt", "shirts",
    "shoe", "shoes", "sneaker", "sneakers", "speaker", "stool", "stove", "table",
    "tea", "tee", "textbook", "toner", "toy", "toys", "trimmer", "trousers",
    "volleyball", "watch", "watches", "yoga", "dress", "dresses", "sweater",
    "hoodie", "jacket", "skirt", "blouse", "top", "tops", "shorts", "kurti",
    "earrings", "jewellery", "cooktop", "induction", "blender",
}
CATEGORY_ANCHORS = {
    "Mobiles": {"phone", "smartphone", "cellphone"},
    "Laptops": {"laptop", "notebook"},
    "Books": {"book", "textbook", "dictionary"},
    "Sports": {"football", "basketball", "volleyball", "mat", "rope", "gloves"},
}
PRODUCT_TYPE_GROUPS = (
    {"shirt", "shirts", "tee", "tees", "tshirt", "tshirts", "top", "tops", "blouse"},
    {"shoe", "shoes", "sneaker", "sneakers", "footwear"},
    {"bag", "bags", "backpack", "backpacks", "handbag", "handbags", "purse"},
    {"earbud", "earbuds", "earphone", "earphones", "headphone", "headphones"},
    {"phone", "smartphone", "cellphone", "mobile", "mobiles"},
    {"toy", "toys", "block", "blocks"},
    {"jean", "jeans", "pants", "trouser", "trousers", "cargo", "palazzo", "palazzos"},
)
STOP_WORDS = {
    "a", "an", "and", "by", "for", "from", "in", "of", "on", "the", "with",
    "new", "classic", "everyday", "women", "woman", "men", "man", "kids",
    "kid", "boys", "boy", "girls", "girl", "junior", "unisex", "set", "pack",
    "piece", "pieces", "size", "gb", "tb", "ram", "storage", "core", "series",
    "model", "version", "v", "inch", "inches", "ml", "l", "kg", "g",
}
SPEC_WORDS = {
    "4gb", "6gb", "8gb", "12gb", "16gb", "32gb", "64gb", "128gb", "256gb",
    "512gb", "1tb", "2tb", "5g", "4g", "3g", "1kg", "5kg", "150ml", "100ml",
    "500ml", "340ml", "1l", "2l", "3l", "500g", "600g", "pack", "of",
}
CATEGORY_TERMS = {
    "Mobiles": "smartphone mobile phone",
    "Laptops": "laptop computer notebook",
    "Electronics": "electronics product",
    "Home": "home furniture household product",
    "Home & Kitchen": "kitchen home product",
    "Books": "book cover textbook",
    "Sports": "sports equipment",
    "Beauty & Personal Care": "beauty personal care product",
    "Grocery": "grocery food package product",
}
SUBCATEGORY_TERMS = {
    "T-shirts": "t shirt",
    "Shirts": "shirt",
    "Jeans": "jeans denim",
    "Trousers and Cargos": "cargo pants trousers",
    "Ethnic Wear": "kurta",
    "Footwear": "shoes footwear",
    "Watches": "watch wristwatch",
    "Bags": "backpack bag",
    "Kurtas and Kurta Sets": "kurta set",
    "Sarees": "saree",
    "Tops and Tees": "women top tee",
    "Jeans and Palazzos": "women jeans palazzo",
    "Co-ord Sets": "women co ord set",
    "Handbags": "handbag purse",
    "Jewellery": "jewellery earrings",
    "Boys Wear": "boys clothes",
    "Girls Wear": "girls clothes dress",
    "School Bags": "school backpack",
    "Toys": "toy",
    "Smartphones": "smartphone mobile phone",
    "Student laptops": "student laptop computer",
    "Refurbished laptops": "laptop computer",
    "Face care": "face wash cleanser",
    "Hair care": "shampoo hair oil",
    "Makeup": "lipstick kajal makeup",
    "Personal care appliances": "personal trimmer shaver",
    "Skin care": "moisturizer serum toner",
    "Biographies": "biography book",
    "Computer science": "computer science textbook",
    "Exam preparation": "exam preparation book",
    "Fiction": "fiction novel book",
    "Finance": "finance book",
    "Reference books": "dictionary reference book",
    "School textbooks": "school textbook",
    "Self-help": "self help book",
    "Audio": "earphones headphones audio",
    "Computer accessories": "computer mouse keyboard",
    "Mobile accessories": "phone charger mobile accessories",
    "Power banks": "power bank",
    "Smart home": "security camera",
    "Speakers": "bluetooth speaker",
    "Storage": "memory card storage",
    "Wireless earbuds": "wireless earbuds",
    "Cooking oil": "cooking oil bottle",
    "Dairy": "milk carton dairy",
    "Instant food": "instant noodles",
    "Pulses": "lentils pulses",
    "Ready-to-eat": "ready to eat food packet",
    "Snacks": "biscuits snacks",
    "Staples": "flour salt grocery",
    "Tea and coffee": "tea coffee package",
    "Bedding": "pillow bedsheet",
    "Furniture": "chair stool table furniture",
    "Home essentials": "water jug storage basket",
    "Study furniture": "study desk chair",
    "Appliances": "kettle induction cooker appliance",
    "Cookware": "pressure cooker frying pan",
    "Drinkware": "flask water bottle jug",
    "Lunch boxes": "lunch box",
    "Mixer grinders": "mixer blender",
    "Tableware": "glass bowl set",
    "Badminton": "badminton racket",
    "Basketball": "basketball",
    "Cricket": "cricket batting gloves",
    "Fitness": "resistance bands yoga mat",
    "Football": "football",
    "Volleyball": "volleyball",
}

_last_request_at = 0.0
_product_pattern = re.compile(
    r"""^\s*P\(\s*'((?:\\.|[^'])*)'\s*,\s*'((?:\\.|[^'])*)'\s*,\s*'((?:\\.|[^'])*)'\s*,\s*[^,]+,\s*[^,]+,\s*'((?:\\.|[^'])*)'\s*,\s*[^,]+,\s*[^,]+,\s*'((?:\\.|[^'])*)'\s*,\s*'((?:\\.|[^'])*)'""",
    re.MULTILINE,
)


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


def _gdiplus_resize(input_path: Path, output_path: Path, size: int, quality: int) -> bool:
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
        ctypes.c_int, ctypes.c_int, ctypes.c_int, ctypes.c_int,
        ctypes.c_void_p, ctypes.POINTER(ctypes.c_void_p),
    ]
    gdiplus.GdipGetImageGraphicsContext.argtypes = [ctypes.c_void_p, ctypes.POINTER(ctypes.c_void_p)]
    gdiplus.GdipGraphicsClear.argtypes = [ctypes.c_void_p, ctypes.c_uint32]
    gdiplus.GdipSetInterpolationMode.argtypes = [ctypes.c_void_p, ctypes.c_int]
    gdiplus.GdipDrawImageRectI.argtypes = [
        ctypes.c_void_p, ctypes.c_void_p,
        ctypes.c_int, ctypes.c_int, ctypes.c_int, ctypes.c_int,
    ]
    gdiplus.GdipSaveImageToFile.argtypes = [
        ctypes.c_void_p, ctypes.c_wchar_p, ctypes.POINTER(_Guid),
        ctypes.POINTER(_EncoderParameters),
    ]
    gdiplus.GdipDeleteGraphics.argtypes = [ctypes.c_void_p]
    gdiplus.GdipDisposeImage.argtypes = [ctypes.c_void_p]
    token = ctypes.c_size_t()
    startup = _GdiplusStartupInput(1, None, 0, 0)
    if gdiplus.GdiplusStartup(ctypes.byref(token), ctypes.byref(startup), None) != 0:
        return False

    source = ctypes.c_void_p()
    canvas = ctypes.c_void_p()
    graphics = ctypes.c_void_p()
    quality_value = ctypes.c_uint32(quality)
    parameters = _EncoderParameters()
    parameters.Count = 1
    parameters.Parameter[0] = _EncoderParameter(
        _guid("1D5BE4B5-FA4A-452D-9CDD-5DB35105E7EB"),
        1,
        4,
        ctypes.cast(ctypes.byref(quality_value), ctypes.c_void_p),
    )
    try:
        status = gdiplus.GdipLoadImageFromFile(str(input_path), ctypes.byref(source))
        if status != 0:
            return False
        width = ctypes.c_uint32()
        height = ctypes.c_uint32()
        if gdiplus.GdipGetImageWidth(source, ctypes.byref(width)) != 0:
            return False
        if gdiplus.GdipGetImageHeight(source, ctypes.byref(height)) != 0:
            return False
        if width.value < 500 or height.value < 300:
            return False

        status = gdiplus.GdipCreateBitmapFromScan0(
            size, size, 0, 0x0026200A, None, ctypes.byref(canvas)
        )
        if status != 0:
            return False
        if gdiplus.GdipGetImageGraphicsContext(canvas, ctypes.byref(graphics)) != 0:
            return False
        if gdiplus.GdipGraphicsClear(graphics, 0xFFFFFFFF) != 0:
            return False
        gdiplus.GdipSetInterpolationMode(graphics, 7)
        scale = min(size / width.value, size / height.value)
        draw_width = max(1, round(width.value * scale))
        draw_height = max(1, round(height.value * scale))
        left = (size - draw_width) // 2
        top = (size - draw_height) // 2
        if gdiplus.GdipDrawImageRectI(
            graphics, source, left, top, draw_width, draw_height
        ) != 0:
            return False
        output_path.unlink(missing_ok=True)
        jpeg_encoder = _guid("557CF401-1A04-11D3-9A73-0000F81EF32E")
        status = gdiplus.GdipSaveImageToFile(
            canvas, str(output_path), ctypes.byref(jpeg_encoder), ctypes.byref(parameters)
        )
        return status == 0 and output_path.is_file()
    finally:
        if graphics.value:
            gdiplus.GdipDeleteGraphics(graphics)
        if canvas.value:
            gdiplus.GdipDisposeImage(canvas)
        if source.value:
            gdiplus.GdipDisposeImage(source)
        gdiplus.GdiplusShutdown(token)


def decode_js_string(value: str) -> str:
    return value.replace("\\'", "'").replace("\\\\", "\\")


def load_products() -> list[dict[str, str]]:
    source = PRODUCTS_FILE.read_text(encoding="utf-8")
    products = []
    for match in _product_pattern.finditer(source):
        product_id, title, category, brand, gender, subcategory = (
            decode_js_string(value) for value in match.groups()
        )
        products.append({
            "id": product_id,
            "title": title,
            "category": category,
            "brand": brand,
            "gender": gender,
            "subcategory": subcategory,
        })
    if not products:
        raise RuntimeError(f"No P(...) products could be read from {PRODUCTS_FILE}")
    return products


def norm(value: str) -> str:
    value = unicodedata.normalize("NFKD", value).encode("ascii", "ignore").decode("ascii").lower()
    return " ".join(re.findall(r"[a-z0-9]+", value))


def tokens(value: str) -> set[str]:
    result = set(norm(value).split())
    return {word for word in result if word not in STOP_WORDS and word not in SPEC_WORDS and (len(word) >= 3 or any(char.isdigit() for char in word))}


def parse_env() -> dict[str, str]:
    env_file = ROOT / ".env"
    values: dict[str, str] = {}
    if not env_file.is_file():
        return values
    for line in env_file.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        values[key.strip()] = value.strip().strip("\"'")
    return values


def request_bytes(url: str, headers: dict[str, str] | None = None, limit: int = 5 * 1024 * 1024) -> bytes:
    global _last_request_at
    last_error: Exception | None = None
    for attempt in range(3):
        wait = 1.0 - (time.monotonic() - _last_request_at)
        if wait > 0:
            time.sleep(wait)
        request_headers = {"User-Agent": USER_AGENT}
        if headers:
            request_headers.update(headers)
        request = urllib.request.Request(url, headers=request_headers)
        try:
            with urllib.request.urlopen(request, timeout=30) as response:
                body = response.read(limit + 1)
                _last_request_at = time.monotonic()
                if len(body) > limit:
                    raise ValueError(f"Response exceeds {limit} bytes")
                if not body:
                    raise ValueError("Empty response")
                return body
        except (urllib.error.URLError, TimeoutError, ValueError, OSError) as exc:
            _last_request_at = time.monotonic()
            last_error = exc
            if attempt < 2:
                time.sleep(1.0 + attempt)
    raise RuntimeError(f"Request failed after 3 attempts: {url} ({last_error})")


def request_json(url: str, headers: dict[str, str] | None = None) -> dict[str, Any]:
    return json.loads(request_bytes(url, headers=headers).decode("utf-8"))


def clean_markup(value: str) -> str:
    value = re.sub(r"<[^>]+>", " ", value or "")
    return html.unescape(re.sub(r"\s+", " ", value)).strip()


def allowed_license(value: str) -> bool:
    license_name = norm(value)
    if any(term in license_name for term in ("noncommercial", "no derivatives", "all rights reserved")):
        return False
    if re.search(r"(?:^| )(?:nc|nd)(?: |$)", license_name):
        return False
    return any(term in license_name for term in ALLOWED_LICENSES)


def prohibited_candidate(candidate: dict[str, Any], allow_keyed_stock: bool = False) -> bool:
    text = " ".join(str(candidate.get(key, "")) for key in ("title", "description", "url", "landing_url", "source"))
    normalized = norm(text)
    if any(norm(term) in normalized for term in BLOCKED_TERMS):
        return True
    host_text = f"{candidate.get('url', '')} {candidate.get('landing_url', '')}".lower()
    blocked_hosts = BLOCKED_HOSTS
    if allow_keyed_stock:
        blocked_hosts = tuple(host for host in BLOCKED_HOSTS if host not in ("pexels.", "unsplash."))
    return any(host in host_text for host in blocked_hosts)


def product_model_tokens(product: dict[str, str]) -> set[str]:
    brand_tokens = set(norm(product["brand"]).split())
    return tokens(product["title"]) - brand_tokens


def subcategory_query_terms(product: dict[str, str]) -> str:
    subcategory = product.get("subcategory", "")
    if product["category"] == "Electronics" and subcategory == "Storage":
        return "microSD memory card"
    if product["category"] == "Home" and subcategory == "Storage":
        return "storage box container"
    return SUBCATEGORY_TERMS.get(subcategory, subcategory)


def product_type_tokens(product: dict[str, str]) -> set[str]:
    words = set()
    words.update(tokens(subcategory_query_terms(product)))
    words.update(tokens(CATEGORY_TERMS.get(product["category"], product["category"])))
    title_tokens = tokens(product["title"])
    brand_tokens = set(norm(product["brand"]).split())
    words.update(title_tokens - brand_tokens)
    return words


def expand_product_types(words: set[str]) -> set[str]:
    expanded = set(words)
    for group in PRODUCT_TYPE_GROUPS:
        if expanded & group:
            expanded.update(group)
    return expanded


def generic_query(product: dict[str, str]) -> str:
    brand_words = set(norm(product["brand"]).split())
    title_phrase = " ".join(
        word for word in norm(product["title"]).split()
        if word not in brand_words and word not in SPEC_WORDS and word not in STOP_WORDS
    )
    category_hint = CATEGORY_TERMS.get(product["category"], "")
    subcategory_hint = subcategory_query_terms(product)
    gender = product.get("gender", "")
    type_words = [
        word for word in norm(product["title"]).split()
        if word in SINGLE_PRODUCT_TYPES and word not in brand_words
    ]
    type_hint = type_words[-1] if type_words else ""
    subcategory_words = set(tokens(subcategory_hint))
    specific_hint = type_hint if type_hint and type_hint not in subcategory_words else ""
    target = specific_hint or subcategory_hint or title_phrase or category_hint
    query = " ".join(part for part in (gender, target) if part)
    return re.sub(r"\s+", " ", query).strip()


def generic_query_variants(product: dict[str, str]) -> list[str]:
    gender = product.get("gender", "")
    subcategory_hint = subcategory_query_terms(product)
    queries = [
        generic_query(product),
        " ".join(part for part in (gender, subcategory_hint) if part),
        subcategory_hint,
    ]
    unique = []
    seen = set()
    for query in queries:
        normalized = norm(query)
        if normalized and normalized not in seen:
            unique.append(query)
            seen.add(normalized)
    return unique


def classify_match(product: dict[str, str], candidate: dict[str, Any]) -> tuple[str | None, int]:
    searchable = norm(" ".join(str(candidate.get(key, "")) for key in ("title", "alt", "tags")))
    content_tokens = set(searchable.split())
    candidate_text = norm(f'{candidate.get("title", "")} {candidate.get("alt", "")}')
    candidate_type_words = set(candidate_text.split()) & (
        SINGLE_PRODUCT_TYPES | set().union(*CATEGORY_ANCHORS.values())
    )
    brand_words = set(norm(product["brand"]).split())
    model_words = product_model_tokens(product)
    brand_hit = bool(brand_words) and brand_words.issubset(content_tokens)
    expected_gender = product.get("gender") or product["category"]
    if expected_gender == "Women" and content_tokens & {"man", "men", "male", "boy", "boys"}:
        return None, 0
    if expected_gender == "Men" and content_tokens & {"woman", "women", "female", "girl", "girls"}:
        return None, 0
    if expected_gender == "Kids" and content_tokens & {"adult", "adults", "menswear", "womenswear"}:
        return None, 0
    type_words = set(SINGLE_PRODUCT_TYPES)
    type_words.update(tokens(subcategory_query_terms(product)))
    model_identity = model_words - type_words - {
        "basic", "casual", "classic", "cotton", "everyday", "floral",
        "graphic", "oversized", "printed", "regular", "slim", "straight",
    }
    identity_hits = model_identity & content_tokens
    model_hits = model_words & content_tokens
    exact = brand_hit and bool(identity_hits) and (
        len(identity_hits) >= 2 or any(any(char.isdigit() for char in word) for word in identity_hits)
    )
    relevant_hits = len(model_hits)
    if exact:
        return "exact", relevant_hits + 12
    product_anchors = (
        (model_words & SINGLE_PRODUCT_TYPES)
        | CATEGORY_ANCHORS.get(product["category"], set())
        | tokens(subcategory_query_terms(product))
    )
    requested_types = expand_product_types(
        product_anchors & (SINGLE_PRODUCT_TYPES | set().union(*CATEGORY_ANCHORS.values()))
    )
    candidate_types = expand_product_types(candidate_type_words)
    if requested_types and candidate_types and not candidate_types.issubset(requested_types):
        return None, relevant_hits
    if product_anchors & content_tokens:
        return "generic", relevant_hits + 4
    return None, relevant_hits


def metadata_candidate(
    *, title: str, description: str, url: str, landing_url: str,
    source: str, creator: str, license_name: str, width: int, height: int,
    license_url: str = "", relevance: int = 0, alt: str = "", tags: str = "",
) -> dict[str, Any]:
    return {
        "title": clean_markup(title),
        "description": clean_markup(description),
        "url": url,
        "landing_url": landing_url,
        "source": source,
        "creator": clean_markup(creator),
        "license": clean_markup(license_name),
        "license_url": license_url,
        "width": int(width or 0),
        "height": int(height or 0),
        "relevance": relevance,
        "alt": clean_markup(alt),
        "tags": clean_markup(tags),
    }


def commons_candidates(product: dict[str, str]) -> list[dict[str, Any]]:
    params = urllib.parse.urlencode({
        "action": "query",
        "format": "json",
        "generator": "search",
        "gsrnamespace": "6",
        "gsrlimit": "10",
        "gsrsearch": f'{product["brand"]} {product["title"]}',
        "prop": "imageinfo",
        "iiprop": "url|size|extmetadata",
        "iiurlwidth": "900",
    })
    payload = request_json(f"https://commons.wikimedia.org/w/api.php?{params}")
    candidates = []
    pages = payload.get("query", {}).get("pages", {}).values()
    for page in pages:
        info = (page.get("imageinfo") or [{}])[0]
        meta = info.get("extmetadata", {})
        license_name = clean_markup(meta.get("LicenseShortName", {}).get("value", ""))
        if not allowed_license(license_name):
            continue
        title = page.get("title", "").removeprefix("File:")
        description = clean_markup(meta.get("ImageDescription", {}).get("value", ""))
        artist = clean_markup(meta.get("Artist", {}).get("value", ""))
        image_url = info.get("thumburl") or info.get("url", "")
        landing_url = info.get("descriptionurl", "")
        candidate = metadata_candidate(
            title=title,
            description=description,
            url=image_url,
            landing_url=landing_url,
            source="Wikimedia Commons",
            creator=artist,
            license_name=license_name,
            width=info.get("width", 0),
            height=info.get("height", 0),
            license_url=clean_markup(meta.get("LicenseUrl", {}).get("value", "")),
        )
        if image_url and candidate["width"] >= 500 and candidate["height"] >= 300 and not prohibited_candidate(candidate):
            candidates.append(candidate)
    return candidates


def openverse_candidates(query: str, product: dict[str, str]) -> list[dict[str, Any]]:
    params = urllib.parse.urlencode({
        "q": query,
        "page_size": "20",
        "license": LICENSE_FILTER,
    })
    payload = request_json(f"https://api.openverse.org/v1/images/?{params}")
    candidates = []
    for item in payload.get("results", []):
        license_name = str(item.get("license", ""))
        if not allowed_license(license_name):
            continue
        tags = item.get("tags", [])
        if isinstance(tags, list):
            tags_text = " ".join(tag.get("name", "") if isinstance(tag, dict) else str(tag) for tag in tags)
        else:
            tags_text = str(tags or "")
        candidate = metadata_candidate(
            title=item.get("title", ""),
            description=item.get("attribution", ""),
            url=item.get("url", ""),
            landing_url=item.get("foreign_landing_url") or item.get("detail_url", ""),
            source=f'Openverse ({item.get("source", "unknown")})',
            creator=item.get("creator", ""),
            license_name=license_name,
            width=item.get("width", 0),
            height=item.get("height", 0),
            license_url=item.get("license_url", ""),
            alt=item.get("alt", ""),
            tags=tags_text,
        )
        if candidate["url"] and candidate["width"] >= 500 and candidate["height"] >= 300 and not prohibited_candidate(candidate):
            candidates.append(candidate)
    return candidates


def keyed_stock_candidates(query: str, env: dict[str, str]) -> list[dict[str, Any]]:
    candidates = []
    pexels_key = env.get("PEXELS_API_KEY") or os.environ.get("PEXELS_API_KEY", "")
    if pexels_key:
        params = urllib.parse.urlencode({"query": query, "per_page": 15, "orientation": "square"})
        payload = request_json(
            f"https://api.pexels.com/v1/search?{params}",
            headers={"Authorization": pexels_key},
        )
        for item in payload.get("photos", []):
            src = item.get("src", {})
            candidate = metadata_candidate(
                title=item.get("alt") or query,
                description=item.get("alt") or "",
                url=src.get("large") or src.get("large2x") or src.get("original", ""),
                landing_url=item.get("url", ""),
                source="Pexels",
                creator=item.get("photographer", ""),
                license_name="Pexels License",
                width=item.get("width", 0),
                height=item.get("height", 0),
                alt=item.get("alt", ""),
            )
            if candidate["url"] and candidate["width"] >= 500 and candidate["height"] >= 300 and not prohibited_candidate(candidate, allow_keyed_stock=True):
                candidates.append(candidate)
    unsplash_key = env.get("UNSPLASH_ACCESS_KEY") or os.environ.get("UNSPLASH_ACCESS_KEY", "")
    if unsplash_key:
        params = urllib.parse.urlencode({"query": query, "per_page": 15, "orientation": "squarish"})
        payload = request_json(
            f"https://api.unsplash.com/search/photos?{params}",
            headers={"Authorization": f"Client-ID {unsplash_key}"},
        )
        for item in payload.get("results", []):
            candidate = metadata_candidate(
                title=item.get("alt_description") or query,
                description=item.get("description") or "",
                url=item.get("urls", {}).get("regular", ""),
                landing_url=item.get("links", {}).get("html", ""),
                source="Unsplash",
                creator=item.get("user", {}).get("name", ""),
                license_name="Unsplash License",
                width=item.get("width", 0),
                height=item.get("height", 0),
                alt=item.get("alt_description", ""),
            )
            if candidate["url"] and candidate["width"] >= 500 and candidate["height"] >= 300 and not prohibited_candidate(candidate, allow_keyed_stock=True):
                candidates.append(candidate)
    return candidates


def _gdiplus_background_score(input_path: Path) -> float | None:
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
    gdiplus.GdipBitmapGetPixel.argtypes = [
        ctypes.c_void_p, ctypes.c_int, ctypes.c_int, ctypes.POINTER(ctypes.c_uint32)
    ]

    token = ctypes.c_size_t()
    startup = _GdiplusStartupInput(1, None, 0, 0)
    if gdiplus.GdiplusStartup(ctypes.byref(token), ctypes.byref(startup), None) != 0:
        return None
    source = ctypes.c_void_p()
    try:
        if gdiplus.GdipLoadImageFromFile(str(input_path), ctypes.byref(source)) != 0:
            return None
        width = ctypes.c_uint32()
        height = ctypes.c_uint32()
        if gdiplus.GdipGetImageWidth(source, ctypes.byref(width)) != 0:
            return None
        if gdiplus.GdipGetImageHeight(source, ctypes.byref(height)) != 0:
            return None
        if width.value < 500 or height.value < 300:
            return None

        edge_samples = []
        for step in range(1, 20):
            x = max(0, min(width.value - 1, width.value * step // 20))
            y = max(0, min(height.value - 1, height.value * step // 20))
            for px, py in ((x, 0), (x, height.value - 1), (0, y), (width.value - 1, y)):
                pixel = ctypes.c_uint32()
                if gdiplus.GdipBitmapGetPixel(source, px, py, ctypes.byref(pixel)) != 0:
                    return None
                argb = pixel.value
                red = (argb >> 16) & 255
                green = (argb >> 8) & 255
                blue = argb & 255
                luminance = (red * 299 + green * 587 + blue * 114) / 1000
                saturation = max(red, green, blue) - min(red, green, blue)
                edge_samples.append((luminance, saturation))
        light_ratio = sum(lum >= 195 and sat <= 65 for lum, sat in edge_samples) / len(edge_samples)
        mean_luminance = sum(lum for lum, _ in edge_samples) / len(edge_samples)
        variance = sum((lum - mean_luminance) ** 2 for lum, _ in edge_samples) / len(edge_samples)
        uniformity = 1 - min(1, math.sqrt(variance) / 90)
        if light_ratio >= 0.62:
            return 0.6 + 0.4 * light_ratio
        if mean_luminance >= 170 and uniformity >= 0.86:
            return 0.65 + 0.3 * uniformity
        return None
    finally:
        if source.value:
            gdiplus.GdipDisposeImage(source)
        gdiplus.GdiplusShutdown(token)


def prepare_jpeg(data: bytes) -> tuple[bytes, float] | None:
    with tempfile.TemporaryDirectory(prefix="shop-photo-") as directory:
        source_path = Path(directory) / "source-image"
        output_path = Path(directory) / "processed.jpg"
        source_path.write_bytes(data)
        try:
            background_score = _gdiplus_background_score(source_path)
        except (OSError, AttributeError, ctypes.ArgumentError):
            return None
        if background_score is None:
            return None
        for size in (600, 560, 520, 480):
            for quality in (80, 72, 64, 56, 48, 40):
                try:
                    success = _gdiplus_resize(source_path, output_path, size, quality)
                except (OSError, AttributeError, ctypes.ArgumentError):
                    return None
                if not success or not output_path.is_file():
                    continue
                encoded = output_path.read_bytes()
                if len(encoded) < MAX_IMAGE_FILE_BYTES and encoded.startswith(b"\xff\xd8"):
                    return encoded, background_score
    return None


def rank_and_download(product: dict[str, str], candidates: list[dict[str, Any]]) -> list[tuple[str, int, float, dict[str, Any], bytes]]:
    rated = []
    for candidate in candidates:
        match_type, relevance = classify_match(product, candidate)
        if match_type is None:
            continue
        candidate["match_type"] = match_type
        candidate["relevance"] = relevance
        rated.append(candidate)
    rated.sort(key=lambda item: (item["match_type"] == "exact", item["relevance"], min(item["width"], 1200)), reverse=True)
    results = []
    seen_urls = set()
    for candidate in rated[:3]:
        if candidate["url"] in seen_urls:
            continue
        seen_urls.add(candidate["url"])
        try:
            data = request_bytes(candidate["url"], limit=MAX_IMAGE_BYTES)
        except Exception:
            continue
        prepared = prepare_jpeg(data)
        if not prepared:
            continue
        jpeg, background_score = prepared
        # Metadata mentioning a studio or light background is a useful tiebreaker.
        background_terms = tokens(candidate.get("title", "") + " " + candidate.get("description", ""))
        metadata_score = 0.1 if background_terms & {"white", "plain", "studio", "isolated", "background"} else 0
        quality = candidate["relevance"] + background_score + metadata_score
        results.append((candidate["match_type"], candidate["relevance"], quality, candidate, jpeg))
    results.sort(key=lambda item: (item[0] == "exact", item[2]), reverse=True)
    return results


def save_image_without_overwrite(path: Path, data: bytes) -> bool:
    if path.exists() or not data or len(data) >= MAX_IMAGE_FILE_BYTES:
        return False
    descriptor, temporary_name = tempfile.mkstemp(prefix=f".{path.stem}.", suffix=".tmp", dir=str(path.parent))
    try:
        with os.fdopen(descriptor, "wb") as file:
            file.write(data)
            file.flush()
            os.fsync(file.fileno())
        try:
            os.rename(temporary_name, path)
            return True
        except FileExistsError:
            return False
    finally:
        if os.path.exists(temporary_name):
            os.unlink(temporary_name)


def write_atomic(path: Path, content: str) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    descriptor, temporary_name = tempfile.mkstemp(prefix=f".{path.name}.", suffix=".tmp", dir=str(path.parent))
    try:
        with os.fdopen(descriptor, "w", encoding="utf-8", newline="\n") as file:
            file.write(content)
            file.flush()
            os.fsync(file.fileno())
        os.replace(temporary_name, path)
    finally:
        if os.path.exists(temporary_name):
            os.unlink(temporary_name)


def save_credit_lines(downloads: list[dict[str, Any]]) -> None:
    if not downloads:
        return
    existing = CREDITS_FILE.read_text(encoding="utf-8").splitlines() if CREDITS_FILE.is_file() else []
    existing_ids = {line.split("|", 1)[0].strip() for line in existing if "|" in line}
    lines = list(existing)
    for record in downloads:
        product = record["product"]
        if product["id"] in existing_ids:
            continue
        candidate = record["candidate"]
        author = candidate.get("creator") or "Unknown/unspecified"
        lines.append(
            f'{product["id"]} | {candidate.get("source", "Unknown")} | {author} | '
            f'{candidate.get("license", "Unknown")} | {candidate.get("landing_url") or candidate.get("url", "")}'
        )
    write_atomic(CREDITS_FILE, "\n".join(lines).rstrip() + "\n")


def write_report(
    initial_missing: list[dict[str, str]],
    exact: list[dict[str, Any]],
    generic: list[dict[str, Any]],
    not_found: list[dict[str, str]],
) -> None:
    sections = [
        "EXACT MATCH FOUND (brand and model)",
        *[f'{item["product"]["id"]} | {item["product"]["title"]} | {item["candidate"]["source"]} | {item["candidate"]["license"]} | {item["candidate"]["landing_url"]}' for item in exact],
        "",
        "GENERIC PHOTO USED (same product type; not an exact brand/model match)",
        *[f'{item["product"]["id"]} | {item["product"]["title"]} | {item["candidate"]["source"]} | {item["candidate"]["license"]} | {item["candidate"]["landing_url"]}' for item in generic],
        "",
        "NOT FOUND",
        *[f'{product["id"]} | {product["title"]}' for product in not_found],
        "",
        f"Initial missing images: {len(initial_missing)}",
        f"Exact matches saved: {len(exact)}",
        f"Generic photos saved: {len(generic)}",
        f"Still missing: {len(not_found)}",
    ]
    write_atomic(REPORT_FILE, "\n".join(sections).rstrip() + "\n")


def find_products_photo(product: dict[str, str], env: dict[str, str]) -> tuple[str, dict[str, Any], bytes] | None:
    generic_fallback: tuple[str, dict[str, Any], bytes] | None = None
    query = f'{product["brand"]} {product["title"]}'.strip()

    try:
        commons = rank_and_download(product, commons_candidates(product))
        exact = next((candidate for candidate in commons if candidate[0] == "exact"), None)
        if exact:
            return exact[0], exact[3], exact[4]
        if commons:
            pick = commons[0]
            generic_fallback = (pick[0], pick[3], pick[4])
    except Exception as exc:
        print(f'  Wikimedia search failed: {exc}')

    try:
        openverse = rank_and_download(product, openverse_candidates(query, product))
        exact = next((candidate for candidate in openverse if candidate[0] == "exact"), None)
        if exact:
            return exact[0], exact[3], exact[4]
        if openverse:
            if generic_fallback is None:
                pick = openverse[0]
                generic_fallback = (pick[0], pick[3], pick[4])
            return generic_fallback
    except Exception as exc:
        print(f'  Openverse exact search failed: {exc}')

    if generic_fallback:
        return generic_fallback

    tried_queries = {norm(query)}
    for generic in generic_query_variants(product):
        if norm(generic) in tried_queries:
            continue
        tried_queries.add(norm(generic))
        try:
            openverse = rank_and_download(product, openverse_candidates(generic, product))
            if openverse:
                pick = openverse[0]
                if pick[0] == "exact":
                    return pick[0], pick[3], pick[4]
                return pick[0], pick[3], pick[4]
        except Exception as exc:
            print(f'  Openverse generic search failed: {exc}')

    if not generic_fallback:
        try:
            stock = rank_and_download(product, keyed_stock_candidates(generic, env))
            if stock:
                pick = stock[0]
                return pick[0], pick[3], pick[4]
        except Exception as exc:
            print(f'  Keyed stock search failed: {exc}')
    return generic_fallback


def main() -> int:
    IMAGE_DIR.mkdir(parents=True, exist_ok=True)
    TOOLS_DIR.mkdir(parents=True, exist_ok=True)
    parser = argparse.ArgumentParser(description="Fetch openly licensed product photos.")
    parser.add_argument("--list-only", action="store_true", help="List missing images without searching.")
    parser.add_argument("--limit", type=int, help="Process at most this many products in this run.")
    args = parser.parse_args()

    products = load_products()
    missing = [product for product in products if not (IMAGE_DIR / f'{product["id"]}.jpg').is_file()]

    print(f"Catalogue: {len(products)} products; missing photos: {len(missing)}")
    if args.list_only:
        for product in missing:
            print(f'  {product["id"]} | {product["title"]}')
        return 0

    env = parse_env()
    if STATE_FILE.is_file():
        progress = json.loads(STATE_FILE.read_text(encoding="utf-8"))
    else:
        progress = {
            "initial_missing": missing,
            "processed_ids": [],
            "exact": [],
            "generic": [],
            "not_found": [],
        }
    initial_missing = progress["initial_missing"]
    processed_ids = set(progress["processed_ids"])
    exact = progress["exact"]
    generic = progress["generic"]
    not_found = progress["not_found"]
    pending = [
        product for product in initial_missing
        if product["id"] not in processed_ids
        and not (IMAGE_DIR / f'{product["id"]}.jpg').is_file()
    ]
    for product in initial_missing:
        if product["id"] not in processed_ids and (IMAGE_DIR / f'{product["id"]}.jpg').is_file():
            processed_ids.add(product["id"])
    if args.limit is not None and args.limit < 1:
        parser.error("--limit must be greater than zero")
    batch = pending[:args.limit] if args.limit else pending

    def save_progress() -> None:
        progress["processed_ids"] = sorted(processed_ids)
        write_atomic(STATE_FILE, json.dumps(progress, ensure_ascii=False, indent=2) + "\n")

    if processed_ids:
        print(f"Resuming: {len(processed_ids)} of {len(initial_missing)} products processed.")

    for index, product in enumerate(batch, start=1):
        image_path = IMAGE_DIR / f'{product["id"]}.jpg'
        print(f'[{index}/{len(batch)}] Searching {product["id"]} — {product["title"]}', flush=True)
        try:
            result = find_products_photo(product, env)
        except Exception as exc:
            print(f"  Search error: {exc}")
            result = None
        if not result:
            print("  Not found")
            not_found.append(product)
        else:
            match_type, candidate, image_bytes = result
            if not save_image_without_overwrite(image_path, image_bytes):
                if image_path.exists():
                    print("  File appeared during download; leaving it untouched")
                else:
                    print("  Could not save a valid JPEG; marked not found")
                    not_found.append(product)
            else:
                record = {"product": product, "candidate": candidate}
                if match_type == "exact":
                    exact.append(record)
                else:
                    generic.append(record)
                save_credit_lines([record])
                print(f'  Saved {image_path.name} ({len(image_bytes):,} bytes) from {candidate["source"]} [{match_type}]')
        processed_ids.add(product["id"])
        save_progress()

    pending_ids = {
        product["id"] for product in initial_missing
        if product["id"] not in processed_ids
    }
    if pending_ids:
        print(f"Batch complete; {len(pending_ids)} products remain. Rerun the script to resume.")
        return 0

    write_report(initial_missing, exact, generic, not_found)
    STATE_FILE.unlink(missing_ok=True)
    print("")
    print(f"Images saved: {len(exact) + len(generic)}")
    print(f"Generic photos: {len(generic)}")
    print(f"Exact matches: {len(exact)}")
    print(f"Still missing ({len(not_found)}): " + ", ".join(item["id"] for item in not_found))
    print(f"Report: {REPORT_FILE}")
    print(f"Credits: {CREDITS_FILE if exact or generic else 'no new credits required'}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
