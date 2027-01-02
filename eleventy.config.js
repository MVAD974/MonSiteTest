// Assemblage du site. Pour l'entretien courant, il n'y a rien à modifier ici :
// voir MODE-D-EMPLOI.md. Pour faire évoluer le site : DEVELOPPEMENT.md.
import { HtmlBasePlugin } from "@11ty/eleventy";
import { load as lireYaml } from "js-yaml";
import { annoncer, controlerPages, controlerSources, estBrouillon } from "./theme/controles.js";
import { creerMarkdown } from "./theme/markdown.js";
import { organiser, slug, trier, versListe } from "./theme/catalogue.js";

export default function (config) {
  config.addDataExtension("yaml", (texte) => lireYaml(texte));
  config.addPlugin(HtmlBasePlugin);

  // Contrôles : avant (fichiers bien remplis), puis après (formules et liens des pages).
  // Une erreur bloque la publication ; avec « npm start », elle est seulement affichée.
  config.on("eleventy.before", ({ runMode }) => annoncer(controlerSources(), runMode));
  config.on("eleventy.after", ({ runMode, results, directories }) =>
    annoncer(controlerPages(results, directories.output, process.env.PREFIXE), runMode),
  );

  // Fichiers recopiés tels quels
  config.addPassthroughCopy({
    "contenu/fichiers": "fichiers",
    "theme/styles": "styles",
    "theme/scripts": "scripts",
    "node_modules/katex/dist/katex.min.css": "katex/katex.min.css",
    "node_modules/katex/dist/fonts/*.woff2": "katex/fonts",
    "node_modules/@fontsource/stix-two-text/files/stix-two-text-latin-500-normal.woff2": "polices/stix-500.woff2",
    "node_modules/@fontsource-variable/atkinson-hyperlegible-next/files/atkinson-hyperlegible-next-latin-wght-normal.woff2": "polices/atkinson.woff2",
    "node_modules/@fontsource-variable/atkinson-hyperlegible-next/files/atkinson-hyperlegible-next-latin-wght-italic.woff2": "polices/atkinson-italique.woff2",
  });

  // Textes : Markdown + LaTeX
  const markdown = creerMarkdown();
  config.setLibrary("md", markdown);

  // Les brouillons sont visibles avec « npm start », jamais publiés.
  config.addPreprocessor("brouillons", "md", (donnees) => {
    if (process.env.ELEVENTY_RUN_MODE === "build" && estBrouillon(donnees.page.inputPath)) return false;
  });

  // Adresse des pages, déduite du dossier et du nom de fichier
  config.addGlobalData("eleventyComputed", {
    permalink: (d) => {
      if (d.permalink) return d.permalink;
      const [, dossier] = d.page.inputPath.match(/^\.\/contenu\/([^/]+)\//) ?? [];
      const nom = slug(d.page.fileSlug);
      if (dossier === "corriges") return `/exercices/${nom}/corrige/`;
      if (dossier === "pages") return `/${nom}/`;
      return dossier ? `/${dossier}/${nom}/` : d.permalink;
    },
  });

  // Classements par niveau, thème et notion, recalculés à chaque publication
  config.addCollection("catalogue", (api) => organiser(api));
  for (const cle of ["niveaux", "themes", "notions"]) {
    config.addCollection(cle, (api) => organiser(api)[cle]);
  }
  config.addCollection("projets", (api) => trier(api.getFilteredByGlob("contenu/projets/**/*.md")));

  config.addFilter("slug", slug);
  config.addFilter("liste", versListe);
  config.addFilter("ligne", (texte) => markdown.renderInline(String(texte ?? "")));
  config.addFilter("actif", (lien, url) => (url || "").startsWith(lien));
  config.addFilter("sommaire", (html) =>
    [...(html || "").matchAll(/<h2 id="([^"]+)"[^>]*>([\s\S]*?)<\/h2>/g)].map(([, id, titre]) => ({ id, titre })),
  );

  config.addWatchTarget("theme/*.js");

  return {
    pathPrefix: process.env.PREFIXE || "/",
    markdownTemplateEngine: false, // laisse intactes les accolades du LaTeX
    dir: { input: ".", data: "reglages", includes: "theme/gabarits", output: "_site" },
  };
}
