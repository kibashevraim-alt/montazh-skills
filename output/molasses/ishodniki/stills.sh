cd $(dirname $0); timeout 170 node render.mjs stills "$@"; ls st/*.jpg >/dev/null
