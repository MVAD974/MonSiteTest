// Transforme le texte des cours (Markdown + LaTeX) en HTML.
import { readFileSync } from "node:fs";
import { load as lireYaml } from "js-yaml";
import MarkdownIt from "markdown-it";
import ancres from "markdown-it-anchor";
import conteneur from "markdown-it-container";
import { katex } from "@mdit/plugin-katex";
import { slug } from "./catalogue.js";

const reglage = (nom) => lireYaml(readFileSync(new URL(`../reglages/${nom}.yaml`, import.meta.url), "utf8"));

export function creerMarkdown() {
  const md = new MarkdownIt({ html: true, linkify: true, typographer: true, quotes: ["«\u00a0", "\u00a0»", "“", "”"] });

  md.use(ancres, { slugify: slug, tabIndex: false });
  md.use(katex, {
    delimiters: "all",
    output: "htmlAndMathml", // MathML : formules lisibles par les lecteurs d'écran
    macros: reglage("raccourcis") ?? {},
    throwOnError: false,
    logger: () => "ignore",
  });

  // Encadrés :  ::: definition Titre facultatif
  const encadres = new Map((reglage("encadres") ?? []).map((e) => [slug(e.nom), e]));
  const lire = (info) => {
    const [, type, titre] = info.trim().match(/^(\S+)\s*(.*)$/) ?? [];
    return { cle: slug(type), titre };
  };
  md.use(conteneur, "encadre", {
    validate: (info) => encadres.has(lire(info).cle),
    render(jetons, i, _options, env) {
      if (jetons[i].nesting === -1) return "</div></section>\n";
      const { cle, titre } = lire(jetons[i].info);
      const { nom, numerote } = encadres.get(cle);
      // Le numéro dépend de la position dans la page, pas de l'ordre des rendus.
      const rang = jetons.slice(0, i + 1).filter((j) => j.type === "container_encadre_open" && lire(j.info).cle === cle).length;
      const entete = md.utils.escapeHtml(nom) + (numerote ? ` ${rang}` : "");
      const suite = titre ? `<p class="encadre-titre">${md.renderInline(titre, env)}</p>` : "";
      return `<section class="encadre encadre-${cle}"><p class="encadre-nom">${entete}</p><div class="encadre-texte">${suite}\n`;
    },
  });

  // Tableaux larges : défilement horizontal au clavier comme à la souris
  md.renderer.rules.table_open = () => '<div class="defile" tabindex="0" role="region" aria-label="Tableau"><table>\n';
  md.renderer.rules.table_close = () => "</table></div>\n";
  return md;
}
