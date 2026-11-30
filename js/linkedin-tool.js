/* MWK – LinkedIn-tool: maakt posttekst, afbeelding en carrousel (PDF) van een kennisartikel.
   Gegevens komen uit nieuws/artikelen.js. */

(function () {
  'use strict';

  var DATA = window.MWK_ARTIKELEN || [];
  var C = {
    primary: '#2b3181', primaryD: '#1e2360', accent: '#6ac4cf', accentD: '#0099b1',
    accentL: '#e0f6f9', text: '#1a1d3b', textLt: '#5a6070', grayLt: '#f7f9fc', grayMd: '#e4e7f0'
  };
  var FONT = '"Open Sans", system-ui, sans-serif';
  var UTM = 'utm_source=linkedin&utm_medium=social&utm_campaign=nieuws';
  var JSPDF_URL = 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js';
  var FORMATS = { staand: [1080, 1350], vierkant: [1080, 1080], liggend: [1200, 627] };

  function $(s) { return document.querySelector(s); }
  function $$(s) { return Array.prototype.slice.call(document.querySelectorAll(s)); }

  var state = { art: null, type: 'afbeelding', format: 'staand', linkMode: 'post' };
  var img = {};       // geladen beelden (foto, logo's)
  var slideCanvases = [];

  // ── Opslag (alleen gemak; werkt ook zonder) ──────────────────
  function store(key, val) {
    try {
      if (val === undefined) return localStorage.getItem('mwk-li-' + key);
      if (val === null) localStorage.removeItem('mwk-li-' + key);
      else localStorage.setItem('mwk-li-' + key, val);
    } catch (e) { return null; }
  }

  // ── Beelden laden ────────────────────────────────────────────
  function loadImg(src) {
    return new Promise(function (resolve) {
      var i = new Image();
      i.onload = function () { resolve(i); };
      i.onerror = function () { resolve(null); };
      i.src = src;
    });
  }

  // Logo's maken uit het inline SVG-logo in de kop van deze pagina
  function logoVariant(css, viewBox, w, h) {
    var base = $('.lt-top .logo-svg').outerHTML;
    var m = base.replace(/<svg[^>]*>/, '<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + viewBox + '" width="' + w + '" height="' + h + '">');
    m = m.replace('</defs>', '<style>' + css + '</style></defs>');
    return loadImg('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(m));
  }

  function loadLogos() {
    return Promise.all([
      logoVariant('', '0 0 422 157.69', 844, 315),
      logoVariant('.l1{fill:#fff}.l2{fill:#fff;opacity:.85}', '0 0 422 157.69', 844, 315),
      logoVariant('.l1,.l2{display:none}', '0 0 201.25 157.69', 805, 631),
      logoVariant('.l1,.l2{display:none}.l3,.l4{fill:#fff}', '0 0 201.25 157.69', 805, 631)
    ]).then(function (r) {
      img.logo = r[0]; img.logoWhite = r[1]; img.symbol = r[2]; img.symbolWhite = r[3];
    });
  }

  function loadFonts() {
    if (!document.fonts || !document.fonts.load) return Promise.resolve();
    return Promise.all(['400', '600', '700', '300'].map(function (w) {
      return document.fonts.load(w + ' 40px "Open Sans"');
    })).catch(function () {});
  }

  // ── Tekenhulpjes ─────────────────────────────────────────────
  function font(ctx, weight, size) { ctx.font = weight + ' ' + size + 'px ' + FONT; }

  function cover(ctx, im, x, y, w, h, fx, fy) {
    if (!im) { ctx.fillStyle = C.grayMd; ctx.fillRect(x, y, w, h); return; }
    var r = Math.max(w / im.width, h / im.height);
    var sw = w / r, sh = h / r;
    ctx.drawImage(im, (im.width - sw) * (fx == null ? .5 : fx), (im.height - sh) * (fy == null ? .5 : fy), sw, sh, x, y, w, h);
  }

  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function wrap(ctx, text, maxW) {
    var out = [];
    String(text).split('\n').forEach(function (para) {
      var words = para.split(/\s+/).filter(Boolean), line = '';
      words.forEach(function (w) {
        var test = line ? line + ' ' + w : w;
        if (ctx.measureText(test).width <= maxW || !line) line = test;
        else { out.push(line); line = w; }
      });
      out.push(line);
    });
    return out;
  }

  // Zoek de grootste letter waarbij de tekst binnen de grenzen past
  function fit(ctx, text, o) {
    var lh = o.lh || 1.2;
    for (var s = o.size; s >= o.min; s -= 2) {
      font(ctx, o.weight, s);
      var ls = wrap(ctx, text, o.maxW);
      var widthOk = ls.every(function (l) { return ctx.measureText(l).width <= o.maxW; });
      if (widthOk && ls.length <= (o.maxLines || 99) && (!o.maxH || ls.length * s * lh <= o.maxH)) {
        return { size: s, lines: ls, lh: s * lh };
      }
    }
    font(ctx, o.weight, o.min);
    var l = wrap(ctx, text, o.maxW).slice(0, o.maxLines || 99);
    return { size: o.min, lines: l, lh: o.min * lh };
  }

  function drawLines(ctx, f, x, y) {
    f.lines.forEach(function (l, i) { ctx.fillText(l, x, y + i * f.lh); });
    return y + f.lines.length * f.lh;
  }

  function spacing(ctx, px) { if ('letterSpacing' in ctx) ctx.letterSpacing = px + 'px'; }

  function chip(ctx, text, x, y, o) {
    o = o || {};
    var size = o.size || 24;
    font(ctx, 700, size);
    spacing(ctx, size * 0.12);
    var t = text.toUpperCase();
    var w = ctx.measureText(t).width + size * 1.4, h = size * 2;
    ctx.fillStyle = o.bg || C.accentL;
    rr(ctx, x, y, w, h, h / 2); ctx.fill();
    if (o.border) { ctx.strokeStyle = o.border; ctx.lineWidth = 2; ctx.stroke(); }
    ctx.fillStyle = o.fg || C.accentD;
    ctx.textBaseline = 'middle';
    ctx.fillText(t, x + size * 0.7, y + h / 2 + 1);
    ctx.textBaseline = 'top';
    spacing(ctx, 0);
    return h;
  }

  function drawLogo(ctx, im, x, y, h) {
    if (im) ctx.drawImage(im, x, y, h * 422 / 157.69, h);
  }

  function watermark(ctx, im, x, y, w, alpha) {
    if (!im) return;
    ctx.save(); ctx.globalAlpha = alpha;
    ctx.drawImage(im, x, y, w, w * 157.69 / 201.25);
    ctx.restore();
  }

  function shortUrl() { return 'mwk.nl/nieuws'; }

  // ── Afbeelding voor een post ─────────────────────────────────
  function drawPost(canvas) {
    var d = FORMATS[state.format], W = d[0], H = d[1];
    canvas.width = W; canvas.height = H;
    var ctx = canvas.getContext('2d');
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H);
    var title = $('#lt-kop').value.trim() || state.art.titel;

    if (state.format === 'liggend') {
      var pw = Math.round(W * 0.46);
      cover(ctx, img.photo, 0, 0, pw, H, .5, .35);
      var g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, C.accent); g.addColorStop(1, C.accentD);
      ctx.fillStyle = g; ctx.fillRect(pw, 0, 8, H);
      watermark(ctx, img.symbol, W - 250, H - 210, 300, .08);
      var x = pw + 60, maxW = W - x - 56;
      chip(ctx, state.art.categorie, x, 54, { size: 18 });
      var f = fit(ctx, title, { maxW: maxW, maxH: H - 120 - 130, size: 48, min: 28, weight: 700, lh: 1.22 });
      ctx.fillStyle = C.primary; font(ctx, 700, f.size);
      drawLines(ctx, f, x, 116);
      drawLogo(ctx, img.logo, x - 6, H - 56 - 62, 62);
      return;
    }

    var ph = state.format === 'staand' ? 720 : 500;
    cover(ctx, img.photo, 0, 0, W, ph + 60, .5, .3);
    // witte onderkant met afgeronde bovenhoeken
    ctx.fillStyle = '#fff';
    rr(ctx, 0, ph, W, H - ph + 80, 44); ctx.fill();
    // turquoise accentlijn
    var g2 = ctx.createLinearGradient(72, 0, 272, 0);
    g2.addColorStop(0, C.accent); g2.addColorStop(1, C.accentD);
    ctx.fillStyle = g2; rr(ctx, 72, ph, 200, 8, 4); ctx.fill();
    watermark(ctx, img.symbol, W - 250, ph + 26, 330, .07);

    var x2 = 72, chipY = ph + 56;
    chip(ctx, state.art.categorie, x2, chipY, { size: 24 });
    var top = chipY + 48 + 36, bottom = H - 60 - 70 - 44;
    var f2 = fit(ctx, title, { maxW: W - 144, maxH: bottom - top, maxLines: 4, size: 66, min: 38, weight: 700, lh: 1.2 });
    ctx.fillStyle = C.primary; font(ctx, 700, f2.size);
    drawLines(ctx, f2, x2, top);

    drawLogo(ctx, img.logo, x2 - 6, H - 60 - 70, 70);
    font(ctx, 600, 26); ctx.fillStyle = C.textLt; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
    ctx.fillText('Lees het artikel op ' + shortUrl(), W - 72, H - 60 - 35);
    ctx.textAlign = 'left'; ctx.textBaseline = 'top';
  }

  // ── Carrousel ────────────────────────────────────────────────
  var SW = 1080, SH = 1350;

  function slideCover(ctx, total) {
    cover(ctx, img.photo, 0, 0, SW, SH, .5, .4);
    var g = ctx.createLinearGradient(0, SH * .2, 0, SH);
    g.addColorStop(0, 'rgba(20,24,74,0)');
    g.addColorStop(.5, 'rgba(20,24,74,.82)');
    g.addColorStop(1, 'rgba(20,24,74,.97)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, SW, SH);

    // logo op wit label
    ctx.fillStyle = '#fff'; rr(ctx, 64, 64, 300, 112, 26); ctx.fill();
    drawLogo(ctx, img.logo, 82, 80, 80);

    var f = fit(ctx, state.art.titel, { maxW: SW - 160, maxLines: 6, size: 86, min: 54, weight: 700, lh: 1.16 });
    var bottom = SH - 200, y = bottom - f.lines.length * f.lh;
    chip(ctx, state.art.categorie, 80, y - 100, { size: 26, bg: 'rgba(106,196,207,.18)', fg: C.accent, border: 'rgba(106,196,207,.5)' });
    ctx.fillStyle = '#fff'; font(ctx, 700, f.size);
    drawLines(ctx, f, 80, y);

    // swipe-regel
    ctx.fillStyle = C.accent; rr(ctx, 80, SH - 128, 200, 6, 3); ctx.fill();
    font(ctx, 700, 32); ctx.fillStyle = '#fff'; ctx.textBaseline = 'middle';
    ctx.fillText('Swipe voor de checklist  →', 80, SH - 80);
    font(ctx, 600, 28); ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.textAlign = 'right';
    ctx.fillText('1 / ' + total, SW - 80, SH - 80);
    ctx.textAlign = 'left'; ctx.textBaseline = 'top';
  }

  function slideContent(ctx, s, n, total) {
    ctx.fillStyle = C.grayLt; ctx.fillRect(0, 0, SW, SH);
    var g = ctx.createLinearGradient(0, 0, SW, 0);
    g.addColorStop(0, C.accent); g.addColorStop(1, C.accentD);
    ctx.fillStyle = g; ctx.fillRect(0, 0, SW, 12);
    watermark(ctx, img.symbol, SW - 470, SH - 520, 620, .06);

    font(ctx, 700, 26); spacing(ctx, 4); ctx.fillStyle = C.accentD;
    ctx.fillText((s.label || '').toUpperCase(), 80, 96);
    spacing(ctx, 0);
    font(ctx, 600, 26); ctx.fillStyle = C.textLt; ctx.textAlign = 'right';
    ctx.fillText(n + ' / ' + total, SW - 80, 96);
    ctx.textAlign = 'left';

    var ft = fit(ctx, s.titel, { maxW: SW - 160, maxLines: 3, size: (s.punten || []).length > 3 ? 72 : 84, min: 54, weight: 700, lh: 1.15 });
    ctx.fillStyle = C.primary; font(ctx, 700, ft.size);
    var y = drawLines(ctx, ft, 80, 160) + 60;

    // punten: schaal omlaag tot alles past
    var limit = SH - 185, pts = s.punten || [];
    var pad = 40, icon = 58, gap = 26, basePad = 40, baseGap = 26, innerX = 80 + pad + icon + 26, innerW = SW - 80 - pad - innerX;
    var layout, scale;
    for (scale = 1.25; scale >= .62; scale -= .04) {
      var kS = Math.round(38 * scale), tS = Math.round(31 * scale), total2 = 0;
      pad = Math.round(basePad * Math.min(1, scale)); gap = Math.round(baseGap * Math.min(1, scale));
      layout = pts.map(function (p) {
        font(ctx, 700, kS); var kl = wrap(ctx, p.kop, innerW);
        font(ctx, 400, tS); var tl = p.tekst ? wrap(ctx, p.tekst, innerW) : [];
        var h = pad * 2 + kl.length * kS * 1.25 + (tl.length ? 10 + tl.length * tS * 1.45 : 0);
        total2 += h + gap;
        return { kl: kl, tl: tl, h: Math.max(h, icon + pad * 2), kS: kS, tS: tS };
      });
      if (y + total2 - gap <= limit) break;
    }
    layout.forEach(function (L) {
      ctx.save();
      ctx.shadowColor = 'rgba(43,49,129,.08)'; ctx.shadowBlur = 24; ctx.shadowOffsetY = 6;
      ctx.fillStyle = '#fff'; rr(ctx, 80, y, SW - 160, L.h, 28); ctx.fill();
      ctx.restore();
      ctx.strokeStyle = C.grayMd; ctx.lineWidth = 2; rr(ctx, 80, y, SW - 160, L.h, 28); ctx.stroke();
      // vinkje
      var cx = 80 + pad + icon / 2, cy = y + pad + icon / 2;
      var gi = ctx.createLinearGradient(cx - 25, cy - 25, cx + 25, cy + 25);
      gi.addColorStop(0, C.accent); gi.addColorStop(1, C.accentD);
      ctx.fillStyle = gi; ctx.beginPath(); ctx.arc(cx, cy, icon / 2, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.beginPath(); ctx.moveTo(cx - 11, cy + 1); ctx.lineTo(cx - 3, cy + 9); ctx.lineTo(cx + 12, cy - 8); ctx.stroke();

      var ty = y + pad;
      ctx.fillStyle = C.primary; font(ctx, 700, L.kS);
      L.kl.forEach(function (l) { ctx.fillText(l, innerX, ty); ty += L.kS * 1.25; });
      if (L.tl.length) {
        ty += 10; ctx.fillStyle = C.textLt; font(ctx, 400, L.tS);
        L.tl.forEach(function (l) { ctx.fillText(l, innerX, ty); ty += L.tS * 1.45; });
      }
      y += L.h + gap;
    });

    drawLogo(ctx, img.logo, 74, SH - 70 - 64, 64);
    font(ctx, 600, 26); ctx.fillStyle = C.textLt; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
    ctx.fillText(shortUrl(), SW - 80, SH - 70 - 32);
    ctx.textAlign = 'left'; ctx.textBaseline = 'top';
  }

  function slideCta(ctx, total) {
    var g = ctx.createLinearGradient(0, 0, SW, SH);
    g.addColorStop(0, C.primaryD); g.addColorStop(1, C.primary);
    ctx.fillStyle = g; ctx.fillRect(0, 0, SW, SH);
    var rg = ctx.createRadialGradient(SW, 0, 0, SW, 0, 900);
    rg.addColorStop(0, 'rgba(106,196,207,.45)'); rg.addColorStop(1, 'rgba(106,196,207,0)');
    ctx.fillStyle = rg; ctx.fillRect(0, 0, SW, SH);
    watermark(ctx, img.symbolWhite, SW - 560, SH - 640, 760, .1);

    drawLogo(ctx, img.logoWhite, 74, 90, 84);

    font(ctx, 700, 26); spacing(ctx, 4); ctx.fillStyle = C.accent;
    ctx.fillText('MEER WETEN?', 80, 360);
    spacing(ctx, 0);
    var f = fit(ctx, 'Benieuwd wat MWK voor uw complex kan betekenen?', { maxW: SW - 160, maxLines: 4, size: 76, min: 52, weight: 700, lh: 1.17 });
    ctx.fillStyle = '#fff'; font(ctx, 700, f.size);
    var y = drawLines(ctx, f, 80, 410) + 34;
    var f2 = fit(ctx, 'Wij komen graag vrijblijvend langs om uw complex te bekijken.', { maxW: SW - 220, maxLines: 3, size: 36, min: 28, weight: 400, lh: 1.45 });
    ctx.fillStyle = 'rgba(255,255,255,.8)'; font(ctx, 400, f2.size);
    y = drawLines(ctx, f2, 80, y) + 56;

    // knop
    var label = 'Lees het hele artikel op ' + shortUrl();
    font(ctx, 700, 32);
    var bw = ctx.measureText(label).width + 96;
    ctx.fillStyle = C.accentD; rr(ctx, 80, y, bw, 92, 46); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.textBaseline = 'middle';
    ctx.fillText(label, 128, y + 47);

    font(ctx, 600, 30); ctx.fillStyle = 'rgba(255,255,255,.85)';
    ctx.fillText('085 250 1480   ·   info@mwk.nl', 80, SH - 110);
    font(ctx, 600, 26); ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.textAlign = 'right';
    ctx.fillText(total + ' / ' + total, SW - 80, SH - 110);
    ctx.textAlign = 'left'; ctx.textBaseline = 'top';
  }

  function drawSlides() {
    var box = $('#lt-slides');
    box.innerHTML = '';
    slideCanvases = [];
    var slides = state.art.slides || [];
    var total = slides.length + 2;
    for (var i = 0; i < total; i++) {
      var c = document.createElement('canvas');
      c.width = SW; c.height = SH;
      var ctx = c.getContext('2d'); ctx.textBaseline = 'top';
      if (i === 0) slideCover(ctx, total);
      else if (i === total - 1) slideCta(ctx, total);
      else slideContent(ctx, slides[i - 1], i + 1, total);
      var fig = document.createElement('figure');
      var cap = document.createElement('figcaption');
      cap.textContent = 'Slide ' + (i + 1);
      fig.appendChild(c); fig.appendChild(cap);
      box.appendChild(fig);
      slideCanvases.push(c);
    }
  }

  // ── Tekst ────────────────────────────────────────────────────
  function articleUrl() { return state.art.url + (state.art.url.indexOf('?') > -1 ? '&' : '?') + UTM; }

  function finalText() {
    var t = $('#lt-tekst').value;
    if (state.linkMode === 'reactie') {
      t = t.split('\n').map(function (line) {
        return line.indexOf('{link}') > -1 ? '🔗 De link naar het volledige artikel staat in de eerste reactie.' : line;
      }).join('\n');
    }
    return t.replace(/\{link\}/g, articleUrl());
  }

  function commentText() { return 'Lees het volledige artikel hier: ' + articleUrl(); }

  function updateText() {
    var t = finalText();
    var n = Array.from ? Array.from(t).length : t.length;
    var counter = $('#lt-counter');
    counter.textContent = n.toLocaleString('nl-NL') + ' / 3.000';
    counter.classList.toggle('is-over', n > 3000);
    $('#lt-comment').hidden = state.linkMode !== 'reactie';
    $('#lt-comment-text').textContent = commentText();
    store('tekst-' + state.art.slug, $('#lt-tekst').value);
    renderPreviewText(t);
  }

  // Voorbeeldtekst met "…meer" zoals LinkedIn
  var expanded = false;
  function renderPreviewText(t) {
    var box = $('#li-text');
    box.innerHTML = '';
    var cut = t;
    if (!expanded) {
      var ls = t.split('\n'), shown = [], count = 0;
      for (var i = 0; i < ls.length && shown.length < 3; i++) {
        if (count + ls[i].length > 210) { shown.push(ls[i].slice(0, Math.max(0, 210 - count))); count = 999; break; }
        shown.push(ls[i]); count += ls[i].length;
      }
      cut = shown.join('\n');
      if (cut.length >= t.length) expanded = true;
    }
    var display = expanded ? t : cut.replace(/\s+$/, '');
    // links blauw tonen
    display.split(/(https?:\/\/\S+|#\w+)/).forEach(function (part) {
      if (/^https?:\/\//.test(part) || /^#\w+/.test(part)) {
        var a = document.createElement('a'); a.textContent = part; box.appendChild(a);
      } else box.appendChild(document.createTextNode(part));
    });
    if (!expanded) {
      box.appendChild(document.createTextNode('… '));
      var more = document.createElement('button');
      more.type = 'button'; more.className = 'li-post__more'; more.textContent = 'meer';
      more.addEventListener('click', function () { expanded = true; renderPreviewText(finalText()); });
      box.appendChild(more);
    }
  }

  // ── Voorbeeld-media ──────────────────────────────────────────
  function copyCanvas(src) {
    var c = document.createElement('canvas');
    c.width = src.width; c.height = src.height;
    c.getContext('2d').drawImage(src, 0, 0);
    return c;
  }

  function updateMedia() {
    var box = $('#li-media');
    box.innerHTML = '';
    if (state.type === 'afbeelding') {
      box.appendChild(copyCanvas($('#lt-canvas')));
    } else if (state.type === 'carrousel' && slideCanvases[0]) {
      box.appendChild(copyCanvas(slideCanvases[0]));
      var bar = document.createElement('div');
      bar.className = 'li-post__doc';
      bar.innerHTML = '<span></span><span>1 / ' + slideCanvases.length + ' →</span>';
      bar.firstChild.textContent = state.art.titel.length > 48 ? state.art.titel.slice(0, 46) + '…' : state.art.titel;
      box.appendChild(bar);
    } else if (state.type === 'link') {
      if (state.linkMode === 'reactie') return;
      var im = document.createElement('img');
      im.src = state.art.linkvoorbeeld || state.art.afbeelding; im.alt = '';
      im.style.aspectRatio = '1200 / 630'; im.style.objectFit = 'cover';
      var cap = document.createElement('div');
      cap.className = 'li-post__link';
      cap.innerHTML = '<strong></strong><span>mwk.nl</span>';
      cap.firstChild.textContent = state.art.titel;
      box.appendChild(im); box.appendChild(cap);
    }
  }

  function redrawImage() {
    if (!state.art) return;
    drawPost($('#lt-canvas'));
    if (state.type === 'afbeelding') updateMedia();
  }

  // ── Downloads ────────────────────────────────────────────────
  function showMsg(html) {
    var m = $('#lt-msg');
    m.innerHTML = html;
    m.hidden = !html;
    if (html) m.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
  var TAINT_MSG = 'De browser blokkeert het opslaan omdat deze pagina als lokaal bestand is geopend. ' +
    'Gebruik de tool via de website: <strong>www.mwk.nl/nieuws/linkedin-post.html</strong>.';

  function saveBlob(blob, name) {
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
  }

  function downloadImage() {
    try {
      $('#lt-canvas').toBlob(function (b) {
        if (b) saveBlob(b, state.art.slug + '-linkedin-' + state.format + '.png');
      }, 'image/png');
      showMsg('');
    } catch (e) { showMsg(TAINT_MSG); }
  }

  function loadScript(src) {
    return new Promise(function (resolve, reject) {
      if (window.jspdf) return resolve();
      var s = document.createElement('script');
      s.src = src; s.onload = resolve; s.onerror = reject;
      document.head.appendChild(s);
    });
  }

  function downloadPdf() {
    var btn = $('#lt-download-pdf');
    var label = btn.lastChild.textContent;
    btn.disabled = true; btn.lastChild.textContent = ' PDF maken…';
    var done = function () { btn.disabled = false; btn.lastChild.textContent = label; };
    var pages;
    try {
      pages = slideCanvases.map(function (c) { return c.toDataURL('image/jpeg', .92); });
    } catch (e) { showMsg(TAINT_MSG); done(); return; }
    loadScript(JSPDF_URL).then(function () {
      var JsPDF = window.jspdf.jsPDF;
      var pdf = new JsPDF({ orientation: 'portrait', unit: 'px', format: [SW, SH], hotfixes: ['px_scaling'], compress: true });
      pdf.setProperties({ title: state.art.titel, author: 'MWK Facilitaire Diensten' });
      pages.forEach(function (p, i) {
        if (i > 0) pdf.addPage([SW, SH], 'portrait');
        pdf.addImage(p, 'JPEG', 0, 0, SW, SH);
      });
      pdf.save(state.art.slug + '-carrousel.pdf');
      showMsg('');
      done();
    }, function () {
      showMsg('De PDF-module kon niet worden geladen. Controleer de internetverbinding en probeer het opnieuw.');
      done();
    });
  }

  // ── Kopiëren ─────────────────────────────────────────────────
  function copy(text, btn) {
    var ok = function () {
      var old = btn.innerHTML;
      btn.classList.add('is-done');
      btn.textContent = 'Gekopieerd ✓';
      setTimeout(function () { btn.classList.remove('is-done'); btn.innerHTML = old; }, 1800);
    };
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(ok, fallback);
    } else fallback();
    function fallback() {
      var ta = document.createElement('textarea');
      ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); ok(); } catch (e) {}
      ta.remove();
    }
  }

  // ── Artikel kiezen ───────────────────────────────────────────
  function selectArticle(slug) {
    state.art = DATA.filter(function (a) { return a.slug === slug; })[0] || DATA[0];
    store('artikel', state.art.slug);
    $('#lt-tekst').value = store('tekst-' + state.art.slug) || state.art.posttekst;
    $('#lt-kop').value = state.art.beeldtitel || state.art.titel;
    $('#lt-og-img').src = state.art.linkvoorbeeld || state.art.afbeelding;
    $('#lt-og-title').textContent = state.art.titel;
    expanded = false;
    return loadImg(state.art.afbeelding).then(function (p) {
      img.photo = p;
      redrawImage();
      drawSlides();
      updateText();
      updateMedia();
    });
  }

  function setType(type) {
    state.type = type;
    $$('.lt-tab').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.type === type)); });
    $('#lt-panel-afbeelding').hidden = type !== 'afbeelding';
    $('#lt-panel-carrousel').hidden = type !== 'carrousel';
    $('#lt-panel-link').hidden = type !== 'link';
    if (type === 'link' && state.linkMode !== 'post') setLinkMode('post');
    store('type', type);
    updateMedia();
  }

  function setLinkMode(mode) {
    state.linkMode = mode;
    $$('[data-linkmode]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.linkmode === mode)); });
    updateText();
    updateMedia();
  }

  // ── Start ────────────────────────────────────────────────────
  function init() {
    if (!DATA.length) { showMsg('Er staan nog geen artikelen in nieuws/artikelen.js.'); return; }

    var sel = $('#lt-artikel');
    DATA.forEach(function (a) {
      var o = document.createElement('option');
      o.value = a.slug; o.textContent = a.titel;
      sel.appendChild(o);
    });
    var start = (location.hash || '').slice(1) || store('artikel') || DATA[0].slug;
    if (!DATA.some(function (a) { return a.slug === start; })) start = DATA[0].slug;
    sel.value = start;
    sel.addEventListener('change', function () { selectArticle(sel.value); });

    $$('.lt-tab').forEach(function (b) { b.addEventListener('click', function () { setType(b.dataset.type); }); });
    $$('[data-linkmode]').forEach(function (b) { b.addEventListener('click', function () { setLinkMode(b.dataset.linkmode); }); });
    $$('[data-format]').forEach(function (b) {
      b.addEventListener('click', function () {
        state.format = b.dataset.format;
        $$('[data-format]').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
        redrawImage();
      });
    });

    $('#lt-tekst').addEventListener('input', function () { expanded = false; updateText(); });
    $('#lt-kop').addEventListener('input', redrawImage);
    $('#lt-copy').addEventListener('click', function () { copy(finalText(), this); });
    $('#lt-copy-comment').addEventListener('click', function () { copy(commentText(), this); });
    $('#lt-open').addEventListener('click', function () {
      window.open('https://www.linkedin.com/feed/?shareActive=true&text=' + encodeURIComponent(finalText()), '_blank', 'noopener');
    });
    $('#lt-reset').addEventListener('click', function () {
      if (!confirm('Uw aanpassingen aan de posttekst weggooien en de standaardtekst terugzetten?')) return;
      store('tekst-' + state.art.slug, null);
      $('#lt-tekst').value = state.art.posttekst;
      expanded = false; updateText();
    });
    $('#lt-download-img').addEventListener('click', downloadImage);
    $('#lt-download-pdf').addEventListener('click', downloadPdf);

    var t = (location.search.match(/type=(\w+)/) || [])[1] || store('type');
    Promise.all([loadFonts(), loadLogos()]).then(function () {
      return selectArticle(start);
    }).then(function () {
      setType(FORMATS && (t === 'carrousel' || t === 'link') ? t : 'afbeelding');
    });
  }

  init();
})();
