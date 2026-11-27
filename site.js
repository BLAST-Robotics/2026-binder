// scroll reveal; print button
(function () {
  var els = [].slice.call(document.querySelectorAll('.reveal'));
  if (!('IntersectionObserver' in window)) { els.forEach(function (e) { e.classList.add('in'); }); return; }
  var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }); }, { threshold: 0.12 });
  els.forEach(function (e) { io.observe(e); });
  window.addEventListener('beforeprint', function () { els.forEach(function (e) { e.classList.add('in'); }); });
  var p = document.getElementById('print'); if (p) p.addEventListener('click', function (ev) { ev.preventDefault(); window.print(); });
})();
