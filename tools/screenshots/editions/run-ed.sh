#!/bin/bash
# run-ed.sh <edition> <port> <jobs file> [four]: serve the edition's export, shoot the jobs, then the four guide scripts.
S=/tmp/claude-0/-home-user/5dccbc55-a2d5-5971-82dc-e0339e862e28/scratchpad
ED=$1; PORT=$2; JOBS=$3
export ED BRANDING_DIR=/mnt/project-files/thunder/branding/ S PORT
cd $S/shots
python3 serve.py $S/pdf/web-$ED $PORT > /dev/null 2>&1 &
SRV=$!; sleep 2
one(){ f=$1; shift; e="$*"; d=$S/pdf/ed/$ED/jobs/$f${e:+__$(echo $e | tr '= ' '-_')}; mkdir -p $d; env $e DEBUG=1 timeout 600 node shoot-ed.mjs fixtures/$f.mjs $d http://127.0.0.1:$PORT > $d/log.txt 2>&1; echo "$f $e rc=$? $(ls $d | grep -c png)"; }
export -f one
[ -s "$JOBS" ] && cat $JOBS | xargs -P ${PAR:-3} -L1 bash -c 'one "$@"' _
if [ "$4" = four ]; then
  out=$S/pdf/ed/$ED/four; mkdir -p $out
  export SHOOT=shoot-ed.mjs BASE=http://127.0.0.1:$PORT
  for s in guide-tabs member-tabs guide-status msg-shots; do echo "== $s"; python3 $s.py $out; done
  echo "FOUR DONE $ED $(ls $out | wc -l)"
fi
kill $SRV; echo "HARVEST DONE $ED"
