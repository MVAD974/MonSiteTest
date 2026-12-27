# Mode d'emploi

**Le principe : un fichier = une page.** Vous ajoutez, modifiez ou supprimez un fichier ; menus, classements, recherche et liens se mettent à jour seuls.

| Dossier | Contenu | Y toucher ? |
|---|---|---|
| `contenu/` | vos cours, exercices, corrigés, projets, CV, PDF | oui, au quotidien |
| `reglages/` | nom du site, menu, niveaux, thèmes, encadrés | de temps en temps |
| `modeles/` | fichiers à recopier pour créer une page | non, à copier |
| `theme/` | apparence et fonctionnement | seulement pour changer le style |

## 1. Mise en ligne (une seule fois)

1. Le dépôt doit être **public** (ou votre compte GitHub payant) : *Settings → General → Change visibility*.
2. *Settings → Pages → Source* : choisir **GitHub Actions**.
3. Le site doit se trouver sur la branche `main`. S'il y était avant l'étape 2 : *Actions → Publier le site → Run workflow*.

L'adresse du site s'affiche dans *Settings → Pages*. Ensuite, chaque modification de `main` republie le site en une ou deux minutes.

**Premiers réglages :** votre nom, votre accroche et vos liens, dans `reglages/site.yaml`.

## 2. Ajouter une page

Sur github.com : ouvrir le dossier, *Add file → Create new file*, coller le modèle, remplir, *Commit changes*.

| Pour ajouter | Copier | Dans |
|---|---|---|
| un cours | `modeles/cours.md` | `contenu/cours/` |
| un exercice ou une fiche | `modeles/exercice.md` | `contenu/exercices/` |
| un corrigé | `modeles/corrige.md` | `contenu/corriges/` |
| un projet | `modeles/projet.md` | `contenu/projets/` |
| une page libre | `modeles/page.md` | `contenu/pages/` |
| le CV | `modeles/cv.md` | remplace `contenu/cv.md` |
| un PDF ou une image | (rien) | `contenu/fichiers/` |

- Le nom du fichier devient l'adresse : `derivation.md` → `/cours/derivation/`. Il doit se terminer par `.md`.
- **Le corrigé porte exactement le même nom que l'exercice.** Le lien entre les deux est automatique.
- Un cours et des exercices sont reliés s'ils ont le même `niveau` et le même `chapitre`.
- Les `notions` sont libres : une nouvelle notion crée sa page.
- Une page libre n'apparaît dans le menu que si vous l'y ajoutez (partie 4).
- Le texte de l'accueil s'écrit dans `contenu/accueil.md`, sous la seconde ligne `---`.

**Modifier** : éditer le fichier. **Retirer** : supprimer le fichier (et son corrigé), ou écrire `brouillon: true` pour le masquer. Sur un dépôt public, un brouillon ou un corrigé reste toutefois lisible sur GitHub.

## 3. Écrire

| Résultat | À écrire |
|---|---|
| Titre, sous-titre | `## Titre`, `### Sous-titre` |
| Gras, italique | `**gras**`, `*italique*` |
| Liste | `- élément` ou `1. élément` |
| Formule dans le texte | `$x^2$` (sans espace contre les `$`) |
| Formule centrée | `$$` avant et après, chacun sur sa ligne |
| Lien | `[texte](/cours/derivation/)` |
| Image | `![description de l'image](/fichiers/figure.png)` |

La description des images sert aux personnes malvoyantes : ne pas l'oublier. Éviter les formules dans la ligne `titre`.

**Encadrés** : `definition`, `propriete`, `theoreme`, `demonstration`, `methode`, `exemple`, `remarque`, `attention`, `exercice` (numéroté automatiquement).

```
::: theoreme Titre facultatif
Texte, formules, listes…
:::
```

**PDF** : déposer le fichier dans `contenu/fichiers/` et écrire `pdf: mon-fichier.pdf` en haut de la page. Si la page n'a pas de texte, le PDF s'y affiche directement.

## 4. Régler le site

| Pour changer | Fichier |
|---|---|
| nom, accroche, menu, liens du pied de page | `reglages/site.yaml` |
| niveaux et leur ordre | `reglages/niveaux.yaml` |
| thèmes et leur ordre | `reglages/themes.yaml` |
| types d'encadrés | `reglages/encadres.yaml` |
| raccourcis LaTeX (`\R`, `\vect`…) | `reglages/raccourcis.yaml` |
| couleurs, polices, largeurs | premier bloc de `theme/styles/site.css` |

Un niveau ou un thème sans contenu s'affiche en gris, sans lien. Si vous en renommez un, corrigez aussi les pages qui l'utilisent : le site vous en donnera la liste.

## 5. En cas de problème

**La modification n'apparaît pas.** Onglet *Actions* : une croix rouge signale une erreur. Cliquer dessus, puis sur « publier » : le message **« À CORRIGER AVANT PUBLICATION »** nomme le fichier et la ligne à revoir. Le message « Having trouble reading front matter » désigne une erreur de saisie dans l'en-tête du fichier indiqué. En attendant, l'ancienne version du site reste en ligne.

**Causes fréquentes**
- Guillemets oubliés autour d'un texte contenant `:` → `titre: "Suites : introduction"`.
- Espace manquant après les deux-points → `ordre: 1`, pas `ordre:1`.
- Formule affichée en rouge → erreur de LaTeX.
- Encadré qui ne s'affiche pas → nom mal écrit, ou `:::` final oublié.

**Annuler une modification** : l'historique complet est conservé dans l'onglet *Commits*.

## 6. Voir le site sur son ordinateur (facultatif)

Installer [Node.js](https://nodejs.org) (version 22 ou plus), puis dans le dossier du site :

```
npm install     # la première fois
npm start       # puis ouvrir http://localhost:8080 (brouillons compris)
```

Le site n'a besoin d'aucune mise à jour régulière : les versions des outils sont figées.
