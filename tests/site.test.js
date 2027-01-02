// Essaie le site dans un dossier temporaire, avec les modèles comme contenu.
// Lancer :  npm test     (vos propres fichiers ne sont ni lus ni modifiés)
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { cpSync, mkdtempSync, mkdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { promisify } from "node:util";
import { CHAMPS } from "../theme/controles.js";

const executer = promisify(execFile);

function preparer(t) {
  const dossier = mkdtempSync(join(tmpdir(), "site-"));
  t.after(() => rmSync(dossier, { recursive: true, force: true }));
  for (const f of ["theme", "modeles", "reglages", "eleventy.config.js", ".eleventyignore", "package.json"]) cpSync(f, join(dossier, f), { recursive: true });
  symlinkSync(join(process.cwd(), "node_modules"), join(dossier, "node_modules"));
  const ecrire = (chemin, texte) => writeFileSync(join(dossier, chemin), texte);
  const copier = (modele, vers) => cpSync(join(dossier, "modeles", modele), join(dossier, "contenu", vers));
  for (const d of [...Object.keys(CHAMPS), "fichiers"]) {
    mkdirSync(join(dossier, "contenu", d), { recursive: true });
    if (CHAMPS[d]) cpSync(`contenu/${d}/${d}.json`, join(dossier, `contenu/${d}/${d}.json`));
  }
  // Réglages propres aux tests : changer les vôtres ne les fait pas échouer
  ecrire("reglages/niveaux.yaml", '- { groupe: "Lycée", niveaux: ["Première", "Terminale"] }');
  ecrire("reglages/themes.yaml", '["Analyse", "Algèbre"]');
  ecrire("reglages/encadres.yaml", '[{ nom: "Définition" }, { nom: "Exercice", numerote: true }]');
  ecrire("reglages/site.yaml", 'nom: "Test"\nmenu: [{ titre: "CV", lien: "/cv/" }]\nliens: []');
  ecrire("contenu/accueil.md", "---\nlayout: accueil.njk\npermalink: /\n---\n");
  copier("cv.md", "cv.md");
  copier("cours.md", "cours/essai.md");
  copier("exercice.md", "exercices/essai.md");
  copier("corrige.md", "corriges/essai.md");
  copier("projet.md", "projets/essai.md");
  copier("page.md", "pages/essai.md");
  const env = { ...process.env, GITHUB_STEP_SUMMARY: "" };
  return {
    ecrire,
    construire: (prefixe = "") => executer("npx", ["eleventy"], { cwd: dossier, env: { ...env, PREFIXE: prefixe } }),
    page: (adresse) => readFileSync(join(dossier, "_site", adresse, "index.html"), "utf8"),
  };
}

const COURS = (entete, texte = "") => `---\ntitre: "T"\nniveau: "Terminale"\ntheme: "Analyse"\n${entete}\n---\n${texte}\n`;

test("les modèles donnent un site complet, avec des liens entre les pages", async (t) => {
  const site = preparer(t);
  await site.construire("/MonSite");
  assert.match(site.page("cours/essai"), /\/MonSite\/exercices\/essai\//);
  assert.match(site.page("exercices/essai"), /Voir le corrigé/);
  assert.match(site.page("exercices/essai/corrige"), /Exercice 1/);
  assert.match(site.page("niveaux/terminale"), /\/MonSite\/cours\/essai\//);
  assert.match(site.page("themes/analyse"), /\/MonSite\/cours\/essai\//);
  assert.match(site.page("notions/notion-1"), /\/MonSite\/exercices\/essai\//);
  assert.match(site.page("recherche"), /data-niveau="terminale /);
  for (const p of ["", "cv", "projets/essai", "essai"]) assert.match(site.page(p), /<h1>/);
});

test("un brouillon n'est pas publié, même incomplet, ni son corrigé", async (t) => {
  const site = preparer(t);
  site.ecrire("contenu/exercices/essai.md", "---\nbrouillon: true\n---\n");
  await site.construire();
  assert.throws(() => site.page("exercices/essai"));
  assert.throws(() => site.page("exercices/essai/corrige"));
});

const erreurs = {
  "niveau inconnu": ["cours/a.md", '---\ntitre: "T"\nniveau: "Treminale"\ntheme: "Analyse"\n---\n', /« Treminale » inconnu/],
  "ligne inconnue": ["cours/a.md", COURS("chapitres: x"), /« chapitres » inconnue/],
  "deux-points sans guillemets": ["cours/a.md", "---\ntitre: A : B\n---\n", /cours\/a\.md : ligne 2 .*erreur de saisie/],
  "en-tête absent": ["cours/a.md", "Bonjour", /en-tête est introuvable/],
  "extension oubliée": ["cours/a", "x", /doit se terminer par \.md/],
  "date impossible": ["cours/a.md", COURS("date: 31/01/2027"), /année-mois-jour/],
  "PDF absent": ["cours/a.md", COURS("pdf: a.pdf"), /« a\.pdf » est introuvable/],
  "corrigé sans exercice": ["corriges/a.md", "---\n---\n", /aucun exercice ne porte ce nom/],
  "encadré inconnu": ["cours/a.md", COURS("", "::: truc\nx\n:::"), /encadré « truc » inconnu/],
  "encadré non refermé": ["cours/a.md", COURS("", "::: definition\nx"), /n'est pas refermé/],
  "formule incorrecte": ["cours/a.md", COURS("", "$\\frac{a$"), /formule incorrecte/],
  "commande LaTeX inconnue": ["cours/a.md", COURS("", "$\\inconnue$"), /commande LaTeX inconnue : \\inconnue/],
  "lien cassé": ["cours/a.md", COURS("", "[x](/cours/nulle-part/)"), /introuvable : \/cours\/nulle-part\//],
};
test("chaque erreur courante bloque la publication et s'explique", { concurrency: 4 }, async (t) => {
  await Promise.all(
    Object.entries(erreurs).map(([nom, [fichier, texte, attendu]]) =>
      t.test(nom, async (t) => {
        const site = preparer(t);
        site.ecrire(`contenu/${fichier}`, texte);
        await assert.rejects(site.construire("/MonSite"), (e) => {
          assert.match(e.stderr + e.stdout, attendu);
          return true;
        });
      }),
    ),
  );
});

test("les modèles et le mode d'emploi présentent tous les champs", () => {
  const modeles = { cours: "cours", exercices: "exercice", corriges: "corrige", projets: "projet", pages: "page" };
  const guide = readFileSync("MODE-D-EMPLOI.md", "utf8");
  for (const [dossier, { permis }] of Object.entries(CHAMPS)) {
    const modele = readFileSync(`modeles/${modeles[dossier]}.md`, "utf8");
    for (const champ of permis) {
      assert.match(modele, new RegExp(`^${champ}:`, "m"), `« ${champ} » manque dans modeles/${modeles[dossier]}.md`);
      assert.ok(guide.includes(`| \`${champ}\``), `« ${champ} » manque dans MODE-D-EMPLOI.md`);
    }
  }
});

test("les deux blocs de couleurs sombres sont identiques", () => {
  const css = readFileSync("theme/styles/site.css", "utf8");
  const bloc = (debut) => css.split(debut)[1].split("}")[0].match(/--[\w-]+: *#\w+/g);
  assert.deepEqual(bloc('[data-apparence="sombre"] {'), bloc(':not([data-apparence="clair"]) {'));
});
