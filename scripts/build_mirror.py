#!/usr/bin/env python3
"""Build the read-only public mirror from iitgn-athletics-directory.

Strips all profile/medal submission controls, modals, the Apps Script URL,
and member phone numbers while preserving the full visual directory & medals.
"""

import argparse
import json
import re
import shutil
from pathlib import Path

OMIT_BLOCK_RE = re.compile(r"[ \t]*<!-- mirror:omit-start -->[\s\S]*?<!-- mirror:omit-end -->\r?\n?")
APPS_SCRIPT_RE = re.compile(r"^const APPS_SCRIPT_URL = ['\"][^'\"]*['\"];", re.MULTILINE)

FORBIDDEN_HTML_IDS = (
    "open-submit-modal",
    "profile-modal",
    "open-medal-modal",
    "medal-modal",
)


def strip_html(content: str, filename: str) -> str:
    """Remove delimited edit/submission blocks and verify none remain."""
    if "<!-- mirror:omit-start -->" not in content:
        raise ValueError(f"{filename} missing mirror:omit markers")
    cleaned = OMIT_BLOCK_RE.sub("", content)
    for forbidden in FORBIDDEN_HTML_IDS:
        if forbidden in cleaned:
            raise AssertionError(f"Forbidden id '{forbidden}' remained in mirror {filename}")
    return cleaned


def strip_app_js(content: str) -> str:
    """Blank APPS_SCRIPT_URL in the mirror copy of app.js."""
    cleaned, count = APPS_SCRIPT_RE.subn("const APPS_SCRIPT_URL = '';", content, count=1)
    if count != 1:
        raise ValueError("Could not find APPS_SCRIPT_URL constant in app.js")
    if "script.google.com" in cleaned:
        raise AssertionError("Apps Script URL remained in mirror app.js")
    return cleaned


def strip_phones_from_data(raw_json: str) -> str:
    """Remove phone numbers from every member record in data.json."""
    doc = json.loads(raw_json)
    members = doc.get("members", [])
    sanitized = []
    for member in members:
        cleaned = {k: v for k, v in member.items() if k != "phone"}
        sanitized.append(cleaned)
    doc["members"] = sanitized
    return json.dumps(doc, indent=2, ensure_ascii=False) + "\n"


def build_mirror(src: Path, out: Path) -> None:
    """Generate the complete read-only mirror directory at `out`."""
    out.mkdir(parents=True, exist_ok=True)

    for static_file in ("styles.css", "robots.txt", "medals.json"):
        src_path = src / static_file
        if src_path.exists():
            shutil.copy2(src_path, out / static_file)

    assets_out = out / "assets"
    if assets_out.exists():
        shutil.rmtree(assets_out)
    shutil.copytree(src / "assets", assets_out, ignore=shutil.ignore_patterns(".DS_Store"))

    for html_name in ("index.html", "medals.html"):
        raw = (src / html_name).read_text(encoding="utf-8")
        (out / html_name).write_text(strip_html(raw, html_name), encoding="utf-8")

    js_raw = (src / "app.js").read_text(encoding="utf-8")
    (out / "app.js").write_text(strip_app_js(js_raw), encoding="utf-8")

    data_raw = (src / "data.json").read_text(encoding="utf-8")
    (out / "data.json").write_text(strip_phones_from_data(data_raw), encoding="utf-8")


def main() -> int:
    parser = argparse.ArgumentParser(description="Build read-only public mirror site")
    parser.add_argument("--src", default=".", help="Source directory path")
    parser.add_argument("--out", required=True, help="Output mirror directory path")
    args = parser.parse_args()
    build_mirror(Path(args.src).resolve(), Path(args.out).resolve())
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
