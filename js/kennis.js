/* MWK – Kennis & nieuws: delen, inhoudsopgave, leesvoortgang en filters */

(function () {
  'use strict';

  // ── Gegevens van de huidige pagina ───────────────────────────
  function meta(sel, attr) {
    var el = document.querySelector(sel);
    return el ? el.getAttribute(attr || 'content') : '';
  }
  var pageUrl = meta('link[rel="canonical"]', 'href') || location.href.split('#')[0];
  var pageTitle = meta('meta[property="og:title"]') || document.title;

  // ── Melding onderin beeld ────────────────────────────────────
  var toast;
  function showToast(text) {
    if (!toast) {
      toast = document.createElement('div');
      toast.className = 'k-toast';
      toast.setAttribute('role', 'status');
      toast.setAttribute('aria-live', 'polite');
      document.body.appendChild(toast);
    }
    toast.textContent = text;
    toast.classList.add('is-visible');
    clearTimeout(showToast.t);
    showToast.t = setTimeout(function () { toast.classList.remove('is-visible'); }, 2400);
  }

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text);
    }
    return new Promise(function (resolve, reject) {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy') ? resolve() : reject(); } catch (e) { reject(e); }
      document.body.removeChild(ta);
    });
  }

  // ── Deelknoppen ──────────────────────────────────────────────
  // Elke knop met data-share="linkedin|whatsapp|mail|copy|native" werkt vanzelf.
  var enc = encodeURIComponent;
  var shareLinks = {
    linkedin: 'https://www.linkedin.com/sharing/share-offsite/?url=' + enc(pageUrl),
    whatsapp: 'https://wa.me/?text=' + enc(pageTitle + ' ' + pageUrl),
    mail: 'mailto:?subject=' + enc(pageTitle) + '&body=' + enc('Dit artikel van MWK Facilitaire Diensten is misschien interessant voor je:\n\n' + pageTitle + '\n' + pageUrl)
  };

  document.querySelectorAll('[data-share]').forEach(function (btn) {
    var type = btn.getAttribute('data-share');

    if (shareLinks[type]) {
      btn.setAttribute('href', shareLinks[type]);
      if (type !== 'mail') {
        btn.setAttribute('target', '_blank');
        btn.setAttribute('rel', 'noopener');
      }
      if (type === 'linkedin') {
        btn.addEventListener('click', function (e) {
          e.preventDefault();
          window.open(shareLinks.linkedin, 'linkedin-share', 'width=600,height=640,noopener');
        });
      }
      return;
    }

    if (type === 'copy') {
      btn.addEventListener('click', function () {
        copyText(pageUrl).then(function () {
          btn.classList.add('is-copied');
          showToast('Link gekopieerd');
          setTimeout(function () { btn.classList.remove('is-copied'); }, 2000);
        }, function () {
          showToast('Kopiëren lukte niet, kopieer de link uit de adresbalk');
        });
      });
      return;
    }

    if (type === 'native') {
      // Alleen tonen op apparaten met een eigen deelmenu (vooral mobiel)
      if (navigator.share) {
        btn.hidden = false;
        btn.addEventListener('click', function () {
          navigator.share({ title: pageTitle, url: pageUrl }).catch(function () {});
        });
      }
    }
  });

  // ── Inhoudsopgave (automatisch uit de h2-koppen) ─────────────
  var body = document.querySelector('.prose');
  var tocTargets = document.querySelectorAll('[data-toc]');

  function slugify(s) {
    return s.toLowerCase()
      .normalize('NFD').replace(/[̀-ͯ]/g, '')
      .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  }

  if (body && tocTargets.length) {
    var heads = Array.prototype.filter.call(body.querySelectorAll('h2'), function (h) {
      return !h.closest('.k-cta');
    });

    heads.forEach(function (h) {
      var clone = h.cloneNode(true);
      clone.querySelectorAll('.k-num').forEach(function (n) { n.remove(); });
      var label = h.getAttribute('data-toc-label') || clone.textContent.trim();
      var num = h.querySelector('.k-num');
      h._tocLabel = (num ? num.textContent.trim() + '. ' : '') + label;
      if (!h.id) h.id = slugify(label);
    });

    tocTargets.forEach(function (target) {
      var ol = document.createElement('ol');
      heads.forEach(function (h) {
        var li = document.createElement('li');
        var a = document.createElement('a');
        a.href = '#' + h.id;
        a.textContent = h._tocLabel;
        a.addEventListener('click', function () {
          var d = target.closest('details');
          if (d) d.open = false;
        });
        li.appendChild(a);
        ol.appendChild(li);
      });
      target.appendChild(ol);
    });

    // Actieve kop markeren
    var tocLinks = document.querySelectorAll('[data-toc] a');
    function markActive() {
      var current = heads[0];
      var offset = window.innerHeight * 0.3;
      heads.forEach(function (h) {
        if (h.getBoundingClientRect().top - offset <= 0) current = h;
      });
      tocLinks.forEach(function (a) {
        a.classList.toggle('is-active', current && a.getAttribute('href') === '#' + current.id);
      });
    }
    window.addEventListener('scroll', markActive, { passive: true });
    markActive();
  }

  // ── Leesvoortgang ────────────────────────────────────────────
  var bar = document.querySelector('.k-progress');
  if (bar && body) {
    var updateBar = function () {
      var rect = body.getBoundingClientRect();
      var total = rect.height - window.innerHeight * 0.6;
      var done = Math.min(Math.max(-rect.top + window.innerHeight * 0.2, 0), total);
      bar.style.transform = 'scaleX(' + (total > 0 ? done / total : 0) + ')';
    };
    window.addEventListener('scroll', updateBar, { passive: true });
    window.addEventListener('resize', updateBar);
    updateBar();
  }

  // ── Filter op categorie (overzichtspagina) ───────────────────
  // De knoppen worden gemaakt uit data-categorie van de kaarten,
  // en verschijnen pas zodra er artikelen in 2+ categorieën zijn.
  var filterBox = document.querySelector('[data-filters]');
  var posts = document.querySelectorAll('.k-post[data-categorie]');
  var cats = [];
  posts.forEach(function (p) {
    var c = p.getAttribute('data-categorie');
    if (cats.indexOf(c) === -1) cats.push(c);
  });
  if (filterBox && cats.length > 1) {
    ['alle'].concat(cats).forEach(function (c, i) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'k-filter' + (i === 0 ? ' is-active' : '');
      b.setAttribute('data-filter', c);
      b.setAttribute('aria-pressed', String(i === 0));
      b.textContent = c === 'alle' ? 'Alle artikelen' : c;
      filterBox.appendChild(b);
    });
  }
  var filters = document.querySelectorAll('.k-filter');
  if (filters.length) {
    filters.forEach(function (f) {
      f.addEventListener('click', function () {
        var cat = f.getAttribute('data-filter');
        filters.forEach(function (x) {
          x.classList.toggle('is-active', x === f);
          x.setAttribute('aria-pressed', String(x === f));
        });
        document.querySelectorAll('.k-post').forEach(function (p) {
          p.hidden = cat !== 'alle' && p.getAttribute('data-categorie') !== cat;
        });
      });
    });
  }
})();
