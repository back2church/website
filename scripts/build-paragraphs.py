#!/usr/bin/env python3
"""Writes bibel/data/paragraphs.json: where paragraphs start, taken from the texts the NDÜ is translated from.

    git clone https://github.com/openscriptures/morphhb   (paragraph marks petuchah and setumah)
    git clone https://github.com/LogosBible/SBLGNT        (paragraphs of the SBL Greek New Testament)
    python3 scripts/build-paragraphs.py <morphhb> <SBLGNT>

Format: {"book id": {"chapter": [verse, …]}}, numbered like the files in bibel/data (English counting).
A break inside a verse counts from the next verse.
"""
import json, re, sys
import xml.etree.ElementTree as ET
from pathlib import Path

OT = ("Gen Exod Lev Num Deut Josh Judg Ruth 1Sam 2Sam 1Kgs 2Kgs 1Chr 2Chr Ezra Neh Esth Job Ps Prov Eccl Song "
      "Isa Jer Lam Ezek Dan Hos Joel Amos Obad Jonah Mic Nah Hab Zeph Hag Zech Mal").split()
NT = ("Matt Mark Luke John Acts Rom 1Cor 2Cor Gal Eph Phil Col 1Thess 2Thess 1Tim 2Tim Titus Phlm Heb Jas "
      "1Pet 2Pet 1John 2John 3John Jude Rev").split()
POETRY = {18, 19, 20, 22, 25}  # the reader keeps one verse per line there
data = Path(__file__).resolve().parent.parent / "bibel" / "data"


def local(e):
    return e.tag.rsplit("}", 1)[-1]


def hebrew(root, name, moved):
    """Verses that follow a petuchah or setumah, in English numbering."""
    pending, out = False, []
    for el in ET.parse(root / "wlc" / f"{name}.xml").iter():
        if local(el) == "verse":
            ref = moved.get(el.get("osisID"), el.get("osisID"))
            if pending:
                out.append(tuple(map(int, ref.split(".")[1:])))
                pending = False
        elif local(el) == "seg" and el.get("type") in ("x-pe", "x-samekh"):
            pending = True
    return out


def greek(root, name):
    """Verses with which (or inside which) an SBLGNT paragraph begins."""
    out, pending = [], False
    for p in ET.parse(root / "data" / "sblgnt" / "xml" / f"{name}.xml").getroot().iter("p"):
        first = True
        for el in p:
            if el.tag == "verse-number":
                ref = tuple(map(int, el.get("id").split()[-1].split(":")))
                if first or pending:
                    out.append(ref)
                first = pending = False
            elif el.tag == "w" and first:
                first, pending = False, True
    return out


def main(morphhb, sblgnt):
    moved = {}
    for el in ET.parse(morphhb / "wlc" / "VerseMap.xml").iter():
        if local(el) == "verse":
            moved.setdefault(el.get("wlc").split("!")[0], el.get("kjv").split("!")[0])
    result = {}
    for i, name in enumerate(OT + NT, 1):
        file = data / f"{i:02d}.json"
        if i in POETRY or not file.exists():
            continue
        book = json.loads(file.read_text(encoding="utf-8"))
        verses = [(int(c), v[0]) for c in sorted(book, key=int) for v in book[c]["v"]]
        starts = set()
        for ref in hebrew(morphhb, name, moved) if i <= 39 else greek(sblgnt, name):
            have = next((x for x in verses if x >= ref), None)  # a verse that is left out: the next one
            if have:
                starts.add(have)
        chapters = {}
        for c, v in sorted(starts):
            chapters.setdefault(str(c), []).append(v)
        result[f"{i:02d}"] = chapters
    out = data / "paragraphs.json"
    out.write_text(json.dumps(result, separators=(",", ":")), encoding="utf-8")
    # how long the paragraphs are, to spot books without usable marks
    lengths = []
    for key, chapters in result.items():
        for c, ch in json.loads((data / f"{key}.json").read_text(encoding="utf-8")).items():
            run = 0
            for v, _ in ch["v"]:
                if v in chapters.get(c, []) and run:
                    lengths.append((run, key, c))
                    run = 0
                run += 1
            lengths.append((run, key, c))
    lengths.sort(reverse=True)
    n = len(lengths)
    print(f"{sum(len(v) for b in result.values() for v in b.values())} breaks, {n} paragraphs, median "
          f"{lengths[n // 2][0]} verses, over 15 verses: {sum(l[0] > 15 for l in lengths)}, longest {lengths[:6]}")


if __name__ == "__main__":
    main(Path(sys.argv[1]), Path(sys.argv[2]))
