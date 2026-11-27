// Scroll-driven hero turntable, drag-to-rotate subsystem viewers, section reveal.
(function () {
  var dpr = Math.min(2, window.devicePixelRatio || 1);
  function loadFrames(prefix, n, ext, onFirst) {
    var imgs = []; for (var i = 0; i < n; i++) { (function (i) { var im = new Image(); im.decoding = 'async'; im.src = 'assets/render/' + prefix + '-' + (i < 10 ? '0' : '') + i + '.' + ext; im.onload = function () { if (onFirst && i === 0) onFirst(); }; imgs[i] = im; })(i); }
    return imgs;
  }
  function fit(cv) { var r = cv.getBoundingClientRect(); var w = Math.round(r.width * dpr), h = Math.round(r.height * dpr); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } }
  function draw(cv, im) { if (!im || !im.complete || !im.naturalWidth) return false; fit(cv); var c = cv.getContext('2d'); c.clearRect(0, 0, cv.width, cv.height); var s = Math.min(cv.width / im.naturalWidth, cv.height / im.naturalHeight), w = im.naturalWidth * s, h = im.naturalHeight * s; c.drawImage(im, (cv.width - w) / 2, (cv.height - h) / 2, w, h); return true; }

  // hero: scroll position picks the frame, callouts fade in one by one
  var stage = document.getElementById('hero-stage'), hero = document.getElementById('hero');
  if (stage && hero) {
    var N = 36, frames = loadFrames('hero', N, 'webp', function () { paint(); }), cur = -1, calls = [].slice.call(stage.querySelectorAll('.callout-l'));
    function paint() { var p = Math.max(0, Math.min(1, (window.scrollY - stage.offsetTop) / Math.max(1, stage.offsetHeight - window.innerHeight))), f = Math.min(N - 1, Math.floor(p * N));
      if (f !== cur || !hero.width) { if (draw(hero, frames[f])) cur = f; }
      calls.forEach(function (c, i) { c.classList.toggle('on', p > 0.1 + i * 0.12); }); }
    window.addEventListener('scroll', function () { requestAnimationFrame(paint); }, { passive: true }); window.addEventListener('resize', function () { cur = -1; paint(); }); paint();
  }

  // subsystem viewers: drag to rotate, slow auto-turn until the user touches it, tabs switch the view
  [].slice.call(document.querySelectorAll('.viewer')).forEach(function (v) {
    var views = JSON.parse(v.getAttribute('data-views')), cv = v.querySelector('canvas'), hint = v.querySelector('.hint'), tabs = v.parentNode.querySelectorAll('.tab');
    var set = null, idx = 0, frac = 0, user = false, vis = false, sets = {};
    function frames(i) { var key = views[i][1]; if (!sets[key]) sets[key] = { n: key === 'hero' ? 36 : 12, imgs: null, key: key }; var s = sets[key]; if (!s.imgs) s.imgs = loadFrames(s.key, s.n, 'webp', function () { show(); }); return s; }
    function show() { if (!set) return; var f = ((Math.round(frac) % set.n) + set.n) % set.n; draw(cv, set.imgs[f]); }
    function pick(i) { idx = i; set = frames(i); [].forEach.call(tabs, function (t, k) { t.classList.toggle('on', k === i); }); show(); }
    [].forEach.call(tabs, function (t, k) { t.addEventListener('click', function () { pick(k); }); });
    var down = false, x0 = 0, f0 = 0;
    v.addEventListener('pointerdown', function (e) { down = true; user = true; x0 = e.clientX; f0 = frac; v.setPointerCapture(e.pointerId); if (hint) hint.style.opacity = 0; });
    v.addEventListener('pointermove', function (e) { if (!down || !set) return; frac = f0 - (e.clientX - x0) / (v.clientWidth / set.n * 1.1); show(); });
    v.addEventListener('pointerup', function () { down = false; }); v.addEventListener('pointercancel', function () { down = false; });
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { vis = e.isIntersecting; if (vis && !set) pick(0); }); }, { rootMargin: '300px' }); io.observe(v);
    var last = 0; (function loop(t) { requestAnimationFrame(loop); if (!vis || user || !set) return; if (t - last > 90) { last = t; frac += 0.5; show(); } })(0);
    window.addEventListener('resize', show);
  });

  // reveal
  var els = [].slice.call(document.querySelectorAll('.reveal'));
  if (!('IntersectionObserver' in window)) { els.forEach(function (e) { e.classList.add('in'); }); return; }
  var io2 = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io2.unobserve(e.target); } }); }, { threshold: 0.12 });
  els.forEach(function (e) { io2.observe(e); });
  window.addEventListener('beforeprint', function () { els.forEach(function (e) { e.classList.add('in'); }); });
})();
