"""Makes a printer's PDF from an A4 screen PDF: A4 trim with 3 mm bleed and crop marks, on a 236 x 323 mm sheet.

Usage: python3 print-bleed.py <screen.pdf> <print.pdf>
The bleed is filled with the colour at each page's edge (sampled with pdftoppm), so full-colour covers
run off the trim and white pages stay white. The file name and page number sit outside the trim.
"""
import io, os, subprocess, sys, tempfile
from pypdf import PdfReader, PdfWriter, Transformation
from pypdf.generic import RectangleObject
from reportlab.pdfgen import canvas
from reportlab.lib.units import mm
from PIL import Image

src, out = sys.argv[1:3]
W, H, OFF, BLEED = 236 * mm, 323 * mm, 10 * mm, 3 * mm
TW, TH = 210 * mm, 297 * mm
reader = PdfReader(src)
tmp = tempfile.mkdtemp()
subprocess.run(["pdftoppm", "-r", "20", "-png", src, os.path.join(tmp, "p")], check=True)
pngs = sorted(os.listdir(tmp), key=lambda f: int(f.rsplit("-", 1)[1][:-4]))


def edge_colours(path):
    im = Image.open(os.path.join(tmp, path)).convert("RGB")
    w, h = im.size
    pick = lambda x, y: tuple(c / 255 for c in im.getpixel((x, y)))
    # left, right, top, bottom edges sampled at their middles, plus the corners
    return dict(l=pick(1, h // 2), r=pick(w - 2, h // 2), t=pick(w // 2, 1), b=pick(w // 2, h - 2),
                tl=pick(1, 1), tr=pick(w - 2, 1), bl=pick(1, h - 2), br=pick(w - 2, h - 2))


writer = PdfWriter()
name = os.path.basename(out)
for i, (page, png) in enumerate(zip(reader.pages, pngs), 1):
    e = edge_colours(png)
    buf = io.BytesIO()
    c = canvas.Canvas(buf, pagesize=(W, H))
    x0, y0, x1, y1 = OFF, OFF, OFF + TW, OFF + TH
    # Bleed: a strip on each side in that edge's colour, corners in the corner colours
    def rect(col, x, y, w, h):
        c.setFillColorRGB(*col); c.setStrokeColorRGB(*col); c.rect(x, y, w, h, fill=1, stroke=0)
    rect(e["l"], x0 - BLEED, y0, BLEED, TH); rect(e["r"], x1, y0, BLEED, TH)
    rect(e["b"], x0, y0 - BLEED, TW, BLEED); rect(e["t"], x0, y1, TW, BLEED)
    rect(e["bl"], x0 - BLEED, y0 - BLEED, BLEED, BLEED); rect(e["br"], x1, y0 - BLEED, BLEED, BLEED)
    rect(e["tl"], x0 - BLEED, y1, BLEED, BLEED); rect(e["tr"], x1, y1, BLEED, BLEED)
    # Crop marks: 5 mm lines starting 3 mm outside the trim (clear of the bleed)
    c.setStrokeColorRGB(0, 0, 0); c.setLineWidth(0.25)
    for x in (x0, x1):
        c.line(x, y0 - BLEED - 1 * mm, x, y0 - BLEED - 6 * mm); c.line(x, y1 + BLEED + 1 * mm, x, y1 + BLEED + 6 * mm)
    for y in (y0, y1):
        c.line(x0 - BLEED - 1 * mm, y, x0 - BLEED - 6 * mm, y); c.line(x1 + BLEED + 1 * mm, y, x1 + BLEED + 6 * mm, y)
    c.setFont("Helvetica", 6); c.setFillColorRGB(0, 0, 0)
    c.drawString(x0 + 6 * mm, 3.5 * mm, f"{name} · page {i} of {len(reader.pages)} · A4 trim, 3 mm bleed")
    c.showPage(); c.save()
    sheet = PdfReader(io.BytesIO(buf.getvalue())).pages[0]
    page.add_transformation(Transformation().translate(OFF, OFF))
    page.mediabox = RectangleObject([0, 0, W, H])
    sheet.merge_page(page)
    sheet.mediabox = RectangleObject([0, 0, W, H])
    sheet.trimbox = RectangleObject([x0, y0, x1, y1])
    sheet.bleedbox = RectangleObject([x0 - BLEED, y0 - BLEED, x1 + BLEED, y1 + BLEED])
    writer.add_page(sheet)
writer.write(out)
print(out, len(reader.pages), "pages")
