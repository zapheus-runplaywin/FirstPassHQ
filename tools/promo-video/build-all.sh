#!/bin/bash
# build-all.sh [parts...] : rebuild every part, or only the ones named
cd "$(dirname "$0")"; for n in ${@:-1 2 3 4 5 6 7 8 9 10 11 12 13 14}; do bash build-part.sh $n || echo "PART $n FAILED"; done; echo ALL-DONE
