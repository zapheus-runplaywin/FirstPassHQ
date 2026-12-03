"""Builds a card-style PDF: prints until the contents page numbers settle, then once more without the page markers.

Usage: python3 make.py <builder.py> <edition> <repo> <images dir> <out.pdf> <footer text> [extra builder args]
Needs a folder with node_modules -> playwright: set NODE_DIR (default: the scratch shoot folder).
"""
import json, os, re, shutil, subprocess, sys, tempfile
from pypdf import PdfReader, PdfWriter

builder, edition, repo, imgdir, out, footer, *extra = sys.argv[1:]
here = os.path.dirname(os.path.abspath(__file__))
node_dir = os.environ["NODE_DIR"]
shutil.copy(os.path.join(here, "print.mjs"), os.path.join(node_dir, "print.mjs"))
tmp = tempfile.mkdtemp()


def build(pages=None):
    args = ["python3", os.path.join(here, builder), edition, repo, imgdir, tmp] + extra
    if pages is not None:
        pj = os.path.join(tmp, "pages.json"); json.dump(pages, open(pj, "w")); args.append(pj)
    subprocess.run(args, check=True, cwd=here)


def pdf(name, foot):
    o = os.path.join(tmp, name + ".pdf")
    subprocess.run(["node", "print.mjs", os.path.join(tmp, name + ".html"), o] + ([foot] if foot else []), check=True, cwd=node_dir)
    return o


def marks(reader):
    found = {}
    for i, pg in enumerate(reader.pages, 1):
        for m in re.findall(r"@@([\w-]+)@@", pg.extract_text() or ""):
            found.setdefault(m, i)
    return found


build()
pages = marks(PdfReader(pdf("body", footer)))
# Print with the page numbers in the contents until they stop moving, so the contents is always right.
for _ in range(4):
    build(pages)
    body = PdfReader(pdf("body", footer))
    now = marks(body)
    if now == pages:
        break
    pages = now
else:
    sys.exit("contents page numbers did not settle")
# The markers are only for finding the pages: print the final copy without them, so nobody who
# searches or copies the text of the PDF meets them.
n = len(body.pages)
html = os.path.join(tmp, "body.html")
text = open(html, encoding="utf-8").read()
stripped = re.sub(r'(<div class="marker">)@@[\w-]+@@(</div>)', r"\1&nbsp;\2", text)
if stripped != text:
    open(html, "w", encoding="utf-8").write(stripped)
    body = PdfReader(pdf("body", footer))
    if len(body.pages) != n or marks(body):
        sys.exit("taking the markers out changed the pages")
cover = PdfReader(pdf("cover", None))
w = PdfWriter()
w.append(cover, pages=[0])
w.append(body)
w.write(out)
print(out, len(body.pages) + 1, "pages;", len(pages), "markers found")
