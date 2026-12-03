#!/bin/bash
# harvest.sh <edition> <port> [jobs file]  -> shots/<edition>/<fixture>[__ENV]/
S=${WORK:?set WORK to a scratch folder holding shoot/}
ED=$1; PORT=$2; JOBS=${3:-$S/jobs.txt}
export ED NODE_PATH=/opt/node-tools/node_modules BRANDING_DIR=/mnt/project-files/thunder/branding/
cd $S/shoot
one(){ f=$1; e=$2; d=$S/shots/$ED/$f${e:+__$(echo $e | tr '=' '-')}; mkdir -p $d; if [ -n "$e" ]; then env $e timeout 300 node shoot-ed.mjs fixtures/$f.mjs $d http://127.0.0.1:$PORT > $d/log.txt 2>&1; else timeout 300 node shoot-ed.mjs fixtures/$f.mjs $d http://127.0.0.1:$PORT > $d/log.txt 2>&1; fi; echo "$f $e rc=$?"; }
export -f one; export S PORT
cat $JOBS | xargs -P ${PAR:-4} -L1 bash -c 'one "$0" "$1"'
