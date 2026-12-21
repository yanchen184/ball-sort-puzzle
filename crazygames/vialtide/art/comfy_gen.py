"""Generate one image per prompt file with a local ComfyUI (Flux dev fp8).

Usage: python comfy_gen.py <name> <prompt-file> [width height seed]
Writes art/raw/<name>.png.
"""
import json
import sys
import time
import urllib.request
from pathlib import Path

HOST = 'http://127.0.0.1:8188'
ROOT = Path(__file__).resolve().parent


def workflow(prompt, width, height, seed):
    return {
        '1': {'class_type': 'UNETLoader', 'inputs': {'unet_name': 'flux1-dev-fp8.safetensors', 'weight_dtype': 'fp8_e4m3fn'}},
        '2': {'class_type': 'DualCLIPLoader', 'inputs': {'clip_name1': 't5xxl_fp8_e4m3fn.safetensors', 'clip_name2': 'clip_l.safetensors', 'type': 'flux'}},
        '3': {'class_type': 'VAELoader', 'inputs': {'vae_name': 'ae.safetensors'}},
        '4': {'class_type': 'CLIPTextEncode', 'inputs': {'text': prompt, 'clip': ['2', 0]}},
        '5': {'class_type': 'FluxGuidance', 'inputs': {'conditioning': ['4', 0], 'guidance': 3.5}},
        '6': {'class_type': 'EmptySD3LatentImage', 'inputs': {'width': width, 'height': height, 'batch_size': 1}},
        '7': {'class_type': 'KSampler', 'inputs': {
            'model': ['1', 0], 'positive': ['5', 0], 'negative': ['5', 0], 'latent_image': ['6', 0],
            'seed': seed, 'steps': 24, 'cfg': 1.0, 'sampler_name': 'euler', 'scheduler': 'simple', 'denoise': 1.0}},
        '8': {'class_type': 'VAEDecode', 'inputs': {'samples': ['7', 0], 'vae': ['3', 0]}},
        '9': {'class_type': 'SaveImage', 'inputs': {'images': ['8', 0], 'filename_prefix': 'vialtide'}},
    }


def call(path, body=None):
    data = json.dumps(body).encode() if body is not None else None
    req = urllib.request.Request(HOST + path, data=data, headers={'Content-Type': 'application/json'})
    with urllib.request.urlopen(req, timeout=60) as res:
        return res.read()


def main():
    name, prompt_file = sys.argv[1], Path(sys.argv[2])
    width = int(sys.argv[3]) if len(sys.argv) > 3 else 1344
    height = int(sys.argv[4]) if len(sys.argv) > 4 else 768
    seed = int(sys.argv[5]) if len(sys.argv) > 5 else 7
    prompt = prompt_file.read_text(encoding='utf-8').strip()
    pid = json.loads(call('/prompt', {'prompt': workflow(prompt, width, height, seed)}))['prompt_id']
    start = time.time()
    while time.time() - start < 900:
        hist = json.loads(call(f'/history/{pid}'))
        if pid in hist:
            entry = hist[pid]
            if entry.get('status', {}).get('status_str') == 'error':
                raise SystemExit(f'FAIL {name}: {json.dumps(entry["status"])[:400]}')
            img = entry['outputs']['9']['images'][0]
            q = f"/view?filename={img['filename']}&subfolder={img['subfolder']}&type={img['type']}"
            out = ROOT / 'raw' / f'{name}.png'
            out.parent.mkdir(exist_ok=True)
            out.write_bytes(call(q))
            print(f'OK {name} {width}x{height} {time.time() - start:.0f}s -> {out}')
            return
        time.sleep(2)
    raise SystemExit(f'FAIL {name}: timeout')


if __name__ == '__main__':
    main()
