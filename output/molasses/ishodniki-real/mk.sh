# bash mk.sh out.jpg idx... : contact sheet of sweep stills
O=$1; shift; n=$#; a=""; for i in "$@"; do a="$a -i sw/$(printf %03d $i).jpg"; done
ffmpeg -v error -y $a -filter_complex "concat=n=$n:v=1:a=0,scale=${SW:-480}:-1,tile=${TL:-4x3}:padding=4" -frames:v 1 $O
