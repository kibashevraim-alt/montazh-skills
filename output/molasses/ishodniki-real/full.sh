cd $(dirname $0); for i in 0 1 2; do node render.mjs full $i 3 > log$i 2>&1 & done; wait
printf "file part0.mp4\nfile part1.mp4\nfile part2.mp4\n" > l.txt
O=../../output/molasses/molasses-realistic.mp4
ffmpeg -y -v error -f concat -i l.txt -i ../molasses/audio/mix.wav -map 0:v -map 1:a -c:v libx264 -preset slow -crf 20 -maxrate 7500k -bufsize 15M -pix_fmt yuv420p -c:a aac -b:a 192k -movflags +faststart $O && ls -la $O
