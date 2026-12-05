/*
  Moments premium — micro-interactions tirées du catalogue (sans dépendance, sans React).
  UNE LIGNE, après liquid-glass.js :
    <script src="moments.js"
      data-light=".carte, .side"          lumière qui suit la souris sur le contour (souris uniquement)
      data-reveal=".hero h1"              titre qui apparaît mot par mot (une fois par chargement)
      data-done=".tache" data-done-class="ok done"   gerbe de réussite quand une ligne passe à « fait »
      data-bump=".cnt"                    rebond d'un compteur quand son nombre change
      data-seg=".seg"                     pastille qui glisse avec un halo dans les sélecteurs
      data-ring=".recherche, .cta"        halo dégradé qui TOURNE autour de l'élément au survol, au clic dans un champ,
                                          ou tant que l'app lui met la classe « mo-busy » (envoi en cours…)
      data-ring-colors="irise"            « irise » (bleu → violet → rose → orange) ou « accent » (couleur de l'app)
      data-accent="rgb(var(--a2rgb))"     couleur de la lumière et des particules
    ></script>
  Chaque réglage est facultatif. Rien du code de l'app n'est modifié. Respecte « réduire les animations ».
*/
(function () {
  'use strict';
  var ME = document.currentScript, A = function (k) { return (ME && ME.getAttribute('data-' + k)) || ''; };
  var CFG = { ring: A('ring'), ringColors: A('ring-colors') || 'irise', light: A('light'), reveal: A('reveal'), done: A('done'), doneClass: (A('done-class') || 'ok done').split(/\s+/), bump: A('bump'), seg: A('seg'), accent: A('accent') || 'rgba(255,255,255,.9)' };
  var RM = matchMedia('(prefers-reduced-motion: reduce)'), FINE = matchMedia('(hover: hover) and (pointer: fine)');
  var SPRING = 'cubic-bezier(.34,1.56,.64,1)';

  var css = document.createElement('style'); css.id = 'moments-css';
  css.textContent =
    ':root{--mo-c:' + CFG.accent + '}' +
    '.mo-light{position:absolute;inset:-1px;border-radius:inherit;pointer-events:none;z-index:6;opacity:0;transition:opacity .35s;padding:1px;' +
    'background:radial-gradient(220px circle at var(--mo-x,50%) var(--mo-y,50%),var(--mo-c),transparent 62%);' +
    '-webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask:linear-gradient(#000 0 0) content-box exclude,linear-gradient(#000 0 0)}' +
    '.mo-light::after{content:"";position:absolute;inset:0;border-radius:inherit;background:radial-gradient(260px circle at var(--mo-x,50%) var(--mo-y,50%),rgba(255,255,255,.06),transparent 60%)}' +
    '.mo-lit>.mo-light{opacity:1}' +
    'mo-w{display:inline-block;white-space:pre;color:inherit}' +
    'mo-w,.mo-u{opacity:0;filter:blur(8px);transform:translateY(.25em);transition:opacity .6s,filter .6s,transform .7s ' + SPRING + '}' +
    '.mo-go mo-w,.mo-go .mo-u{opacity:1;filter:none;transform:none}' +
    '.mo-burst{position:fixed;width:0;height:0;pointer-events:none;z-index:2147483000}' +
    '.mo-burst i{position:absolute;left:-3px;top:-3px;width:6px;height:6px;border-radius:3px;background:var(--mo-c)}' +
    '.mo-seg{position:relative;isolation:isolate}' +
    '.mo-seg>.mo-thumb{position:absolute;left:0;top:0;z-index:0;pointer-events:none;background:rgba(255,255,255,.14);box-shadow:inset 0 1px 0 rgba(255,255,255,.22),0 10px 22px -10px var(--mo-c);' +
    'transition:transform .5s ' + SPRING + ',width .5s ' + SPRING + ',height .3s,opacity .2s}' +
    '.mo-seg>:not(.mo-thumb){position:relative;z-index:1}' +
    '.mo-seg>.on,.mo-seg>[aria-checked="true"],.mo-seg>[aria-selected="true"]{background:transparent!important;box-shadow:none!important}' +
    /* Halo tournant : un dégradé conique qui tourne (par transform, donc fluide), découpé en liseré + lueur extérieure */
    '.mo-ring,.mo-gm{position:absolute;overflow:hidden;' +
    '-webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask:linear-gradient(#000 0 0) content-box exclude,linear-gradient(#000 0 0)}' +
    '.mo-ring,.mo-glow{pointer-events:none;opacity:0;transition:opacity .45s}' +
    '.mo-ring{inset:-1.5px;padding:1.5px;z-index:7}' +
    /* la lueur = le même liseré, plus épais, flouté : douce, sans bord net */
    '.mo-glow{position:absolute;inset:-1.5px;z-index:6;filter:blur(7px)}.mo-gm{inset:0;padding:3px;border-radius:inherit}' +
    '.mo-ring i,.mo-glow i{position:absolute;left:50%;top:50%;width:var(--mo-d,300px);height:var(--mo-d,300px);margin:calc(var(--mo-d,300px) / -2) 0 0 calc(var(--mo-d,300px) / -2);' +
    'background:var(--mo-ring-g);animation:mo-rot 3.2s linear infinite paused;will-change:transform}' +

    '@keyframes mo-rot{to{transform:rotate(1turn)}}' +
    '.mo-ringed:is(:hover,:focus-within,.mo-busy)>:is(.mo-ring,.mo-glow){opacity:1}' +
    '.mo-ringed:is(:hover,:focus-within,.mo-busy)>:is(.mo-ring,.mo-glow) i{animation-play-state:running}' +
    ':root{--mo-ring-g:' + (CFG.ringColors === 'accent'
      ? 'conic-gradient(from 0deg,transparent 0 12%,var(--mo-c) 30%,#fff 44%,var(--mo-c) 58%,transparent 76% 100%)'
      : 'conic-gradient(from 0deg,transparent 0 10%,#5ab0ff 24%,#9b7bff 38%,#ff6fb5 52%,#ffa45c 64%,transparent 78% 100%)') + '}' +
    '@media (prefers-reduced-motion: reduce){.mo-ring i,.mo-glow i{animation:none!important}}' +
    '@media (prefers-reduced-motion: reduce){mo-w,.mo-u{transition:none;opacity:1;filter:none;transform:none}.mo-seg>.mo-thumb{transition:none}}';
  document.head.appendChild(css);

  var started = Date.now();
  function each(sel, fn, root) { if (!sel) return; (root || document).querySelectorAll(sel).forEach(fn); }

  /* 1. Lumière qui suit la souris */
  var lit = null, lq = 0, lx = 0, ly = 0;
  function addLight(el) {
    if (el.__moL) return; el.__moL = 1;
    if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
    var s = document.createElement('span'); s.className = 'mo-light'; s.setAttribute('aria-hidden', 'true'); s.setAttribute('data-glass-layer', ''); el.appendChild(s);
  }
  function onMove(e) {
    lx = e.clientX; ly = e.clientY; if (lq) return;
    lq = requestAnimationFrame(function () {
      lq = 0; var t = document.elementFromPoint(lx, ly), el = t && CFG.light && t.closest(CFG.light);
      if (el !== lit) { if (lit) lit.classList.remove('mo-lit'); lit = el; if (el) { addLight(el); el.classList.add('mo-lit'); } }
      if (el) { var r = el.getBoundingClientRect(); el.style.setProperty('--mo-x', (lx - r.left) + 'px'); el.style.setProperty('--mo-y', (ly - r.top) + 'px'); }
    });
  }
  if (CFG.light && FINE.matches) { addEventListener('pointermove', onMove, { passive: true }); document.addEventListener('pointerleave', function () { if (lit) lit.classList.remove('mo-lit'); lit = null; }); }

  /* 2. Titre qui apparaît mot par mot */
  var revealed = new WeakSet(), lastReveal = 0;
  function wrapWords(node, out) {
    [].slice.call(node.childNodes).forEach(function (n) {
      if (n.nodeType === 3 && n.textContent.trim()) {
        var f = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach(function (w) {
          if (!w) return; if (/^\s+$/.test(w)) { f.appendChild(document.createTextNode(w)); return; }
          var s = document.createElement('mo-w'); s.textContent = w; f.appendChild(s); out.push(s); // balise maison : les règles « h1 span » de l'app ne la touchent pas
        });
        n.parentNode.replaceChild(f, n);
      } else if (n.nodeType === 1 && n.tagName !== 'MO-W') {
        var cs = getComputedStyle(n);
        // texte en dégradé (background-clip:text) : on l'anime d'un bloc pour ne pas casser le dégradé
        if ((cs.backgroundClip || cs.webkitBackgroundClip) === 'text' || cs.webkitBackgroundClip === 'text') { n.classList.add('mo-u'); out.push(n); }
        else wrapWords(n, out);
      }
    });
  }
  function reveal(el) {
    if (revealed.has(el) || RM.matches || Date.now() - lastReveal < 300000 && lastReveal) return;
    revealed.add(el); lastReveal = Date.now();
    var words = []; wrapWords(el, words);
    words.forEach(function (w, i) { w.style.transitionDelay = (i * 70) + 'ms'; });
    el.classList.remove('mo-go'); void el.offsetWidth; requestAnimationFrame(function () { el.classList.add('mo-go'); });
    setTimeout(function () { words.forEach(function (w) { w.style.transitionDelay = ''; }); }, words.length * 70 + 900);
  }

  /* 3. Gerbe de réussite */
  function burst(target) {
    var r = target.getBoundingClientRect(); if (!r.width) return;
    var b = document.createElement('div'); b.className = 'mo-burst'; b.style.left = (r.left + r.width / 2) + 'px'; b.style.top = (r.top + r.height / 2) + 'px';
    var n = RM.matches ? 0 : 10;
    for (var i = 0; i < n; i++) {
      var p = document.createElement('i'), a = (i / n) * Math.PI * 2, d = 18 + Math.random() * 14;
      if (i % 2) p.style.background = '#fff';
      b.appendChild(p);
      p.animate([{ transform: 'translate(0,0) scale(1)', opacity: 1 }, { transform: 'translate(' + Math.cos(a) * d + 'px,' + Math.sin(a) * d + 'px) scale(.3)', opacity: 0 }], { duration: 620, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'forwards' });
    }
    document.body.appendChild(b); setTimeout(function () { b.remove(); }, 700);
    if (target.animate) target.animate([{ scale: '1' }, { scale: '1.35' }, { scale: '1' }], { duration: RM.matches ? 1 : 420, easing: SPRING });
  }
  function becameDone(m) {
    if (!CFG.done || m.attributeName !== 'class') return;
    var el = m.target; if (!el.matches || !el.matches(CFG.done) || Date.now() - started < 1500) return;
    var was = (m.oldValue || '').split(/\s+/), now = el.classList;
    if (!CFG.doneClass.some(function (c) { return now.contains(c) && was.indexOf(c) < 0; })) return;
    var box = el.querySelector('.cb, input[type="checkbox"], [role="checkbox"], [class*="check"]');
    if (box) burst(box); // pas de case à cocher dedans : ce n'est pas une tâche, on ne fait rien
  }

  /* 4. Rebond des compteurs */
  var counts = new WeakMap();
  function bumpCheck(el) {
    var v = el.textContent.trim(), old = counts.get(el); counts.set(el, v);
    if (old != null && old !== v && Date.now() - started > 1500 && el.animate && !RM.matches) el.animate([{ scale: '1' }, { scale: '1.45' }, { scale: '1' }], { duration: 450, easing: SPRING });
  }

  /* 5. Pastille qui glisse dans les sélecteurs */
  var segRO = 'ResizeObserver' in window ? new ResizeObserver(function (es) { es.forEach(function (e) { placeThumb(e.target); }); }) : null;
  function activeOf(seg) { return seg.querySelector(':scope > .on, :scope > [aria-checked="true"], :scope > [aria-selected="true"]'); }
  function addSeg(seg) {
    if (seg.__moS) return; seg.__moS = 1; seg.classList.add('mo-seg');
    var t = document.createElement('span'); t.className = 'mo-thumb'; t.setAttribute('aria-hidden', 'true'); t.setAttribute('data-glass-layer', ''); seg.insertBefore(t, seg.firstChild);
    if (segRO) segRO.observe(seg); placeThumb(seg);
  }
  function placeThumb(seg) {
    var t = seg.querySelector(':scope > .mo-thumb'), a = activeOf(seg); if (!t) return;
    if (!a || !a.offsetWidth) { t.style.opacity = 0; return; }
    t.style.opacity = 1; t.style.width = a.offsetWidth + 'px'; t.style.height = a.offsetHeight + 'px';
    t.style.borderRadius = getComputedStyle(a).borderRadius; t.style.transform = 'translate(' + a.offsetLeft + 'px,' + a.offsetTop + 'px)';
  }

  /* 6. Halo tournant */
  var ringRO = 'ResizeObserver' in window ? new ResizeObserver(function (es) { es.forEach(function (e) { sizeRing(e.target); }); }) : null;
  function sizeRing(el) {
    var r = el.getBoundingClientRect(), rad = parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0;
    rad = Math.min(rad, r.height / 2, r.width / 2);
    el.style.setProperty('--mo-d', Math.ceil(Math.hypot(r.width + 8, r.height + 8)) + 'px');
    var g = el.querySelector(':scope > .mo-glow'), ri = el.querySelector(':scope > .mo-ring');
    if (ri) ri.style.borderRadius = (rad + 1.5) + 'px'; if (g) g.style.borderRadius = (rad + 1.5) + 'px';
  }
  function addRing(el) {
    if (el.__moR || /^(INPUT|TEXTAREA|SELECT|IMG)$/.test(el.tagName)) return; el.__moR = 1; el.classList.add('mo-ringed');
    if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
    var g = document.createElement('span'), gm = document.createElement('span'), ri = document.createElement('span');
    g.className = 'mo-glow'; gm.className = 'mo-gm'; ri.className = 'mo-ring';
    gm.appendChild(document.createElement('i')); g.appendChild(gm); ri.appendChild(document.createElement('i'));
    [g, ri].forEach(function (s) { s.setAttribute('aria-hidden', 'true'); s.setAttribute('data-glass-layer', ''); el.appendChild(s); });
    sizeRing(el); if (ringRO) ringRO.observe(el);
  }

  /* Branchement : au chargement puis à chaque changement du DOM */
  function scan(root) {
    each(CFG.reveal, reveal, root);
    each(CFG.bump, function (el) { if (!counts.has(el)) counts.set(el, el.textContent.trim()); }, root);
    each(CFG.seg, addSeg, root);
    each(CFG.ring, addRing, root);
  }
  var q = 0;
  new MutationObserver(function (ms) {
    ms.forEach(function (m) {
      if (m.type === 'attributes') {
        becameDone(m);
        if (CFG.seg && m.target.parentElement && m.target.parentElement.__moS) placeThumb(m.target.parentElement);
      } else if (CFG.bump) {
        var c = (m.target.nodeType === 3 ? m.target.parentElement : m.target); c = c && c.closest && c.closest(CFG.bump);
        if (c) bumpCheck(c);
      }
    });
    if (!q) q = requestAnimationFrame(function () { q = 0; scan(document); });
  }).observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['class', 'aria-checked', 'aria-selected'], attributeOldValue: true });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { scan(document); }); else scan(document);
  window.Moments = { burst: burst, ring: addRing, rescan: function () { scan(document); } };
})();
