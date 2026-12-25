#!/bin/bash
# build-part.sh N [workers] : rebuild one part from parts/NN.js -> parts-out/<name>.mp4, .srt
set -e; cd "$(dirname "$0")"; n=$(printf %02d $1); W=${2:-4}; export NODE_PATH=$(npm root -g)
rm -rf out/f$n; mkdir -p out/f$n finished
node film.cjs time $1; python3 audio.py $1
pids=(); for i in $(seq 0 $((W-1))); do node film.cjs film $1 $i $W & pids+=($!); done; for p in "${pids[@]}"; do wait $p; done
name=$(python3 finish.py $1); a=$(ffmpeg -hide_banner -i out/$n.wav -af loudnorm=I=-16:TP=-1.5:LRA=11:print_format=json -f null - 2>&1 | python3 -c "import sys,json;s=sys.stdin.read();d=json.loads(s[s.rindex('{'):s.rindex('}')+1]);print(f\"measured_I={d['input_i']}:measured_TP={d['input_tp']}:measured_LRA={d['input_lra']}:measured_thresh={d['input_thresh']}:offset={d['target_offset']}\")")
ffmpeg -v error -y -framerate 30 -i out/f$n/%05d.jpg -i out/$n.wav -af "loudnorm=I=-16:TP=-1.5:LRA=11:$a" -ar 48000 -c:v libx264 -preset medium -crf 18 -pix_fmt yuv420p -vf "scale=in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p" -color_range tv -colorspace bt709 -color_primaries bt709 -color_trc bt709 -c:a aac -b:a 192k -shortest -movflags +faststart "finished/$name.mp4"
rm -rf out/f$n; echo "finished/$name.mp4"
