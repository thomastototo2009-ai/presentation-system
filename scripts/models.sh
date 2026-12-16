#!/bin/sh
set -eu
mkdir -p models
cd models
fetch_model() {
  if [ ! -f "$1" ]; then
    curl --fail --location --retry 3 -o "$1.part" "$2"
    echo "$3  $1.part" | shasum -a 256 -c -
    mv "$1.part" "$1"
  fi
  echo "$3  $1" | shasum -a 256 -c -
}
fetch_model hand_landmarker.task https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task fbc2a30080c3c557093b5ddfc334698132eb341044ccee322ccf8bcf3607cde1
fetch_model voice.zip https://alphacephei.com/vosk/models/vosk-model-small-en-us-0.15.zip 30f26242c4eb449f948e42cb302dd7a686cb29a3423a8367f99ff41780942498
work=$(mktemp -d ./unpack.XXXXXX)
unzip -q voice.zip -d "$work"
mv "$work/vosk-model-small-en-us-0.15" "$work/model"
COPYFILE_DISABLE=1 tar -czf "$work/voice.tgz" -C "$work" model
mv "$work/voice.tgz" en-us-0.15.tar.gz
rm -r "$work/model"
rmdir "$work"
