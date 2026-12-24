#!/bin/bash
# Builds the thirteen PDFs: the brochure and its print version, the product
# manual, and the ten role guides (docs/specs/docs-and-pdfs.md, DOC-4). There
# is one set, in FirstPass HQ's own look (Matt, 24 December 2026).
#
#   tools/guides/build-all.sh
#
# The PDFs go to $OUT/pdfs/ (default: a folder in /tmp) and are numbered by the
# build of $BUILD_REF (default origin/main): copy them over docs/pdfs/ once
# they've been checked. WEB=1 writes the role guides' phone pages and AI-ready
# text instead, to $OUT/guides-web/, for docs/guides-web/.
#
# Needs: Python 3 with markdown, pyyaml, pypdf and reportlab; the repository's
# node_modules (npm ci), whose Playwright prints the pages with Chromium
# (CHROMIUM, default /opt/pw-browsers/chromium); and the full git history, so
# the build number is right.
set -u
M=$(cd "$(dirname "$0")" && pwd)
REPO=${REPO:-$(cd "$M/../.." && pwd)}
export BUILD_REF=${BUILD_REF:-origin/main}
N=${N:-$(git -C "$REPO" rev-list --count "$BUILD_REF")}
club="FirstPass HQ"; pre=FirstPass-HQ; img=$REPO/docs/user-guide
OUT=${OUT:-${TMPDIR:-/tmp}/firstpass-pdfs-$N}
out=$OUT/pdfs; mkdir -p "$out/user-guides"
# print.mjs is copied into NODE_DIR and run there, so Playwright resolves from
# its node_modules.
export NODE_DIR=${NODE_DIR:-$OUT/node}
mkdir -p "$NODE_DIR"; [ -e "$NODE_DIR/node_modules" ] || ln -s "$REPO/node_modules" "$NODE_DIR/node_modules"
cd "$M"
if [ "${WEB:-}" = 1 ]; then
  # The phone pages and AI-ready text, from the same text as the PDFs.
  web=$OUT/guides-web; mkdir -p "$web"
  for role in athletes guardians coaches managers committee physios guests statisticians temporary-helpers admins; do
    WEB=1 ROLE=$role python3 build-role-guide.py "$REPO" "$img" "$web" || echo "FAIL web $role"
  done
  echo "DONE: $web"; exit 0
fi
python3 make-problems-brochure.py "$REPO" "$img" "$out/$pre-brochure-build-$N.pdf" "$club brochure · Build $N" || echo "FAIL brochure"
python3 print-bleed.py "$out/$pre-brochure-build-$N.pdf" "$out/$pre-brochure-print-build-$N.pdf" || echo "FAIL print"
python3 make.py build-manual.py "$REPO" "$img" "$out/$pre-product-manual-build-$N.pdf" "$club · Product manual" || echo "FAIL manual"
while IFS='|' read -r role label; do
  ROLE=$role python3 make.py build-role-guide.py "$REPO" "$img" "$out/user-guides/$pre-user-guide-$role-build-$N.pdf" "$club · User guide for $label" || echo "FAIL $role"
done <<R
athletes|Athletes
guardians|Parents and guardians
coaches|Coaches
managers|Managers
committee|Committee
physios|Physios
guests|Guests
statisticians|Statisticians
temporary-helpers|Temporary helpers
admins|Admins
R
echo "DONE: $out"
