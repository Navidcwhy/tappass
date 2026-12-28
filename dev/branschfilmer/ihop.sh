declare -A NM=([frisor]=frisor [naglar]=naglar [kaffe]=cafe [bulle]=bageri [bukett]=blommor [lunch]=restaurang)
f=$1; cd /home/claude/reel/render; ut=br/leverans/tappass-${NM[$f]}.mp4
ffmpeg -v error -y -i bild_br_$f.mp4 -i br/slut_$f.wav -map 0:v -map 1:a -vf "scale=in_range=full:out_range=tv:in_color_matrix=bt709:out_color_matrix=bt709:flags=accurate_rnd+full_chroma_int,format=yuv420p" -c:v libx264 -preset medium -crf 17 -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv -c:a aac -b:a 192k -movflags +faststart $ut
echo $ut $(ffprobe -v error -show_entries stream=codec_name,width,height,nb_frames,duration -of csv=p=0 $ut | tr '\n' ' ') $(du -h $ut | cut -f1)
