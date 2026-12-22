/* =============================================================================
   COTE — liens.js : TOUS les liens externes du site (boutons « Voir l’offre »)
   -----------------------------------------------------------------------------
   MODIFIER UN LIEN EN 10 SECONDES
     1. Cherchez le produit ci-dessous (Ctrl+F / Cmd+F sur son nom).
     2. Remplacez l’URL située après « : » par la vôtre (lien d’affiliation).
     3. Enregistrez le fichier. C’est tout : rien d’autre à toucher.

   AJOUTER UN LIEN
     - Ajoutez une ligne au format   nom du lien: https://...
       (le nom, deux-points, une espace, puis l’URL complète).
     - Dans js/data.js, mettez ce nom dans le champ "liens" de l’article :
         liens: ["casque sony xm6"]
       Plusieurs marchands ? Un bouton par lien, nommé d’après le domaine
       (amazon.fr, fnac.com…) :
         liens: ["casque sony xm6", "casque sony xm6 fnac"]

   RÈGLES
     - Une ligne = un lien. Lignes vides et lignes commençant par # ignorées.
     - Majuscules, accents et espaces en trop ne comptent pas dans le nom.
     - Un nom introuvable n’affiche pas de bouton (avertissement dans la console).
     - Les URLs d’exemple (https://exemple.com/remplacer-moi) sont à remplacer.
   ============================================================================= */
const LIENS_TEXTE = `
# Une ligne = un lien. Format : nom: URL
# Exemple : casque sony xm6: https://fnac.com/casquesonyxm6

apple macbook air 13 m5: https://www.amazon.fr/s?k=Apple+MacBook+Air+13+M5
apple macbook neo: https://www.amazon.fr/s?k=Apple+MacBook+Neo
apple macbook pro 14 m5: https://www.amazon.fr/s?k=Apple+MacBook+Pro+14+M5
asus zenbook s 14: https://www.amazon.fr/s?k=Asus+Zenbook+S+14
lenovo yoga slim 7x: https://www.amazon.fr/s?k=Lenovo+Yoga+Slim+7x
asus rog zephyrus g16: https://www.amazon.fr/s?k=Asus+ROG+Zephyrus+G16
apple iphone 18 pro: https://www.amazon.fr/s?k=Apple+iPhone+18+Pro
apple iphone 18 pro max: https://www.amazon.fr/s?k=Apple+iPhone+18+Pro+Max
apple iphone 17: https://www.amazon.fr/s?k=Apple+iPhone+17
google pixel 11 pro: https://www.amazon.fr/s?k=Google+Pixel+11+Pro
google pixel 10a: https://www.amazon.fr/s?k=Google+Pixel+10a
samsung galaxy s26 ultra: https://www.amazon.fr/s?k=Samsung+Galaxy+S26+Ultra
samsung galaxy s26: https://www.amazon.fr/s?k=Samsung+Galaxy+S26
fairphone 6: https://www.amazon.fr/s?k=Fairphone+6
apple ipad air 11 m4: https://www.amazon.fr/s?k=Apple+iPad+Air+11+M4
apple ipad 11 a16: https://www.amazon.fr/s?k=Apple+iPad+11+A16
apple ipad pro 13 m5: https://www.amazon.fr/s?k=Apple+iPad+Pro+13+M5
apple ipad mini a17 pro: https://www.amazon.fr/s?k=Apple+iPad+mini+A17+Pro
samsung galaxy tab s10 fe: https://www.amazon.fr/s?k=Samsung+Galaxy+Tab+S10+FE
apple studio display: https://www.amazon.fr/s?k=Apple+Studio+Display
dell ultrasharp u2725qe: https://www.amazon.fr/s?k=Dell+UltraSharp+U2725QE
dell ultrasharp u2424h: https://www.amazon.fr/s?k=Dell+UltraSharp+U2424H
asus proart pa278cv: https://www.amazon.fr/s?k=Asus+ProArt+PA278CV
sony wh-1000xm6: https://www.amazon.fr/s?k=Sony+WH-1000XM6
bose quietcomfort ultra 2: https://www.amazon.fr/s?k=Bose+QuietComfort+Ultra+2
apple airpods max: https://www.amazon.fr/s?k=Apple+AirPods+Max
sennheiser momentum 4: https://www.amazon.fr/s?k=Sennheiser+Momentum+4
apple airpods pro 3: https://www.amazon.fr/s?k=Apple+AirPods+Pro+3
apple airpods 4: https://www.amazon.fr/s?k=Apple+AirPods+4
google pixel buds pro 2: https://www.amazon.fr/s?k=Google+Pixel+Buds+Pro+2
`;

/** Normalise un nom : minuscules, sans accents, espaces réduits. */
function normaliserNomLien(nom) {
  return String(nom).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
}

/** Table nom → URL, lue une seule fois. Seules les URLs http(s) sont acceptées. */
const LIENS = LIENS_TEXTE.split('\n').reduce(function (table, ligne) {
  ligne = ligne.trim();
  if (!ligne || ligne.charAt(0) === '#') return table;
  var i = ligne.indexOf(': ');
  var url = i > 0 ? ligne.slice(i + 2).trim() : '';
  if (!/^https?:\/\/\S+$/i.test(url)) {
    console.warn('[liens] Ligne ignorée, format attendu « nom: https://… » :', ligne);
    return table;
  }
  table[normaliserNomLien(ligne.slice(0, i))] = url;
  return table;
}, {});

/** Renvoie l’URL d’un lien, ou undefined (avec un avertissement) si le nom est absent. */
function getLien(nom) {
  var url = LIENS[normaliserNomLien(nom)];
  if (!url) console.warn('[liens] Aucun lien nommé « ' + nom + ' » : ajoutez-le dans js/liens.js');
  return url;
}
