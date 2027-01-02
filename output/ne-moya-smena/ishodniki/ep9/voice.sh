say(){ IFS='|' read n w t <<<"$1"; declare -A V=([raya]=EXAVITQu4vr4xnSDxMaL [karina]=pFZP5JQG7iQjIQuC4Bku [timur]=cgSgspJ2msm6clMCkdW9 [guard]=nPczCjzI2devNBz1zQrb [lena]=hpp4J3VqNfWAUOO0d1Us [galya]=XrExE9yKIg1WjnnlVkGX [dina]=cgSgspJ2msm6clMCkdW9 [pharm]=FGY2WhTYpPnrIDTdsKH5 [marat]=iP95p4xoKVk53GoZ742B [oleg]=N2lVS1w4EtoT3dr4eOWO [nura]=Xb7hH8MSUJpSbSDYk0k2 [kolya]=pqHfZKP75CvOlQylNhV4)
[ -s v/$n.mp3 ] && return
python3 -c "import json,sys;json.dump({'text':sys.argv[1],'model_id':'eleven_v3','language_code':'ru','voice_settings':{'stability':0.5}},open(sys.argv[2],'w'))" "$t" v/$n.req
c=$(curl -s -m 60 -o v/$n.tmp -w '%{http_code}' -H 'Content-Type: application/json' -d @v/$n.req "https://api.elevenlabs.io/v1/text-to-speech/${V[$w]}?output_format=mp3_44100_128"); [ $c = 200 ] && mv v/$n.tmp v/$n.mp3 || echo "$n $c $(head -c 300 v/$n.tmp)"; }; export -f say
tr '\n' '\0' < lines.txt | xargs -0 -P2 -I{} bash -c 'say "$1"' _ {}
