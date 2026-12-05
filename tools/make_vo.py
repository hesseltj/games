"""Records every piece in tools/vo/lines.json with the Kokoro-82M neural voice (Apache-2.0) and packs
them into a few bundle files the app downloads once for offline play.

Output: public/audio/vo/pack-NN.bin (clips back to back) and public/audio/vo/index.json
({"packs": [...], "clips": {fnv1a(key): [pack, offset, length, milliseconds]}}).
Clips are cached in tools/vo/cache, so re-running only records new or changed lines.

Usage:
  pip install kokoro-onnx soundfile numpy
  (download kokoro-v1.0.onnx and voices-v1.0.bin from the kokoro-onnx releases)
  python tools/make_vo.py --models <folder with the two model files>
Needs sox and ffmpeg on the PATH.
"""
import argparse
import hashlib
import json
import os
import subprocess
import sys
import tempfile
import time

import numpy as np
import soundfile as sf

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
SR = 24000
PACKS = 12

# A warm, clear storyteller voice for everything; a brighter, faster version for cheers.
STYLES = {
    'normal': dict(voice='af_heart', speed=0.95, pitch=0),
    'number': dict(voice='af_heart', speed=0.95, pitch=0),
    'cheer': dict(voice={'af_heart': 0.55, 'af_bella': 0.45}, speed=1.06, pitch=170),
}
TARGET_RMS_DB = -19.0


def fnv1a(s):
    h = 0x811C9DC5
    for b in s.encode('utf-8'):
        h ^= b
        h = (h * 0x01000193) & 0xFFFFFFFF
    return f'{h:08x}'


def run(cmd):
    r = subprocess.run(cmd, capture_output=True)
    if r.returncode != 0:
        raise RuntimeError(' '.join(cmd) + '\n' + r.stderr.decode(errors='replace'))


class Recorder:
    def __init__(self, models):
        from kokoro_onnx import Kokoro
        self.k = Kokoro(os.path.join(models, 'kokoro-v1.0.onnx'), os.path.join(models, 'voices-v1.0.bin'))
        self.styles = {}

    def style(self, voice):
        if isinstance(voice, str):
            return voice
        key = json.dumps(voice, sort_keys=True)
        if key not in self.styles:
            self.styles[key] = sum(self.k.get_voice_style(n) * w for n, w in voice.items())
        return self.styles[key]

    def say(self, text, style):
        st = STYLES[style]
        samples, sr = self.k.create(text, voice=self.style(st['voice']), speed=st['speed'], lang='en-us')
        assert sr == SR
        return samples.astype(np.float32)


def trim(x, pad=0.03):
    """Cuts the silence before and after, keeping a hair of air so words don't clip."""
    env = np.abs(x)
    idx = np.where(env > 0.012)[0]
    if len(idx) == 0:
        return x
    a = max(0, idx[0] - int(pad * SR))
    b = min(len(x), idx[-1] + int(pad * 1.5 * SR))
    y = x[a:b].copy()
    fade = min(len(y) // 4, int(0.008 * SR))
    if fade > 0:
        y[:fade] *= np.linspace(0, 1, fade)
        y[-fade:] *= np.linspace(1, 0, fade)
    return y


def level(x):
    rms = np.sqrt(np.mean(x ** 2)) + 1e-9
    y = x * (10 ** (TARGET_RMS_DB / 20) / rms)
    peak = np.max(np.abs(y))
    return y * (0.95 / peak) if peak > 0.95 else y


def encode(x, style, tmp):
    wav = os.path.join(tmp, 'a.wav')
    out = os.path.join(tmp, 'a.mp3')
    sf.write(wav, x, SR)
    src = wav
    if STYLES[style]['pitch']:
        shifted = os.path.join(tmp, 'b.wav')
        run(['sox', wav, shifted, 'pitch', str(STYLES[style]['pitch'])])
        src = shifted
    run(['ffmpeg', '-y', '-loglevel', 'error', '-i', src, '-ac', '1', '-ar', str(SR), '-codec:a', 'libmp3lame', '-b:a', '32k',
         '-map_metadata', '-1', '-id3v2_version', '0', out])
    with open(out, 'rb') as f:
        return f.read()


def cache_name(line):
    st = STYLES[line['style']]
    return hashlib.sha1(json.dumps([line['text'], st], sort_keys=True).encode()).hexdigest()[:16] + '.mp3'


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--models', required=True)
    ap.add_argument('--limit', type=int, default=0)
    args = ap.parse_args()
    lines = json.load(open(os.path.join(HERE, 'vo', 'lines.json')))
    cache = os.path.join(HERE, 'vo', 'cache')
    os.makedirs(cache, exist_ok=True)
    todo = [l for l in lines if not os.path.exists(os.path.join(cache, cache_name(l)))]
    if args.limit:
        todo = todo[: args.limit]
    print(f'{len(lines)} clips, {len(todo)} to record', flush=True)
    if todo:
        rec = Recorder(args.models)
        t0 = time.time()
        with tempfile.TemporaryDirectory() as tmp:
            for i, l in enumerate(todo):
                x = level(trim(rec.say(l['text'], l['style'])))
                data = encode(x, l['style'], tmp)
                with open(os.path.join(cache, cache_name(l)), 'wb') as f:
                    f.write(data)
                with open(os.path.join(cache, cache_name(l) + '.ms'), 'w') as f:
                    f.write(str(int(len(x) / SR * 1000)))
                if i % 100 == 0:
                    el = time.time() - t0
                    print(f'  {i}/{len(todo)}  {el/60:.1f} min, ~{el / (i + 1) * (len(todo) - i) / 60:.0f} min left', flush=True)

    # Pack. A clip's pack depends only on its key, so a changed line only changes one pack.
    out_dir = os.path.join(ROOT, 'public', 'audio', 'vo')
    os.makedirs(out_dir, exist_ok=True)
    packs = [bytearray() for _ in range(PACKS)]
    clips = {}
    missing = 0
    for l in lines:
        path = os.path.join(cache, cache_name(l))
        if not os.path.exists(path):
            missing += 1
            continue
        kid = fnv1a(l['key'])
        p = int(kid, 16) % PACKS
        data = open(path, 'rb').read()
        ms = int(open(path + '.ms').read())
        clips[kid] = [p, len(packs[p]), len(data), ms]
        packs[p] += data
    names = []
    for i, b in enumerate(packs):
        name = f'pack-{i:02d}.bin'
        with open(os.path.join(out_dir, name), 'wb') as f:
            f.write(bytes(b))
        names.append(name)
    with open(os.path.join(out_dir, 'index.json'), 'w') as f:
        json.dump({'packs': names, 'clips': clips}, f, separators=(',', ':'))
    # A small summary the app bundles, so it can tell when everything is saved for offline play.
    with open(os.path.join(ROOT, 'src', 'audio', 'vo-packs.json'), 'w') as f:
        json.dump({'packs': names, 'bytes': sum(len(b) for b in packs)}, f)
        f.write('\n')
    total = sum(len(b) for b in packs)
    print(f'packed {len(clips)} clips into {PACKS} packs, {total / 1e6:.1f} MB' + (f' ({missing} not recorded yet)' if missing else ''))


if __name__ == '__main__':
    sys.exit(main())
