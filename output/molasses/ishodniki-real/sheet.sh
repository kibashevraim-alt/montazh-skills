cd $(dirname $0); rm -f st/*.jpg; mkdir -p st; timeout 170 node render.mjs stills "$@"
ffmpeg -v error -y -pattern_type glob -i 'st/*.jpg' -vf "scale=${SW:-640}:-1,tile=${TL:-3x3}:padding=4" -frames:v 1 sh.jpg
