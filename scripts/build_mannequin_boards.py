"""Make light copies of the five-pose boards for wardrobe cards.

The outfit originals are about 1 MB each; a wardrobe page can show a dozen at once.
Same pixels and size, so the panel frames in data/*-image-sets.json still apply.
Boards in data/garment-image-sets.json already live in the light folder.
Run after adding or replacing a board: python3 scripts/build_mannequin_boards.py
"""
import json
from pathlib import Path
from PIL import Image

root = Path(__file__).resolve().parent.parent
target = root / "public/lookbooks/mannequin/v1"
target.mkdir(parents=True, exist_ok=True)
for name in ("recommendation", "inspiration", "garment"):
    source = root / f"data/{name}-image-sets.json"
    for boards in json.loads(source.read_text()).values():
        for board in boards:
            original = root / "public" / board["asset"].lstrip("/")
            copy = target / original.name
            image = Image.open(original).convert("RGB")
            assert image.size == (board["width"], board["height"]), original
            if copy != original:
                image.save(copy, "WEBP", quality=84, method=6)
