"""Assemble the portable studio without a network or third-party build tools."""
import base64
import gzip
import hashlib
import json
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "src"
OUT = ROOT / "skills" / "memory-letter" / "assets" / "studio.html"
LITE = ROOT / "docs" / "Memory-Letter-Lite.html"


def engine_tags(light):
    source = ROOT / "vendor"
    known = json.loads((source / "digests.json").read_text(encoding="utf-8"))
    blobs = {}
    for filename, digest in known.items():
        if light and not filename.startswith("pdfjs"):
            continue
        compressed = (source / (filename + ".gz")).read_bytes()
        if hashlib.sha256(gzip.decompress(compressed)).hexdigest() != digest:
            raise ValueError(f"Bundled engine failed validation: {filename}")
        blobs[filename] = compressed
    notices = bytearray(gzip.compress((ROOT / "THIRD-PARTY.txt").read_bytes(), compresslevel=9, mtime=0))
    notices[9] = 255  # portable gzip OS flag, independent of build platform
    blobs["notices"] = bytes(notices)
    return "\n".join(
        f'<script type="application/octet-stream" id="local-{key}">'
        + base64.b64encode(value).decode("ascii") + "</script>"
        for key, value in blobs.items()
    )


def build(light=False):
    artwork = {}
    for key in ("sea", "box", "orange"):
        for side in ("paper", "photo"):
            raw = (SRC / "demo" / f"{key}-{side}.jpg").read_bytes()
            artwork[key + "-" + side] = "data:image/jpeg;base64," + base64.b64encode(raw).decode("ascii")
    text = (SRC / "studio.html").read_text(encoding="utf-8")
    for key, name in (("STYLE", "studio.css"), ("ENGINES", "engines.js"),
                      ("DESIGN", "design.js"), ("FLOW", "flow.js"), ("CONTROLS", "layout-ui.js"), ("RENDER", "render.js"), ("APP", "app.js")):
        text = text.replace(f"/*@{key}@*/", (SRC / name).read_text(encoding="utf-8"))
    license_text = (ROOT / "LICENSE").read_text(encoding="utf-8")
    text = text.replace("</html>", "<!--\n" + license_text + "-->\n</html>")
    text = text.replace("@ASSETS@", json.dumps(artwork, indent=1, sort_keys=True))
    return text.replace("<!--@LOCAL@-->", engine_tags(light)).encode("utf-8")


if __name__ == "__main__":
    for dest, data in [(OUT, build()), (LITE, build(light=True))]:
        if "--check" in sys.argv:
            if not dest.is_file() or dest.read_bytes() != data:
                raise SystemExit("Rebuild the studios with python tools/build.py")
        else:
            dest.parent.mkdir(parents=True, exist_ok=True)
            dest.write_bytes(data)
        print(f"{dest.name}  {len(data):,} bytes")
