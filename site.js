// Live three.js CAD viewers (hero turntable on scroll, drag-to-rotate subsystem views) with pre-rendered image frames as the starting point and the fallback.
(function () {
  var dpr = Math.min(1.75, window.devicePixelRatio || 1);
  var VIEWS = { hero: { names: ['.*'], elev: 20, margin: 0.86, n: 36 }, drive: { names: ['drive', 'body', 'swerve[1-4]'], elev: 24, margin: 0.86, n: 12 }, swerve: { names: ['swerve1'], elev: 20, margin: 0.86, n: 12 }, intake: { names: ['intake', 'intake_arm', 'intake_glass'], elev: 22, margin: 0.86, n: 12 }, shooter: { names: ['shooter'], elev: 22, margin: 0.86, n: 12 } };
  var START = -35, live = null;                           // live = the 3D engine once the model has loaded
  // ---------------- image frames (instant, and the fallback) ----------------
  function loadFrames(prefix, n, onFirst) { var a = []; for (var i = 0; i < n; i++) { (function (i) { var im = new Image(); im.decoding = 'async'; im.src = 'assets/render/' + prefix + '-' + (i < 10 ? '0' : '') + i + '.webp'; im.onload = function () { if (onFirst && i === 0) onFirst(); }; a[i] = im; })(i); } return a; }
  function fit(cv) { var r = cv.getBoundingClientRect(), w = Math.round(r.width * dpr), h = Math.round(r.height * dpr); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } }
  function drawImg(cv, im) { if (!im || !im.complete || !im.naturalWidth) return false; fit(cv); var c = cv.getContext('2d'); c.clearRect(0, 0, cv.width, cv.height); var s = Math.min(cv.width / im.naturalWidth, cv.height / im.naturalHeight), w = im.naturalWidth * s, h = im.naturalHeight * s; c.drawImage(im, (cv.width - w) / 2, (cv.height - h) / 2, w, h); return true; }
  // a "view" paints either a frame or the live model at an angle (degrees, 0 = first frame)
  function Painter(cv, key) { this.cv = cv; this.key = key; this.frames = null; this.n = VIEWS[key].n; this.angle = START; }
  Painter.prototype.paint = function () {
    if (live) { live.render(this.key, this.cv, this.angle); return; }
    if (!this.frames) this.frames = loadFrames(this.key, this.n, (function () { this.paint(); }).bind(this));
    var f = Math.round(((this.angle - START) / 360) * this.n); f = ((f % this.n) + this.n) % this.n; drawImg(this.cv, this.frames[f]);
  };
  var painters = [];

  // ---------------- hero: scroll turns the robot ----------------
  var stage = document.getElementById('hero-stage'), hero = document.getElementById('hero'), calls = stage ? [].slice.call(stage.querySelectorAll('.callout-l')) : [];
  var heroP = hero ? new Painter(hero, 'hero') : null;
  function heroUpdate() { if (!stage || !heroP) return; var p = Math.max(0, Math.min(1, (window.scrollY - stage.offsetTop) / Math.max(1, stage.offsetHeight - window.innerHeight))); heroP.angle = START + p * 340; heroP.paint(); calls.forEach(function (c, i) { c.classList.toggle('on', p > 0.1 + i * 0.12); }); }
  if (heroP) { window.addEventListener('scroll', function () { requestAnimationFrame(heroUpdate); }, { passive: true }); window.addEventListener('resize', heroUpdate); heroUpdate(); }

  // ---------------- subsystem viewers: drag to rotate, slow auto-turn until touched ----------------
  [].slice.call(document.querySelectorAll('.viewer')).forEach(function (v) {
    var views = JSON.parse(v.getAttribute('data-views')), cv = v.querySelector('canvas'), hint = v.querySelector('.hint'), tabs = v.parentNode.querySelectorAll('.tab');
    var cur = null, user = false, vis = false, ps = {};
    function pickView(i) { var key = views[i][1]; ps[key] = ps[key] || new Painter(cv, key); var keep = cur ? cur.angle : START; cur = ps[key]; cur.angle = keep; painters.push(cur); [].forEach.call(tabs, function (t, k) { t.classList.toggle('on', k === i); }); cur.paint(); }
    [].forEach.call(tabs, function (t, k) { t.addEventListener('click', function () { pickView(k); }); });
    var down = false, x0 = 0, a0 = 0, y0 = 0, e0 = 0;
    v.addEventListener('pointerdown', function (e) { down = true; user = true; x0 = e.clientX; a0 = cur ? cur.angle : 0; v.setPointerCapture(e.pointerId); if (hint) hint.style.opacity = 0; });
    v.addEventListener('pointermove', function (e) { if (!down || !cur) return; cur.angle = a0 - (e.clientX - x0) * 0.6; cur.paint(); });
    v.addEventListener('pointerup', function () { down = false; }); v.addEventListener('pointercancel', function () { down = false; });
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { vis = e.isIntersecting; if (vis && !cur) pickView(0); }); }, { rootMargin: '300px' }); io.observe(v);
    var last = 0; (function loop(t) { requestAnimationFrame(loop); if (!vis || user || !cur) return; if (t - last > (live ? 33 : 90)) { last = t; cur.angle += live ? 0.45 : 15; cur.paint(); } })(0);
    window.addEventListener('resize', function () { if (cur) cur.paint(); });
    v._repaint = function () { if (cur) cur.paint(); };
  });

  // ---------------- reveal ----------------
  var els = [].slice.call(document.querySelectorAll('.reveal'));
  if ('IntersectionObserver' in window) { var io2 = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io2.unobserve(e.target); } }); }, { threshold: 0.12 }); els.forEach(function (e) { io2.observe(e); }); } else els.forEach(function (e) { e.classList.add('in'); });
  window.addEventListener('beforeprint', function () { els.forEach(function (e) { e.classList.add('in'); }); });

  // ---------------- live 3D: only on devices that can take it ----------------
  var weak = (window.matchMedia && matchMedia('(pointer:coarse)').matches && Math.min(screen.width, screen.height) < 700) || (navigator.deviceMemory && navigator.deviceMemory < 4) || !window.DecompressionStream || document.body.classList.contains('print') || /[?&]frames\b/.test(location.search);
  if (weak) return;
  function loadScript(src) { return new Promise(function (res, rej) { var s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = rej; document.head.appendChild(s); }); }
  function startLive() {
    return loadScript('assets/vendor/three.min.js').then(function () { return Promise.all([fetch('assets/model/phoenix.json').then(function (r) { return r.json(); }), fetch('assets/model/phoenix.bin.gz').then(function (r) { return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); })]); }).then(function (a) {
      var T = window.THREE, M = a[0], B = a[1], gl = document.createElement('canvas');
      var renderer = new T.WebGLRenderer({ canvas: gl, antialias: true, alpha: true, preserveDrawingBuffer: true }); renderer.setClearColor(0x000000, 0); renderer.outputEncoding = T.sRGBEncoding; renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05; renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
      var scene = new T.Scene(), cam = new T.PerspectiveCamera(28, 1, 10, 20000), root = new T.Group(), spin = new T.Group(); root.rotation.x = -Math.PI / 2; spin.add(root); scene.add(spin);
      (function () { var c = document.createElement('canvas'); c.width = 1024; c.height = 512; var g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, '#f6f3ee'); gr.addColorStop(0.5, '#a9aeb6'); gr.addColorStop(0.52, '#6b7079'); gr.addColorStop(1, '#2a2d33'); g.fillStyle = gr; g.fillRect(0, 0, 1024, 512);
        [[250, 150, 200, 90], [720, 170, 170, 80], [500, 60, 260, 40]].forEach(function (r) { var rg = g.createRadialGradient(r[0], r[1], 5, r[0], r[1], r[2]); rg.addColorStop(0, 'rgba(255,255,255,1)'); rg.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = rg; g.fillRect(r[0] - r[2], r[1] - r[3] * 1.4, r[2] * 2, r[3] * 2.8); });
        var tex = new T.CanvasTexture(c); tex.mapping = T.EquirectangularReflectionMapping; tex.encoding = T.sRGBEncoding; var pm = new T.PMREMGenerator(renderer); scene.environment = pm.fromEquirectangular(tex).texture; pm.dispose(); })();
      var key = new T.DirectionalLight(0xffffff, 2.4); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.bias = -0.0004; scene.add(key); scene.add(key.target); scene.add(new T.HemisphereLight(0xffffff, 0x8a8f98, 0.5));
      var ground = new T.Mesh(new T.PlaneGeometry(6000, 6000), new T.ShadowMaterial({ opacity: 0.28 })); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; spin.add(ground);
      var mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.2, flatShading: true, side: T.DoubleSide });
      mat.onBeforeCompile = function (sh) {
        sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float matc;\nvarying float vMat;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvMat = matc;');
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vMat;').replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n float mc = floor(vMat+0.5);\n if(mc==1.){metalnessFactor=0.92;roughnessFactor=0.34;} else if(mc==2.){metalnessFactor=0.7;roughnessFactor=0.42;} else if(mc==3.){metalnessFactor=0.0;roughnessFactor=0.85;} else if(mc==4.){metalnessFactor=1.0;roughnessFactor=0.26;} else if(mc==7.){metalnessFactor=0.0;roughnessFactor=0.92;} else if(mc==5.){metalnessFactor=0.0;roughnessFactor=0.3;} else {metalnessFactor=0.2;roughnessFactor=0.55;}').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n if(floor(vMat+0.5)==5.) totalEmissiveRadiance += diffuseColor.rgb*0.9;');
      };
      var glass = new T.MeshStandardMaterial({ color: 0xcfe6f2, transparent: true, opacity: 0.34, roughness: 0.1, metalness: 0, depthWrite: false, side: T.DoubleSide });
      var fabric = new T.MeshStandardMaterial({ color: new T.Color(0xc8190f).convertSRGBToLinear(), roughness: 0.85, metalness: 0, flatShading: true });
      var groups = {};
      M.groups.forEach(function (g) {
        var n = g.vertices, q = new Uint16Array(B, g.pos, n * 3), pos = new Float32Array(n * 3), sp = [g.hi[0] - g.lo[0] || 1, g.hi[1] - g.lo[1] || 1, g.hi[2] - g.lo[2] || 1];
        for (var i = 0; i < n; i++) { pos[i * 3] = g.lo[0] + q[i * 3] / 65535 * sp[0]; pos[i * 3 + 1] = g.lo[1] + q[i * 3 + 1] / 65535 * sp[1]; pos[i * 3 + 2] = g.lo[2] + q[i * 3 + 2] / 65535 * sp[2]; }
        var geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(pos, 3)); geo.setAttribute('color', new T.BufferAttribute(new Uint8Array(B, g.col, n * 3), 3, true)); geo.setAttribute('matc', new T.BufferAttribute(new Uint8Array(B, g.mat, n), 1));
        geo.setIndex(new T.BufferAttribute(new Uint32Array(B, g.idx, g.triangles * 3), 1)); var isGlass = /_glass$|slide_glass$/.test(g.name); if (isGlass) geo.computeVertexNormals();
        geo.boundingBox = new T.Box3(new T.Vector3(g.lo[0], g.lo[1], g.lo[2]), new T.Vector3(g.hi[0], g.hi[1], g.hi[2]));
        var m = new T.Mesh(geo, isGlass ? glass : g.name === 'bumper_fabric' ? fabric : mat); m.castShadow = !isGlass; m.receiveShadow = true; m.frustumCulled = false; if (isGlass) m.renderOrder = 2; m.visible = false; root.add(m); groups[g.name] = m;
      });
      var cache = {};
      function pat(key) { return cache[key] || (cache[key] = VIEWS[key].names.map(function (s) { return new RegExp('^(' + s + ')$'); })); }
      var lastKey = null;
      return {
        render: function (viewKey, cv, angleDeg) {
          var vw = VIEWS[viewKey], res = pat(viewKey), box = new T.Box3(), any = false;
          if (lastKey !== viewKey) { Object.keys(groups).forEach(function (n) { var on = res.some(function (r) { return r.test(n); }); groups[n].visible = on; }); lastKey = viewKey; }
          Object.keys(groups).forEach(function (n) { if (groups[n].visible) { box.union(groups[n].geometry.boundingBox); any = true; } }); if (!any) return;
          var r0 = cv.getBoundingClientRect(), w = Math.max(2, Math.round(r0.width * dpr)), h = Math.max(2, Math.round(r0.height * dpr)); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
          renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
          var c = new T.Vector3(); box.getCenter(c); var cc = new T.Vector3(c.x, c.z, -c.y), size = new T.Vector3(); box.getSize(size); var rad = Math.hypot(size.x, size.y, size.z) / 2;
          ground.position.set(0, box.min.z - 0.3, 0); spin.position.set(-cc.x, -box.min.z, -cc.z);
          var pivot = new T.Vector3(0, (box.max.z - box.min.z) / 2, 0), ang = angleDeg * Math.PI / 180, el = vw.elev * Math.PI / 180, d = rad / Math.sin(cam.fov * Math.PI / 360) * vw.margin;
          cam.position.set(Math.sin(ang) * Math.cos(el) * d, pivot.y + Math.sin(el) * d, Math.cos(ang) * Math.cos(el) * d); cam.lookAt(pivot);
          key.position.set(Math.sin(ang - 0.7) * rad * 3, rad * 3.2, Math.cos(ang - 0.7) * rad * 3); key.target.position.copy(pivot);
          var s = rad * 1.6; key.shadow.camera.left = -s; key.shadow.camera.right = s; key.shadow.camera.top = s; key.shadow.camera.bottom = -s; key.shadow.camera.near = 1; key.shadow.camera.far = rad * 8; key.shadow.camera.updateProjectionMatrix();
          renderer.render(scene, cam); var ctx = cv.getContext('2d'); ctx.clearRect(0, 0, cv.width, cv.height); ctx.drawImage(gl, 0, 0, cv.width, cv.height);
        }
      };
    });
  }
  // start after the first paint and the hero frames, so the page is usable immediately
  var go = function () { startLive().then(function (eng) { live = eng; document.documentElement.setAttribute('data-live3d', '1'); heroUpdate(); [].slice.call(document.querySelectorAll('.viewer')).forEach(function (v) { if (v._repaint) v._repaint(); }); }).catch(function (e) { console.warn('live 3D unavailable, keeping the image frames:', e); }); };
  if (window.requestIdleCallback) requestIdleCallback(go, { timeout: 2500 }); else setTimeout(go, 800);
})();
