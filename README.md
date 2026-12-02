# Webradio scolaire : version Forge (page unique)

Version 1.0 Forge, 1er décembre 2026, interface refondue le jour même. Application autonome : un seul fichier `index.html`, sans serveur, sans compte, sans fichier à côté.

## Utiliser

Ouvrir `index.html` dans un navigateur récent, ou l'adresse publiée par la Forge. Le micro n'est disponible que depuis une adresse sécurisée (https ou `localhost`). Le parcours de la première séance est celui de la version de l'établissement : se former, préparer une émission, répéter dans le studio, enregistrer, vérifier avant diffusion.

## Les six rubriques

1. **Tableau de bord** : l'émission en cours (conducteur dessiné en bandes colorées, durée prévue), l'état du niveau d'entrée, les boutons F1 à F8 et l'avancement du parcours, du studio et des ressources.
2. **Préparer une émission** : conducteur, chronologie, durées, impression et export CSV.
3. **Studio d'enregistrement** : texte du passage en cours, chronomètre, capture audio, niveau, jingles et **prompteur** (voir plus bas).
4. **Cartouchier** : les 8 boutons sonores, avec écoute, affectation et licence.
5. **Se former, installer, enregistrer** : fiches de séance, installation du studio et prise de son, parcours, lexique et rôles (trois onglets).
6. **Ressources** : guides, autorisations, plans du studio et modèles.

Le thème est sombre par défaut ; le bouton en bas du menu bascule vers le thème clair (choix conservé dans le navigateur). Un **ciel étoilé** très discret anime le fond du thème sombre et passe au rouge pendant l'antenne ; il s'arrête tout seul si le système demande de réduire les animations, et le bouton « Ciel étoilé » du menu le coupe. Sur téléphone, le menu devient une barre défilante.

## Format de la prise

Le Studio propose le format de la prise : **MP3 192 kbit/s stéréo** (par défaut, lisible partout) ou **WebM Opus 128 kbit/s** (plus léger, pour Chrome, Edge et Firefox). Le fichier est nommé d'après l'émission, la date et l'heure, et se télécharge depuis le Studio. Les prises d'une séance s'accumulent dans une liste (jusqu'à 12, ou 600 Mio) : chacune a son lecteur, son bouton Télécharger et son bouton Supprimer, et une nouvelle prise ne remplace jamais la précédente (« prise1 », « prise2 »… dans le nom du fichier). Elles ne sont gardées qu'en mémoire du navigateur : le navigateur prévient avant de fermer la page tant qu'une prise n'est pas téléchargée. Si l'encodage MP3 n'est pas possible sur le poste, l'application l'indique et enregistre en WebM, Ogg ou M4A. Le MP3 est encodé dans la page pendant la prise (environ 85 Mo par heure).

L'encodeur MP3 (lamejs, portage de LAME) est sous **licence LGPL 3.0**, seule exception à la licence MIT : il reste un fichier séparé et remplaçable, `src/vendor/lame.min.js`, voir `src/vendor/LISEZMOI.txt` et `src/vendor/LGPL-3.0.txt`.


## Vumètres et antenne

- **Trois vumètres dans le Studio.** Le niveau de l'**entrée** (micro, après le réglage de niveau), celui des **jingles** et celui du **mix enregistré**, chacun avec son propre réglage. Le tableau de bord et la barre de l'application montrent le mix. En mode console, le premier vumètre montre le mix reçu en USB et celui des jingles disparaît. Chaque vumètre affiche des segments verts, ambre puis rouge de −40 à 0 dB, attaque immédiate et retombée lente pour rester lisible. Le message « Crête élevée · baisse le niveau » apparaît près de 0 dB.
- **Écoute de l'ingénieur du son.** Un circuit à part, jamais enregistré, envoie le son dans le casque du poste : **Rien**, **Jingles seulement** (réglage de départ) ou **Mix complet** (micro et jingles), avec son volume et, quand le navigateur le permet (Chrome, Edge), le choix de la **sortie** (casque USB, Bluetooth, haut-parleurs). Avec « Mix complet », porter un casque : le micro passerait sinon dans les haut-parleurs (larsen). L'écoute passe par le navigateur et peut avoir un léger retard.
- **Antenne (ON AIR).** Le bouton **Passer à l'antenne** (Studio ou prompteur) allume un voyant rouge ON AIR dans la barre, visible sur toutes les pages, et verrouille la configuration et l'entrée audio du studio. L'entrée reste ouverte si on change de page, et le navigateur demande confirmation avant de fermer l'onglet. Ce mode est un voyant de régie : l'application **ne diffuse pas** vers l'extérieur (pas de direct, voir limites).


## Cartouchiers

Cinq cartouchiers défilent avec les flèches et les points (studio, tableau de bord, page Cartouchier ; le choix est conservé) : « Mes jingles », les huit boutons que tu règles, et quatre cartouchiers préchargés de huit sons chacun (Quiz et jeux, Transitions, Réactions et ambiances, Fêtes). Les préchargés ne se modifient pas, mais « Copier dans Mes jingles » range un son dans le premier bouton libre. Ces 32 sons sont des sons de synthèse créés pour le projet par `_outils/generer_sons.py` (licence MIT, aucun droit tiers) et se lisent depuis l'adresse en ligne. Les repères F1 à F8 du prompteur désignent toujours « Mes jingles ».

## Prompteur

Dans le Studio, **Prompteur plein écran** affiche tout le conducteur en grand, avec une ligne de lecture, le passage en cours éclairé, un compte à rebours et des repères de jingles (F1 à F8, cliquables en mode « Micro et jingles du navigateur »). Réglages : vitesse (ou vitesse calée sur la durée prévue), taille du texte, miroir pour une vitre. Raccourcis : espace (lecture ou pause), flèches gauche et droite (passage précédent ou suivant), M (miroir), Échap (fermer).

**Prompteur sur un autre écran** ouvre la même vue dans une fenêtre séparée, à glisser sur un second écran ou une tablette partagée, puis à passer en plein écran (F11). La régie reste pilotée depuis la fenêtre principale ; les deux restent synchronisées. La fenêtre est une copie du conducteur à l'ouverture : après une modification du conducteur, la fermer et la rouvrir. Le navigateur peut demander d'autoriser les fenêtres surgissantes. Aucune donnée ne quitte le poste.


## Licence

MIT, voir `LICENSE`, y compris pour les 32 sons de synthèse des cartouchiers préchargés (`sons/banques/`, générés par `_outils/generer_sons.py`). L'encodeur MP3 est sous LGPL 3.0 (voir plus haut). Les polices intégrées (Barlow Condensed, IBM Plex Sans, DSEG7) sont sous SIL Open Font License 1.1, voir `src/fonts/LICENCES.txt`. Le partage de ressources du collège est public, par décision de l'établissement (guides RØDE et musiques compris) ; chaque document garde les droits de son auteur.

## Données : à lire avant la première séance

Tout est enregistré dans le navigateur du poste, dans le profil de la personne connectée. Si le profil est effacé à la déconnexion, **tout disparaît**. En fin de séance : **Sauvegarder le studio**, puis déposer le fichier dans Nuage. Cette version n'a pas de compte : rattacher les émissions à une personne et les retrouver d'un poste à l'autre relève de la version avec service en ligne.

Si le navigateur signale des données illisibles, ne rien enregistrer d'autre : cliquer sur **Récupérer les données illisibles** pour télécharger la copie de secours.





## Limites connues

- Prompteur sur un autre écran : essayé dans Chrome seulement, pas sur un second écran réel.
- Micro, console RØDECaster et lecture des sons non testés : l'essai matériel reste à faire 
- Format de la prise : MP3 par défaut (essai : fichier MP3 192 kbit/s, 44,1 kHz, stéréo, relu sans erreur par ffmpeg) ; WebM, Ogg ou M4A en secours selon le navigateur ; ouverture dans Tenacity à vérifier.
- Une prise très longue reste en mémoire du navigateur jusqu'au téléchargement : télécharger après chaque séance.
- Micro simulé de Chrome : vumètres, circuit d'écoute (Rien, Jingles, Mix), enregistrement, jingles et antenne vérifiés ; micro réel et console RØDECaster non essayés.
- Firefox et Safari non essayés.
- Pas de comptes, pas de partage entre postes. Pas de diffusion en direct : le voyant ON AIR ne signale que l'état du studio.
