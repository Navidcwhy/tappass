# gor.sh <film> <bild|ljud|allt>: bygger, renderar bild och tre ljudspår
f=$1; v=${2:-allt}; cd /home/claude/reel/render
[ "$v" != ljud ] && node drv/r.mjs br_$f film bild_br_$f.mp4 > br/logg_$f.txt 2>&1
if [ "$v" != bild ]; then for m in musik fx alla; do
 python3 - $f $m <<'P'
import sys,json; sys.path.insert(0,'/home/claude/reel/render/br'); import bygg,score
f,m=sys.argv[1:]; d=json.load(open('br_%s/meta.json'%f)); open('br_%s/modules/score.js'%f,'w').write(score.score(f,[tuple(x) for x in d['durs']],d['H'],bygg.F[f]['tr'],m))
P
 node drv/r.mjs br_$f audio br/ljud_${f}_$m.wav 2>&1 | grep -v "agent-proxy\|com:443\|invalid:443\|If a host\|Allowed\|Use the" > br/gain_${f}_$m.txt; done; fi
echo "$f $v KLAR"
