/* Halftone-объекты: рисуем силуэт в маленький буфер, считываем яркость
   и выводим лаймовыми точками (стилистика pagoda, цвета бренда).
   Позже заменим на Three.js-версию; этот вариант остаётся для слабых телефонов. */
(function () {
  var W = 64, H = 80;
  var off = document.createElement('canvas');
  off.width = W; off.height = H;
  var o = off.getContext('2d', { willReadFrequently: true });
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function grad(x0, x1, a, b) {
    var g = o.createLinearGradient(x0, 0, x1, 0);
    g.addColorStop(0, 'rgb(' + a + ',' + a + ',' + a + ')');
    g.addColorStop(1, 'rgb(' + b + ',' + b + ',' + b + ')');
    return g;
  }
  function rrect(x, y, w, h, r) {
    o.beginPath(); o.moveTo(x + r, y); o.arcTo(x + w, y, x + w, y + h, r); o.arcTo(x + w, y + h, x, y + h, r);
    o.arcTo(x, y + h, x, y, r); o.arcTo(x, y, x + w, y, r); o.closePath();
  }

  var OBJ = {
    cap: { name: 'ШАПОЧКА', draw: function () {
      o.fillStyle = grad(20, 80, 120, 60); o.beginPath(); o.moveTo(26, 46); o.lineTo(26, 64); o.quadraticCurveTo(50, 76, 74, 64); o.lineTo(74, 46); o.fill();
      o.fillStyle = grad(5, 95, 255, 150); o.beginPath(); o.moveTo(50, 22); o.lineTo(94, 38); o.lineTo(50, 54); o.lineTo(6, 38); o.fill();
      o.strokeStyle = '#ddd'; o.lineWidth = 2.4; o.beginPath(); o.moveTo(50, 38); o.lineTo(84, 44); o.lineTo(84, 64); o.stroke();
      o.fillStyle = '#fff'; o.fillRect(81, 62, 6, 10);
    } },
    passport: { name: 'ПАСПОРТ', draw: function () {
      o.save(); o.translate(64, 50); o.rotate(.22); o.fillStyle = grad(-12, 12, 150, 90); o.fillRect(-12, -22, 24, 44); o.restore();
      o.fillStyle = grad(24, 70, 240, 140); rrect(24, 16, 44, 64, 4); o.fill();
      o.strokeStyle = '#333'; o.lineWidth = 2; o.beginPath(); o.arc(46, 42, 10, 0, 7); o.stroke();
      o.fillStyle = '#444'; o.fillRect(34, 62, 24, 2.5); o.fillRect(36, 68, 20, 2.5);
    } },
    tea: { name: 'СТАКАН ЧАЯ', draw: function () {
      o.fillStyle = grad(20, 80, 70, 40); o.beginPath(); o.ellipse(50, 84, 30, 6, 0, 0, 7); o.fill();
      o.fillStyle = grad(32, 68, 250, 130); o.beginPath(); o.moveTo(34, 26); o.bezierCurveTo(32, 44, 46, 50, 42, 58);
      o.bezierCurveTo(38, 68, 36, 74, 38, 80); o.lineTo(62, 80); o.bezierCurveTo(64, 74, 62, 68, 58, 58); o.bezierCurveTo(54, 50, 68, 44, 66, 26); o.closePath(); o.fill();
      o.fillStyle = 'rgba(0,0,0,.35)'; o.fillRect(34, 26, 32, 6);
    } },
    books: { name: 'КНИГИ', draw: function () {
      [[16, 64, 68, 14, 230, 130], [22, 50, 58, 13, 190, 110], [18, 36, 62, 13, 250, 150], [26, 22, 50, 13, 170, 100]].forEach(function (b) {
        o.fillStyle = grad(b[0], b[0] + b[2], b[4], b[5]); o.fillRect(b[0], b[1], b[2], b[3]);
        o.fillStyle = 'rgba(0,0,0,.4)'; o.fillRect(b[0] + b[2] - 8, b[1], 3, b[3]);
      });
    } },
    key: { name: 'КЛЮЧ ОТ ОБЩЕЖИТИЯ', draw: function () {
      o.strokeStyle = grad(10, 60, 255, 150); o.lineWidth = 9; o.beginPath(); o.arc(30, 40, 14, 0, 7); o.stroke();
      o.fillStyle = grad(40, 90, 220, 140); o.fillRect(42, 36, 42, 8); o.fillRect(70, 44, 6, 12); o.fillRect(80, 44, 6, 9);
    } },
    diploma: { name: 'ДИПЛОМ', draw: function () {
      o.save(); o.translate(50, 50); o.rotate(-.35);
      o.fillStyle = grad(-40, 40, 250, 140); o.fillRect(-38, -12, 76, 24);
      o.fillStyle = 'rgba(0,0,0,.3)'; o.fillRect(-38, -12, 8, 24); o.fillRect(30, -12, 8, 24); o.restore();
      o.fillStyle = '#fff'; o.beginPath(); o.arc(56, 58, 9, 0, 7); o.fill();
      o.fillStyle = '#bbb'; o.beginPath(); o.moveTo(52, 64); o.lineTo(48, 80); o.lineTo(54, 76); o.lineTo(58, 80); o.lineTo(60, 64); o.fill();
    } },
    coin: { name: 'ЛИРА', draw: function () {
      o.fillStyle = grad(30, 80, 90, 50); o.beginPath(); o.ellipse(56, 54, 28, 28, 0, 0, 7); o.fill();
      o.fillStyle = grad(16, 76, 255, 140); o.beginPath(); o.ellipse(48, 50, 28, 28, 0, 0, 7); o.fill();
      o.strokeStyle = 'rgba(0,0,0,.45)'; o.lineWidth = 2; o.beginPath(); o.arc(48, 50, 21, 0, 7); o.stroke();
      // знак лиры
      o.lineWidth = 4; o.beginPath(); o.moveTo(44, 36); o.lineTo(44, 64); o.quadraticCurveTo(60, 64, 60, 50); o.stroke();
      o.lineWidth = 3; o.beginPath(); o.moveTo(36, 48); o.lineTo(54, 42); o.moveTo(36, 55); o.lineTo(54, 49); o.stroke();
    } }
  };

  function sample(key, t) {
    o.setTransform(1, 0, 0, 1, 0, 0); o.fillStyle = '#000'; o.fillRect(0, 0, W, H);
    var s = W / 100, sx = Math.cos(t * .9) * .25 + .85, bob = Math.sin(t * 1.3) * 2;
    o.setTransform(s * sx, 0, 0, s, (W - W * sx) / 2, (H - 100 * s) / 2 + bob * s);
    OBJ[key].draw();
    var d = o.getImageData(0, 0, W, H).data, a = new Float32Array(W * H);
    for (var k = 0; k < a.length; k++) a[k] = d[k * 4] / 255;
    return a;
  }
  function ease(p) { return p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2; }

  function Halftone(cv) {
    this.cv = cv; this.c = cv.getContext('2d');
    this.keys = (cv.dataset.objects || 'cap').split(',');
    this.cycle = cv.hasAttribute('data-cycle');
    this.visible = false; this.w = 0; this.h = 0;
    var root = cv.closest('.stage');
    this.nameEl = root && root.querySelector('.ht-name');
    this.countEl = root && root.querySelector('.ht-count');
    this.last = -1;
    var self = this;
    this.ro = new ResizeObserver(function () { self.resize(); });
    this.ro.observe(cv);
  }
  Halftone.prototype.resize = function () {
    var r = this.cv.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.w = r.width; this.h = r.height;
    this.cv.width = Math.round(r.width * dpr); this.cv.height = Math.round(r.height * dpr);
    this.c.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (reduce) this.render(0);
  };
  Halftone.prototype.render = function (t) {
    if (!this.w) return;
    var HOLD = 1.8, MORPH = 1, CYC = HOLD + MORPH, n = this.keys.length;
    var idx = 0, m = 0;
    if (this.cycle && n > 1) {
      idx = Math.floor(t / CYC) % n;
      var ph = t % CYC;
      m = ph < HOLD ? 0 : ease((ph - HOLD) / MORPH);
    }
    var nx = (idx + 1) % n;
    var A = sample(this.keys[idx], t), B = m > 0 ? sample(this.keys[nx], t) : A;
    var c = this.c, w = this.w, h = this.h;
    c.clearRect(0, 0, w, h);
    var step = Math.min(w / W, h / H), ox = (w - W * step) / 2, oy = (h - H * step) / 2;
    c.fillStyle = '#A4F03A';
    for (var y = 0; y < H; y++) for (var x = 0; x < W; x++) {
      var k = y * W + x, v = A[k] * (1 - m) + B[k] * m;
      if (m > 0 && m < 1) { var q = Math.sin(x * 12.9 + y * 78.2) * 43758.5; v *= 1 - Math.abs(Math.sin(m * Math.PI)) * .5 * (q - Math.floor(q)); }
      if (v < .05) continue;
      c.beginPath(); c.arc(ox + (x + .5) * step, oy + (y + .5) * step, v * step * .52, 0, 6.283); c.fill();
    }
    var shown = m > .5 ? nx : idx;
    if (shown !== this.last) {
      this.last = shown;
      if (this.nameEl) this.nameEl.textContent = OBJ[this.keys[shown]].name;
      if (this.countEl) this.countEl.textContent = (shown + 1) + ' / ' + n;
    }
  };

  // нужен интро: яркости объекта в буфере W×H
  window.HalftoneSample = function (key) { return { w: W, h: H, a: sample(key, 0) }; };

  var items = Array.prototype.map.call(document.querySelectorAll('canvas.ht'), function (cv) { return new Halftone(cv); });
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) { items.forEach(function (it) { if (it.cv === e.target) { it.visible = e.isIntersecting; if (reduce && it.visible) it.render(0); } }); });
  }, { rootMargin: '100px' });
  items.forEach(function (it) { io.observe(it.cv); });

  if (!reduce) {
    (function frame(ms) {
      var t = ms / 1000;
      for (var i = 0; i < items.length; i++) if (items[i].visible) items[i].render(t);
      requestAnimationFrame(frame);
    })(0);
  }
})();
