"""Finished renders -> web panoramas in four sizes. Small inputs are upscaled with Real-ESRGAN (BSD-3), keeping the 360 seam closed.
usage: finish.py realesr-general-x4v3.pth raw.png scene-id explorer/ [thumb_yaw thumb_pitch]"""
import sys, pathlib, numpy as np, torch, torch.nn as nn, torch.nn.functional as F
from PIL import Image, ImageFilter
class SR(nn.Module):
    def __init__(s, n=32, f=64):
        super().__init__(); b = [nn.Conv2d(3, f, 3, 1, 1), nn.PReLU(f)]
        for _ in range(n): b += [nn.Conv2d(f, f, 3, 1, 1), nn.PReLU(f)]
        s.body = nn.ModuleList(b + [nn.Conv2d(f, 48, 3, 1, 1)])
    def forward(s, x):
        y = x
        for m in s.body: y = m(y)
        return F.pixel_shuffle(y, 4) + F.interpolate(x, scale_factor=4, mode="nearest")
def crop(im, yaw, pitch, fov, w, h):
    a = np.asarray(im, np.float32); H, W = a.shape[:2]; t = np.tan(np.radians(fov) / 2)
    x, y = np.meshgrid(np.linspace(-t, t, w), np.linspace(t * h / w, -t * h / w, h)); z = -np.ones_like(x)
    p, q = np.radians(pitch), np.radians(yaw); y, z = y * np.cos(p) - z * np.sin(p), y * np.sin(p) + z * np.cos(p); x, z = x * np.cos(q) - z * np.sin(q), x * np.sin(q) + z * np.cos(q)
    u = (np.arctan2(x, -z) / (2 * np.pi) + .5) * W - .5; v = np.arccos(y / np.sqrt(x * x + y * y + z * z)) / np.pi * H - .5
    i, j = np.floor(u).astype(int), np.clip(np.floor(v).astype(int), 0, H - 2); fu, fv = (u - i)[..., None], (v - j)[..., None]; g = lambda jj, ii: a[jj, ii % W]
    return Image.fromarray(np.clip((g(j, i) * (1 - fu) + g(j, i + 1) * fu) * (1 - fv) + (g(j + 1, i) * (1 - fu) + g(j + 1, i + 1) * fu) * fv, 0, 255).astype(np.uint8))
def upscale(weights, raw):
    net = SR(); net.load_state_dict(torch.load(weights, map_location="cpu", weights_only=True)["params"]); net.eval()
    x = torch.from_numpy(np.asarray(Image.open(raw).convert("RGB"), np.float32).copy() / 255).permute(2, 0, 1)[None]
    P = 32; x = torch.cat([x[..., -P:], x, x[..., :P]], 3); W = x.shape[3]; cols = []
    with torch.inference_mode():
        for s in range(P, W - P, 256):
            e = min(s + 256, W - P); cols.append(net(x[..., s - P:e + P])[..., P * 4:(e - s + P) * 4])
    return Image.fromarray((torch.cat(cols, 3)[0].clamp(0, 1).permute(1, 2, 0).numpy() * 255).round().astype(np.uint8))
if __name__ == "__main__":
    weights, raw, name, root = sys.argv[1:5]; out = pathlib.Path(root) / "scenes"; out.mkdir(exist_ok=True)
    yaw, pitch = (float(v) for v in sys.argv[5:7]) if len(sys.argv) > 6 else (0, 0)
    im = Image.open(raw).convert("RGB")
    if im.width < 4096: im = upscale(weights, raw)
    im = im.resize((4096, 2048), Image.LANCZOS)
    g = np.random.default_rng(1).normal(0, 1.4, (2048, 4096, 1)); im = Image.fromarray(np.clip(np.asarray(im) + g, 0, 255).astype(np.uint8))
    im.save(out / f"{name}.webp", quality=80, method=6); im.resize((2048, 1024), Image.LANCZOS).save(out / f"{name}-m.webp", quality=78, method=6)
    im.resize((1024, 512), Image.LANCZOS).save(out / f"{name}-s.webp", quality=62, method=6); crop(im, yaw, pitch, 80, 640, 360).save(out / f"{name}-t.webp", quality=76, method=6)
    print(name, *[f"{p.stat().st_size // 1024}KB" for p in sorted(out.glob(name + "*.webp"))])
