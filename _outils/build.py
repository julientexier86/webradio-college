#!/usr/bin/env python3
"""Assemble la page unique `index.html` à partir de `src/`.

Utilisation : python3 _outils/build.py
Aucune dépendance externe. Le fichier produit contient la feuille de style
et les quatre scripts (catalogue, fiches, banques, application) en ligne.
"""
import base64
from pathlib import Path

racine = Path(__file__).resolve().parent.parent
src = racine / "src"

modele = (src / "index.template.html").read_text(encoding="utf-8")
style = (src / "style.css").read_text(encoding="utf-8")
# Encodeur MP3 (LGPL, fichier séparé et remplaçable) : voir src/vendor/LISEZMOI.txt
encodeur = (src / "vendor" / "lame.min.js").read_text(encoding="utf-8")
script = "\n".join([encodeur] + [(src / nom).read_text(encoding="utf-8") for nom in ("catalogue.js", "fiches.js", "banques.js", "app.js")])

def police(nom, famille, graisse):
    donnees = base64.b64encode((src / "fonts" / nom).read_bytes()).decode()
    return f'@font-face{{font-family:"{famille}";font-weight:{graisse};font-style:normal;font-display:swap;src:url(data:font/woff2;base64,{donnees}) format("woff2")}}'

polices = "\n".join([
    police("BarlowCondensed-700.woff2", "Barlow Condensed", 700),
    police("IBMPlexSans-400.woff2", "IBM Plex Sans", 400),
    police("IBMPlexSans-600.woff2", "IBM Plex Sans", 600),
    police("DSEG7Classic-Bold.woff2", "DSEG7", 700),
])
assert style.count("/*FONTS*/") == 1, "repère /*FONTS*/ absent du style"
style = style.replace("/*FONTS*/", polices)

for marque in ("/*STYLE*/", "/*SCRIPT*/"):
    assert modele.count(marque) == 1, f"repère {marque} absent ou en double dans le modèle"
assert "</script" not in script.lower(), "séquence </script interdite dans le code"
assert "</style" not in style.lower(), "séquence </style interdite dans la feuille de style"

page = modele.replace("/*STYLE*/", style).replace("/*SCRIPT*/", script)
(racine / "index.html").write_text(page, encoding="utf-8", newline="\n")
print(f"index.html écrit : {len(page.encode('utf-8')) / 1024:.1f} Kio")
