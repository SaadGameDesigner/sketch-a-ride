"""Compare a local game ZIP with five known background files, without extracting or changing it."""
import argparse
from hashlib import sha256
from pathlib import Path
import json
import sys
from zipfile import BadZipFile, ZipFile

ROOT = Path(__file__).resolve().parent

def file_hash(stream):
    h = sha256()
    for block in iter(lambda: stream.read(131072), b""):
        h.update(block)
    return h.hexdigest()

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("archive", type=Path, help="Path to the actual production ZIP")
    args = parser.parse_args()
    records = json.loads((ROOT / "manifest.json").read_text(encoding="utf-8"))["assets"]
    if len(records) != 5 or len({r["webp"]["sha256"] for r in records}) != 5:
        raise ValueError("Expected exactly five distinct background records")
    for r in records:
        for key, rel in (("png", "originals/"+r["png"]["name"]), ("webp",r["webp"]["path"])):
            with (ROOT / rel).open("rb") as s:
                if file_hash(s) != r[key]["sha256"]:
                    raise ValueError("Private reference file differs from manifest: " + rel)
    print("Private records verified for five PNGs and five WebPs.")
    print("Inspected archive:", args.archive)
    with args.archive.open("rb") as f:
        print("Archive SHA-256:", file_hash(f))
    sizes = {r["webp"]["size_bytes"] for r in records}
    targets = {r["webp"]["sha256"]: [] for r in records}
    extras = []
    with ZipFile(args.archive, "r") as z:
        for info in z.infolist():
            if info.is_dir():
                continue
            if info.file_size in sizes:
                with z.open(info) as f:
                    h = file_hash(f)
                if h in targets:
                    targets[h].append(info.filename)
                    continue
            if info.filename.lower().endswith(".webp"):
                extras.append(info.filename)
    for r in records:
        ref = r["webp"]
        paths = targets[ref["sha256"]]
        print(("MATCH" if paths else "UNMATCHED"), ref["path"], "=>", ", ".join(paths) or "no identical bytes")
    count = sum(bool(paths) for paths in targets.values())
    print(f"Exact background matches: {count}/5")
    if extras:
        print("Additional WebPs outside these records:", ", ".join(extras))
    print("This checks file identity only. Confirm the archive is the intended release.")
    return 0 if count==5 else 1

if __name__ == "__main__":
    try:
        sys.exit(main())
    except (OSError, BadZipFile, RuntimeError, ValueError, KeyError, TypeError) as exc:
        print("Verification could not finish:", exc, file=sys.stderr)
        sys.exit(2)
