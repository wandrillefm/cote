/* =============================================================================
   COTE — router.js : navigation par hash (#/article/mon-test)
   -----------------------------------------------------------------------------
   Pourquoi le hash ? GitHub Pages ne sait pas renvoyer index.html pour une
   adresse inconnue. Avec #/…, le serveur ne voit jamais que index.html : pas
   d'erreur 404 au rechargement, même dans un sous-dossier ou en local.
   ============================================================================= */
var COTE = window.COTE || {};

COTE.router = (function () {
  'use strict';

  var EASE = 'cubic-bezier(0.76, 0, 0.24, 1)';
  var reduit = window.matchMedia('(prefers-reduced-motion: reduce)');
  var routes = [];
  var introuvable = function () {};
  var premier = true;
  var jeton = 0;

  /** Déclare une route : motif (« /article/:slug ») → fonction de rendu. */
  function route(motif, vue) {
    routes.push({ re: new RegExp('^' + motif.replace(/:[a-z]+/gi, '([^/]+)') + '/?$'), vue: vue });
  }

  /** Chemin demandé (« /article/x »), ou null pour une ancre interne (#contenu…). */
  function chemin() {
    var h = location.hash;
    if (!h || h === '#' || h === '#/') return '/';
    return h.indexOf('#/') === 0 ? h.slice(1) : null;
  }

  function trouver(p) {
    for (var i = 0; i < routes.length; i++) {
      var m = p.match(routes[i].re);
      if (m) {
        try {
          return { vue: routes[i].vue, params: m.slice(1).map(decodeURIComponent) };
        } catch (e) {
          break; // paramètre mal encodé : page introuvable
        }
      }
    }
    return { vue: introuvable, params: [] };
  }

  /** Change de page : View Transitions si disponible, sinon fondu + glissé (Web Animations). */
  function transition(maj) {
    if (document.startViewTransition) {
      document.startViewTransition(maj);
      return;
    }
    var main = document.getElementById('contenu');
    var moi = ++jeton;
    var sortie = main.animate(
      [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(-12px)' }],
      { duration: 240, easing: EASE, fill: 'forwards' }
    );
    sortie.finished.then(function () {
      if (moi !== jeton) return; // une navigation plus récente a pris la main
      maj();
      sortie.cancel();
      main.animate(
        [{ opacity: 0, transform: 'translateY(24px)' }, { opacity: 1, transform: 'none' }],
        { duration: 520, easing: EASE }
      );
    });
  }

  function naviguer() {
    var p = chemin();
    if (p === null) {
      if (!premier) return; // simple ancre : on laisse le navigateur faire
      p = '/';
    }
    var r = trouver(p);
    var initial = premier;
    premier = false;
    var maj = function () {
      r.vue.apply(null, r.params);
      // Lecteurs d'écran : on place le focus sur le nouveau contenu (sauf au chargement).
      if (!initial) document.getElementById('contenu').focus({ preventScroll: true });
    };
    if (initial || reduit.matches) maj();
    else transition(maj);
  }

  return {
    route: route,
    introuvable: function (vue) { introuvable = vue; },
    demarrer: function () {
      window.addEventListener('hashchange', naviguer);
      naviguer();
    }
  };
})();
