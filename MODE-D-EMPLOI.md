# Mode d'emploi

**Le principe : un fichier = une page.** Vous ajoutez, modifiez ou supprimez un fichier ; classements, recherche et liens se mettent à jour seuls, en une ou deux minutes.

| Dossier | Ce qu'il contient | Quand y toucher |
|---|---|---|
| `contenu/` | cours, exercices, corrigés, projets, CV, PDF | au quotidien |
| `reglages/` | nom, menu, niveaux, thèmes, encadrés | de temps en temps |
| `modeles/` | fichiers à recopier | jamais, seulement copier |
| `theme/` | apparence et fonctionnement | voir [DEVELOPPEMENT.md](DEVELOPPEMENT.md) |

## 1. Ajouter, modifier, retirer

Sur github.com : ouvrir le modèle et copier son texte, aller dans le dossier voulu, *Add file → Create new file*, coller, remplir, *Commit changes*.

| Pour ajouter | Modèle | Dossier |
|---|---|---|
| un cours | `modeles/cours.md` | `contenu/cours/` |
| un exercice ou une fiche | `modeles/exercice.md` | `contenu/exercices/` |
| un corrigé | `modeles/corrige.md` | `contenu/corriges/` |
| un projet | `modeles/projet.md` | `contenu/projets/` |
| une page libre | `modeles/page.md` | `contenu/pages/`, puis l'ajouter au menu (partie 4) |
| le CV | `modeles/cv.md` | remplace `contenu/cv.md` |
| un PDF, une image | aucun | `contenu/fichiers/` (*Add file → Upload files*) |

- **Nom du fichier** : il finit par `.md` et devient l'adresse. `derivation.md` → `/cours/derivation/`. Le renommer change l'adresse.
- **Corrigé** : il porte exactement le même nom que l'exercice. Le lien est automatique.
- **Cours et exercices** : ils sont reliés s'ils ont le même `niveau` et le même `chapitre`.
- **Accueil** : son texte s'écrit dans `contenu/accueil.md`, sous la seconde ligne `---`.
- **Retirer** : supprimer le fichier et son corrigé. Pour seulement masquer : `brouillon: true`.

Le dépôt est public : brouillons, corrigés et anciennes versions restent lisibles sur GitHub.

## 2. Les lignes en haut d'un fichier

| Ligne | Rôle | Pour |
|---|---|---|
| `titre` | obligatoire ; éviter d'y mettre une formule | tout sauf corrigé |
| `niveau` | obligatoire ; un nom de `reglages/niveaux.yaml`, ou plusieurs : `["Première", "Terminale"]` | cours, exercice |
| `theme` | obligatoire ; un nom de `reglages/themes.yaml`, ou plusieurs | cours, exercice |
| `chapitre` | nom libre, identique d'un fichier à l'autre | cours, exercice |
| `notions` | liste libre ; une nouvelle notion crée sa page. « dérivée » et « dérivées » en font deux | cours, exercice |
| `ordre` | position dans les listes : 1, 2, 3… | cours, exercice, projet |
| `resume` | une phrase affichée dans les listes | tout sauf corrigé |
| `date` | `2027-01-31` ; fait apparaître la page dans « Derniers ajouts » | cours, exercice |
| `periode` | texte libre : `"2024 – 2026"` | projet |
| `lien` | adresse web du projet | projet |
| `pdf` | nom d'un fichier de `contenu/fichiers/` ; affiché en entier si la page n'a pas de texte | tout |
| `brouillon` | `true` pour ne pas publier | tout |

Mettre les textes entre guillemets, et toujours une espace après les deux-points.

## 3. Écrire le texte

| Résultat | À écrire |
|---|---|
| Titre, sous-titre | `## Titre`, `### Sous-titre` |
| Gras, italique | `**gras**`, `*italique*` |
| Liste | `- élément` ou `1. élément` |
| Formule dans le texte | `$x^2$` (sans espace contre les `$`) |
| Formule centrée | `$$` avant et après, chacun sur sa ligne |
| Lien | `[texte](/cours/derivation/)` |
| Image | `![description pour les malvoyants](/fichiers/figure.png)` |

**Encadrés** : `definition`, `propriete`, `theoreme`, `demonstration`, `methode`, `exemple`, `remarque`, `attention`, `exercice` (numéroté automatiquement).

```
::: theoreme Titre facultatif
Texte, formules, listes…
:::
```

## 4. Régler le site

| Pour changer | Fichier |
|---|---|
| nom, accroche, menu, liens du pied de page | `reglages/site.yaml` |
| niveaux, thèmes et leur ordre | `reglages/niveaux.yaml`, `reglages/themes.yaml` |
| types d'encadrés | `reglages/encadres.yaml` |
| raccourcis LaTeX (`\R`, `\vect`…) | `reglages/raccourcis.yaml` |
| couleurs et largeurs | premier bloc de `theme/styles/site.css` |

Un niveau ou un thème sans contenu s'affiche en gris. Si vous en renommez un, le site vous indiquera les fichiers à corriger.

## 5. En cas de problème

**Une erreur ne peut pas casser le site** : la publication s'arrête et l'ancienne version reste en ligne.

1. Onglet *Actions* : toucher la ligne marquée d'une croix rouge.
2. Lire **« À corriger avant publication »** en bas de la page : chaque ligne nomme le fichier et la correction à faire.
3. Corriger le fichier, *Commit changes* : la publication repart seule.

Sont vérifiés : lignes de l'en-tête, niveaux, thèmes, dates, PDF, encadrés, formules, liens internes, corrigés.

- **Coche verte, mais rien ne change à l'écran** : recharger la page.
- **Croix rouge sans explication** : *Re-run jobs*, c'est souvent une panne passagère de GitHub.
- **Revenir en arrière** : ouvrir le fichier, *History*, choisir une ancienne version et recopier son texte.
