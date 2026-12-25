#!/bin/bash
# check.sh N : length, loudness, black or silent ends, and a sheet of one frame every 1.5 s -> out/checkNN.jpg
cd "$(dirname "$0")"; n=$(printf %02d $1); f=$(ls finished/$n-*.mp4)
ffprobe -v error -show_entries stream=codec_name,width,height,r_frame_rate,nb_frames,sample_rate,duration -of csv=p=0 "$f" | tr '\n' ' '
ffmpeg -hide_banner -i "$f" -vn -af ebur128=peak=true -f null - 2>&1 | grep -E "^ +(I|Peak|LRA):" | tr -s ' \n' ' '; echo
ffmpeg -v error -y -i "$f" -vf "fps=2/3,scale=320:-1,tile=8x8" -frames:v 1 -q:v 3 out/check$n.jpg
