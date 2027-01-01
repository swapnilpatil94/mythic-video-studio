"""Narrate every beat in English and Hindi with the open Kokoro voice model (Apache-2.0).
usage: narrate.py kokoro-v1.0.onnx voices-v1.0.bin explorer/   -> audio/<scene>.<lang>.mp3 + audio/timing.json"""
import json, subprocess, sys, pathlib, numpy as np, soundfile as sf
from kokoro_onnx import Kokoro
model, voices, root = sys.argv[1], sys.argv[2], pathlib.Path(sys.argv[3])
only = set(sys.argv[4:])
k = Kokoro(model, voices); out = root / "audio"; out.mkdir(exist_ok=True)
tf = out / "timing.json"; timing = json.loads(tf.read_text()) if tf.exists() else {}
VOICE = {"en": ("bm_george", "en-gb", .88), "hi": ("hm_omega", "hi", .9)}
for s in json.loads((root / "journey.json").read_text())["scenes"]:
    if only and s["id"] not in only: continue
    for i, lang in enumerate(("en", "hi")):
        v, code, speed = VOICE[lang]; parts = []; t = 1.2; starts = []; sr = 24000
        parts.append(np.zeros(int(sr * t), np.float32))
        for b in s["beats"]:
            a, sr = k.create(b[i], voice=v, speed=speed, lang=code)
            a = np.asarray(a, np.float32); starts.append([round(t, 2), round(t + len(a) / sr, 2)])
            gap = np.zeros(int(sr * 1.3), np.float32); parts += [a, gap]; t += (len(a) + len(gap)) / sr
        x = np.concatenate(parts); x *= .89 / np.abs(x).max()
        wav = out / "t.wav"; sf.write(wav, x, sr)
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", wav, "-af", "aecho=0.9:0.5:38|61:0.10|0.06,loudnorm=I=-17:TP=-1.5", "-ar", "44100", "-ac", "1", "-b:a", "64k", out / f"{s['id']}.{lang}.mp3"], check=True); wav.unlink()
        timing.setdefault(s["id"], {})[lang] = starts
        print(s["id"], lang, round(t, 1), flush=True)
tf.write_text(json.dumps(timing, separators=(",", ":")))
