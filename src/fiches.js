"use strict";

const digipadFormation = "https://digipad.app/p/177912/fd9a7474cc4e4";
const liensFormationWeb = {
  vademecum:["Vademecum Webradio · CLEMI","https://www.clemi.fr/ressources/publications-du-clemi/vademecum"],
  parcours:["Introduction à la webradio scolaire · parcours CLEMI","https://www.clemi.fr/formations/notre-offre-de-formation/notre-catalogue-distance/introduction-la-webradio-scolaire"],
  angle:["Appréhender la notion d’angle en radio · CLEMI","https://www.clemi.fr/ressources/ressources-pedagogiques/apprehender-la-notion-dangle-en-radio"],
  gestes:["Tubes and Co · teaser d’Enjoy the Silence","https://www.dailymotion.com/video/x85gkp9"],
  sons:["Au Bout du Fil · chercher un morceau et consulter sa licence","https://www.auboutdufil.com/"],
  podeduc:["Déposer un fichier audio sur PodEduc et le partager · tutoriel vidéo","https://podeduc.apps.education.fr/video/9477-deposer-un-fichier-audio-ou-video-sur-pod-educ-et-le-partager/"],
  creteil:["Réaliser une géographie sonore · CLEMI Créteil","https://clemi.ac-creteil.fr/IMG/pdf/fiche_pedagogique_realiser_une_geographie_sonore.pdf"],
  companion:["Tutoriel Companion dans le Digipad · colonne Tutoriels Rodecaster Pro",digipadFormation]
};

const docsFormation = {
  tne: ["support_formation_webradio_colleges_TNE_86", "Support de formation Webradio · TNE 86"],
  clemi: ["support_formation_webradio_stagiaire_clemi_Poitiers_college_Moncoutant", "Support stagiaire · CLEMI Poitiers, Moncoutant"],
  genres: ["les-genres-journalistiques-radiophoniques_3xuubk4oc9t", "Les genres journalistiques radiophoniques"],
  voix: ["les_trucs_de_pro_pour_la_radio", "Les trucs des pros pour la radio · Anne de Biran"],
  affiche: ["Affiche_SonEnBulles", "Affiche Son’en bulles"],
  carres: ["Carres_SonEnBulles", "Cartes Son’en bulles"],
  animateurs: ["Fiche_conducteur_animateurs_V2", "Fiche animateurs · exemple"],
  journalistes: ["Fiche_conducteur_journalistes_V2", "Fiche journalistes · exemples"],
  techniciens: ["Fiche_conducteur_techniciens_V2", "Conducteur techniciens · exemple"],
  vierge: ["Fiche_conducteur_techniciens_vierge", "Conducteur techniciens · modèle vierge"],
  conducteur: ["conducteur_webradio", "Conducteur Webradio · trame éditoriale"],
  mineur: ["Autorisation-captation-utilisation-image-voix-mineur", "Autorisation image/voix · mineur"],
  majeur: ["Autorisation-captation-utilisation-image-voix-majeur", "Autorisation image/voix · majeur"],
  materiel: ["liste_materiel_webradio_podcaster", "Inventaire du studio podcast"],
  plan: ["plan_de_montage_du_studio_webradio_avec_studio_podcast_2023", "Plan de montage du studio · CLEMI Versailles"],
  installateur: ["tehnicien-installateur", "Tutoriel du technicien installateur"],
  mixeur: ["tehnicien-mixeur", "Tutoriel du technicien mixeur"],
  regisseur: ["tehnicien-regisseur", "Tutoriel du technicien régisseur · Companion"],
  livretExt: ["Livret_webradio_p1-4", "Livret Easytis · boutons de la console"],
  livretInt: ["Livret_webradio_p2-3", "Livret Easytis · matériel et branchements"],
  demarrage: ["rodecasterpro_quickstart_guide", "RØDECaster Pro · guide de démarrage"],
  reaper: ["RCP_Multitrack_Guidelines_REAPER_PC", "RØDE · Reaper sous Windows"],
  audition: ["RCP_Multitrack_Guidelines_Audition_PC", "RØDE · Audition sous Windows"],
  proTools: ["RCP_Multitrack_Guidelines_PRO_TOOLS_PC", "RØDE · Pro Tools sous Windows"],
  tenacity: ["Tenacity", "Tenacity · notes de formation"]
};

const fichesPedagogiques = [
  {
    category:"Découvrir et organiser", cards:[
      {title:"Faire une première émission", when:"Lancer l’atelier · 30 min indicatives · groupes de 3 ou 4",
       steps:["Faire écouter un début d’émission et faire repérer le générique, la voix qui présente et une transition.","Attribuer les rôles d’animation, de journalisme et de régie. Donner le même conducteur à chacun et expliquer les signaux de départ et de fin.","Jouer une émission d’essai, puis réécouter un extrait. Chaque rôle relève un point réussi et une modification à tester."],
       result:"Une émission courte et un retour oral sur les rôles.", docs:["tne","clemi","animateurs","journalistes","techniciens"], web:["vademecum","parcours"], action:["Créer une émission d’essai dans l’espace émissions","emissions"]},
      {title:"Préparer la conférence de rédaction", when:"Choisir un sujet · 20 min indicatives · groupe classe",
       steps:["Faire proposer un sujet, le public visé et une question précise à laquelle répondre.","Pour chaque sujet retenu, désigner une équipe, prévoir des sources et choisir une forme adaptée.","Mettre en commun l’ordre des sujets, les passages entre rubriques et les besoins en sons."],
       result:"Une feuille de route avec angle, format, sources et équipes.", docs:["tne","clemi","genres","conducteur"]}
    ]
  },
  {
    category:"Écrire et enquêter", cards:[
      {title:"Choisir un genre et vérifier l’information", when:"Préparer un sujet · 25 min indicatives · binômes",
       steps:["Pour rendre compte d’un fait, proposer une brève ou un reportage. Pour recueillir une parole ciblée, une interview. Pour comparer des réactions, un micro-trottoir. Pour expliquer ou commenter, examiner la chronique et les autres formats du tableau.","Vérifier qui, quoi, où, quand, comment et pourquoi. Noter les sources consultées et distinguer les faits des avis.","Écrire une première phrase qui annonce l’essentiel, puis lire le texte à un autre binôme."],
       result:"Une fiche sujet et un texte que le binôme auditeur peut résumer.", docs:["genres","tne","journalistes"], web:["angle"]},
      {title:"Un sujet, deux angles", when:"Éducation aux médias · 20 min indicatives · groupes de deux",
       steps:["Donner le même sujet aux groupes, par exemple la cantine du collège. Faire choisir deux questions différentes : comment le menu est-il décidé ? Que deviennent les restes du repas ?","Pour chaque angle, noter deux questions à poser, une personne à interroger et un son qui aiderait à comprendre le sujet.","Lire les deux lancements à un groupe témoin. Lui demander d’identifier la question que chaque émission va traiter."],
       result:"Deux lancements sur le même sujet dont les angles sont reconnaissables à l’écoute.", docs:["genres","tne"], web:["angle"]},
      {title:"Réaliser un micro-trottoir", when:"Recueillir des témoignages · 35 min indicatives · petits groupes",
       steps:["Préparer une question ouverte, courte et identique pour tous. Vérifier les autorisations avant de capter des voix destinées à être utilisées.","Prévoir qui pose la question, qui enregistre et qui prend les notes. Faire une prise d’essai avant de recueillir les réponses.","Retenir des réponses complémentaires, les ordonner et écrire le lancement qui permettra aux auditeurs de comprendre la question."],
       result:"Un montage court avec une question identifiable et plusieurs points de vue.", docs:["tne","clemi","mineur","majeur"]}
    ]
  },
  {
    category:"Travailler la voix", cards:[
      {title:"Passer du texte à la parole", when:"Avant l’enregistrement · 15 min indicatives · binômes",
       steps:["Découper le texte en blocs courts, marquer les respirations et surligner les mots à faire entendre.","Faire une lecture d’essai. L’auditeur repère une phrase difficile à suivre et un mot mal articulé.","Reprendre le texte et enregistrer une deuxième lecture pour comparer le débit, les pauses et la clarté."],
       result:"Un texte annoté et une prise lisible à l’oreille.", docs:["tne","clemi","voix","affiche","carres"]},
      {title:"Improviser et rebondir", when:"Échauffement ou séance d’oral · 20 à 40 min indicatives",
       steps:["Jeu « Les niveaux » : faire raconter le trajet ou le petit-déjeuner en demandant un détail sensoriel précis.","Le jour où… : faire raconter un souvenir réel ou imaginaire, en posant le décor puis en resserrant sur un détail.","Interview en chaîne : chacun raconte brièvement son histoire. Les élèves prennent des notes. Chaque intervieweur pose deux questions à un camarade, qui devient ensuite intervieweur."],
       result:"Un récit avec des détails concrets et deux questions qui s’appuient sur ce qui a été entendu.", docs:["voix","carres"]}
    ]
  },
  {
    category:"Conduire et répéter", cards:[
      {title:"Écrire un conducteur commun", when:"Avant la répétition · 25 min indicatives · équipe complète",
       steps:["Lister, dans l’ordre, le générique, l’introduction, les sujets, les transitions et la conclusion.","Pour chaque séquence, écrire sa durée, le rôle et la personne qui parle, le micro ou la touche F, ainsi que la dernière phrase ou le geste attendu.","Calculer le temps cumulé, puis faire une lecture filée pour vérifier les enchaînements et raccourcir les passages trop longs."],
       result:"Un conducteur chronométré que les trois rôles peuvent suivre.", docs:["conducteur","vierge","techniciens","animateurs","journalistes","tne"], action:["Ouvrir le conducteur","emissions"]},
      {title:"Répéter les gestes entre animation et régie", when:"Avant une prise · 10 min indicatives · équipe complète",
       steps:["Visionner le teaser de Tubes and Co. Repérer un signal de départ ou de transition et le moment où le son change.","Fixer des gestes simples : prêt, départ, ralentir, terminer. Placer l’animation et la régie de façon à se voir.","Répéter un passage avec un jingle et deux prises de parole. La régie suit la phrase de sortie et le repère du son.","À la réécoute, repérer un silence, un chevauchement ou une voix ouverte au mauvais moment, puis refaire le passage."],
       result:"Un passage enchaîné avec des repères communs.", docs:["animateurs","techniciens","mixeur"], web:["gestes"], action:["Ouvrir le studio","regie"]}
    ]
  },
  {
    category:"Autoriser et publier", cards:[
      {title:"Préparer les autorisations et vérifier les sons", when:"Avant la captation puis avant la mise en ligne · adulte référent",
       steps:["Décrire le projet, les dates, les usages envisagés, les supports, les destinataires et l’étendue de diffusion dans le formulaire adapté.","Vérifier les autorisations pour l’usage envisagé. Conserver les formulaires complétés dans l’espace habilité de l’établissement.","Vérifier et consigner la source ainsi que les conditions d’utilisation des extraits et jingles. Réécouter la version à publier et renseigner les vérifications de l’émission."],
       result:"Une version vérifiée pour le support et le public prévus.", docs:["mineur","majeur","tne","clemi"], web:["sons"], action:["Ouvrir les vérifications de diffusion","emissions"]}
    ]
  }
];

const fichesTechniques = [
  {
    category:"Installer le studio", cards:[
      {title:"Inventorier et câbler le kit", when:"Avant la séance · technicien installateur",
       steps:["Avec la liste du kit, vérifier la console, son alimentation, la carte microSD, les micros, les pieds, les bonnettes, les XLR et les casques avec leurs adaptateurs.","Associer les micros et les casques aux repères du conducteur. Utiliser les couleurs du kit si elles sont disponibles. Ramener casque et enceinte à un niveau bas avant l’allumage.","Brancher les sources nécessaires : ordinateur en USB, téléphone en jack ou Bluetooth si le conducteur le prévoit. Garder l’enceinte basse ou coupée pendant la prise de voix pour éviter le larsen."],
       result:"Les voies du studio et les rôles ont des repères concordants.", docs:["materiel","plan","installateur","livretInt","demarrage"]}
    ]
  },
  {
    category:"Régler et mixer", cards:[
      {title:"Faire les niveaux et vérifier le retour", when:"Avant l’enregistrement · technicien mixeur",
       steps:["Demander à chaque intervenant de parler à la distance et au volume prévus. Vérifier l’entrée et le gain, puis le fader dans le mix.","Écouter une voie à la fois au casque si nécessaire. Vérifier les coupures de voies, les volumes casque et l’équilibre entre voix et habillage sonore.","Répéter un lancement avec un jingle. Contrôler que la voix reste intelligible et qu’aucune voie ne sature."],
       result:"Deux voix et un son sont audibles, sans saturation, au retour et sur la prise test.", docs:["mixeur","plan","livretExt"]}
    ]
  },
  {
    category:"Charger les jingles", cards:[
      {title:"Préparer les touches F1 à F8", when:"Avant la répétition · technicien régisseur",
       steps:["Affecter les fichiers aux repères F1 à F8 dans le cartouchier et reporter les mêmes repères sur le conducteur.","Pour importer le fichier sur le bouton physique, brancher la console en USB à un PC Windows ou à un Mac et utiliser RØDECaster Pro Companion. Sous Linux, si la sortie USB est reconnue, jouer le son vers la console et le réenregistrer dans le menu du bouton, avec les autres voies baissées.","Écouter chaque bouton physique au casque. Vérifier son niveau et son mode de déclenchement."],
       result:"Chaque touche du conducteur déclenche le son attendu.", docs:["regisseur","mixeur","livretExt"], web:["companion"], action:["Ouvrir les jingles et le cartouchier","sons"]}
    ]
  },
  {
    category:"Enregistrer et récupérer", cards:[
      {title:"Faire une prise sur microSD", when:"Méthode autonome · console RØDECaster Pro",
       steps:["Insérer une carte compatible et vérifier qu’elle est reconnue. Effectuer un essai court avec deux micros et un jingle.","Lancer et arrêter avec le bouton d’enregistrement de la console, puis réécouter la prise avant la séance.","Après l’émission, récupérer le fichier avec un lecteur de carte ou tester le mode de transfert microSD de la console par USB. Copier la prise avant de travailler dessus."],
       result:"Une prise lisible, copiée sur le poste, avec les voix et le jingle.", docs:["demarrage","mixeur","plan","regisseur"]},
      {title:"Tester le poste Linux et le multipiste", when:"Avant la première prise · poste du studio",
       steps:["Brancher la console directement en USB. Vérifier l’entrée et la sortie dans les paramètres audio du poste local. Enregistrer et réécouter d’abord le mix stéréo.","Si des pistes séparées sont nécessaires, activer le mode multipiste voulu sur la console. Vérifier que le logiciel du poste expose bien les canaux USB ou peut exploiter le fichier WAV multicanal de la carte.","Les trois guides RØDE illustrent l’affectation des canaux sous Windows dans Reaper, Audition et Pro Tools. Tester l’équivalent Linux sur votre poste avant de retenir cette chaîne."],
       result:"Un test documenté du mix stéréo et, si nécessaire, des pistes isolées.", docs:["demarrage","reaper","audition","proTools"]}
    ]
  },
  {
    category:"Monter et diffuser", cards:[
      {title:"Monter une prise dans Tenacity", when:"Après l’enregistrement · atelier de montage",
       steps:["Importer une copie, écouter au casque et repérer les passages à couper, les écarts de niveau et les bruits permanents.","Ajuster le niveau des passages et poser des fondus. Si une réduction du bruit est utile, prendre un profil sur un passage où il n’y a que ce bruit et écouter avant de valider l’effet.","Exporter une version de diffusion et la réécouter au casque puis sur enceintes. Garder la prise d’origine et la version de montage."],
       result:"Une version exportée, intelligible du début à la fin.", docs:["tenacity","tne"], web:["creteil"]},
      {title:"Déposer et partager une émission sur PodEduc", when:"Après validation du fichier final · adulte référent",
       steps:["Ouvrir le tutoriel PodEduc et préparer le fichier final réécouté, un titre et une courte description.","Déposer le fichier avec le compte de l’établissement. Régler la visibilité et le téléchargement selon le public prévu et les autorisations de l’émission.","Tester le lien comme le public destinataire. Si une intégration dans l’ENT ou un site est prévue, utiliser le code de partage et vérifier la lecture depuis la page de destination."],
       result:"Un lien ou un lecteur testé pour le public prévu.", docs:["tne","clemi"], web:["podeduc"], action:["Ouvrir les vérifications de diffusion","emissions"]},
      {title:"Tester le direct et prévoir le repli", when:"Avant une diffusion en direct · poste du studio",
       steps:["Avec la plateforme retenue par le collège, sélectionner l’entrée audio de la console et faire un essai hors diffusion publique.","Faire contrôler le son par une personne sur un autre appareil. Vérifier le départ des jingles et l’équilibre avec les voix.","Lancer une prise sur microSD en parallèle. Si la connexion coupe, poursuivre l’enregistrement et préparer une publication différée."],
       result:"Un essai entendu à distance et une prise de secours lisible.", docs:["plan","demarrage"], action:["Ouvrir le studio","regie"]}
    ]
  },
  {
    category:"Entretenir la console", cards:[
      {title:"Préparer une intervention Companion", when:"Ponctuellement · adulte référent",
       steps:["Identifier la RØDECaster Pro de première génération et noter la version du micrologiciel. Sauvegarder l’émission et ses sons dans Companion avant une intervention si le poste le permet.","Brancher la console en USB à un ordinateur Windows ou macOS et suivre le guide RØDE si une mise à jour est nécessaire.","Après intervention, vérifier les réglages, un micro, la lecture d’un bouton sonore et une courte prise."],
       result:"Une console remise en service et testée avant le retour des élèves.", docs:["regisseur"], external:["Guide officiel de mise à jour RØDE","https://rode.com/fr-fr/user-guides/rodecaster-pro/updating-firmware"]}
    ]
  }
];
