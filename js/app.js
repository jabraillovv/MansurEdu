/* Логика страницы: отсчёт, переключатель стипендии, календарь, мифы, метки источника. */
(function () {
  var S = window.SITE;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function d(a) { return new Date(a[0], a[1], a[2]); }
  function today() { var n = new Date(); return new Date(n.getFullYear(), n.getMonth(), n.getDate()); }
  function plural(n, one, few, many) {
    var m10 = n % 10, m100 = n % 100;
    if (m10 === 1 && m100 !== 11) return one;
    if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return few;
    return many;
  }
  function fmt(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' '); }

  // ---- источник перехода: ?src=ig&v=r01 или utm_source / utm_content
  try {
    var q = new URLSearchParams(location.search);
    var src = q.get('src') || q.get('utm_source');
    var v = q.get('v') || q.get('utm_content') || q.get('utm_campaign');
    if (src) sessionStorage.setItem('tb_src', (src + (v ? '/' + v : '')).slice(0, 60));
  } catch (e) {}

  // ---- отсчёт до окна подачи
  (function () {
    var t = today(), open = d(S.window.open), close = d(S.window.close);
    var label = document.getElementById('cdLabel'), days = document.getElementById('cdDays'),
        unit = document.getElementById('cdUnit'), note = document.getElementById('cdNote');
    if (!label) return;
    var n;
    if (t < open) {
      n = Math.round((open - t) / 864e5);
      label.textContent = 'Подача откроется через';
      note.textContent = '10 января – 20 февраля ' + open.getFullYear();
    } else if (t <= close) {
      n = Math.round((close - t) / 864e5);
      label.textContent = 'Подача закроется через';
      note.textContent = 'последний день — 20 февраля. Не тяни до последнего дня, как я';
    } else {
      label.textContent = 'Следующий набор';
      days.textContent = 'январь ' + S.window.nextYear;
      unit.textContent = '';
      note.textContent = 'оставь заявку — начнём готовиться заранее';
      return;
    }
    days.textContent = n;
    unit.textContent = plural(n, 'день', 'дня', 'дней');
  })();

  // ---- стипендия по уровню
  (function () {
    var sum = document.getElementById('stipendSum');
    var tabs = document.querySelectorAll('[data-level]');
    tabs.forEach(function (b) {
      b.addEventListener('click', function () {
        tabs.forEach(function (x) { x.setAttribute('aria-selected', x === b ? 'true' : 'false'); });
        var target = S.stipend[b.dataset.level], from = parseInt(sum.textContent.replace(/\D/g, ''), 10) || 0;
        if (reduce) { sum.textContent = fmt(target); return; }
        var t0 = performance.now();
        (function tick(now) {
          var p = Math.min(1, (now - t0) / 450), e = 1 - Math.pow(1 - p, 3);
          sum.textContent = fmt(Math.round((from + (target - from) * e) / 10) * 10);
          if (p < 1) requestAnimationFrame(tick);
        })(t0);
      });
    });
  })();

  // ---- метка «ты здесь» на календаре
  (function () {
    var t = today(), items = document.querySelectorAll('#timeline li'), placed = false;
    function pd(s) { var p = s.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
    items.forEach(function (li, i) {
      var from = pd(li.dataset.from), to = pd(li.dataset.to);
      if (t > to) li.classList.add('done');
      if (!placed && t <= to) {
        li.classList.add('now'); placed = true;
        var tag = document.createElement('span');
        tag.className = 'here';
        tag.textContent = t < from ? (i === 0 ? 'Ты здесь — скоро старт' : 'Следующий этап') : 'Идёт сейчас';
        li.appendChild(tag);
      }
    });
  })();

  // ---- мифы
  document.querySelectorAll('.myth').forEach(function (b) {
    b.addEventListener('click', function () {
      b.setAttribute('aria-expanded', b.getAttribute('aria-expanded') === 'true' ? 'false' : 'true');
    });
  });

  // ---- видео истории (когда появится файл)
  (function () {
    if (!S.video) return;
    var slot = document.getElementById('videoSlot');
    slot.innerHTML = '';
    var vd = document.createElement('video');
    vd.src = S.video; if (S.videoPoster) vd.poster = S.videoPoster;
    vd.muted = true; vd.loop = true; vd.playsInline = true; vd.setAttribute('playsinline', ''); vd.preload = 'metadata';
    var btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'pill pill-o'; btn.textContent = 'Смотреть со звуком';
    btn.style.cssText = 'position:absolute;left:50%;bottom:20px;transform:translateX(-50%);background:rgba(14,20,31,.7)';
    btn.addEventListener('click', function () { vd.muted = false; vd.currentTime = 0; vd.play(); btn.remove(); });
    slot.appendChild(vd); slot.appendChild(btn);
    new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) vd.play().catch(function () {}); else vd.pause(); }); }, { threshold: .4 }).observe(vd);
  })();

  // ---- счётчики цифр
  (function () {
    var nums = document.querySelectorAll('[data-count]');
    if (reduce || !nums.length) return;
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        io.unobserve(e.target);
        var el = e.target, to = +el.dataset.count, t0 = performance.now();
        (function tick(now) {
          var p = Math.min(1, (now - t0) / 1200), k = 1 - Math.pow(1 - p, 3);
          el.textContent = fmt(Math.round(to * k));
          if (p < 1) requestAnimationFrame(tick);
        })(t0);
      });
    }, { threshold: .6 });
    nums.forEach(function (n) { io.observe(n); });
  })();

  // ---- появление блоков при прокрутке
  (function () {
    if (reduce) return;
    var els = document.querySelectorAll('.covers li, .levels article, .myth, .story li, .help-list li, .timeline li');
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
      });
    }, { threshold: .15, rootMargin: '0px 0px -40px 0px' });
    els.forEach(function (el, i) {
      el.classList.add('reveal');
      el.style.transitionDelay = (i % 4) * 70 + 'ms';
      io.observe(el);
    });
  })();
})();
