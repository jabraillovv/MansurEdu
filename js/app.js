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

  // ---- цена: полное сопровождение, цены агентств по частям, скидка для первых
  (function () {
    var el = document.getElementById('priceSum'), note = document.getElementById('promo'), p = S.price;
    if (!el || !note || !p) return;
    el.textContent = fmt(p.full) + ' ₽';
    var a = p.promo, parts = p.parts || [], box = document.getElementById('parts');
    var total = parts.reduce(function (n, x) { return n + x[1]; }, 0);
    if (box && parts.length) {
      var list = box.querySelector('ul');
      parts.concat([['Всё вместе у других агентств', total, 'sum'], ['Полное сопровождение со мной', a && a.left > 0 ? a.sum : p.full, 'all']]).forEach(function (x) {
        var li = document.createElement('li'), n = document.createElement('span'), c = document.createElement('b');
        n.textContent = x[0]; c.textContent = (x[2] === 'all' ? '' : 'от ') + fmt(x[1]) + ' ₽'; if (x[2]) li.className = x[2];
        li.appendChild(n); li.appendChild(c); list.appendChild(li);
      });
      box.hidden = false;
    }
    if (!a || !(a.left > 0)) return;
    var old = document.createElement('s');
    old.textContent = fmt(p.full) + ' ₽';
    old.setAttribute('aria-label', 'обычная цена ' + fmt(p.full) + ' ₽');
    el.textContent = fmt(a.sum) + ' ₽ ';
    el.appendChild(old);
    note.innerHTML = 'Цена для первых ' + a.total + ' клиентов. <b>Осталось ' + a.left + ' из ' + a.total + '</b>';
    note.hidden = false;
  })();

  // ---- видео истории (когда появится файл)
  (function () {
    if (!S.video) return;
    var slot = document.getElementById('videoSlot');
    slot.innerHTML = '';
    function mkVideo(src) {
      var v = document.createElement('video');
      v.src = src; v.playsInline = true; v.setAttribute('playsinline', ''); v.preload = 'none';
      return v;
    }
    // vd — полный ролик, грузится только по нажатию; pv — лёгкий отрывок без звука поверх него, грузится, когда долистали
    var vd = mkVideo(S.video), pv = mkVideo(S.videoPreview || S.video);
    if (S.videoPoster) pv.poster = S.videoPoster;
    vd.loop = true; // конец ролика склеен с началом: повтор идёт со звуком
    pv.muted = true; pv.loop = true; pv.className = 'v-prev';
    slot.classList.add('has-video'); slot.closest('.split').classList.add('split-video');
    function mk(cls, label, html) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = cls; b.innerHTML = html || '';
      if (label) b.setAttribute('aria-label', label);
      return b;
    }
    var svg = '<svg viewBox="0 0 24 24" aria-hidden="true">';
    var tap = mk('v-tap', 'Смотреть со звуком', '<span class="v-play">' + svg + '<path d="M8 5v14l11-7z" fill="currentColor"/></svg></span>');
    var btn = mk('pill pill-o', '', 'Смотреть со звуком');
    var snd = mk('v-snd', '', svg + '<path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/><path class="on" d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12"/><path class="off" d="M16 9.5l5 5M21 9.5l-5 5"/></svg>');
    btn.style.cssText = 'position:absolute;left:50%;bottom:20px;transform:translateX(-50%);background:rgba(14,20,31,.7)';
    var started = false, stopped = false, seen = false, wait = false; // started: смотрит со звуком; stopped: пауза нажата вручную; wait: полный ролик ещё грузится
    var dimT;
    function ui() {
      // значок звука бледнеет через 3 с, если видео идёт со звуком; на паузе и без звука виден полностью
      clearTimeout(dimT); slot.classList.remove('v-dim');
      if (started && !stopped && !vd.muted) dimT = setTimeout(function () { slot.classList.add('v-dim'); }, 3000);
      slot.classList.toggle('v-started', started);
      slot.classList.toggle('v-stopped', stopped);
      slot.classList.toggle('v-muted', vd.muted);
      btn.textContent = wait ? 'Загружаю…' : 'Смотреть со звуком';
      btn.hidden = started && !wait; snd.hidden = !started || wait; pv.hidden = started && !wait;
      tap.setAttribute('aria-label', !started ? 'Смотреть со звуком' : stopped ? 'Продолжить видео' : 'Поставить видео на паузу');
      snd.setAttribute('aria-label', vd.muted ? 'Включить звук' : 'Выключить звук');
    }
    function play() { (started ? vd : pv).play().catch(function () {}); }
    function start() {
      if (started) return;
      if (window.goal) goal('video_sound');
      started = wait = true; stopped = false; vd.muted = false;
      if (vd.error) vd.load(); else if (vd.currentTime) vd.currentTime = 0;
      play(); ui();
    }
    function preview() { started = stopped = wait = false; vd.pause(); pv.currentTime = 0; if (seen) play(); ui(); }
    // отрывок уходит, только когда полный ролик реально пошёл: без чёрного кадра
    vd.addEventListener('playing', function () { if (wait) { wait = false; pv.pause(); ui(); } });
    vd.addEventListener('error', function () { if (started) preview(); });
    btn.addEventListener('click', start);
    tap.addEventListener('click', function () {
      if (!started) return start();
      if (wait) return;
      stopped = !stopped;
      if (stopped) vd.pause(); else play();
      ui();
    });
    snd.addEventListener('click', function () { vd.muted = !vd.muted; ui(); });
    [vd, pv, tap, btn, snd].forEach(function (n) { slot.appendChild(n); });
    ui();
    new IntersectionObserver(function (es) {
      es.forEach(function (e) { seen = e.isIntersecting; if (seen && window.goal) goal('video_view'); if (!seen) { vd.pause(); pv.pause(); } else if (!stopped) play(); });
    }, { threshold: .4 }).observe(slot);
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
