/* =============================================================================
   COTE — data.js
   -----------------------------------------------------------------------------
   TOUT le contenu éditorial du site est ici : catégories, articles, page
   « À propos » et seuils des schémas « Comprendre les specs ».

   ➜ Ajouter un test : copiez un objet du tableau COTE.articles, changez le
     "slug" (unique, minuscules, sans accents ni espaces), remplissez les champs.
     Il apparaît tout seul : accueil, catégorie, classement, comparateur.
   ➜ Les liens marchands ne sont JAMAIS écrits ici : le champ "liens" contient
     seulement des noms déclarés dans js/liens.js.
   ➜ Les seuils (RAM, stockage, autonomie…) sont tous dans COTE.echelles :
     c'est le seul endroit à mettre à jour quand le marché évolue.
   ============================================================================= */
var COTE = window.COTE || {};

COTE.site = {
  nom: "Cote",
  baseline: "Les tests tech, cotés au millimètre.",
  description: "Cote teste ordinateurs, smartphones, tablettes, écrans et casques : des avis clairs, des mesures et des plans à l’échelle pour acheter sans se tromper."
};

/* Profils d'usage proposés sous « Comprendre les specs ». */
COTE.profils = [
  { id: "bureautique", nom: "Bureautique", pour: "la bureautique" },
  { id: "etudes", nom: "Études", pour: "les études" },
  { id: "creation", nom: "Création", pour: "la création" },
  { id: "gaming", nom: "Gaming", pour: "le jeu vidéo" }
];

COTE.categories = [
  {
    slug: "ordinateurs",
    nom: "Ordinateurs",
    intro: "Portables comparés à l’échelle."
  },
  {
    slug: "smartphones",
    nom: "Smartphones",
    intro: "Smartphones comparés à l’échelle."
  },
  {
    slug: "tablettes",
    nom: "Tablettes",
    intro: "Tablettes comparées à l’échelle."
  },
  {
    slug: "ecrans",
    nom: "Écrans",
    intro: "Écrans comparés à l’échelle, pied compris."
  },
  {
    slug: "audio",
    nom: "Audio",
    intro: "Casques et écouteurs comparés à l’échelle."
  }
];

/* =============================================================================
   ÉCHELLES DES SPECS — un seul endroit pour tous les seuils
   -----------------------------------------------------------------------------
   Rangées par type de produit (même clé que schematic.categorie des articles).
   Pour chaque spec :
   - paliers  : graduations de la règle, du plus petit au plus grand ;
   - profils  : seuil CONSEILLÉ par usage (= début de la zone « Confortable ») ;
   - facteurs : début des zones Juste / Confortable / Large / Pro, en multiple
                du seuil conseillé. Ex. RAM, profil à 16 Go, facteurs
                [0.5, 1, 2, 4] → Juste dès 8 Go, Confortable dès 16, Large dès
                32, Pro dès 64. En dessous de « Juste » : Insuffisant ;
   - usages   : ce que la valeur permet (s = seuil minimal, i = pictogramme) ;
   - marche   : repère du marché actuel, affiché dans « Pour situer ».
   ============================================================================= */
COTE.echelles = (function () {
  // Définitions communes : nom, unité, type de règle, analogie dessinée.
  var BASE = {
    ram: {
      nom: "Mémoire vive", court: "RAM", unite: "Go", echelle: "log", facteurs: [0.5, 1, 2, 4],
      analogie: { dessin: "plan", texte: "La RAM, c’est le plan de travail : plus il est grand, plus vous gardez de dossiers ouverts sans devoir tout ranger." }
    },
    stockage: {
      nom: "Stockage", court: "Stockage", unite: "Go", echelle: "log", facteurs: [0.5, 1, 2, 4],
      analogie: { dessin: "etageres", texte: "Le stockage, ce sont les étagères : ce qui ne tient pas dessus part au cloud ou sur un disque externe." }
    },
    cpu: {
      nom: "Processeur", court: "CPU", unite: "pts", mesure: "score multicœur, Geekbench 6", echelle: "lin", facteurs: [0.7, 1, 1.4, 1.8],
      analogie: { dessin: "cuisine", texte: "Le processeur, c’est la cuisine : chaque feu allumé est un cœur qui prépare un plat en parallèle." }
    },
    gpu: {
      nom: "Puce graphique", court: "GPU", unite: "TFLOPS", mesure: "puissance de calcul FP32", echelle: "log", facteurs: [0.5, 1, 2, 4],
      analogie: { dessin: "ouvriers", texte: "Le GPU, c’est une équipe d’ouvriers : chacun fait une tâche simple, mais ils sont des milliers à travailler en même temps." }
    },
    ecran: {
      nom: "Luminosité", court: "Écran", unite: "cd/m²", mesure: "luminosité plein écran, mesurée à la sonde", echelle: "lin", facteurs: [0.75, 1, 1.5, 2],
      analogie: { dessin: "lampe", texte: "La luminosité, c’est la puissance de la lampe derrière l’image : en plein soleil, il en faut beaucoup." }
    },
    autonomie: {
      nom: "Autonomie", court: "Autonomie", unite: "h", echelle: "lin", facteurs: [0.7, 1, 1.4, 1.8],
      analogie: { dessin: "reservoir", texte: "L’autonomie, c’est le réservoir : sa taille compte, mais la consommation de la puce aussi." }
    },
    densite: {
      nom: "Densité de pixels", court: "Netteté", unite: "ppp", mesure: "pixels par pouce", echelle: "lin", facteurs: [0.8, 1, 1.25, 1.6],
      analogie: { dessin: "mosaique", texte: "La densité, c’est la finesse d’une mosaïque : plus les carreaux sont petits, moins on les voit." }
    },
    frequence: {
      nom: "Fréquence", court: "Fluidité", unite: "Hz", mesure: "images affichées par seconde", echelle: "lin", facteurs: [0.7, 1, 1.4, 1.8],
      analogie: { dessin: "folioscope", texte: "La fréquence, c’est un folioscope : plus il y a de pages par seconde, plus le mouvement est fluide." }
    },
    audio: {
      nom: "Réduction de bruit", court: "Audio", unite: "dB", mesure: "atténuation moyenne mesurée, 100 Hz – 1 kHz", echelle: "lin", facteurs: [0.75, 1, 1.25, 1.5],
      analogie: { dessin: "vitrage", texte: "La réduction de bruit, c’est un double vitrage : chaque couche en plus coupe une partie du bruit extérieur." }
    }
  };
  function spec(cle, reglages) { return Object.assign({ spec: cle }, BASE[cle], reglages); }

  var ANC_USAGES = [
    { t: "Ronronnement de ventilation", s: 12, i: "ventilo" },
    { t: "Bavardages d’open space", s: 20, i: "bureau" },
    { t: "Métro et train", s: 25, i: "metro" },
    { t: "Cabine d’avion", s: 30, i: "avion" }
  ];

  return {
    laptop: {
      ram: spec("ram", {
        paliers: [8, 16, 32, 64, 128],
        profils: { bureautique: 16, etudes: 16, creation: 32, gaming: 32 },
        usages: [{ t: "30 onglets ouverts", s: 8, i: "onglets" }, { t: "Retouche photo", s: 16, i: "photo" }, { t: "Jeux récents", s: 16, i: "manette" }, { t: "Machines virtuelles", s: 32, i: "vm" }],
        marche: "En 2026, 16 Go est la norme au-delà de 800 € ; 8 Go ne se trouve plus que sur l’entrée de gamme."
      }),
      stockage: spec("stockage", {
        paliers: [256, 512, 1024, 2048, 4096],
        profils: { bureautique: 512, etudes: 512, creation: 1024, gaming: 1024 },
        usages: [{ t: "Système et logiciels", s: 256, i: "dossier" }, { t: "20 000 photos", s: 512, i: "photo" }, { t: "Dix jeux récents", s: 1024, i: "manette" }, { t: "Rushs vidéo 4K", s: 2048, i: "film" }],
        marche: "512 Go est le minimum raisonnable ; 1 To devient courant au-delà de 1 200 €."
      }),
      cpu: spec("cpu", {
        paliers: [4000, 8000, 12000, 16000, 20000],
        profils: { bureautique: 8000, etudes: 9000, creation: 13000, gaming: 12000 },
        usages: [{ t: "Bureautique fluide", s: 5000, i: "texte" }, { t: "Compiler du code", s: 9000, i: "code" }, { t: "Montage vidéo 4K", s: 12000, i: "film" }, { t: "Rendu 3D", s: 16000, i: "cube" }],
        marche: "Les puces récentes de milieu de gamme tournent autour de 11 000 points."
      }),
      gpu: spec("gpu", {
        paliers: [2, 4, 8, 16, 32],
        profils: { bureautique: 2, etudes: 3, creation: 8, gaming: 12 },
        usages: [{ t: "Vidéo 4K et visio", s: 2, i: "film" }, { t: "Retouche et jeux légers", s: 4, i: "photo" }, { t: "Jeux récents en 1080p", s: 8, i: "manette" }, { t: "3D et IA locale", s: 16, i: "cube" }],
        marche: "Une puce intégrée récente fournit 3 à 5 TFLOPS ; une carte dédiée de milieu de gamme, 15 à 20."
      }),
      ecran: spec("ecran", {
        paliers: [200, 400, 600, 800, 1000],
        profils: { bureautique: 300, etudes: 400, creation: 500, gaming: 400 },
        usages: [{ t: "Bureau intérieur", s: 250, i: "bureau" }, { t: "Près d’une fenêtre", s: 400, i: "fenetre" }, { t: "Terrasse à l’ombre", s: 550, i: "soleil" }, { t: "Vidéo HDR", s: 800, i: "hdr" }],
        marche: "La plupart des portables vendus en 2026 plafonnent entre 350 et 500 cd/m²."
      }),
      autonomie: spec("autonomie", {
        mesure: "lecture vidéo en boucle, 200 cd/m²",
        paliers: [4, 8, 12, 16, 20, 24],
        profils: { bureautique: 10, etudes: 12, creation: 8, gaming: 5 },
        usages: [{ t: "Une matinée de cours", s: 4, i: "livre" }, { t: "Journée de travail", s: 9, i: "bureau" }, { t: "Paris–Nice en train, aller-retour", s: 12, i: "train" }, { t: "Deux jours sans chargeur", s: 18, i: "prise" }],
        marche: "Un portable récent tient en moyenne 11 h dans ce test."
      })
    },

    smartphone: {
      ram: spec("ram", {
        paliers: [4, 8, 12, 16, 24], facteurs: [0.5, 1, 1.5, 2],
        profils: { bureautique: 8, etudes: 8, creation: 12, gaming: 12 },
        usages: [{ t: "Applis du quotidien", s: 4, i: "appli" }, { t: "20 applis en mémoire", s: 8, i: "onglets" }, { t: "IA embarquée", s: 12, i: "ia" }, { t: "Jeux exigeants", s: 12, i: "manette" }],
        marche: "8 Go en milieu de gamme, 12 à 16 Go sur le haut de gamme."
      }),
      stockage: spec("stockage", {
        paliers: [64, 128, 256, 512, 1024],
        profils: { bureautique: 128, etudes: 128, creation: 512, gaming: 256 },
        usages: [{ t: "Applis essentielles", s: 64, i: "appli" }, { t: "5 000 photos", s: 128, i: "photo" }, { t: "Jeux de 20 Go", s: 256, i: "manette" }, { t: "Vidéo 4K régulière", s: 512, i: "film" }],
        marche: "128 Go reste l’entrée de gamme ; 256 Go est le choix sûr pour garder son téléphone quatre ans."
      }),
      cpu: spec("cpu", {
        paliers: [2000, 4000, 6000, 8000, 10000],
        profils: { bureautique: 3000, etudes: 3500, creation: 6000, gaming: 7000 },
        usages: [{ t: "Réseaux et messagerie", s: 2000, i: "appli" }, { t: "Photo de nuit rapide", s: 4000, i: "photo" }, { t: "Montage vidéo mobile", s: 6000, i: "film" }, { t: "Jeux 3D à 120 i/s", s: 8000, i: "manette" }],
        marche: "Un milieu de gamme 2026 tourne autour de 4 000 points, un haut de gamme dépasse 9 000."
      }),
      ecran: spec("ecran", {
        mesure: "luminosité plein écran en extérieur",
        paliers: [500, 1000, 1500, 2000, 2500],
        profils: { bureautique: 800, etudes: 800, creation: 1200, gaming: 1000 },
        usages: [{ t: "Intérieur", s: 500, i: "bureau" }, { t: "Rue par temps gris", s: 800, i: "fenetre" }, { t: "Plein soleil", s: 1300, i: "soleil" }, { t: "Vidéo HDR", s: 1800, i: "hdr" }],
        marche: "Le haut de gamme dépasse 1 800 cd/m² ; l’entrée de gamme reste vers 800."
      }),
      autonomie: spec("autonomie", {
        mesure: "usage mixte, écran allumé", facteurs: [0.75, 1, 1.3, 1.6],
        paliers: [4, 8, 12, 16, 20],
        profils: { bureautique: 8, etudes: 9, creation: 9, gaming: 10 },
        usages: [{ t: "Une journée légère", s: 6, i: "batterie" }, { t: "Journée intensive", s: 9, i: "appli" }, { t: "Deux jours modérés", s: 12, i: "prise" }, { t: "Week-end sans recharge", s: 15, i: "train" }],
        marche: "Les smartphones testés tiennent en moyenne 10 h d’écran allumé."
      })
    },

    tablette: {
      ram: spec("ram", {
        paliers: [4, 6, 8, 12, 16], facteurs: [0.5, 1, 1.5, 2],
        profils: { bureautique: 6, etudes: 8, creation: 12, gaming: 8 },
        usages: [{ t: "Lecture et streaming", s: 4, i: "livre" }, { t: "Écran partagé", s: 6, i: "onglets" }, { t: "Retouche photo", s: 8, i: "photo" }, { t: "Montage vidéo", s: 12, i: "film" }],
        marche: "4 à 6 Go en entrée de gamme, 12 à 16 Go sur les tablettes « pro »."
      }),
      stockage: spec("stockage", {
        paliers: [64, 128, 256, 512, 1024],
        profils: { bureautique: 128, etudes: 128, creation: 512, gaming: 256 },
        usages: [{ t: "Applis et documents", s: 64, i: "dossier" }, { t: "Films hors ligne", s: 128, i: "film" }, { t: "Bibliothèque de jeux", s: 256, i: "manette" }, { t: "Projets de dessin lourds", s: 512, i: "crayon" }],
        marche: "128 Go suffit à la plupart ; les créatifs visent 256 Go minimum."
      }),
      cpu: spec("cpu", {
        paliers: [3000, 6000, 9000, 12000, 15000],
        profils: { bureautique: 3000, etudes: 4000, creation: 8000, gaming: 6000 },
        usages: [{ t: "Streaming et lecture", s: 2500, i: "livre" }, { t: "Notes au stylet", s: 4000, i: "crayon" }, { t: "Retouche de photos RAW", s: 8000, i: "photo" }, { t: "Montage 4K multipiste", s: 11000, i: "film" }],
        marche: "Une tablette à 300 € tourne vers 3 000 points ; les puces de classe ordinateur dépassent 11 000."
      }),
      ecran: spec("ecran", {
        paliers: [300, 500, 700, 900, 1100],
        profils: { bureautique: 400, etudes: 400, creation: 600, gaming: 500 },
        usages: [{ t: "Lecture au lit", s: 300, i: "livre" }, { t: "Salle de cours lumineuse", s: 450, i: "fenetre" }, { t: "Terrasse à l’ombre", s: 600, i: "soleil" }, { t: "Vidéo HDR", s: 900, i: "hdr" }],
        marche: "La plupart des tablettes se situent entre 450 et 600 cd/m²."
      }),
      autonomie: spec("autonomie", {
        mesure: "lecture vidéo en boucle, 200 cd/m²", facteurs: [0.75, 1, 1.3, 1.6],
        paliers: [6, 9, 12, 15, 18],
        profils: { bureautique: 9, etudes: 10, creation: 8, gaming: 7 },
        usages: [{ t: "Deux films d’affilée", s: 5, i: "film" }, { t: "Vol Paris–Montréal", s: 8, i: "avion" }, { t: "Journée de cours complète", s: 10, i: "livre" }, { t: "Deux jours de lecture", s: 14, i: "prise" }],
        marche: "Comptez 10 à 12 h de vidéo pour une tablette récente."
      })
    },

    moniteur: {
      densite: spec("densite", {
        paliers: [80, 110, 140, 170, 200],
        profils: { bureautique: 90, etudes: 100, creation: 140, gaming: 105 },
        usages: [{ t: "Bureautique en Full HD", s: 80, i: "texte" }, { t: "Texte net sur 27 pouces", s: 105, i: "onglets" }, { t: "Retouche au pixel près", s: 140, i: "photo" }, { t: "Netteté façon papier", s: 160, i: "oeil" }],
        marche: "Un 27 pouces QHD affiche 109 ppp, un 27 pouces 4K 163 ppp."
      }),
      frequence: spec("frequence", {
        paliers: [60, 120, 180, 240, 300],
        profils: { bureautique: 60, etudes: 75, creation: 60, gaming: 144 },
        usages: [{ t: "Bureautique", s: 60, i: "texte" }, { t: "Défilement fluide", s: 100, i: "onglets" }, { t: "Jeux compétitifs", s: 144, i: "manette" }, { t: "Esport de haut niveau", s: 240, i: "vitesse" }],
        marche: "144 Hz est devenu la norme du jeu ; les écrans bureautiques restent souvent à 60 ou 75 Hz."
      }),
      ecran: spec("ecran", {
        mesure: "luminosité maximale mesurée en HDR",
        paliers: [200, 400, 600, 800, 1000],
        profils: { bureautique: 250, etudes: 250, creation: 400, gaming: 350 },
        usages: [{ t: "Bureau", s: 250, i: "bureau" }, { t: "Pièce très lumineuse", s: 350, i: "fenetre" }, { t: "HDR d’entrée (HDR400)", s: 400, i: "hdr" }, { t: "HDR convaincant", s: 600, i: "soleil" }],
        marche: "Un écran bureautique offre 250 à 300 cd/m² ; le HDR crédible commence vers 600."
      })
    },

    casque: {
      autonomie: spec("autonomie", {
        mesure: "réduction de bruit activée, volume à 50 %",
        paliers: [10, 20, 30, 40, 50, 60],
        profils: { bureautique: 20, etudes: 25, creation: 15, gaming: 15 },
        usages: [{ t: "Une semaine de trajets", s: 10, i: "metro" }, { t: "Semaine de télétravail", s: 20, i: "micro" }, { t: "Vol Paris–Tokyo aller-retour", s: 30, i: "avion" }, { t: "Un mois de trajets", s: 40, i: "prise" }],
        marche: "Les bons casques à réduction de bruit tiennent 30 h ; les meilleurs dépassent 50 h."
      }),
      audio: spec("audio", {
        paliers: [10, 15, 20, 25, 30, 35],
        profils: { bureautique: 20, etudes: 25, creation: 15, gaming: 15 },
        usages: ANC_USAGES,
        marche: "Un casque grand public atténue 20 à 25 dB ; les meilleurs approchent 30 dB."
      })
    },

    ecouteurs: {
      autonomie: spec("autonomie", {
        mesure: "par charge, réduction de bruit activée", facteurs: [0.7, 1, 1.3, 1.6],
        paliers: [3, 5, 7, 9, 11],
        profils: { bureautique: 6, etudes: 6, creation: 5, gaming: 5 },
        usages: [{ t: "Trajet quotidien", s: 3, i: "metro" }, { t: "Matinée de cours", s: 4, i: "livre" }, { t: "Paris–Marseille aller-retour", s: 7, i: "train" }, { t: "Vol Paris–New York", s: 9, i: "avion" }],
        marche: "La plupart des écouteurs tiennent 6 à 8 h par charge, boîtier non compté."
      }),
      audio: spec("audio", {
        paliers: [10, 15, 20, 25, 30, 35],
        profils: { bureautique: 20, etudes: 25, creation: 15, gaming: 15 },
        usages: ANC_USAGES,
        marche: "Des écouteurs à réduction de bruit atténuent 18 à 25 dB ; les meilleurs frôlent 28 dB."
      })
    }
  };
})();

/* =============================================================================
   ARTICLES
   -----------------------------------------------------------------------------
   Champs : slug, categorie (slug de catégorie), une (true = à la une), marque,
   produit, titre (« Produit : accroche »), chapo (140 caractères max), auteur,
   date (AAAA-MM-JJ), prix (€), note (/10), notes (par critère), forts (4),
   faibles (3), verdict, citation, description (250-350 mots, paragraphes
   séparés par une ligne vide), liens (noms de liens.js), image (vide =
   illustration générée ; sinon "assets/img/fichier.webp", 1600 px max),
   profil (usage présélectionné), specs (fiche technique), schematic (plan
   coté), specExplainers (cartes « Comprendre les specs »).
   Dimensions en mm, poids en kg, diagonale en pouces, ratio = largeur/hauteur
   de la dalle. Les paliers, seuils, usages et analogies de chaque spec
   viennent de COTE.echelles (on peut les surcharger dans l'article).
   ============================================================================= */
COTE.articles = [
 {
  "slug": "apple-macbook-air-13-m5",
  "categorie": "ordinateurs",
  "marque": "Apple",
  "produit": "Apple MacBook Air 13 M5",
  "titre": "Apple MacBook Air 13 M5 : fiche et plan coté",
  "chapo": "Apple MacBook Air 13 M5 : Apple M5, 1,23 kg.",
  "auteur": "La rédaction",
  "date": "2026-12-20",
  "prix": 1199,
  "note": null,
  "notes": {},
  "forts": [],
  "faibles": [],
  "verdict": "Pas encore testé par Cote.",
  "citation": "",
  "description": "Apple MacBook Air 13 M5 : Apple M5, 1,23 kg.\n\nFiche établie à partir des données constructeur, sans test de notre part. Le prix est indicatif : vérifiez-le chez le marchand.",
  "liens": [
   "apple macbook air 13 m5"
  ],
  "image": "assets/img/apple-macbook-air-13-m5.webp",
  "profil": "etudes",
  "specs": [
   [
    "Processeur",
    "Apple M5"
   ],
   [
    "Mémoire",
    "16 Go"
   ],
   [
    "Stockage",
    "512 Go"
   ],
   [
    "Écran",
    "13,6 pouces"
   ],
   [
    "Dimensions",
    "304,1 × 215 × 11,3 mm"
   ],
   [
    "Poids",
    "1,23 kg"
   ]
  ],
  "schematic": {
   "categorie": "laptop",
   "largeur": 304.1,
   "epaisseur": 11.3,
   "poids": 1.23,
   "vues": [
    "face",
    "profil",
    "dessus"
   ],
   "profondeur": 215.0,
   "diagonale": 13.6,
   "ratio": 1.6
  },
  "specExplainers": [
   {
    "spec": "ram",
    "valeur": 16,
    "verdict": "Donnée constructeur."
   },
   {
    "spec": "stockage",
    "valeur": 512,
    "verdict": "Donnée constructeur."
   }
  ]
 },
 {
  "slug": "apple-macbook-neo",
  "categorie": "ordinateurs",
  "marque": "Apple",
  "produit": "Apple MacBook Neo",
  "titre": "Apple MacBook Neo : fiche et plan coté",
  "chapo": "Apple MacBook Neo : Apple A18 Pro, 1,23 kg.",
  "auteur": "La rédaction",
  "date": "2026-12-19",
  "prix": 699,
  "note": null,
  "notes": {},
  "forts": [],
  "faibles": [],
  "verdict": "Pas encore testé par Cote.",
  "citation": "",
  "description": "Apple MacBook Neo : Apple A18 Pro, 1,23 kg.\n\nFiche établie à partir des données constructeur, sans test de notre part. Le prix est indicatif : vérifiez-le chez le marchand.",
  "liens": [
   "apple macbook neo"
  ],
  "image": "assets/img/apple-macbook-neo.webp",
  "profil": "etudes",
  "specs": [
   [
    "Processeur",
    "Apple A18 Pro"
   ],
   [
    "Mémoire",
    "8 Go"
   ],
   [
    "Stockage",
    "256 Go"
   ],
   [
    "Écran",
    "13 pouces"
   ],
   [
    "Dimensions",
    "297,5 × 206,4 × 12,7 mm"
   ],
   [
    "Poids",
    "1,23 kg"
   ]
  ],
  "schematic": {
   "categorie": "laptop",
   "largeur": 297.5,
   "epaisseur": 12.7,
   "poids": 1.23,
   "vues": [
    "face",
    "profil",
    "dessus"
   ],
   "profondeur": 206.4,
   "diagonale": 13.0,
   "ratio": 1.6
  },
  "specExplainers": [
   {
    "spec": "ram",
    "valeur": 8,
    "verdict": "Donnée constructeur."
   },
   {
    "spec": "stockage",
    "valeur": 256,
    "verdict": "Donnée constructeur."
   }
  ]
 },
 {
  "slug": "apple-macbook-pro-14-m5",
  "categorie": "ordinateurs",
  "marque": "Apple",
  "produit": "Apple MacBook Pro 14 M5",
  "titre": "Apple MacBook Pro 14 M5 : fiche et plan coté",
  "chapo": "Apple MacBook Pro 14 M5 : Apple M5, 1,55 kg.",
  "auteur": "La rédaction",
  "date": "2026-12-18",
  "prix": 1899,
  "note": null,
  "notes": {},
  "forts": [],
  "faibles": [],
  "verdict": "Pas encore testé par Cote.",
  "citation": "",
  "description": "Apple MacBook Pro 14 M5 : Apple M5, 1,55 kg.\n\nFiche établie à partir des données constructeur, sans test de notre part. Le prix est indicatif : vérifiez-le chez le marchand.",
  "liens": [
   "apple macbook pro 14 m5"
  ],
  "image": "assets/img/apple-macbook-pro-14-m5.webp",
  "profil": "etudes",
  "specs": [
   [
    "Processeur",
    "Apple M5"
   ],
   [
    "Mémoire",
    "16 Go"
   ],
   [
    "Stockage",
    "1024 Go"
   ],
   [
    "Écran",
    "14,2 pouces"
   ],
   [
    "Dimensions",
    "312,6 × 221,2 × 15,5 mm"
   ],
   [
    "Poids",
    "1,55 kg"
   ]
  ],
  "schematic": {
   "categorie": "laptop",
   "largeur": 312.6,
   "epaisseur": 15.5,
   "poids": 1.55,
   "vues": [
    "face",
    "profil",
    "dessus"
   ],
   "profondeur": 221.2,
   "diagonale": 14.2,
   "ratio": 1.6
  },
  "specExplainers": [
   {
    "spec": "ram",
    "valeur": 16,
    "verdict": "Donnée constructeur."
   },
   {
    "spec": "stockage",
    "valeur": 1024,
    "verdict": "Donnée constructeur."
   }
  ]
 },
 {
  "slug": "asus-zenbook-s-14",
  "categorie": "ordinateurs",
  "marque": "Asus",
  "produit": "Asus Zenbook S 14",
  "titre": "Asus Zenbook S 14 : fiche et plan coté",
  "chapo": "Asus Zenbook S 14 : Intel Core Ultra 7, 1,2 kg.",
  "auteur": "La rédaction",
  "date": "2026-12-17",
  "prix": 1699,
  "note": null,
  "notes": {},
  "forts": [],
  "faibles": [],
  "verdict": "Pas encore testé par Cote.",
  "citation": "",
  "description": "Asus Zenbook S 14 : Intel Core Ultra 7, 1,2 kg.\n\nFiche établie à partir des données constructeur, sans test de notre part. Le prix est indicatif : vérifiez-le chez le marchand.",
  "liens": [
   "asus zenbook s 14"
  ],
  "image": "assets/img/asus-zenbook-s-14.webp",
  "profil": "etudes",
  "specs": [
   [
    "Processeur",
    "Intel Core Ultra 7"
   ],
   [
    "Mémoire",
    "32 Go"
   ],
   [
    "Stockage",
    "1024 Go"
   ],
   [
    "Écran",
    "14 pouces"
   ],
   [
    "Dimensions",
    "310,3 × 214,7 × 11,9 mm"
   ],
   [
    "Poids",
    "1,2 kg"
   ]
  ],
  "schematic": {
   "categorie": "laptop",
   "largeur": 310.3,
   "epaisseur": 11.9,
   "poids": 1.2,
   "vues": [
    "face",
    "profil",
    "dessus"
   ],
   "profondeur": 214.7,
   "diagonale": 14.0,
   "ratio": 1.6
  },
  "specExplainers": [
   {
    "spec": "ram",
    "valeur": 32,
    "verdict": "Donnée constructeur."
   },
   {
    "spec": "stockage",
    "valeur": 1024,
    "verdict": "Donnée constructeur."
   }
  ]
 },
 {
  "slug": "lenovo-yoga-slim-7x",
  "categorie": "ordinateurs",
  "marque": "Lenovo",
  "produit": "Lenovo Yoga Slim 7x",
  "titre": "Lenovo Yoga Slim 7x : fiche et plan coté",
  "chapo": "Lenovo Yoga Slim 7x : Snapdragon X Elite, 1,28 kg.",
  "auteur": "La rédaction",
  "date": "2026-12-16",
  "prix": 1399,
  "note": null,
  "notes": {},
  "forts": [],
  "faibles": [],
  "verdict": "Pas encore testé par Cote.",
  "citation": "",
  "description": "Lenovo Yoga Slim 7x : Snapdragon X Elite, 1,28 kg.\n\nFiche établie à partir des données constructeur, sans test de notre part. Le prix est indicatif : vérifiez-le chez le marchand.",
  "liens": [
   "lenovo yoga slim 7x"
  ],
  "image": "assets/img/lenovo-yoga-slim-7x.webp",
  "profil": "etudes",
  "specs": [
   [
    "Processeur",
    "Snapdragon X Elite"
   ],
   [
    "Mémoire",
    "16 Go"
   ],
   [
    "Stockage",
    "1024 Go"
   ],
   [
    "Écran",
    "14,5 pouces"
   ],
   [
    "Dimensions",
    "312 × 221 × 12,9 mm"
   ],
   [
    "Poids",
    "1,28 kg"
   ]
  ],
  "schematic": {
   "categorie": "laptop",
   "largeur": 312.0,
   "epaisseur": 12.9,
   "poids": 1.28,
   "vues": [
    "face",
    "profil",
    "dessus"
   ],
   "profondeur": 221.0,
   "diagonale": 14.5,
   "ratio": 1.6
  },
  "specExplainers": [
   {
    "spec": "ram",
    "valeur": 16,
    "verdict": "Donnée constructeur."
   },
   {
    "spec": "stockage",
    "valeur": 1024,
    "verdict": "Donnée constructeur."
   }
  ]
 },
 {
  "slug": "asus-rog-zephyrus-g16",
  "categorie": "ordinateurs",
  "marque": "Asus",
  "produit": "Asus ROG Zephyrus G16",
  "titre": "Asus ROG Zephyrus G16 : fiche et plan coté",
  "chapo": "Asus ROG Zephyrus G16 : Intel Core Ultra 9, 1,85 kg.",
  "auteur": "La rédaction",
  "date": "2026-12-15",
  "prix": 2699,
  "note": null,
  "notes": {},
  "forts": [],
  "faibles": [],
  "verdict": "Pas encore testé par Cote.",
  "citation": "",
  "description": "Asus ROG Zephyrus G16 : Intel Core Ultra 9, 1,85 kg.\n\nFiche établie à partir des données constructeur, sans test de notre part. Le prix est indicatif : vérifiez-le chez le marchand.",
  "liens": [
   "asus rog zephyrus g16"
  ],
  "image": "assets/img/asus-rog-zephyrus-g16.webp",
  "profil": "etudes",
  "specs": [
   [
    "Processeur",
    "Intel Core Ultra 9"
   ],
   [
    "Mémoire",
    "32 Go"
   ],
   [
    "Stockage",
    "1024 Go"
   ],
   [
    "Écran",
    "16 pouces"
   ],
   [
    "Dimensions",
    "354 × 246 × 14,9 mm"
   ],
   [
    "Poids",
    "1,85 kg"
   ]
  ],
  "schematic": {
   "categorie": "laptop",
   "largeur": 354.0,
   "epaisseur": 14.9,
   "poids": 1.85,
   "vues": [
    "face",
    "profil",
    "dessus"
   ],
   "profondeur": 246.0,
   "diagonale": 16.0,
   "ratio": 1.6
  },
  "specExplainers": [
   {
    "spec": "ram",
    "valeur": 32,
    "verdict": "Donnée constructeur."
   },
   {
    "spec": "stockage",
    "valeur": 1024,
    "verdict": "Donnée constructeur."
   }
  ]
 },
 {
  "slug": "apple-iphone-18-pro",
  "categorie": "smartphones",
  "marque": "Apple",
  "produit": "Apple iPhone 18 Pro",
  "titre": "Apple iPhone 18 Pro : fiche et plan coté",
  "chapo": "Apple iPhone 18 Pro : Apple A20 Pro, 211 g.",
  "auteur": "La rédaction",
  "date": "2026-12-14",
  "prix": 1479,
  "note": null,
  "notes": {},
  "forts": [],
  "faibles": [],
  "verdict": "Pas encore testé par Cote.",
  "citation": "",
  "description": "Apple iPhone 18 Pro : Apple A20 Pro, 211 g.\n\nFiche établie à partir des données constructeur, sans test de notre part. Le prix est indicatif : vérifiez-le chez le marchand.",
  "liens": [
   "apple iphone 18 pro"
  ],
  "image": "assets/img/apple-iphone-18-pro.webp",
  "profil": "etudes",
  "specs": [
   [
    "Puce",
    "Apple A20 Pro"
   ],
   [
    "Stockage",
    "256 Go"
   ],
   [
    "Écran",
    "6,3 pouces"
   ],
   [
    "Dimensions",
    "71,9 × 150 × 8,75 mm"
   ],
   [
    "Poids",
    "211 g"
   ]
  ],
  "schematic": {
   "categorie": "smartphone",
   "largeur": 71.9,
   "epaisseur": 8.75,
   "poids": 0.211,
   "vues": [
    "face",
    "profil",
    "dessus"
   ],
   "hauteur": 150.0,
   "diagonale": 6.3
  },
  "specExplainers": [
   {
    "spec": "stockage",
    "valeur": 256,
    "verdict": "Donnée constructeur."
   }
  ],
  "une": true
 },
 {
  "slug": "apple-iphone-18-pro-max",
  "categorie": "smartphones",
  "marque": "Apple",
  "produit": "Apple iPhone 18 Pro Max",
  "titre": "Apple iPhone 18 Pro Max : fiche et plan coté",
  "chapo": "Apple iPhone 18 Pro Max : Apple A20 Pro, 249 g.",
  "auteur": "La rédaction",
  "date": "2026-12-13",
  "prix": 1629,
  "note": null,
  "notes": {},
  "forts": [],
  "faibles": [],
  "verdict": "Pas encore testé par Cote.",
  "citation": "",
  "description": "Apple iPhone 18 Pro Max : Apple A20 Pro, 249 g.\n\nFiche établie à partir des données constructeur, sans test de notre part. Le prix est indicatif : vérifiez-le chez le marchand.",
  "liens": [
   "apple iphone 18 pro max"
  ],
  "image": "assets/img/apple-iphone-18-pro-max.webp",
  "profil": "etudes",
  "specs": [
   [
    "Puce",
    "Apple A20 Pro"
   ],
   [
    "Stockage",
    "256 Go"
   ],
   [
    "Écran",
    "6,9 pouces"
   ],
   [
    "Dimensions",
    "78 × 163,4 × 8,75 mm"
   ],
   [
    "Poids",
    "249 g"
   ]
  ],
  "schematic": {
   "categorie": "smartphone",
   "largeur": 78.0,
   "epaisseur": 8.75,
   "poids": 0.249,
   "vues": [
    "face",
    "profil",
    "dessus"
   ],
   "hauteur": 163.4,
   "diagonale": 6.9
  },
  "specExplainers": [
   {
    "spec": "stockage",
    "valeur": 256,
    "verdict": "Donnée constructeur."
   }
  ]
 },
 {
  "slug": "apple-iphone-17",
  "categorie": "smartphones",
  "marque": "Apple",
  "produit": "Apple iPhone 17",
  "titre": "Apple iPhone 17 : fiche et plan coté",
  "chapo": "Apple iPhone 17 : Apple A19, 177 g.",
  "auteur": "La rédaction",
  "date": "2026-12-12",
  "prix": 969,
  "note": null,
  "notes": {},
  "forts": [],
  "faibles": [],
  "verdict": "Pas encore testé par Cote.",
  "citation": "",
  "description": "Apple iPhone 17 : Apple A19, 177 g.\n\nFiche établie à partir des données constructeur, sans test de notre part. Le prix est indicatif : vérifiez-le chez le marchand.",
  "liens": [
   "apple iphone 17"
  ],
  "image": "assets/img/apple-iphone-17.webp",
  "profil": "etudes",
  "specs": [
   [
    "Puce",
    "Apple A19"
   ],
   [
    "Stockage",
    "256 Go"
   ],
   [
    "Écran",
    "6,3 pouces"
   ],
   [
    "Dimensions",
    "71,5 × 149,6 × 7,95 mm"
   ],
   [
    "Poids",
    "177 g"
   ]
  ],
  "schematic": {
   "categorie": "smartphone",
   "largeur": 71.5,
   "epaisseur": 7.95,
   "poids": 0.177,
   "vues": [
    "face",
    "profil",
    "dessus"
   ],
   "hauteur": 149.6,
   "diagonale": 6.3
  },
  "specExplainers": [
   {
    "spec": "stockage",
    "valeur": 256,
    "verdict": "Donnée constructeur."
   }
  ]
 },
 {
  "slug": "google-pixel-11-pro",
  "categorie": "smartphones",
  "marque": "Google",
  "produit": "Google Pixel 11 Pro",
  "titre": "Google Pixel 11 Pro : fiche et plan coté",
  "chapo": "Google Pixel 11 Pro : Tensor G6, 204 g.",
  "auteur": "La rédaction",
  "date": "2026-12-11",
  "prix": 1199,
  "note": null,
  "notes": {},
  "forts": [],
  "faibles": [],
  "verdict": "Pas encore testé par Cote.",
  "citation": "",
  "description": "Google Pixel 11 Pro : Tensor G6, 204 g.\n\nFiche établie à partir des données constructeur, sans test de notre part. Le prix est indicatif : vérifiez-le chez le marchand.",
  "liens": [
   "google pixel 11 pro"
  ],
  "image": "assets/img/google-pixel-11-pro.webp",
  "profil": "etudes",
  "specs": [
   [
    "Puce",
    "Tensor G6"
   ],
   [
    "Stockage",
    "256 Go"
   ],
   [
    "Écran",
    "6,3 pouces"
   ],
   [
    "Dimensions",
    "71,9 × 152,7 × 8,6 mm"
   ],
   [
    "Poids",
    "204 g"
   ]
  ],
  "schematic": {
   "categorie": "smartphone",
   "largeur": 71.9,
   "epaisseur": 8.6,
   "poids": 0.204,
   "vues": [
    "face",
    "profil",
    "dessus"
   ],
   "hauteur": 152.7,
   "diagonale": 6.3
  },
  "specExplainers": [
   {
    "spec": "stockage",
    "valeur": 256,
    "verdict": "Donnée constructeur."
   }
  ]
 },
 {
  "slug": "google-pixel-10a",
  "categorie": "smartphones",
  "marque": "Google",
  "produit": "Google Pixel 10a",
  "titre": "Google Pixel 10a : fiche et plan coté",
  "chapo": "Google Pixel 10a : Tensor G4, 183 g.",
  "auteur": "La rédaction",
  "date": "2026-12-10",
  "prix": 549,
  "note": null,
  "notes": {},
  "forts": [],
  "faibles": [],
  "verdict": "Pas encore testé par Cote.",
  "citation": "",
  "description": "Google Pixel 10a : Tensor G4, 183 g.\n\nFiche établie à partir des données constructeur, sans test de notre part. Le prix est indicatif : vérifiez-le chez le marchand.",
  "liens": [
   "google pixel 10a"
  ],
  "image": "assets/img/google-pixel-10a.webp",
  "profil": "etudes",
  "specs": [
   [
    "Puce",
    "Tensor G4"
   ],
   [
    "Stockage",
    "128 Go"
   ],
   [
    "Écran",
    "6,3 pouces"
   ],
   [
    "Dimensions",
    "73 × 153,9 × 9 mm"
   ],
   [
    "Poids",
    "183 g"
   ]
  ],
  "schematic": {
   "categorie": "smartphone",
   "largeur": 73.0,
   "epaisseur": 9.0,
   "poids": 0.183,
   "vues": [
    "face",
    "profil",
    "dessus"
   ],
   "hauteur": 153.9,
   "diagonale": 6.3
  },
  "specExplainers": [
   {
    "spec": "stockage",
    "valeur": 128,
    "verdict": "Donnée constructeur."
   }
  ]
 },
 {
  "slug": "samsung-galaxy-s26-ultra",
  "categorie": "smartphones",
  "marque": "Samsung",
  "produit": "Samsung Galaxy S26 Ultra",
  "titre": "Samsung Galaxy S26 Ultra : fiche et plan coté",
  "chapo": "Samsung Galaxy S26 Ultra : Snapdragon 8 Elite Gen 5, 214 g.",
  "auteur": "La rédaction",
  "date": "2026-12-09",
  "prix": 1469,
  "note": null,
  "notes": {},
  "forts": [],
  "faibles": [],
  "verdict": "Pas encore testé par Cote.",
  "citation": "",
  "description": "Samsung Galaxy S26 Ultra : Snapdragon 8 Elite Gen 5, 214 g.\n\nFiche établie à partir des données constructeur, sans test de notre part. Le prix est indicatif : vérifiez-le chez le marchand.",
  "liens": [
   "samsung galaxy s26 ultra"
  ],
  "image": "assets/img/samsung-galaxy-s26-ultra.webp",
  "profil": "etudes",
  "specs": [
   [
    "Puce",
    "Snapdragon 8 Elite Gen 5"
   ],
   [
    "Stockage",
    "256 Go"
   ],
   [
    "Écran",
    "6,9 pouces"
   ],
   [
    "Dimensions",
    "78,1 × 163,6 × 7,9 mm"
   ],
   [
    "Poids",
    "214 g"
   ]
  ],
  "schematic": {
   "categorie": "smartphone",
   "largeur": 78.1,
   "epaisseur": 7.9,
   "poids": 0.214,
   "vues": [
    "face",
    "profil",
    "dessus"
   ],
   "hauteur": 163.6,
   "diagonale": 6.9
  },
  "specExplainers": [
   {
    "spec": "stockage",
    "valeur": 256,
    "verdict": "Donnée constructeur."
   }
  ]
 },
 {
  "slug": "samsung-galaxy-s26",
  "categorie": "smartphones",
  "marque": "Samsung",
  "produit": "Samsung Galaxy S26",
  "titre": "Samsung Galaxy S26 : fiche et plan coté",
  "chapo": "Samsung Galaxy S26 : Exynos 2600, 167 g.",
  "auteur": "La rédaction",
  "date": "2026-12-08",
  "prix": 999,
  "note": null,
  "notes": {},
  "forts": [],
  "faibles": [],
  "verdict": "Pas encore testé par Cote.",
  "citation": "",
  "description": "Samsung Galaxy S26 : Exynos 2600, 167 g.\n\nFiche établie à partir des données constructeur, sans test de notre part. Le prix est indicatif : vérifiez-le chez le marchand.",
  "liens": [
   "samsung galaxy s26"
  ],
  "image": "assets/img/samsung-galaxy-s26.webp",
  "profil": "etudes",
  "specs": [
   [
    "Puce",
    "Exynos 2600"
   ],
   [
    "Stockage",
    "256 Go"
   ],
   [
    "Écran",
    "6,3 pouces"
   ],
   [
    "Dimensions",
    "71,7 × 149,6 × 7,2 mm"
   ],
   [
    "Poids",
    "167 g"
   ]
  ],
  "schematic": {
   "categorie": "smartphone",
   "largeur": 71.7,
   "epaisseur": 7.2,
   "poids": 0.167,
   "vues": [
    "face",
    "profil",
    "dessus"
   ],
   "hauteur": 149.6,
   "diagonale": 6.3
  },
  "specExplainers": [
   {
    "spec": "stockage",
    "valeur": 256,
    "verdict": "Donnée constructeur."
   }
  ]
 },
 {
  "slug": "fairphone-6",
  "categorie": "smartphones",
  "marque": "Fairphone",
  "produit": "Fairphone 6",
  "titre": "Fairphone 6 : fiche et plan coté",
  "chapo": "Fairphone 6 : Snapdragon 7s Gen 3, 193 g.",
  "auteur": "La rédaction",
  "date": "2026-12-07",
  "prix": 599,
  "note": null,
  "notes": {},
  "forts": [],
  "faibles": [],
  "verdict": "Pas encore testé par Cote.",
  "citation": "",
  "description": "Fairphone 6 : Snapdragon 7s Gen 3, 193 g.\n\nFiche établie à partir des données constructeur, sans test de notre part. Le prix est indicatif : vérifiez-le chez le marchand.",
  "liens": [
   "fairphone 6"
  ],
  "image": "assets/img/fairphone-6.webp",
  "profil": "etudes",
  "specs": [
   [
    "Puce",
    "Snapdragon 7s Gen 3"
   ],
   [
    "Stockage",
    "256 Go"
   ],
   [
    "Écran",
    "6,31 pouces"
   ],
   [
    "Dimensions",
    "73,3 × 156,5 × 9,6 mm"
   ],
   [
    "Poids",
    "193 g"
   ]
  ],
  "schematic": {
   "categorie": "smartphone",
   "largeur": 73.3,
   "epaisseur": 9.6,
   "poids": 0.193,
   "vues": [
    "face",
    "profil",
    "dessus"
   ],
   "hauteur": 156.5,
   "diagonale": 6.31
  },
  "specExplainers": [
   {
    "spec": "stockage",
    "valeur": 256,
    "verdict": "Donnée constructeur."
   }
  ]
 },
 {
  "slug": "apple-ipad-air-11-m4",
  "categorie": "tablettes",
  "marque": "Apple",
  "produit": "Apple iPad Air 11 M4",
  "titre": "Apple iPad Air 11 M4 : fiche et plan coté",
  "chapo": "Apple iPad Air 11 M4 : Apple M4, 464 g.",
  "auteur": "La rédaction",
  "date": "2026-12-06",
  "prix": 669,
  "note": null,
  "notes": {},
  "forts": [],
  "faibles": [],
  "verdict": "Pas encore testé par Cote.",
  "citation": "",
  "description": "Apple iPad Air 11 M4 : Apple M4, 464 g.\n\nFiche établie à partir des données constructeur, sans test de notre part. Le prix est indicatif : vérifiez-le chez le marchand.",
  "liens": [
   "apple ipad air 11 m4"
  ],
  "image": "assets/img/apple-ipad-air-11-m4.webp",
  "profil": "etudes",
  "specs": [
   [
    "Puce",
    "Apple M4"
   ],
   [
    "Stockage",
    "128 Go"
   ],
   [
    "Écran",
    "11 pouces"
   ],
   [
    "Dimensions",
    "178,5 × 247,6 × 6,1 mm"
   ],
   [
    "Poids",
    "464 g"
   ]
  ],
  "schematic": {
   "categorie": "tablette",
   "largeur": 178.5,
   "epaisseur": 6.1,
   "poids": 0.464,
   "vues": [
    "face",
    "profil",
    "dessus"
   ],
   "hauteur": 247.6,
   "diagonale": 11.0
  },
  "specExplainers": [
   {
    "spec": "stockage",
    "valeur": 128,
    "verdict": "Donnée constructeur."
   }
  ]
 },
 {
  "slug": "apple-ipad-11-a16",
  "categorie": "tablettes",
  "marque": "Apple",
  "produit": "Apple iPad 11 A16",
  "titre": "Apple iPad 11 A16 : fiche et plan coté",
  "chapo": "Apple iPad 11 A16 : Apple A16, 477 g.",
  "auteur": "La rédaction",
  "date": "2026-12-05",
  "prix": 409,
  "note": null,
  "notes": {},
  "forts": [],
  "faibles": [],
  "verdict": "Pas encore testé par Cote.",
  "citation": "",
  "description": "Apple iPad 11 A16 : Apple A16, 477 g.\n\nFiche établie à partir des données constructeur, sans test de notre part. Le prix est indicatif : vérifiez-le chez le marchand.",
  "liens": [
   "apple ipad 11 a16"
  ],
  "image": "assets/img/apple-ipad-11-a16.webp",
  "profil": "etudes",
  "specs": [
   [
    "Puce",
    "Apple A16"
   ],
   [
    "Stockage",
    "128 Go"
   ],
   [
    "Écran",
    "11 pouces"
   ],
   [
    "Dimensions",
    "179,5 × 248,6 × 7 mm"
   ],
   [
    "Poids",
    "477 g"
   ]
  ],
  "schematic": {
   "categorie": "tablette",
   "largeur": 179.5,
   "epaisseur": 7.0,
   "poids": 0.477,
   "vues": [
    "face",
    "profil",
    "dessus"
   ],
   "hauteur": 248.6,
   "diagonale": 11.0
  },
  "specExplainers": [
   {
    "spec": "stockage",
    "valeur": 128,
    "verdict": "Donnée constructeur."
   }
  ]
 },
 {
  "slug": "apple-ipad-pro-13-m5",
  "categorie": "tablettes",
  "marque": "Apple",
  "produit": "Apple iPad Pro 13 M5",
  "titre": "Apple iPad Pro 13 M5 : fiche et plan coté",
  "chapo": "Apple iPad Pro 13 M5 : Apple M5, 579 g.",
  "auteur": "La rédaction",
  "date": "2026-12-04",
  "prix": 1449,
  "note": null,
  "notes": {},
  "forts": [],
  "faibles": [],
  "verdict": "Pas encore testé par Cote.",
  "citation": "",
  "description": "Apple iPad Pro 13 M5 : Apple M5, 579 g.\n\nFiche établie à partir des données constructeur, sans test de notre part. Le prix est indicatif : vérifiez-le chez le marchand.",
  "liens": [
   "apple ipad pro 13 m5"
  ],
  "image": "assets/img/apple-ipad-pro-13-m5.webp",
  "profil": "etudes",
  "specs": [
   [
    "Puce",
    "Apple M5"
   ],
   [
    "Stockage",
    "256 Go"
   ],
   [
    "Écran",
    "13 pouces"
   ],
   [
    "Dimensions",
    "215,5 × 281,6 × 5,1 mm"
   ],
   [
    "Poids",
    "579 g"
   ]
  ],
  "schematic": {
   "categorie": "tablette",
   "largeur": 215.5,
   "epaisseur": 5.1,
   "poids": 0.579,
   "vues": [
    "face",
    "profil",
    "dessus"
   ],
   "hauteur": 281.6,
   "diagonale": 13.0
  },
  "specExplainers": [
   {
    "spec": "stockage",
    "valeur": 256,
    "verdict": "Donnée constructeur."
   }
  ]
 },
 {
  "slug": "apple-ipad-mini-a17-pro",
  "categorie": "tablettes",
  "marque": "Apple",
  "produit": "Apple iPad mini A17 Pro",
  "titre": "Apple iPad mini A17 Pro : fiche et plan coté",
  "chapo": "Apple iPad mini A17 Pro : Apple A17 Pro, 293 g.",
  "auteur": "La rédaction",
  "date": "2026-12-03",
  "prix": 609,
  "note": null,
  "notes": {},
  "forts": [],
  "faibles": [],
  "verdict": "Pas encore testé par Cote.",
  "citation": "",
  "description": "Apple iPad mini A17 Pro : Apple A17 Pro, 293 g.\n\nFiche établie à partir des données constructeur, sans test de notre part. Le prix est indicatif : vérifiez-le chez le marchand.",
  "liens": [
   "apple ipad mini a17 pro"
  ],
  "image": "assets/img/apple-ipad-mini-a17-pro.webp",
  "profil": "etudes",
  "specs": [
   [
    "Puce",
    "Apple A17 Pro"
   ],
   [
    "Stockage",
    "128 Go"
   ],
   [
    "Écran",
    "8,3 pouces"
   ],
   [
    "Dimensions",
    "134,8 × 195,4 × 6,3 mm"
   ],
   [
    "Poids",
    "293 g"
   ]
  ],
  "schematic": {
   "categorie": "tablette",
   "largeur": 134.8,
   "epaisseur": 6.3,
   "poids": 0.293,
   "vues": [
    "face",
    "profil",
    "dessus"
   ],
   "hauteur": 195.4,
   "diagonale": 8.3
  },
  "specExplainers": [
   {
    "spec": "stockage",
    "valeur": 128,
    "verdict": "Donnée constructeur."
   }
  ]
 },
 {
  "slug": "samsung-galaxy-tab-s10-fe",
  "categorie": "tablettes",
  "marque": "Samsung",
  "produit": "Samsung Galaxy Tab S10 FE",
  "titre": "Samsung Galaxy Tab S10 FE : fiche et plan coté",
  "chapo": "Samsung Galaxy Tab S10 FE : Exynos 1580, 497 g.",
  "auteur": "La rédaction",
  "date": "2026-12-02",
  "prix": 579,
  "note": null,
  "notes": {},
  "forts": [],
  "faibles": [],
  "verdict": "Pas encore testé par Cote.",
  "citation": "",
  "description": "Samsung Galaxy Tab S10 FE : Exynos 1580, 497 g.\n\nFiche établie à partir des données constructeur, sans test de notre part. Le prix est indicatif : vérifiez-le chez le marchand.",
  "liens": [
   "samsung galaxy tab s10 fe"
  ],
  "image": "assets/img/samsung-galaxy-tab-s10-fe.webp",
  "profil": "etudes",
  "specs": [
   [
    "Puce",
    "Exynos 1580"
   ],
   [
    "Stockage",
    "128 Go"
   ],
   [
    "Écran",
    "10,9 pouces"
   ],
   [
    "Dimensions",
    "165,8 × 254,3 × 6 mm"
   ],
   [
    "Poids",
    "497 g"
   ]
  ],
  "schematic": {
   "categorie": "tablette",
   "largeur": 165.8,
   "epaisseur": 6.0,
   "poids": 0.497,
   "vues": [
    "face",
    "profil",
    "dessus"
   ],
   "hauteur": 254.3,
   "diagonale": 10.9
  },
  "specExplainers": [
   {
    "spec": "stockage",
    "valeur": 128,
    "verdict": "Donnée constructeur."
   }
  ]
 },
 {
  "slug": "apple-studio-display",
  "categorie": "ecrans",
  "marque": "Apple",
  "produit": "Apple Studio Display",
  "titre": "Apple Studio Display : fiche et plan coté",
  "chapo": "Apple Studio Display : 5 120 × 2 880 px, 6,3 kg.",
  "auteur": "La rédaction",
  "date": "2026-12-20",
  "prix": 1699,
  "note": null,
  "notes": {},
  "forts": [],
  "faibles": [],
  "verdict": "Pas encore testé par Cote.",
  "citation": "",
  "description": "Apple Studio Display : 5 120 × 2 880 px, 6,3 kg.\n\nFiche établie à partir des données constructeur, sans test de notre part. Le prix est indicatif : vérifiez-le chez le marchand.",
  "liens": [
   "apple studio display"
  ],
  "image": "assets/img/apple-studio-display.webp",
  "profil": "etudes",
  "specs": [
   [
    "Définition",
    "5 120 × 2 880 px"
   ],
   [
    "Fréquence",
    "60 Hz"
   ],
   [
    "Écran",
    "27 pouces"
   ],
   [
    "Dimensions",
    "623 × 478 × 31 mm"
   ],
   [
    "Poids",
    "6,3 kg"
   ]
  ],
  "schematic": {
   "categorie": "moniteur",
   "largeur": 623.0,
   "epaisseur": 31.0,
   "poids": 6.3,
   "vues": [
    "face",
    "profil",
    "dessus"
   ],
   "hauteur": 478.0,
   "diagonale": 27.0,
   "profondeur": 168,
   "ratio": 1.7777777777777777
  },
  "specExplainers": [
   {
    "spec": "frequence",
    "valeur": 60,
    "verdict": "Donnée constructeur."
   }
  ]
 },
 {
  "slug": "dell-ultrasharp-u2725qe",
  "categorie": "ecrans",
  "marque": "Dell",
  "produit": "Dell UltraSharp U2725QE",
  "titre": "Dell UltraSharp U2725QE : fiche et plan coté",
  "chapo": "Dell UltraSharp U2725QE : 3 840 × 2 160 px, 6,6 kg.",
  "auteur": "La rédaction",
  "date": "2026-12-19",
  "prix": 599,
  "note": null,
  "notes": {},
  "forts": [],
  "faibles": [],
  "verdict": "Pas encore testé par Cote.",
  "citation": "",
  "description": "Dell UltraSharp U2725QE : 3 840 × 2 160 px, 6,6 kg.\n\nFiche établie à partir des données constructeur, sans test de notre part. Le prix est indicatif : vérifiez-le chez le marchand.",
  "liens": [
   "dell ultrasharp u2725qe"
  ],
  "image": "assets/img/dell-ultrasharp-u2725qe.webp",
  "profil": "etudes",
  "specs": [
   [
    "Définition",
    "3 840 × 2 160 px"
   ],
   [
    "Fréquence",
    "120 Hz"
   ],
   [
    "Écran",
    "27 pouces"
   ],
   [
    "Dimensions",
    "611 × 455 × 50 mm"
   ],
   [
    "Poids",
    "6,6 kg"
   ]
  ],
  "schematic": {
   "categorie": "moniteur",
   "largeur": 611.0,
   "epaisseur": 50.0,
   "poids": 6.6,
   "vues": [
    "face",
    "profil",
    "dessus"
   ],
   "hauteur": 455.0,
   "diagonale": 27.0,
   "profondeur": 185,
   "ratio": 1.7777777777777777
  },
  "specExplainers": [
   {
    "spec": "frequence",
    "valeur": 120,
    "verdict": "Donnée constructeur."
   }
  ]
 },
 {
  "slug": "dell-ultrasharp-u2424h",
  "categorie": "ecrans",
  "marque": "Dell",
  "produit": "Dell UltraSharp U2424H",
  "titre": "Dell UltraSharp U2424H : fiche et plan coté",
  "chapo": "Dell UltraSharp U2424H : 1 920 × 1 080 px, 5,5 kg.",
  "auteur": "La rédaction",
  "date": "2026-12-18",
  "prix": 229,
  "note": null,
  "notes": {},
  "forts": [],
  "faibles": [],
  "verdict": "Pas encore testé par Cote.",
  "citation": "",
  "description": "Dell UltraSharp U2424H : 1 920 × 1 080 px, 5,5 kg.\n\nFiche établie à partir des données constructeur, sans test de notre part. Le prix est indicatif : vérifiez-le chez le marchand.",
  "liens": [
   "dell ultrasharp u2424h"
  ],
  "image": "assets/img/dell-ultrasharp-u2424h.webp",
  "profil": "etudes",
  "specs": [
   [
    "Définition",
    "1 920 × 1 080 px"
   ],
   [
    "Fréquence",
    "120 Hz"
   ],
   [
    "Écran",
    "23,8 pouces"
   ],
   [
    "Dimensions",
    "538 × 440 × 45 mm"
   ],
   [
    "Poids",
    "5,5 kg"
   ]
  ],
  "schematic": {
   "categorie": "moniteur",
   "largeur": 538.0,
   "epaisseur": 45.0,
   "poids": 5.5,
   "vues": [
    "face",
    "profil",
    "dessus"
   ],
   "hauteur": 440.0,
   "diagonale": 23.8,
   "profondeur": 180,
   "ratio": 1.7777777777777777
  },
  "specExplainers": [
   {
    "spec": "frequence",
    "valeur": 120,
    "verdict": "Donnée constructeur."
   }
  ]
 },
 {
  "slug": "asus-proart-pa278cv",
  "categorie": "ecrans",
  "marque": "Asus",
  "produit": "Asus ProArt PA278CV",
  "titre": "Asus ProArt PA278CV : fiche et plan coté",
  "chapo": "Asus ProArt PA278CV : 2 560 × 1 440 px, 7,3 kg.",
  "auteur": "La rédaction",
  "date": "2026-12-17",
  "prix": 329,
  "note": null,
  "notes": {},
  "forts": [],
  "faibles": [],
  "verdict": "Pas encore testé par Cote.",
  "citation": "",
  "description": "Asus ProArt PA278CV : 2 560 × 1 440 px, 7,3 kg.\n\nFiche établie à partir des données constructeur, sans test de notre part. Le prix est indicatif : vérifiez-le chez le marchand.",
  "liens": [
   "asus proart pa278cv"
  ],
  "image": "assets/img/asus-proart-pa278cv.webp",
  "profil": "etudes",
  "specs": [
   [
    "Définition",
    "2 560 × 1 440 px"
   ],
   [
    "Fréquence",
    "75 Hz"
   ],
   [
    "Écran",
    "27 pouces"
   ],
   [
    "Dimensions",
    "615 × 450 × 50 mm"
   ],
   [
    "Poids",
    "7,3 kg"
   ]
  ],
  "schematic": {
   "categorie": "moniteur",
   "largeur": 615.0,
   "epaisseur": 50.0,
   "poids": 7.3,
   "vues": [
    "face",
    "profil",
    "dessus"
   ],
   "hauteur": 450.0,
   "diagonale": 27.0,
   "profondeur": 227,
   "ratio": 1.7777777777777777
  },
  "specExplainers": [
   {
    "spec": "frequence",
    "valeur": 75,
    "verdict": "Donnée constructeur."
   }
  ]
 },
 {
  "slug": "sony-wh-1000xm6",
  "categorie": "audio",
  "marque": "Sony",
  "produit": "Sony WH-1000XM6",
  "titre": "Sony WH-1000XM6 : fiche et plan coté",
  "chapo": "Sony WH-1000XM6 : Circum-aural, 254 g.",
  "auteur": "La rédaction",
  "date": "2026-12-16",
  "prix": 449,
  "note": null,
  "notes": {},
  "forts": [],
  "faibles": [],
  "verdict": "Pas encore testé par Cote.",
  "citation": "",
  "description": "Sony WH-1000XM6 : Circum-aural, 254 g.\n\nFiche établie à partir des données constructeur, sans test de notre part. Le prix est indicatif : vérifiez-le chez le marchand.",
  "liens": [
   "sony wh-1000xm6"
  ],
  "image": "assets/img/sony-wh-1000xm6.webp",
  "profil": "etudes",
  "specs": [
   [
    "Type",
    "Circum-aural"
   ],
   [
    "Autonomie annoncée",
    "30 h"
   ],
   [
    "Dimensions",
    "180 × 210 × 80 mm"
   ],
   [
    "Poids",
    "254 g"
   ]
  ],
  "schematic": {
   "categorie": "casque",
   "largeur": 180.0,
   "epaisseur": 80.0,
   "poids": 0.254,
   "vues": [
    "face",
    "profil"
   ],
   "hauteur": 210.0
  },
  "specExplainers": [
   {
    "spec": "autonomie",
    "valeur": 30,
    "verdict": "Donnée constructeur."
   }
  ]
 },
 {
  "slug": "bose-quietcomfort-ultra-2",
  "categorie": "audio",
  "marque": "Bose",
  "produit": "Bose QuietComfort Ultra 2",
  "titre": "Bose QuietComfort Ultra 2 : fiche et plan coté",
  "chapo": "Bose QuietComfort Ultra 2 : Circum-aural, 250 g.",
  "auteur": "La rédaction",
  "date": "2026-12-15",
  "prix": 449,
  "note": null,
  "notes": {},
  "forts": [],
  "faibles": [],
  "verdict": "Pas encore testé par Cote.",
  "citation": "",
  "description": "Bose QuietComfort Ultra 2 : Circum-aural, 250 g.\n\nFiche établie à partir des données constructeur, sans test de notre part. Le prix est indicatif : vérifiez-le chez le marchand.",
  "liens": [
   "bose quietcomfort ultra 2"
  ],
  "image": "assets/img/bose-quietcomfort-ultra-2.webp",
  "profil": "etudes",
  "specs": [
   [
    "Type",
    "Circum-aural"
   ],
   [
    "Autonomie annoncée",
    "30 h"
   ],
   [
    "Dimensions",
    "170 × 195 × 80 mm"
   ],
   [
    "Poids",
    "250 g"
   ]
  ],
  "schematic": {
   "categorie": "casque",
   "largeur": 170.0,
   "epaisseur": 80.0,
   "poids": 0.25,
   "vues": [
    "face",
    "profil"
   ],
   "hauteur": 195.0
  },
  "specExplainers": [
   {
    "spec": "autonomie",
    "valeur": 30,
    "verdict": "Donnée constructeur."
   }
  ]
 },
 {
  "slug": "apple-airpods-max",
  "categorie": "audio",
  "marque": "Apple",
  "produit": "Apple AirPods Max",
  "titre": "Apple AirPods Max : fiche et plan coté",
  "chapo": "Apple AirPods Max : Circum-aural, 386 g.",
  "auteur": "La rédaction",
  "date": "2026-12-14",
  "prix": 579,
  "note": null,
  "notes": {},
  "forts": [],
  "faibles": [],
  "verdict": "Pas encore testé par Cote.",
  "citation": "",
  "description": "Apple AirPods Max : Circum-aural, 386 g.\n\nFiche établie à partir des données constructeur, sans test de notre part. Le prix est indicatif : vérifiez-le chez le marchand.",
  "liens": [
   "apple airpods max"
  ],
  "image": "assets/img/apple-airpods-max.webp",
  "profil": "etudes",
  "specs": [
   [
    "Type",
    "Circum-aural"
   ],
   [
    "Autonomie annoncée",
    "20 h"
   ],
   [
    "Dimensions",
    "168,6 × 187,3 × 83,4 mm"
   ],
   [
    "Poids",
    "386 g"
   ]
  ],
  "schematic": {
   "categorie": "casque",
   "largeur": 168.6,
   "epaisseur": 83.4,
   "poids": 0.386,
   "vues": [
    "face",
    "profil"
   ],
   "hauteur": 187.3
  },
  "specExplainers": [
   {
    "spec": "autonomie",
    "valeur": 20,
    "verdict": "Donnée constructeur."
   }
  ]
 },
 {
  "slug": "sennheiser-momentum-4",
  "categorie": "audio",
  "marque": "Sennheiser",
  "produit": "Sennheiser Momentum 4",
  "titre": "Sennheiser Momentum 4 : fiche et plan coté",
  "chapo": "Sennheiser Momentum 4 : Circum-aural, 293 g.",
  "auteur": "La rédaction",
  "date": "2026-12-13",
  "prix": 299,
  "note": null,
  "notes": {},
  "forts": [],
  "faibles": [],
  "verdict": "Pas encore testé par Cote.",
  "citation": "",
  "description": "Sennheiser Momentum 4 : Circum-aural, 293 g.\n\nFiche établie à partir des données constructeur, sans test de notre part. Le prix est indicatif : vérifiez-le chez le marchand.",
  "liens": [
   "sennheiser momentum 4"
  ],
  "image": "assets/img/sennheiser-momentum-4.webp",
  "profil": "etudes",
  "specs": [
   [
    "Type",
    "Circum-aural"
   ],
   [
    "Autonomie annoncée",
    "60 h"
   ],
   [
    "Dimensions",
    "185 × 200 × 80 mm"
   ],
   [
    "Poids",
    "293 g"
   ]
  ],
  "schematic": {
   "categorie": "casque",
   "largeur": 185.0,
   "epaisseur": 80.0,
   "poids": 0.293,
   "vues": [
    "face",
    "profil"
   ],
   "hauteur": 200.0
  },
  "specExplainers": [
   {
    "spec": "autonomie",
    "valeur": 60,
    "verdict": "Donnée constructeur."
   }
  ]
 },
 {
  "slug": "apple-airpods-pro-3",
  "categorie": "audio",
  "marque": "Apple",
  "produit": "Apple AirPods Pro 3",
  "titre": "Apple AirPods Pro 3 : fiche et plan coté",
  "chapo": "Apple AirPods Pro 3 : Intra-auriculaires (boîtier), 44 g.",
  "auteur": "La rédaction",
  "date": "2026-12-12",
  "prix": 249,
  "note": null,
  "notes": {},
  "forts": [],
  "faibles": [],
  "verdict": "Pas encore testé par Cote.",
  "citation": "",
  "description": "Apple AirPods Pro 3 : Intra-auriculaires (boîtier), 44 g.\n\nFiche établie à partir des données constructeur, sans test de notre part. Le prix est indicatif : vérifiez-le chez le marchand.",
  "liens": [
   "apple airpods pro 3"
  ],
  "image": "assets/img/apple-airpods-pro-3.webp",
  "profil": "etudes",
  "specs": [
   [
    "Type",
    "Intra-auriculaires (boîtier)"
   ],
   [
    "Autonomie annoncée",
    "8 h"
   ],
   [
    "Dimensions",
    "62,2 × 47,2 × 21,8 mm"
   ],
   [
    "Poids",
    "44 g"
   ]
  ],
  "schematic": {
   "categorie": "ecouteurs",
   "largeur": 62.2,
   "epaisseur": 21.8,
   "poids": 0.044,
   "vues": [
    "face",
    "profil",
    "dessus"
   ],
   "hauteur": 47.2
  },
  "specExplainers": [
   {
    "spec": "autonomie",
    "valeur": 8,
    "verdict": "Donnée constructeur."
   }
  ]
 },
 {
  "slug": "apple-airpods-4",
  "categorie": "audio",
  "marque": "Apple",
  "produit": "Apple AirPods 4",
  "titre": "Apple AirPods 4 : fiche et plan coté",
  "chapo": "Apple AirPods 4 : Ouverts (boîtier), 32,3 g.",
  "auteur": "La rédaction",
  "date": "2026-12-11",
  "prix": 149,
  "note": null,
  "notes": {},
  "forts": [],
  "faibles": [],
  "verdict": "Pas encore testé par Cote.",
  "citation": "",
  "description": "Apple AirPods 4 : Ouverts (boîtier), 32,3 g.\n\nFiche établie à partir des données constructeur, sans test de notre part. Le prix est indicatif : vérifiez-le chez le marchand.",
  "liens": [
   "apple airpods 4"
  ],
  "image": "assets/img/apple-airpods-4.webp",
  "profil": "etudes",
  "specs": [
   [
    "Type",
    "Ouverts (boîtier)"
   ],
   [
    "Autonomie annoncée",
    "5 h"
   ],
   [
    "Dimensions",
    "50,1 × 46,2 × 21,2 mm"
   ],
   [
    "Poids",
    "32,3 g"
   ]
  ],
  "schematic": {
   "categorie": "ecouteurs",
   "largeur": 50.1,
   "epaisseur": 21.2,
   "poids": 0.0323,
   "vues": [
    "face",
    "profil",
    "dessus"
   ],
   "hauteur": 46.2
  },
  "specExplainers": [
   {
    "spec": "autonomie",
    "valeur": 5,
    "verdict": "Donnée constructeur."
   }
  ]
 },
 {
  "slug": "google-pixel-buds-pro-2",
  "categorie": "audio",
  "marque": "Google",
  "produit": "Google Pixel Buds Pro 2",
  "titre": "Google Pixel Buds Pro 2 : fiche et plan coté",
  "chapo": "Google Pixel Buds Pro 2 : Intra-auriculaires (boîtier), 65 g.",
  "auteur": "La rédaction",
  "date": "2026-12-10",
  "prix": 249,
  "note": null,
  "notes": {},
  "forts": [],
  "faibles": [],
  "verdict": "Pas encore testé par Cote.",
  "citation": "",
  "description": "Google Pixel Buds Pro 2 : Intra-auriculaires (boîtier), 65 g.\n\nFiche établie à partir des données constructeur, sans test de notre part. Le prix est indicatif : vérifiez-le chez le marchand.",
  "liens": [
   "google pixel buds pro 2"
  ],
  "image": "assets/img/google-pixel-buds-pro-2.webp",
  "profil": "etudes",
  "specs": [
   [
    "Type",
    "Intra-auriculaires (boîtier)"
   ],
   [
    "Autonomie annoncée",
    "8 h"
   ],
   [
    "Dimensions",
    "63,3 × 50 × 25 mm"
   ],
   [
    "Poids",
    "65 g"
   ]
  ],
  "schematic": {
   "categorie": "ecouteurs",
   "largeur": 63.3,
   "epaisseur": 25.0,
   "poids": 0.065,
   "vues": [
    "face",
    "profil",
    "dessus"
   ],
   "hauteur": 50.0
  },
  "specExplainers": [
   {
    "spec": "autonomie",
    "valeur": 8,
    "verdict": "Donnée constructeur."
   }
  ]
 }
];
COTE.articles.forEach(function (a) { a.specExplainers = a.specExplainers.filter(function (e) { return (COTE.echelles[a.schematic.categorie] || {})[e.spec]; }); });

/* Page « À propos » (méthodologie, indépendance). */
COTE.aPropos = {
  titre: "Des tests honnêtes, mesurés et cotés",
  chapo: "Cote est un magazine indépendant qui teste la tech comme on l’achète : avec un budget, des usages réels et l’envie de ne pas se tromper.",
  sections: [
    {
      titre: "Notre méthode",
      texte: ["Les fiches reprennent les données constructeur. Une note n’apparaît qu’après un test réel."]
    },
    {
      titre: "Notre indépendance",
      texte: [
                "Certains boutons « Voir l’offre » sont des liens d’affiliation : si vous achetez après avoir cliqué, Cote peut toucher une commission, sans surcoût pour vous. Cette commission ne dépend jamais de la note : un produit médiocre reste médiocre, même s’il rapporte."
      ]
    },
    {
      titre: "Notre barème",
      texte: [
        "La note sur 10 tient compte du prix. 9 et plus : exceptionnel. 8 : excellent. 7 : très bon, avec des compromis assumés. 6 : bon. En dessous : à éviter, sauf promotion très agressive. Les notes par critère détaillent ce qui fait monter ou baisser la note globale."
      ]
    },
    {
      titre: "Pourquoi des plans ?",
      texte: [
        "Parce qu’un « 14 pouces » ne dit rien de la place qu’il prend dans un sac. Chaque test inclut un plan coté à l’échelle, comme une planche d’ingénieur, avec une feuille A5 (148 × 210 mm) dessinée à la même échelle pour se repérer d’un coup d’œil."
      ]
    }
  ]
};
