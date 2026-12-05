"""Composes Brainy Town's music and renders it with an orchestral General MIDI soundfont.

Every cue is written here as notes and chord symbols (see score.py), rendered with FluidSynth,
put in a room with sox, levelled, and cut into a seamless loop.

Usage:
  python tools/music/compose.py [--only home,shop] [--soundfont path.sf3]
Needs fluidsynth, sox and ffmpeg on the PATH, plus numpy, scipy, soundfile and mido.
Default soundfont: MuseScore General (MIT), /usr/share/sounds/sf3/MuseScore_General_Full.sf3.
Writes public/audio/music/<cue>.mp3 and src/audio/music-manifest.json.
"""
import argparse
import json
import os
import subprocess
import sys
import tempfile

import numpy as np
import soundfile as sf
from scipy.ndimage import minimum_filter1d, uniform_filter1d

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from score import Song, voicing, bass_of, transpose, chord, fifth_above, pitch  # noqa: E402

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
SR = 44100


# ---------------------------------------------------------------------------------------------
# Writing helpers

PROGS = []  # every progression written, for the harmony checker


def prog(spec, beats=4, start=0):
    """'C | G/B | Am F' -> [(beat, beats, 'C'), ...]; chords inside a bar split it evenly."""
    out, t = [], start
    PROGS.append(out)
    for bar in spec.split('|'):
        cs = bar.split()
        if not cs:
            continue
        d = beats / len(cs)
        for c in cs:
            out.append((t, d, c))
            t += d
    return out


def merged(ch):
    """Joins repeated chords so held parts don't re-strike."""
    out = []
    for t, d, c in ch:
        if out and out[-1][2] == c:
            out[-1] = (out[-1][0], out[-1][1] + d, c)
        else:
            out.append((t, d, c))
    return out


def held(part, ch, low, high, n=4, vel=64, legato=1.0, merge=True):
    prev = None
    for t, d, c in (merged(ch) if merge else ch):
        v = voicing(c, low, high, prev, n)
        prev = v
        part.notes(t, d * legato, v, vel)


def arp(part, ch, low, high, n, pat, step=0.5, vel=60, ring=1.5, accent=8, every=None):
    """Broken chords: pat indexes into an n-note voicing of each chord."""
    prev = None
    every = every or len(pat)
    for t, d, c in merged(ch):
        v = voicing(c, low, high, prev, n)
        prev = v
        k = int(round(d / step))
        for i in range(k):
            p = v[pat[i % len(pat)] % len(v)]
            # Let notes ring, but not far into the next chord.
            dur = min(step * ring, d - i * step + 0.12)
            part.note(t + i * step, dur, p, vel + (accent if i % every == 0 else 0))


def roots(part, ch, octave=2, rhythm=((0, 4),), vel=70, merge=False):
    """Bass notes: rhythm is (offset, beats[, semitones above the bass]) repeated across each chord."""
    span = max(o + d for o, d, *_ in rhythm)
    for t, d, c in (merged(ch) if merge else ch):
        b = bass_of(c, octave)
        k = 0.0
        while k < d - 1e-6:
            for o, du, *iv in rhythm:
                if k + o < d - 1e-6:
                    part.note(t + k + o, min(du, d - k - o), b + (iv[0] if iv else 0), vel)
            k += span


def timp_pitch(sym, low=41, high=55):
    """Timpani note for a chord's bass (kept in the drums' real range)."""
    p = bass_of(sym, 2)
    while p < low:
        p += 12
    while p > high:
        p -= 12
    return p


def roll(part, beat, dur, p, v0, v1, step=0.125):
    k = int(round(dur / step))
    for i in range(k):
        part.note(beat + i * step, step * 1.2, p, int(v0 + (v1 - v0) * i / max(1, k - 1)))


def groove(dr, bar0, nbars, pat, beats=4, vel=(110, 86, 52)):
    """Drum grid: {'kick': 'x...x...'}; X loud, x normal, o soft, . rest."""
    for b in range(nbars):
        for name, s in pat.items():
            step = beats / len(s)
            for i, ch in enumerate(s):
                if ch in 'Xxo':
                    dr.hit((bar0 + b) * beats + i * step, name, vel['Xxo'.index(ch)])


def harmony(spec, start, ch, below=3):
    """A second voice under a melody: for each note, the nearest chord tone at least `below` semitones lower."""
    out, t = [], start
    for tok in spec.split():
        if tok == '|':
            continue
        n, d = tok.split(':')
        if n == 'r':
            out.append(tok)
        else:
            sym = next(c for s0, du, c in ch if s0 <= t + 1e-6 < s0 + du)
            root, ints, bass = chord(sym)
            pcs = {(root + i) % 12 for i in ints}
            p = pitch(n) - below
            while p % 12 not in pcs:
                p -= 1
            out.append(f'{p}:{d}')
        t += float(d.rstrip('+'))
    return ' '.join(out)


def chords_tr(spec, n):
    return ' | '.join(' '.join(transpose(c, n) for c in bar.split()) for bar in spec.split('|'))


def walking(part, ch, vel=74, low=33, high=50):
    """A walking bass: root, chord tones, then a step into the next chord."""
    for i, (t, d, c) in enumerate(ch):
        nxt = ch[(i + 1) % len(ch)][2]
        r = bass_of(c, 2)
        while r > high - 7:
            r -= 12
        while r < low:
            r += 12
        _, ints, _ = chord(c)
        n = bass_of(nxt, 2)
        while n - r > 6:
            n -= 12
        while r - n > 6:
            n += 12
        approach = n - 1 if n > r else n + 1
        if d >= 4:
            seq = [r, r + ints[1], r + 7, approach]
        elif d >= 2:
            seq = [r, approach]
        else:
            seq = [r]
        for k, p in enumerate(seq):
            part.note(t + k * d / len(seq), d / len(seq) * 0.9, p, vel + (8 if k == 0 else 0))


def oompah(part, ch, vel=70, low=57, high=71):
    """Bass on the strong beats, a short chord on the weak ones (a bouncy, toy-band feel)."""
    prev = None
    for t, d, c in ch:
        b = bass_of(c, 2)
        v = voicing(c, low, high, prev, 3)
        prev = v
        f = fifth_above(c, b)
        if f > 50:
            f -= 12
        for o in range(int(d)):
            if o % 2 == 0:
                part.note(t + o, 0.45, b if o % 4 == 0 else f, vel + 6)
            else:
                part.notes(t + o, 0.4, v, vel - 12)


def comp(part, ch, vel=56, low=55, high=72, beats=(1, 3), dur=0.35):
    """Short chords on chosen beats of each bar (piano comping)."""
    prev = None
    for t, d, c in ch:
        v = voicing(c, low, high, prev, 4)
        prev = v
        for b in beats:
            if t % 4 <= b < t % 4 + d:
                part.notes(t - t % 4 + b, dur, v, vel)


# ---------------------------------------------------------------------------------------------
# Brainy Town's cues. Bright, bouncy and friendly; the game cue stays light so the voice comes first.

HOME_A = 'C | Am | F | G | C | Am | Dm7 G7 | C'
HOME_B = 'F | G | Em | Am | F | G | Dm7 G7 | C G7'
HOME_MA = ('C5:.5 E5:.5 G5:1 E5:.5 G5:.5 C6:1 | A5:.5 G5:.5 E5:1 C5:1 r:1 | F5:.5 A5:.5 C6:1 A5:.5 F5:.5 A5:1 | '
           'G5:1.5 F5:.5 E5:.5 D5:.5 r:1 | C5:.5 E5:.5 G5:1 E5:.5 G5:.5 C6:1 | C6:.5 B5:.5 A5:1 E5:1 r:1 | '
           'F5:.5 E5:.5 D5:.5 F5:.5 B4:.5 D5:.5 G5:1 | E5:1 C5:1 r:2')
HOME_MB = ('A5:1 A5:.5 G5:.5 F5:1 C5:1 | D5:.5 G5:.5 B5:1 A5:.5 G5:.5 D5:1 | G5:1 G5:.5 A5:.5 B5:1 E5:1 | '
           'C6:.5 B5:.5 A5:1 E5:.5 C5:.5 A4:1 | A5:1 C6:1 A5:.5 G5:.5 F5:1 | G5:1 B5:1 D6:1.5 r:.5 | '
           'C6:.5 A5:.5 F5:.5 D5:.5 B4:.5 D5:.5 F5:.5 G5:.5 | E5:1 C5:1 r:1 G4:.5 B4:.5')


def home():
    s = Song(bpm=116, bars=16, seed=21)
    A, B = prog(HOME_A), prog(HOME_B, start=32)
    ch = A + B
    marimba = s.part('marimba', 'marimba', 120, 54)
    marimba.line(0, HOME_MA, 92, legato=0.9)
    marimba.line(32, HOME_MB, 74, legato=0.9, octave_shift=-1)
    glock = s.part('glock', 'glock', 96, 74)
    glock.line(0, HOME_MA, 48, legato=0.6, octave_shift=1)
    flute = s.part('flute', 'flute', 104, 70)
    flute.line(32, HOME_MB, 82, legato=0.92)
    clar = s.part('clarinet', 'clarinet', 92, 50)
    clar.line(32, harmony(HOME_MB, 32, B), 64, legato=0.92)
    pizz = s.part('pizz', 'pizz', 112, 80)
    oompah(pizz, ch, 72)
    bass = s.part('bass', 'acbass', 104, 64)
    roots(bass, ch, 2, ((0, 1), (1.5, 0.5), (2, 1, 7), (3, 0.5, 12)), 80)
    strings = s.part('strings', 'strings', 70, 60)
    strings.cc(0, 11, 80)
    held(strings, ch, 55, 74, 3, 44)
    dr = s.drums(112)
    beat = {'kick': 'x.......x.x.....', 'clap': '....x.......x...', 'shaker': 'xoxoxoxoxoxoxoxo', 'tamb': '..o...o...o...o.'}
    groove(dr, 0, 16, beat, vel=(92, 70, 40))
    dr.hit(0, 'crash', 70).hit(32, 'crash', 84).hit(16, 'triangle', 56).hit(48, 'triangle', 56)
    for k in (30, 30.5, 31, 31.5):
        dr.hit(k, 'tomhi' if k < 31 else 'tommid', 70)
    return s, dict(reverb=(40, 50, 80, 100, 10, -4), rms=-19, gain=0.62)


GAME_A = 'G | Em | C | D | G | Em | Am7 | D7'
GAME_B = 'C | D | Bm | Em | C | D | Am7 D7 | G D7'
GAME_COUNTER = 'D5:4 | B4:4 | C5:2 E5:2 | D5:2 F#5:2 | G5:4 | E5:4 | E5:2 C5:2 | D5:2 C5:2'
GAME_MB = ('E5:1 G5:.5 E5:.5 C5:1 r:1 | F#5:1 A5:.5 F#5:.5 D5:1 r:1 | D5:.5 F#5:.5 B5:1 A5:.5 F#5:.5 D5:1 | '
           'E5:1.5 G5:.5 B4:1 r:1 | C5:.5 E5:.5 G5:.5 C6:.5 G5:1 E5:1 | A5:1 F#5:1 D5:1 A4:1 | '
           'C5:.5 E5:.5 G5:1 F#5:.5 A5:.5 C6:1 | B5:2 r:2')


def game():
    s = Song(bpm=118, bars=16, seed=22)
    A, B = prog(GAME_A), prog(GAME_B, start=32)
    ch = A + B
    marimba = s.part('marimba', 'marimba', 110, 50)
    arp(marimba, ch, 55, 79, 4, [0, 2, 1, 3, 2, 1, 3, 2], 0.5, 52, ring=1.2, accent=10, every=4)
    clar = s.part('clarinet', 'clarinet', 84, 72)
    clar.line(0, GAME_COUNTER, 58, legato=0.98)
    flute = s.part('flute', 'flute', 96, 60)
    flute.line(32, GAME_MB, 72, legato=0.9)
    xylo = s.part('xylo', 'xylo', 80, 76)
    xylo.line(32, GAME_MB, 50, legato=0.5)
    pizz = s.part('pizz', 'pizz', 112, 84)
    roots(pizz, ch, 2, ((0, 0.5), (1.5, 0.5), (2, 0.5, 7), (3, 0.5, 12)), 70)
    bass = s.part('bass', 'acbass', 90, 64)
    roots(bass, ch, 2, ((0, 1.5), (2, 1.5)), 66, merge=False)
    dr = s.drums(96)
    groove(dr, 0, 16, {'kick': 'x.....x...x.....', 'rim': '....x.......x...', 'shaker': 'xoooxoooxoooxooo'}, vel=(80, 60, 34))
    groove(dr, 8, 8, {'tamb': '....x.......x...'}, vel=(48, 40, 30))
    dr.hit(32, 'crash', 60)
    return s, dict(reverb=(34, 50, 70, 100, 8, -5), rms=-21, gain=0.5)


SHOP_A = 'F | D7 | Gm7 | C7 | F | D7 | Gm7 C7 | F C7'
SHOP_B = 'Bb | F | G7 | C7 | Bb | F | Gm7 C7 | F C7'
SHOP_MA = ('A4:.667 C5:.333 F5:.667 A5:.333 C6:1 A5:1 | F#5:.667 A5:.333 C6:1 A5:.667 F#5:.333 D5:1 | '
           'G5:.667 Bb5:.333 D6:1 Bb5:.667 G5:.333 F5:1 | E5:1 G5:.667 E5:.333 C5:1 r:1 | '
           'A4:.667 C5:.333 F5:.667 A5:.333 C6:1 A5:1 | C6:.667 A5:.333 F#5:1 D5:1 r:1 | '
           'Bb5:.667 A5:.333 G5:.667 F5:.333 E5:.667 G5:.333 Bb5:1 | A5:1.5 r:1.5 C5:1')
SHOP_MB = ('D5:.667 F5:.333 Bb5:1 F5:1 D5:1 | C5:.667 F5:.333 A5:1 C6:1 A5:1 | '
           'B5:.667 A5:.333 G5:.667 F5:.333 D5:1 B4:1 | C5:.667 E5:.333 G5:.667 Bb5:.333 C6:1 r:1 | '
           'D6:1 Bb5:.667 F5:.333 D5:1 F5:1 | A5:1 F5:.667 C5:.333 A4:1 C5:1 | '
           'D5:.667 F5:.333 G5:.667 Bb5:.333 C6:.667 Bb5:.333 G5:.667 E5:.333 | F5:1.5 r:1.5 C5:1')


def shop():
    s = Song(bpm=104, bars=16, seed=23)
    A, B = prog(SHOP_A), prog(SHOP_B, start=32)
    ch = A + B
    clar = s.part('clarinet', 'clarinet', 110, 54)
    clar.line(0, SHOP_MA, 86, legato=0.88)
    clar.line(32, harmony(SHOP_MB, 32, B), 60, legato=0.88)
    vibes = s.part('vibes', 'vibes', 112, 76)
    vibes.line(0, SHOP_MA, 40, legato=0.7)
    vibes.line(32, SHOP_MB, 88, legato=0.85)
    piano = s.part('piano', 'piano', 88, 64)
    comp(piano, ch, 54, 55, 72, beats=(1, 3), dur=0.3)
    bass = s.part('bass', 'acbass', 116, 62)
    walking(bass, ch, 78)
    dr = s.drums(100)
    dr.program = 40  # brush kit
    swing = {'ride': 'x..x.xx..x.x', 'pedal': '...x.....x..', 'kick': 'o.....o.....', 'snare': '...o.....o..'}
    groove(dr, 0, 16, swing, vel=(80, 62, 44))
    dr.hit(0, 'crash', 50).hit(32, 'crash', 60)
    return s, dict(reverb=(36, 50, 70, 100, 8, -5), rms=-19.5, gain=0.6)


HOUSE_A = 'F | C/E | Dm | Bb | F | C/E | Bb C | F'
HOUSE_B = 'Bb | C | Am | Dm | Bb | C | Gm7 C7 | F'
HOUSE_MA = ('C5:1.5 F5:.5 A5:1 G5:1 | G5:2 E5:1 C5:1 | D5:1.5 F5:.5 A5:1 F5:1 | F5:2 D5:2 | '
            'C5:1.5 F5:.5 A5:1 C6:1 | C6:1 Bb5:1 G5:2 | F5:1 D5:1 E5:1 G5:1 | F5:3 r:1')
HOUSE_MB = ('D6:1.5 C6:.5 Bb5:1 F5:1 | E5:1.5 F5:.5 G5:2 | A5:1.5 G5:.5 E5:1 C5:1 | D5:1 F5:1 A5:2 | '
            'Bb5:1.5 A5:.5 F5:1 D5:1 | C5:1 E5:1 G5:1 C6:1 | Bb5:1 G5:1 E5:1 C5:1 | F5:2 r:2')


def house():
    s = Song(bpm=90, bars=16, seed=24)
    A, B = prog(HOUSE_A), prog(HOUSE_B, start=32)
    ch = A + B
    guitar = s.part('guitar', 'nylon', 112, 58)
    arp(guitar, ch, 43, 74, 5, [0, 3, 2, 4, 1, 3, 2, 4], 0.5, 62, ring=2.2, accent=10, every=8)
    flute = s.part('flute', 'flute', 100, 70)
    flute.line(0, HOUSE_MA, 76, legato=0.95)
    celesta = s.part('celesta', 'celesta', 100, 48)
    celesta.line(32, HOUSE_MB, 74, legato=0.9)
    oboe = s.part('oboe', 'clarinet', 80, 78)
    oboe.line(32, harmony(HOUSE_MB, 32, B), 54, legato=0.95)
    strings = s.part('strings', 'strings', 76, 64)
    strings.cc(0, 11, 84)
    held(strings, ch, 53, 72, 3, 42)
    bass = s.part('bass', 'acbass', 96, 64)
    roots(bass, ch, 2, ((0, 2.5), (2.5, 1.5, 7)), 64)
    dr = s.drums(90)
    groove(dr, 0, 16, {'shaker': 'x.o.x.o.x.o.x.o.'}, vel=(52, 40, 30))
    for bar in range(0, 16, 4):
        dr.hit(bar * 4, 'triangle', 42)
    return s, dict(reverb=(50, 50, 90, 100, 14, -3), rms=-20.5, gain=0.58)


CALM_A = 'C | Am | F | G | C | Am | Dm G | C'
CALM_B = 'F | C | Dm | G | F | C | Dm G | C'
CALM_MA = 'E5:2 G5:1 | C5:2 E5:1 | F5:1 A5:1 C6:1 | B5:2 G5:1 | E5:2 G5:1 | A5:1.5 G5:.5 E5:1 | F5:1 D5:1 B4:1 | C5:3'
CALM_MB = 'A5:2 C6:1 | G5:2 E5:1 | F5:1 A5:1 D6:1 | D6:2 B5:1 | A5:1 G5:1 F5:1 | E5:2 C5:1 | D5:1.5 F5:.5 B4:1 | C5:3'


def calm():
    s = Song(bpm=66, bars=16, beats=3, seed=25)
    A, B = prog(CALM_A, beats=3), prog(CALM_B, beats=3, start=24)
    ch = A + B
    box = s.part('musicbox', 'musicbox', 110, 56)
    box.line(0, CALM_MA, 74, legato=1.0)
    box.line(24, CALM_MB, 70, legato=1.0)
    flute = s.part('flute', 'flute', 76, 72)
    flute.line(24, CALM_MB, 52, legato=0.98, octave_shift=-1)
    harp = s.part('harp', 'harp', 96, 40)
    arp(harp, ch, 48, 76, 4, [0, 1, 2, 3, 2, 1], 0.5, 54, ring=2.5)
    strings = s.part('strings', 'strings', 70, 64)
    strings.cc(0, 11, 80)
    held(strings, ch, 52, 72, 3, 40)
    cello = s.part('cello', 'cello', 70, 84)
    roots(cello, ch, 2, ((0, 3),), 48, merge=True)
    return s, dict(reverb=(70, 40, 100, 100, 24, -1), rms=-22, gain=0.6)


CUES = {'home': home, 'game': game, 'shop': shop, 'house': house, 'calm': calm}


# ---------------------------------------------------------------------------------------------
# Rendering

def run(cmd):
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode != 0:
        raise RuntimeError(' '.join(cmd) + '\n' + r.stderr[-2000:])


def limiter(y, threshold=0.89, look=0.004, release=0.06):
    """Look-ahead peak limiter: never lets a sample pass the threshold, eases back over `release`."""
    peak = np.max(np.abs(y), axis=1)
    need = np.minimum(1.0, threshold / np.maximum(peak, 1e-9))
    w = max(1, int(look * SR))
    g = minimum_filter1d(need, size=2 * w + 1, mode='nearest')
    g = uniform_filter1d(g, size=w, mode='nearest')
    r = int(release * SR)
    g = np.minimum(g, minimum_filter1d(g, size=r, origin=-(r // 2) + 1, mode='nearest'))
    g = uniform_filter1d(g, size=r // 4, mode='nearest')
    g = np.minimum(g, need)  # a hard guarantee, in case smoothing lifted a sample
    return y * g[:, None]


def render(name, make, soundfont, tmp, keep_midi=None):
    song, opt = make()
    loop = opt.get('loop', True)
    mid = os.path.join(tmp, name + '.mid')
    repeats = 3 if loop else 1
    song.write(mid, repeats=repeats, tail_beats=song.beats * 4)
    if keep_midi:
        song.write(os.path.join(keep_midi, name + '.mid'), repeats=1, tail_beats=0)
    raw, wet = os.path.join(tmp, name + '-raw.wav'), os.path.join(tmp, name + '-wet.wav')
    run(['fluidsynth', '-ni', '-q', '-R', '0', '-C', '0', '-r', str(SR), '-g', '0.6',
         '-o', 'synth.polyphony=512', '-F', raw, soundfont, mid])
    rv = [str(v) for v in opt['reverb']]
    run(['sox', raw, wet, 'highpass', '28', 'reverb', *rv, 'equalizer', '3200', '1.2q', '1.2',
         'treble', '1.5', '8000'])
    y, sr = sf.read(wet, dtype='float64')
    assert sr == SR and y.ndim == 2
    L = int(round(song.seconds() * SR))
    if loop:
        body = y[L:2 * L]
    else:
        body = y
    active = body[np.max(np.abs(body), axis=1) > 10 ** (-50 / 20)]
    rms = np.sqrt(np.mean(active ** 2))
    y = y * (10 ** (opt['rms'] / 20) / rms)
    y = limiter(y)
    if loop:
        seg = y[L:2 * L].copy()
        # Blend the last moments into what really precedes the loop start, so the seam is exact.
        k = int(0.06 * SR)
        diff = y[2 * L - k:2 * L] - y[L - k:L]
        opt['seam'] = 20 * np.log10(np.sqrt(np.mean(diff ** 2)) / (np.sqrt(np.mean(y[L - k:L] ** 2)) + 1e-9) + 1e-9)
        w = np.linspace(0, 1, k)[:, None]
        seg[-k:] = seg[-k:] * (1 - w) + y[L - k:L] * w
        pre, post = int(0.5 * SR), int(1.0 * SR)
        out = np.concatenate([seg[-pre:], seg, seg[:post]])
        info = dict(file=name + '.mp3', loopStart=0.5, loopEnd=round(0.5 + L / SR, 4), gain=opt['gain'])
    else:
        loud = np.where(np.max(np.abs(y), axis=1) > 10 ** (-60 / 20))[0]
        out = y[: loud[-1] + int(0.05 * SR)] if len(loud) else y
        f = int(0.3 * SR)
        out[-f:] *= np.linspace(1, 0, f)[:, None]
        info = dict(file=name + '.mp3', loopStart=0, loopEnd=0, gain=opt['gain'])
    wav = os.path.join(tmp, name + '.wav')
    sf.write(wav, out.astype(np.float32), SR, subtype='FLOAT')
    mp3 = os.path.join(ROOT, 'public', 'audio', 'music', name + '.mp3')
    run(['ffmpeg', '-y', '-loglevel', 'error', '-i', wav, '-codec:a', 'libmp3lame', '-b:a', '128k', mp3])
    peak = 20 * np.log10(np.max(np.abs(out)) + 1e-9)
    seam = f"  repeat match {opt['seam']:6.1f} dB" if loop else ''
    print(f'{name:16s} {len(out) / SR:6.1f}s  loop {L / SR if loop else 0:5.1f}s  peak {peak:5.1f} dB{seam}', flush=True)
    return info


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--only', help='comma-separated cue names')
    ap.add_argument('--soundfont', default='/usr/share/sounds/sf3/MuseScore_General_Full.sf3')
    ap.add_argument('--keep-midi', help='also save one pass of each cue as MIDI in this folder')
    args = ap.parse_args()
    names = args.only.split(',') if args.only else list(CUES)
    os.makedirs(os.path.join(ROOT, 'public', 'audio', 'music'), exist_ok=True)
    man_path = os.path.join(ROOT, 'src', 'audio', 'music-manifest.json')
    manifest = json.load(open(man_path)) if os.path.exists(man_path) else {}
    with tempfile.TemporaryDirectory() as tmp:
        for n in names:
            manifest[n] = render(n, CUES[n], args.soundfont, tmp, args.keep_midi)
    manifest = {k: manifest[k] for k in CUES if k in manifest}
    with open(man_path, 'w') as f:
        f.write('{\n' + ',\n'.join(f'  "{k}": {json.dumps(v)}' for k, v in manifest.items()) + '\n}\n')


if __name__ == '__main__':
    main()
