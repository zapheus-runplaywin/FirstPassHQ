#!/bin/bash
# four.sh <edition> <port>: the four guide scripts for one edition -> pdf/ed/<edition>/four/
S=/tmp/claude-0/-home-user/c13cf1d6-8d17-579e-9c24-2e358a96012d/scratchpad
ed=$1; port=$2; out=$S/pdf/ed/$ed/four; mkdir -p $out
cd $S/shots
export SHOOT=shoot-ed.mjs ED=$ed BASE=http://127.0.0.1:$port BRANDING_DIR=/mnt/project-files/thunder/branding/
for s in guide-tabs member-tabs guide-status msg-shots; do echo "== $s"; python3 $s.py $out; done
echo "ALL DONE $ed $(ls $out | wc -l)"
