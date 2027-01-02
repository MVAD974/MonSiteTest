// Vérifie le contenu et explique, en français, ce qu'il faut corriger.
import { appendFileSync, existsSync, readdirSync, readFileSync } from "node:fs";
import { basename, join } from "node:path";
import { load as lireYaml } from "js-yaml";
import { slug, versListe } from "./catalogue.js";

// Lignes permises en haut des fichiers de chaque dossier, et lignes obligatoires.
// Pour créer un nouveau champ, l'ajouter ici (voir DEVELOPPEMENT.md).
const FICHE = ["titre", "niveau", "theme", "chapitre", "notions", "ordre", "resume", "date", "pdf", "brouillon"];
export const CHAMPS = {
  cours: { permis: FICHE, obligatoires: ["titre", "niveau", "theme"] },
  exercices: { permis: FICHE, obligatoires: ["titre", "niveau", "theme"] },
  corriges: { permis: ["pdf", "brouillon"], obligatoires: [] },
  projets: { permis: ["titre", "periode", "ordre", "resume", "lien", "pdf", "brouillon"], obligatoires: ["titre"] },
  pages: { permis: ["titre", "resume", "pdf", "brouillon"], obligatoires: ["titre"] },
};

const vide = (v) => v == null || v === "";

export function lireReglage(nom) {
  const fichier = `reglages/${nom}.yaml`;
  try {
    return lireYaml(readFileSync(fichier, "utf8"));
  } catch (e) {
    throw new Error(`\n\nÀ CORRIGER AVANT PUBLICATION\n  • ${fichier} : ${expliquerYaml(e, 0)}\n`);
  }
}

function expliquerYaml(erreur, decalage) {
  const ligne = erreur.mark ? `ligne ${erreur.mark.line + 1 + decalage} ou juste au-dessus : ` : "";
  return `${ligne}erreur de saisie. Vérifier les guillemets "…", les crochets et l'espace après les deux-points.`;
}

// Sépare l'en-tête (entre les deux lignes ---) du texte.
function lire(chemin) {
  const brut = readFileSync(chemin, "utf8").replace(/^\uFEFF/, "").replace(/\r\n/g, "\n");
  const morceaux = brut.match(/^---[ \t]*\n(?:([\s\S]*?)\n)??---[ \t]*(?:\n|$)([\s\S]*)$/);
  if (!morceaux) return { erreur: "l'en-tête est introuvable. Le fichier doit commencer par une ligne ---, et l'en-tête finir par une autre ligne ---." };
  try {
    return { entete: lireYaml(morceaux[1] || "{}") ?? {}, texte: morceaux[2] };
  } catch (e) {
    return { erreur: expliquerYaml(e, 1) };
  }
}

// Un corrigé suit le sort de son exercice : si l'énoncé est un brouillon, il l'est aussi.
export function estBrouillon(chemin) {
  if (lire(chemin).entete?.brouillon === true) return true;
  if (!chemin.replace("./", "").startsWith("contenu/corriges/")) return false;
  const enonce = fichiers("exercices").find((f) => nomDe(f) === nomDe(chemin));
  return Boolean(enonce) && lire(enonce).entete?.brouillon === true;
}

const nomDe = (chemin) => slug(basename(chemin, ".md"));
const fichiers = (dossier) =>
  existsSync(`contenu/${dossier}`)
    ? readdirSync(`contenu/${dossier}`, { recursive: true, withFileTypes: true })
        .filter((f) => f.isFile() && !f.name.startsWith(".") && !f.name.endsWith(".json"))
        .map((f) => join(f.parentPath, f.name))
    : [];

// --- Avant la construction : les fichiers sont-ils bien remplis ? ---
export function controlerSources() {
  const erreurs = [];
  const nomsNiveaux = (lireReglage("niveaux") ?? []).flatMap((g) => g.niveaux);
  const nomsThemes = lireReglage("themes") ?? [];
  const encadres = (lireReglage("encadres") ?? []).map((e) => slug(e.nom));
  lireReglage("site");

  for (const [dossier, { permis, obligatoires }] of Object.entries(CHAMPS)) {
    const vus = new Map();
    for (const fichier of fichiers(dossier)) {
      const signaler = (message) => erreurs.push({ fichier, message });
      if (!fichier.endsWith(".md")) {
        signaler("le nom du fichier doit se terminer par .md (les PDF et images vont dans contenu/fichiers/).");
        continue;
      }
      const { entete, texte, erreur } = lire(fichier);
      if (erreur) {
        signaler(erreur);
        continue;
      }
      if (vus.has(nomDe(fichier))) signaler(`même nom que ${vus.get(nomDe(fichier))}. Renommer l'un des deux.`);
      vus.set(nomDe(fichier), fichier);
      if (estBrouillon(fichier)) continue;

      for (const champ of obligatoires) if (vide(entete[champ])) signaler(`la ligne « ${champ} » est vide ou absente.`);
      for (const champ of Object.keys(entete)) {
        if (!permis.includes(champ)) signaler(`ligne « ${champ} » inconnue. Lignes possibles : ${permis.join(", ")}.`);
      }
      for (const [champ, choix, source] of [["niveau", nomsNiveaux, "niveaux"], ["theme", nomsThemes, "themes"]]) {
        for (const v of versListe(entete[champ])) {
          if (permis.includes(champ) && !choix.some((c) => slug(c) === slug(v)))
            signaler(`${champ} « ${v} » inconnu. Choix possibles : ${choix.join(", ")} (liste dans reglages/${source}.yaml).`);
        }
      }
      for (const n of versListe(entete.notions)) if (!slug(n)) signaler(`notion « ${n} » : il faut au moins une lettre ou un chiffre.`);
      if (!vide(entete.ordre) && typeof entete.ordre !== "number") signaler("« ordre » doit être un nombre, sans guillemets.");
      if (!vide(entete.brouillon) && typeof entete.brouillon !== "boolean") signaler("« brouillon » doit valoir true ou false, sans guillemets.");
      if (!vide(entete.date) && !dateValide(entete.date)) signaler("« date » doit s'écrire année-mois-jour, par exemple 2027-01-31.");
      controlerPdf(entete, signaler);
      controlerEncadres(texte, encadres, signaler);
      if (dossier === "corriges" && !fichiers("exercices").some((f) => nomDe(f) === nomDe(fichier)))
        signaler(`aucun exercice ne porte ce nom. Attendu : contenu/exercices/${basename(fichier)}`);
    }
  }

  for (const fichier of ["contenu/accueil.md", "contenu/cv.md"].filter((f) => existsSync(f))) {
    const signaler = (message) => erreurs.push({ fichier, message });
    const { entete, texte, erreur } = lire(fichier);
    if (erreur) {
      signaler(erreur);
      continue;
    }
    for (const champ of ["layout", "permalink"]) if (vide(entete[champ])) signaler(`la ligne « ${champ} » a disparu : elle est indispensable à cette page.`);
    controlerPdf(entete, signaler);
    controlerEncadres(texte, encadres, signaler);
  }
  return erreurs;
}

function dateValide(valeur) {
  const texte = valeur instanceof Date ? valeur.toISOString().slice(0, 10) : String(valeur);
  const date = new Date(texte);
  return /^\d{4}-\d{2}-\d{2}$/.test(texte) && !Number.isNaN(date.getTime()) && date.toISOString().startsWith(texte);
}

function controlerPdf({ pdf }, signaler) {
  if (!vide(pdf) && !existsSync(`contenu/fichiers/${pdf}`))
    signaler(`le PDF « ${pdf} » est introuvable dans contenu/fichiers/ (majuscules et accents comptent).`);
}

function controlerEncadres(texte, encadres, signaler) {
  let ouverts = 0;
  for (const ligne of texte.replace(/^(```|~~~)[\s\S]*?^\1/gm, "").split("\n")) {
    const [, suite] = ligne.match(/^ {0,3}:{3,}(.*)$/) ?? [];
    if (suite === undefined) continue;
    const nom = suite.trim().split(/\s+/)[0];
    if (!nom) ouverts--;
    else {
      ouverts++;
      if (!encadres.includes(slug(nom))) signaler(`encadré « ${nom} » inconnu. Choix possibles : ${encadres.join(", ")}.`);
    }
  }
  if (ouverts > 0) signaler("un encadré n'est pas refermé : il manque une ligne ::: à la fin.");
  if (ouverts < 0) signaler("il y a une ligne ::: en trop, sans encadré ouvert.");
}

// --- Après la construction : formules lisibles et liens internes valides ? ---
export function controlerPages(resultats, sortie, prefixe = "") {
  const erreurs = [];
  const base = (prefixe || "").replace(/\/$/, "");
  const existe = (adresse) => {
    let chemin;
    try {
      chemin = decodeURIComponent(adresse.replace(/[?#].*$/, ""));
    } catch {
      return false;
    }
    if (base && chemin.startsWith(`${base}/`)) chemin = chemin.slice(base.length);
    if (chemin.startsWith("/fichiers/")) return existsSync(join("contenu", chemin));
    return existsSync(join(sortie, chemin, chemin.endsWith("/") ? "index.html" : ""));
  };
  for (const { inputPath, content, url } of resultats) {
    if (typeof content !== "string" || !url) continue;
    const fichier = inputPath.replace("./", "");
    const html = content.replace(/<(script|pre|code)\b[\s\S]*?<\/\1>/g, "");
    // KaTeX écrit en rouge ce qu'il ne comprend pas
    for (const [, formule] of html.matchAll(/<span class="katex-error"[^>]*>([\s\S]*?)<\/span>/g))
      erreurs.push({ fichier, message: `formule incorrecte : ${clair(formule)}` });
    for (const [, commande] of html.matchAll(/<mstyle mathcolor="#cc0000"><mtext>([\s\S]*?)<\/mtext>/g))
      erreurs.push({ fichier, message: `commande LaTeX inconnue : ${clair(commande)} (raccourcis à créer dans reglages/raccourcis.yaml).` });
    for (const [, adresse] of html.matchAll(/\s(?:href|src)="(\/(?!\/)[^"]*)"/g)) {
      const lisible = clair(adresse);
      if (!existe(lisible)) erreurs.push({ fichier: origine(lisible, base, fichier), message: `lien vers une page ou un fichier introuvable : ${lisible.slice(base && lisible.startsWith(base) ? base.length : 0)}` });
    }
  }
  return erreurs;
}

// Un lien du menu se trouve sur toutes les pages : on désigne le fichier où il est écrit.
function origine(adresse, base, fichier) {
  const { menu, liens } = lireReglage("site");
  const lien = base && adresse.startsWith(base) ? adresse.slice(base.length) : adresse;
  return [...(menu ?? []), ...(liens ?? [])].some((l) => l.lien === lien) ? "reglages/site.yaml" : fichier;
}

const clair = (html) =>
  html.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#x27;|&#39;/g, "'").replace(/&amp;/g, "&");

// Affiche les erreurs ; sur GitHub, elles apparaissent aussi en haut de la page de l'onglet Actions.
export function annoncer(erreurs, mode) {
  const uniques = [...new Map(erreurs.map((e) => [e.fichier + e.message, e])).values()];
  if (!uniques.length) return;
  const liste = uniques.map((e) => `  • ${e.fichier} : ${e.message}`).join("\n");
  const texte = `\n\nÀ CORRIGER AVANT PUBLICATION\n${liste}\n`;
  if (mode !== "build") return console.error(texte);
  if (process.env.GITHUB_STEP_SUMMARY) {
    const lignes = uniques.map((e) => `- **${e.fichier}** : ${e.message}`).join("\n");
    appendFileSync(process.env.GITHUB_STEP_SUMMARY, `## À corriger avant publication\n\n${lignes}\n\nL'ancienne version du site reste en ligne en attendant.\n`);
  }
  throw new Error(texte);
}
