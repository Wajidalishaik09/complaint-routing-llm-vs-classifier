"""Resolve real page numbers for the TOC / LOF / LOT from the pass-1 PDF."""
import json, re, subprocess, sys

OUT = "/home/claude/report/"
PDF = OUT + "Research_Report.pdf"

txt = subprocess.run(["pdftotext", "-layout", PDF, "-"],
                     capture_output=True, text=True, check=True).stdout
pages = txt.split("\f")

def norm(s):
    return re.sub(r"\s+", " ", s).strip()

DOTS = re.compile(r"\.{3,}")

# page index (1-based physical) -> list of normalised lines that are NOT toc lines
page_lines = []
for pg in pages:
    lines = []
    for ln in pg.split("\n"):
        if DOTS.search(ln):      # a TOC/LOF/LOT entry, not the heading itself
            continue
        n = norm(ln)
        if n:
            lines.append(n)
    page_lines.append(lines)

def find_page(label):
    """Physical 1-based page where this label appears as a real heading/caption."""
    n = norm(label)
    # exact line match first
    for i, lines in enumerate(page_lines, start=1):
        if n in lines:
            return i
    # fall back to prefix match (captions wrap across lines)
    head = n[:70]
    for i, lines in enumerate(page_lines, start=1):
        for ln in lines:
            if ln.startswith(head):
                return i
    return None

labels = json.load(open(OUT + "labels.json"))

# Offset: the page carrying "Chapter 1 Introduction" is arabic page 1.
ch1 = next((h for h in labels["body"] if h.startswith("Chapter 1")), None)
ch1_phys = find_page(ch1) if ch1 else None
if not ch1_phys:
    print("FATAL: could not locate Chapter 1", file=sys.stderr); sys.exit(1)
offset = ch1_phys - 1

ROMAN = ["", "i", "ii", "iii", "iv", "v", "vi", "vii", "viii", "ix", "x",
         "xi", "xii", "xiii", "xiv", "xv", "xvi", "xvii", "xviii", "xix", "xx"]

def label_page(label):
    phys = find_page(label)
    if phys is None:
        return None
    if phys <= offset:                 # front matter: roman, title page = i
        return ROMAN[phys] if phys < len(ROMAN) else str(phys)
    return str(phys - offset)          # body: arabic

out, missing = {}, []
for group in ("front", "body", "figures", "tables"):
    for lab in labels[group]:
        v = label_page(lab)
        if v is None:
            missing.append(lab)
        else:
            out[lab] = v

json.dump(out, open(OUT + "toc_pages.json", "w"), indent=1)
print(f"resolved {len(out)} labels; offset={offset} (Chapter 1 on physical page {ch1_phys})")
if missing:
    print(f"UNRESOLVED ({len(missing)}):")
    for m in missing[:15]:
        print("   ", m[:90])
