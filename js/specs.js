/* =============================================================================
   COTE — specs.js : cartes « Comprendre les specs ».
   -----------------------------------------------------------------------------
   Pour chaque spec d'un article : la valeur en grand, une règle graduée avec
   les zones Juste / Confortable / Large / Pro (hachures + noms, jamais la seule
   couleur), un verdict d'une phrase calculé, les usages permis, une analogie
   dessinée et une ligne « Pour situer ». Les boutons de profil recalculent
   zones et verdicts ; un clic sur un palier montre ce qu'il permet.
   Les seuils viennent tous de COTE.echelles (js/data.js).
   API : COTE.specs.monter(conteneur, article) → { detruire }.
   ============================================================================= */
var COTE = window.COTE || {};

COTE.specs = (function () {
  'use strict';

  const ZONES = ['Insuffisant', 'Juste', 'Confortable', 'Large', 'Pro'];
  const anime = () => !!(COTE.anime && COTE.anime());
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const typo = s => (COTE.typo ? COTE.typo(s) : esc(s));
  const nf = (n, d) => n.toLocaleString('fr-FR', { minimumFractionDigits: d || 0, maximumFractionDigits: d == null ? 1 : d });
  const liste = t => new Intl.ListFormat('fr', { type: 'conjunction' }).format(t);
  const arrondi = x => Math.round(x * 1000) / 1000;
  const FINE = ' ', INSEC = ' ';

  /* ---------- Calculs ---------- */
  /** Fusionne l'échelle commune (data.js) et l'entrée de l'article (qui peut surcharger). */
  function resoudre(type, entree) {
    const base = COTE.echelles[type] && COTE.echelles[type][entree.spec];
    if (!base) { console.warn('[Cote] Pas d’échelle pour « ' + type + ' / ' + entree.spec + ' » dans COTE.echelles.'); return null; }
    return Object.assign({}, base, entree);
  }
  /** [nombre, unité] : 1 024 Go et plus s'écrivent en To. */
  const format = (v, unite) => (unite === 'Go' && v >= 1024 ? [nf(v / 1024), 'To'] : [nf(v), unite]);
  const texte = (v, unite) => format(v, unite).join(INSEC);
  /** Libellé court pour les graduations : l'unité seulement si elle est brève. */
  function etiquette(v, unite) {
    const [n, u] = format(v, unite);
    return u.length <= 2 ? n + INSEC + u : n;
  }
  /** Bornes de la règle : une demi-graduation de marge de part et d'autre. */
  function domaine(s) {
    const p = s.paliers, n = p.length;
    return s.echelle === 'log'
      ? [p[0] / Math.sqrt(p[1] / p[0]), p[n - 1] * Math.sqrt(p[n - 1] / p[n - 2])]
      : [p[0] - (p[1] - p[0]) / 2, p[n - 1] + (p[n - 1] - p[n - 2]) / 2];
  }
  /** Position (0–100 %) d'une valeur sur la règle, linéaire ou logarithmique. */
  function position(v, s, dom) {
    const t = s.echelle === 'log' ? Math.log(v / dom[0]) / Math.log(dom[1] / dom[0]) : (v - dom[0]) / (dom[1] - dom[0]);
    return Math.min(1, Math.max(0, t)) * 100;
  }
  /** Début des zones Juste, Confortable, Large, Pro pour un profil. */
  function seuils(s, profil) {
    const conseil = s.profils[profil] != null ? s.profils[profil] : s.profils.etudes;
    return s.facteurs.map(f => arrondi(conseil * f));
  }
  /** 0 Insuffisant · 1 Juste · 2 Confortable · 3 Large · 4 Pro */
  const zoneDe = (v, b) => b.filter(x => v >= x).length;

  const VERDICTS = [
    (v, p, c) => `${v}${FINE}: trop juste pour ${p}. Visez au moins ${c}.`,
    (v, p, c) => `${v}${FINE}: ça passe pour ${p}, mais sans marge${FINE}; ${c} serait plus confortable.`,
    (v, p) => `${v}${FINE}: confortable pour ${p}, avec de la marge pour durer.`,
    (v, p) => `${v}${FINE}: large pour ${p}, vous ne serez pas limité.`,
    (v, p) => `${v}${FINE}: niveau pro, bien au-delà du nécessaire pour ${p}.`
  ];
  function verdict(s, profil) {
    const b = seuils(s, profil), p = COTE.profils.find(x => x.id === profil) || COTE.profils[1];
    return VERDICTS[zoneDe(s.valeur, b)](texte(s.valeur, s.unite), p.pour, texte(b[1], s.unite));
  }

  /* ---------- Pictogrammes d'usage (24 × 24, traits) ---------- */
  const ICONES = {
    onglets: 'M3 8h18v12H3zM3 8V5h6v3M9 5h6v3',
    photo: 'M4 8h4l2-3h4l2 3h4v11H4zM12 10.5a3 3 0 1 0 0 6a3 3 0 1 0 0-6',
    manette: 'M7 9h10a4 4 0 0 1 4 4v1a3 3 0 0 1-5.2 2L14 14h-4l-1.8 2A3 3 0 0 1 3 14v-1a4 4 0 0 1 4-4zM8 11v4M6 13h4M15.5 12h.01M17.5 14h.01',
    vm: 'M3 4h12v9H3zM9 11h12v9H9zM3 7h12M9 14h12',
    dossier: 'M3 6h6l2 2h10v11H3zM3 11h18',
    film: 'M4 5h16v14H4zM8 5v14M16 5v14M4 9h4M4 15h4M16 9h4M16 15h4',
    texte: 'M6 3h9l4 4v14H6zM15 3v4h4M9 11h7M9 14h7M9 17h5',
    code: 'M9 8l-4 4 4 4M15 8l4 4-4 4M13 6l-2 12',
    cube: 'M12 3l8 4.5v9L12 21l-8-4.5v-9zM4 7.5l8 4.5 8-4.5M12 12v9',
    bureau: 'M4 4h16v10H4zM9 19h6M12 14v5',
    fenetre: 'M5 3h14v18H5zM12 3v18M5 12h14',
    soleil: 'M12 8a4 4 0 1 0 0 8a4 4 0 1 0 0-8M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4',
    hdr: 'M3 5h18v13H3zM8 21h8M12 8v7M8.5 11.5h7M9.5 9l5 5M14.5 9l-5 5',
    train: 'M7 3h10a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM5 10h14M8.5 13.5h.01M15.5 13.5h.01M8 17l-2 4M16 17l2 4',
    avion: 'M12 2.5c.8 0 1.5.7 1.5 1.5v5.5l7.5 4.5v2l-7.5-2.3V19l2 1.5V22L12 21l-3.5 1v-1.5l2-1.5v-5.3L3 16v-2l7.5-4.5V4c0-.8.7-1.5 1.5-1.5z',
    batterie: 'M3 7h16v10H3zM19 10h2v4h-2M6 10h6v4H6z',
    prise: 'M9 2v5M15 2v5M6 7h12v4a6 6 0 0 1-12 0zM12 17v5',
    appli: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',
    ia: 'M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 15.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z',
    livre: 'M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM4 21V5M8 7h7',
    crayon: 'M4 20l1-5L16 4l4 4L9 19zM14 6l4 4M5 15l4 4',
    oeil: 'M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12zM12 9a3 3 0 1 0 0 6a3 3 0 1 0 0-6',
    vitesse: 'M4 18a8 8 0 1 1 16 0M12 18l4-6M6.5 14h.01M12 10h.01M17.5 14h.01',
    metro: 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18M8 16V8l4 5 4-5v8',
    micro: 'M12 3a3 3 0 0 1 3 3v6a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3zM6 11a6 6 0 0 0 12 0M12 17v4M9 21h6',
    ventilo: 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18M12 10.5a1.5 1.5 0 1 0 0 3a1.5 1.5 0 1 0 0-3M12 10.5V5.5M13.3 12.8l4.3 2.5M10.7 12.8l-4.3 2.5'
  };
  const icone = nom => `<svg class="icone" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="${ICONES[nom] || ICONES.appli}"/></svg>`;

  /* ---------- Analogies dessinées (160 × 96). t : position de la valeur, 0 à 1. ---------- */
  const P = (cls, d, trace) => `<path class="${cls}"${trace ? ' pathLength="1"' : ''} d="${d}"/>`;
  const rect = (x, y, w, h) => `M${x} ${y}h${w}v${h}h${-w}z`;
  const rond = (cx, cy, r) => `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;
  const r1 = x => Math.round(x * 10) / 10;
  /** Onde sinusoïdale d'amplitude A entre x0 et x1. */
  function onde(x0, x1, yc, A, demiPeriodes) {
    const pas = (x1 - x0) / demiPeriodes;
    let d = `M${x0} ${yc}`;
    for (let i = 0; i < demiPeriodes; i++) d += `Q${r1(x0 + pas * (i + 0.5))} ${r1(yc + (i % 2 ? 2 : -2) * A)} ${r1(x0 + pas * (i + 1))} ${yc}`;
    return d;
  }

  const DESSINS = {
    /* RAM : le plan de travail s'agrandit, on y étale plus de dossiers. */
    plan(t) {
      const w = Math.round(48 + t * 104), x0 = 80 - w / 2, n = Math.max(1, Math.floor((w - 8) / 17)), pas = (w - 12) / n;
      let docs = '';
      for (let i = 0; i < n; i++) {
        const x = r1(x0 + 6 + i * pas + (pas - 12) / 2);
        docs += rect(x, 38, 12, 18) + `M${r1(x + 3)} 44h6M${r1(x + 3)} 48h6M${r1(x + 3)} 52h4`;
      }
      return P('k-cache', 'M4 56h152M4 56v6M156 56v6')
        + P('k-contour', rect(x0, 56, w, 6) + `M${x0 + 6} 62V90M${x0 + w - 6} 62V90`, true)
        + P('k-accent', docs, true);
    },
    /* Stockage : des étagères ; ce qui manque est en pointillés (le cloud). */
    etageres(t) {
      const n = 1 + Math.round(t * 4), ys = [91, 74, 57, 40, 23];
      let plein = 'M36 6V91M124 6V91M36 6H124', vide = '', boites = '';
      ys.forEach((y, i) => {
        if (i < n) {
          plein += `M36 ${y}H124`;
          [[40, 14, 12], [56, 10, 14], [68, 18, 9], [88, 12, 13], [102, 16, 11]].forEach(([x, w, h], j) => {
            if ((i + j) % 5 !== 4) boites += rect(x, y - h, w, h);
          });
        } else vide += `M36 ${y}H124`;
      });
      return P('k-contour', plein, true) + P('k-cache', vide) + P('k-accent', boites, true);
    },
    /* Processeur : une cuisine ; chaque feu allumé est un cœur au travail. */
    cuisine(t) {
      const n = Math.max(1, Math.round(t * 8));
      let allumes = '', eteints = '';
      for (let i = 0; i < 8; i++) {
        const cx = 32 + (i % 4) * 32, cy = 34 + Math.floor(i / 4) * 30;
        if (i < n) {
          allumes += rond(cx, cy, 10) + rond(cx, cy, 5);
          for (let k = 0; k < 6; k++) {
            const a = k * Math.PI / 3;
            allumes += `M${r1(cx + Math.cos(a) * 11.5)} ${r1(cy + Math.sin(a) * 11.5)}L${r1(cx + Math.cos(a) * 14)} ${r1(cy + Math.sin(a) * 14)}`;
          }
        } else eteints += rond(cx, cy, 10);
      }
      return P('k-contour', 'M16 14h128a4 4 0 0 1 4 4v62a4 4 0 0 1-4 4H16a4 4 0 0 1-4-4V18a4 4 0 0 1 4-4z', true)
        + P('k-cache', eteints) + P('k-accent', allumes, true);
    },
    /* GPU : une équipe d'ouvriers ; les absents sont en pointillés. */
    ouvriers(t) {
      const n = Math.max(1, Math.round(t * 24));
      let actifs = '', absents = '';
      for (let i = 0; i < 24; i++) {
        const x = 17 + (i % 8) * 18, y = 22 + Math.floor(i / 8) * 28;
        const d = rond(x, y - 9, 3) + `M${x} ${y - 5}V${y + 5}M${x - 5} ${y - 1}H${x + 5}M${x} ${y + 5}l-4 6M${x} ${y + 5}l4 6`;
        if (i < n) actifs += d; else absents += d;
      }
      return P('k-cache', absents) + P('k-accent', actifs, true);
    },
    /* Autonomie : un réservoir rempli à proportion. */
    reservoir(t) {
      const h = r1(Math.max(2, t * 74));
      return `<path class="analogie__niveau" d="${rect(46, r1(88 - h), 68, h)}"/>`
        + P('k-contour', 'M52 12h56a8 8 0 0 1 8 8v62a8 8 0 0 1-8 8H52a8 8 0 0 1-8-8V20a8 8 0 0 1 8-8z' + rect(70, 5, 20, 7), true)
        + P('k-detail', 'M116 69.5h-8M116 51h-8M116 32.5h-8')
        + P('k-accent', `M46 ${r1(88 - h)}H114`, true);
    },
    /* Luminosité : une lampe dont les rayons s'allongent. */
    lampe(t) {
      const L = 4 + t * 22;
      let rayons = '';
      for (let i = 0; i <= 8; i++) {
        const a = Math.PI + i * Math.PI / 8;
        rayons += `M${r1(80 + Math.cos(a) * 18)} ${r1(40 + Math.sin(a) * 18)}L${r1(80 + Math.cos(a) * (18 + L))} ${r1(40 + Math.sin(a) * (18 + L))}`;
      }
      return P('k-contour', rond(80, 40, 13) + 'M74 52h12v10h-12zM76 66h8', true) + P('k-accent', rayons, true)
        + P('k-detail', 'M40 88h80');
    },
    /* Densité : une mosaïque, plus fine quand la densité augmente. */
    mosaique(t) {
      const n = 5 + Math.round(t * 9), c = 80 / n;
      let px = '';
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
        const x = (i + 0.5) / n - 0.5, y = (j + 0.5) / n - 0.5;
        if (x * x + y * y < 0.38 * 0.38) px += rect(r1(40 + i * c), r1(8 + j * c), r1(c), r1(c));
      }
      return `<path class="analogie__px" d="${px}"/>` + P('k-contour', rect(40, 8, 80, 80), true)
        + P('k-accent k-fin', rond(80, 48, 30.4));
    },
    /* Fréquence : un folioscope ; plus d'images par seconde = trajectoire plus fluide. */
    folioscope(t) {
      const n = 3 + Math.round(t * 9);
      let pts = '';
      for (let i = 0; i < n; i++) {
        const u = i / (n - 1), x = 32 + 96 * u, y = 78 - 60 * 4 * u * (1 - u);
        pts += rond(r1(x), r1(y), i === n - 1 ? 4 : 2.6);
      }
      return P('k-detail', 'M26 4h116v80M22 8h116v80') + P('k-contour', rect(18, 12, 116, 80), true)
        + P('k-cache', 'M32 78Q80 -42 128 78') + P('k-accent', pts, true);
    },
    /* Réduction de bruit : un vitrage dont chaque couche atténue l'onde. */
    vitrage(t) {
      const n = 1 + Math.round(t * 3), A = 15 * (1 - 0.85 * t), xr = 66 + n * 9 + 6;
      let vitres = '';
      for (let i = 0; i < n; i++) vitres += rect(66 + i * 9, 10, 4, 76);
      return P('k-contour', onde(6, 58, 48, 15, 6), true) + P('k-accent', vitres, true)
        + P('k-contour', onde(xr, 154, 48, Math.max(A, 1.2), 6), true);
    }
  };
  function analogie(s, t) {
    const dessiner = DESSINS[s.analogie.dessin];
    return `<figure class="analogie">${dessiner ? `<svg class="analogie__dessin" viewBox="0 0 160 96" aria-hidden="true" focusable="false">${dessiner(t)}</svg>` : ''}<figcaption class="analogie__texte">${typo(s.analogie.texte)}</figcaption></figure>`;
  }

  /* ---------- Règle graduée ---------- */
  function zonesHTML(s, dom, b) {
    const z = zoneDe(s.valeur, b), bornes = [dom[0]].concat(b, [dom[1]]);
    let html = '';
    for (let k = 0; k < 5; k++) {
      const g = position(Math.max(bornes[k], dom[0]), s, dom), d = position(Math.min(bornes[k + 1], dom[1]), s, dom);
      if (d - g < 0.1) continue;
      html += `<span class="zone zone--${k}${k === z ? ' is-actuelle' : ''}" style="left:${g.toFixed(2)}%;width:${(d - g).toFixed(2)}%"><span class="zone__nom">${ZONES[k]}</span></span>`;
    }
    return html;
  }
  function graduations(s, dom) {
    const xs = s.paliers.map(p => position(p, s, dom));
    let d = xs.map(x => `M${x.toFixed(2)} 0V12`).join('');
    for (let i = 0; i < xs.length - 1; i++) d += `M${((xs[i] + xs[i + 1]) / 2).toFixed(2)} 6V12`;
    return `<svg class="regle__ticks" viewBox="0 0 100 12" preserveAspectRatio="none" aria-hidden="true" focusable="false"><path vector-effect="non-scaling-stroke" d="${d}"/></svg>`;
  }
  function legende(s, b, autres) {
    return [1, 2, 3, 4].map(k => `<span class="leg"><i class="ech ech--${k}" aria-hidden="true"></i>${ZONES[k]}${k === 2 ? ' (conseillé)' : ''} dès ${texte(b[k - 1], s.unite)}</span>`).join('')
      + (autres.length ? '<span class="leg"><i class="leg__autre" aria-hidden="true"></i>Autres produits testés</span>' : '');
  }
  function ariaRegle(a, s, dom, b, profil, autres) {
    const p = COTE.profils.find(x => x.id === profil);
    return `Règle graduée de ${texte(s.paliers[0], s.unite)} à ${texte(s.paliers[s.paliers.length - 1], s.unite)}. `
      + `Pour ${p ? p.pour : profil} : juste dès ${texte(b[0], s.unite)}, confortable dès ${texte(b[1], s.unite)}, large dès ${texte(b[2], s.unite)}, pro dès ${texte(b[3], s.unite)}. `
      + `${a.produit} : ${texte(s.valeur, s.unite)}, zone ${ZONES[zoneDe(s.valeur, b)].toLowerCase()}.`
      + (autres.length ? ' Autres produits testés : ' + liste(autres.map(o => `${texte(o.v, s.unite)} (${o.a.produit})`)) + '.' : '');
  }
  function infoPalier(s, v, profil) {
    const b = seuils(s, profil), p = COTE.profils.find(x => x.id === profil);
    return `<p class="palier-info__titre">Avec ${texte(v, s.unite)} · zone ${ZONES[zoneDe(v, b)]} pour ${esc(p.pour)}</p><ul class="palier-info__liste">`
      + s.usages.map(u => `<li class="${v >= u.s ? 'is-ok' : 'is-ko'}"><span aria-hidden="true">${v >= u.s ? '✓' : '–'}</span> ${esc(u.t)}<span class="sr-only">${v >= u.s ? ' : possible' : ' : pas encore'}</span></li>`).join('')
      + '</ul>';
  }

  /* ---------- Carte ---------- */
  function carte(a, s, autres, profil, i) {
    const [n, u] = format(s.valeur, s.unite), dom = domaine(s), b = seuils(s, profil);
    const x = position(s.valeur, s, dom);
    const usages = s.usages.map(us => {
      const ok = s.valeur >= us.s;
      return `<li class="usage ${ok ? 'is-ok' : 'is-ko'}">${icone(us.i)}<span class="usage__t">${esc(us.t)}</span>`
        + `<span class="usage__seuil">${ok ? '<span aria-hidden="true">✓</span><span class="sr-only">possible, </span>' : '<span aria-hidden="true">–</span><span class="sr-only">pas avec cette valeur, </span>'}dès ${texte(us.s, s.unite)}</span></li>`;
    }).join('');
    const situer = (autres.length ? 'Dans nos autres tests\u202F: ' + liste(autres.map(o => `${texte(o.v, s.unite)} (${esc(o.a.produit)})`)) + '. ' : '') + typo(s.marche);
    return `<article class="spec-card" data-i="${i}" data-reveal>
      <header class="spec-card__tete">
        <h3 class="spec-card__nom">${esc(s.nom)}${s.court !== s.nom ? ` <span class="spec-card__court">${esc(s.court)}</span>` : ''}</h3>
        <p class="spec-card__valeur"><span class="spec-card__nombre">${n}</span><span class="spec-card__unite">${esc(u)}</span></p>
        ${s.mesure ? `<p class="spec-card__mesure">${esc(s.mesure)}</p>` : ''}
      </header>
      <div class="regle">
        <div class="regle__piste" role="img" aria-label="${esc(ariaRegle(a, s, dom, b, profil, autres))}">
          <div class="regle__zones">${zonesHTML(s, dom, b)}</div>
          ${graduations(s, dom)}
          ${autres.map(o => `<span class="regle__autre" style="left:${position(o.v, s, dom).toFixed(2)}%"></span>`).join('')}
          <span class="regle__curseur" style="--x:${x.toFixed(2)}"><span class="regle__pointe"></span></span>
        </div>
        <div class="regle__paliers">${s.paliers.map(p => `<button type="button" class="palier" data-v="${p}" style="left:${position(p, s, dom).toFixed(2)}%" aria-pressed="false" aria-label="Ce que permet ${texte(p, s.unite)}">${etiquette(p, s.unite)}</button>`).join('')}</div>
        <p class="regle__legende">${legende(s, b, autres)}</p>
        <div class="palier-info" aria-live="polite"></div>
      </div>
      <p class="spec-card__verdict">${esc(verdict(s, profil))}</p>
      ${s.verdict ? `<p class="spec-card__note"><span class="spec-card__note-label">Au labo</span> ${typo(s.verdict)}</p>` : ''}
      <ul class="usages" aria-label="Usages">${usages}</ul>
      ${analogie(s, x / 100)}
      <p class="spec-card__situer"><strong>Pour situer</strong> ${situer}</p>
    </article>`;
  }

  /* ---------- Montage de la section ---------- */
  function monter(el, a) {
    const type = a.schematic.categorie;
    let profil = a.profil || 'etudes';
    const cartes = (a.specExplainers || []).map(e => resoudre(type, e)).filter(Boolean).map(s => ({
      s: s,
      autres: COTE.articles.filter(x => x !== a && x.schematic.categorie === type)
        .map(x => ({ a: x, e: (x.specExplainers || []).find(e => e.spec === s.spec) }))
        .filter(o => o.e).map(o => ({ a: o.a, v: o.e.valeur }))
    }));
    if (!cartes.length) { el.hidden = true; return { detruire() {} }; }

    el.innerHTML = `<div class="seg seg--profils" role="group" aria-label="Votre usage">`
      + COTE.profils.map(p => `<button type="button" class="seg__btn" data-profil="${p.id}" aria-pressed="${p.id === profil}">${esc(p.nom)}</button>`).join('')
      + `</div><div class="specs-grid" role="region" aria-label="Cartes des specs : faites défiler sur mobile" tabindex="0">`
      + cartes.map((c, i) => carte(a, c.s, c.autres, profil, i)).join('') + '</div>';
    const noeuds = Array.from(el.querySelectorAll('.spec-card'));
    const declencheurs = [];

    function majProfil(nouveau) {
      profil = nouveau;
      el.querySelectorAll('[data-profil]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.profil === profil)));
      cartes.forEach((c, i) => {
        const n = noeuds[i], s = c.s, dom = domaine(s), b = seuils(s, profil);
        const zones = n.querySelector('.regle__zones');
        zones.innerHTML = zonesHTML(s, dom, b);
        n.querySelector('.regle__piste').setAttribute('aria-label', ariaRegle(a, s, dom, b, profil, c.autres));
        n.querySelector('.regle__legende').innerHTML = legende(s, b, c.autres);
        n.querySelector('.spec-card__verdict').textContent = verdict(s, profil);
        const actif = n.querySelector('.palier[aria-pressed="true"]');
        if (actif) n.querySelector('.palier-info').innerHTML = infoPalier(s, +actif.dataset.v, profil);
        if (anime()) window.gsap.fromTo(zones, { opacity: 0 }, { opacity: 1, duration: 0.4, ease: 'power2.out' });
      });
    }
    el.querySelectorAll('[data-profil]').forEach(b => b.addEventListener('click', () => majProfil(b.dataset.profil)));

    noeuds.forEach((n, i) => {
      const s = cartes[i].s, info = n.querySelector('.palier-info');
      n.querySelectorAll('.palier').forEach(btn => btn.addEventListener('click', () => {
        const ouvrir = btn.getAttribute('aria-pressed') !== 'true';
        n.querySelectorAll('.palier').forEach(x => x.setAttribute('aria-pressed', String(x === btn && ouvrir)));
        info.innerHTML = ouvrir ? infoPalier(s, +btn.dataset.v, profil) : '';
        if (ouvrir && anime()) window.gsap.from(info.children, { opacity: 0, y: 8, duration: 0.35, stagger: 0.05, ease: 'power2.out' });
      }));

      // Entrée à l'écran : la valeur compte, le marqueur glisse, l'analogie se dessine.
      if (!anime()) return;
      const g = window.gsap, nombre = n.querySelector('.spec-card__nombre'), curseur = n.querySelector('.regle__curseur');
      const fin = s.unite === 'Go' && s.valeur >= 1024 ? s.valeur / 1024 : s.valeur, dec = Number.isInteger(fin) ? 0 : 1;
      const x = parseFloat(curseur.style.getPropertyValue('--x'));
      const traits = n.querySelectorAll('.analogie [pathLength]');
      const o = { v: 0 };
      nombre.textContent = nf(0, dec);
      g.set(curseur, { x: 0, xPercent: 0 });
      g.set(traits, { strokeDasharray: '1 2', strokeDashoffset: 1 });
      declencheurs.push(window.ScrollTrigger.create({
        trigger: n, start: 'top 85%', once: true,
        onEnter: () => {
          g.to(o, { v: fin, duration: 1.2, ease: 'power2.out', onUpdate: () => { nombre.textContent = nf(o.v, dec); } });
          g.to(curseur, { x: 0, xPercent: x, duration: 1.2, ease: 'power3.out', clearProps: 'transform' });
          g.to(traits, { strokeDashoffset: 0, duration: 1.4, stagger: 0.1, ease: 'power2.inOut', delay: 0.2, clearProps: 'strokeDasharray,strokeDashoffset' });
        }
      }));
    });

    return { detruire: () => declencheurs.forEach(t => t.kill()) };
  }

  return { monter, resoudre, texte, format };
})();
