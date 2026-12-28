# bash sheet2.sh out.jpg t1 t2 ... : stills in two parallel workers, then one contact sheet
cd $(dirname $0); O=$1; shift; T=("$@"); N=${#T[@]}; H=$(((N+1)/2)); P=${PX:-s}; rm -rf ${P}_a ${P}_b
ST=${P}_a node render2.mjs stills "${T[@]:0:$H}" & [ $N -gt $H ] && ST=${P}_b node render2.mjs stills "${T[@]:$H}" & wait
ffmpeg -v error -y -pattern_type glob -i "${P}_[ab]/*.jpg" -vf "scale=${SW:-560}:-1,tile=${TL:-4x2}:padding=4" -frames:v 1 $O
