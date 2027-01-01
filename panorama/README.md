# Scene factory

Makes the 360 pictures and narration for `explorer/` with open models, at no cost per image.

1. **Write** the scene in `prompts.json` (`scenes` for the whole picture, `tiles` for the setting without the main characters).
2. **Draft**: list `id seed` lines in `queue.txt` and push. GitHub Actions renders them in parallel (about 20 minutes) onto the branch `render/panoramas`. Render several seeds and choose by eye; look for extra limbs, wrong clothing and modern objects.
3. **Sharpen**: put the chosen raw images on the branch `render/picks` as `picks/<id>.png`, write a branch name and the ids in `detail-queue.txt`, and push. The result is 4096x2048 on `render/<branch name>`.
4. **Finish**: `python finish.py realesr-general-x4v3.pth <image> <id> ../explorer <yaw> <pitch>` writes the four web sizes. Yaw and pitch choose the thumbnail view.
5. **Narrate**: `python narrate.py kokoro-v1.0.onnx voices-v1.0.bin ../explorer <id>` (needs `kokoro-onnx`, `soundfile`, `ffmpeg`). Listen to the result: the Hindi voice garbles sentences that start with "हनुमान", so put a word before it.

The workflows run only on pushes to the branch named inside them. Change that name to use another branch.

Models: FLUX.2 [klein] 4B and Qwen3-4B (Apache-2.0), Kokoro 82M (Apache-2.0), Real-ESRGAN (BSD-3-Clause). Engine: stable-diffusion.cpp (MIT).
