#!/bin/bash
# edcrop.sh <edition>: crop the edition's fresh shots to match Thunder's guide images (need.tsv), into new/<edition>/
S=${WORK:?set WORK to a scratch folder holding shoot/}
ED=$1; G=/home/user/FirstPassHQ/docs/user-guide; mkdir -p $S/new/$ED
one(){ n=$1; shot=$2; if [ -f "$S/shots/$ED/$shot" ]; then python3 /mnt/project-files/thunder/screenshots/editions/match.py $G/$n.png $S/new/$ED/$n.png $S/shots/$ED/$shot 2>&1 | tail -1; else echo "MISSING $n $shot"; fi; }
export -f one; export S ED G
cat /mnt/project-files/thunder/screenshots/editions/need-694.tsv | tr '\t' ' ' | xargs -P ${PAR:-4} -L1 bash -c 'one "$0" "$1"'
