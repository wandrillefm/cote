/* =============================================================================
   COTE — main.js : pages, composants, thème, menu, défilement et animations.
   -----------------------------------------------------------------------------
   Pages : accueil, catégorie, article, À propos, 404 (routes en #/…).
   GSAP, ScrollTrigger et Lenis sont facultatifs : sans eux (hors ligne,
   CDN bloqué) ou avec « réduire les animations », tout s'affiche directement.
   Animations : uniquement transform, opacity et stroke-dashoffset.
   ============================================================================= */
var COTE = window.COTE || {};

(function () {
  'use strict';

  /* ---------- Préférences et bibliothèques ---------- */
  const reduit = window.matchMedia('(prefers-reduced-motion: reduce)');
  const libs = !!(window.gsap && window.ScrollTrigger);
  const g = window.gsap;
  COTE.anime = () => libs && !reduit.matches;
  if (libs) g.registerPlugin(window.ScrollTrigger);

  const EASE = 'cubic-bezier(0.76, 0, 0.24, 1)';
  const $ = (s, c) => (c || document).querySelector(s);
  const $$ = (s, c) => Array.from((c || document).querySelectorAll(s));
  const doc = document.documentElement;

  /* ---------- Texte et formats ---------- */
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  /** Échappe le HTML, pose les espaces fines insécables (avant ; : ! ? », après «) et lie chaque nombre à son unité. */
  COTE.typo = s => esc(s).replace(/[ \u00A0]([;:!?»])/g, '\u202F$1').replace(/«[ \u00A0]/g, '«\u202F')
    .replace(/(\d) (?=\d|[€%]|[A-Za-zµ²]{1,6}\b)/g, '$1\u00A0');
  const typo = COTE.typo;
  const nf = (n, d) => n.toLocaleString('fr-FR', { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 });
  const prix = n => nf(n) + ' €';
  const note = n => (n == null ? '—' : nf(n, 1));
  const noteCourte = n => (Number.isInteger(n) ? nf(n) : nf(n, 1));
  const mention = n => (n == null ? 'Pas encore testé' : n >= 9 ? 'Exceptionnel' : n >= 8 ? 'Excellent' : n >= 7 ? 'Très bon' : n >= 6 ? 'Bon' : 'À éviter');
  const dateFr = (iso, court) => new Date(iso + 'T12:00:00').toLocaleDateString('fr-FR',
    court ? { day: 'numeric', month: 'short', year: 'numeric' } : { day: 'numeric', month: 'long', year: 'numeric' });
  const deux = i => String(i).padStart(2, '0');

  /* ---------- Données ---------- */
  const cat = slug => COTE.categories.find(c => c.slug === slug) || { slug: slug, nom: slug, intro: '' };
  const parDate = () => COTE.articles.slice().sort((a, b) => b.date.localeCompare(a.date));
  const parNote = () => COTE.articles.slice().sort((a, b) => b.note - a.note || b.date.localeCompare(a.date));
  const urlArticle = a => '/article/' + encodeURIComponent(a.slug) + '/';
  const urlCategorie = slug => '/categorie/' + encodeURIComponent(slug) + '/';
  /** « Produit : accroche » → [produit, accroche avec majuscule]. */
  function decouper(titre) {
    const i = titre.indexOf(' : ');
    if (i < 0) return ['', titre];
    const acc = titre.slice(i + 3);
    return [titre.slice(0, i), acc.charAt(0).toUpperCase() + acc.slice(1)];
  }
  const paragraphes = t => t.trim().split(/\n\s*\n/).map(p => p.trim()).filter(Boolean);
  /** Encombrement lisible : largeur × profondeur (ou hauteur) × épaisseur. */
  function dims(a) {
    const s = a.schematic, t = s.categorie;
    const v = t === 'laptop' ? [s.largeur, s.profondeur, s.epaisseur] : t === 'moniteur' ? [s.largeur, s.hauteur, s.profondeur] : [s.largeur, s.hauteur, s.epaisseur];
    return v.map(x => nf(x, Math.round(x * 10) % 10 ? 1 : 0)).join(' × ') + ' mm';
  }

  /* =============================================================================
     COMPOSANTS
     ============================================================================= */
  function pastille(n) {
    if (n == null) return '<span class="note"><small>Non testé</small></span>';
    return `<span class="note"><span class="sr-only">Note : </span><b>${note(n)}</b><small><span aria-hidden="true">/10</span><span class="sr-only"> sur 10</span></small></span>`;
  }

  /** Jauge circulaire (l'arc se trace : stroke-dashoffset). */
  function jauge(n, grand) {
    if (n == null) return '';
    return `<div class="jauge${grand ? ' jauge--grand' : ''}"><svg viewBox="0 0 120 120" aria-hidden="true" focusable="false">`
      + `<circle class="jauge__fond" cx="60" cy="60" r="52"/>`
      + `<circle class="jauge__val" cx="60" cy="60" r="52" pathLength="1" transform="rotate(-90 60 60)" style="stroke-dashoffset:${(1 - n / 10).toFixed(3)}"/></svg>`
      + `<p class="jauge__txt"><span class="sr-only">Note : </span><b class="jauge__n" data-n="${n}">${note(n)}</b><small><span aria-hidden="true">/10</span><span class="sr-only"> sur 10</span></small></p></div>`;
  }

  /** Visuel à ratio constant : photo si fournie (WebP, 1600 px max), sinon silhouette sur dégradé neutre. */
  function media(a, ratio) {
    const [w, h] = ratio.split('x').map(Number);
    const contenu = a.image
      ? `<img class="media__img" src="${esc(a.image)}" alt="${esc(a.produit)}" width="1600" height="${Math.round(1600 * h / w)}" loading="lazy" decoding="async">`
      : `<div class="media__ph">${COTE.schematic.silhouette(a)}</div>`;
    return `<div class="media media--${ratio}">${contenu}</div>`;
  }

  /** Titre « produit en mono + accroche serif », découpable en lignes pour l'animation. */
  function titreHTML(a, balise, cls, id) {
    const [produit, accroche] = decouper(a.titre);
    return `<${balise} class="${cls}" id="${id}" data-titre>`
      + (produit ? `<span class="titre__produit ligne"><span class="ligne__in">${esc(produit)}</span></span>` : '')
      + `<span class="titre__accroche">${typo(accroche)}</span></${balise}>`;
  }

  /** Carte d'article. Variantes : une, std, cote (plan coté), texte (citation). */
  function carte(a, variante, extra) {
    const [produit, accroche] = decouper(a.titre), c = cat(a.categorie);
    let haut = '';
    if (variante === 'une') haut = media(a, '16x10');
    else if (variante === 'std') haut = media(a, '4x3');
    else if (variante === 'cote') {
      haut = `<div class="carte__plan" aria-hidden="true">${COTE.schematic.silhouette(a, 0, true)}`
        + `<span class="carte__cote">${COTE.schematic.longueur(a.schematic.largeur, 'mm')}</span></div>`;
    }
    const texte = variante === 'texte'
      ? `<p class="carte__citation">${typo('« ' + a.citation + ' »')}</p>`
      : `<p class="carte__chapo">${typo(a.chapo)}</p>`;
    return `<article class="carte carte--${variante}${extra ? ' ' + extra : ''}" data-slug="${esc(a.slug)}" data-reveal>${haut}
      <div class="carte__corps">
        <p class="kicker"><span>${esc(c.nom)}</span><time datetime="${a.date}">${dateFr(a.date, true)}</time></p>
        <h3 class="carte__titre"><a class="carte__lien" href="${urlArticle(a)}"><span class="carte__produit">${esc(produit)}</span> <span class="carte__accroche">${typo(accroche)}</span></a></h3>
        ${texte}
        <p class="carte__pied">${pastille(a.note)}<span class="carte__prix">${prix(a.prix)}</span><span class="lire" aria-hidden="true">Lire la fiche<span class="lire__fleche">→</span></span></p>
      </div>
    </article>`;
  }

  /** Boutons « Voir l'offre » : un par lien déclaré dans js/liens.js, nommé d'après le domaine. */
  function offres(a) {
    const liens = (a.liens || []).map(nom => (typeof getLien === 'function' ? getLien(nom) : undefined)).filter(Boolean);
    const boutons = liens.map(url => {
      let domaine;
      try { domaine = new URL(url).hostname.replace(/^www\./, ''); } catch (e) { return ''; }
      return `<a class="btn btn--offre" href="${esc(url)}" target="_blank" rel="noopener noreferrer sponsored">`
        + `<span>Voir l’offre</span><span class="btn__domaine">${esc(domaine)}</span><span class="sr-only"> (nouvel onglet, lien d’affiliation)</span></a>`;
    }).join('');
    if (!boutons) return '';
    return `<div class="offres">${boutons}<p class="offres__mention">Lien${liens.length > 1 ? 's' : ''} d’affiliation · <a href="/a-propos/">pourquoi ?</a></p></div>`;
  }

  const ariane = (liens, courant) => `<nav class="ariane" aria-label="Fil d’Ariane"><ol>`
    + liens.map(([h, t]) => `<li><a href="${h}">${esc(t)}</a></li>`).join('')
    + `<li><span aria-current="page">${esc(courant)}</span></li></ol></nav>`;

  const enTeteSection = (num, id, titre, intro) => `<header class="section__tete">`
    + (num ? `<p class="section__num">${num}</p>` : '')
    + `<h2 class="section__titre" id="${id}">${typo(titre)}</h2>`
    + (intro ? `<p class="section__intro">${typo(intro)}</p>` : '') + '</header>';

  const selectHTML = (nom, label, options) => `<label class="field"><span class="field__label">${label}</span><span class="select-wrap">`
    + `<select class="select" name="${nom}">${options.map(([v, t]) => `<option value="${esc(v)}">${esc(t)}</option>`).join('')}</select></span></label>`;

  /* ---------- Comparateur rapide (accueil) ---------- */
  const famille = a => ({ laptop: 'laptop', smartphone: 'ardoise', tablette: 'ardoise' })[a.schematic.categorie] || a.schematic.categorie;

  function resultatComparaison(a, b) {
    if (a === b) return '<p class="comparateur__vide">Choisissez deux produits différents.</p>';
    const S = COTE.schematic, ta = S.taille(a), tb = S.taille(b);
    // Échelle commune : le plus grand des deux (ou le Bic) tient dans le cadre.
    const e = Math.min(170 / Math.max(ta[1], tb[1], 210), 210 / Math.max(ta[0], tb[0], S.BIC_MM));
    function ligne(nom, va, vb, txtA, txtB, sens) {
      const m = sens && va !== vb ? ((va > vb) === (sens > 0) ? 'a' : 'b') : '';
      const td = (t, k) => `<td${m === k ? ' class="is-mieux"' : ''}>${t}${m === k ? '<span class="mieux"><span aria-hidden="true"> ▲</span><span class="sr-only"> (avantage)</span></span>' : ''}</td>`;
      return `<tr><th scope="row">${nom}</th>${td(txtA, 'a')}${td(txtB, 'b')}</tr>`;
    }
    let lignes = ligne('Note', a.note || 0, b.note || 0, note(a.note), note(b.note), 1)
      + ligne('Prix', a.prix, b.prix, prix(a.prix), prix(b.prix), -1)
      + ligne('Poids', a.schematic.poids, b.schematic.poids, S.masse(a.schematic.poids), S.masse(b.schematic.poids), -1)
      + ligne('Dimensions', 0, 0, dims(a), dims(b), 0);
    if (a.schematic.diagonale && b.schematic.diagonale) {
      lignes += ligne('Écran', 0, 0, noteCourte(a.schematic.diagonale) + ' pouces', noteCourte(b.schematic.diagonale) + ' pouces', 0);
    }
    if (a.schematic.categorie === b.schematic.categorie) {
      (a.specExplainers || []).forEach(ea => {
        const eb = (b.specExplainers || []).find(x => x.spec === ea.spec), s = COTE.specs.resoudre(a.schematic.categorie, ea);
        if (eb && s) lignes += ligne(esc(s.nom), ea.valeur, eb.valeur, COTE.specs.texte(ea.valeur, s.unite), COTE.specs.texte(eb.valeur, s.unite), 1);
      });
    }
    const hi = a.note >= b.note ? a : b, lo = hi === a ? b : a;
    const moins = a.prix < b.prix ? a : b, ecart = prix(Math.abs(a.prix - b.prix));
    let phrase = a.note === b.note ? (a.note == null ? 'Aucun des deux n’est encore testé' : 'Même note pour les deux') : `${hi.produit} est mieux noté (${note(hi.note)} contre ${note(lo.note)})`;
    if (a.prix === b.prix) phrase += ', au même prix.';
    else if (a.note !== b.note && moins === hi) phrase += ` et coûte ${ecart} de moins.`;
    else phrase += `, mais ${moins.produit} coûte ${ecart} de moins.`;
    return `<div class="comparateur__vue" role="img" aria-label="${esc(`${a.produit} et ${b.produit} dessinés à la même échelle, à côté d’une feuille A5.`)}">
        <figure class="comparateur__fig">${S.silhouette(a, e)}<figcaption>A · ${esc(a.produit)}</figcaption></figure>
        <figure class="comparateur__fig">${S.silhouette(b, e)}<figcaption>B · ${esc(b.produit)}</figcaption></figure>
        <figure class="comparateur__fig comparateur__fig--bic">${S.bic(e)}<figcaption>A5 · 148 × 210 mm</figcaption></figure>
      </div>
      <p class="comparateur__verdict">${typo(phrase)}</p>
      <div class="table-wrap"><table class="table table--cmp"><caption class="sr-only">Comparaison : ${esc(a.produit)} et ${esc(b.produit)}</caption>
        <thead><tr><th scope="col"><span class="sr-only">Critère</span></th><th scope="col">A · ${esc(a.produit)}</th><th scope="col">B · ${esc(b.produit)}</th></tr></thead>
        <tbody>${lignes}</tbody></table></div>`;
  }

  function comparateur(el, defA) {
    const tous = parDate();
    const defB = tous.find(x => x !== defA && famille(x) === famille(defA)) || tous.find(x => x !== defA);
    const options = sel => tous.map(a => `<option value="${esc(a.slug)}"${a === sel ? ' selected' : ''}>${esc(a.produit)}</option>`).join('');
    el.innerHTML = `<div class="comparateur__choix">
        <label class="field"><span class="field__label">Produit A</span><span class="select-wrap"><select class="select">${options(defA)}</select></span></label>
        <span class="comparateur__vs" aria-hidden="true">vs</span>
        <label class="field"><span class="field__label">Produit B</span><span class="select-wrap"><select class="select">${options(defB)}</select></span></label>
      </div><div class="comparateur__res" aria-live="polite"></div>`;
    const [sa, sb] = $$('select', el), res = $('.comparateur__res', el);
    const trouve = slug => COTE.articles.find(a => a.slug === slug);
    const maj = animer => {
      res.innerHTML = resultatComparaison(trouve(sa.value), trouve(sb.value));
      if (animer && COTE.anime()) g.from(res.children, { opacity: 0, y: 16, duration: 0.5, stagger: 0.06, ease: 'power3.out' });
    };
    sa.addEventListener('change', () => maj(true));
    sb.addEventListener('change', () => maj(true));
    maj(false);
  }

  /* ---------- Filtres de catégorie (réorganisation animée FLIP, transform seulement) ---------- */
  function filtres(main, liste) {
    const form = $('.filtres', main), grille = $('[data-grille]', main), compteur = $('.filtres__compteur', main), vide = $('.filtres__vide', main);
    const cartes = new Map($$('.carte', grille).map(el => [el.dataset.slug, el]));
    const TRIS = {
      recents: (x, y) => y.date.localeCompare(x.date),
      note: (x, y) => y.note - x.note,
      'prix-asc': (x, y) => x.prix - y.prix,
      'prix-desc': (x, y) => y.prix - x.prix
    };
    function appliquer() {
      const f = new FormData(form);
      const marque = f.get('marque'), pmax = +f.get('prix') || Infinity, nmin = +f.get('note') || 0;
      const ok = liste.filter(a => (!marque || a.marque === marque) && a.prix < pmax && a.note >= nmin).sort(TRIS[f.get('tri')] || TRIS.recents);
      const avant = new Map(Array.from(cartes.values()).map(el => [el, el.hidden ? null : el.getBoundingClientRect()]));
      liste.forEach(a => { cartes.get(a.slug).hidden = ok.indexOf(a) < 0; });
      ok.forEach(a => grille.appendChild(cartes.get(a.slug)));
      compteur.innerHTML = `<b>${ok.length}</b> test${ok.length > 1 ? 's' : ''}`;
      vide.hidden = ok.length > 0;
      if (libs) window.ScrollTrigger.refresh();
      ok.forEach(a => {
        const el = cartes.get(a.slug), r0 = avant.get(el), r1 = el.getBoundingClientRect();
        if (libs) g.set(el, { opacity: 1, y: 0 });
        if (reduit.matches) return;
        if (!r0) el.animate([{ opacity: 0, transform: 'scale(.96)' }, { opacity: 1, transform: 'none' }], { duration: 420, easing: EASE });
        else if (r0.left !== r1.left || r0.top !== r1.top) {
          el.animate([{ transform: `translate(${r0.left - r1.left}px, ${r0.top - r1.top}px)` }, { transform: 'none' }], { duration: 560, easing: EASE });
        }
      });
    }
    form.addEventListener('change', appliquer);
    form.addEventListener('reset', () => setTimeout(appliquer));
    form.addEventListener('submit', e => e.preventDefault());
    $('button', vide).addEventListener('click', () => form.reset());
  }

  /* =============================================================================
     PAGES
     ============================================================================= */
  function vueAccueil() {
    const tries = parDate();
    const une = COTE.articles.find(a => a.une) || tries[0];
    const derniers = tries.filter(a => a !== une).slice(0, 8);
    const VAR = [['une'], ['std', 'carte--h'], ['cote', 'carte--h'], ['texte'], ['std'], ['cote'], ['std', 'carte--h'], ['texte']];
    const c = cat(une.categorie);
    const html = `
    <section class="hero conteneur" aria-labelledby="t-hero">
      <div class="hero__texte">
        <p class="kicker"><span class="kicker__accent">À la une</span><span>${esc(c.nom)}</span><time datetime="${une.date}">${dateFr(une.date)}</time></p>
        ${titreHTML(une, 'h1', 'hero__titre', 't-hero')}
        <p class="hero__chapo" data-reveal>${typo(une.chapo)}</p>
        <div class="hero__actions" data-reveal>
          <div class="hero__note">${jauge(une.note)}<p class="hero__mention">${mention(une.note)}<span>${prix(une.prix)}</span></p></div>
          <a class="btn btn--plein" href="${urlArticle(une)}">Lire la fiche <span class="btn__fleche" aria-hidden="true">→</span></a>
        </div>
      </div>
      <div class="hero__plan" data-mini></div>
    </section>

    <section class="section conteneur" aria-labelledby="t-derniers">
      ${enTeteSection('01', 't-derniers', 'Derniers tests', 'Deux semaines minimum avec chaque produit, des mesures à la sonde et un plan coté pour chacun.')}
      <div class="mosaique">${derniers.map((a, i) => carte(a, VAR[i % VAR.length][0], VAR[i % VAR.length][1])).join('')}</div>
    </section>

    <section class="section conteneur" aria-labelledby="t-cats">
      ${enTeteSection('02', 't-cats', 'Par catégorie')}
      <div class="tuiles">${COTE.categories.map((ct, i) => {
        const liste = COTE.articles.filter(a => a.categorie === ct.slug).sort((x, y) => y.note - x.note);
        return `<a class="tuile" href="${urlCategorie(ct.slug)}" data-reveal>
          <span class="tuile__num">${deux(i + 1)}</span>
          <span class="tuile__dessin" aria-hidden="true">${liste[0] ? COTE.schematic.silhouette(liste[0]) : ''}</span>
          <span class="tuile__nom">${esc(ct.nom)}</span>
          <span class="tuile__compte">${liste.length} test${liste.length > 1 ? 's' : ''}<span class="tuile__fleche" aria-hidden="true">→</span></span>
        </a>`;
      }).join('')}</div>
    </section>

    <section class="section conteneur classement" aria-labelledby="t-top">
      <div class="classement__tete">
        ${enTeteSection('03', 't-top', 'Les mieux notés', 'Notre classement tient compte du prix : un très bon produit abordable peut passer devant un modèle haut de gamme.')}
      </div>
      <ol class="top">${parNote().slice(0, 5).map((a, i) => `<li class="top__item" data-reveal>
          <span class="top__rang" aria-hidden="true">${i + 1}</span>
          <span class="top__info"><a class="top__lien" href="${urlArticle(a)}">${esc(a.produit)}</a><span class="top__meta">${esc(cat(a.categorie).nom)} · ${prix(a.prix)}</span></span>
          <span class="top__barre" aria-hidden="true"><span class="top__rempli" style="--v:${a.note / 10}"></span></span>
          ${pastille(a.note)}
        </li>`).join('')}</ol>
    </section>

    <section class="section conteneur" aria-labelledby="t-comp">
      ${enTeteSection('04', 't-comp', 'Comparer deux produits', 'Choisissez deux produits : ils sont dessinés à la même échelle, à côté d’une feuille A5.')}
      <div class="comparateur" data-comparateur></div>
    </section>`;
    return {
      html: html,
      apres: m => {
        nettoyages.push(COTE.schematic.plan($('[data-mini]', m), une, { mini: true }).detruire);
        comparateur($('[data-comparateur]', m), une);
      }
    };
  }

  function vueCategorie(slug) {
    const c = COTE.categories.find(x => x.slug === slug);
    if (!c) return vue404();
    const liste = COTE.articles.filter(a => a.categorie === slug).sort((x, y) => y.date.localeCompare(x.date));
    const marques = Array.from(new Set(liste.map(a => a.marque))).sort();
    const html = `
    <section class="page-tete conteneur" aria-labelledby="t-cat">
      ${ariane([['/', 'Accueil']], c.nom)}
      <p class="kicker"><span class="kicker__accent">Catégorie</span><span>${liste.length} test${liste.length > 1 ? 's' : ''}</span></p>
      <h1 class="page-titre" id="t-cat">${esc(c.nom)}</h1>
      <p class="page-intro">${typo(c.intro)}</p>
    </section>
    <section class="section section--serre conteneur" aria-label="Tests : ${esc(c.nom)}">
      <form class="filtres" aria-label="Filtrer et trier les tests">
        ${selectHTML('marque', 'Marque', [['', 'Toutes']].concat(marques.map(m => [m, m])))}
        ${selectHTML('prix', 'Prix', [['', 'Tous les prix'], ['300', 'Moins de 300 €'], ['600', 'Moins de 600 €'], ['1000', 'Moins de 1 000 €'], ['1500', 'Moins de 1 500 €']])}
        ${selectHTML('note', 'Note', [['', 'Toutes les notes'], ['7', '7 et plus'], ['8', '8 et plus'], ['8.5', '8,5 et plus']])}
        ${selectHTML('tri', 'Trier par', [['recents', 'Plus récents'], ['note', 'Mieux notés'], ['prix-asc', 'Prix croissant'], ['prix-desc', 'Prix décroissant']])}
        <button class="btn btn--ghost btn--petit" type="reset">Réinitialiser</button>
      </form>
      <p class="filtres__compteur" aria-live="polite"><b>${liste.length}</b> test${liste.length > 1 ? 's' : ''}</p>
      <div class="grille-cartes" data-grille>${liste.map((a, i) => carte(a, i % 3 === 1 ? 'cote' : 'std')).join('')}</div>
      <p class="filtres__vide" hidden>Aucun test ne correspond à ces filtres. <button class="lien-btn" type="button">Tout afficher</button></p>
    </section>`;
    return {
      titre: c.nom + ' : nos tests',
      description: c.intro.split('. ')[0] + '.',
      categorie: slug,
      html: html,
      apres: m => filtres(m, liste)
    };
  }

  function vueArticle(slug) {
    const a = COTE.articles.find(x => x.slug === slug);
    if (!a) return vue404();
    const c = cat(a.categorie), paras = paragraphes(a.description);
    const lecture = Math.ceil(a.description.split(/\s+/).length / 200);
    const prose = paras.map((p, i) => `<p${i === 0 ? ' class="lettrine"' : ''} data-reveal>${typo(p)}</p>`
      + (i === 1 && a.citation ? `<figure class="citation" data-reveal><blockquote><p>${typo('« ' + a.citation + ' »')}</p></blockquote><figcaption>${esc(a.auteur)}, au labo</figcaption></figure>` : '')).join('');
    const similaires = COTE.articles.filter(x => x !== a)
      .sort((x, y) => (y.categorie === a.categorie) - (x.categorie === a.categorie) || (famille(y) === famille(a)) - (famille(x) === famille(a)) || y.note - x.note)
      .slice(0, 3);
    const html = `
    <article class="article">
      <header class="article__tete conteneur">
        ${ariane([['/', 'Accueil'], [urlCategorie(c.slug), c.nom]], a.produit)}
        <p class="kicker"><span class="kicker__accent">Fiche</span><span>${esc(c.nom)}</span><time datetime="${a.date}">${dateFr(a.date)}</time><span>par ${esc(a.auteur)}</span><span>${lecture} min de lecture</span></p>
        ${titreHTML(a, 'h1', 'article__titre', 't-article')}
        <p class="article__chapo" data-reveal>${typo(a.chapo)}</p>
        ${a.image ? `<figure class="article__photo" data-reveal>${media(a, '16x10')}<figcaption>${esc(a.produit)} — photo produit</figcaption></figure>` : ''}
      </header>

      <div class="article__corps conteneur">
        <section class="essentiel" aria-labelledby="t-essentiel">
          <p class="section__num">01</p>
          <h2 class="section__titre" id="t-essentiel">L’essentiel</h2>
          <div class="prose">${prose}</div>
        </section>
        <aside class="recap" aria-labelledby="t-recap">
          <div class="recap__boite">
            <h2 class="recap__titre" id="t-recap">Fiche récap</h2>
            <div class="recap__note">${jauge(a.note)}<p class="recap__mention">${mention(a.note)}<span>${esc(a.produit)}</span></p></div>
            <div>
              <h3 class="recap__sous">Points forts</h3>
              <ul class="pf pf--plus">${a.forts.map(t => `<li><span class="sr-only">Plus : </span>${typo(t)}</li>`).join('')}</ul>
            </div>
            <div>
              <h3 class="recap__sous">Points faibles</h3>
              <ul class="pf pf--moins">${a.faibles.map(t => `<li><span class="sr-only">Moins : </span>${typo(t)}</li>`).join('')}</ul>
            </div>
            <p class="recap__prix"><span>Prix indicatif</span><b>${prix(a.prix)}</b></p>
            ${offres(a)}
          </div>
        </aside>
      </div>

      <section class="section conteneur" aria-labelledby="t-plan">
        ${enTeteSection('02', 't-plan', 'Le plan coté', 'Vues de face, de profil et de dessus, cotées en millimètres et dessinées à l’échelle. Une feuille A5 (148 × 210 mm) sert d’étalon : déplacez-la sur le plan.')}
        <div class="plan" data-plan></div>
      </section>

      <section class="section conteneur" aria-labelledby="t-specs">
        ${enTeteSection('03', 't-specs', 'Comprendre les specs', 'Chaque chiffre replacé sur une échelle réaliste. Choisissez votre usage : les zones et les verdicts se recalculent.')}
        <div class="specs" data-specs></div>
      </section>

      <div class="section conteneur notes-fiche">
        <section class="notes-fiche__notes" aria-labelledby="t-notes">
          ${enTeteSection('04', 't-notes', 'Les notes')}
          <ul class="barres">${Object.keys(a.notes).map(k => `<li class="barres__item"><span class="barres__nom">${esc(k)}</span>`
            + `<span class="barres__piste" aria-hidden="true"><span class="barres__rempli" style="--v:${a.notes[k] / 10}"></span></span>`
            + `<span class="barres__val">${noteCourte(a.notes[k])}<span class="sr-only"> sur 10</span></span></li>`).join('')}</ul>
        </section>
        <section class="notes-fiche__fiche" aria-labelledby="t-fiche">
          ${enTeteSection('05', 't-fiche', 'Fiche technique')}
          <div class="table-wrap"><table class="table"><caption class="sr-only">Caractéristiques : ${esc(a.produit)}</caption><tbody>
            ${a.specs.map(([k, v]) => `<tr><th scope="row">${esc(k)}</th><td>${typo(v)}</td></tr>`).join('')}
          </tbody></table></div>
        </section>
      </div>

      <section class="section conteneur" aria-labelledby="t-verdict">
        <div class="verdict" data-reveal>
          <h2 class="verdict__titre" id="t-verdict"><span class="verdict__kicker">Notre verdict</span>${esc(a.produit)}</h2>
          <p class="verdict__texte">${typo(a.verdict)}</p>
          <div class="verdict__pied">
            <div class="verdict__note">${jauge(a.note, true)}<p class="verdict__mention">${mention(a.note)}<span>${prix(a.prix)}</span></p></div>
            ${offres(a)}
          </div>
        </div>
      </section>

      <section class="section conteneur" aria-labelledby="t-similaires">
        ${enTeteSection('', 't-similaires', 'À lire aussi')}
        <div class="grille-cartes">${similaires.map((x, i) => carte(x, i === 1 ? 'cote' : 'std')).join('')}</div>
      </section>
    </article>`;
    const jsonld = a.note == null ? {} : {
      '@context': 'https://schema.org',
      '@type': 'Review',
      name: a.titre,
      headline: a.titre,
      description: a.chapo,
      reviewBody: a.verdict,
      datePublished: a.date,
      inLanguage: 'fr-FR',
      author: { '@type': 'Person', name: a.auteur },
      publisher: { '@type': 'Organization', name: COTE.site.nom },
      itemReviewed: {
        '@type': 'Product', name: a.produit, image: a.image, brand: { '@type': 'Brand', name: a.marque },
        offers: { '@type': 'Offer', price: a.prix, priceCurrency: 'EUR' }
      },
      reviewRating: { '@type': 'Rating', ratingValue: a.note, bestRating: 10, worstRating: 0 },
      positiveNotes: { '@type': 'ItemList', itemListElement: a.forts.map((t, i) => ({ '@type': 'ListItem', position: i + 1, name: t })) },
      negativeNotes: { '@type': 'ItemList', itemListElement: a.faibles.map((t, i) => ({ '@type': 'ListItem', position: i + 1, name: t })) }
    };
    return {
      titre: a.titre,
      description: a.chapo,
      categorie: a.categorie,
      article: true,
      image: a.image,
      jsonld: jsonld,
      html: html,
      apres: m => {
        nettoyages.push(COTE.schematic.plan($('[data-plan]', m), a).detruire);
        nettoyages.push(COTE.specs.monter($('[data-specs]', m), a).detruire);
      }
    };
  }

  function vueAPropos() {
    const p = COTE.aPropos;
    return {
      titre: 'À propos',
      description: p.chapo,
      html: `
      <section class="page-tete conteneur" aria-labelledby="t-apropos">
        ${ariane([['/', 'Accueil']], 'À propos')}
        <p class="kicker"><span class="kicker__accent">Le magazine</span></p>
        <h1 class="page-titre" id="t-apropos">${typo(p.titre)}</h1>
        <p class="page-intro">${typo(p.chapo)}</p>
      </section>
      <section class="section section--serre conteneur apropos" aria-label="Notre méthode">
        <figure class="etalon-fig" data-reveal>${COTE.schematic.etalon()}
          <figcaption>Notre étalon : la feuille A5, 148 × 210 mm, à la même échelle sur chaque plan.</figcaption></figure>
        <div class="apropos__textes">${p.sections.map((s, i) => `<div class="apropos__bloc" data-reveal>
          <p class="section__num">${deux(i + 1)}</p><h2 class="apropos__titre">${typo(s.titre)}</h2>
          ${s.texte.map(t => `<p>${typo(t)}</p>`).join('')}</div>`).join('')}</div>
      </section>`
    };
  }

  /** Contenu de la page d'erreur (aussi écrit en dur dans 404.html). */
  function vue404() {
    return {
      titre: 'Page introuvable',
      description: 'Cette page n’existe pas ou a changé d’adresse.',
      html: `
      <section class="erreur conteneur" aria-labelledby="t-erreur">
        <div class="erreur__plan">${COTE.schematic.erreur()}</div>
        <div class="erreur__texte">
          <p class="kicker"><span class="kicker__accent">Erreur 404</span></p>
          <h1 class="page-titre" id="t-erreur">Cette page n’est pas sur le plan.</h1>
          <p class="page-intro">L’adresse est peut-être mal tapée, ou ce test a changé de place. Les mesures, elles, n’ont pas bougé.</p>
          <p class="erreur__actions"><a class="btn btn--plein" href="/">Retour à l’accueil</a><a class="btn btn--ghost" href="/a-propos/">Notre méthode</a></p>
        </div>
      </section>`
    };
  }

  /* =============================================================================
     RENDU D'UNE PAGE
     ============================================================================= */
  let ctx = null, nettoyages = [], lenis = null;

  function meta(p) {
    const titre = p.titre ? p.titre + ' — Cote' : 'Cote — ' + COTE.site.baseline;
    const desc = p.description || COTE.site.description;
    document.title = titre;
    const poser = (attr, cle, val) => { const el = document.head.querySelector(`meta[${attr}="${cle}"]`); if (el) el.setAttribute('content', val); };
    poser('name', 'description', desc);
    poser('property', 'og:title', titre);
    poser('property', 'og:description', desc);
    poser('property', 'og:type', p.article ? 'article' : 'website');
    poser('property', 'og:url', location.href);
    poser('property', 'og:image', p.image ? new URL(p.image, location.href).href : '');
    const ancien = document.getElementById('jsonld');
    if (ancien) ancien.remove();
    if (p.jsonld) {
      const s = document.createElement('script');
      s.type = 'application/ld+json';
      s.id = 'jsonld';
      s.textContent = JSON.stringify(p.jsonld).replace(/</g, '\\u003c');
      document.head.appendChild(s);
    }
  }

  function majNav(catSlug) {
    $$('.nav__lien').forEach(l => {
      const h = l.getAttribute('href');
      if (h === location.pathname) l.setAttribute('aria-current', 'page'); else l.removeAttribute('aria-current');
      l.classList.toggle('is-actif', h === location.pathname || (!!catSlug && h === urlCategorie(catSlug)));
    });
  }

  /** Vue → page : nettoie l'ancienne, injecte la nouvelle, métadonnées, animations. */
  function afficher(vue) {
    return function () {
      const p = vue.apply(null, arguments);
      nettoyages.forEach(f => { try { f(); } catch (e) { console.error(e); } });
      nettoyages = [];
      if (ctx) { ctx.revert(); ctx = null; }
      const m = document.getElementById('contenu');
      m.innerHTML = p.html;
      meta(p);
      document.body.classList.toggle('is-article', !!p.article);
      majNav(p.categorie);
      fermerMenu(false);
      if (lenis) lenis.scrollTo(0, { immediate: true, force: true });
      window.scrollTo(0, 0);
      const lancer = () => { if (p.apres) p.apres(m); animer(m); };
      if (libs) { ctx = g.context(lancer, m); window.ScrollTrigger.refresh(); } else lancer();
      majDefilement();
    };
  }

  /* ---------- Animations d'une page ---------- */
  /** Titre révélé ligne par ligne derrière un masque (après chargement des polices). */
  function revelerTitre(h) {
    const acc = $('.titre__accroche', h), original = acc.innerHTML;
    g.set(h, { opacity: 0 });
    const polices = document.fonts ? document.fonts.ready : Promise.resolve();
    Promise.race([polices, new Promise(r => setTimeout(r, 800))]).then(() => {
      if (!h.isConnected) return;
      acc.innerHTML = acc.textContent.split(' ').map(m => `<span class="mot">${esc(m)}</span>`).join(' ');
      const lignes = [];
      let haut = null;
      $$('.mot', acc).forEach(s => {
        if (s.offsetTop !== haut) { lignes.push([]); haut = s.offsetTop; }
        lignes[lignes.length - 1].push(s.textContent);
      });
      acc.innerHTML = lignes.map(l => `<span class="ligne"><span class="ligne__in">${esc(l.join(' '))}</span></span>`).join(' ');
      g.set(h, { opacity: 1 });
      g.from($$('.ligne__in', h), {
        yPercent: 110, duration: 1.1, ease: 'power4.out', stagger: 0.09,
        onComplete: () => { acc.innerHTML = original; }   // retour au texte simple (redimensionnement)
      });
    });
  }

  function animer(m) {
    if (!COTE.anime()) return;
    const ST = window.ScrollTrigger;
    $$('[data-titre]', m).forEach(revelerTitre);

    // Révélations : fondu + 24 px, décalage de 80 ms.
    const els = $$('[data-reveal]', m);
    if (els.length) {
      g.set(els, { opacity: 0, y: 24 });
      ST.batch(els, {
        start: 'top 92%', once: true,
        onEnter: lot => g.to(lot, { opacity: 1, y: 0, duration: 0.8, ease: 'power3.out', stagger: 0.08, overwrite: true })
      });
    }

    // Jauges : l'arc se trace, la note compte.
    $$('.jauge', m).forEach(j => {
      const arc = $('.jauge__val', j), n = $('.jauge__n', j), v = +n.dataset.n, o = { v: 0 };
      g.set(arc, { strokeDashoffset: 1 });
      n.textContent = note(0);
      ST.create({
        trigger: j, start: 'top 92%', once: true,
        onEnter: () => {
          g.to(arc, { strokeDashoffset: 1 - v / 10, duration: 1.5, ease: 'power3.out', delay: 0.15 });
          g.to(o, { v: v, duration: 1.5, ease: 'power3.out', delay: 0.15, onUpdate: () => { n.textContent = note(o.v); } });
        }
      });
    });

    // Barres de notes et du classement : remplissage (scaleX).
    const barres = $$('.barres__rempli, .top__rempli', m);
    if (barres.length) {
      g.set(barres, { scaleX: 0 });
      ST.batch(barres, {
        start: 'top 95%', once: true,
        onEnter: lot => g.to(lot, { scaleX: (i, el) => +el.style.getPropertyValue('--v'), duration: 1.2, ease: 'power3.out', stagger: 0.06, clearProps: 'transform' })
      });
    }
  }

  /* =============================================================================
     INTERFACE COMMUNE (aussi utilisée par 404.html)
     ============================================================================= */
  function initTheme() {
    const btn = $('.theme-toggle');
    const couleur = $('meta[name="theme-color"]');
    const maj = () => {
      const sombre = doc.dataset.theme === 'dark';
      btn.setAttribute('aria-pressed', String(sombre));
      if (couleur) couleur.setAttribute('content', sombre ? '#0E0E10' : '#FAFAF8');
    };
    btn.addEventListener('click', () => {
      const suivant = doc.dataset.theme === 'dark' ? 'light' : 'dark';
      const appliquer = () => {
        doc.dataset.theme = suivant;
        try { localStorage.setItem('cote-theme', suivant); } catch (e) { /* stockage indisponible */ }
        maj();
      };
      if (document.startViewTransition && !reduit.matches) {
        doc.classList.add('vt-theme');
        document.startViewTransition(appliquer).finished.finally(() => doc.classList.remove('vt-theme'));
      } else appliquer();
    });
    // Tant qu'aucun choix n'est enregistré, on suit le réglage du système.
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', e => {
      let choix = null;
      try { choix = localStorage.getItem('cote-theme'); } catch (err) { /* idem */ }
      if (!choix) { doc.dataset.theme = e.matches ? 'dark' : 'light'; maj(); }
    });
    maj();
  }

  function fermerMenu(rendreFocus) {
    const btn = $('.burger');
    if (!btn || btn.getAttribute('aria-expanded') !== 'true') return;
    btn.setAttribute('aria-expanded', 'false');
    document.body.classList.remove('menu-ouvert');
    if (rendreFocus) btn.focus();
  }
  function initMenu() {
    const btn = $('.burger'), nav = $('#nav');
    btn.addEventListener('click', () => {
      if (btn.getAttribute('aria-expanded') === 'true') return fermerMenu(false);
      btn.setAttribute('aria-expanded', 'true');
      document.body.classList.add('menu-ouvert');
      $('a', nav).focus();
    });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') fermerMenu(true); });
    nav.addEventListener('click', e => { if (e.target.closest('a')) fermerMenu(false); });
    window.matchMedia('(min-width: 1024px)').addEventListener('change', () => fermerMenu(false));
  }

  /** Lien d'évitement : focus sur le contenu sans toucher à l'adresse (#/…). */
  function initEvitement() {
    $('.skip').addEventListener('click', e => {
      e.preventDefault();
      const m = document.getElementById('contenu');
      m.focus({ preventScroll: true });
      if (lenis) lenis.scrollTo(m, { offset: -80 }); else m.scrollIntoView();
    });
  }

  /** En-tête flouté au défilement + barre de progression de lecture (articles). */
  let majDefilement = () => {};
  function initDefilement() {
    const header = $('.site-header'), barre = $('.progression__barre');
    let attente = false;
    majDefilement = () => {
      attente = false;
      const y = window.scrollY;
      header.classList.toggle('is-scrolled', y > 8);
      if (barre && document.body.classList.contains('is-article')) {
        const max = doc.scrollHeight - window.innerHeight;
        barre.style.transform = `scaleX(${max > 0 ? Math.min(1, y / max).toFixed(4) : 0})`;
      }
    };
    window.addEventListener('scroll', () => { if (!attente) { attente = true; requestAnimationFrame(majDefilement); } }, { passive: true });
    majDefilement();
  }

  /** Défilement doux (Lenis) synchronisé avec ScrollTrigger. */
  function initLenis() {
    if (!window.Lenis || reduit.matches) return;
    lenis = new window.Lenis({ autoRaf: !libs });
    if (libs) {
      lenis.on('scroll', window.ScrollTrigger.update);
      g.ticker.add(t => lenis.raf(t * 1000));
      g.ticker.lagSmoothing(0);
    }
  }

  /* =============================================================================
     DÉMARRAGE
     ============================================================================= */
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  initTheme();
  initMenu();
  initEvitement();
  initDefilement();

  if (document.body.dataset.page === '404') {
    // 404.html : même habillage, plan d'erreur seulement (pas de routeur).
    const plan = $('[data-plan-erreur]');
    if (plan) plan.innerHTML = COTE.schematic.erreur();
    return;
  }

  initLenis();

  if (document.body.dataset.statique) {
    // Pages statiques pré-rendues : le contenu est déjà dans le HTML,
    // le JS n'ajoute que les interactions (plan coté, specs, comparateur, filtres).
    const m = document.getElementById('contenu');
    const slug = document.body.dataset.slug;
    const art = slug ? COTE.articles.find(a => a.slug === slug) : null;
    const une = COTE.articles.find(a => a.une) || parDate()[0];
    const mini = $('[data-mini]', m);
    if (mini) nettoyages.push(COTE.schematic.plan(mini, une, { mini: true }).detruire);
    const comp = $('[data-comparateur]', m);
    if (comp) comparateur(comp, une);
    if (art) {
      const plan = $('[data-plan]', m);
      if (plan) nettoyages.push(COTE.schematic.plan(plan, art).detruire);
      const specs = $('[data-specs]', m);
      if (specs) nettoyages.push(COTE.specs.monter(specs, art).detruire);
    }
    if ($('.filtres', m)) {
      const liste = $$('.carte', m).map(el => COTE.articles.find(a => a.slug === el.dataset.slug)).filter(Boolean);
      filtres(m, liste);
    }
    majNav(document.body.dataset.categorie || null);
    const lancer = () => animer(m);
    if (libs) { ctx = g.context(lancer, m); window.ScrollTrigger.refresh(); } else lancer();
    majDefilement();
    return;
  }

  const R = COTE.router;
  R.route('/', afficher(vueAccueil));
  R.route('/categorie/:slug', afficher(vueCategorie));
  R.route('/article/:slug', afficher(vueArticle));
  R.route('/a-propos', afficher(vueAPropos));
  R.introuvable(afficher(vue404));
  R.demarrer();
  if (libs && document.fonts) document.fonts.ready.then(() => window.ScrollTrigger.refresh());
})();
