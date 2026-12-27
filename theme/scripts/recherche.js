// Filtre la liste de la page « Rechercher ». Les critères restent dans l'adresse,
// ce qui permet de partager une recherche ou d'y revenir.
(() => {
  const formulaire = document.getElementById("recherche");
  const bilan = document.getElementById("bilan");
  const lignes = [...document.querySelectorAll("#resultats > li")];
  if (!lignes.length) return;

  // Même simplification qu'à la publication : sans accents ni majuscules
  const simplifier = (t) =>
    t.toLowerCase().replace(/œ/g, "oe").replace(/æ/g, "ae").normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

  function filtrer() {
    const criteres = new FormData(formulaire);
    const mots = simplifier(criteres.get("q")).split("-").filter(Boolean);
    let total = 0;
    for (const li of lignes) {
      const garde =
        mots.every((m) => li.dataset.texte.includes(m)) &&
        ["type", "niveau", "theme"].every((c) => !criteres.get(c) || li.dataset[c].split(" ").includes(criteres.get(c)));
      li.hidden = !garde;
      if (garde) total++;
    }
    bilan.textContent = total === 0 ? "Aucun résultat. Essayez un autre mot ou retirez un filtre." : total === 1 ? "1 résultat" : `${total} résultats`;
    const adresse = new URLSearchParams([...criteres].filter(([, v]) => v)).toString();
    history.replaceState(null, "", adresse ? `?${adresse}` : location.pathname);
  }

  for (const [cle, valeur] of new URLSearchParams(location.search)) {
    const champ = formulaire.elements.namedItem(cle);
    if (champ) champ.value = valeur;
  }
  formulaire.hidden = false;
  formulaire.addEventListener("input", filtrer);
  formulaire.addEventListener("submit", (e) => { e.preventDefault(); filtrer(); });
  filtrer();
})();
