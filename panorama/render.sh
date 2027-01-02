#!/usr/bin/env bash
# Render one 360 scene on a plain CPU with open, Apache-2.0 FLUX.2 [klein] 4B weights.
# "--setup-only" just fetches the model and builds the engine.
# usage: [EDIT=1] panorama/render.sh <scene-id> <seed> <out.png> [width] [height]
# EDIT=1 starts from panorama/bases/<id>.webp, or the live picture when there is none, and applies the scene's "edits" text.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
id=$1 seed=${2:-1} out=${3:-out.png} W=${4:-1536} H=${5:-768}
work=${PANO_CACHE:-$here/.cache}; mkdir -p "$work"
repo=ai/flux.2-klein
pull() { # digest file
  [ -f "$work/$2" ] && return
  tok=$(curl -fsS "https://auth.docker.io/token?service=registry.docker.io&scope=repository:$repo:pull" | jq -r .token)
  curl -fsSL --retry 5 -H "Authorization: Bearer $tok" -o "$work/$2.part" "https://registry-1.docker.io/v2/$repo/blobs/sha256:$1"
  echo "$1  $work/$2.part" | sha256sum -c --quiet; mv "$work/$2.part" "$work/$2"
}
pull 24a812e8f9b640e21c784164ea48571d8017ca22873696f4badeeabb006d509c klein.gguf
pull ca70d2202afe6415bdbcb8793ba8cd99fd159cfe6192381504d6c4d3036e0f04 vae.safetensors
pull eed555233267a33c7e8ee31682762cc7751b3f6d224039086e0e846f05fffa5d llm.gguf
src=$work/src/vendor/stable-diffusion.cpp; cli=$src/build/bin/sd-cli
if [ ! -x "$cli" ]; then
  pip download stable-diffusion-cpp-python==0.4.7 --no-deps --no-binary :all: -d "$work/pkg"
  mkdir -p "$work/src"; tar xzf "$work"/pkg/*.tar.gz -C "$work/src" --strip-components=1
  cmake -S "$src" -B "$src/build" -DCMAKE_BUILD_TYPE=Release -DGGML_NATIVE=ON -DGGML_LLAMAFILE=ON
  cmake --build "$src/build" -j"$(nproc)" --target sd-cli
fi
[ "$id" = --setup-only ] && exit 0
ref=()
if [ -n "${EDIT:-}" ]; then
  pip install -q pillow
  base=$here/bases/$id.webp; [ -f "$base" ] || base=$here/../explorer/scenes/$id.webp
  python -c 'import sys;from PIL import Image;Image.open(sys.argv[1]).convert("RGB").resize((int(sys.argv[3]),int(sys.argv[4])),Image.LANCZOS).save(sys.argv[2])' "$base" "$work/ref.png" "$W" "$H"
  ref=(-r "$work/ref.png"); prompt=$(jq -er --arg id "$id" '.edits[$id]' "$here/prompts.json")
else
prompt=$(jq -er --arg id "$id" '.style_prefix+" "+.scenes[$id]+" "+.style_suffix' "$here/prompts.json")
fi
# --circularx makes the left and right edges join, so the sphere has no seam.
"$cli" --diffusion-model "$work/klein.gguf" --vae "$work/vae.safetensors" --llm "$work/llm.gguf" \
  -p "$prompt" --cfg-scale 1 --steps 4 -W "$W" -H "$H" --circularx --diffusion-fa --mmap --vae-tiling -s "$seed" -t "$(nproc)" "${ref[@]}" -o "$out"
