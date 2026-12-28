cd $(dirname $0); rm -f part*.mp4; for i in 0 1 2; do node render.mjs full $i 3 & done; wait
printf "file part0.mp4\nfile part1.mp4\nfile part2.mp4\n" > l.txt
ffmpeg -v error -y -f concat -safe 0 -i l.txt -i audio/mix.wav -map 0:v -map 1:a -c:v libx264 -preset slow -crf 20 -pix_fmt yuv420p -c:a aac -b:a 192k -shortest -movflags +faststart ../../output/molasses/molasses-proba.mp4; ls -la ../../output/molasses
