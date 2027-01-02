"""Scene picture -> <id>-d.webp, the map that lets the camera move inside it and the world stir.
Top half: nearness (Depth Anything V2 small, Apache-2.0). Bottom left: sky that may drift. Bottom right: leaves, cloth and grass that may sway.
usage: depth.py depth_anything_v2_vits.onnx explorer <scene-id> ..."""
import sys, pathlib, cv2, numpy as np, onnxruntime as ort
W, H, N = 1024, 512, 518
def rays(yaw, pitch, fov, n):
    t = np.tan(np.radians(fov) / 2); x, y = np.meshgrid(np.linspace(-t, t, n), np.linspace(t, -t, n)); z = -np.ones_like(x); p, q = np.radians(pitch), np.radians(yaw)
    y, z = y * np.cos(p) - z * np.sin(p), y * np.sin(p) + z * np.cos(p); return x * np.cos(q) - z * np.sin(q), y, x * np.sin(q) + z * np.cos(q)
def infer(net, rgb):
    x = (cv2.resize(rgb, (N, N), interpolation=cv2.INTER_AREA).astype(np.float32) / 255 - [.485, .456, .406]) / [.229, .224, .225]
    return net.run(None, {net.get_inputs()[0].name: x.transpose(2, 0, 1)[None].astype(np.float32)})[0][0]
def nearness(net, im):
    """One look at the whole sphere gives the layout; square windows along the horizon, fitted to it, give the edges."""
    h, w = im.shape[:2]; roll = [np.roll(infer(net, np.roll(im, s, 1)).astype(np.float32), 0) for s in (0, w // 2)]
    a, b = (cv2.resize(r, (W, H), interpolation=cv2.INTER_CUBIC) for r in roll); b = np.roll(b, -W // 2, 1); k, c = np.polyfit(b[:, W // 8:3 * W // 8].ravel(), a[:, W // 8:3 * W // 8].ravel(), 1); b = b * k + c
    e = np.clip(np.minimum(np.arange(W), W - np.arange(W)) / (W / 8), 0, 1); base = a * e + b * (1 - e)
    acc = np.zeros((H, W), np.float32); ws = acc.copy(); lon, lat = np.meshgrid((np.arange(W) + .5) / W * 2 * np.pi - np.pi, np.pi / 2 - (np.arange(H) + .5) / H * np.pi)
    for yaw in range(-180, 180, 45):
        x, y, z = rays(yaw, 0, 95, N); u = ((np.arctan2(x, -z) / (2 * np.pi) + .5) * w - .5).astype(np.float32); v = (np.arccos(y / np.sqrt(x * x + y * y + z * z)) / np.pi * h - .5).astype(np.float32)
        d = infer(net, cv2.remap(im, u, v, cv2.INTER_LINEAR, borderMode=cv2.BORDER_WRAP)).astype(np.float32)
        q = (lon - np.radians(yaw) + np.pi) % (2 * np.pi) - np.pi; X, Y, Z = np.cos(lat) * np.sin(q), np.sin(lat), np.cos(lat) * np.cos(q); t = np.tan(np.radians(95) / 2); ok = Z > .05; Zs = np.where(ok, Z, 1)
        px, py = X / Zs / t, Y / Zs / t; m = np.clip((1 - np.maximum(abs(px), abs(py))) / .3, 0, 1) * ok
        o = cv2.remap(d, ((px + 1) / 2 * (N - 1)).astype(np.float32), ((1 - py) / 2 * (N - 1)).astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
        o = o * np.sqrt(1 + np.minimum(px * px + py * py, 4)) ** -1; s = m > .3; k, c = np.polyfit(o[s], base[s], 1); acc += (o * max(k, 0) + c) * m; ws += m
    m = np.clip(ws, 0, 1); return base * (1 - m) + acc / np.maximum(ws, 1e-3) * m
def blur(a, s): p = W // 4; return cv2.GaussianBlur(np.concatenate([a[:, -p:], a, a[:, :p]], 1), (0, 0), s)[:, p:-p]
def solid(d, rgb, r=7):
    """Faces must never bend: line the depth up with the outlines in the picture, then level each person so they move as one piece."""
    c = cv2.cvtColor(rgb, cv2.COLOR_RGB2LAB).astype(np.float32)
    for colour, depth, space in ((9, .5, 4), (9, .25, 4), (40, .07, 6), (60, .07, 6), (60, .07, 6), (60, .07, 6)):
        num, den = np.zeros_like(d), np.zeros_like(d)
        for y in range(-r, r + 1):
            for x in range(-r, r + 1):
                if x * x + y * y > r * r: continue
                q = np.roll(np.roll(d, y, 0), x, 1); k = np.roll(np.roll(c, y, 0), x, 1)
                w = np.exp(-(x * x + y * y) / (2 * space * space) - ((k - c) ** 2).sum(-1) / (2 * colour * colour) - (q - d) ** 2 / (2 * depth * depth)); num += w * q; den += w
        d = num / den
    return d.astype(np.float32)
if __name__ == "__main__":
    net = ort.InferenceSession(sys.argv[1]); root = pathlib.Path(sys.argv[2]) / "scenes"
    for id in sys.argv[3:]:
        im = cv2.cvtColor(cv2.imread(str(root / f"{id}.webp")), cv2.COLOR_BGR2RGB); d = nearness(net, im)
        lo, hi = np.percentile(d, 1), np.percentile(d, 99); d = np.clip((d - lo) / (hi - lo), 0, 1); sm = cv2.resize(im, (W, H), interpolation=cv2.INTER_AREA)
        far = (d < .05) & (np.arange(H)[:, None] < H * .5); sky = cv2.erode(far.astype(np.float32), np.ones((9, 9))); sky = blur(sky, 5) * np.clip((H * .5 - np.arange(H)[:, None]) / 30, 0, 1)
        hsv = cv2.cvtColor(sm, cv2.COLOR_RGB2HSV).astype(np.float32); hue, sat, val = hsv[..., 0], hsv[..., 1], hsv[..., 2]
        green = ((hue > 33) & (hue < 88) & (sat > 60) & (val > 25) & (d > .04)).astype(np.float32); sway = np.clip(blur(green, 7) * 1.5 - .25, 0, 1)
        # the near side of every edge reaches a little further, so people move whole and only the background stretches
        d = solid(d.astype(np.float32), sm); d = blur(cv2.dilate(d, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9))), 1.1)
        half = lambda a: cv2.resize(a.astype(np.float32), (W // 2, H), interpolation=cv2.INTER_AREA)
        out = np.concatenate([d, np.concatenate([half(sky), half(sway)], 1)], 0); cv2.imwrite(str(root / f"{id}-d.webp"), (out * 255).round().astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 82]); print(id, (root / f"{id}-d.webp").stat().st_size // 1024, "KB", flush=True)
