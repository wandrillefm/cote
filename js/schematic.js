/* =============================================================================
   COTE — schematic.js : plans cotés façon dessin mécanique, en SVG, sans
   bibliothèque.
   -----------------------------------------------------------------------------
   - plan(el, article, { mini }) : planche complète (vues, cotes, repères,
     stylo Bic déplaçable, légende, comparaison) ou version réduite (accueil) ;
   - silhouette(article, echelle) : vignette légère (cartes, comparateur) ;
   - etalon() : le stylo Bic coté (page À propos) ;
   - erreur() : le petit plan de la page 404.
   Tout est calculé en millimètres puis converti en pixels (échelle s, px/mm) :
   les textes et les flèches gardent ainsi une taille fixe et lisible.
   Disposition des vues : projection européenne (face en haut à gauche,
   profil à sa droite, dessus en dessous), empilée sur petit écran.
   ============================================================================= */
var COTE = window.COTE || {};

COTE.schematic = (function () {
  'use strict';

  /* Stylo BIC Cristal Original, capuchon compris : 149 mm. C'est la valeur la
     plus citée ; selon les variantes, les fiches donnent de 147 à 150 mm. */
  const BIC_MM = 148;          // largeur d’une feuille A5
  const BIC_DIAM = 210;        // hauteur d’une feuille A5
  const MM_POUCE = 25.4;
  const PX_MM_REEL = 96 / 25.4;  // 1 mm ≈ 3,78 px CSS : le plan n'est jamais plus grand que nature
  const PIECE_2E = 8.5;          // masse d'une pièce de 2 € (g), pour situer les petits poids

  // Mise en page des planches (px) : marges, place des cotes, titres de vues.
  const MARGE = 20, GX = 64, GD = 24, ETIQ = 30, GY = 56;

  const anime = () => !!(COTE.anime && COTE.anime());
  const f1 = n => Math.round(n * 10) / 10;
  const somme = t => t.reduce((x, y) => x + y, 0);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

  /* ---------- Nombres et unités (format français) ---------- */
  const nf = (n, d) => n.toLocaleString('fr-FR', { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 });
  const decimales = v => (Math.round(v * 10) % 10 ? 1 : 0);

  function longueur(mm, unite) {
    if (unite === 'in') {
      const p = mm / MM_POUCE;
      return nf(p, p < 2 ? 2 : 1) + '″';
    }
    return nf(mm, decimales(mm)) + ' mm';
  }
  function diagonale(pouces, unite) {
    return unite === 'in' ? nf(pouces, decimales(pouces)) + '″' : longueur(pouces * MM_POUCE, 'mm');
  }
  function masse(kg) {
    const g = kg * 1000;
    return kg < 1 ? nf(g, decimales(g)) + ' g' : nf(kg, Math.round(kg * 100) % 10 ? 2 : 1) + ' kg';
  }
  function enBics(mm) {
    const n = mm / BIC_MM;
    return nf(n, 1) + ' × la largeur d’une A5';
  }
  const FORMATS = { l: longueur, d: diagonale };
  const largeurTexte = t => t.length * 7.3; // police mono 12 px : 0,6 em par caractère

  /* ---------- Crayon : convertit des mm (repère de la vue) en px ---------- */
  function stylo(ox, oy, s) {
    const X = x => f1(ox + x * s), Y = y => f1(oy + y * s), L = v => f1(v * s);
    return {
      rect(x, y, w, h, r) {
        r = Math.max(0, Math.min(r || 0, w / 2, h / 2));
        if (L(r) < 0.5) return `M${X(x)} ${Y(y)}H${X(x + w)}V${Y(y + h)}H${X(x)}Z`;
        const R = L(r);
        return `M${X(x + r)} ${Y(y)}H${X(x + w - r)}A${R} ${R} 0 0 1 ${X(x + w)} ${Y(y + r)}V${Y(y + h - r)}`
          + `A${R} ${R} 0 0 1 ${X(x + w - r)} ${Y(y + h)}H${X(x + r)}A${R} ${R} 0 0 1 ${X(x)} ${Y(y + h - r)}`
          + `V${Y(y + r)}A${R} ${R} 0 0 1 ${X(x + r)} ${Y(y)}Z`;
      },
      ligne(x1, y1, x2, y2) { return `M${X(x1)} ${Y(y1)}L${X(x2)} ${Y(y2)}`; },
      ellipse(cx, cy, rx, ry) {
        const RX = L(rx), RY = L(ry);
        return `M${X(cx - rx)} ${Y(cy)}A${RX} ${RY} 0 1 0 ${X(cx + rx)} ${Y(cy)}A${RX} ${RY} 0 1 0 ${X(cx - rx)} ${Y(cy)}Z`;
      },
      cercle(cx, cy, r) { return this.ellipse(cx, cy, r, r); },
      /** chemin('M', x, y, 'C', x1, y1, …) : chaque paire de nombres est un point en mm. */
      chemin() {
        let out = '', paire = [];
        for (const v of arguments) {
          if (typeof v === 'string') out += v;
          else {
            paire.push(v);
            if (paire.length === 2) { out += X(paire[0]) + ' ' + Y(paire[1]) + ' '; paire = []; }
          }
        }
        return out.trim();
      }
    };
  }

  /* ---------- Modèles de produits ----------
     Chaque vue : taille (mm) et dessin → liste de [type de trait, chemin].
     Types : contour (arête visible), detail (trait fin), cache (arête cachée,
     en tirets), plein (masque ce qui est derrière). */

  /** Dalle active depuis sa diagonale et son format : largeur = d·r / √(r² + 1). */
  function dalle(pouces, ratio) {
    const d = pouces * MM_POUCE, l = d * ratio / Math.hypot(ratio, 1);
    return { l: l, h: l / ratio };
  }
  /** Retrait horizontal d'un bord arrondi (rayon r) à la hauteur y. */
  const retrait = (r, y) => (y >= r ? 0 : r - Math.sqrt(r * r - (r - y) * (r - y)));

  const ecranLaptop = d => {
    const e = dalle(d.diagonale, d.ratio || 1.6);
    return { x: (d.largeur - e.l) / 2, y: d.profondeur - e.h - 7, w: e.l, h: e.h };
  };

  /** Smartphones et tablettes : un « galet » plat, mêmes vues, proportions différentes. */
  function ardoise(o) {
    const ecran = d => {
      const b = d.bordure != null ? d.bordure : o.bordure;
      return { x: b, y: b, w: d.largeur - 2 * b, h: d.hauteur - 2 * b };
    };
    return {
      principale: 'face',
      ecran: ecran,
      vues: {
        face: {
          titre: 'Vue de face', taille: d => [d.largeur, d.hauteur],
          dessin: (p, d) => {
            const W = d.largeur, H = d.hauteur, r = W * o.rayon, e = ecran(d);
            return [
              ['contour', p.rect(0, 0, W, H, r)],
              ['detail', p.rect(e.x, e.y, e.w, e.h, Math.max(r - e.x, 1))],
              ['detail', o.camera === 'poincon' ? p.cercle(W / 2, e.y + 4.2, 1.6) : p.cercle(W - e.x / 2, H / 2, 1.1)]
            ];
          }
        },
        profil: {
          titre: 'Vue de profil', taille: d => [d.epaisseur, d.hauteur],
          dessin: (p, d) => {
            const T = d.epaisseur, H = d.hauteur;
            return [
              ['contour', p.rect(0, 0, T, H, T * 0.45)],
              ['detail', p.rect(T * 0.3, H * 0.18, T * 0.4, H * 0.1, T * 0.2)],  // touches de volume
              ['detail', p.rect(T * 0.3, H * 0.32, T * 0.4, H * 0.06, T * 0.2)]   // bouton marche
            ];
          }
        },
        dessus: {
          titre: 'Vue de dessus', taille: d => [d.largeur, d.epaisseur],
          dessin: (p, d) => {
            const W = d.largeur, T = d.epaisseur;
            return [
              ['contour', p.rect(0, 0, W, T, T * 0.45)],
              ['detail', p.ligne(W * 0.16, 0, W * 0.16, T)],   // coupures d'antenne
              ['detail', p.ligne(W * 0.84, 0, W * 0.84, T)]
            ];
          }
        }
      },
      cotes: [
        { rep: 'A', nom: 'Largeur', champ: 'largeur', vue: 'face', sens: 'h' },
        { rep: 'B', nom: 'Hauteur', champ: 'hauteur', vue: 'face', sens: 'v' },
        { rep: 'C', nom: 'Épaisseur', champ: 'epaisseur', vue: 'profil', sens: 'h' },
        { rep: 'D', nom: 'Diagonale', champ: 'diagonale', vue: 'face', sens: 'diag' }
      ]
    };
  }

  /** Moniteur : dalle + pied. La hauteur et la profondeur incluent le pied. */
  const panneau = d => {
    const e = dalle(d.diagonale, d.ratio || 16 / 9), b = (d.largeur - e.l) / 2;
    return { e: e, b: b, h: e.h + b + Math.max(b * 2.2, 14) };
  };

  const MODELES = {
    laptop: {
      principale: 'dessus',
      ecran: ecranLaptop,
      vues: {
        face: {
          titre: 'Vue de face', taille: d => [d.largeur, d.epaisseur],
          dessin: (p, d) => {
            const W = d.largeur, T = d.epaisseur, j = T * 0.42; // j : jonction capot / base
            return [
              ['contour', p.rect(0, 0, W, T, T * 0.3)],
              ['detail', p.ligne(T * 0.3, j, W - T * 0.3, j)],
              ['detail', p.rect(W / 2 - 16, j - 1, 32, 2, 1)]   // encoche d'ouverture
            ];
          }
        },
        profil: {
          titre: 'Vue de profil', taille: d => [d.profondeur, d.epaisseur],
          dessin: (p, d) => {
            const D = d.profondeur, T = d.epaisseur, j = T * 0.42, yb = j + (T - j) / 2;
            return [
              ['contour', p.rect(0, 0, D, T, T * 0.3)],
              ['detail', p.ligne(T * 0.3, j, D - T * 0.3, j)],
              ['detail', p.rect(D * 0.14, yb - 1.3, 8.4, 2.6, 1.3)],        // USB-C
              ['detail', p.rect(D * 0.14 + 12, yb - 1.3, 8.4, 2.6, 1.3)],   // USB-C
              ['detail', p.cercle(D * 0.78, yb, 1.75)]                        // jack 3,5 mm
            ];
          }
        },
        dessus: {
          titre: 'Vue de dessus', taille: d => [d.largeur, d.profondeur],
          dessin: (p, d) => {
            const W = d.largeur, D = d.profondeur, e = ecranLaptop(d);
            return [
              ['contour', p.rect(0, 0, W, D, 9)],
              ['detail', p.ligne(12, 6, W - 12, 6)],          // charnière (arrière)
              ['detail', p.cercle(W / 2, D / 2, 8)],           // logo
              ['cache', p.rect(e.x, e.y, e.w, e.h, 3)]         // dalle sous le capot : arête cachée
            ];
          }
        },
        // Vignette (cartes) : ouvert, vu de face, plus parlant qu'un capot fermé.
        vignette: {
          taille: d => [d.largeur * 1.06, d.profondeur * 0.92 + d.epaisseur * 0.6],
          coteX: d => [d.largeur * 0.03, d.largeur * 1.03],
          dessin: (p, d) => {
            const W = d.largeur, H = d.profondeur * 0.92, b = d.epaisseur * 0.6, m = W * 0.03;
            const e = dalle(d.diagonale, d.ratio || 1.6), ex = m + (W - e.l) / 2, ey = Math.max(4, (H - e.h) * 0.35);
            return [
              ['contour', p.rect(m, 0, W, H, 7)],
              ['detail', p.rect(ex, ey, e.l, Math.min(e.h, H - ey - 4), 2)],
              ['detail', p.cercle(m + W / 2, ey / 2, 1.2)],
              ['contour', p.chemin('M', 0, H, 'L', W + 2 * m, H, 'L', W + 2 * m - 5, H + b, 'L', 5, H + b, 'Z')],
              ['detail', p.ligne(m + W / 2 - 18, H + b * 0.35, m + W / 2 + 18, H + b * 0.35)]
            ];
          }
        }
      },
      cotes: [
        { rep: 'A', nom: 'Largeur', champ: 'largeur', vue: 'dessus', sens: 'h' },
        { rep: 'B', nom: 'Profondeur', champ: 'profondeur', vue: 'dessus', sens: 'v' },
        { rep: 'C', nom: 'Épaisseur', champ: 'epaisseur', vue: 'profil', sens: 'v' },
        { rep: 'D', nom: 'Diagonale', champ: 'diagonale', vue: 'dessus', sens: 'diag' }
      ]
    },

    smartphone: ardoise({ rayon: 0.13, bordure: 1.7, camera: 'poincon' }),
    tablette: ardoise({ rayon: 0.09, bordure: 8, camera: 'tranche' }),

    moniteur: {
      principale: 'face',
      ecran: d => { const P = panneau(d); return { x: P.b, y: P.b, w: P.e.l, h: P.e.h }; },
      vues: {
        face: {
          titre: 'Vue de face', taille: d => [d.largeur, d.hauteur],
          dessin: (p, d) => {
            const W = d.largeur, H = d.hauteur, P = panneau(d), pied = 18;
            return [
              ['cache', p.rect(W / 2 - 34, P.h * 0.4, 68, P.h * 0.6, 4)],   // colonne, derrière la dalle
              ['contour', p.rect(0, 0, W, P.h, 5)],
              ['detail', p.rect(P.b, P.b, P.e.l, P.e.h, 1.5)],
              ['contour', p.rect(W / 2 - 34, P.h, 68, H - P.h - pied, 0)],
              ['contour', p.rect(W / 2 - 140, H - pied, 280, pied, 6)]
            ];
          }
        },
        profil: {
          titre: 'Vue de profil', taille: d => [d.profondeur, d.hauteur],
          dessin: (p, d) => {
            const D = d.profondeur, H = d.hauteur, P = panneau(d), T = d.epaisseur, x0 = D * 0.58, pied = 18;
            return [
              ['contour', p.rect(x0, 0, T, P.h, 4)],
              ['contour', p.chemin('M', x0, P.h * 0.42, 'L', D * 0.22, H - pied, 'M', D * 0.22 + 46, H - pied, 'L', x0, P.h * 0.72)],
              ['contour', p.rect(0, H - pied, D, pied, 6)]
            ];
          }
        },
        dessus: {
          titre: 'Vue de dessus', taille: d => [d.largeur, d.profondeur],
          dessin: (p, d) => {
            const W = d.largeur, D = d.profondeur, T = d.epaisseur, y0 = D * 0.58;
            return [
              ['cache', p.rect(W / 2 - 140, 0, 280, D, 10)],   // pied, en partie sous la dalle
              ['contour plein', p.rect(0, y0, W, T, 4)]
            ];
          }
        }
      },
      cotes: [
        { rep: 'A', nom: 'Largeur', champ: 'largeur', vue: 'face', sens: 'h' },
        { rep: 'B', nom: 'Hauteur (pied)', champ: 'hauteur', vue: 'face', sens: 'v' },
        { rep: 'C', nom: 'Profondeur (pied)', champ: 'profondeur', vue: 'profil', sens: 'h' },
        { rep: 'D', nom: 'Diagonale', champ: 'diagonale', vue: 'face', sens: 'diag' }
      ]
    },

    casque: {
      principale: 'face',
      vues: {
        face: {
          titre: 'Vue de face', taille: d => [d.largeur, d.hauteur],
          dessin: (p, d) => {
            const W = d.largeur, H = d.hauteur, cw = Math.min(d.epaisseur * 0.55, W * 0.26), ch = H * 0.47, y = H - ch, k = -y / 3;
            return [
              ['contour', p.rect(0, y, cw, ch, cw * 0.45)],
              ['contour', p.rect(W - cw, y, cw, ch, cw * 0.45)],
              ['detail', p.ligne(cw * 0.62, y + 9, cw * 0.62, H - 9)],          // coussinets
              ['detail', p.ligne(W - cw * 0.62, y + 9, W - cw * 0.62, H - 9)],
              ['contour', p.chemin('M', cw * 0.5, y, 'C', cw * 0.05, k, W - cw * 0.05, k, W - cw * 0.5, y)],  // arceau
              ['detail', p.chemin('M', cw * 0.5 + 7, y, 'C', cw * 0.05 + 12, k + 14, W - cw * 0.05 - 12, k + 14, W - cw * 0.5 - 7, y)]
            ];
          }
        },
        profil: {
          titre: 'Vue de profil', taille: d => [d.epaisseur, d.hauteur],
          dessin: (p, d) => {
            const D = d.epaisseur, H = d.hauteur, ch = H * 0.47, y = H - ch;
            return [
              ['contour', p.rect(D / 2 - 4, 0, 8, y + 6, 4)],                              // arceau vu de côté
              ['detail', p.ligne(D / 2 - 4, y * 0.62, D / 2 + 4, y * 0.62)],               // glissière
              ['contour plein', p.rect(0, y, D, ch, D * 0.46)],
              ['detail', p.rect(D * 0.16, y + ch * 0.14, D * 0.68, ch * 0.72, D * 0.32)]  // coussinet
            ];
          }
        }
      },
      cotes: [
        { rep: 'A', nom: 'Largeur', champ: 'largeur', vue: 'face', sens: 'h' },
        { rep: 'B', nom: 'Hauteur', champ: 'hauteur', vue: 'face', sens: 'v' },
        { rep: 'C', nom: 'Épaisseur', champ: 'epaisseur', vue: 'profil', sens: 'h' }
      ]
    },

    ecouteurs: {
      principale: 'face',
      vues: {
        face: {
          titre: 'Vue de face', taille: d => [d.largeur, d.hauteur],
          dessin: (p, d) => {
            const W = d.largeur, H = d.hauteur, r = Math.min(W, H) * 0.4, j = H * 0.36;
            return [
              ['cache', p.ellipse(W * 0.3, H * 0.52, W * 0.14, H * 0.28)],   // écouteurs rangés
              ['cache', p.ellipse(W * 0.7, H * 0.52, W * 0.14, H * 0.28)],
              ['contour', p.rect(0, 0, W, H, r)],
              ['detail', p.ligne(retrait(r, j), j, W - retrait(r, j), j)],   // couvercle
              ['detail', p.cercle(W / 2, H * 0.62, 0.9)]                      // voyant
            ];
          }
        },
        profil: {
          titre: 'Vue de profil', taille: d => [d.epaisseur, d.hauteur],
          dessin: (p, d) => {
            const T = d.epaisseur, H = d.hauteur, r = T * 0.45, j = H * 0.36;
            return [
              ['contour', p.rect(0, 0, T, H, r)],
              ['detail', p.ligne(retrait(r, j), j, T - retrait(r, j), j)],
              ['detail', p.rect(T * 0.08, j - 2.5, 3, 5, 1)]                  // charnière
            ];
          }
        },
        dessus: {
          titre: 'Vue de dessus', taille: d => [d.largeur, d.epaisseur],
          dessin: (p, d) => [['contour', p.rect(0, 0, d.largeur, d.epaisseur, d.epaisseur * 0.48)]]
        }
      },
      cotes: [
        { rep: 'A', nom: 'Largeur', champ: 'largeur', vue: 'face', sens: 'h' },
        { rep: 'B', nom: 'Hauteur', champ: 'hauteur', vue: 'face', sens: 'v' },
        { rep: 'C', nom: 'Épaisseur', champ: 'epaisseur', vue: 'profil', sens: 'h' }
      ]
    }
  };

  /* Produits comparables sur un même plan (mêmes vues). */
  const FAMILLE = { laptop: 'laptop', smartphone: 'ardoise', tablette: 'ardoise', moniteur: 'moniteur', casque: 'casque', ecouteurs: 'ecouteurs' };

  /* ---------- Briques SVG ---------- */
  function traits(liste, sansTrace) {
    return liste.map(([k, d]) => {
      const cls = k.split(' ').map(x => 'k-' + x).join(' ');
      const trace = !sansTrace && k.indexOf('cache') < 0 ? ' pathLength="1"' : '';
      return `<path class="${cls}"${trace} d="${d}"/>`;
    }).join('');
  }

  /** Axes de symétrie (trait mixte). */
  function axes(x, y, w, h) {
    const cx = f1(x + w / 2), cy = f1(y + h / 2), e = 10;
    return `<path class="axe" d="M${f1(x - e)} ${cy}H${f1(x + w + e)}M${cx} ${f1(y - e)}V${f1(y + h + e)}"/>`;
  }

  /** Flèche pleine : pointe en (x, y), orientée vers deg (0 = droite, 90 = bas). */
  function fleche(x, y, deg, k) {
    const t = deg * Math.PI / 180, c = Math.cos(t), s = Math.sin(t), L = 7 * (k || 1), w = 2.5 * (k || 1);
    const bx = x - c * L, by = y - s * L;
    return `M${f1(x)} ${f1(y)}L${f1(bx - s * w)} ${f1(by + c * w)}L${f1(bx + s * w)} ${f1(by - c * w)}Z`;
  }

  function repere(lettre, x, y) {
    return `<g class="repere" transform="translate(${f1(x)} ${f1(y)})"><g class="repere__in"><circle r="10"/><text y="4" text-anchor="middle">${lettre}</text></g></g>`;
  }

  function texteCote(c, n, unite) {
    return (c.sens === 'diag' ? FORMATS.d : FORMATS.l)(n, unite);
  }

  /** Assemble une cote : lignes d'attache, ligne de cote, flèches, valeur, repère. */
  function groupe(c, val, ext, ligne, fleches, texte, bx, by) {
    return `<g class="cote" data-rep="${c.rep}">`
      + `<path class="cote__ext" d="${ext}"/><path class="cote__ligne" d="${ligne}"/>`
      + `<path class="cote__fleches" d="${fleches}"/><path class="cote__zone" d="${ligne}"/>`
      + texte.replace('<text ', `<text data-n="${val}" data-f="${c.sens === 'diag' ? 'd' : 'l'}" `)
      + repere(c.rep, bx, by) + '</g>';
  }

  /** Cote horizontale, sous la vue. Flèches à l'extérieur si la cote est trop courte. */
  function coteH(c, val, x1, x2, yBord, texte) {
    const y = f1(yBord + 26), dedans = x2 - x1 >= 24;
    x1 = f1(x1); x2 = f1(x2);
    const ext = `M${x1} ${f1(yBord + 4)}V${f1(y + 6)}M${x2} ${f1(yBord + 4)}V${f1(y + 6)}`;
    const ligne = dedans ? `M${x1} ${y}H${x2}` : `M${f1(x1 - 16)} ${y}H${f1(x2 + 16)}`;
    const fl = dedans ? fleche(x1, y, 180) + fleche(x2, y, 0) : fleche(x1, y, 0) + fleche(x2, y, 180);
    const mx = f1((x1 + x2) / 2);
    const t = `<text class="cote__val" x="${mx}" y="${f1(y - 7)}" text-anchor="middle">${texte}</text>`;
    return groupe(c, val, ext, ligne, fl, t, mx - largeurTexte(texte) / 2 - 16, y - 11);
  }

  /** Cote verticale, à gauche de la vue, valeur écrite le long de la ligne. */
  function coteV(c, val, xBord, y1, y2, texte) {
    const x = f1(xBord - 26), dedans = y2 - y1 >= 24;
    y1 = f1(y1); y2 = f1(y2);
    const ext = `M${f1(xBord - 4)} ${y1}H${f1(x - 6)}M${f1(xBord - 4)} ${y2}H${f1(x - 6)}`;
    const ligne = dedans ? `M${x} ${y1}V${y2}` : `M${x} ${f1(y1 - 16)}V${f1(y2 + 16)}`;
    const fl = dedans ? fleche(x, y1, 270) + fleche(x, y2, 90) : fleche(x, y1, 90) + fleche(x, y2, 270);
    const my = f1((y1 + y2) / 2), tx = f1(x - 7);
    const t = `<text class="cote__val" x="${tx}" y="${my}" text-anchor="middle" transform="rotate(-90 ${tx} ${my})">${texte}</text>`;
    return groupe(c, val, ext, ligne, fl, t, x - 11, my - largeurTexte(texte) / 2 - 16);
  }

  /** Cote de la diagonale d'écran, d'un coin à l'autre de la dalle. */
  function coteDiag(c, val, ex, ey, ew, eh, texte) {
    const xa = f1(ex), ya = f1(ey + eh), xb = f1(ex + ew), yb = f1(ey);
    const ang = Math.atan2(yb - ya, xb - xa), deg = ang * 180 / Math.PI;
    const nx = Math.sin(ang), ny = -Math.cos(ang);              // normale, côté « au-dessus »
    const mx = (xa + xb) / 2, my = (ya + yb) / 2;
    // Valeur décalée vers le haut de la diagonale : elle ne tombe pas sur le croisement des axes.
    const k = largeurTexte(texte) / 2 + 22;
    const tx = f1(mx + Math.cos(ang) * k + nx * 7), ty = f1(my + Math.sin(ang) * k + ny * 7);
    const d = largeurTexte(texte) / 2 + 20;
    const t = `<text class="cote__val" x="${tx}" y="${ty}" text-anchor="middle" transform="rotate(${f1(deg)} ${tx} ${ty})">${texte}</text>`;
    return groupe(c, val, '', `M${xa} ${ya}L${xb} ${yb}`, fleche(xa, ya, deg + 180) + fleche(xb, yb, deg), t,
      mx - Math.cos(ang) * d + nx * 4, my - Math.sin(ang) * d + ny * 4);
  }

  /* Symbole de la méthode européenne (premier dièdre) : cône tronqué + sa vue de gauche. */
  function symboleProjection(x, y) {
    const rond = r => `M${x + 26 - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;
    return `<path class="cartouche__trait" d="M${x} ${y - 3}V${y + 3}L${x + 14} ${y + 6}V${y - 6}Z${rond(6)}${rond(3)}"/>`;
  }

  /** Cartouche (bas à droite) : produit, échelle, unité, date, planche, masse. */
  function cartouche(a, x, y, w, ech, st, planche) {
    const H = 104, l1 = y + 28, l2 = y + 54, l3 = y + 80, c1 = x + w * 0.37, c2 = x + w * 0.63;
    const date = a.date.split('-').reverse().join('/');
    const T = (tx, ty, txt, cls) => `<text class="${cls || 'cartouche__txt'}" x="${f1(tx)}" y="${f1(ty)}">${txt}</text>`;
    return `<g class="cartouche"><path class="cartouche__trait" d="M${x} ${y}h${w}v${H}h${-w}ZM${x} ${l1}h${w}M${x} ${l2}h${w}M${x} ${l3}h${w}M${f1(c1)} ${l2}V${l3}M${f1(c2)} ${l2}V${l3}"/>`
      + T(x + 10, y + 18, 'COTE · LABO D’ESSAI', 'cartouche__txt cartouche__txt--fort')
      + `<text class="cartouche__txt" x="${x + w - 10}" y="${y + 18}" text-anchor="end">PLANCHE ${planche}</text>`
      + T(x + 10, l1 + 18, esc(a.produit), 'cartouche__produit')
      + T(x + 10, l2 + 17, 'ÉCH. ' + ech) + T(c1 + 8, l2 + 17, 'UNITÉ ' + (st.unite === 'in' ? 'po' : 'mm')) + T(c2 + 8, l2 + 17, date)
      + `<g class="cartouche__masse" data-rep="E">${repere('E', x + 20, l3 + 12)}${T(x + 38, l3 + 16, 'MASSE ' + masse(a.schematic.poids))}</g>`
      + symboleProjection(x + w - 44, l3 + 12) + '</g>';
  }

  /* ---------- Construction de la planche ---------- */
  function vuesDe(a, mini) {
    const M = MODELES[a.schematic.categorie];
    if (mini) return [M.principale];
    const voulues = a.schematic.vues || ['face', 'profil', 'dessus'];
    return ['face', 'profil', 'dessus'].filter(v => M.vues[v] && voulues.indexOf(v) >= 0);
  }

  /** Construit le SVG d'une planche de largeur W px. b : produit comparé (pointillés). */
  function construire(a, b, st, W, mini, planche) {
    const MA = MODELES[a.schematic.categorie], MB = b ? MODELES[b.schematic.categorie] : null;
    const vues = vuesDe(a, mini);
    const T = {};
    vues.forEach(v => {
      const ta = MA.vues[v].taille(a.schematic);
      const tb = MB && MB.vues[v] ? MB.vues[v].taille(b.schematic) : [0, 0];
      T[v] = { a: ta, w: Math.max(ta[0], tb[0]), h: Math.max(ta[1], tb[1]) };
    });

    // Échelle : la plus grande possible qui tienne en largeur et en hauteur, jamais plus grand que nature.
    const hMax = mini ? Math.min(380, W * 0.62) : (W < 640 ? 760 : 600);
    const grille = {}, pile = {};
    vues.forEach((v, i) => {
      pile[v] = [0, i];
      grille[v] = v === 'face' ? [0, 0] : v === 'profil' ? [1, 0] : [0, 1];
    });
    // Titre de vue : « VUE DE PROFIL », ou « PROFIL » si la vue est trop étroite. La colonne garde au moins la place du titre court.
    const court = v => MA.vues[v].titre.replace(/^vue de /i, '');
    const largeurTitre = (v, plein) => largeurTexte((plein ? MA.vues[v].titre : court(v)) + (mini ? ' · ÉCH. ≈1:0,0' : '')) + 8;
    const essais = [grille, pile].map(places => {
      const cols = [], rows = [], titres = [], pleins = [];
      vues.forEach(v => {
        const [c, r] = places[v];
        cols[c] = Math.max(cols[c] || 0, T[v].w);
        rows[r] = Math.max(rows[r] || 0, T[v].h);
        titres[c] = Math.max(titres[c] || 0, largeurTitre(v));
        pleins[c] = Math.max(pleins[c] || 0, largeurTitre(v, true));
      });
      const echelle = surplus => Math.min(
        (W - 2 * MARGE - cols.length * (GX + GD) - surplus) / somme(cols),
        (hMax - rows.length * (ETIQ + GY)) / somme(rows),
        PX_MM_REEL
      );
      let s = echelle(0);
      // Place prise par les titres plus larges que leur vue : quelques passes suffisent à converger.
      for (let k = 0; k < 3; k++) s = echelle(somme(cols.map((c, i) => Math.max(0, titres[i] - c * s - GD))));
      if (!mini) s = Math.min(s, (W - 2 * MARGE - 24) / BIC_MM);
      return { places, cols, rows, titres, pleins, s: Math.max(s, 0.05) };
    });
    // La grille (vraie disposition de plan) l'emporte, sauf si l'empilement est nettement plus lisible.
    const L = essais[1].s > essais[0].s * 1.3 ? essais[1] : essais[0];
    const s = L.s;

    // Largeur de colonne : la vue et ses cotes, au moins le titre court ; le titre complet s'il reste de la place.
    let reste = W - 2 * MARGE - somme(L.cols.map((c, i) => GX + Math.max(c * s + GD, L.titres[i])));
    const largeurs = L.cols.map((c, i) => {
      const base = Math.max(c * s + GD, L.titres[i]), ajout = Math.max(0, L.pleins[i] - base);
      if (ajout > reste) return GX + base;
      reste -= ajout;
      return GX + Math.max(base, L.pleins[i]);
    });
    let x = (W - somme(largeurs)) / 2;
    const colX = largeurs.map(lc => { const cx = x + GX; x += lc; return cx; });
    let y = MARGE;
    const rowBas = L.rows.map(r => { y += ETIQ + r * s; const bas = y; y += GY; return bas; });

    const ratio = PX_MM_REEL / s;
    const ech = ratio < 1.05 ? '1:1' : '≈1:' + nf(ratio, ratio < 10 ? 1 : 0);
    let out = '';
    const pos = {};

    vues.forEach(v => {
      const [c, r] = L.places[v], px = colX[c], bas = rowBas[r];
      const [wa, ha] = T[v].a, oy = bas - ha * s;
      pos[v] = { x: px, y: oy, w: wa * s, h: ha * s, bas: bas };
      const suffixe = mini ? ' · ÉCH. ' + ech : '';
      const plein = MA.vues[v].titre + suffixe;
      const titre = (largeurTexte(plein) + 8 <= largeurs[c] - GX + 0.5 ? plein : court(v) + suffixe).toUpperCase();
      out += `<g class="vue" data-vue="${v}">`
        + `<text class="vue__titre" x="${f1(px)}" y="${f1(bas - T[v].h * s - 12)}">${titre}</text>`
        + axes(px, oy, wa * s, ha * s)
        + traits(MA.vues[v].dessin(stylo(px, oy, s), a.schematic));
      if (MB && MB.vues[v]) {
        const hb = MB.vues[v].taille(b.schematic)[1];
        out += `<g class="vue__b">${traits(MB.vues[v].dessin(stylo(px, bas - hb * s, s), b.schematic), true)}</g>`;
      }
      out += '</g>';
    });

    MA.cotes.forEach(c => {
      const P = pos[c.vue];
      if (!P) return;
      const val = a.schematic[c.champ], txt = texteCote(c, val, st.unite);
      if (c.sens === 'h') out += coteH(c, val, P.x, P.x + P.w, P.bas, txt);
      else if (c.sens === 'v') out += coteV(c, val, P.x, P.y, P.bas, txt);
      else {
        const e = MA.ecran(a.schematic);
        out += coteDiag(c, val, P.x + e.x * s, P.y + e.y * s, e.w * s, e.h * s, txt);
      }
    });

    // Bande du bas : place du stylo Bic (à gauche) et cartouche (à droite).
    let H = y, bic = null;
    if (!mini) {
      const CW = Math.min(300, W - 2 * MARGE), bandeBic = BIC_DIAM * s + 40;
      bic = { x: MARGE + 4, y: H };
      if (BIC_MM * s + CW + 3 * MARGE + 16 <= W) {
        out += cartouche(a, W - MARGE - CW, H, CW, ech, st, planche);
        H += Math.max(104, bandeBic) + MARGE;
      } else {
        H += bandeBic + 8;
        out += cartouche(a, W - MARGE - CW, H, CW, ech, st, planche);
        H += 104 + MARGE;
      }
    }

    const dims = MA.cotes.map(c => c.nom.toLowerCase() + ' ' + (c.sens === 'diag' ? diagonale(a.schematic[c.champ], 'in') + ' (' + diagonale(a.schematic[c.champ], 'mm') + ')' : longueur(a.schematic[c.champ], 'mm')));
    const aria = `Plan coté : ${a.produit}. ${dims.join(', ')}, masse ${masse(a.schematic.poids)}.` + (b ? ` Comparé en pointillés à : ${b.produit}.` : '');
    const svg = `<svg class="plan-svg${mini ? ' plan-svg--mini' : ''}" viewBox="0 0 ${W} ${f1(H)}" width="${W}" height="${f1(H)}" role="img" aria-label="${esc(aria)}" focusable="false">${out}</svg>`;
    return { svg: svg, s: s, W: W, H: H, bic: bic };
  }

  /* ---------- Stylo Bic (bouton HTML posé sur la planche, dessiné en mm) ---------- */
  function bicSVG() {
    return `<svg viewBox="-1 -1 ${BIC_MM + 2} ${BIC_DIAM + 2}" aria-hidden="true" focusable="false"><path class="contour" d="M0 0H130L148 18V210H0Z"/><path class="detail" d="M130 0V18H148"/></svg>`;
  }

  /* ---------- Planche interactive ---------- */
  function coque(a, M, rivaux) {
    const items = M.cotes.concat([{ rep: 'E', nom: 'Masse' }]);
    const options = rivaux.map(r => `<option value="${r.slug}">${esc(r.produit)}</option>`).join('');
    return `<div class="plan-controls">
        <div class="seg" role="group" aria-label="Unité des cotes">
          <button type="button" class="seg__btn" data-unite="mm" aria-pressed="true">mm</button>
          <button type="button" class="seg__btn" data-unite="in" aria-pressed="false">pouces</button>
        </div>
        ${rivaux.length ? `<label class="field field--inline"><span class="field__label">Comparer avec</span><span class="select-wrap"><select class="select plan-cmp"><option value="">Aucun produit</option>${options}</select></span></label>` : ''}
        <p class="plan-bic" aria-live="polite"></p>
      </div>
      <div class="plan-layout">
        <div class="plan-sheet">
          <div class="plan-sheet__dessin"></div>
          <button type="button" class="bic" aria-label="Feuille A5 à l’échelle. Déplacez-la à la souris, au doigt ou avec les flèches du clavier.">${bicSVG()}<span class="bic__label" aria-hidden="true">A5 · 148 × 210 MM</span></button>
        </div>
        <aside class="legende" aria-label="Légende du plan">
          <p class="legende__titre">Légende</p>
          <ul class="legende__liste">${items.map(c => `<li><button type="button" class="legende__item" data-rep="${c.rep}" aria-pressed="false"><span class="bulle" aria-hidden="true">${c.rep}</span><span class="legende__nom">${c.nom}</span><span class="legende__val"></span></button></li>`).join('')}</ul>
          <p class="legende__cmp" hidden></p>
          <div class="legende__detail" aria-live="polite"></div>
        </aside>
      </div>
      <p class="plan-aide">Attrapez la feuille A5 pour la poser où vous voulez. Au clavier : Tab jusqu’à la feuille, puis les flèches (Maj pour aller plus vite).</p>`;
  }

  function plan(el, a, opts) {
    const mini = !!(opts && opts.mini);
    const M = MODELES[a.schematic.categorie];
    const st = { unite: 'mm', cmp: null, actif: null, epingle: false, bic: null };
    const articles = COTE.articles || [];
    const planche = String(articles.indexOf(a) + 1).padStart(2, '0');
    const rivaux = mini ? [] : articles.filter(x => x !== a && FAMILLE[x.schematic.categorie] === FAMILLE[a.schematic.categorie]);

    el.innerHTML = mini ? '<div class="plan-sheet plan-sheet--mini"><div class="plan-sheet__dessin"></div></div>' : coque(a, M, rivaux);
    const feuille = el.querySelector('.plan-sheet'), dessin = el.querySelector('.plan-sheet__dessin'), bic = el.querySelector('.bic');
    let res = null, largeur = 0, tl = null, declencheur = null;

    function rendre(animer) {
      const W = Math.round(dessin.clientWidth);
      if (!W) return;
      feuille.classList.remove('is-trace');
      largeur = W;
      res = construire(a, st.cmp, st, W, mini, planche);
      dessin.innerHTML = res.svg;
      if (!mini) { placerBic(); textes(); activer(st.actif); }
      if (animer) tracer();
    }

    /* Animation : tracé des traits, puis cotes, valeurs qui comptent, repères qui glissent. */
    function tracer() {
      if (!anime()) return;
      const g = window.gsap, svg = dessin.querySelector('svg');
      // Pas de transition CSS pendant le tracé : GSAP lirait des opacités en cours de transition (cotes restées à 0).
      feuille.classList.add('is-trace');
      tl = g.timeline({ paused: true, defaults: { ease: 'power2.inOut' }, onComplete: () => feuille.classList.remove('is-trace') });
      // clearProps : une fois apparues, les cotes reprennent l'opacité du CSS (atténuation à 35 % au survol).
      tl.fromTo(svg.querySelectorAll('[pathLength]'), { strokeDasharray: '1 2', strokeDashoffset: 1 },
        { strokeDashoffset: 0, duration: 1.6, stagger: { amount: 0.4 }, clearProps: 'strokeDasharray,strokeDashoffset' })
        .from(svg.querySelectorAll('.k-cache, .axe, .vue__titre'), { opacity: 0, duration: 0.5, clearProps: 'opacity' }, 0.7)
        .from(svg.querySelectorAll('.cote, .cartouche'), { opacity: 0, duration: 0.5, stagger: 0.12, clearProps: 'opacity' }, 1.2)
        .from(svg.querySelectorAll('.repere__in'), { x: -14, opacity: 0, duration: 0.6, ease: 'power3.out', stagger: 0.08, clearProps: 'opacity,transform' }, 1.5);
      svg.querySelectorAll('.cote__val[data-n]').forEach(t => {
        const fin = +t.dataset.n, fmt = FORMATS[t.dataset.f], o = { v: 0 };
        tl.to(o, { v: fin, duration: 0.9, ease: 'power2.out', onUpdate: () => { t.textContent = fmt(o.v, st.unite); } }, 1.2);
      });
      if (bic) tl.from(bic, { opacity: 0, duration: 0.6, clearProps: 'opacity' }, 1.8);
      declencheur = window.ScrollTrigger.create({ trigger: feuille, start: 'top 82%', once: true, onEnter: () => tl && tl.play() });
    }

    const ro = new ResizeObserver(() => {
      if (Math.abs(dessin.clientWidth - largeur) > 2) {
        if (tl) { tl.progress(1).kill(); tl = null; }
        if (declencheur) { declencheur.kill(); declencheur = null; }
        rendre(false);
      }
    });
    const detruire = () => { ro.disconnect(); if (tl) tl.kill(); if (declencheur) declencheur.kill(); };
    if (mini) {
      ro.observe(dessin);
      rendre(true);
      return { detruire };
    }

    /* --- Stylo Bic : glisser-déposer (souris, doigt) et flèches du clavier --- */
    function poserBic() {
      bic.style.transform = `translate(${f1(st.bic.fx * dessin.clientWidth)}px, ${f1(st.bic.fy * dessin.clientHeight)}px)`;
    }
    function placerBic() {
      bic.style.width = f1(BIC_MM * res.s * dessin.clientWidth / res.W) + 'px';
      if (!st.bic) st.bic = { fx: res.bic.x / res.W, fy: res.bic.y / res.H };
      poserBic();
    }
    function deplacer(fx, fy) {
      st.bic.fx = Math.min(Math.max(fx, 0), Math.max(0, 1 - bic.offsetWidth / dessin.clientWidth));
      st.bic.fy = Math.min(Math.max(fy, 0), Math.max(0, 1 - bic.offsetHeight / dessin.clientHeight));
      poserBic();
    }
    let drag = null;
    bic.addEventListener('pointerdown', e => {
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, fx: st.bic.fx, fy: st.bic.fy };
      bic.setPointerCapture(e.pointerId);
      bic.classList.add('is-drag');
    });
    bic.addEventListener('pointermove', e => {
      if (!drag || e.pointerId !== drag.id) return;
      deplacer(drag.fx + (e.clientX - drag.x) / dessin.clientWidth, drag.fy + (e.clientY - drag.y) / dessin.clientHeight);
    });
    const lacher = () => { drag = null; bic.classList.remove('is-drag'); };
    bic.addEventListener('pointerup', lacher);
    bic.addEventListener('pointercancel', lacher);
    bic.addEventListener('keydown', e => {
      const pas = e.shiftKey ? 40 : 8;
      const d = { ArrowLeft: [-pas, 0], ArrowRight: [pas, 0], ArrowUp: [0, -pas], ArrowDown: [0, pas] }[e.key];
      if (!d) return;
      e.preventDefault();
      deplacer(st.bic.fx + d[0] / dessin.clientWidth, st.bic.fy + d[1] / dessin.clientHeight);
    });

    /* --- Repères : survol ou toucher → la cote s'allume, le reste passe à 35 % --- */
    const boutons = Array.from(el.querySelectorAll('.legende__item'));
    function activer(rep) {
      st.actif = rep;
      const svg = dessin.querySelector('svg');
      if (!svg) return;
      svg.classList.toggle('has-actif', !!rep);
      feuille.classList.toggle('has-actif', !!rep);
      svg.querySelectorAll('.is-actif').forEach(n => n.classList.remove('is-actif'));
      if (rep) svg.querySelectorAll(rep === 'E' ? '[data-rep="E"], .vue' : `[data-rep="${rep}"]`).forEach(n => n.classList.add('is-actif'));
      boutons.forEach(b => {
        b.classList.toggle('is-actif', b.dataset.rep === rep);
        b.setAttribute('aria-pressed', String(b.dataset.rep === rep && st.epingle));
      });
      detail(rep);
    }
    function epingler(rep) {
      st.epingle = !!rep && !(st.epingle && st.actif === rep);
      activer(st.epingle ? rep : null);
    }
    dessin.addEventListener('pointerover', e => {
      const r = e.target.closest('[data-rep]');
      if (r && !st.epingle) activer(r.dataset.rep);
    });
    dessin.addEventListener('pointerout', e => {
      const r = e.target.closest('[data-rep]');
      if (r && !st.epingle && !r.contains(e.relatedTarget)) activer(null);
    });
    dessin.addEventListener('click', e => {
      const r = e.target.closest('[data-rep]');
      epingler(r ? r.dataset.rep : null);
    });
    boutons.forEach(b => {
      const survol = () => { if (!st.epingle) activer(b.dataset.rep); };
      const sortie = () => { if (!st.epingle) activer(null); };
      b.addEventListener('mouseenter', survol);
      b.addEventListener('focus', survol);
      b.addEventListener('mouseleave', sortie);
      b.addEventListener('blur', sortie);
      b.addEventListener('click', () => epingler(b.dataset.rep));
    });

    /* --- Textes : légende, détail, équivalences Bic, écarts de comparaison --- */
    function nomCote(rep) {
      return M.cotes.find(c => c.rep === rep) || { rep: 'E', nom: 'Masse', champ: 'poids', sens: 'masse' };
    }
    function valeur(c, prod, unite) {
      const v = prod.schematic[c.champ];
      if (v == null) return '—';
      return c.sens === 'masse' ? masse(v) : texteCote(c, v, unite);
    }
    function ecart(c) {
      const b = st.cmp, va = a.schematic[c.champ], vb = b && b.schematic[c.champ];
      if (vb == null) return '';
      const d = vb - va, signe = d > 0 ? '+' : d < 0 ? '−' : '±';
      const abs = Math.abs(d);
      const txt = c.sens === 'masse' ? masse(abs) : c.sens === 'diag' ? diagonale(abs, 'in') : longueur(abs, st.unite);
      return `${signe}${txt}`;
    }
    function detail(rep) {
      const box = el.querySelector('.legende__detail');
      if (!rep) { box.innerHTML = '<p class="legende__aide">Survolez ou touchez une cote pour l’isoler et lire le détail.</p>'; return; }
      const c = nomCote(rep), v = a.schematic[c.champ];
      let html = `<p class="legende__detail-nom"><span class="bulle" aria-hidden="true">${rep}</span>${c.nom}</p>`;
      if (c.sens === 'masse') {
        const equiv = v >= 0.5 ? `autant que ${nf(v, 1)} litre${v >= 2 ? 's' : ''} d’eau` : `le poids de ${nf(v * 1000 / PIECE_2E, 0)} pièces de 2 €`;
        html += `<p class="legende__detail-val">${masse(v)}</p><p>Soit ${equiv}.</p>`;
      } else if (c.sens === 'diag') {
        html += `<p class="legende__detail-val">${diagonale(v, 'in')} · ${diagonale(v, 'mm')}</p><p>Mesurée d’un coin à l’autre de la dalle, soit ${enBics(v * MM_POUCE)}.</p>`;
      } else {
        html += `<p class="legende__detail-val">${longueur(v, 'mm')} · ${longueur(v, 'in')}</p><p>Soit ${enBics(v)}.</p>`;
      }
      if (st.cmp) html += `<p class="legende__detail-cmp">${esc(st.cmp.produit)} : ${valeur(c, st.cmp, st.unite)} (${ecart(c)})</p>`;
      box.innerHTML = html;
    }
    function textes() {
      const d = a.schematic;
      el.querySelector('.plan-bic').textContent = d.diagonale
        ? `${nf(d.diagonale, decimales(d.diagonale))} pouces = ${diagonale(d.diagonale, 'mm')} = ${enBics(d.diagonale * MM_POUCE)}`
        : `Largeur ${longueur(d.largeur, 'mm')} = ${enBics(d.largeur)}`;
      boutons.forEach(b => { b.querySelector('.legende__val').textContent = valeur(nomCote(b.dataset.rep), a, st.unite); });
      const cmp = el.querySelector('.legende__cmp');
      cmp.hidden = !st.cmp;
      if (st.cmp) {
        const ecarts = M.cotes.concat([nomCote('E')]).map(c => `${c.nom.toLowerCase()} ${ecart(c)}`).filter(t => !/ $/.test(t));
        cmp.innerHTML = `<span class="trait-ex trait-ex--plein" aria-hidden="true"></span>${esc(a.produit)}<br>`
          + `<span class="trait-ex trait-ex--tirets" aria-hidden="true"></span>${esc(st.cmp.produit)}`
          + `<span class="legende__ecarts">Écarts : ${ecarts.join(' · ')}</span>`;
      }
    }

    /* --- Commandes : unités et comparaison --- */
    el.querySelectorAll('[data-unite]').forEach(btn => btn.addEventListener('click', () => {
      st.unite = btn.dataset.unite;
      el.querySelectorAll('[data-unite]').forEach(x => x.setAttribute('aria-pressed', String(x === btn)));
      rendre(false);
    }));
    const select = el.querySelector('.plan-cmp');
    if (select) select.addEventListener('change', () => {
      st.cmp = articles.find(x => x.slug === select.value) || null;
      rendre(false);
      if (st.cmp && anime()) window.gsap.from(dessin.querySelectorAll('.vue__b'), { opacity: 0, duration: 0.6 });
    });

    // Premier rendu une fois tout déclaré (légende, stylo, commandes).
    ro.observe(dessin);
    rendre(true);
    return { detruire };
  }

  /* ---------- Vignettes ---------- */
  function vueVignette(a) {
    const M = MODELES[a.schematic.categorie];
    return M.vues.vignette || M.vues[M.principale];
  }
  /** Taille (mm) de la vignette d'un produit. */
  function taille(a) { return vueVignette(a).taille(a.schematic); }

  /** Vignette. echelle (px/mm) facultative : pour comparer deux produits à la même échelle.
      avecCote : ajoute la ligne de cote de la largeur sous le dessin (la valeur s'écrit en HTML). */
  function silhouette(a, echelle, avecCote) {
    const V = vueVignette(a), [w, h] = V.taille(a.schematic), m = Math.max(w, h) * 0.04;
    let cote = '', bas = h + m;
    if (avecCote) {
      const [x0, x1] = V.coteX ? V.coteX(a.schematic) : [0, w], y = h + m * 2.2, t = m * 0.5;
      cote = `<path class="sil-cote" d="M${f1(x0)} ${f1(h + m * 0.6)}V${f1(y + t * 1.6)}M${f1(x1)} ${f1(h + m * 0.6)}V${f1(y + t * 1.6)}M${f1(x0)} ${f1(y)}H${f1(x1)}`
        + `M${f1(x0 - t)} ${f1(y + t)}L${f1(x0 + t)} ${f1(y - t)}M${f1(x1 - t)} ${f1(y + t)}L${f1(x1 + t)} ${f1(y - t)}"/>`;
      bas = y + t * 2.4;
    }
    const H = bas + m;
    const dim = echelle ? ` width="${f1((w + 2 * m) * echelle)}" height="${f1(H * echelle)}"` : '';
    return `<svg class="silhouette" viewBox="${f1(-m)} ${f1(-m)} ${f1(w + 2 * m)} ${f1(H)}"${dim} preserveAspectRatio="xMidYMid meet" aria-hidden="true" focusable="false">${traits(V.dessin(stylo(0, 0, 1), a.schematic), true)}${cote}</svg>`;
  }

  /** Stylo Bic seul, à l'échelle e (px/mm) : repère commun du comparateur. */
  function bic(e) {
    return bicSVG().replace('<svg ', `<svg class="bic-ref" width="${f1((BIC_MM + 2) * e)}" height="${f1((BIC_DIAM + 2) * e)}" `);
  }

  /** Le stylo Bic coté : l'étalon du magazine (page À propos). */
  function etalon() {
    const L = BIC_MM;
    const p = 'M0 -9V-25M' + L + ' -9V-25';
    return `<svg class="plan-svg etalon" style="max-width:320px" viewBox="-12 -34 ${L + 24} ${BIC_DIAM + 40}" role="img" aria-label="Feuille A5 cotée : 148 millimètres de large" focusable="false">`
      + ``
      + bicSVG().replace('<svg ', `<svg x="-1" y="-1" width="${L + 2}" height="${BIC_DIAM + 2}" `)
      + `<path class="cote__ext" d="${p}"/><path class="cote__ligne" d="M0 -20H${L}"/>`
      + `<path class="cote__fleches" d="${fleche(0, -20, 180, 0.45)}${fleche(L, -20, 0, 0.45)}"/>`
      + `<text class="cote__val" x="${L / 2}" y="-23" text-anchor="middle">148 mm</text></svg>`;
  }

  /** Petit plan de la page 404 (animé en CSS : fonctionne aussi sans GSAP). */
  function erreur() {
    return `<svg class="plan-svg plan-erreur" viewBox="0 0 640 330" role="img" aria-label="Plan technique d’une pièce dont il manque un morceau, cotée ERREUR 404" focusable="false">
      <path class="axe apparait" d="M80 170H470M210 80V260"/>
      <path class="k-contour trace-css" pathLength="1" d="M110 100H330L352 124L338 146L360 170L344 194L364 218L350 240H110Z"/>
      <path class="k-detail trace-css" pathLength="1" d="M178 170a32 32 0 1 0 64 0a32 32 0 1 0 -64 0"/>
      <path class="k-detail trace-css" pathLength="1" d="M110 122H134M110 218H134"/>
      <path class="k-cache apparait" d="M352 100H530V240H350"/>
      <g class="cote apparait">
        <path class="cote__ext" d="M110 94V40M530 94V40"/>
        <path class="cote__ligne" d="M110 50H530"/>
        <path class="cote__fleches" d="${fleche(110, 50, 180)}${fleche(530, 50, 0)}"/>
        <text class="cote__val cote__val--grand" x="320" y="40" text-anchor="middle">ERREUR 404</text>
      </g>
      <g class="cote apparait">
        <path class="cote__ligne" d="M233 147L290 96H420"/>
        <circle class="cote__point" cx="233" cy="147" r="3"/>
        <text class="cote__val" x="298" y="90">PAGE INTROUVABLE</text>
      </g>
      <g class="cartouche apparait">
        <path class="cartouche__trait" d="M370 262H630V322H370ZM370 292H630"/>
        <text class="cartouche__txt cartouche__txt--fort" x="382" y="283">PLANCHE INTROUVABLE</text>
        <text class="cartouche__txt" x="382" y="313">ÉCH. 1:404 · COTE</text>
      </g>
    </svg>`;
  }

  return { plan, silhouette, bic, taille, etalon, erreur, longueur, masse, BIC_MM };
})();
