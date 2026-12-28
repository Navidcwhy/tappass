#!/bin/bash
# klar.sh <ut.mp4>: joins the two halves and the sound, encodes once, measures
printf "file 'd1.mp4'\nfile 'd2.mp4'\n" > l.txt
ffmpeg -v error -y -f concat -safe 0 -i l.txt -i slut.wav -map 0:v -map 1:a -c:v libx264 -preset slow -crf 21 -maxrate 9M -bufsize 18M -pix_fmt yuv420p -colorspace bt709 -color_primaries bt709 -color_trc bt709 -c:a aac -b:a 192k -ar 48000 -movflags +faststart -shortest ut.mp4 && cp ut.mp4 "$1"
ffprobe -v error -count_frames -show_entries stream=codec_type,nb_read_frames,duration -of csv=p=0 ut.mp4; ls -la ut.mp4
ffmpeg -hide_banner -i ut.mp4 -af ebur128=peak=true -vn -f null - 2>&1 | grep -E "I:|Peak:" | tail -2
ffmpeg -v error -y -i ut.mp4 -vf "fps=2.5,scale=170:-1,tile=20x7:padding=3" -frames:v 1 ark.jpg
