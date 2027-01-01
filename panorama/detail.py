"""Detail pass: upscale a raw 1536x768 render to 4096x2048, then repaint the band people actually look at
in overlapping tiles at low strength, so close-ups are sharp. Each tile starts from its finished neighbour.
usage: detail.py weights.pth raw.png scene-id out.png sd-cli cache-dir"""
import json, pathlib, subprocess, sys, numpy as np
from PIL import Image
from finish import upscale
weights, raw, name, out, cli, cache = sys.argv[1:7]; cache = pathlib.Path(cache)
W, H, TW, TH, Y, N = 4096, 2048, 1024, 1152, 448, 5
here = pathlib.Path(__file__).parent; setting = json.loads((here / "prompts.json").read_text())["tiles"][name]
prompt = f"Photograph, sharp focus, crisp fine detail, natural skin and fabric and stone textures. Ancient India, mythic age. {setting}. Photorealistic epic historical film still."
base = np.asarray(upscale(weights, raw).resize((W, H), Image.LANCZOS), np.float32).copy(); cur = base.copy(); done = np.zeros(W, bool)
order = [2, 1, 3, 0, 4]  # start with the middle, where the story is
for n, k in enumerate(order):
    x0 = (round(W * (k + .5) / N) - TW // 2) % W; cols = (x0 + np.arange(TW)) % W; t, r = cache / "tile.png", cache / f"tile{k}.png"
    Image.fromarray(cur[Y:Y + TH][:, cols].round().clip(0, 255).astype(np.uint8)).save(t)
    subprocess.run([cli, "--diffusion-model", cache / "klein.gguf", "--vae", cache / "vae.safetensors", "--llm", cache / "llm.gguf", "-p", prompt, "--cfg-scale", "1", "--steps", "8", "--strength", "0.38", "-i", t, "-W", str(TW), "-H", str(TH), "--diffusion-fa", "--mmap", "--vae-tiling", "-s", "5", "-t", "4", "-o", r], check=True)
    new = np.asarray(Image.open(r).convert("RGB"), np.float32); old = cur[Y:Y + TH][:, cols]
    new = new + (old.mean((0, 1)) - new.mean((0, 1)))  # keep the overall colour steady from tile to tile
    ramp = lambda m: np.clip(np.linspace(0, 1, m), 0, 1) ** 2 * (3 - 2 * np.linspace(0, 1, m))
    wx, lap = np.ones(TW), TW - W // N; 
    wx[:lap] = ramp(lap); wx[-lap:] = ramp(lap)[::-1]
    if n == 0: wx[:] = 1; wx[:24] = ramp(24); wx[-24:] = ramp(24)[::-1]
    wy = np.ones(TH); wy[:140] = ramp(140); wy[-140:] = ramp(140)[::-1]
    a = (wy[:, None] * wx[None])[..., None]; cur[Y:Y + TH, cols] = old * (1 - a) + new * a; done[cols] = True
Image.fromarray(cur.round().clip(0, 255).astype(np.uint8)).save(out)
