# Faire évoluer le site

Pour modifier l'apparence ou le fonctionnement. Pour le contenu, [MODE-D-EMPLOI.md](MODE-D-EMPLOI.md) suffit.

## Fonctionnement

À chaque modification de `main`, GitHub lance [Eleventy](https://www.11ty.dev/docs/), qui transforme les fichiers en pages HTML, puis les met en ligne. Pas de base de données ni de serveur à gérer.

`contenu/` + `reglages/` → contrôles → classements → gabarits → `_site/` (le site, jamais modifié à la main)

| Fichier | Rôle |
|---|---|
| `eleventy.config.js` | assemble le tout ; adresses des pages |
| `theme/controles.js` | champs permis, vérifications, messages d'erreur |
| `theme/catalogue.js` | classements par niveau, thème, notion, chapitre |
| `theme/markdown.js` | texte, formules, encadrés |
| `theme/gabarits/` | structure des pages ; `base.njk` est commun à toutes, `macros.njk` regroupe les listes |
| `theme/pages/` | pages automatiques : niveaux, thèmes, notions, recherche, projets, 404 |
| `theme/styles/site.css` | toute l'apparence |
| `theme/scripts/` | recherche et mode sombre ; le site reste utilisable sans |
| `tests/` | essais automatiques, à partir des modèles |
| `.github/workflows/` | `publier.yml` met en ligne, `verifier.yml` teste les propositions |

## Essayer avant de publier

Sur un ordinateur avec [Node.js](https://nodejs.org) 22 ou plus :

```
npm install     # la première fois
npm start       # puis ouvrir http://localhost:8080 (brouillons compris)
npm test        # vérifie que tout fonctionne
```

Sans ordinateur : en enregistrant sur GitHub, choisir *Create a new branch* et ouvrir une pull request. Les tests s'y lancent seuls ; fusionner quand la coche est verte.

**Règle : contenu et réglages directement sur `main`, `theme/` toujours par une pull request.**

## Recettes

**Changer les couleurs** : premier bloc de `site.css`. Les couleurs sombres y figurent deux fois, à garder identiques.

**Ajouter un champ** (exemple : `duree` pour les cours)
1. `theme/controles.js` : ajouter `"duree"` à la liste `FICHE`.
2. `theme/gabarits/fiche.njk` : l'afficher, `{% if duree %}<p>{{ duree }}</p>{% endif %}`.
3. `modeles/cours.md`, `modeles/exercice.md` et la partie 2 du mode d'emploi : le présenter.

**Ajouter un type de contenu** (exemple : `contenu/articles/`)
1. Créer `contenu/articles/articles.json` : `{ "layout": "page.njk" }`. Les pages ont l'adresse `/articles/nom/`.
2. `theme/controles.js` : ajouter `articles` à `CHAMPS`.
3. `eleventy.config.js` : recopier la ligne `addCollection("projets", …)` en remplaçant `projets` par `articles`.
4. Recopier `theme/pages/projets.njk` en `articles.njk` et l'adapter.
5. Créer `modeles/article.md`, l'ajouter à la liste `modeles` de `tests/site.test.js`, puis ajouter la page au menu.

**Ajouter une vérification** : dans `theme/controles.js`, avec un cas dans la liste `erreurs` de `tests/site.test.js`.

**Nom de domaine personnel** : le déclarer dans *Settings → Pages → Custom domain* et chez le vendeur du domaine, puis relancer *Actions → Publier le site*. Rien à changer dans le code.

## Mises à jour

Les versions sont figées dans `package-lock.json` : rien ne change sans vous. Une fois par an, ou si GitHub affiche un avertissement :

```
npm update && npm test
```

Mettre aussi à jour les numéros des lignes `uses:` et `node-version` dans `.github/workflows/`.

## Repartir de zéro

Le dépôt contient tout. Pour réinstaller ailleurs : copier le dépôt (public, ou compte GitHub payant), choisir *Settings → Pages → Source → GitHub Actions*, puis *Actions → Publier le site → Run workflow*. Chez un autre hébergeur : `npm ci && npm run build`, puis envoyer le dossier `_site/`.
