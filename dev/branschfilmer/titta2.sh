# varje film: ett rutnät med en bild per 0,55 s
f=$1; D=$(python3 -c "import json;print(json.load(open('br_$f/meta.json'))['dur'])"); rm -rf stbr/$f; mkdir -p stbr/$f
T=$(python3 -c "print(','.join('%.2f'%(.25+i*${2:-.6}) for i in range(int(($D-.25)/${2:-.6})+1)))")
node drv/r.mjs br_$f frames $T stbr/$f 2>&1 | grep -i "error\|fel" | head -5
montage $(ls stbr/$f/*.png | sort -t_ -k2 -V) -tile 14x -geometry 170x+3+3 stbr/$f.jpg
