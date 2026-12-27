// Vérifie les fiches (niveau, thème, PDF…) et construit les classements du site.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { basename, join } from "node:path";

export const versListe = (v) =>
  (Array.isArray(v) ? v : v == null || v === "" ? [] : [v]).map((x) => String(x).trim()).filter(Boolean);

export const slug = (texte) =>
  String(texte ?? "")
    .toLowerCase()
    .replace(/œ/g, "oe")
    .replace(/æ/g, "ae")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

// Un corrigé suit le sort de son exercice : si l'énoncé est un brouillon, il l'est aussi.
export function estBrouillon(donnees) {
  if (donnees.brouillon === true) return true;
  if (!donnees.page.inputPath.startsWith("./contenu/corriges/")) return false;
  const enonce = readdirSync("contenu/exercices", { recursive: true }).find(
    (f) => f.endsWith(".md") && slug(basename(f, ".md")) === slug(donnees.page.fileSlug),
  );
  return Boolean(enonce) && /^brouillon:\s*true/m.test(readFileSync(join("contenu/exercices", enonce), "utf8"));
}

const alphabetique = (a, b) => a.localeCompare(b, "fr", { numeric: true });
const rang = (fiche) => (Number.isFinite(fiche.data.ordre) ? fiche.data.ordre : 1e9);

export const trier = (fiches) =>
  [...fiches].sort((a, b) => rang(a) - rang(b) || alphabetique(String(a.data.titre), String(b.data.titre)));

// Regroupe des fiches selon une ou plusieurs étiquettes.
function grouper(fiches, etiquettes) {
  const groupes = new Map();
  for (const fiche of fiches) {
    for (const nom of new Set(etiquettes(fiche))) {
      const cle = slug(nom);
      if (!groupes.has(cle)) groupes.set(cle, { nom, slug: cle, fiches: [] });
      const { fiches: liste } = groupes.get(cle);
      if (!liste.includes(fiche)) liste.push(fiche);
    }
  }
  return groupes;
}

const separer = (groupe) => ({
  ...groupe,
  cours: groupe.fiches.filter((f) => f.data.type === "Cours"),
  exercices: groupe.fiches.filter((f) => f.data.type === "Exercices"),
});

export function organiser(api) {
  const lire = (dossier) => api.getFilteredByGlob(`contenu/${dossier}/**/*.md`);
  const cours = lire("cours");
  const exercices = lire("exercices");
  const corriges = lire("corriges");
  const fiches = trier([...cours, ...exercices]);
  const { niveaux = [], themes = [] } = api.getAll()[0]?.data ?? {};

  for (const f of cours) f.data.type = "Cours";
  for (const f of exercices) f.data.type = "Exercices";

  // « terminale » s'affiche « Terminale », comme dans les réglages
  const officiel = (noms) => (v) => noms.find((n) => slug(n) === slug(v)) ?? v;
  for (const f of fiches) {
    f.data.niveau = versListe(f.data.niveau).map(officiel(niveaux.flatMap((g) => g.niveaux)));
    f.data.theme = versListe(f.data.theme).map(officiel(themes));
  }

  const parNom = new Map(exercices.map((e) => [slug(e.fileSlug), e]));
  verifier({ api, fiches, corriges, parNom, niveaux, themes });
  for (const c of corriges) {
    const exercice = parNom.get(slug(c.fileSlug));
    c.data.exercice = exercice;
    exercice.data.corrige = c;
  }

  // Dans un niveau : chapitres, dans l'ordre de leur première fiche
  const parNiveau = grouper(fiches, (f) => versListe(f.data.niveau));
  const listeNiveaux = niveaux.flatMap(({ groupe, niveaux: noms }) =>
    noms.map((nom) => {
      const n = parNiveau.get(slug(nom));
      if (!n) return { nom, slug: slug(nom), groupe, fiches: [], sections: [] };
      const chapitres = [...grouper(n.fiches, (f) => [f.data.chapitre || "Hors chapitre"]).values()];
      return { ...n, nom, groupe, sections: chapitres.map(separer) };
    }),
  );

  // Dans un thème ou une notion : niveaux, dans l'ordre des réglages
  const sectionsParNiveau = (liste) => {
    const g = grouper(liste, (f) => versListe(f.data.niveau));
    return listeNiveaux.filter((n) => g.has(n.slug)).map((n) => separer({ ...g.get(n.slug), nom: n.nom }));
  };
  const parTheme = grouper(fiches, (f) => versListe(f.data.theme));
  const listeThemes = themes.map((nom) => {
    const t = parTheme.get(slug(nom));
    return t ? { ...t, nom, sections: sectionsParNiveau(t.fiches) } : { nom, slug: slug(nom), fiches: [], sections: [] };
  });
  const listeNotions = [...grouper(fiches, (f) => versListe(f.data.notions)).values()]
    .map((n) => ({ ...n, sections: sectionsParNiveau(n.fiches), lettre: n.slug[0].toUpperCase() }))
    .sort((a, b) => alphabetique(a.nom, b.nom));

  return {
    fiches,
    niveaux: listeNiveaux,
    themes: listeThemes,
    notions: listeNotions,
    recents: fiches.filter((f) => f.data.date).sort((a, b) => b.date - a.date).slice(0, 5),
    // Autres fiches du même chapitre, au même niveau
    voisins(url) {
      const fiche = fiches.find((f) => f.url === url);
      if (!fiche?.data.chapitre) return separer({ fiches: [] });
      const siens = new Set(versListe(fiche.data.niveau).map(slug));
      return separer({
        fiches: fiches.filter(
          (f) =>
            f !== fiche &&
            slug(f.data.chapitre) === slug(fiche.data.chapitre) &&
            versListe(f.data.niveau).some((n) => siens.has(slug(n))),
        ),
      });
    },
  };
}

// Refuse de publier une fiche mal remplie, avec un message qui dit quoi corriger.
function verifier({ api, fiches, corriges, parNom, niveaux, themes }) {
  const erreurs = [];
  const signaler = (f, message) => erreurs.push(`  • ${f.inputPath.replace("./", "")} : ${message}`);
  const nomsNiveaux = niveaux.flatMap((g) => g.niveaux);

  const controler = (f, champ, permis, fichier) => {
    const valeurs = versListe(f.data[champ]);
    if (!valeurs.length) signaler(f, `la ligne « ${champ} » est vide ou absente.`);
    for (const v of valeurs) {
      if (!permis.some((p) => slug(p) === slug(v)))
        signaler(f, `${champ} « ${v} » inconnu. Choix possibles : ${permis.join(", ")} (liste dans reglages/${fichier}).`);
    }
  };
  for (const f of fiches) {
    if (!f.data.titre) signaler(f, "la ligne « titre » est vide ou absente.");
    controler(f, "niveau", nomsNiveaux, "niveaux.yaml");
    controler(f, "theme", themes, "themes.yaml");
    for (const n of versListe(f.data.notions)) if (!slug(n)) signaler(f, `notion « ${n} » : il faut au moins une lettre ou un chiffre.`);
  }
  for (const c of corriges) {
    if (!parNom.has(slug(c.fileSlug)))
      signaler(c, `aucun exercice publié ne porte ce nom. Attendu : contenu/exercices/${c.fileSlug}.md`);
  }
  for (const f of api.getAll()) {
    if (f.data.pdf && !existsSync(`contenu/fichiers/${f.data.pdf}`))
      signaler(f, `le PDF « ${f.data.pdf} » est introuvable dans contenu/fichiers/.`);
  }
  if (erreurs.length) throw new Error(`\n\nÀ CORRIGER AVANT PUBLICATION\n${[...new Set(erreurs)].join("\n")}\n`);
}
