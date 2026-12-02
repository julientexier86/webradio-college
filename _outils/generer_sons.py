#!/usr/bin/env python3
"""Génère les banques de sons préchargées du cartouchier (32 sons de synthèse).

Tous les sons sont créés par ce script (sinus, bruit filtré, enveloppes) : ils
n'empruntent rien à une œuvre existante et suivent la licence MIT du projet.
Usage : python3 _outils/generer_sons.py   (numpy, scipy et ffmpeg requis)
Sortie : sons/banques/<banque>/NN-nom.mp3 (mono, 44,1 kHz, 96 kbit/s)
         src/banques.js (noms et libellés, repris par l'application)
"""
import json, os, subprocess, sys, tempfile, wave
import numpy as np
from scipy import signal

SR = 44100
RNG = np.random.default_rng(20261202)
RACINE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")

def t(d): return np.arange(int(d * SR)) / SR
def decay(x, k): return np.exp(-x * k)
def mix(*parts, n=None):
    n = n or max(len(p) for p in parts)
    out = np.zeros(n)
    for p in parts: out[:len(p)] += p[:n]
    return out
def put(out, x, start):
    i = int(start * SR)
    end = min(len(out), i + len(x))
    if i < len(out): out[i:end] += x[:end - i]
    return out
def lp(x, f, order=4): return signal.lfilter(*signal.butter(order, f / (SR / 2), "low"), x)
def hp(x, f, order=4): return signal.lfilter(*signal.butter(order, f / (SR / 2), "high"), x)
def bp(x, lo, hi, order=3): return signal.lfilter(*signal.butter(order, [lo / (SR / 2), hi / (SR / 2)], "band"), x)
def noise(d): return RNG.standard_normal(int(d * SR))
def midi(n): return 440 * 2 ** ((n - 69) / 12)

def bell(f, d, partials=((1, 1), (2.76, .45), (5.4, .25), (8.93, .12)), k=3.0):
    x = t(d)
    return sum(a * np.sin(2 * np.pi * f * r * x) * decay(x, k * (1 + .35 * i)) for i, (r, a) in enumerate(partials))
def pluck(f, d, k=7.0):
    x = t(d)
    return (np.sin(2 * np.pi * f * x) + .4 * np.sin(4 * np.pi * f * x) * decay(x, 12)) * decay(x, k)
def saw_note(f, d, cutoff=2600):
    x = t(d)
    s = signal.sawtooth(2 * np.pi * f * x) + signal.sawtooth(2 * np.pi * f * 1.004 * x)
    env = np.minimum(1, x / .04) * np.minimum(1, (d - x) / .12)
    return lp(s, cutoff) * env
def clap(d=.06): return hp(noise(d), 600) * decay(t(d), 70)

def finalize(x, cible_rms=-18.0, crete=.8):
    x = np.asarray(x, dtype=float)
    x = x - np.mean(x)
    n_in, n_out = int(.004 * SR), int(.03 * SR)
    x[:n_in] *= np.linspace(0, 1, n_in)
    x[-n_out:] *= np.linspace(1, 0, n_out)
    rms = np.sqrt(np.mean(x ** 2)) + 1e-9
    x = x * (10 ** (cible_rms / 20) / rms)
    x = crete * np.tanh(x / crete)
    return x

# ---------------------------------------------------------------- Banque 1
def bonne_reponse():
    out = np.zeros(int(1.6 * SR))
    for i, n in enumerate((72, 76, 79, 84)): put(out, pluck(midi(n), 1.0, 4.5), .11 * i)
    return out
def mauvaise_reponse():
    x = t(.8)
    f = 150 - 50 * x / .8
    s = signal.square(2 * np.pi * np.cumsum(f) / SR) + .6 * signal.square(2 * np.pi * np.cumsum(f * 1.5) / SR)
    return lp(s, 1500) * np.minimum(1, (.8 - x) / .1) * .6
def ding(): return bell(1318.5, 1.8, k=2.6)
def gong():
    x = t(3.4)
    p = [(1, 1), (1.47, .7), (1.98, .6), (2.52, .45), (3.2, .35), (4.1, .25)]
    corps = sum(a * np.sin(2 * np.pi * 110 * r * x + 2 * np.sin(2 * np.pi * .8 * x)) * decay(x, 1.1 + .3 * i) for i, (r, a) in enumerate(p))
    return corps + .3 * lp(noise(3.4), 900) * decay(x, 6)
def roulement():
    d = 3.0; out = np.zeros(int(d * SR))
    n = int(d * 28)
    for i in range(n):
        pos = i / 28
        amp = .15 + .85 * (pos / d)
        put(out, lp(noise(.07), 900 + 1500 * pos / d) * decay(t(.07), 38) * amp, pos)
    put(out, hp(noise(.9), 3000) * decay(t(.9), 4) * .6, d - .9 + .05)
    return out
def tic_tac():
    out = np.zeros(int(2.2 * SR))
    for i in range(6):
        f = 1900 if i % 2 == 0 else 1500
        x = t(.05)
        put(out, np.sin(2 * np.pi * f * x) * decay(x, 90) + .4 * bp(noise(.05), 2000, 5000) * decay(x, 80), .3 + i * .33)
    return out
def temps_ecoule():
    out = np.zeros(int(2.6 * SR))
    for i in range(4):
        x = t(.22)
        put(out, (np.sin(2 * np.pi * 1000 * x) + .5 * np.sin(2 * np.pi * 2000 * x)) * np.minimum(1, (.22 - x) / .02) * .7, i * .36)
    put(out, bell(660, 1.2, k=3), 1.55)
    return out
def fanfare():
    out = np.zeros(int(3.0 * SR))
    for pos, notes, d in ((0, (60, 64, 67), .32), (.36, (60, 64, 67), .32), (.72, (65, 69, 72), .32), (1.1, (67, 71, 74, 79), 1.5)):
        for nn in notes: put(out, saw_note(midi(nn), d, 2800) * .35, pos)
    return out

# ---------------------------------------------------------------- Banque 2
def whoosh(montant=True):
    d = 1.3; x = t(d); b = noise(d); out = np.zeros_like(b)
    pas = 40
    for i in range(0, len(b) - 1, len(b) // pas):
        fr = (i / len(b)) if montant else 1 - i / len(b)
        c = 300 * 2 ** (fr * 5)
        seg = slice(i, i + len(b) // pas)
        out[seg] = bp(b[seg], c * .7, c * 1.4, 2)
    env = np.sin(np.pi * x / d) ** (1.5 if montant else 1.5)
    return out * env * 2
def etincelles():
    out = np.zeros(int(1.5 * SR))
    for i in range(14):
        put(out, bell(midi(RNG.integers(88, 100)), .5, ((1, 1), (2.01, .3)), 9) * .5, .05 * i + RNG.random() * .05)
    return out
def trois_notes():
    out = np.zeros(int(1.4 * SR))
    for i, n in enumerate((67, 72, 76)): put(out, mix(pluck(midi(n), .9, 5) * .8, bell(midi(n + 12), .6, ((1, 1),), 6) * .2), .16 * i)
    return out
def impact():
    d = 1.8; x = t(d)
    f = 70 * np.exp(-x * 3) + 38
    corps = np.sin(2 * np.pi * np.cumsum(f) / SR) * decay(x, 3)
    return corps * 1.2 + lp(noise(d), 1800) * decay(x, 9) * .7
def pop():
    d = .35; x = t(d)
    f = 900 * np.exp(-x * 40) + 220
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * decay(x, 22)
def balayage():
    d = .7; b = noise(d); out = np.zeros_like(b)
    n = 20
    for i in range(0, len(b) - 1, len(b) // n):
        c = 6000 * np.exp(-3 * i / len(b)) + 400
        seg = slice(i, i + len(b) // n)
        out[seg] = bp(b[seg], c * .6, c * 1.5, 2)
    return out * np.sin(np.pi * t(d) / d) * 2
def montee_tension():
    d = 3.2; x = t(d)
    f = 80 * 2 ** (x / d * 3)
    drone = signal.sawtooth(2 * np.pi * np.cumsum(f) / SR)
    bruit = hp(noise(d), 1500) * (x / d) ** 2
    return (lp(drone, 2500) * .5 + bruit * .6) * (x / d) ** 1.3 + 0

# ---------------------------------------------------------------- Banque 3
def applaudissements():
    d = 4.2; out = np.zeros(int(d * SR))
    for i in range(int(d * 95)):
        pos = RNG.random() * d
        amp = (np.sin(np.pi * min(1, pos / d)) ** .6) * (.3 + RNG.random() * .7)
        put(out, bp(noise(.05), 700, 6500, 2) * decay(t(.05), 80) * amp, pos)
    return out
def cloche_ecole():
    out = np.zeros(int(3.2 * SR))
    for i in range(7):
        put(out, bell(1568, .5, ((1, 1), (2.4, .5), (5.2, .2)), 9) * .8, i * .13)
    for i in range(7):
        put(out, bell(1568, .5, ((1, 1), (2.4, .5), (5.2, .2)), 9) * .8, 1.5 + i * .13)
    return out
def sonnette():
    out = np.zeros(int(2.6 * SR))
    put(out, bell(659.3, 1.4, ((1, 1), (2, .5), (3, .2)), 3.2), 0)
    put(out, bell(523.3, 1.9, ((1, 1), (2, .5), (3, .2)), 2.6), .75)
    return out
def sifflet():
    d = 1.0; x = t(d)
    f = 2900 + 120 * np.sin(2 * np.pi * 38 * x)
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) + .25 * hp(noise(d), 2500)
    return s * np.minimum(1, x / .03) * np.minimum(1, (d - x) / .05) * .6
def suspense():
    d = 4.5; x = t(d)
    s = sum(np.sin(2 * np.pi * f * x + p) for f, p in ((55, 0), (55.7, 1.1), (82.4, .4), (116.5, 2.0))) * .3
    trem = .7 + .3 * np.sin(2 * np.pi * .9 * x)
    return (lp(s, 400) + .12 * lp(noise(d), 700)) * trem * np.minimum(1, x / 1.2) * np.minimum(1, (d - x) / 1.2)
def boing():
    d = 1.0; x = t(d)
    f = 260 + 220 * np.sin(2 * np.pi * 7 * x * np.exp(-x * 1.5)) * np.exp(-x * 3)
    return (np.sin(2 * np.pi * np.cumsum(f) / SR) + .3 * np.sin(4 * np.pi * np.cumsum(f) / SR)) * decay(x, 3.2)
def klaxon():
    out = np.zeros(int(1.5 * SR))
    for pos, f in ((0, 370), (.55, 311)):
        x = t(.5)
        s = signal.square(2 * np.pi * f * x) + .8 * signal.square(2 * np.pi * f * 1.26 * x)
        put(out, lp(s, 1800) * np.minimum(1, x / .01) * np.minimum(1, (.5 - x) / .03) * .6, pos)
    return out
def carillon_vent():
    d = 3.8; out = np.zeros(int(d * SR))
    for i in range(22):
        put(out, bell(midi(RNG.choice((84, 86, 88, 91, 93, 96))), 1.4, ((1, 1), (2.76, .3)), 4.5) * (.35 + RNG.random() * .4), RNG.random() * 2.4)
    return out

# ---------------------------------------------------------------- Banque 4
def grelots():
    d = 2.6; out = np.zeros(int(d * SR))
    for i in range(30):
        pos = .08 * i + RNG.random() * .02
        if pos > d - .4: break
        g = sum(np.sin(2 * np.pi * (3800 + 700 * j + RNG.random() * 200) * t(.18)) for j in range(3))
        put(out, g * decay(t(.18), 24) * (.35 + .4 * RNG.random()) + hp(noise(.18), 5000) * decay(t(.18), 40) * .3, pos)
    return out
def carillon_noel():
    out = np.zeros(int(4.2 * SR))
    mel = (76, 79, 83, 81, 79, 76, 74, 76, 79)
    for i, n in enumerate(mel): put(out, bell(midi(n), 1.2, ((1, 1), (2.76, .35), (5.4, .15)), 4.2), .38 * i)
    return out
def cloche():
    return bell(523.3, 3.2, ((1, 1), (2.0, .5), (2.4, .4), (3.0, .3), (4.2, .2)), 1.6)
def magie():
    out = np.zeros(int(2.2 * SR))
    for i, n in enumerate((84, 88, 91, 96, 100, 103, 108)):
        put(out, bell(midi(n), .9, ((1, 1), (2.01, .25)), 6) * .6, .07 * i)
    put(out, bell(midi(84), 1.5, ((1, 1), (2, .3)), 3) * .4, .5)
    return out
def tintement():
    out = np.zeros(int(2.0 * SR))
    for pos, n in ((0, 96), (.18, 100), (.5, 98)):
        put(out, bell(midi(n), 1.2, ((1, 1), (2.32, .3), (4.1, .1)), 5.5), pos)
    return out
def compte_a_rebours():
    out = np.zeros(int(3.6 * SR))
    for i in range(3):
        x = t(.16); put(out, np.sin(2 * np.pi * 880 * x) * np.minimum(1, (.16 - x) / .02) * .8, i * .8)
    x = t(.7); put(out, np.sin(2 * np.pi * 1760 * x) * np.minimum(1, (.7 - x) / .1) * .8 + .3 * np.sin(2 * np.pi * 2640 * x) * decay(x, 4), 2.4)
    return out
def boite_a_musique():
    out = np.zeros(int(4.0 * SR))
    mel = (79, 76, 72, 76, 79, 84, 83, 79, 76, 79, 83, 79)
    for i, n in enumerate(mel):
        x = t(.9)
        put(out, (np.sin(2 * np.pi * midi(n + 12) * x) + .3 * np.sin(2 * np.pi * midi(n + 24) * x)) * decay(x, 6), .3 * i)
    return out
def feu_artifice():
    d = 3.4; out = np.zeros(int(d * SR))
    x = t(1.0); f = 500 + 2200 * x
    put(out, np.sin(2 * np.pi * np.cumsum(f) / SR) * .35 * np.minimum(1, (1.0 - x) / .1), 0)
    x2 = t(1.6); put(out, (lp(noise(1.6), 300) * decay(x2, 3) * 1.4 + np.sin(2 * np.pi * 55 * x2) * decay(x2, 3.5)), 1.0)
    for i in range(36):
        put(out, hp(noise(.03), 4000) * decay(t(.03), 90) * RNG.random() * .8, 1.15 + RNG.random() * 1.8)
    return out

BANQUES = [
    ("quiz", "Quiz et jeux", [
        ("bonne-reponse", "Bonne réponse", bonne_reponse), ("mauvaise-reponse", "Mauvaise réponse", mauvaise_reponse),
        ("ding", "Ding", ding), ("gong", "Gong", gong), ("roulement", "Roulement de tambour", roulement),
        ("tic-tac", "Tic-tac", tic_tac), ("temps-ecoule", "Temps écoulé", temps_ecoule), ("fanfare", "Fanfare", fanfare)]),
    ("transitions", "Transitions", [
        ("whoosh-montant", "Balayage montant", lambda: whoosh(True)), ("whoosh-descendant", "Balayage descendant", lambda: whoosh(False)),
        ("etincelles", "Étincelles", etincelles), ("trois-notes", "Trois notes", trois_notes), ("impact", "Impact", impact),
        ("pop", "Pop", pop), ("balayage-court", "Balayage court", balayage), ("montee-tension", "Montée de tension", montee_tension)]),
    ("ambiances", "Réactions et ambiances", [
        ("applaudissements", "Applaudissements", applaudissements), ("cloche-ecole", "Cloche d’école", cloche_ecole),
        ("sonnette", "Sonnette", sonnette), ("sifflet", "Coup de sifflet", sifflet), ("suspense", "Suspense", suspense),
        ("boing", "Boing", boing), ("klaxon", "Klaxon", klaxon), ("carillon-vent", "Carillon à vent", carillon_vent)]),
    ("fetes", "Fêtes", [
        ("grelots", "Grelots", grelots), ("carillon-noel", "Carillon de fête", carillon_noel), ("cloche", "Cloche", cloche),
        ("magie", "Magie", magie), ("tintement", "Tintement de verres", tintement), ("compte-a-rebours", "Compte à rebours", compte_a_rebours),
        ("boite-a-musique", "Boîte à musique", boite_a_musique), ("feu-artifice", "Feu d’artifice", feu_artifice)]),
]

def ecrire(x, chemin):
    pcm = (np.clip(x, -1, 1) * 32767).astype("<i2")
    with tempfile.TemporaryDirectory() as tmp:
        wav = os.path.join(tmp, "s.wav")
        with wave.open(wav, "wb") as w:
            w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
        os.makedirs(os.path.dirname(chemin), exist_ok=True)
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", wav, "-ac", "1", "-ar", str(SR), "-b:a", "96k",
                        "-metadata", "comment=Son de synthese, licence MIT du projet Webradio", chemin], check=True)

def main():
    meta = []
    for bid, nom, sons in BANQUES:
        pads = []
        for i, (slug, label, fabrique) in enumerate(sons, 1):
            rel = f"sons/banques/{bid}/{i}-{slug}.mp3"
            ecrire(finalize(fabrique()), os.path.join(RACINE, rel))
            pads.append([rel, label])
        meta.append({"id": bid, "name": nom, "pads": pads})
    with open(os.path.join(RACINE, "src", "banques.js"), "w", encoding="utf-8", newline="\n") as f:
        f.write("// Généré par _outils/generer_sons.py : banques de sons préchargées du cartouchier.\n")
        f.write("const presetBanks = " + json.dumps(meta, ensure_ascii=False, indent=1) + ";\n")
    print(f"{sum(len(b['pads']) for b in meta)} sons écrits dans sons/banques/")

if __name__ == "__main__":
    sys.exit(main())
