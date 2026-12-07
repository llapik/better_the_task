"""Build the browser extension ZIP with manifest.json at its root."""

import argparse
import json
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile

ROOT = Path(__file__).resolve().parents[1]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--tag", help="If given, require that it matches v<manifest version>.")
    args = parser.parse_args()

    manifest = json.loads((ROOT / "manifest.json").read_text(encoding="utf-8"))
    version = manifest["version"]
    if args.tag is not None and args.tag != f"v{version}":
        parser.error(f"tag {args.tag!r} does not match manifest version {version}")

    files = [ROOT / name for name in ("manifest.json", "LICENSE", "ASSET_CREDITS.md")]
    files.extend(path for path in ROOT.iterdir() if path.suffix in {".html", ".js", ".css"} and path.is_file())
    files.extend(path for path in (ROOT / "assets").rglob("*") if path.is_file())

    destination = ROOT / "dist" / f"mur-schedule-{version}.zip"
    destination.parent.mkdir(exist_ok=True)
    with ZipFile(destination, "w", compression=ZIP_DEFLATED, compresslevel=9) as archive:
        for path in sorted(files):
            archive.write(path, path.relative_to(ROOT))

    print(destination.relative_to(ROOT))


if __name__ == "__main__":
    main()
