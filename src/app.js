"use strict";

const $ = (selector) => document.querySelector(selector);
const view = $("#view");
const dialog = $("#dialog");
const key = "studio-webradio-jean-jaures-v1";
const APP = {version:"1.0 Forge", date:"2026-12-01"};
const settingsKey = `${key}-reglages`;
const defaults = {etablissement:"Collège Jean Jaurès", lieu:"Gençay", ressources:"https://nuage02.apps.education.fr/index.php/s/TcSPLZ4GkYC6TS3"};
let settings = {...defaults};
let unreadable = false;
try {
  const saved = JSON.parse(localStorage.getItem(settingsKey) || "null");
  if (saved && typeof saved === "object") for (const name of Object.keys(defaults)) if (typeof saved[name] === "string") settings[name] = saved[name];
  if (!/^https:\/\//i.test(settings.ressources)) settings.ressources = "";
} catch { /* réglages par défaut */ }
const pageTitles = {accueil:"Tableau de bord", formation:"Se former, installer, enregistrer", emissions:"Préparer une émission", regie:"Studio d’enregistrement", sons:"Cartouchier", technique:"Se former, installer, enregistrer", parcours:"Se former, installer, enregistrer", ressources:"Ressources"};
const roles = ["Animation", "Journalisme", "Régie"];
const genres = ["Brève", "Chronique", "Interview", "Micro-trottoir", "Reportage", "Revue de presse", "Fiction", "Autre"];
const types = ["Générique", "Introduction", "Jingle", "Brève", "Chronique", "Interview", "Micro-trottoir", "Reportage", "Transition", "Conclusion", "Autre"];
const studioChecks = ["Installer la console, les pieds et les micros", "Brancher les XLR et repérer chaque micro", "Brancher les casques et vérifier le retour", "Faire parler chaque intervenant et régler les niveaux", "Vérifier les sons et les repères F1 à F8", "Faire une prise d’essai, arrêter et réécouter"];
const releaseChecks = ["Autorisations de captation vérifiées pour les personnes concernées", "Autorisations de diffusion vérifiées pour le support et le public visés", "Origine et droits des musiques, jingles et extraits vérifiés", "Émission réécoutée et validée par l’adulte référent"];
const colors = ["#6e9954", "#bc8a45", "#6f8eab", "#a57aae", "#4c9888", "#cf806e", "#8a953d", "#8e879b"];
const jingleFiles = catalogue.filter((file) => /\.(mp3|wav)$/i.test(file.path));
const documentLabels = Object.fromEntries(Object.values(docsFormation).map(([stem,label]) => [stem,label]));
const uid = () => globalThis.crypto?.randomUUID?.() || Math.random().toString(36).slice(2);
const fresh = () => ({version:1, starter:false, active:"", episodes:[], progress:[], studio:[], pads:Array.from({length:8}, () => ({label:"", source:"", license:""}))});
let data = fresh();
let audio, audioSlot, studioSoundNode, recorder;
// Prises de la séance : gardées en mémoire du navigateur jusqu'au téléchargement (aucune n'en remplace une autre).
const takes = [];
let takeCount = 0;
const MAX_TAKES = 12, MAX_TAKES_BYTES = 600*1024*1024;
const takesBytes = () => takes.reduce((sum,take)=>sum+take.size,0);
const megabytes = (bytes) => `${(bytes/1048576).toFixed(bytes<10485760?1:0).replace(".",",")} Mio`;
const studio = {mode:"classroom",device:"",devices:[],inputLevel:100,jingleLevel:65,graph:null,busy:false,startedAt:0,onair:false,format:"mp3",monitor:"jingles",monitorLevel:80,sink:"",outputs:[],shown:{}};
try { if (localStorage.getItem(`${key}-format`)==="webm") studio.format="webm"; } catch { /* format par défaut */ }
try {
  const saved=JSON.parse(localStorage.getItem(`${key}-ecoute`) || "{}");
  if (["off","jingles","mix"].includes(saved.monitor)) studio.monitor=saved.monitor;
  if (Number.isFinite(saved.monitorLevel)) studio.monitorLevel=Math.min(100,Math.max(0,saved.monitorLevel));
  if (typeof saved.sink==="string") studio.sink=saved.sink;
} catch { /* réglages d'écoute par défaut */ }
const saveMonitor = () => { try { localStorage.setItem(`${key}-ecoute`,JSON.stringify({monitor:studio.monitor,monitorLevel:studio.monitorLevel,sink:studio.sink})); } catch { /* non conservé */ } };
let run = {id:"", index:0, since:0, elapsed:0, mode:"Régie"};
let libraryDb;
const starterSounds = [
  ["sons/1-Jingle_explore.mp3","Jingle explore"],["sons/2-Jingle_Jovial.mp3","Jingle jovial"],["sons/3-Jingle_Happy.mp3","Jingle happy"],["sons/4-Jingle_Walk_Ikson.mp3","Jingle walk (Ikson)"],
  ["sons/5-Baby-Sister-Reed-Mathis.mp3","Baby Sister (Reed Mathis)"],["sons/6-Brontosaurus-Topher-Mohr-and-Alex-Elena.mp3","Brontosaurus (Topher Mohr et Alex Elena)"],["sons/7-Christmas.mp3","Christmas"],["sons/8-Good-Morning-Reed-Mathis.mp3","Good Morning (Reed Mathis)"]
];
const starterLicense = "Son de départ fourni avec le dossier de formation. Crédit déduit du nom du fichier ; licence et conditions à vérifier avant toute diffusion publique.";
let starterBusy = false;
const presetLicense = "Son de synthèse créé pour ce projet, licence MIT.";
const bankKey = `${key}-banque`;
let bank = 0, bankAnim = 0;
try { const saved = Number(localStorage.getItem(bankKey)); if (Number.isInteger(saved) && saved>=0 && saved<=presetBanks.length) bank = saved; } catch { /* première banque */ }
const bankCount = () => presetBanks.length+1;
const bankName = (index=bank) => index===0 ? "Mes jingles" : presetBanks[index-1].name;
const bankPads = (index=bank) => index===0 ? data.pads : presetBanks[index-1].pads.map(([preset,label])=>({label,source:"",preset,license:presetLicense}));
const hasSound = (pad) => Boolean(pad.source || pad.custom || pad.preset);
const presetBlobs = new Map();
async function presetBlob(path) {
  if (presetBlobs.has(path)) return presetBlobs.get(path);
  if (typeof fetch!=="function" || location.protocol==="file:") throw Error("Les sons préchargés se lisent depuis l’adresse en ligne de l’application (pas depuis un fichier local).");
  const response = await fetch(path);
  if (!response.ok) throw Error("fichier de la banque absent");
  const blob = await response.blob();
  presetBlobs.set(path,blob);
  return blob;
}
function setBank(index) {
  const count = bankCount();
  const next = ((index%count)+count)%count;
  bankAnim = next>bank || (bank===count-1 && next===0) ? 1 : -1;
  bank = next;
  try { localStorage.setItem(bankKey,String(bank)); } catch { /* choix non conservé */ }
  render();
  bankAnim = 0;
}
function bankNav(cls="") {
  const count = bankCount();
  return `<div class="bank-nav no-print ${cls}" role="group" aria-label="Choix du cartouchier">
    ${button("‹","bank",'data-dir="-1" aria-label="Cartouchier précédent"',"bank-arrow")}
    <div class="bank-title"><strong>${e(bankName())}</strong><span class="meta">Cartouchier ${bank+1} sur ${count}</span>
      <span class="bank-dots">${Array.from({length:count},(_,index)=>button("","bankTo",`data-to="${index}" aria-label="${e(bankName(index))}" ${index===bank?'aria-current="true"':""}`,"bank-dot")).join("")}</span></div>
    ${button("›","bank",'data-dir="1" aria-label="Cartouchier suivant"',"bank-arrow")}</div>`;
}

const stamp = () => {
  const now = new Date();
  const two = (value) => String(value).padStart(2,"0");
  return `${now.getFullYear()}-${two(now.getMonth()+1)}-${two(now.getDate())}_${two(now.getHours())}h${two(now.getMinutes())}`;
};
const e = (value) => String(value ?? "").replace(/[&<>"']/g, (char) => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));
const pathURL = (path) => path.split("/").map(encodeURIComponent).join("/");
const duration = (seconds) => [Math.floor(seconds / 60), Math.floor(seconds % 60)].map((value) => String(value).padStart(2,"0")).join(":");
const episode = () => data.episodes.find((item) => item.id === data.active);
const total = (item) => item.cues.reduce((sum,cue) => sum + cue.seconds, 0);
const route = () => location.hash.slice(1) || "accueil";
const button = (label, action, attrs = "", cls = "") => `<button type="button" class="${cls}" data-action="${action}" ${attrs}>${label}</button>`;
const link = (label, page, cls="button") => `<a class="${cls}" href="#${page}">${label}</a>`;
const head = (title, description) => `<header class="header"><h1>${title}</h1><p class="lead">${description}</p></header>`;
const input = (label,name,value="",type="text",attrs="") => `<label class="field">${label}<input name="${name}" type="${type}" value="${e(value)}" ${attrs}></label>`;
const area = (label,name,value="",attrs="") => `<label class="field wide">${label}<textarea name="${name}" ${attrs}>${e(value)}</textarea></label>`;
const options = (values,current) => values.map((value) => `<option ${value===current ? "selected" : ""}>${e(value)}</option>`).join("");
const select = (label,name,values,current) => `<label class="field">${label}<select name="${name}">${options(values,current)}</select></label>`;

function notice(message, error=false) {
  const box = $("#notice");
  box.hidden = !message;
  box.className = error ? "error" : "";
  box.textContent = message;
}
function persist(next, redraw=true) {
  try {
    localStorage.setItem(key, JSON.stringify(next));
    data = next;
    if (redraw) render();
    return true;
  } catch {
    notice("La sauvegarde locale a échoué. Vérifie que le navigateur autorise le stockage et qu’il dispose d’espace.", true);
    return false;
  }
}

function db() {
  libraryDb ||= new Promise((resolve,reject) => {
    const request = indexedDB.open(key,1);
    request.onupgradeneeded = () => request.result.createObjectStore("sounds");
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  return libraryDb;
}
async function soundStore(mode, callback) {
  const connection = await db();
  return new Promise((resolve,reject) => {
    const transaction = connection.transaction("sounds",mode);
    const request = callback(transaction.objectStore("sounds"));
    transaction.oncomplete = () => resolve(request?.result);
    transaction.onabort = () => reject(transaction.error);
    transaction.onerror = () => reject(transaction.error);
  });
}
function download(name, content, type) {
  const url = URL.createObjectURL(new Blob([content],{type}));
  const anchor = Object.assign(document.createElement("a"),{href:url,download:name});
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url),2000);
}

const lessons = [
  ["Écouter et repérer l’habillage", "Écoute le début d’une émission. Repère le générique, le premier lancement et une transition. Explique ce que chaque son apporte à l’auditeur."],
  ["Choisir un angle et un genre", "Décide d’une question précise à laquelle ton sujet répondra. Choisis ensuite le format adapté et vérifie tes sources en équipe."],
  ["Écrire pour être entendu", "Écris des phrases courtes, une idée à la fois. Place l’information principale en premier. Indique les pauses et relis le texte à voix haute avec un camarade."],
  ["Réaliser un micro-trottoir", "Prépare une question ouverte et pose la même question à plusieurs personnes. Compare les réponses, vérifie les autorisations et sélectionne des extraits complémentaires."],
  ["Répéter avec le conducteur", "Distribue les rôles, lis le conducteur et répète les gestes de lancement et de fin. Chronomètre les interventions puis ajuste les durées."],
  ["Réécouter avant de publier", "Écoute la prise au casque puis sur enceintes. Vérifie le niveau des voix et des sons, relève les passages à reprendre et complète les vérifications de publication."]
];
const roleNotes = [
  ["Animation","Prépare l’introduction, le sommaire, les lancements et les remerciements. Surveille le conducteur et communique avec la régie par signes."],
  ["Journalisme","Vérifie qui, quoi, où, quand, comment et pourquoi. Prépare tes questions ou ton texte, cite tes sources et répète à voix haute."],
  ["Régie","Installe le studio, teste micros et casques, lance les sons aux repères et surveille l’enregistrement. Annonce immédiatement tout incident."]
];
const lexicon = [
  ["Angle","Question précise choisie pour traiter un sujet."],["Conducteur","Déroulé chronométré de l’émission, partagé par toute l’équipe."],["Générique","Son d’ouverture ou de fin qui identifie l’émission."],
  ["Jingle","Courte séquence sonore qui ponctue et identifie l’émission."],["Lancement","Phrase ou geste qui indique ce qui va suivre."],["PAD","Prêt à diffuser, élément sonore préparé avant l’émission."],
  ["Pied","Phrase qui conclut un sujet et prépare la transition."],["Tapis","Son qui reste en fond pendant une prise de parole."],["Virgule","Ponctuation sonore très brève entre deux moments."]
];
function checks(items, chosen, group) {
  return items.map((item,index) => `<label class="check"><input type="checkbox" data-check="${group}" value="${index}" ${chosen.includes(index)?"checked":""}> <span>${e(item)}</span></label>`).join("");
}

const toneOf = (cue) => ["Générique","Jingle"].includes(cue.type)?"sound":cue.role==="Journalisme"?"news":"voice";
const lcd = (text) => `<span class="lcd" data-ghost="${e(String(text).replace(/\d/g,"8"))}">${e(text)}</span>`;
const segments = (done,count) => `<div class="meter-seg" role="img" aria-label="${done} sur ${count}">${Array.from({length:count},(_,index)=>`<i class="${index<done?"on":""}"></i>`).join("")}</div>`;
function padButtons(cls) {
  return `<div class="${cls}${bankAnim?` bank-in-${bankAnim>0?"r":"l"}`:""}">${bankPads().map((pad,i)=>{
    const label=pad.label || jingleFiles.find(file=>file.path===pad.source)?.name || pad.filename || "Libre";
    return button(`<strong>F${i+1}</strong> <span>${e(label)}</span>`,"play",`data-slot="${i}" style="--pad:${colors[i]}" ${hasSound(pad)?"":"disabled"}`,"studio-pad");
  }).join("")}</div>`;
}
function programme(item) {
  if (!item.cues.length) return `<p class="meta">Le conducteur est vide. Ajoute des séquences pour voir le déroulé de l’émission.</p>`;
  return `<ol class="programme" aria-label="Déroulé de l’émission">${item.cues.map(cue=>`<li data-tone="${toneOf(cue)}" style="--w:${Math.max(cue.seconds,1)}" title="${e(cue.title)} · ${duration(cue.seconds)}">${e(cue.title)}</li>`).join("")}</ol>
  <div class="legend" aria-hidden="true"><span data-tone="voice">Voix</span><span data-tone="news">Journalisme</span><span data-tone="sound">Générique et jingles</span></div>`;
}
function home() {
  const item = episode();
  const assigned = data.pads.filter(hasSound).length;
  const main = item
    ? `<h1>${e(item.title)}</h1><p class="lead">${[item.group,item.date,item.stage,item.mode].filter(Boolean).map(e).join(" · ") || "Émission en préparation"}</p>${programme(item)}
       <div class="actions">${link("Ouvrir le studio","regie","button primary")}${link("Préparer l’émission","emissions")}</div>`
    : `<h1>Le studio webradio</h1><p class="lead">Prépare une émission, entraîne l’équipe, puis enregistre depuis ce poste.</p>
       <div class="actions">${button("Créer une émission","new","","primary")}${button("Créer une émission d’essai","example")}</div>`;
  return `<section class="board" aria-label="Émission en cours"><div class="board-main">${main}</div>
  <div class="board-side">${lcd(item?duration(total(item)):"00:00")}<p class="meta">${item?"Durée prévue du conducteur":"Aucune émission en préparation"}</p>
  <div><div class="vu" aria-hidden="true"></div><div class="vu-scale" aria-hidden="true"><span>−40</span><span>−20</span><span>0 dB</span></div></div>
  <p class="meta" id="board-vu-status">${studio.graph?"Entrée active":"Entrée inactive : active-la dans le studio pour voir le niveau."}</p>
  ${bankNav("compact")}${padButtons("mini-pads")}</div></section>
  <section class="modules" aria-label="Où en est le studio">
  <article class="card module"><h3>Parcours des élèves</h3>${segments(data.progress.length,lessons.length)}<p class="meta">${data.progress.length} sur ${lessons.length} activités terminées</p>${link("Ouvrir le parcours","parcours")}</article>
  <article class="card module"><h3>Studio prêt ?</h3>${segments(data.studio.length,studioChecks.length)}<p class="meta">${data.studio.length} sur ${studioChecks.length} vérifications faites</p>${link("Vérifier le studio","technique")}</article>
  <article class="card module"><h3>Cartouchier</h3>${segments(assigned,data.pads.length)}<p class="meta">${assigned} sur ${data.pads.length} boutons affectés</p>${link("Régler les boutons","sons")}</article>
  <article class="card module"><h3>Ressources</h3><p class="meta">Guides, autorisations, plans du studio et modèles.</p>${link("Ouvrir les ressources","ressources")}</article>
  </section>`;
}
// Partage public Nuage (Nextcloud) : https://serveur/s/jeton. Chaque document est alors
// retrouvé dans le partage, sous le même chemin que dans le dossier « ressources ».
const isNextcloudShare = () => /^https:\/\/[^/]+\/(?:index\.php\/)?s\/[A-Za-z0-9]+\/?$/.test(settings.ressources);
function shareBase() { return settings.ressources.replace(/\/$/, ""); }
function documentUrl(path) {
  if (!settings.ressources) return "";
  if (!isNextcloudShare() || !path) return settings.ressources;
  const parts = path.replace(/^ressources\//, "").split("/");
  const name = parts.pop();
  return `${shareBase()}/download?path=${encodeURIComponent("/" + parts.join("/"))}&files=${encodeURIComponent(name)}`;
}
function folderUrl(folder) {
  return isNextcloudShare() ? `${shareBase()}?path=${encodeURIComponent("/" + folder)}` : settings.ressources;
}
function documentLink(label, format, path) {
  const tag = `<span class="tag">${e(format)}</span>`;
  return settings.ressources
    ? `<a href="${e(documentUrl(path))}" target="_blank" rel="noopener">${e(label)} ${tag}</a>`
    : `<span class="doc">${e(label)} ${tag}</span>`;
}
function resourcesNotice() {
  return settings.ressources
    ? `<p class="meta no-print">${isNextcloudShare() ? "Chaque document s’ouvre depuis le partage de ressources de l’établissement." : "Chaque document renvoie au dossier de ressources de l’établissement."}</p>`
    : `<p class="card">Les documents ne sont pas stockés dans l’application : ils sont servis par le dossier de ressources de l’établissement. Renseigne dans <strong>Réglages</strong> le lien du partage public de ce dossier (Nuage : « Partager par lien », lecture seule) ; chaque document s’ouvrira directement.</p>`;
}
function soundsNotice() {
  if (jingleFiles.length) return "";
  const [label,url] = liensFormationWeb.sons;
  const dossier = settings.ressources ? `Le dossier complet des jingles de l’établissement est <a href="${e(folderUrl("Jingles Webradio"))}" target="_blank" rel="noopener">ici</a>. ` : "";
  return `<p class="card no-print">Huit jingles de départ sont chargés dans ce navigateur au premier lancement, un par bouton. Pour t’en défaire, utilise « Libérer » sur le bouton concerné ; « Recharger les jingles de départ » remplit seulement les boutons libres. ${dossier}Tu peux importer tes propres sons (20 Mio au maximum chacun) avec « Affecter ». Vérifie leur origine et leur licence avant toute diffusion publique. Pour chercher une musique : <a href="${e(url)}" target="_blank" rel="noopener">${e(label)}</a>.</p>`;
}
function sourceLinks(keys) {
  return keys.flatMap((key) => {
    const [stem, label] = docsFormation[key];
    return catalogue.filter((file) => file.name === stem).map((file) => {
      const format = file.path.split(".").pop().toUpperCase();
      return `<li>${documentLink(label, format, file.path)}</li>`;
    });
  }).join("");
}

function formationLink([label,url]) {
  return `<li><a href="${e(url)}" target="_blank" rel="noopener">${e(label)}</a></li>`;
}

function ficheDeck(groups, listTitle, heading) {
  const sources = groups.flatMap(({cards}) => cards.flatMap((card) => card.docs));
  return `<section class="section" aria-label="${e(heading)}">
    <div class="row between section-title"><h2>${e(heading)}</h2>
      <label class="field no-print">${e(listTitle)}<select id="fiche-category">
        <option value="">Toutes les catégories</option>
        ${groups.map(({category},index)=>`<option value="${index}">${e(category)}</option>`).join("")}
      </select></label>
    </div>
    ${groups.map(({category,cards},index)=>`<section class="section fiche-group" data-category="${index}">
      <h3 class="fiche-heading">${e(category)}</h3>
      <div class="grid fiche-grid">${cards.map(({title,when,steps,result,docs,action,external,web=[]})=>`
        <details class="card fiche">
          <summary><span class="fiche-title">${e(title)}</span><span class="meta">${e(when)}</span></summary>
          <div class="fiche-body">
            <h4>Déroulé</h4>
            <ol>${steps.map(step=>`<li>${e(step)}</li>`).join("")}</ol>
            <p><strong>Résultat attendu</strong> · ${e(result)}</p>
            <h4>Documents à ouvrir</h4>
            <ul class="fiche-sources">${sourceLinks(docs)}${web.map(key=>formationLink(liensFormationWeb[key])).join("")}${external?formationLink(external):""}</ul>
            ${action?link(e(action[0]),action[1]):""}
          </div>
        </details>`).join("")}</div>
    </section>`).join("")}
    <details class="card section"><summary>Index des documents utilisés</summary>
      <ul class="fiche-sources">${sourceLinks([...new Set(sources)])}${formationLink(["Digipad · Formation webradio",digipadFormation])}</ul>
    </details>
  </section>`;
}

const formationTabs = [["seances","Séances pédagogiques"],["technique","Installer et enregistrer"],["parcours","Parcours, lexique et rôles"]];
function formation() {
  const formationTab = {technique:"technique",parcours:"parcours"}[route()] || "seances";
  const tabs = `<div class="tabs no-print" role="group" aria-label="Rubriques">${formationTabs.map(([id,label])=>`<button type="button" aria-pressed="${id===formationTab}" data-action="tab" data-tab="${id}">${label}</button>`).join("")}</div>`;
  let body;
  if (formationTab==="technique") body = `<details class="card"><summary>Vérifications du studio · ${data.studio.length} / ${studioChecks.length}</summary>
    <div class="stack fiche-body">${checks(studioChecks,data.studio,"studio")}</div></details>`+ficheDeck(fichesTechniques,"Choisir une tâche technique","Fiches techniques");
  else if (formationTab==="parcours") body = `<div class="split"><section class="card"><h2>Parcours élèves</h2><div class="stack">${lessons.map(([title,note],index)=>`<details><summary>${e(title)}</summary><p>${e(note)}</p>${checks(["Activité terminée"],data.progress.includes(index)?[0]:[],`lesson-${index}`)}</details>`).join("")}</div></section>
    <section class="card"><h2>Lexique</h2>${lexicon.map(([term,definition])=>`<details><summary>${term}</summary><p>${definition}</p></details>`).join("")}</section></div>
    <section class="section"><h2>Répartir les rôles</h2><div class="grid">${roleNotes.map(([role,note])=>`<article class="card"><h3>${role}</h3><p>${note}</p></article>`).join("")}</div></section>`;
  else body = ficheDeck(fichesPedagogiques,"Choisir un besoin pédagogique","Fiches de séance");
  return head("Se former, installer, enregistrer","Des fiches pour préparer une séance, installer le studio et conduire une prise, avec les guides d’origine au point d’usage.")+tabs+body;
}

function episodePicker() {
  if (!data.episodes.length) return "";
  return `<label class="field no-print">Émission<select id="episode-select">${data.episodes.map(item=>`<option value="${e(item.id)}" ${item.id===data.active?"selected":""}>${e(item.title)}</option>`).join("")}</select></label>`;
}
function timeline(item) {
  let elapsed=0;
  const blocks=item.cues.map((cue,index)=>{
    const start=elapsed;
    elapsed+=cue.seconds;
    const tone=["Générique","Jingle"].includes(cue.type)?"sound":cue.role==="Journalisme"?"news":"voice";
    return `<li class="timeline-block" draggable="true" data-cue-index="${index}" data-tone="${tone}" style="--block-width:${Math.min(460, 110+cue.seconds*2)}px">
      <div class="timeline-time"><span>${duration(start)} → ${duration(elapsed)}</span><span>${duration(cue.seconds)}</span></div>
      <button class="timeline-title" type="button" data-action="editCue" data-index="${index}">${e(cue.title)}</button>
      <div class="meta">${[cue.type,cue.mic,cue.pad?`F${cue.pad}`:""].filter(Boolean).map(e).join(" · ")}</div>
      <div class="timeline-controls">
        ${button("←","move",`data-index="${index}" data-step="-1" aria-label="Avancer ${e(cue.title)} dans le conducteur" ${index===0?"disabled":""}`)}
        ${button("→","move",`data-index="${index}" data-step="1" aria-label="Reculer ${e(cue.title)} dans le conducteur" ${index===item.cues.length-1?"disabled":""}`)}
      </div>
    </li>`;
  }).join("");
  return `<section class="timeline no-print" aria-label="Frise temporelle">
    <h3>Frise temporelle</h3>
    <p class="meta">Glisse les blocs pour les réordonner ou utilise les flèches. Clique sur un titre pour modifier la séquence ou sa durée.</p>
    <ol class="timeline-track" aria-label="Séquences dans l’ordre de passage">${blocks}</ol>
  </section>`;
}

function episodes() {
  const item = episode();
  const top = head("Préparer une émission","Organise la rédaction, le conducteur et les vérifications avant diffusion.")+`<div class="row no-print">${episodePicker()}${button("Nouvelle émission","new","","primary")}${button("Créer une émission d’essai","example")}</div>`;
  if (!item) return top+`<p class="card section">Crée une émission vide ou utilise le modèle d’essai pour découvrir le conducteur et la régie.</p>`;
  let elapsed=0;
  const rows = item.cues.map((cue,index) => {
    const start = elapsed;
    elapsed += cue.seconds;
    return `<tr><td>${duration(start)}<br><span class="meta">+${duration(cue.seconds)}</span></td><td><strong>${e(cue.title)}</strong><br><span class="meta">${e(cue.type)}</span></td><td>${e(cue.speaker || "—")}<br><span class="meta">${e(cue.role)}</span></td><td>${e(cue.mic || "—")}${cue.pad ? ` · F${cue.pad}` : ""}<br>${e(cue.outro)}</td><td class="cue">${e(cue.script)}</td>
    <td class="no-print"><div class="actions">${button("Modifier","editCue",`data-index="${index}"`)}${button("↑","move",`data-index="${index}" data-step="-1" aria-label="Monter la séquence ${index+1}" ${index===0?"disabled":""}`)}${button("↓","move",`data-index="${index}" data-step="1" aria-label="Descendre la séquence ${index+1}" ${index===item.cues.length-1?"disabled":""}`)}${button("Retirer","removeCue",`data-index="${index}"`,"danger")}</div></td></tr>`;
  }).join("");
  return top+`<section class="section card"><div class="row between"><h2>${e(item.title)}</h2><div class="actions no-print">${button("Modifier la fiche","edit")}${button("Dupliquer","duplicate")}${button("Supprimer","delete","","danger")}</div></div>
  <p class="meta">${[item.group,item.date,item.stage,item.mode].filter(Boolean).map(e).join(" · ")}</p>
  <div class="grid">${[["Sujet et angle",item.angle],["Équipe et rôles",item.team],["Sources et notes",item.sources]].map(([label,value])=>`<div><h3>${label}</h3><p class="cue">${e(value || "À renseigner")}</p></div>`).join("")}</div></section>
  <section class="section card"><div class="row between"><h2>Conducteur <span class="tag">${duration(total(item))} prévues</span></h2>
  <div class="actions no-print">${button("Ajouter une séquence","addCue","","primary")}${button("Imprimer / PDF","print")}${button("Exporter CSV","csv")}${link("Ouvrir le studio","regie")}</div></div>
  ${rows?timeline(item):""}
  ${rows?`<div class="table-wrap"><table><thead><tr><th>Chrono</th><th>Séquence</th><th>Voix</th><th>Repères / sortie</th><th>Texte</th><th class="no-print">Actions</th></tr></thead><tbody>${rows}</tbody></table></div>`:"<p>Ajoute une première séquence, par exemple le générique.</p>"}</section>
  <section class="section card no-print"><h2>Avant diffusion <span class="tag">${item.release.length} / ${releaseChecks.length}</span></h2><p class="meta">Suivi interne. Les formulaires signés restent dans l’espace habilité de l’établissement.</p><div class="stack">${checks(releaseChecks,item.release,"release")}</div></section>`;
}

function editEpisode(item) {
  const current = item || {title:"",date:"",group:"",mode:"Enregistrée",stage:"Préparation",angle:"",team:"",sources:""};
  form(item?"Modifier l’émission":"Nouvelle émission",
    input("Titre","title",current.title,"text","required maxlength=120")+input("Date","date",current.date,"date")+input("Groupe","group",current.group)+
    select("Format","mode",["Enregistrée","Direct","Répétition"],current.mode)+select("Étape","stage",["Préparation","Répétition","Enregistrée","Montage","Prête à diffuser","Publiée"],current.stage)+
    area("Sujet et angle","angle",current.angle)+area("Équipe et répartition des rôles","team",current.team)+area("Sources et notes","sources",current.sources),
    (fields) => {
      const next = structuredClone(data);
      if (!fields.title.trim()) throw Error("Saisis un titre.");
      const record = {...item,...fields,id:item?.id || uid(),cues:item?.cues || [],release:item?.release || []};
      if (item) next.episodes[next.episodes.findIndex((entry)=>entry.id===item.id)] = record;
      else next.episodes.push(record);
      next.active = record.id;
      if (persist(next)) { location.hash="emissions"; return true; }
      return false;
    });
}
function editCue(index) {
  const item = episode();
  const cue = item.cues[index] || {title:"",type:"Introduction",role:"Animation",speaker:"",seconds:30,mic:"",pad:0,outro:"",script:""};
  form(item.cues[index]?"Modifier la séquence":"Ajouter une séquence",
    input("Intitulé","title",cue.title,"text","required maxlength=120")+select("Type","type",types,cue.type)+select("Rôle","role",roles,cue.role)+input("Intervenant ou équipe","speaker",cue.speaker)+
    input("Durée en secondes","seconds",cue.seconds,"number","required min=0 max=36000 step=1")+select("Micro","mic",["","Micro 1","Micro 2","Micro 3","Micro 4","USB"],cue.mic)+
    select("Bouton sonore","pad",["Aucun",...colors.map((_,i)=>`F${i+1}`)],cue.pad?`F${cue.pad}`:"Aucun")+input("Dernière phrase ou geste","outro",cue.outro)+area("Texte à lire / notes de régie","script",cue.script),
    (fields) => {
      if (!fields.title.trim()) throw Error("Saisis un intitulé.");
      const next = structuredClone(data);
      const target = next.episodes.find((entry)=>entry.id===item.id);
      const result = {...fields,seconds:Number(fields.seconds),pad:Number(fields.pad.slice(1))||0};
      if (item.cues[index]) target.cues[index] = result;
      else target.cues.push(result);
      return persist(next);
    });
}
function form(title,fields,save) {
  dialog.innerHTML = `<form><h2>${title}</h2><div class="grid form-grid">${fields}</div><p class="meta" role="alert"></p><div class="actions"><button type="submit" class="primary">Enregistrer</button>${button("Annuler","close")}</div></form>`;
  dialog.querySelector("form").onsubmit = (event) => {
    event.preventDefault();
    try {
      if (save(Object.fromEntries(new FormData(event.currentTarget)))) dialog.close();
    } catch (error) {
      dialog.querySelector('[role="alert"]').textContent = error.message;
    }
  };
  if (!dialog.open) dialog.showModal();
}

function regie() {
  const item = episode();
  const top = head("Studio d’enregistrement","Suis le conducteur, lance les sons et enregistre la prise sur ce poste.") + episodePicker();
  if (!item?.cues.length) return top+`<p class="card section">Prépare un conducteur pour l’afficher pendant la prise. ${link("Ouvrir les émissions","emissions")}</p>`+studioPanel();
  if (run.id!==item.id || run.index>=item.cues.length) resetRun(item);
  const cue = item.cues[run.index];
  const next = item.cues[run.index+1];
  const preview = run.mode==="Animation" && cue.role!=="Animation" || run.mode==="Journalisme" && cue.role!=="Journalisme";
  return top+`<div class="split section"><section class="card"><div class="row between"><span class="tag">${run.index+1} / ${item.cues.length} · ${e(cue.type)}</span><label class="field">Vue<select id="run-mode">${options(roles,run.mode)}</select></label></div>
  <h2 class="section">${e(cue.title)}</h2><p>${[cue.speaker,cue.mic,cue.pad?`F${cue.pad}`:""].filter(Boolean).map(e).join(" · ") || e(cue.role)}</p>
  <p class="cue prompter">${preview ? "Écouter et attendre le prochain passage." : e(cue.script || "Aucun texte saisi.")}</p>
  ${cue.outro?`<p><strong>Repère de sortie</strong> · ${e(cue.outro)}</p>`:""}
  <div class="actions">${button("Précédente","previous",run.index===0?"disabled":"")}${button("Suivante","next",!next?"disabled":"","primary")}${cue.pad && studio.mode==="classroom"?button(`Lancer F${cue.pad}`,"play",`data-slot="${cue.pad-1}"`):""}${button("Couper le son","stopSound")}${button("Prompteur plein écran","openPrompter")}${button("Prompteur sur un autre écran","openPrompter2")}</div>
  </section><section class="card"><h2>Chronomètre</h2><div class="lcd clock" id="clock" data-ghost="88:88">${duration(timeRun())}</div><p class="meta">Durée prévue de la séquence · ${duration(cue.seconds)}</p><p id="remaining"></p>
  <div class="actions">${button(run.since?"Pause":"Démarrer","clock")}${button("Reprendre au début","reset")}</div><h3 class="section">Ensuite</h3><p>${next?e(next.title):"Fin de l’émission"}</p></section></div>
  ${studioPanel()}`;
}

function takesPanel() {
  if (!takes.length) return "";
  const pending = takes.filter(take=>!take.saved).length;
  return `<div class="section takes"><div class="row between"><h3>Prises de cette séance (${takes.length} sur ${MAX_TAKES} au plus)</h3>${takes.length>1?button("Tout télécharger","downloadAll","","no-print"):""}</div>
    <ul class="take-list">${takes.map((take,index)=>`<li class="take" data-take="${e(take.id)}"><div class="take-head"><strong>Prise ${take.number}</strong><span class="meta">${duration(take.seconds)} · ${megabytes(take.size)} · ${e(take.name)}</span>${take.saved?`<span class="take-saved">téléchargée</span>`:`<span class="take-new">à télécharger</span>`}</div>
      <div class="row"><audio controls preload="metadata" src="${e(take.url)}"></audio><a class="button" download="${e(take.name)}" href="${e(take.url)}" data-take-download="${e(take.id)}">Télécharger</a>${button("Supprimer","deleteTake",`data-id="${e(take.id)}"`,"danger")}</div></li>`).reverse().join("")}</ul>
    <p class="meta">${pending ? `${pending} prise${pending>1?"s":""} pas encore téléchargée${pending>1?"s":""} : télécharge-les avant de quitter ou de recharger cette page.` : "Toutes les prises sont téléchargées."} Elles ne sont conservées que dans la mémoire du navigateur ; chaque nouvelle prise s’ajoute aux précédentes.</p></div>`;
}
function studioPanel() {
  const consoleMode=studio.mode==="console";
  const locked=Boolean(recorder || studio.busy);
  const frozen=locked || studio.onair;
  const inputOptions=studio.devices.map((device,index)=>`<option value="${e(device.deviceId)}" ${device.deviceId===studio.device?"selected":""}>${e(device.label || `Entrée audio ${index+1}`)}</option>`).join("");
  return `<section class="section card"><div class="row between"><h2>Capture audio</h2><strong id="take-clock">${recorder?"Enregistrement":"Prêt à enregistrer"}</strong></div>
    <div class="grid"><label class="field">Configuration<select id="studio-mode" ${frozen?"disabled":""}>
      <option value="classroom" ${consoleMode?"":"selected"}>Micro et jingles du navigateur</option><option value="console" ${consoleMode?"selected":""}>Mix USB de la RØDECaster</option>
    </select></label>
    <label class="field">Entrée audio<select id="studio-device" ${frozen?"disabled":""}>
      <option value="">Entrée par défaut du poste</option>${inputOptions}
    </select></label>
    <label class="field">Format de la prise<select id="studio-format" ${frozen?"disabled":""}>
      <option value="mp3" ${studio.format==="mp3"?"selected":""}>MP3 192 kbit/s (universel)</option><option value="webm" ${studio.format==="webm"?"selected":""}>WebM Opus 128 kbit/s (plus léger)</option>
    </select></label></div>
    <p class="meta">${consoleMode?"Utilise les micros et les boutons de la console. Le retour reste sur le casque de la console ; l’écoute plus bas est facultative.":"Les jingles et le micro sont enregistrés ensemble. L’ingénieur du son choisit ce qu’il entend dans son casque, plus bas."}</p>
    <div class="actions">${button(studio.graph?"Déconnecter l’entrée":"Activer l’entrée et tester","connectAudio",locked?"disabled":"")}
      ${button("Enregistrer","record",locked?"disabled":"","primary rec")}
      ${button("Arrêter la prise","stopRecord",recorder?.state==="recording"?"":"disabled")}
      ${button(studio.onair?"Quitter l’antenne":"Passer à l’antenne","onair",`aria-pressed="${studio.onair}"`,studio.onair?"onair-off":"onair-on")}</div>
    ${studio.onair?`<p class="onair-sign" role="status"><span>ON AIR</span> Le micro est ouvert : tout ce qui est dit est entendu. Règle les entrées avant, pas pendant.</p>`:""}
    <div class="studio-levels section">
      <div class="meter-row"><div><strong>${consoleMode?"Mix de la console":"Entrée micro"}</strong><span class="meta">${consoleMode?"reçu en USB":"après le réglage"}</span></div><div class="vu" data-src="input" aria-hidden="true"></div>
        <label class="field">Niveau de l’entrée<input id="studio-input-level" type="range" min="0" max="100" value="${studio.inputLevel}"></label></div>
      ${consoleMode?"":`<div class="meter-row"><div><strong>Jingles</strong><span class="meta">boutons F1 à F8</span></div><div class="vu" data-src="jingles" aria-hidden="true"></div>
        <label class="field">Niveau des jingles<input id="studio-jingle-level" type="range" min="0" max="100" value="${studio.jingleLevel}"></label></div>`}
      <div class="meter-row"><div><strong>Mix enregistré</strong><span class="meta" id="mix-status">${studio.graph?"Entrée active":"Entrée inactive"}</span></div><div><div class="vu" data-src="mix" aria-hidden="true"></div><div class="vu-scale" aria-hidden="true"><span>−40</span><span>−20</span><span>0 dB</span></div></div><span></span></div>
    </div>
    <div class="section"><h3>Écoute de l’ingénieur du son</h3>
      <div class="grid"><label class="field">Dans le casque
        <select id="studio-monitor"><option value="off" ${studio.monitor==="off"?"selected":""}>Rien</option>${consoleMode?"":`<option value="jingles" ${studio.monitor==="jingles"?"selected":""}>Jingles seulement</option>`}<option value="mix" ${studio.monitor==="mix"?"selected":""}>Mix complet</option></select></label>
      <label class="field">Volume du casque<input id="studio-monitor-level" type="range" min="0" max="100" value="${studio.monitorLevel}"></label>
      ${typeof Audio!=="undefined" && "setSinkId" in Audio.prototype?`<label class="field">Sortie d’écoute<select id="studio-sink"><option value="">Sortie par défaut du poste</option>${studio.outputs.map((device,index)=>`<option value="${e(device.deviceId)}" ${device.deviceId===studio.sink?"selected":""}>${e(device.label || `Sortie audio ${index+1}`)}</option>`).join("")}</select></label>`:""}</div>
      <p class="meta">Cette écoute n’est jamais enregistrée. Avec « Mix complet », branche un casque : le micro passerait sinon dans les haut-parleurs et créerait un larsen. L’écoute passe par le navigateur et peut avoir un léger retard.</p></div>
    ${consoleMode?"":`<div class="row between section"><h3>Cartouchier F1 à F8</h3>${link(bank===0?"Affecter les jingles":"Voir le cartouchier","sons")}</div>${bankNav()}${padButtons("studio-pads")}`}
    ${takesPanel()}
  </section>`;
}
function timeRun() {
  return Math.floor((run.elapsed + (run.since ? Date.now()-run.since : 0))/1000);
}
function resetRun(item,index=0) {
  run = {...run,id:item.id,index,since:0,elapsed:0};
}
function tick() {
  const time = $("#clock");
  const remaining = $("#remaining");
  if (!time || !episode()?.cues[run.index]) return;
  const seconds = timeRun();
  const delta = episode().cues[run.index].seconds-seconds;
  time.textContent = duration(seconds);
  remaining.textContent = delta>=0 ? `${duration(delta)} restantes` : `+${duration(-delta)} de dépassement`;
}
setInterval(tick,250);

/* Prompteur plein écran, piloté depuis la régie */
const ptDialog = $("#prompter");
let prompter = ptDialog, ptWin = null;
const ptKey = `${key}-prompteur`;
const pt = {shown:-1, playing:false, speed:40, size:56, mirror:false, auto:true, last:0, timer:0};
try { Object.assign(pt, JSON.parse(localStorage.getItem(ptKey) || "{}"), {playing:false,timer:0,last:0}); } catch { /* réglages par défaut */ }
const ptSave = () => { try { localStorage.setItem(ptKey,JSON.stringify({speed:pt.speed,size:pt.size,mirror:pt.mirror,auto:pt.auto})); } catch { /* non conservé */ } };
const ptBody = () => prompter.querySelector(".pt-scroll");
function ptBlocks(item) {
  return item.cues.map((cue,index)=>{
    const pad = cue.pad ? data.pads[cue.pad-1] : null;
    const marker = cue.pad ? `<${studio.mode==="classroom"?'button data-action="play" data-bank="0" data-slot="'+(cue.pad-1)+'"':'span'} class="pt-jingle" style="--pad:${colors[cue.pad-1]}"><strong>F${cue.pad}</strong> ${e(pad?.label || "bouton libre")}</${studio.mode==="classroom"?"button":"span"}>`
      : ["Générique","Jingle"].includes(cue.type) ? `<span class="pt-jingle" style="--pad:#ffb53d">${e(cue.type)}</span>` : "";
    const off = run.mode!=="Régie" && cue.role!==run.mode;
    return `<section class="pt-cue" data-index="${index}" ${off?"data-off":""}><header><span class="pt-num">${index+1} / ${item.cues.length}</span><h2>${e(cue.title)}</h2><span class="pt-who">${[cue.speaker,cue.mic,duration(cue.seconds)].filter(Boolean).map(e).join(" · ")}</span>${marker}</header>
      <p class="pt-text">${e(cue.script || "").replace(/\n/g,"<br>") || '<em>Aucun texte saisi.</em>'}</p>${cue.outro?`<p class="pt-outro">Sortie : ${e(cue.outro)}</p>`:""}</section>`;
  }).join("");
}
function ptOpen() { return ptWin ? !ptWin.closed : ptDialog.open; }
function openPrompter(second=false) {
  if (ptWin && !ptWin.closed) { ptWin.focus(); return notice("Le prompteur est déjà ouvert dans une autre fenêtre."); }
  prompter = ptDialog; ptWin = null;
  const item = episode();
  if (!item?.cues.length) return notice("Prépare un conducteur avant d’ouvrir le prompteur.");
  if (run.id!==item.id || run.index>=item.cues.length) resetRun(item);
  prompter.innerHTML = `<div class="pt-bar"><div class="pt-now"><strong id="pt-title"></strong><span id="pt-next"></span></div><span class="onair-badge" id="pt-onair" hidden>ON AIR</span><div class="lcd" id="pt-clock" data-ghost="88:88">00:00</div>
    <div class="pt-controls">${button("Précédent","ptPrev")}${button("Lecture","ptToggle","id=pt-play","primary")}${button("Suivant","ptNext")}${button("Chrono","ptClock","id=pt-chrono")}${button("Miroir","ptMirror","id=pt-mirror")}${button("Antenne","onair","id=pt-air")}
    <label class="field">Vitesse<input id="pt-speed" type="range" min="5" max="150" value="${pt.speed}"></label><label class="field">Taille<input id="pt-size" type="range" min="28" max="110" value="${pt.size}"></label>
    <label class="check"><input id="pt-auto" type="checkbox" ${pt.auto?"checked":""}> Vitesse selon la durée prévue</label>${button("Fermer","closePrompter")}</div></div>
    <div class="pt-scroll" tabindex="0" aria-label="Texte du conducteur"><div class="pt-spacer"></div>${ptBlocks(item)}<div class="pt-spacer"></div></div><div class="pt-line" aria-hidden="true"></div>`;
  pt.playing = false;
  if (second) {
    ptWin = window.open("","webradio-prompteur","popup=yes,width=1280,height=720");
    if (!ptWin) { ptWin = null; return notice("Le navigateur a bloqué la fenêtre. Autorise les fenêtres surgissantes pour ce site, puis recommence.",true); }
    const doc = ptWin.document, html = prompter.innerHTML;
    doc.open();
    doc.write(`<!doctype html><html lang="fr" data-theme="dark"><head><meta charset="utf-8"><title>Prompteur · ${e(item.title)}</title><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; font-src data:"><style>${document.querySelector("style").textContent}</style></head><body style="margin:0;background:#05090f"><div id="prompter" open>${html}</div></body></html>`);
    doc.close();
    prompter = doc.getElementById("prompter");
    ptWire(prompter, ptWin);
    ptWin.addEventListener("pagehide",()=>{ if (ptWin) ptCleanup(); });
    ptWin.focus();
    notice("Prompteur ouvert dans une autre fenêtre. Glisse-la sur le second écran, puis passe-la en plein écran (touche F11).");
  } else {
    prompter = ptDialog; ptWin = null;
    ptWire(ptDialog, window);
    if (!ptDialog.open) ptDialog.showModal();
  }
  prompter.style.setProperty("--pt-bar",(prompter.querySelector(".pt-bar")?.offsetHeight||110)+"px");
  ptRefresh();
  ptGo(run.index);
  clearInterval(pt.timer);
  pt.timer = (ptWin || window).setInterval(ptStep,33);
  pt.shown = run.index;
  if (ptWin) render();
}
function ptCleanup() {
  (ptWin || window).clearInterval(pt.timer);
  pt.playing = false;
  const win = ptWin;
  ptWin = null; prompter = ptDialog;
  if (win && !win.closed) win.close();
  render();
}
function closePrompter() {
  if (ptWin) return ptCleanup();
  clearInterval(pt.timer);
  pt.playing = false;
  if (ptDialog.open) ptDialog.close();
  render();
}
ptDialog.addEventListener("close",()=>{ if (!ptWin) { clearInterval(pt.timer); pt.playing=false; } });
window.addEventListener("pagehide",()=>{ if (ptWin && !ptWin.closed) ptWin.close(); });
function ptRefresh() {
  if (!ptOpen()) return;
  prompter.dataset.mirror = pt.mirror ? "1" : "";
  prompter.style.setProperty("--pt-size",pt.size+"px");
  const play = prompter.querySelector("#pt-play"), chrono = prompter.querySelector("#pt-chrono"), mirror = prompter.querySelector("#pt-mirror");
  if (play) play.textContent = pt.playing ? "Pause" : "Lecture";
  if (chrono) chrono.textContent = run.since ? "Pause chrono" : "Démarrer le chrono";
  if (mirror) mirror.setAttribute("aria-pressed",String(pt.mirror));
  const air = prompter.querySelector("#pt-air"), badge = prompter.querySelector("#pt-onair");
  if (air) { air.setAttribute("aria-pressed",String(studio.onair)); air.textContent = studio.onair ? "Quitter l’antenne" : "Passer à l’antenne"; }
  if (badge) badge.hidden = !studio.onair;
  ptInfo();
}
function ptInfo() {
  const item = episode(), cue = item?.cues[run.index];
  if (!cue) return;
  const next = item.cues[run.index+1];
  const delta = cue.seconds-timeRun();
  prompter.querySelector("#pt-title").textContent = cue.title;
  prompter.querySelector("#pt-next").textContent = next ? "Ensuite : "+next.title : "Dernier passage";
  prompter.querySelector("#pt-clock").textContent = duration(Math.abs(delta));
  prompter.querySelector("#pt-clock").toggleAttribute("data-over",delta<0);
  prompter.querySelectorAll(".pt-cue").forEach(node=>{ node.dataset.active = Number(node.dataset.index)===run.index ? "1" : ""; });
}
function ptGo(index) {
  const item = episode();
  if (!item || index<0 || index>=item.cues.length) return;
  const running = Boolean(run.since);
  const changed = index!==run.index;
  if (changed) { resetRun(item,index); if (running) run.since=Date.now(); }
  pt.shown = index;
  if (changed) render();
  const body = ptBody(), block = body?.querySelector(`.pt-cue[data-index="${index}"]`);
  if (block) body.scrollTop = block.offsetTop - body.clientHeight*0.3;
  ptRefresh();
}
function ptToggle() { pt.playing = !pt.playing; pt.last = 0; ptRefresh(); }
function ptStep() {
  if (!ptOpen()) { if (ptWin) ptCleanup(); return; }
  ptInfo();
  const now = Date.now(), dt = pt.last ? (now-pt.last)/1000 : 0;
  pt.last = now;
  const body = ptBody();
  if (!body || !pt.playing) return;
  const item = episode();
  const span = body.scrollHeight-body.clientHeight;
  const seconds = Math.max(1,item.cues.reduce((sum,cue)=>sum+cue.seconds,0));
  body.scrollTop += dt*(pt.auto ? span/seconds : pt.speed);
  const line = body.scrollTop + body.clientHeight*0.3;
  const blocks = [...body.querySelectorAll(".pt-cue")];
  let found = 0;
  blocks.forEach((block,i)=>{ if (block.offsetTop<=line) found=i; });
  if (found!==run.index) { const running=Boolean(run.since); resetRun(item,found); if (running) run.since=Date.now(); pt.shown=found; ptInfo(); render(); }
  if (body.scrollTop>=span-1) { pt.playing=false; ptRefresh(); }
}
function ptWire(root, win) {
  if (root.dataset.wired) return;
  root.dataset.wired = "1";
  root.addEventListener("click",(event)=>{
    if (win===window) return;
    const control = event.target.closest("button[data-action]");
    if (control && Object.hasOwn(actions,control.dataset.action)) actions[control.dataset.action](control.dataset,control);
  });
  root.addEventListener("keydown",(event)=>{
    if (event.target.matches("input[type=range]") && ["ArrowLeft","ArrowRight","ArrowUp","ArrowDown"].includes(event.key)) return;
    if (event.key===" " && !event.target.closest("button")) { event.preventDefault(); ptToggle(); }
    else if (event.key==="ArrowRight" || event.key==="PageDown") { event.preventDefault(); ptGo(run.index+1); }
    else if (event.key==="ArrowLeft" || event.key==="PageUp") { event.preventDefault(); ptGo(run.index-1); }
    else if (event.key==="m" || event.key==="M") actions.ptMirror();
  });
  root.addEventListener("input",({target})=>{
    if (target.id==="pt-speed") pt.speed = +target.value;
    if (target.id==="pt-size") pt.size = +target.value;
    if (target.id==="pt-auto") pt.auto = target.checked;
    ptSave(); ptRefresh();
  });
}

async function loadStarter(manual=false) {
  if (starterBusy || (data.starter && !manual)) return;
  if (typeof fetch!=="function" || !globalThis.indexedDB) return;
  const free = (pad) => !pad.source && !pad.custom && !pad.label;
  starterBusy = true;
  const created = [];
  try {
    const wanted = data.pads.map((pad,i)=>i).filter(i=>free(data.pads[i]));
    const loaded = [];
    for (const i of wanted) {
      const response = await fetch(starterSounds[i][0]);
      if (!response.ok) throw Error("fichier absent");
      loaded.push([i,await response.blob()]);
    }
    const next = structuredClone(data);
    for (const [i,blob] of loaded) {
      if (!free(next.pads[i])) continue;
      const id = uid();
      await soundStore("readwrite",store=>store.put(blob,id));
      created.push(id);
      next.pads[i] = {label:starterSounds[i][1],source:"",license:starterLicense,custom:id,filename:starterSounds[i][0].split("/").pop()};
    }
    next.starter = true;
    if (!persist(next)) throw Error("sauvegarde impossible");
    notice(created.length ? `${created.length} jingle${created.length>1?"s":""} de départ chargé${created.length>1?"s":""} dans ce navigateur (F1 à F8).` : "Tous les boutons sont déjà occupés.");
  } catch (error) {
    for (const id of created) soundStore("readwrite",store=>store.delete(id)).catch(()=>{});
    if (manual || location.protocol!=="file:") notice(`Les jingles de départ n’ont pas pu être chargés (${error.message||"réseau"}). Ouvre l’application depuis son adresse en ligne ou importe tes propres sons avec « Affecter ».`,true);
  } finally { starterBusy = false; }
}
function pads() {
  const own = bank===0, shown = bankPads();
  return head("Cartouchier",own?"Préécoute les sons, prépare les repères F1 à F8 et reporte les affectations sur les boutons physiques.":`Cartouchier préchargé « ${e(bankName())} » : huit sons prêts à jouer, que tu peux copier dans « Mes jingles ».`)+(own?soundsNotice():"")+bankNav()+
    `<div class="actions no-print">${button("Couper le son","stopSound")}${own?button("Recharger les jingles de départ","starter"):""}${button("Imprimer les affectations","print")}</div>${own?"":`<p class="card no-print">Cartouchier préchargé, non modifiable. Chaque son est une création de synthèse libre de droits (licence MIT, voir README). « Copier dans Mes jingles » le range dans le premier bouton libre de ton cartouchier personnel.</p>`}<div class="grid section${bankAnim?` bank-in-${bankAnim>0?"r":"l"}`:""}">${shown.map((pad,i)=>{
      const source = jingleFiles.find(file=>file.path===pad.source);
      const assigned = hasSound(pad);
      return `<section class="card pad" style="--pad:${colors[i]}"><div class="cap" aria-hidden="true" ${assigned?"":"data-empty"}>F${i+1}</div><h3><span class="sr">F${i+1} · </span>${e(pad.label || source?.name || (pad.custom?"Son importé":"Libre"))}</h3>
      <p class="meta">${e(source?.name || pad.filename || (pad.preset?"Son préchargé":"Aucun fichier affecté"))}<br>${e(pad.license || "Crédit ou autorisation à renseigner")}</p>
      <div class="actions no-print">${button("Écouter","play",`data-slot="${i}" ${assigned?"":"disabled"}`)}${own?button("Affecter","editPad",`data-slot="${i}"`)+button("Libérer","clearPad",`data-slot="${i}" ${assigned||pad.label?"":"disabled"}`,"danger"):button("Copier dans Mes jingles","copyPreset",`data-slot="${i}"`)}</div></section>`;
    }).join("")}</div>
    <section class="section card"><h2>Charger les boutons sur la RØDECaster Pro</h2>
    <p><strong>Import direct</strong> · Branche la console en USB à un PC Windows ou à un Mac. Dans RØDECaster Pro Companion, sélectionne le bouton et importe le fichier.</p>
    <p><strong>Depuis Linux</strong> · Si la console est reconnue en sortie audio USB, choisis-la comme sortie, monte le fader USB et baisse les autres voies. Sur la console, ouvre la note de musique, choisis le bouton puis Enregistrer. Déclenche le fichier dans le navigateur et arrête l’enregistrement sur la console. Vérifie le bouton physique au casque.</p>
    <p><a href="https://rode.com/fr-fr/user-guides/rodecaster-pro/using-sound-pads">Guide RØDE sur les boutons sonores</a></p></section>`;
}
function editPad(slot) {
  const pad = data.pads[slot];
  dialog.innerHTML = `<form><h2>Affecter F${slot+1}</h2><div class="grid form-grid">
  ${input("Nom à afficher","label",pad.label,"text","maxlength=120")}
  ${jingleFiles.length?`<label class="field">Son du dossier de formation<select name="source"><option value="">Aucun</option>${jingleFiles.map(file=>`<option value="${e(file.path)}" ${file.path===pad.source?"selected":""}>${e(file.name)}</option>`).join("")}</select></label>`:""}
  <label class="field wide">Ou importer un fichier audio (20 Mio maximum)<input name="file" type="file" accept="audio/*,.wav,.mp3,.ogg,.m4a,.flac,.webm"></label>
  ${area("Crédit, source et conditions d’utilisation","license",pad.license)}</div>
  <p class="meta" role="alert"></p><div class="actions"><button type="submit" class="primary">Enregistrer</button>${button("Annuler","close")}</div></form>`;
  dialog.querySelector("form").onsubmit = async (event) => {
    event.preventDefault();
    const formNode = event.currentTarget;
    const submit = formNode.querySelector('[type="submit"]');
    const {label,source="",file,license} = Object.fromEntries(new FormData(formNode));
    submit.disabled = true;
    try {
      if (file.size>20*1024*1024) throw Error("Le fichier dépasse 20 Mio.");
      let custom = source ? "" : pad.custom || "";
      let filename = custom ? pad.filename : "";
      if (file.size) {
        custom = uid();
        filename = file.name;
        await soundStore("readwrite",store=>store.put(file,custom));
      }
      const next = structuredClone(data);
      next.pads[slot] = {label,source:custom?"":source,license,custom,filename};
      if (persist(next)) {
        dialog.close();
        if (pad.custom && pad.custom!==custom) soundStore("readwrite",store=>store.delete(pad.custom)).catch(()=>{});
      } else {
        if (file.size) await soundStore("readwrite",store=>store.delete(custom));
        throw Error("La modification n’a pas été sauvegardée.");
      }
    } catch (error) {
      formNode.querySelector('[role="alert"]').textContent = error.message || "Impossible d’enregistrer le fichier.";
    } finally { submit.disabled = false; }
  };
  dialog.showModal();
}
async function copyPreset(slot) {
  const pad = bankPads()[slot];
  const target = data.pads.findIndex(item=>!item.source && !item.custom && !item.label);
  if (!pad?.preset) return;
  if (target<0) { notice("Les huit boutons de « Mes jingles » sont occupés : libère-en un d’abord.",true); return; }
  let id;
  try {
    const blob = await presetBlob(pad.preset);
    id = uid();
    await soundStore("readwrite",store=>store.put(blob,id));
    const next = structuredClone(data);
    next.pads[target] = {label:pad.label,source:"",license:presetLicense,custom:id,filename:pad.preset.split("/").pop()};
    if (!persist(next)) throw Error("La copie n’a pas été sauvegardée.");
    notice(`« ${pad.label} » copié dans F${target+1} de Mes jingles.`);
  } catch (error) {
    if (id) soundStore("readwrite",store=>store.delete(id)).catch(()=>{});
    notice(error.message || "Copie impossible.",true);
  }
}
let playbackRequest = 0;
let playbackUrl;
function stopSound() {
  playbackRequest++;
  if (audio) { audio.pause(); audio = undefined; }
  if (studioSoundNode) { studioSoundNode.disconnect(); studioSoundNode=undefined; }
  if (playbackUrl) { URL.revokeObjectURL(playbackUrl); playbackUrl = undefined; }
  audioSlot = undefined;
}
async function play(slot, from=bank) {
  const padId = `${from}:${slot}`;
  if (audioSlot===padId && audio && !audio.paused) { stopSound(); notice("Lecture arrêtée."); return; }
  stopSound();
  const request = playbackRequest;
  const pad = bankPads(from)[slot];
  try {
    let source = pad.source ? pathURL(pad.source) : "";
    if (pad.preset) {
      const blob = await presetBlob(pad.preset);
      if (request!==playbackRequest) return;
      source = playbackUrl = URL.createObjectURL(blob);
    }
    if (pad.custom) {
      const file = await soundStore("readonly",store=>store.get(pad.custom));
      if (request!==playbackRequest) return;
      if (!file) throw Error("Le fichier importé est introuvable. Affecte-le de nouveau ou restaure une sauvegarde.");
      source = playbackUrl = URL.createObjectURL(file);
    }
    if (!source) throw Error(`Aucun son affecté à F${slot+1}.`);
    audio = new Audio(source);
    if (studio.graph && studio.mode==="classroom") {
      const graph=studio.graph;
      studioSoundNode=graph.context.createMediaElementSource(audio);
      studioSoundNode.connect(graph.jingles);
      await graph.context.resume();
      if (request!==playbackRequest) return;
    }
    audioSlot = padId;
    audio.onended = () => { if (request===playbackRequest) stopSound(); };
    await audio.play();
    if (request===playbackRequest) notice(`Lecture de F${slot+1}${from>0?` · ${bankName(from)}`:""}.`);
  } catch (error) {
    if (request!==playbackRequest) return;
    stopSound();
    notice(error.message || "Impossible de lire ce son.",true);
  }
}
function disconnectAudio() {
  if (!studio.graph) return;
  stopSound();
  const {stream,context,monitorEl}=studio.graph;
  studio.graph=null;
  if (monitorEl) { monitorEl.pause(); monitorEl.srcObject=null; }
  stream.getTracks().forEach(track=>track.stop());
  context.close().catch(()=>{});
}

async function applyMonitor() {
  const graph=studio.graph;
  if (!graph) return;
  const mode=studio.mode==="console" && studio.monitor==="jingles" ? "off" : studio.monitor;
  graph.monitorJingles.gain.value=mode==="jingles" ? 1 : 0;
  graph.monitorMix.gain.value=mode==="mix" ? 1 : 0;
  graph.monitorVolume.gain.value=studio.monitorLevel/100;
  if (typeof graph.monitorEl.setSinkId==="function") {
    try { await graph.monitorEl.setSinkId(studio.sink || ""); }
    catch { studio.sink=""; saveMonitor(); notice("Sortie d’écoute introuvable : la sortie par défaut du poste est utilisée.",true); }
  }
}

async function openAudio() {
  const AudioEngine=window.AudioContext || window.webkitAudioContext;
  if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder || !AudioEngine) {
    throw Error("Ouvre l’application dans un navigateur compatible depuis localhost ou une adresse HTTPS.");
  }
  let stream;
  const context=new AudioEngine();
  try {
    await context.resume();
    const settings={channelCount:{ideal:2},echoCancellation:false,noiseSuppression:false,autoGainControl:false};
    if (studio.device) settings.deviceId={exact:studio.device};
    stream=await navigator.mediaDevices.getUserMedia({audio:settings});
    const entry=context.createMediaStreamSource(stream);
    const input=context.createGain();
    const jingles=context.createGain();
    const analyser=context.createAnalyser();
    const output=context.createMediaStreamDestination();
    input.gain.value=studio.inputLevel/100;
    jingles.gain.value=studio.jingleLevel/100;
    const inputMeter=context.createAnalyser();
    const jingleMeter=context.createAnalyser();
    const monitorJingles=context.createGain();
    const monitorMix=context.createGain();
    const monitorVolume=context.createGain();
    const monitorOut=context.createMediaStreamDestination();
    entry.connect(input).connect(analyser);
    input.connect(inputMeter);
    jingles.connect(jingleMeter);
    if (studio.mode==="classroom") jingles.connect(analyser);
    analyser.connect(output);
    /* Écoute de l'ingé son : un circuit à part, qui n'est jamais enregistré. */
    jingles.connect(monitorJingles).connect(monitorVolume);
    analyser.connect(monitorMix).connect(monitorVolume);
    monitorVolume.connect(monitorOut);
    const monitorEl=new Audio();
    monitorEl.srcObject=monitorOut.stream;
    studio.graph={stream,context,input,jingles,analyser,output,inputMeter,jingleMeter,monitorJingles,monitorMix,monitorVolume,monitorEl};
    stream.getAudioTracks().forEach(track=>track.addEventListener("ended",()=>{
      if (studio.graph?.stream!==stream) return;
      if (recorder?.state==="recording") recorder.stop();
      disconnectAudio();
      notice("L’entrée audio a été déconnectée. Vérifie le branchement.",true);
      render();
    }));
    try {
      const all=await navigator.mediaDevices.enumerateDevices();
      studio.devices=all.filter(device=>device.kind==="audioinput" && device.deviceId && device.deviceId!=="default");
      studio.outputs=all.filter(device=>device.kind==="audiooutput" && device.deviceId && device.deviceId!=="default");
    } catch { /* The selected input can still be recorded. */ }
    monitorEl.play().catch(()=>{});
    await applyMonitor();
  } catch (error) {
    stream?.getTracks().forEach(track=>track.stop());
    context.close().catch(()=>{});
    throw error;
  }
}
function audioError(error) {
  if (error.name==="NotAllowedError") return "Autorise l’accès à l’entrée audio dans les paramètres du navigateur.";
  if (error.name==="NotFoundError" || error.name==="OverconstrainedError") return "Entrée audio introuvable. Vérifie le câble USB ou sélectionne une autre entrée.";
  return error.message || "Impossible d’ouvrir l’entrée audio.";
}

async function connectAudio() {
  if (studio.busy || recorder) return;
  if (studio.graph) {disconnectAudio();render();return;}
  studio.busy=true;
  render();
  try {
    await openAudio();
    if (route()!=="regie") disconnectAudio();
  } catch (error) { notice(audioError(error),true); }
  finally {studio.busy=false;render();}
}

function mp3Recorder(graph) {
  const {context,analyser}=graph;
  const encoder=new lamejs.Mp3Encoder(2,context.sampleRate,192);
  const processor=context.createScriptProcessor(4096,2,2);
  const silence=context.createGain();
  silence.gain.value=0;
  const take={state:"inactive",mimeType:"audio/mpeg",ondataavailable:null,onerror:null,onstop:null};
  let pending=[], size=0;
  const toInt16=(input)=>{
    const out=new Int16Array(input.length);
    for (let i=0;i<input.length;i++) { const x=Math.max(-1,Math.min(1,input[i])); out[i]=x<0?x*0x8000:x*0x7fff; }
    return out;
  };
  const emit=()=>{
    if (!size) return;
    take.ondataavailable?.({data:new Blob(pending,{type:"audio/mpeg"})});
    pending=[]; size=0;
  };
  processor.onaudioprocess=(event)=>{
    if (take.state!=="recording") return;
    try {
      const left=toInt16(event.inputBuffer.getChannelData(0));
      const right=toInt16(event.inputBuffer.getChannelData(event.inputBuffer.numberOfChannels>1?1:0));
      const part=encoder.encodeBuffer(left,right);
      if (part.length) { pending.push(part); size+=part.length; }
      if (size>=32768) emit();
    } catch { take.state="inactive"; take.onerror?.(); }
  };
  take.start=()=>{
    analyser.connect(processor);
    processor.connect(silence);
    silence.connect(context.destination);
    take.state="recording";
  };
  take.stop=()=>{
    if (take.state!=="recording") return;
    take.state="inactive";
    try { analyser.disconnect(processor); } catch { /* déjà déconnecté */ }
    processor.disconnect(); silence.disconnect();
    processor.onaudioprocess=null;
    try { const end=encoder.flush(); if (end.length) { pending.push(end); size+=end.length; } } catch { take.onerror?.(); }
    emit();
    take.onstop?.();
  };
  return take;
}
const mp3Rates=[32000,44100,48000];

async function record() {
  if (studio.busy || recorder) return;
  if (takes.length>=MAX_TAKES || takesBytes()>=MAX_TAKES_BYTES) {
    notice(`${takes.length} prises sont déjà gardées en mémoire (${megabytes(takesBytes())}). Télécharge-les puis supprime celles dont tu n’as plus besoin avant d’en enregistrer une nouvelle.`,true);
    return;
  }
  studio.busy=true;
  render();
  try {
    if (!studio.graph) await openAudio();
    if (route()!=="regie") {disconnectAudio();return;}
    stopSound();
    await studio.graph.context.resume();
    const mimeType=["audio/webm;codecs=opus","audio/ogg;codecs=opus","audio/mp4"].find(type=>MediaRecorder.isTypeSupported?.(type));
    const asMp3=studio.format==="mp3" && typeof lamejs!=="undefined" && typeof studio.graph.context.createScriptProcessor==="function" && mp3Rates.includes(studio.graph.context.sampleRate);
    if (studio.format==="mp3" && !asMp3) notice("L’encodage MP3 n’est pas disponible ici : la prise sera enregistrée en WebM ou Ogg.",true);
    const take=asMp3?mp3Recorder(studio.graph):new MediaRecorder(studio.graph.output.stream,{...(mimeType?{mimeType}:{}),audioBitsPerSecond:128000});
    let failed=false;
    const chunks=[];
    const title=(episode()?.title || "Webradio").replace(/[^\p{L}\p{N}-]+/gu,"-").slice(0,70);
    take.ondataavailable=({data:chunk})=>{if(chunk.size) chunks.push(chunk);};
    take.onerror=()=>{
      failed=true;
      notice("La capture audio a rencontré une erreur.",true);
    };
    take.onstop=()=>{
      recorder=undefined;
      const seconds=studio.startedAt?Math.round((Date.now()-studio.startedAt)/1000):0;
      studio.startedAt=0;
      if (chunks.length) {
        const type=take.mimeType || chunks[0].type || "audio/webm";
        const extension=type.includes("mpeg")?"mp3":type.includes("ogg")?"ogg":type.includes("mp4")?"m4a":"webm";
        const blob=new Blob(chunks,{type});
        takeCount++;
        takes.push({id:uid(),number:takeCount,url:URL.createObjectURL(blob),name:`${title}-prise${takeCount}-${stamp()}.${extension}`,size:blob.size,seconds,saved:false});
      }
      disconnectAudio();
      notice(failed?"La prise a été interrompue. Vérifie le fichier avant de l’utiliser.":chunks.length?`Prise ${takeCount} terminée. Elle s’ajoute aux précédentes : tu peux la réécouter et la télécharger.`:"Aucun fichier audio n’a été produit.",failed || !chunks.length);
      render();
    };
    if (asMp3) take.start(); else take.start(1000);
    recorder=take;
    studio.startedAt=Date.now();
    notice("Enregistrement en cours.");
  } catch (error) {
    disconnectAudio();
    notice(audioError(error),true);
  } finally {studio.busy=false;render();}
}

function updateBar() {
  const bar=$("#bar");
  if (!bar) return;
  const item=episode();
  const before=bar.dataset.state;
  bar.dataset.state=studio.onair?"onair":recorder?"rec":studio.graph?"live":"ready";
  if ((before==="onair")!==(bar.dataset.state==="onair")) sky.refresh();
  $("#bar-state").textContent=studio.onair?(recorder?"À l’antenne · enregistrement en cours":"À l’antenne"):recorder?"Enregistrement en cours":studio.graph?"Entrée active":"Prêt";
  $("#bar-onair").hidden=!studio.onair;
  $("#bar-title").textContent=item?item.title:"Aucune émission sélectionnée";
  const text=recorder?duration(Math.floor((Date.now()-studio.startedAt)/1000)):item?duration(total(item)):"00:00";
  const clock=$("#bar-clock");
  if (clock.textContent!==text) {clock.textContent=text;clock.dataset.ghost=text.replace(/\d/g,"8");}
  clock.title=recorder?"Durée de la prise":"Durée prévue du conducteur";
}
const peakOf=(analyser)=>{
  if (!analyser._samples) analyser._samples=new Float32Array(analyser.fftSize);
  analyser.getFloatTimeDomainData(analyser._samples);
  let peak=0;
  for (const sample of analyser._samples) peak=Math.max(peak,Math.abs(sample));
  return peak;
};
const peakLevel=(peak)=>peak>0?Math.min(1,Math.max(0,1+20*Math.log10(peak)/40)):0;
function updateStudioMeter() {
  updateBar();
  const clock=$("#take-clock");
  if (clock && recorder) clock.textContent=`Enregistrement · ${duration(Math.floor((Date.now()-studio.startedAt)/1000))}`;
  const graph=studio.graph;
  const sources={input:graph?.inputMeter,jingles:graph?.jingleMeter,mix:graph?.analyser};
  let mixPeak=0;
  for (const [name,analyser] of Object.entries(sources)) {
    const peak=analyser?peakOf(analyser):0;
    if (name==="mix") mixPeak=peak;
    const level=peakLevel(peak);
    studio.shown[name]=analyser?Math.max(level,(studio.shown[name]||0)*0.9):0;
    document.querySelectorAll(name==="mix"?'.vu:not([data-src]),.vu[data-src="mix"]':`.vu[data-src="${name}"]`).forEach(vu=>vu.style.setProperty("--level",studio.shown[name].toFixed(3)));
  }
  if (!graph) return;
  const text=mixPeak>=.98?"Crête élevée · baisse le niveau":mixPeak>.015?"Signal présent":"Signal faible";
  const status=$("#mix-status");
  if (status) status.textContent=text;
  const board=$("#board-vu-status");
  if (board) board.textContent=text;
}
setInterval(updateStudioMeter,50);

function resources() {
  const files = catalogue.filter((file)=>!jingleFiles.includes(file));
  const sections=[...new Set(files.map((file)=>file.section))];
  return head("Ressources","Retrouve la liste des documents de formation, les fiches par rôle, les plans de studio et les modèles d’autorisation.")+resourcesNotice()+
  `<label class="field">Rechercher un document<input id="resource-search" type="search" placeholder="Conducteur, Tenacity, casque, autorisation…"></label>
  <p id="no-results" class="section" hidden>Aucun document trouvé.</p>
  <div class="grid section">${sections.map((section)=>`<section class="card resource-group"><h2>${e(section==="ressources"?"Documents de travail":section)}</h2><div class="stack">${files.filter(file=>file.section===section).map(file=>`<div class="resource">${documentLink(documentLabels[file.name] || file.name.replaceAll("_"," "), file.path.split(".").pop().toUpperCase(), file.path)}</div>`).join("")}</div></section>`).join("")}</div>`;
}
const screens = {accueil:home,formation,emissions:episodes,regie,sons:pads,technique:formation,parcours:formation,ressources:resources};
const navItems = [
  ["accueil","Tableau de bord",'<path d="M4 20V11M10 20V4M16 20v-9M22 20V8"/>'],
  ["emissions","Préparer une émission",'<path d="M9 6h12M9 12h12M9 18h12"/><circle cx="4.5" cy="6" r="1.2"/><circle cx="4.5" cy="12" r="1.2"/><circle cx="4.5" cy="18" r="1.2"/>'],
  ["regie","Studio d’enregistrement",'<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>'],
  ["sons","Cartouchier",'<rect x="3" y="3" width="7" height="7" rx="1.8"/><rect x="14" y="3" width="7" height="7" rx="1.8"/><rect x="3" y="14" width="7" height="7" rx="1.8"/><rect x="14" y="14" width="7" height="7" rx="1.8"/>'],
  ["formation","Se former, installer, enregistrer",'<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 21V5M9 8h6"/>'],
  ["ressources","Ressources",'<path d="M3 6a2 2 0 0 1 2-2h4l2 3h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>']
];
function navStatus(page) {
  const item = episode();
  if (page==="accueil") return `${data.episodes.length} émission${data.episodes.length>1?"s":""}`;
  if (page==="emissions") return item ? item.title : "Aucune émission";
  if (page==="regie") return recorder ? "Enregistrement en cours" : studio.graph ? "Entrée active" : "Entrée inactive";
  if (page==="sons") return `${data.pads.filter(hasSound).length} / ${data.pads.length} boutons · ${bankCount()} cartouchiers`;
  if (page==="formation") return `${data.progress.length} / ${lessons.length} activités · ${data.studio.length} / ${studioChecks.length} contrôles`;
  return `${catalogue.filter(file=>!jingleFiles.includes(file)).length} documents`;
}
function drawNav(current) {
  $("#nav").innerHTML = navItems.map(([page,label,icon])=>`<a href="#${page}" ${page===current?'aria-current="page"':""}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icon}</svg><span>${label}</span><small>${e(navStatus(page))}</small></a>`).join("");
}
function render() {
  const page = Object.hasOwn(screens,route()) ? route() : "accueil";
  document.title = `${pageTitles[page]} · Webradio${settings.etablissement ? ` · ${settings.etablissement}` : ""}`;
  view.innerHTML = screens[page]();
  drawNav(["technique","parcours"].includes(page)?"formation":page);
  updateBar();
  tick();
  if (ptWin && !ptWin.closed && run.index!==pt.shown) ptGo(run.index);
}
const themeKey = `${key}-theme`;
function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  const toggle = $("#theme");
  if (toggle) toggle.textContent = theme==="light" ? "Passer au thème sombre" : "Passer au thème clair";
}
let theme = "dark";
try { if (localStorage.getItem(themeKey)==="light") theme = "light"; } catch { /* thème par défaut */ }
applyTheme(theme);
$("#theme").onclick = () => {
  theme = theme==="light" ? "dark" : "light";
  try { localStorage.setItem(themeKey,theme); } catch { /* préférence non conservée */ }
  applyTheme(theme);
  sky.refresh();
};

// Ciel étoilé : un seul canvas, discret ; rouge pendant l’antenne ; figé si les animations sont réduites.
const skyKey = `${key}-ciel`;
const sky = (() => {
  const canvas = $("#ciel"); let g = null;
  try { g = canvas.getContext("2d"); } catch { /* canvas indisponible : pas de ciel */ }
  const still = typeof matchMedia==="function" ? matchMedia("(prefers-reduced-motion: reduce)") : {matches:false};
  let on = true, stars = [], width = 0, height = 0, red = 0, last = 0, raf = 0;
  try { if (localStorage.getItem(skyKey)==="off") on = false; } catch { /* ciel activé par défaut */ }
  function resize() {
    const ratio = Math.min(2,devicePixelRatio||1);
    width = innerWidth; height = innerHeight;
    canvas.width = width*ratio; canvas.height = height*ratio;
    g?.setTransform(ratio,0,0,ratio,0,0);
    stars = Array.from({length:Math.round(width*height/9000)},()=>({x:Math.random()*width,y:Math.random()*height,r:.4+Math.random()*1.1,a:.25+Math.random()*.55,s:.15+Math.random()*.5,p:Math.random()*6.28,v:.05+Math.random()*.2}));
  }
  function draw(now,dt) {
    g.clearRect(0,0,width,height);
    for (const s of stars) {
      if (dt) { s.y -= s.v*dt*6; s.x += s.v*dt*2; if (s.y<-2) s.y = height+2; if (s.x>width+2) s.x = -2; }
      const twinkle = still.matches ? .85 : .65+.35*Math.sin(now/1000*s.s+s.p);
      const alpha = Math.min(1,s.a*twinkle*(.55+.45*red)*2.4);
      g.fillStyle = `rgba(${Math.round(190+65*red)},${Math.round(215-150*red)},${Math.round(255-165*red)},${alpha})`;
      g.beginPath(); g.arc(s.x,s.y,s.r*1.25,0,6.283); g.fill();
    }
  }
  const visible = () => on && theme==="dark" && !document.hidden;
  function frame(now) {
    raf = 0;
    if (!visible() || !g) return;
    const target = $("#bar")?.dataset.state==="onair" ? 1 : 0;
    red = still.matches ? target : red+(target-red)*.04;
    const dt = last ? Math.min(.1,(now-last)/1000) : 0;
    last = now;
    draw(now,still.matches ? 0 : dt);
    if (!still.matches) raf = requestAnimationFrame(frame);
  }
  function refresh() {
    document.documentElement.dataset.sky = on ? "on" : "off";
    const button = $("#sky");
    if (button) { button.textContent = `Ciel étoilé : ${on ? "activé" : "désactivé"}`; button.setAttribute("aria-pressed",String(on)); }
    last = 0;
    if (!raf && visible() && g) raf = requestAnimationFrame(frame);
  }
  resize();
  addEventListener("resize",() => { resize(); refresh(); });
  document.addEventListener("visibilitychange",refresh);
  still.addEventListener?.("change",refresh);
  $("#sky").onclick = () => {
    on = !on;
    try { localStorage.setItem(skyKey,on?"on":"off"); } catch { /* préférence non conservée */ }
    refresh();
  };
  refresh();
  return {refresh};
})();

function editSettings() {
  form("Réglages de l’établissement",
    input("Nom de l’établissement","etablissement",settings.etablissement,"text","maxlength=80")+
    input("Lieu","lieu",settings.lieu,"text","maxlength=80")+
    `<label class="field wide">Lien du dossier de ressources (adresse https, facultatif)<input name="ressources" type="url" value="${e(settings.ressources)}" placeholder="https://…" maxlength="500"></label>`,
    (fields) => {
      const text = fields.ressources.trim();
      let ressources = "";
      if (text) {
        let parsed;
        try { parsed = new URL(text); } catch { throw Error("Le lien du dossier n’est pas une adresse valide."); }
        if (parsed.protocol !== "https:") throw Error("Le lien doit commencer par https://.");
        ressources = parsed.href;
      }
      const next = {etablissement:fields.etablissement.trim(), lieu:fields.lieu.trim(), ressources};
      try { localStorage.setItem(settingsKey,JSON.stringify(next)); }
      catch { throw Error("Réglages non enregistrés : le navigateur refuse le stockage."); }
      settings = next;
      brand();
      render();
      return true;
    });
}
function validateBackup(value) {
  function check(condition) { if (!condition) throw Error("Le fichier ne correspond pas à une sauvegarde Webradio valide."); }
  const strings = (object, names) => object && names.every((name)=>typeof object[name]==="string");
  const inRange = (value,min,max) => Number.isInteger(value) && value>=min && value<=max;
  const indices = (values,max) => Array.isArray(values) && new Set(values).size===values.length && values.every((index)=>inRange(index,0,max-1));
  check(value?.version===1 && Array.isArray(value.episodes) && Array.isArray(value.pads) && value.pads.length===8);
  check(indices(value.progress,lessons.length) && indices(value.studio,studioChecks.length));
  const ids = new Set();
  for (const item of value.episodes) {
    check(strings(item,["id","title","date","group","mode","stage","angle","team","sources"]) && item.id && !ids.has(item.id));
    ids.add(item.id);
    check(Array.isArray(item.cues) && indices(item.release,releaseChecks.length));
    for (const cue of item.cues) {
      check(strings(cue,["title","type","role","speaker","mic","outro","script"]) && roles.includes(cue.role) && inRange(cue.seconds,0,36000) && inRange(cue.pad,0,8));
    }
  }
  check(ids.has(value.active) || !ids.size && value.active==="");
  for (const pad of value.pads) {
    check(strings(pad,["label","source","license"]));
    if (pad.source && !jingleFiles.some(file=>file.path===pad.source)) pad.source = "";
    check(pad.custom===undefined || pad.custom==="" || /^[a-z0-9-]+$/i.test(pad.custom) && typeof pad.filename==="string");
  }
  const {version,active,episodes,progress,studio,pads} = value;
  return {version,starter:value.starter===true,active,episodes,progress,studio,pads};
}
function blobToURL(file) {
  return new Promise((resolve,reject)=>{
    const reader=new FileReader();
    reader.onload=()=>resolve(reader.result);
    reader.onerror=()=>reject(reader.error);
    reader.readAsDataURL(file);
  });
}
$("#backup").onclick = async () => {
  const snapshot = structuredClone(data);
  try {
    const sounds = {};
    for (const pad of snapshot.pads.filter(pad=>pad.custom)) {
      const file = await soundStore("readonly",store=>store.get(pad.custom));
      if (!file) throw Error(`Son manquant dans le navigateur · ${pad.filename}`);
      sounds[pad.custom] = await blobToURL(file);
    }
    download(`Sauvegarde_Webradio_${stamp()}.json`,JSON.stringify({...snapshot,sounds,appVersion:APP.version}),"application/json");
    notice("Sauvegarde téléchargée avec les sons importés.");
  } catch (error) { notice(error.message || "Impossible de créer la sauvegarde.",true); }
};
$("#restore").onchange = async (event) => {
  const file=event.target.files[0];
  event.target.value="";
  if (!file) return;
  const created=[];
  let committed=false;
  try {
    if (file.size>245*1024*1024) throw Error("La sauvegarde est trop volumineuse.");
    const saved=JSON.parse(await file.text());
    const next=validateBackup(saved);
    next.starter=true;
    const audioFiles=new Map();
    for (const pad of next.pads.filter(pad=>pad.custom)) {
      const encoded=Object.hasOwn(saved.sounds || {},pad.custom) ? saved.sounds[pad.custom] : "";
      const match=typeof encoded==="string" && /^data:([\w./+-]*);base64,([\w+/=]+)$/.exec(encoded);
      if (!match || match[2].length>28*1024*1024) throw Error(`Fichier audio invalide ou absent · ${pad.filename}`);
      const bytes=Uint8Array.from(atob(match[2]),char=>char.charCodeAt(0));
      if (bytes.length>20*1024*1024) throw Error("Un fichier audio dépasse 20 Mio.");
      pad.custom=uid();
      audioFiles.set(pad.custom,new Blob([bytes],{type:match[1]}));
    }
    if (!confirm("Remplacer les émissions, la progression et les boutons de ce navigateur par cette sauvegarde ?")) return;
    const previous=data.pads.filter(pad=>pad.custom).map(pad=>pad.custom);
    for (const [id,blob] of audioFiles) {
      await soundStore("readwrite",store=>store.put(blob,id));
      created.push(id);
    }
    if (!persist(next)) throw Error("La restauration a échoué. Les données précédentes ont été conservées.");
    committed=true;
    stopSound();
    notice("Sauvegarde restaurée.");
    for (const id of previous) soundStore("readwrite",store=>store.delete(id)).catch(()=>{});
  } catch (error) {
    if (!committed) for (const id of created) soundStore("readwrite",store=>store.delete(id)).catch(()=>{});
    notice(error instanceof SyntaxError ? "Ce fichier JSON ne peut pas être lu." : error.message,true);
  }
};

function example() {
  const next=structuredClone(data);
  const title="Émission d’essai · Au collège";
  const sample=[
    ["Générique","Générique","Régie","","",1,10,"Lancer F1 si un son y a été affecté."],
    ["Bienvenue","Introduction","Animation","Animation","Micro 1",0,20,"Bonjour et bienvenue sur la webradio du collège. Aujourd’hui, nous visitons les coulisses de l’atelier."],
    ["Le studio en trois questions","Interview","Journalisme","Journaliste et invité","Micro 2",0,60,"Comment choisit-on un sujet ?\nQuel est le rôle de la régie ?\nComment se déroule une répétition ?"],
    ["Fin de l’émission","Conclusion","Animation","Animation","Micro 1",0,20,"Merci à l’équipe et à nos auditeurs. À la prochaine émission !"]
  ];
  next.active=uid();
  next.episodes.push({id:next.active,title,date:"",group:"",mode:"Répétition",stage:"Préparation",angle:"Comment fonctionne la webradio ?",team:"Animation, journaliste, invité et régie.",sources:"Exercice de prise en main.",release:[],
    cues:sample.map(([title,type,role,speaker,mic,pad,seconds,script])=>({title,type,role,speaker,mic,pad,seconds,script,outro:""}))});
  if (persist(next)) location.hash="emissions";
}
function exportCsv(item) {
  const escapeCell = (value) => {
    const raw=String(value ?? "");
    const text=/^[\s\uFEFF]*[=+@-]/.test(raw) || /^[\t\r\n]/.test(raw) ? "'"+raw : raw;
    return '"'+text.replaceAll('"','""')+'"';
  };
  let elapsed=0;
  const lines=[["Début","Durée (s)","Séquence","Type","Rôle","Intervenant","Micro","Bouton","Sortie","Texte"]];
  for (const cue of item.cues) {
    lines.push([duration(elapsed),cue.seconds,cue.title,cue.type,cue.role,cue.speaker,cue.mic,cue.pad?`F${cue.pad}`:"",cue.outro,cue.script]);
    elapsed+=cue.seconds;
  }
  download(`Conducteur_Webradio_${stamp()}.csv`,"\uFEFF"+lines.map((line)=>line.map(escapeCell).join(";")).join("\r\n"),"text/csv;charset=utf-8");
}
function editCurrent(callback) {
  const next=structuredClone(data);
  callback(next.episodes.find((item)=>item.id===next.active),next);
  persist(next);
}
const actions = {
  new:()=>editEpisode(), example, edit:()=>editEpisode(episode()), close:()=>dialog.close(),
  addCue:()=>editCue(episode().cues.length), editCue:({index})=>editCue(+index),
  move:({index,step},control)=>{
    const from=Number(index);
    const direction=Number(step);
    reorderCue(from,from+(direction>0?2:-1),control?.closest(".timeline")?direction:0);
  },
  removeCue:({index})=>{ if (confirm("Retirer cette séquence du conducteur ?")) editCurrent((item)=>item.cues.splice(+index,1)); },
  duplicate:()=>editCurrent((item,next)=>{
    const copy=structuredClone(item);
    copy.id=uid();
    copy.title=item.title+" (copie)";
    copy.release=[];
    copy.stage="Préparation";
    next.episodes.push(copy);
    next.active=copy.id;
  }),
  delete:()=>{
    if (confirm("Supprimer cette émission et son conducteur ?")) editCurrent((item,next)=>{
      next.episodes=next.episodes.filter((entry)=>entry.id!==item.id);
      next.active=next.episodes[0]?.id || "";
    });
  },
  print:()=>print(), csv:()=>exportCsv(episode()),
  previous:()=>{resetRun(episode(),run.index-1);render();},
  next:()=>{resetRun(episode(),run.index+1);render();},
  reset:()=>{resetRun(episode());render();},
  clock:()=>{
    if (run.since) {run.elapsed+=Date.now()-run.since;run.since=0;}
    else run.since=Date.now();
    render();
  },
  onair:()=>{
    if (studio.onair) { studio.onair=false; notice("Antenne coupée."); }
    else {
      studio.onair=true;
      if (!studio.graph) notice("À l’antenne, mais l’entrée audio est inactive : personne ne sera entendu. Active l’entrée dans le studio.",true);
      else notice("À l’antenne.");
    }
    render(); ptRefresh();
  },
  openPrompter:()=>openPrompter(), openPrompter2:()=>openPrompter(true), closePrompter:()=>closePrompter(),
  ptToggle:()=>ptToggle(), ptPrev:()=>ptGo(run.index-1), ptNext:()=>ptGo(run.index+1),
  ptClock:()=>{ actions.clock(); ptRefresh(); },
  ptMirror:()=>{ pt.mirror=!pt.mirror; ptSave(); ptRefresh(); },
  play:({slot,bank:from})=>play(+slot,from===undefined?undefined:+from), bank:({dir})=>setBank(bank+Number(dir)), bankTo:({to})=>setBank(Number(to)), copyPreset:({slot})=>copyPreset(+slot), stopSound:()=>{stopSound();notice("Lecture arrêtée.");}, editPad:({slot})=>editPad(+slot),
  clearPad:({slot})=>{
    if (!confirm(`Libérer le bouton F${+slot+1} ?`)) return;
    const next=structuredClone(data);
    const custom=next.pads[slot].custom;
    next.pads[slot]={label:"",source:"",license:""};
    if (persist(next)) {
      if (audioSlot===`0:${slot}`) stopSound();
      if (custom) soundStore("readwrite",store=>store.delete(custom)).catch(()=>{});
    }
  },
  starter:()=>loadStarter(true),
  tab:({tab})=>{ location.hash = tab==="seances" ? "formation" : tab; },
  record, connectAudio,
  stopRecord:()=>{ if (recorder?.state==="recording") recorder.stop(); },
  deleteTake:({id})=>{
    const index=takes.findIndex(take=>take.id===id);
    if (index<0) return;
    const take=takes[index];
    if (!take.saved && !confirm(`La prise ${take.number} n’a pas été téléchargée. La supprimer définitivement ?`)) return;
    URL.revokeObjectURL(take.url);
    takes.splice(index,1);
    notice(`Prise ${take.number} supprimée.`);
    render();
  },
  downloadAll:()=>{
    const pending=takes.filter(take=>!take.saved);
    (pending.length?pending:takes).forEach((take,index)=>setTimeout(()=>{
      const link=document.createElement("a");
      link.href=take.url; link.download=take.name; link.click();
      take.saved=true;
      if (index===(pending.length?pending:takes).length-1) setTimeout(render,100);
    },index*400));
    notice("Téléchargement des prises lancé. Le navigateur peut demander d’autoriser plusieurs téléchargements.");
  }
};
function reorderCue(from,boundary,focusDirection=0) {
  const item=episode();
  const length=item?.cues.length || 0;
  if (!Number.isInteger(from) || !Number.isInteger(boundary) || from<0 || from>=length || boundary<0 || boundary>length) return;
  const to=boundary>from?boundary-1:boundary;
  if (from===to) return;
  const scrollLeft=$(".timeline-track")?.scrollLeft || 0;
  const next=structuredClone(data);
  const target=next.episodes.find((entry)=>entry.id===item.id);
  const [cue]=target.cues.splice(from,1);
  target.cues.splice(to,0,cue);
  if (!persist(next)) return;
  if (run.id===item.id) resetRun(target);
  const track=$(".timeline-track");
  if (track) track.scrollLeft=scrollLeft;
  if (focusDirection) {
    const block=track?.querySelector(`[data-cue-index="${to}"]`);
    const control=block?.querySelector(`[data-step="${focusDirection}"]:not(:disabled)`) || block?.querySelector(".timeline-title");
    control?.focus();
  }
  notice(`${cue.title} · position ${to+1} sur ${length}.`);
}

let draggedCue;
function timelineTarget(event) {
  const track=event.target.closest(".timeline-track");
  if (!track || !draggedCue || draggedCue.episodeId!==episode()?.id) return;
  const block=event.target.closest("[data-cue-index]");
  if (!block) {
    const first=[...track.children].find((entry)=>event.clientX<entry.getBoundingClientRect().left);
    return first ? {track,block:first,boundary:Number(first.dataset.cueIndex),side:"before"} : {track,block:track.lastElementChild,boundary:episode().cues.length,side:"after"};
  }
  const rect=block.getBoundingClientRect();
  const before=event.clientX<rect.left+rect.width/2;
  return {track,block,boundary:Number(block.dataset.cueIndex)+(before?0:1),side:before?"before":"after"};
}
function clearTimelineIndicator() {
  const previous=$(".timeline-block[data-drop]");
  if (previous) delete previous.dataset.drop;
}
document.addEventListener("dragstart",(event)=>{
  const block=event.target.closest(".timeline-block");
  if (!block || !event.dataTransfer) return;
  draggedCue={index:Number(block.dataset.cueIndex),episodeId:episode().id};
  event.dataTransfer.effectAllowed="move";
  event.dataTransfer.setData("text/plain",block.querySelector(".timeline-title").textContent);
  block.classList.add("is-dragging");
});
document.addEventListener("dragover",(event)=>{
  const target=timelineTarget(event);
  if (!target) return;
  event.preventDefault();
  event.dataTransfer.dropEffect="move";
  const rect=target.track.getBoundingClientRect();
  if (event.clientX>rect.right-36) target.track.scrollLeft+=22;
  else if (event.clientX<rect.left+36) target.track.scrollLeft-=22;
  clearTimelineIndicator();
  if (target.block) target.block.dataset.drop=target.side;
});
document.addEventListener("dragleave",(event)=>{
  const track=event.target.closest(".timeline-track");
  if (track && !track.contains(event.relatedTarget)) clearTimelineIndicator();
});
document.addEventListener("drop",(event)=>{
  const target=timelineTarget(event);
  if (!target) return;
  event.preventDefault();
  const {index}=draggedCue;
  draggedCue=undefined;
  clearTimelineIndicator();
  target.track.querySelector(".is-dragging")?.classList.remove("is-dragging");
  reorderCue(index,target.boundary);
});
document.addEventListener("dragend",()=>{
  draggedCue=undefined;
  clearTimelineIndicator();
  $(".timeline-block.is-dragging")?.classList.remove("is-dragging");
});

document.addEventListener("click",(event)=>{
  const control=event.target.closest("button[data-action]");
  if (control && Object.hasOwn(actions,control.dataset.action)) actions[control.dataset.action](control.dataset,control);
});
document.addEventListener("change",({target})=>{
  if (target.id==="episode-select") persist({...data,active:target.value});
  if (target.id==="studio-mode" && !recorder) {
    disconnectAudio();
    studio.mode=target.value;
    render();
  }
  if (target.id==="studio-device" && !recorder) {
    const reconnect=Boolean(studio.graph);
    disconnectAudio();
    studio.device=target.value;
    if (reconnect) connectAudio();
  }
  if (target.id==="studio-format" && !recorder) {
    studio.format=target.value==="webm"?"webm":"mp3";
    try { localStorage.setItem(`${key}-format`,studio.format); } catch { /* choix non conservé */ }
  }
  if (target.id==="studio-monitor") { studio.monitor=["off","jingles","mix"].includes(target.value)?target.value:"off"; saveMonitor(); applyMonitor(); }
  if (target.id==="studio-monitor-level") { studio.monitorLevel=Math.min(100,Math.max(0,+target.value)); saveMonitor(); applyMonitor(); }
  if (target.id==="studio-sink") { studio.sink=target.value; saveMonitor(); applyMonitor(); }
  if (target.id==="run-mode") {run.mode=target.value;render();}
  if (target.id==="fiche-category") {
    view.querySelectorAll(".fiche-group").forEach(group=>{
      group.hidden=target.value!=="" && group.dataset.category!==target.value;
    });
  }
  const group=target.dataset.check;
  if (!group) return;
  const next=structuredClone(data);
  const lesson=group.startsWith("lesson-");
  const index=lesson?+group.slice(7):+target.value;
  const selected=lesson?next.progress:group==="studio"?next.studio:next.episodes.find(item=>item.id===next.active).release;
  if (target.checked) selected.push(index);
  else selected.splice(selected.indexOf(index),1);
  if (!persist(next,group==="release")) target.checked=!target.checked;
  else if (group==="studio") target.closest("details").querySelector("summary").textContent =
    `Vérifications du studio · ${data.studio.length} / ${studioChecks.length}`;
});
document.addEventListener("input",({target})=>{
  if (target.id==="studio-input-level" || target.id==="studio-jingle-level") {
    const isInput=target.id==="studio-input-level";
    const value=Number(target.value);
    studio[isInput?"inputLevel":"jingleLevel"]=value;
    if (studio.graph) studio.graph[isInput?"input":"jingles"].gain.value=value/100;
    return;
  }
  if (target.id!=="resource-search") return;
  const fold=(text)=>text.normalize("NFD").replace(/\p{Diacritic}/gu,"").toLowerCase();
  const search=fold(target.value.trim());
  let matches=0;
  view.querySelectorAll(".resource-group").forEach(group=>{
    let count=0;
    group.querySelectorAll(".resource").forEach(item=>{
      item.hidden=!fold(item.textContent).includes(search);
      if (!item.hidden) count++;
    });
    group.hidden=!count;
    matches+=count;
  });
  $("#no-results").hidden=!!matches;
});
window.addEventListener("hashchange",()=>{
  if (route()!=="regie" && !recorder && !studio.onair) disconnectAudio();
  render();
  if (location.hash!=="#main") $("#main").focus({preventScroll:true});
});
document.addEventListener("click",(event)=>{
  const link=event.target.closest("a[data-take-download]");
  const take=link && takes.find(item=>item.id===link.dataset.takeDownload);
  if (take && !take.saved) { take.saved=true; setTimeout(render,100); }
});
window.addEventListener("beforeunload",(event)=>{
  if (recorder || studio.onair || takes.some(take=>!take.saved)) {event.preventDefault();event.returnValue="";}
});
function rescueKeys() {
  const keys = [];
  try {
    for (let index = 0; index < localStorage.length; index++) {
      const name = localStorage.key(index);
      if (name && name.startsWith(`${key}.illisible-`)) keys.push(name);
    }
  } catch { /* stockage indisponible */ }
  return keys.sort();
}
function refreshRescue() {
  const control = $("#rescue");
  if (control) control.hidden = !(unreadable || rescueKeys().length);
}
function brand() {
  const place = [settings.etablissement, settings.lieu].filter(Boolean).join(" · ");
  const small = $("#brand-place");
  if (small) small.textContent = place;
  const version = $("#app-version");
  if (version) version.textContent = `Version ${APP.version} · ${APP.date}`;
}
try {
  const saved=localStorage.getItem(key);
  if (saved) data=validateBackup(JSON.parse(saved));
} catch {
  unreadable = true;
  try {
    const raw = localStorage.getItem(key);
    if (raw) localStorage.setItem(`${key}.illisible-${Date.now()}`, raw);
  } catch { /* copie impossible : espace insuffisant */ }
  notice("Les données locales sont illisibles. Une copie de secours est conservée avant tout nouvel enregistrement : télécharge-la avec « Récupérer les données illisibles » avant de continuer.",true);
}
$("#rescue").onclick = () => {
  const keys = rescueKeys();
  let raw = "";
  try { raw = keys.length ? localStorage.getItem(keys[keys.length-1]) : localStorage.getItem(key); } catch { /* ignoré */ }
  if (!raw) { notice("Aucune donnée à récupérer.",true); return; }
  download(`Donnees_illisibles_Webradio_${stamp()}.json`,raw,"application/json");
  notice("Copie des données illisibles téléchargée.");
};
$("#settings").onclick = () => editSettings();
refreshRescue();
brand();
render();
loadStarter();
