#!/bin/bash
# Builds one edition's thirteen PDFs: the brochure and its print version, the
# product manual, and the ten role guides (docs/specs/docs-and-pdfs.md, DOC-4).
#
#   tools/guides/build-all.sh <thunder|warriors|generic>
#
# Run the three editions side by side; together they take about 8 minutes.
# The PDFs go to $OUT/<edition>/ (default: a folder in /tmp) and are numbered
# by the build of $BUILD_REF (default origin/main): copy them over
# docs/pdfs/<edition>/ once they've been checked. WEB=1 writes the role guides'
# phone pages and AI-ready text instead, for docs/guides-web/<edition>/.
#
# Needs: Python 3 with markdown, pyyaml, pypdf and reportlab; the repository's
# node_modules (npm ci), whose Playwright prints the pages with Chromium
# (CHROMIUM, default /opt/pw-browsers/chromium); and the full git history, so
# the build number is right.
set -u
M=$(cd "$(dirname "$0")" && pwd)
REPO=${REPO:-$(cd "$M/../.." && pwd)}
ed=${1:?say which edition: thunder, warriors or generic}
export BUILD_REF=${BUILD_REF:-origin/main}
N=${N:-$(git -C "$REPO" rev-list --count "$BUILD_REF")}
case $ed in
  thunder) club="West Coast Thunder"; pre=West-Coast-Thunder; img=$REPO/docs/user-guide; bf="West Coast Thunder · FirstPass HQ brochure · Build $N";;
  warriors) club="West Coast Warriors"; pre=West-Coast-Warriors; img=$REPO/docs/user-guide-editions/warriors; bf="West Coast Warriors · FirstPass HQ brochure · Build $N";;
  generic) club="FirstPass HQ"; pre=FirstPass-HQ; img=$REPO/docs/user-guide-editions/generic; bf="FirstPass HQ brochure · Build $N";;
  *) echo "unknown edition: $ed" >&2; exit 2;;
esac
OUT=${OUT:-${TMPDIR:-/tmp}/firstpass-pdfs-$N}
out=$OUT/$ed; mkdir -p "$out/user-guides"
# print.mjs is copied into NODE_DIR and run there, so Playwright resolves from
# its node_modules. Each edition gets its own folder, so editions can run side
# by side.
export NODE_DIR=${NODE_DIR:-$OUT/node-$ed}
mkdir -p "$NODE_DIR"; [ -e "$NODE_DIR/node_modules" ] || ln -s "$REPO/node_modules" "$NODE_DIR/node_modules"
cd "$M"
if [ "${WEB:-}" = 1 ]; then
  # The phone pages and AI-ready text, from the same text as the PDFs.
  web=$OUT/guides-web/$ed; mkdir -p "$web"
  for role in athletes guardians coaches managers committee physios guests statisticians temporary-helpers admins; do
    WEB=1 ROLE=$role python3 build-role-guide.py "$ed" "$REPO" "$img" "$web" || echo "FAIL web $role $ed"
  done
  echo "DONE $ed: $web"; exit 0
fi
python3 make-problems-brochure.py "$ed" "$REPO" "$img" "$out/$pre-brochure-build-$N.pdf" "$bf" || echo "FAIL brochure $ed"
python3 print-bleed.py "$out/$pre-brochure-build-$N.pdf" "$out/$pre-brochure-print-build-$N.pdf" || echo "FAIL print $ed"
python3 make.py build-manual.py "$ed" "$REPO" "$img" "$out/$pre-product-manual-build-$N.pdf" "$club · Product manual" || echo "FAIL manual $ed"
while IFS='|' read -r role label; do
  ROLE=$role python3 make.py build-role-guide.py "$ed" "$REPO" "$img" "$out/user-guides/$pre-user-guide-$role-build-$N.pdf" "$club · User guide for $label" || echo "FAIL $role $ed"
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
echo "DONE $ed: $out"
