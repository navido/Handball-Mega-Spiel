#!/bin/sh
# Joins pictures and sound.   dev/trailer/finish.sh <pictures dir> <sound.wav> <trailer.mp4>
# The loudspeaker of a phone plays no deep drums. So the low end also gets overtones that a phone can play.
set -e
SOUND="[1:a]asplit[a][b];[b]lowpass=f=260,volume=11dB,asoftclip=type=tanh:threshold=0.5,highpass=f=240[h];[a]bass=g=-8:f=110,treble=g=4:f=2500,highpass=f=34[m];[m][h]amix=inputs=2:normalize=0,volume=5dB,alimiter=limit=0.84:level=0[s]"
ffmpeg -y -loglevel error -framerate 30 -i "$1/%04d.jpg" -i "$2" -filter_complex "$SOUND;[0:v]scale=out_color_matrix=bt709:out_range=tv,format=yuv420p[v]" -map "[v]" -map "[s]" \
  -c:v libx264 -preset slow -crf 17 -maxrate 16M -bufsize 24M -profile:v high -colorspace bt709 -color_primaries bt709 -color_trc bt709 -c:a aac -b:a 192k -ar 48000 -t 30 -movflags +faststart "$3"
