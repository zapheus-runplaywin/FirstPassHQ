"""Prints the problems brochure: make.py (cover + body), then the back cover full-bleed at the end.

Usage: NODE_DIR=<folder with node_modules/playwright> python3 make-problems-brochure.py <edition> <repo> <images dir> <out.pdf> <footer text>
"""
import os, subprocess, sys, tempfile
from pypdf import PdfReader, PdfWriter

edition, repo, imgdir, out, footer = sys.argv[1:6]
here = os.path.dirname(os.path.abspath(__file__))
node_dir = os.environ["NODE_DIR"]
tmp = tempfile.mkdtemp()
main = os.path.join(tmp, "main.pdf")
subprocess.run(["python3", os.path.join(here, "make.py"), "build-problems-brochure.py", edition, repo, imgdir, main, footer], check=True, cwd=here)
subprocess.run(["python3", os.path.join(here, "build-problems-brochure.py"), edition, repo, imgdir, tmp], check=True, cwd=here)
back = os.path.join(tmp, "back.pdf")
subprocess.run(["node", "print.mjs", os.path.join(tmp, "back.html"), back], check=True, cwd=node_dir)
w = PdfWriter()
w.append(PdfReader(main))
w.append(PdfReader(back), pages=[0])
w.write(out)
print(out, len(w.pages), "pages")
