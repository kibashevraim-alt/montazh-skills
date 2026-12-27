set -e
ffmpeg -v error -y -framerate 24 -i frames/%04d.jpg -i mix.wav -filter_complex "[0:v]scale=1080:1920:flags=lanczos,unsharp=5:5:0.5,ass=subs.ass:fontsdir=fonts,format=yuv420p[v];[1:a]loudnorm=I=-14:TP=-1.5:LRA=11,aresample=48000[a]" -map "[v]" -map "[a]" -c:v libx264 -crf 17 -preset medium -c:a aac -b:a 192k -shortest -movflags +faststart ../../output/banya-pod-garazhom.mp4
