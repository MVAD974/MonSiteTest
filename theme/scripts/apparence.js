// Thème clair ou sombre : suit l'appareil, sauf choix explicite du visiteur.
(() => {
  const racine = document.documentElement;
  const systeme = matchMedia("(prefers-color-scheme: dark)");
  const lire = () => { try { return localStorage.getItem("apparence"); } catch { return null; } };
  const garder = (v) => { try { localStorage.setItem("apparence", v); } catch {} };
  const actuel = () => racine.dataset.apparence || (systeme.matches ? "sombre" : "clair");

  const choix = lire();
  if (choix) racine.dataset.apparence = choix;

  addEventListener("DOMContentLoaded", () => {
    const bouton = document.getElementById("apparence");
    const nommer = () => { bouton.textContent = actuel() === "sombre" ? "Passer en clair" : "Passer en sombre"; };
    bouton.hidden = false;
    nommer();
    systeme.addEventListener("change", nommer);
    bouton.addEventListener("click", () => {
      racine.dataset.apparence = actuel() === "sombre" ? "clair" : "sombre";
      garder(racine.dataset.apparence);
      nommer();
    });
  });
})();
