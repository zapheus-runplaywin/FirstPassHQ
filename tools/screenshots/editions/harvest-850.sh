#!/bin/bash
# harvest.sh <edition> <port> <jobs file> -> pdf/ed/<edition>/jobs/<fixture>[__ENV]/
S=/tmp/claude-0/-home-user/c13cf1d6-8d17-579e-9c24-2e358a96012d/scratchpad
ED=$1; PORT=$2; JOBS=$3
export ED BRANDING_DIR=/mnt/project-files/thunder/branding/ S PORT
cd $S/shots
one(){ f=$1; shift; e="$*"; d=$S/pdf/ed/$ED/jobs/$f${e:+__$(echo $e | tr '= ' '-_')}; mkdir -p $d; env $e DEBUG=1 timeout 400 node shoot-ed.mjs fixtures/$f.mjs $d http://127.0.0.1:$PORT > $d/log.txt 2>&1; echo "$f $e rc=$? $(ls $d | grep -c png)"; }
export -f one
cat $JOBS | xargs -P ${PAR:-2} -L1 bash -c 'one "$@"' _
echo "HARVEST DONE $ED"
