/* Интро: кинетический текст под стук из обрезанного референса → точки собираются в шапочку.
   Все времена — секунды, привязаны к ударам в assets/intro.m4a. */
(function () {
  var root = document.documentElement;
  var box = document.getElementById('intro');
  if (!box || !root.classList.contains('intro-on')) return;

  var END = 12.9, FADE = 12.3, P0 = 11.35, P1 = 12.15;
  var items = Array.prototype.map.call(box.querySelectorAll('[data-at]'), function (el) {
    return { el: el, at: +el.dataset.at, out: +(el.dataset.out || 99) };
  });
  var year = document.getElementById('inYear'), sum = document.getElementById('inSum');
  var hands = box.querySelectorAll('.clk-h'), cv = document.getElementById('inDots'), c = cv.getContext('2d');
  var audio = new Audio('assets/intro.m4a');
  audio.preload = 'auto';
  var started = false, done = false, useAudio = false, t0 = 0, parts = null;

  function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function ease(p) { return p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2; }

  function finish() {
    if (done) return;
    done = true;
    audio.pause();
    try { sessionStorage.setItem('tb_intro', '1'); } catch (e) {}
    box.classList.add('bye');
    setTimeout(function () { root.classList.remove('intro-on'); box.remove(); }, 500);
  }

  // точки букв «Твоя очередь.» и точки шапочки
  function build() {
    var w = box.clientWidth, h = box.clientHeight, dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = w * dpr; cv.height = h * dpr; c.setTransform(dpr, 0, 0, dpr, 0, 0);
    var off = document.createElement('canvas'); off.width = w; off.height = h;
    var o = off.getContext('2d', { willReadFrequently: true });
    o.fillStyle = '#fff'; o.textBaseline = 'middle'; o.textAlign = 'center';
    var from = [];
    Array.prototype.forEach.call(box.querySelectorAll('.in-last span'), function (s) {
      var r = s.getBoundingClientRect(), st = getComputedStyle(s);
      o.font = st.fontStyle + ' ' + st.fontWeight + ' ' + st.fontSize + ' ' + st.fontFamily;
      o.fillText(s.textContent, r.left + r.width / 2, r.top + r.height / 2);
    });
    var d = o.getImageData(0, 0, w, h).data, step = 4;
    for (var y = 0; y < h; y += step) for (var x = 0; x < w; x += step) if (d[(y * w + x) * 4 + 3] > 128) from.push([x, y]);

    var cap = window.HalftoneSample ? window.HalftoneSample('cap') : null;
    if (!cap || !from.length) return [];
    var s = Math.min(w / cap.w, h / cap.h) * .85, ox = (w - cap.w * s) / 2, oy = (h - cap.h * s) / 2, to = [];
    for (var j = 0; j < cap.h; j++) for (var i = 0; i < cap.w; i++) {
      var v = cap.a[j * cap.w + i];
      if (v > .08) to.push([ox + (i + .5) * s, oy + (j + .5) * s, v * s * .52]);
    }
    return to.map(function (p, k) {
      var f = from[Math.floor(k * from.length / to.length)];
      return { fx: f[0], fy: f[1], x: p[0], y: p[1], r: p[2], d: Math.random() * .25 };
    });
  }

  function dots(t) {
    if (t < P0) return;
    if (!parts) { parts = build(); box.classList.add('dotting'); }
    var w = box.clientWidth, h = box.clientHeight;
    c.clearRect(0, 0, w, h);
    c.fillStyle = '#A4F03A';
    for (var i = 0; i < parts.length; i++) {
      var p = parts[i], m = ease(clamp((t - P0 - p.d) / (P1 - P0 - .25)));
      var x = p.fx + (p.x - p.fx) * m + Math.sin(m * Math.PI) * Math.sin(i * 7.3) * 36;
      var y = p.fy + (p.y - p.fy) * m + Math.sin(m * Math.PI) * Math.cos(i * 3.1) * 36;
      c.beginPath(); c.arc(x, y, 1.8 + (p.r - 1.8) * m, 0, 6.283); c.fill();
    }
  }

  function frame() {
    if (done) return;
    var clock = (performance.now() - t0) / 1000;
    // пока звук идёт — сверяемся с ним, после конца дорожки добираем по часам
    var t = clock;
    if (useAudio && !audio.ended && !audio.paused) { t = audio.currentTime; t0 = performance.now() - t * 1000; }
    items.forEach(function (it) { it.el.classList.toggle('on', t >= it.at && t < it.out); });
    box.classList.toggle('flash', t >= 7.57 && t < 8.65);
    year.textContent = Math.round(2000 + 22 * clamp((t - 3.37) / .85));
    sum.textContent = Math.round(6500 * clamp((t - 9.72) / .8) / 100) * 100 + '';
    sum.textContent = sum.textContent.replace(/(\d)(\d{3})$/, '$1 $2');
    if (hands.length) { hands[0].style.transform = 'rotate(' + (t * 720) + 'deg)'; hands[1].style.transform = 'rotate(' + (t * 90) + 'deg)'; }
    dots(t);
    if (t >= FADE) box.classList.add('bye');
    if (t >= END) { finish(); return; }
    requestAnimationFrame(frame);
  }

  function start(sound) {
    if (started) return;
    started = true;
    box.classList.add('run');
    function go() { t0 = performance.now(); requestAnimationFrame(frame); }
    if (!sound) { go(); return; }
    var p = audio.play();
    if (!p) { useAudio = true; go(); return; }
    p.then(function () { useAudio = true; go(); }).catch(go);
  }

  document.getElementById('inSound').addEventListener('click', function () { start(true); });
  document.getElementById('inMute').addEventListener('click', function () { start(false); });
  document.getElementById('inSkip').addEventListener('click', finish);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !done) finish(); });
  document.getElementById('inSound').focus();
})();
