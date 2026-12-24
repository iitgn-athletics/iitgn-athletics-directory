#!/usr/bin/env python3
"""Sync IITGN Athletics Directory data from a Google Sheet CSV export to data.json
and compress oversized profile photos in assets/photos/.
"""

import argparse
import csv
import datetime
import io
import json
import os
import re
import sys
import urllib.request
from pathlib import Path

from PIL import Image, ImageOps

MAX_PHOTO_DIM = 800
MAX_PHOTO_BYTES = 300 * 1024
IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp"}


def normalize_phone(raw: str) -> str:
    """Normalize an Indian phone number to E.164 (+91XXXXXXXXXX), or '' if invalid."""
    if not raw:
        return ""
    digits = re.sub(r"[^\d+]", "", raw.strip())
    if digits.startswith("+"):
        digits = digits[1:]
    if len(digits) == 12 and digits.startswith("91"):
        digits = digits[2:]
    elif len(digits) == 11 and digits.startswith("0"):
        digits = digits[1:]
    if len(digits) == 10 and digits.isdigit():
        return f"+91{digits}"
    return ""


def parse_tags(raw: str, limit: int | None = None) -> list[str]:
    """Split a comma-separated field into trimmed non-empty strings."""
    if not raw:
        return []
    items = [part.strip() for part in raw.split(",") if part.strip()]
    return items[:limit] if limit is not None else items


def fetch_csv_text(source: str) -> str:
    """Read CSV content from a local file path or HTTP/HTTPS URL."""
    if source.startswith(("http://", "https://")):
        req = urllib.request.Request(
            source,
            headers={"User-Agent": "iitgn-athletics-directory-sync/1.0"},
        )
        with urllib.request.urlopen(req, timeout=30) as resp:
            return resp.read().decode("utf-8-sig")
    return Path(source).read_text(encoding="utf-8-sig")


def parse_members(csv_text: str) -> list[dict]:
    """Parse approved member records from CSV text."""
    reader = csv.DictReader(io.StringIO(csv_text))
    if not reader.fieldnames:
        return []

    # Normalize header names to tolerate accidental leading/trailing spaces.
    reader.fieldnames = [name.strip() for name in reader.fieldnames]

    today = datetime.date.today()
    # Graduation is in June; from July onward, that year's batch has graduated.
    grad_cutoff = today.year if today.month >= 7 else today.year - 1

    members: list[dict] = []
    for row_num, raw_row in enumerate(reader, start=2):
        row = {k: (v.strip() if isinstance(v, str) else "") for k, v in raw_row.items() if k}

        if row.get("Approved", "").lower() != "yes":
            continue

        name = row.get("Full Name", "")
        if not name:
            continue

        batch_raw = row.get("Graduation Year") or row.get("Batch Year", "")
        try:
            batch = int(batch_raw)
        except ValueError:
            print(f"Skipping row {row_num} ({name}): invalid Graduation Year '{batch_raw}'", file=sys.stderr)
            continue

        status_raw = row.get("Status", "").lower()
        if batch <= grad_cutoff:
            status = "alumni"
        elif status_raw in ("current", "current team"):
            status = "current"
        elif status_raw == "alumni":
            status = "alumni"
        else:
            status = status_raw or "current"

        member: dict = {
            "name": name,
            "status": status,
            "batch": batch,
            "program": row.get("Program", ""),
            "categories": parse_tags(row.get("Category", "")),
            "events": row.get("Events", ""),
            "pb": row.get("Personal Best", ""),
            "medals": row.get("Inter-IIT Medals", ""),
            "photo": row.get("Photo Filename", ""),
            "linkedin": row.get("LinkedIn", ""),
            "instagram": row.get("Instagram", ""),
        }

        show_phone = row.get("Show Phone", "").lower() == "yes"
        normalized_phone = normalize_phone(row.get("Phone", ""))
        if show_phone and normalized_phone:
            member["phone"] = normalized_phone

        members.append(member)

    status_rank = {"current": 0, "alumni": 1}
    members.sort(key=lambda m: (status_rank.get(m["status"], 2), -m["batch"], m["name"].lower()))
    return members


def compress_photos(photos_dir: Path) -> int:
    """Center-crop and compress images in photos_dir exceeding 800x800 or 250 KB."""
    if not photos_dir.is_dir():
        return 0

    compressed_count = 0
    for path in sorted(photos_dir.iterdir()):
        if not path.is_file() or path.suffix.lower() not in IMAGE_EXTENSIONS:
            continue

        file_size = path.stat().st_size
        with Image.open(path) as img:
            width, height = img.size
            if width <= MAX_PHOTO_DIM and height <= MAX_PHOTO_DIM and file_size <= MAX_PHOTO_BYTES:
                continue

            fixed = ImageOps.exif_transpose(img)
            if fixed.mode in ("RGBA", "LA", "P"):
                bg = Image.new("RGB", fixed.size, (255, 255, 255))
                if fixed.mode == "P":
                    fixed = fixed.convert("RGBA")
                bg.paste(fixed, mask=fixed.split()[-1] if fixed.mode in ("RGBA", "LA") else None)
                fixed = bg
            elif fixed.mode != "RGB":
                fixed = fixed.convert("RGB")

            side = min(fixed.size)
            left = (fixed.width - side) // 2
            top = int((fixed.height - side) * 0.25) if fixed.height > fixed.width else (fixed.height - side) // 2
            cropped = fixed.crop((left, top, left + side, top + side))

            target_dim = min(side, MAX_PHOTO_DIM)
            if side > target_dim:
                cropped = cropped.resize((target_dim, target_dim), Image.Resampling.LANCZOS)

            buf = io.BytesIO()
            cropped.save(buf, format="JPEG", quality=88, optimize=True)
            if buf.tell() > MAX_PHOTO_BYTES:
                buf = io.BytesIO()
                cropped.save(buf, format="JPEG", quality=80, optimize=True)

            path.write_bytes(buf.getvalue())
            compressed_count += 1

    return compressed_count


def main() -> int:
    parser = argparse.ArgumentParser(description="Sync IITGN Athletics Directory CSV to data.json")
    parser.add_argument("--csv", dest="csv_source", default=os.environ.get("SHEET_CSV_URL", ""), help="CSV path or URL (defaults to SHEET_CSV_URL env var)")
    parser.add_argument("--out", dest="out_path", default="data.json", help="Output JSON file path (default: data.json)")
    parser.add_argument("--photos-dir", dest="photos_dir", default="assets/photos", help="Photos directory to compress (default: assets/photos)")
    args = parser.parse_args()

    if not args.csv_source:
        print("Error: --csv or SHEET_CSV_URL environment variable is required.", file=sys.stderr)
        return 1

    csv_text = fetch_csv_text(args.csv_source)
    members = parse_members(csv_text)
    compressed = compress_photos(Path(args.photos_dir))

    payload = {
        "updatedAt": datetime.date.today().isoformat(),
        "members": members,
    }
    out_file = Path(args.out_path)
    out_file.parent.mkdir(parents=True, exist_ok=True)
    out_file.write_text(json.dumps(payload, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

    print(f"Synced {len(members)} approved members to {out_file}; compressed {compressed} photo(s).")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
