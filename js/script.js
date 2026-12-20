// ===== MENU =====

const boutonMenu = document.querySelector(".bouton-menu");
const menu = document.querySelector("#menu");
function basculerMenu(ouvrir) {
  menu.classList.toggle("ouvert", ouvrir);
  boutonMenu.setAttribute("aria-expanded", String(ouvrir));
}
boutonMenu.addEventListener("click", () =>
  basculerMenu(!menu.classList.contains("ouvert")),
);
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") basculerMenu(false);
});

// ===== OUTIL DE RECOMMANDATION (pages/recommandation.html) =====

const choix = document.querySelector("#culture");
const resultat = document.querySelector("#resultat");

// Crée un élément et le place dans son parent (évite innerHTML)
function ajouter(parent, balise, texte = "") {
  const element = document.createElement(balise);
  element.textContent = texte;
  parent.append(element);
  return element;
}
const formater = (n) => n.toLocaleString("fr-FR", { maximumFractionDigits: 1 });

let solSimule = null;
function afficherResultat() {
  resultat.textContent = "";
  const culture = besoinsCultures.find((c) => c.id === choix.value);
  if (!culture) return;
  const sol = solSimule || analyseSol;
  const champs = [
    "surfaceHa",
    "profondeurCm",
    "densiteApparente",
    "ph",
    "azote",
    "phosphore",
    "potassium",
    "matiereOrganique",
    "texture",
  ];
  // Sans toutes les analyses, on ne donne aucun verdict
  const manquants = champs.filter((c) => sol[c] === null);
  if (manquants.length > 0) {
    ajouter(
      resultat,
      "p",
      "Analyses à compléter dans donnees.js : " + manquants.join(", "),
    );
    return;
  }
  if (solSimule)
    ajouter(resultat, "p", "Simulation : valeurs saisies à la main.");
  const phOk = sol.ph >= culture.phMin && sol.ph <= culture.phMax;
  const textureOk = culture.textures.includes(sol.texture);
  ajouter(
    resultat,
    "h2",
    culture.nom +
      (phOk && textureOk
        ? " peut réussir, avec les apports ci-dessous"
        : " risque d’échouer en l’état"),
  );
  if (!phOk)
    ajouter(
      resultat,
      "p",
      `pH du sol ${sol.ph}, attendu entre ${culture.phMin} et ${culture.phMax}.`,
    );
  if (!textureOk)
    ajouter(resultat, "p", `Texture ${sol.texture} peu favorable.`);

  // Masse de terre en t/ha, pour convertir l'écart de matière organique en kg/ha
  const masseTerre = 10000 * (sol.profondeurCm / 100) * sol.densiteApparente;
  const apports = [
    ["Azote (N)", culture.azote - sol.azote],
    ["Phosphore (P2O5)", culture.phosphore - sol.phosphore],
    ["Potassium (K2O)", culture.potassium - sol.potassium],
    [
      "Matière organique",
      (culture.matiereOrganiqueMin - sol.matiereOrganique) * masseTerre * 10,
    ],
  ];
  const tableau = ajouter(resultat, "table");
  const titres = ajouter(tableau, "tr");
  ["Élément", "kg/ha", `kg pour ${sol.surfaceHa} ha`].forEach((t) =>
    ajouter(titres, "th", t),
  );
  apports.forEach(([nom, ecart]) => {
    const parHectare = Math.max(0, ecart);
    const ligne = ajouter(tableau, "tr");
    [nom, formater(parHectare), formater(parHectare * sol.surfaceHa)].forEach(
      (t) => ajouter(ligne, "td", t),
    );
  });
  if (culture.aVerifier) ajouter(resultat, "p", "Valeurs indicatives");
}
if (choix) {
  besoinsCultures.forEach((c) => {
    ajouter(choix, "option", c.nom).value = c.id;
  });
  choix.addEventListener("change", afficherResultat);
}

// ===== FORMULAIRE DE SIMULATION =====

const formulaireSimulation = document.querySelector("#simulation");

if (formulaireSimulation) {
  formulaireSimulation.addEventListener("submit", (e) => {
    e.preventDefault();

    // Récupérer les valeurs du formulaire
    const donnees = new FormData(formulaireSimulation);

    solSimule = {
      surfaceHa: Number(donnees.get("surfaceHa")),
      profondeurCm: Number(donnees.get("profondeurCm")),
      densiteApparente: Number(donnees.get("densiteApparente")),

      ph: Number(donnees.get("ph")),
      azote: Number(donnees.get("azote")),
      phosphore: Number(donnees.get("phosphore")),
      potassium: Number(donnees.get("potassium")),

      matiereOrganique: Number(donnees.get("matiereOrganique")),
      texture: donnees.get("texture"),
    };

    // Actualiser les recommandations
    afficherResultat();
  });
}

// ===== FORMULAIRE DE CONTACT (pages/contact.html) =====

const formulaire = document.querySelector("#formulaire");

if (formulaire) {
  const retour = document.querySelector("#retour");

  formulaire.addEventListener("submit", async (e) => {
    e.preventDefault();

    // Vérifier les champs obligatoires
    if (!formulaire.reportValidity()) return;

    // Informer le visiteur
    retour.textContent = "Envoi en cours...";

    try {
      const reponse = await fetch("https://formspree.io/f/mljnpjaz", {
        method: "POST",
        body: new FormData(formulaire),
        headers: {
          Accept: "application/json",
        },
      });

      if (reponse.ok) {
        retour.textContent =
          "Votre message a été envoyé avec succès ! Merci de nous avoir contactés.";

        formulaire.reset();
      } else {
        retour.textContent = "Une erreur est survenue. Veuillez réessayer.";
      }
    } catch (erreur) {
      retour.textContent =
        "Impossible de contacter le serveur. Vérifiez votre connexion.";

      console.error("Erreur :", erreur);
    }
  });
}

// ===== SIMULATION D'UN SOL =====

const simulation = document.querySelector("#simulation");
if (simulation) {
  simulation.addEventListener("submit", (e) => {
    e.preventDefault();
    const saisie = Object.fromEntries(new FormData(simulation));
    Object.keys(saisie).forEach((cle) => {
      if (cle !== "texture") saisie[cle] = Number(saisie[cle]);
    });
    solSimule = saisie;
    if (!choix.value) choix.value = besoinsCultures[0].id;
    afficherResultat();
    resultat.scrollIntoView({ block: "nearest" });
  });
}

// ===== LEXIQUE =====

const recherche = document.querySelector("#recherche");
if (recherche) {
  recherche.addEventListener("input", () => {
    const mot = recherche.value.toLowerCase();
    let visibles = 0;
    document.querySelectorAll(".lexique > div").forEach((fiche) => {
      fiche.hidden = !fiche.textContent.toLowerCase().includes(mot);
      if (!fiche.hidden) visibles += 1;
    });
    document.querySelector("#aucun").textContent = visibles
      ? ""
      : "Aucun mot trouvé.";
  });
}

// ===== PROFIL DE SOL =====

const couches = document.querySelectorAll(".couche");
couches.forEach((couche) => {
  couche.addEventListener("click", () => {
    couches.forEach((c) =>
      c.setAttribute("aria-pressed", String(c === couche)),
    );
    document.querySelector("#info-horizon").textContent = couche.dataset.info;
  });
});

// ===== CURSEUR PH =====

const curseurPh = document.querySelector("#ph[type='range']");
function lirePh() {
  const ph = Number(curseurPh.value);
  let texte =
    "Basique : certains éléments, comme le fer, deviennent moins disponibles.";
  if (ph <= 7.3)
    texte = "Proche de la neutralité : convient à beaucoup de cultures.";
  if (ph < 6.5) texte = "Légèrement acide : toléré par de nombreuses cultures.";
  if (ph < 5.5)
    texte =
      "Très acide : le phosphore est moins disponible et l’aluminium peut gêner les racines.";
  document.querySelector("#ph-valeur").textContent = ph.toLocaleString("fr-FR");
  document.querySelector("#ph-texte").textContent = texte;
}
if (curseurPh) {
  curseurPh.addEventListener("input", lirePh);
  lirePh();
}

// ===== APPARITION AU DÉFILEMENT =====

const observateur = new IntersectionObserver((entrees) => {
  entrees.forEach((entree) => {
    if (!entree.isIntersecting) return;
    entree.target.classList.add("visible");
    observateur.unobserve(entree.target);
  });
});
document.querySelectorAll("main section, .grille .bloc").forEach((el) => {
  el.classList.add("revele");
  observateur.observe(el);
});
