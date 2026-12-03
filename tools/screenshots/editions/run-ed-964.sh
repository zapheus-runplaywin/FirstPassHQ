#!/bin/bash
# run-ed.sh <edition> <port> <jobs file> [four]  (env P = workspace with shots/, web-<edition>/, ed/)
ED=$1; PORT=$2; JOBS=$3
export ED BRANDING_DIR=/mnt/project-files/thunder/branding/ P PORT
cd $P/shots
python3 serve.py $P/web-$ED $PORT > /dev/null 2>&1 &
SRV=$!; sleep 2
one(){ f=$1; shift; e="$*"; d=$P/ed/$ED/jobs/$f${e:+__$(echo $e | tr '= ' '-_')}; mkdir -p $d; env $e DEBUG=1 timeout 600 node shoot-ed.mjs fixtures/$f.mjs $d http://127.0.0.1:$PORT > $d/log.txt 2>&1; echo "$f $e rc=$? $(ls $d | grep -c png)"; }
export -f one
[ -s "$JOBS" ] && cat $JOBS | xargs -P ${PAR:-2} -L1 bash -c 'one "$@"' _
if [ "$4" = four ]; then
  out=$P/ed/$ED/four; mkdir -p $out
  export SHOOT=shoot-ed.mjs BASE=http://127.0.0.1:$PORT
  for s in guide-tabs member-tabs guide-status msg-shots; do echo "== $s"; python3 $s.py $out; done
  echo "FOUR DONE $ED $(ls $out | wc -l)"
fi
kill $SRV; echo "HARVEST DONE $ED"
