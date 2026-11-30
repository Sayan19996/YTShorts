"""Generate a fresh, royalty-free soundtrack for one Short.
Usage: python scripts/music.py <story.json> <timing.json> <out.wav>
timing.json: {"total": seconds, "scenes": [{"start": s, "dur": d}, ...]} (written by render.mjs)

Everything is synthesised from scratch, so there is nothing to license. The story id seeds the
random generator, so every story gets its own tempo, key, chord progression, melody and texture,
and re-rendering the same story gives the same track.
"""
import hashlib, json, sys, wave
import numpy as np

SR = 44100
story = json.load(open(sys.argv[1]))
timing = json.load(open(sys.argv[2]))
out = sys.argv[3]
T = float(timing["total"])
N = int(T * SR)
seed = int(hashlib.sha256(story["id"].encode()).hexdigest()[:8], 16)
R = np.random.default_rng(seed)

# Scales flavour each culture; anything unknown gets a random pick.
SCALES = {
    "minor":      [0, 2, 3, 5, 7, 8, 10],
    "dorian":     [0, 2, 3, 5, 7, 9, 10],
    "phrygian":   [0, 1, 3, 5, 7, 8, 10],
    "hijaz":      [0, 1, 4, 5, 7, 8, 10],
    "pentaminor": [0, 3, 5, 7, 10],
    "in_sen":     [0, 1, 5, 7, 10],
    "penta":      [0, 2, 4, 7, 9],
    "raga_bhairav": [0, 1, 4, 5, 7, 8, 11],
}
CULTURE = {"Norse": ["dorian", "minor"], "Greek": ["minor", "phrygian"], "Egyptian": ["hijaz", "phrygian"],
           "Hindu": ["raga_bhairav", "hijaz"], "Japanese": ["in_sen", "pentaminor"], "Chinese": ["penta", "pentaminor"],
           "Celtic": ["dorian", "penta"], "Aztec": ["pentaminor", "phrygian"], "Mesopotamian": ["hijaz", "phrygian"],
           "Polynesian": ["penta", "dorian"]}
scale = SCALES[R.choice(CULTURE.get(story.get("culture"), list(SCALES)))]
root = 45 + int(R.integers(0, 8))            # MIDI A2..E3
bpm = float(R.uniform(78, 112))
beat = 60 / bpm
pluck_bright = float(R.uniform(0.3, 0.9))
use_drums = R.random() < 0.85
density = float(R.uniform(0.35, 0.75))       # chance of a melody note on each eighth

def hz(m): return 440.0 * 2 ** ((m - 69) / 12)
def deg(d, octave=0):                        # scale degree -> MIDI
    return root + 12 * (octave + d // len(scale)) + scale[d % len(scale)]

t = np.arange(N) / SR
mix = np.zeros(N)

def add(sig, start):
    i = int(start * SR)
    if i >= N: return
    j = min(N, i + len(sig))
    mix[i:j] += sig[: j - i]

def tone(f, dur, decay, harm=(1, .5, .25), vib=0.0):
    n = int(dur * SR); x = np.arange(n) / SR
    ph = 2 * np.pi * f * x + (vib * np.sin(2 * np.pi * 5 * x) if vib else 0)
    s = sum(a * np.sin(ph * (k + 1)) for k, a in enumerate(harm))
    return s * np.exp(-x * decay) * np.minimum(1, x / 0.005)

# chord progression (scale degrees), changes every bar of 4 beats
progs = [[0, 5, 3, 4], [0, 3, 5, 4], [0, 6, 5, 4], [0, 2, 3, 4], [0, 5, 2, 4], [0, 3, 0, 4]]
prog = progs[int(R.integers(len(progs)))]
bar = 4 * beat
nbars = int(T / bar) + 1

for b in range(nbars):
    d = prog[b % len(prog)]
    st = b * bar
    # pad: three stacked chord tones, slow attack
    for k in (0, 2, 4):
        f = hz(deg(d + k, 1))
        n = int(bar * SR) + SR // 2; x = np.arange(n) / SR
        env = np.minimum(1, x / 0.8) * np.minimum(1, (n / SR - x) / 0.6)
        pad = (np.sin(2 * np.pi * f * x) + 0.3 * np.sin(2 * np.pi * f * 2.003 * x)) * env * 0.035
        add(pad, st)
    # bass on beats 1 and 3
    for k in (0, 2):
        add(tone(hz(deg(d, -1)), beat * 1.8, 2.5, (1, .3)) * 0.16, st + k * beat)
    if use_drums:
        for k in range(4):
            if k in (0, 2):  # soft frame-drum kick
                n = int(0.35 * SR); x = np.arange(n) / SR
                add(np.sin(2 * np.pi * (55 + 90 * np.exp(-x * 30)) * x) * np.exp(-x * 9) * 0.35, st + k * beat)
            else:            # shaker
                n = int(0.12 * SR); x = np.arange(n) / SR
                add(R.standard_normal(n) * np.exp(-x * 45) * 0.05, st + k * beat + R.uniform(-0.01, 0.01))
    # melody: plucked notes on eighths, walking around chord tones
    cur = d + 7
    for e in range(8):
        if R.random() < density:
            cur += int(R.choice([-2, -1, -1, 0, 1, 1, 2, 3]))
            cur = int(np.clip(cur, d + 4, d + 12))
            add(tone(hz(deg(cur, 1)), beat * 1.5, 4 + 6 * (1 - pluck_bright), (1, .6 * pluck_bright, .3 * pluck_bright, .15)) * 0.10,
                st + e * beat / 2 + R.uniform(0, 0.012))

# impact on every scene cut: low boom + reversed swell into it
for sc in timing["scenes"][1:]:
    s = sc["start"]
    n = int(0.9 * SR); x = np.arange(n) / SR
    add(np.sin(2 * np.pi * (40 + 60 * np.exp(-x * 12)) * x) * np.exp(-x * 4) * 0.45, s)
    n2 = int(0.5 * SR); x2 = np.arange(n2) / SR
    swell = R.standard_normal(n2) * (x2 / x2[-1]) ** 3 * 0.06
    add(swell, max(0, s - 0.5))

# gentle stereo-free master: fade, soft clip, normalise
fade = np.minimum(1, t / 1.0) * np.minimum(1, (T - t) / 1.5)
mix = np.tanh(mix * fade * 1.4)
mix = mix / (np.abs(mix).max() + 1e-9) * 0.8
with wave.open(out, "wb") as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((mix * 32767).astype(np.int16).tobytes())
print(f"music: {story['id']} bpm={bpm:.0f} root={root} scale={[k for k, v in SCALES.items() if v == scale][0]} drums={use_drums}")
