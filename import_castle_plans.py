"""Import the team's private PDF archive into a local-only plan viewer."""
from __future__ import annotations

import argparse
import json
import re
import shutil
import tempfile
import zipfile
from pathlib import Path

import fitz

AUDIT_PREFIX = "Rheinfels_Barrier-Free_Audit_Full-Map_00-07"
ROOT = Path(__file__).resolve().parent


def xy(point):
    return f"{point.x:.2f} {point.y:.2f}"


def path_data(drawing):
    """Preserve PDF paths in PDF-page coordinates, including disconnected subpaths."""
    commands = []
    last = None
    for item in drawing["items"]:
        op = item[0]
        if op in ("l", "c"):
            start = item[1]
            if last is None or abs(last.x-start.x) > .01 or abs(last.y-start.y) > .01:
                if last is not None and drawing.get("closePath"):
                    commands.append("Z")
                commands.append("M " + xy(start))
            commands.append(("L " if op == "l" else "C ") + " ".join(xy(p) for p in item[2:]))
            last = item[-1]
        elif op == "re":
            r = item[1]
            points = [r.tl, r.tr, r.br, r.bl]
            if item[2] == -1:
                points.reverse()
            commands.append("M " + " L ".join(xy(p) for p in points) + " Z")
            last = None
        elif op == "qu":
            q = item[1]
            commands.append("M " + " L ".join(xy(p) for p in (q.ul, q.ur, q.lr, q.ll)) + " Z")
            last = None
        else:
            raise ValueError(f"Unsupported PDF path operation: {op}")
    if last is not None and drawing.get("closePath"):
        commands.append("Z")
    return " ".join(commands)


def audit_sheet(doc, index, out):
    page = doc[index]
    info = max(page.get_image_info(xrefs=True), key=lambda x: x["width"] * x["height"])
    box = fitz.Rect(info["bbox"])
    if box.x0 != 0 or box.y0 != 0 or not info["xref"]:
        raise ValueError("Unexpected audit image alignment")
    pix = fitz.Pixmap(doc, info["xref"])
    if pix.n - pix.alpha != 3:
        pix = fitz.Pixmap(fitz.csRGB, pix)
    name = f"audit-{index:02}.png"
    pix.save(out / name)
    text = page.get_text().splitlines()
    title = text[text.index("BURG RHEINFELS · BARRIER-FREE") + 1]
    notes, route_notes, section = {}, [], None
    for line in text:
        if line in ("Barriers", "Barrier-free"):
            section = line
        elif line.startswith("Blue ="):
            break
        elif section:
            match = re.match(r"^([RB]\d|\d{2})\s+(.+)$", line)
            if match:
                notes[match[1]] = ("route" if section == "Barrier-free" else "barrier", match[2])
            elif section == "Barrier-free" and line.strip():
                route_notes.append(line)
    markers = []
    for x0,y0,x1,y1,word,*_ in page.get_text("words"):
        center = fitz.Point((x0+x1)/2, (y0+y1)/2)
        if word in notes and box.contains(center):
            kind, note = notes[word]
            markers.append(dict(id=word, kind=kind, note=note, x=round(center.x,2), y=round(center.y,2)))
    if len(markers) != len(notes) or len({m['id'] for m in markers}) != len(notes):
        raise ValueError(f"Missing or duplicate label on page {index+1}")
    shapes = []
    for d in page.get_drawings():
        fill = d.get("fill")
        if not fill or abs(d.get("fill_opacity", 0)-.4) > .02 or not box.intersects(d["rect"]):
            continue
        if fill[0] > .7 and fill[1] < .3 and fill[2] < .3:
            kind = "barrier"
        elif fill[0] < .2 and fill[2] > .8:
            kind = "route"
        else:
            continue
        shapes.append(dict(kind=kind, d=path_data(d), fill_rule="evenodd" if d.get("even_odd") else "nonzero"))
    return dict(id=f"audit-{index:02}", title=title, page=index+1, image=name,
                width=box.width, height=box.height, markers=markers, shapes=shapes,
                route_notes=route_notes, type="audit")


def build_bundle(archive, output):
    output = Path(output)
    output.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=output.parent) as temp:
        out = Path(temp)
        with zipfile.ZipFile(archive) as source:
            pdfs = [n for n in source.namelist() if n.lower().endswith(".pdf")]
            audits = [n for n in pdfs if Path(n).name.startswith(AUDIT_PREFIX)]
            if len(audits) != 1:
                raise ValueError("Expected one matching Rheinfels audit PDF")
            with fitz.open(stream=source.read(audits[0]), filetype="pdf") as doc:
                if len(doc) != 8:
                    raise ValueError("Expected the eight-page audit")
                sheets = [audit_sheet(doc, i, out) for i in range(len(doc))]
            refs = []
            for i, member in enumerate(n for n in pdfs if n != audits[0]):
                with fitz.open(stream=source.read(member), filetype="pdf") as doc:
                    for j, page in enumerate(doc):
                        name = f"ref-{i:02}-{j:02}.png"
                        scale = min(2, 2200/max(page.rect.width, page.rect.height))
                        page.get_pixmap(matrix=fitz.Matrix(scale,scale), alpha=False).save(out/name)
                        refs.append(dict(id=name[:-4], title=Path(member).stem, page=j+1, image=name,
                                         width=page.rect.width, height=page.rect.height, markers=[], shapes=[],
                                         route_notes=[], type="reference"))
        manifest = dict(version=1, coordinate_system="PDF page points, not geographic", verification="unverified_plan_annotation",
                        audit_source=Path(audits[0]).name, sheets=sheets+refs)
        (out/"manifest.json").write_text(json.dumps(manifest, ensure_ascii=False), encoding="utf-8")
        output.mkdir(parents=True, exist_ok=True)
        for path in out.iterdir():
            shutil.copyfile(path, output/path.name)
    return manifest


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("archive", type=Path, help="Original WhatsApp ZIP containing the PDFs")
    parser.add_argument("--output", type=Path, default=ROOT/"data"/"castle_plan")
    args = parser.parse_args()
    manifest = build_bundle(args.archive,args.output)
    print(f"Imported {len(manifest['sheets'])} plan sheets into {args.output}")
    print("Local research only. Confirm reuse rights before sharing or publishing.")


if __name__ == "__main__":
    main()
