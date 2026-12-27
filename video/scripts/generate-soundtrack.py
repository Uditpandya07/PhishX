import math
import os
import struct
import wave

SAMPLE_RATE = 44100
DURATION = 30.0
NUM_SAMPLES = int(SAMPLE_RATE * DURATION)

left = [0.0] * NUM_SAMPLES
right = [0.0] * NUM_SAMPLES


def add_tone(t_start, dur, freq_start, freq_end=None, amp=0.15, wave_type="sine", pan=0.0, attack=0.01, release=0.08):
    if freq_end is None:
        freq_end = freq_start
    i0 = max(0, int(t_start * SAMPLE_RATE))
    i1 = min(NUM_SAMPLES, int((t_start + dur) * SAMPLE_RATE))
    n = max(1, i1 - i0)
    l_gain = math.cos((pan + 1.0) * math.pi / 4.0)
    r_gain = math.sin((pan + 1.0) * math.pi / 4.0)
    phase = 0.0
    for idx in range(i0, i1):
        rel = (idx - i0) / n
        t_local = (idx - i0) / SAMPLE_RATE
        freq = freq_start + (freq_end - freq_start) * rel
        phase += 2.0 * math.pi * freq / SAMPLE_RATE

        if wave_type == "sine":
            val = math.sin(phase)
        elif wave_type == "tri":
            val = 2.0 * abs(2.0 * ((phase / (2.0 * math.pi)) % 1.0) - 1.0) - 1.0
        elif wave_type == "soft_saw":
            p = (phase / (2.0 * math.pi)) % 1.0
            val = (2.0 * p - 1.0) * 0.6 + math.sin(phase) * 0.4
        else:
            val = math.sin(phase)

        env = 1.0
        if t_local < attack and attack > 0:
            env *= t_local / attack
        t_rem = dur - t_local
        if t_rem < release and release > 0:
            env *= max(0.0, t_rem / release)

        s = val * amp * env
        left[idx] += s * l_gain
        right[idx] += s * r_gain


def add_noise_burst(t_start, dur, amp=0.08, pan=0.0, lp_alpha=0.18):
    i0 = max(0, int(t_start * SAMPLE_RATE))
    i1 = min(NUM_SAMPLES, int((t_start + dur) * SAMPLE_RATE))
    l_gain = math.cos((pan + 1.0) * math.pi / 4.0)
    r_gain = math.sin((pan + 1.0) * math.pi / 4.0)
    prev = 0.0
    seed = 1337
    for idx in range(i0, i1):
        seed = (1103515245 * seed + 12345) & 0x7FFFFFFF
        white = (seed / 0x3FFFFFFF) - 1.0
        prev = prev + lp_alpha * (white - prev)
        rel = (idx - i0) / max(1, i1 - i0)
        env = math.sin(math.pi * rel) ** 1.3
        s = prev * amp * env
        left[idx] += s * l_gain
        right[idx] += s * r_gain


# 1. Steady 120 BPM subtle pulse bed (0s - 25.5s)
beat_dur = 0.5
t = 0.0
while t < 25.5:
    # Kick/sub pulse on every beat
    add_tone(t, 0.16, 110.0, 44.0, amp=0.18, wave_type="sine", pan=0.0, attack=0.003, release=0.12)
    # Crisp hi-hat tick on off-beats
    if int(round(t / beat_dur)) % 2 == 1:
        add_noise_burst(t, 0.045, amp=0.045, pan=0.15, lp_alpha=0.45)
    t += beat_dur

# 2. Beat 1 (0 - 4s): Hook card stack ticks
for k, card_t in enumerate([0.35, 0.95, 1.55]):
    add_tone(card_t, 0.09, 680.0 + k * 140.0, 920.0 + k * 140.0, amp=0.09, wave_type="tri", pan=-0.2 + k * 0.2, attack=0.002, release=0.07)

# 3. Beat 2 (4.0 - 9.5s): Transition whoosh + cursor click + scanner sweep + verdict chime
add_noise_burst(3.85, 0.35, amp=0.10, pan=-0.3, lp_alpha=0.22)
# Cursor click at 4.8s
add_tone(4.80, 0.045, 1450.0, 520.0, amp=0.16, wave_type="tri", pan=0.05, attack=0.001, release=0.035)
# Glowing vertical scanner sweep (4.95s - 6.55s)
add_tone(4.95, 1.60, 220.0, 880.0, amp=0.10, wave_type="soft_saw", pan=-0.4, attack=0.12, release=0.25)
add_tone(4.95, 1.60, 330.0, 1320.0, amp=0.06, wave_type="sine", pan=0.4, attack=0.12, release=0.25)
# Verdict chime at 6.65s
add_tone(6.65, 0.45, 523.25, 523.25, amp=0.11, wave_type="sine", pan=-0.15, attack=0.005, release=0.35)
add_tone(6.73, 0.50, 659.25, 659.25, amp=0.11, wave_type="sine", pan=0.15, attack=0.005, release=0.40)

# 4. Beat 3 (9.5 - 15.0s): Hard contrast cut snap + Bento card pops
add_noise_burst(9.45, 0.12, amp=0.14, pan=0.0, lp_alpha=0.55)
add_tone(9.50, 0.18, 180.0, 65.0, amp=0.20, wave_type="sine", pan=0.0, attack=0.002, release=0.14)
for k, ct in enumerate([10.0, 10.6, 11.2]):
    add_tone(ct, 0.12, 587.33 + k * 110.0, None, amp=0.08, wave_type="tri", pan=-0.25 + k * 0.25, attack=0.003, release=0.09)

# 5. Beat 4 (15.0 - 20.5s): Split comparison impact
add_noise_burst(14.90, 0.25, amp=0.12, pan=0.0, lp_alpha=0.30)
add_tone(15.00, 0.28, 150.0, 52.0, amp=0.22, wave_type="sine", pan=0.0, attack=0.003, release=0.22)
add_tone(16.20, 0.25, 440.0, 660.0, amp=0.08, wave_type="sine", pan=0.25, attack=0.01, release=0.18)

# 6. Beat 5 (20.5 - 25.5s): Ecosystem synth swell
for freq, pan in [(220.0, -0.35), (277.18, 0.0), (329.63, 0.35), (440.0, 0.15)]:
    add_tone(20.50, 4.8, freq, None, amp=0.055, wave_type="sine", pan=pan, attack=0.45, release=0.8)

# 7. Beat 6 (25.5 - 30.0s): Brand lockup resolving Cmaj9 chord + gentle fade
add_tone(25.50, 0.25, 130.81, 65.41, amp=0.20, wave_type="sine", pan=0.0, attack=0.005, release=0.20)
for freq, pan in [(261.63, -0.3), (329.63, 0.2), (392.00, -0.15), (493.88, 0.3), (587.33, 0.0)]:
    add_tone(25.55, 4.2, freq, None, amp=0.065, wave_type="sine", pan=pan, attack=0.08, release=1.4)

# Soft limiter / normalize
peak = max(max(abs(x) for x in left), max(abs(x) for x in right), 1e-6)
scale = min(1.0, 0.88 / peak)

os.makedirs(r"C:\PhishX\video\public", exist_ok=True)
out_wav = r"C:\PhishX\video\public\soundtrack.wav"
with wave.open(out_wav, "wb") as wf:
    wf.setnchannels(2)
    wf.setsampwidth(2)
    wf.setframerate(SAMPLE_RATE)
    frames = bytearray()
    for l_val, r_val in zip(left, right):
        li = max(-32767, min(32767, int(l_val * scale * 32767)))
        ri = max(-32767, min(32767, int(r_val * scale * 32767)))
        frames.extend(struct.pack("<hh", li, ri))
    wf.writeframes(bytes(frames))

print(f"Generated {out_wav}: {DURATION}s stereo @ {SAMPLE_RATE}Hz")
