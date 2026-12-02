// Test de fumée de la page unique, dans un navigateur simulé (jsdom).
// Utilisation : npm install jsdom && node _outils/test_fumee.js
// Limites : ni son réel, ni enregistrement, ni IndexedDB, ni mise en page.
"use strict";
const fs = require("fs");
const path = require("path");
const { JSDOM, VirtualConsole } = require("jsdom");

const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
const KEY = "studio-webradio-jean-jaures-v1";
let failures = 0, checks = 0;
const ok = (condition, label) => { checks++; if (!condition) { failures++; console.log("ÉCHEC  " + label); } else console.log("ok     " + label); };

function boot(prepare) {
  const errors = [];
  const virtualConsole = new VirtualConsole();
  virtualConsole.on("jsdomError", (error) => errors.push(String(error.message || error)));
  virtualConsole.on("error", (...args) => errors.push(args.join(" ")));
  const downloads = [];
  const dom = new JSDOM(html, {
    runScripts: "dangerously", url: "https://exemple.test/", pretendToBeVisual: true, virtualConsole,
    beforeParse(window) {
      window.structuredClone = structuredClone;
      window.confirm = () => true;
      window.HTMLDialogElement.prototype.showModal = function () { this.setAttribute("open", ""); };
      window.HTMLDialogElement.prototype.close = function () { this.removeAttribute("open"); };
      window.HTMLCanvasElement.prototype.getContext = () => ({setTransform(){},clearRect(){},beginPath(){},arc(){},fill(){}});
      window.URL.createObjectURL = () => "blob:test";
      window.URL.revokeObjectURL = () => {};
      window.HTMLAnchorElement.prototype.click = function () { if (this.download) downloads.push(this.download); };
      if (prepare) prepare(window);
    }
  });
  return { dom, window: dom.window, document: dom.window.document, errors, downloads };
}
const goto = async (app, page) => { app.window.location.hash = page; await new Promise((r) => setTimeout(r, 30)); };
const submitDialog = (app) => {
  const form = app.document.querySelector("dialog form");
  form.dispatchEvent(new app.window.Event("submit", { cancelable: true, bubbles: true }));
};

(async () => {
  // 1. Chargement et pages
  const app = boot();
  ok(app.errors.length === 0, "chargement sans erreur de script");
  ok(!/<script[^>]+src=|<link[^>]+href=|@import|https?:\/\/[^"' ]+\.(js|css)/i.test(html), "aucun script, style ou police chargé de l'extérieur");
  ok(/Content-Security-Policy/.test(html), "politique de sécurité de contenu présente");
  const titles = { accueil: "Tableau de bord", formation: "Se former, installer, enregistrer", parcours: "Se former, installer, enregistrer", emissions: "Préparer une émission", regie: "Studio d’enregistrement", sons: "Cartouchier", technique: "Se former, installer, enregistrer", ressources: "Ressources" };
  for (const [page, title] of Object.entries(titles)) {
    await goto(app, page);
    ok(app.document.querySelector("#view").children.length > 0, `page « ${page} » affichée`);
    ok(app.document.title.startsWith(title), `titre de page « ${title} »`);
  }
  ok(app.errors.length === 0, "aucune erreur après la visite de toutes les pages");

  // 2. Fiches et ressources
  await goto(app, "formation");
  ok(app.document.querySelectorAll(".fiche").length === 10, "10 fiches pédagogiques");
  await goto(app, "technique");
  ok(app.document.querySelectorAll(".fiche").length === 9, "9 fiches techniques");
  ok(!/Avant la migration/.test(app.document.body.textContent), "formulation « migration » retirée");
  await goto(app, "ressources");
  const text = app.document.querySelector("#view").textContent;
  ok(app.document.querySelectorAll(".resource").length === 26, "26 documents listés");
  ok(/Tutoriel du technicien installateur/.test(text) && !/tehnicien/.test(text), "titres lisibles dans les ressources");
  ok(/Guides RØDECaster Pro/.test(text) && !/Roadcaster/.test(text), "section « Guides RØDECaster Pro »");
  ok(app.document.querySelectorAll('#view a[href*="ressources/"]').length === 0, "aucun lien vers un fichier absent");
  ok(/s’ouvre depuis le partage/.test(text), "avis : documents servis par le partage de l'établissement");
  ok(app.document.querySelectorAll("#view .resource a").length === 26 && [...app.document.querySelectorAll("#view .resource a")].every((x) => x.href.startsWith("https://nuage02.apps.education.fr/index.php/s/TcSPLZ4GkYC6TS3/download?path=")), "lien du partage préréglé : 26 liens directs");
  await goto(app, "sons");
  ok(/Huit jingles de départ sont chargés/.test(app.document.querySelector("#view").textContent), "avis sur les jingles de départ");

  // 3. Réglages
  const open = app.window.eval("editSettings()");
  const dialog = app.document.querySelector("dialog");
  ok(dialog.hasAttribute("open"), "fenêtre des réglages ouverte");
  dialog.querySelector('[name="etablissement"]').value = "Collège Exemple";
  dialog.querySelector('[name="lieu"]').value = "Ailleurs";
  dialog.querySelector('[name="ressources"]').value = "http://pas-securise.test/";
  submitDialog(app);
  ok(/https/.test(dialog.querySelector('[role="alert"]').textContent), "lien http refusé");
  dialog.querySelector('[name="ressources"]').value = "https://nuage.exemple.test/dossier";
  submitDialog(app);
  ok(!dialog.hasAttribute("open"), "réglages enregistrés");
  ok(app.document.querySelector("#brand-place").textContent === "Collège Exemple · Ailleurs", "nom de l'établissement affiché");
  await goto(app, "ressources");
  ok(app.document.querySelectorAll('#view a[href="https://nuage.exemple.test/dossier"]').length === 26, "lien ordinaire : chaque document renvoie au dossier indiqué");
  // Partage public Nuage : lien direct vers chaque document
  app.window.eval("editSettings()");
  const d2 = app.document.querySelector("dialog");
  d2.querySelector('[name="ressources"]').value = "https://nuage02.apps.education.fr/s/AbC123";
  submitDialog(app);
  await goto(app, "ressources");
  const liens = [...app.document.querySelectorAll("#view .resource a")].map((a) => a.getAttribute("href"));
  ok(liens.length === 26 && liens.every((h) => h.startsWith("https://nuage02.apps.education.fr/s/AbC123/download?path=")), "partage Nuage : 26 liens directs");
  ok(liens.some((h) => h.includes("path=%2FAutorisations&files=Autorisation-captation-utilisation-image-voix-mineur.pdf")), "partage Nuage : chemin du sous-dossier et nom du fichier");
  ok(liens.some((h) => h.includes("path=%2F&files=Tenacity.docx")), "partage Nuage : fichier à la racine");
  await goto(app, "sons");
  ok(app.document.querySelector('#view a[href="https://nuage02.apps.education.fr/s/AbC123?path=%2FJingles%20Webradio"]'), "lien vers le dossier des jingles");
  ok(app.document.title.includes("Collège Exemple"), "titre de page avec l'établissement");

  // 4. Émission d'essai, ordre, injection de texte
  app.window.eval("example()");
  await goto(app, "emissions");
  ok(app.document.querySelectorAll("tbody tr").length === 4, "émission d'essai : 4 séquences");
  app.window.eval("reorderCue(0,3)");
  const order = app.window.eval("episode().cues.map(c=>c.title).join('|')");
  ok(order.startsWith("Bienvenue|Le studio en trois questions|Générique"), "réordonnancement des séquences");
  app.window.eval(`(()=>{const next=structuredClone(data);next.episodes[0].title='<img src=x onerror=alert(1)>';persist(next)})()`);
  await goto(app, "emissions");
  ok(app.document.querySelectorAll("#view img").length === 0, "titre piégé affiché comme texte");
  const saved = JSON.parse(app.window.localStorage.getItem(KEY));
  ok(saved.episodes.length === 1, "émission enregistrée dans le navigateur");

  // Ciel étoilé : activé par défaut, réglage conservé, rouge en antenne
  ok(app.document.documentElement.dataset.sky === "on", "ciel étoilé activé par défaut");
  app.document.querySelector("#sky").onclick();
  ok(app.document.documentElement.dataset.sky === "off" && app.window.localStorage.getItem(KEY + "-ciel") === "off", "ciel désactivable et réglage conservé");
  app.document.querySelector("#sky").onclick();
  ok(app.document.querySelector("#sky").getAttribute("aria-pressed") === "true", "ciel réactivable");

  // Cartouchiers préchargés : défilement, persistance, banques non modifiables
  await goto(app, "sons");
  const titre = () => app.document.querySelector(".bank-title strong").textContent;
  ok(titre() === "Mes jingles" && app.document.querySelectorAll(".bank-dot").length === 5, "cinq cartouchiers, le premier est « Mes jingles »");
  app.document.querySelector('[data-action="bank"][data-dir="1"]').click();
  ok(titre() === "Quiz et jeux" && app.window.localStorage.getItem(KEY + "-banque") === "1", "› passe au cartouchier suivant et le conserve");
  ok(app.document.querySelectorAll(".pad .cap").length === 8 && !app.document.querySelector('[data-action="editPad"]') && app.document.querySelectorAll('[data-action="copyPreset"]').length === 8, "banque préchargée : huit sons, copiable, non modifiable");
  ok([...app.document.querySelectorAll(".pad h3")].map((n) => n.textContent).join("|").includes("Bonne réponse"), "libellés des sons de la banque");
  app.document.querySelector('[data-action="bank"][data-dir="-1"]').click();
  app.document.querySelector('[data-action="bank"][data-dir="-1"]').click();
  ok(titre() === "Fêtes", "‹ depuis le premier cartouchier revient au dernier");
  app.document.querySelector('.bank-dot[data-to="0"]').click();
  ok(titre() === "Mes jingles" && app.document.querySelector('[data-action="editPad"]'), "les points ramènent à « Mes jingles »");
  await goto(app, "accueil");
  ok(app.document.querySelector(".mini-pads") && app.document.querySelector(".bank-nav.compact"), "le tableau de bord montre le cartouchier courant");

  // Prises : plusieurs prises coexistent, suppression, limite
  app.window.eval(`takes.push({id:"a",number:1,url:"blob:a",name:"Essai-prise1.mp3",size:1500000,seconds:75,saved:true},{id:"b",number:2,url:"blob:b",name:"Essai-prise2.mp3",size:900000,seconds:40,saved:false});takeCount=2;`);
  await goto(app, "regie");
  app.window.eval("render()");
  ok(app.document.querySelectorAll(".take").length === 2 && app.document.querySelectorAll(".take a[download]").length === 2, "deux prises listées, chacune téléchargeable");
  ok(/à télécharger/.test(app.document.querySelector(".takes").textContent) && /téléchargée/.test(app.document.querySelector(".takes").textContent), "état téléchargée / à télécharger");
  app.document.querySelector('[data-action="deleteTake"][data-id="a"]').click();
  ok(app.document.querySelectorAll(".take").length === 1, "supprimer une prise garde l'autre");
  app.window.eval(`for (let i=0;i<MAX_TAKES;i++) takes.push({id:"x"+i,number:10+i,url:"blob:x",name:"x.mp3",size:1,seconds:1,saved:true}); record()`);
  await new Promise((r) => setTimeout(r, 30));
  ok(/déjà gardées en mémoire/.test(app.document.querySelector("#notice").textContent), "limite de prises : refus explicite, rien n'est écrasé");
  app.window.eval("takes.length=0;takeCount=0;render()");

  // 5. Sauvegarde datée et compatibilité avec la version complète
  app.document.querySelector("#backup").onclick();
  await new Promise((r) => setTimeout(r, 50));
  ok(app.downloads.some((n) => /^Sauvegarde_Webradio_\d{4}-\d{2}-\d{2}_\d{2}h\d{2}\.json$/.test(n)), "nom de sauvegarde daté");
  const ancienne = JSON.parse(JSON.stringify(saved));
  ancienne.pads[0] = { label: "Jingle", source: "ressources/Jingles Webradio/1-Jingle_explore.mp3", license: "" };
  const lu = app.window.eval(`validateBackup(${JSON.stringify(ancienne)})`);
  ok(lu.pads[0].source === "" && lu.pads[0].label === "Jingle", "sauvegarde de la version complète acceptée, son non fourni retiré");
  let refusee = false;
  try { app.window.eval(`validateBackup(${JSON.stringify({ version: 2 })})`); } catch { refusee = true; }
  ok(refusee, "fichier invalide refusé");

  // 6. Données illisibles : copie de secours, bouton de récupération
  const app2 = boot((window) => window.localStorage.setItem(KEY, "{ceci n'est pas du json"));
  const salvage = Object.keys(app2.window.localStorage).filter((k) => k.startsWith(KEY + ".illisible-"));
  ok(salvage.length === 1 && app2.window.localStorage.getItem(salvage[0]) === "{ceci n'est pas du json", "copie de secours créée");
  ok(!app2.document.querySelector("#rescue").hidden, "bouton de récupération visible");
  ok(/illisibles/.test(app2.document.querySelector("#notice").textContent), "message d'avertissement");
  app2.window.eval("example()");
  ok(Object.keys(app2.window.localStorage).some((k) => k.startsWith(KEY + ".illisible-")), "copie de secours conservée après un nouvel enregistrement");
  app2.document.querySelector("#rescue").onclick();
  ok(app2.downloads.some((n) => /^Donnees_illisibles_Webradio_/.test(n)), "téléchargement de la copie de secours");

  // 7. Régie avec une émission, affectation d'un bouton sans son fourni
  await goto(app2, "regie");
  ok(app2.document.querySelector(".prompter") && app2.document.querySelector("#clock"), "régie : séquence, texte et chronomètre affichés");
  app2.document.querySelector('[data-action="openPrompter"]').click();
  const pr = app2.document.querySelector("#prompter");
  const nbCues = JSON.parse(app2.window.localStorage.getItem(KEY)).episodes[0].cues.length;
  ok(pr.hasAttribute("open") && pr.querySelectorAll(".pt-cue").length === nbCues, "prompteur : ouvert avec tous les passages du conducteur");
  ok(pr.querySelector("#pt-title").textContent.length > 0 && /^\d\d:\d\d$/.test(pr.querySelector("#pt-clock").textContent), "prompteur : passage en cours et compte à rebours affichés");
  pr.querySelector('[data-action="ptNext"]').click();
  ok(pr.querySelector('.pt-cue[data-active="1"]').dataset.index === "1", "prompteur : « Suivant » passe au passage suivant");
  pr.querySelector('[data-action="ptMirror"]').click();
  ok(pr.dataset.mirror === "1", "prompteur : mode miroir");
  pr.querySelector('[data-action="ptToggle"]').click();
  ok(pr.querySelector("#pt-play").textContent === "Pause", "prompteur : lecture lancée");
  pr.querySelector('[data-action="closePrompter"]').click();
  ok(!pr.hasAttribute("open"), "prompteur : fermeture");
  ok(!!app2.document.querySelector('[data-action="openPrompter2"]'), "prompteur : bouton d’ouverture sur un autre écran présent");
  app2.document.querySelector('[data-action="onair"]').click();
  ok(app2.document.querySelector("#bar").dataset.state === "onair" && !app2.document.querySelector("#bar-onair").hidden && /antenne/i.test(app2.document.querySelector("#bar-state").textContent) && !!app2.document.querySelector(".onair-sign"), "antenne : voyant ON AIR affiché dans la barre et dans le studio");
  ok(app2.document.querySelector("#studio-mode").disabled, "antenne : la configuration du studio est verrouillée");
  app2.document.querySelector('[data-action="onair"]').click();
  ok(app2.document.querySelector("#bar").dataset.state !== "onair" && app2.document.querySelector("#bar-onair").hidden, "antenne : retour à l'état prêt");
  ok(app2.document.querySelector("#studio-format")?.value === "mp3" && /MP3 192/.test(app2.document.querySelector("#studio-format").textContent) && typeof app2.window.eval("typeof lamejs") === "string" && app2.window.eval("typeof lamejs.Mp3Encoder") === "function", "prise : format MP3 192 kbit/s proposé par défaut, encodeur intégré");
  ok(app2.document.querySelectorAll('.studio-levels .vu[data-src]').length === 3 && ["input","jingles","mix"].every(n=>app2.document.querySelector(`.vu[data-src="${n}"]`)), "studio : trois vumètres (entrée, jingles, mix)");
  ok(!!app2.document.querySelector("#studio-monitor") && !!app2.document.querySelector("#studio-monitor-level") && app2.document.querySelector("#studio-monitor").value === "jingles", "studio : écoute de l'ingénieur du son (casque) réglable");
  app2.window.eval("editPad(0)");
  const boite = app2.document.querySelector("dialog");
  ok(!boite.querySelector('select[name="source"]'), "aucun choix de son fourni dans la fenêtre du bouton");
  boite.querySelector('[name="label"]').value = "Mon jingle";
  boite.querySelector('[name="license"]').value = "Création de l'atelier";
  boite.querySelector("form").dispatchEvent(new app2.window.Event("submit", { cancelable: true, bubbles: true }));
  await new Promise((r) => setTimeout(r, 80));
  const pad = JSON.parse(app2.window.localStorage.getItem(KEY)).pads[0];
  ok(pad.label === "Mon jingle" && pad.source === "" && pad.license === "Création de l'atelier", "bouton F1 enregistré sans fichier du dossier");
  await goto(app2, "sons");
  ok(/F1 · Mon jingle/.test(app2.document.querySelector("#view").textContent), "bouton F1 affiché dans le cartouchier");

  // 7. Jingles de départ : chargement automatique, puis suppression
  const stores = new Map();
  const fakeIndexedDB = { open() {
    const request = {};
    setTimeout(() => {
      const connection = { createObjectStore() {}, transaction() {
        const transaction = {};
        transaction.objectStore = () => ({
          put: (value, id) => { stores.set(id, value); const r = {result: id}; setTimeout(() => transaction.oncomplete && transaction.oncomplete()); return r; },
          get: (id) => { const r = {result: stores.get(id)}; setTimeout(() => transaction.oncomplete && transaction.oncomplete()); return r; },
          delete: (id) => { stores.delete(id); const r = {}; setTimeout(() => transaction.oncomplete && transaction.oncomplete()); return r; }
        });
        return transaction;
      } };
      request.result = connection;
      if (request.onupgradeneeded) request.onupgradeneeded();
      request.onsuccess && request.onsuccess();
    });
    return request;
  } };
  const requested = [];
  const app3 = boot((window) => {
    window.indexedDB = fakeIndexedDB;
    window.fetch = async (url) => { requested.push(url); return { ok: true, blob: async () => ({ size: 10, type: "audio/mpeg" }) }; };
  });
  await new Promise((r) => setTimeout(r, 400));
  const saved3 = JSON.parse(app3.window.localStorage.getItem(KEY));
  ok(requested.length === 8 && requested.every((url) => /^sons\/[1-8]-.+\.mp3$/.test(url)), "les 8 jingles de départ sont demandés au premier lancement");
  ok(saved3.starter === true && saved3.pads.every((pad) => pad.custom && pad.label && /vérifier/.test(pad.license)), "les 8 boutons sont affectés avec une mention de licence à vérifier");
  ok(stores.size === 8, "les 8 sons sont rangés dans le navigateur");
  app3.window.location.hash = "sons"; await new Promise((r) => setTimeout(r, 50));
  app3.document.querySelector('[data-action="clearPad"][data-slot="0"]').click();
  await new Promise((r) => setTimeout(r, 100));
  const after = JSON.parse(app3.window.localStorage.getItem(KEY));
  ok(!after.pads[0].custom && stores.size === 7, "libérer un bouton supprime son son");
  app3.window.location.reload && 0;
  const before = requested.length;
  app3.document.querySelector('[data-action="starter"]').click();
  await new Promise((r) => setTimeout(r, 200));
  ok(requested.length === before + 1 && JSON.parse(app3.window.localStorage.getItem(KEY)).pads[0].custom, "« Recharger » ne remplit que le bouton libre");

  console.log(`\n${checks - failures} / ${checks} contrôles réussis`);
  process.exit(failures ? 1 : 0);
})();
