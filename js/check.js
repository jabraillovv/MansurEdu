/* Проверка «подхожу ли я» + заявка.
   Один вопрос — один экран. Ответы сохраняются в браузере, пока заявка не отправлена.
   Отправка: сначала в Google-таблицу и Telegram владельцу (SITE.endpoint),
   затем клиент выбирает WhatsApp или Telegram с готовым текстом. */
(function () {
  var S = window.SITE;
  var KEY = 'tb_check_v1';
  var dlg = document.getElementById('check');
  var body = document.getElementById('checkBody');
  var stepEl = document.getElementById('checkStep');
  var barEl = document.getElementById('checkBar');
  var backBtn = document.getElementById('checkBack');
  var TOTAL = 8;

  var st = load() || { step: 0, a: {} };
  if (st.step === 9) st = { step: 0, a: {} };
  var lastFocus = null, pushed = false;

  // ---------- справочники ----------
  var STATUS = [
    ['g9', '9–10 класс', 'b'], ['g11', '11 класс', 'b'], ['school', 'Окончил(а) школу', 'b'],
    ['college', 'Колледж, учусь', 'b'], ['collegeDone', 'Колледж, окончил(а)', 'b'],
    ['uni', 'Студент(ка) вуза', 'b'], ['bach', 'Есть диплом бакалавра или заканчиваю', 'm'],
    ['mast', 'Есть магистратура или заканчиваю', 'p']
  ];
  var LEVEL = [['b', 'Бакалавриат'], ['m', 'Магистратура'], ['p', 'PhD'], ['u', 'Пока не знаю, подскажите']];
  var AGE = [['15', '15'], ['16', '16'], ['17', '17'], ['18', '18'], ['19', '19'], ['20', '20'],
    ['21-24', '21–24'], ['25-29', '25–29'], ['30-34', '30–34'], ['35+', '35 и старше']];
  var GRADES = [['a', 'Почти все пятёрки', 'около 90% и выше'], ['b', 'Четвёрки и пятёрки', 'около 80–90%'],
    ['c', 'В основном четвёрки', 'около 75–80%'], ['d', 'Есть тройки', 'около 70% и ниже']];
  var FIELD = [['it', 'IT и программирование'], ['eng', 'Инженерия'], ['med', 'Медицина'], ['econ', 'Экономика, бизнес'],
    ['hum', 'Гуманитарное, право'], ['art', 'Искусство'], ['none', 'Пока не решил(а)']];
  var YEAR = [['2027', 'В 2027 — уже этой зимой'], ['2028', 'В 2028'], ['look', 'Пока присматриваюсь']];
  var ENG = [['0', 'Нет'], ['a2', 'Базовый'], ['b1', 'Средний'], ['b2', 'Хороший и выше']];
  var WHO = [['self', 'Для себя'], ['child', 'Для сына или дочери'], ['rel', 'Для родственника']];
  var CODES = [['+7', 'RU/KZ +7'], ['+90', 'TR +90'], ['+994', 'AZ +994'], ['+998', 'UZ +998'], ['+996', 'KG +996'],
    ['+992', 'TJ +992'], ['+993', 'TM +993'], ['+995', 'GE +995'], ['+374', 'AM +374'], ['+375', 'BY +375'],
    ['+380', 'UA +380'], ['+49', 'DE +49'], ['other', 'Другой']];

  function label(list, v) { for (var i = 0; i < list.length; i++) if (list[i][0] === v) return list[i][1]; return ''; }
  function other() { return st.a.who && st.a.who !== 'self'; }
  function t(self, oth) { return other() ? oth : self; }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  // имя, телефон и город в браузере не храним: на общем компьютере их увидел бы другой человек
  var PRIVATE = ['name', 'num', 'cc', 'city', 'phone', 'consent'];
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(st, function (k, v) { return PRIVATE.indexOf(k) < 0 ? v : undefined; })); } catch (e) {}
  }
  function load() { try { return JSON.parse(localStorage.getItem(KEY)); } catch (e) { return null; } }

  // ---------- шаги ----------
  var STEPS = [
    { key: 'who', title: function () { return 'Для кого <em class="it">заявка?</em>'; }, opts: WHO },
    { key: 'status', title: function () { return t('Где ты сейчас <em class="it">учишься?</em>', 'Где сейчас <em class="it">учится?</em>'); }, opts: STATUS,
      after: function (v) { var s = STATUS.filter(function (x) { return x[0] === v; })[0]; st.a.sug = s ? s[2] : 'b'; } },
    { key: 'level', title: function () { return t('Куда хочешь <em class="it">поступать?</em>', 'Куда планирует <em class="it">поступать?</em>'); }, opts: LEVEL, suggest: true },
    { key: 'age', title: function () { return t('Сколько тебе будет <em class="it">на момент подачи?</em>', 'Сколько лет будет <em class="it">на момент подачи?</em>'); },
      hint: 'Подача — январь–февраль. Считай возраст на это время.', opts: AGE, cols: true },
    { key: 'grades', title: function () { return t('Какие у тебя <em class="it">оценки?</em>', 'Какие <em class="it">оценки?</em>'); },
      hint: 'В аттестате, дипломе или сейчас, если ещё учится. Проценты — ориентир.', opts: GRADES },
    { key: 'field', title: function () { return 'Какое <em class="it">направление?</em>'; }, opts: FIELD },
    { key: 'year', title: function () { return 'Когда <em class="it">подаваться?</em>'; }, opts: YEAR, also: { key: 'eng', q: 'Английский', opts: ENG, cols: true } }
  ];
  // индексы: 0..6 вопросы, 7 результат, 8 контакты, 9 готово

  // ---------- оценка ----------
  function evaluate() {
    var a = st.a, lvl = a.level === 'u' ? (a.sug || 'b') : a.level;
    var flags = [], warn = 0, early = a.status === 'g9';
    var ageN = parseInt(a.age, 10), ageMax = { b: 21, m: 30, p: 35 }[lvl];
    var ageOk = /^\d+$/.test(a.age) ? ageN < ageMax : (a.age === '21-24' ? ageMax > 24 : a.age === '25-29' ? ageMax > 29 : a.age === '30-34' ? ageMax > 34 : false);
    var lvlName = { b: 'бакалавриата', m: 'магистратуры', p: 'PhD' }[lvl];
    flags.push({ ok: ageOk, text: ageOk ? 'Возраст подходит: для ' + lvlName + ' нужно быть младше ' + ageMax : 'Возраст выше лимита для ' + lvlName + ' (младше ' + ageMax + '). Проверим правила этого года и другие варианты' });
    if (!ageOk) warn++;

    var med = a.field === 'med';
    var gOk;
    if (med && lvl !== 'b') { gOk = false; flags.push({ ok: false, text: 'На магистратуре и PhD медицинских направлений в программе нет. Подберём близкие' }); }
    else if (med) { gOk = a.grades === 'a'; flags.push({ ok: gOk, text: gOk ? 'Оценки подходят для медицины: нужно от 90%' : 'Для медицины нужно от 90% — с такими оценками это сложно. Разберём варианты' }); }
    else {
      var min = lvl === 'b' ? 70 : 75;
      gOk = a.grades !== 'd';
      flags.push({ ok: gOk, text: gOk ? 'Оценки выше минимального порога ' + min + '%' : 'Оценки около порога ' + min + '% — нужно точно посчитать по аттестату' });
    }
    if (!gOk) warn++;

    var school = ['g9', 'g11', 'school', 'college', 'collegeDone'].indexOf(a.status) >= 0;
    if (school && lvl !== 'b') { warn++; flags.push({ ok: false, text: 'Магистратура и PhD — после бакалавриата. Сейчас тебе подходит бакалавриат' }); }
    if (a.status === 'uni' && lvl === 'b') flags.push({ ok: true, text: 'Студенты вузов своей страны подавать могут. Нельзя только тем, кто уже учится в Турции на том же уровне' });
    if (early) flags.push({ ok: false, text: 'Подают в год окончания школы. Сейчас лучшее время подтянуть оценки и подготовиться' });
    flags.push({ ok: true, text: 'Окно подачи: 10 января – 20 февраля 2027' });

    var title, tone;
    if (early) { title = 'Рано, но самое время <em class="it">готовиться</em>'; tone = 'C'; }
    else if (!warn) { title = t('По базовым критериям ты <em class="it">проходишь</em>', 'По базовым критериям <em class="it">подходит</em>'); tone = 'A'; }
    else { title = 'Есть нюансы — <em class="it">разберём</em>'; tone = 'B'; }

    var prio = 'B';
    if (early || a.year === 'look') prio = 'C';
    else if (a.year === '2027' && !warn) prio = 'A';
    return { title: title, flags: flags, prio: prio, ok: !warn && !early, lvl: lvl };
  }

  // ---------- текст заявки ----------
  function code() {
    if (st.code) return st.code;
    var abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', s = '';
    for (var i = 0; i < 4; i++) s += abc[Math.floor(Math.random() * abc.length)];
    return (st.code = 'TB-' + s);
  }
  function source() { try { return sessionStorage.getItem('tb_src') || 'direct'; } catch (e) { return 'direct'; } }
  function message(r) {
    var a = st.a;
    var lvl = a.level === 'u' ? 'не знает (предложено: ' + label(LEVEL, a.sug).toLowerCase() + ')' : label(LEVEL, a.level).toLowerCase();
    return [
      'Здравствуйте! Заявка на сопровождение · Türkiye Bursları', '',
      'Имя: ' + a.name,
      'Телефон: ' + a.phone,
      a.city ? 'Город: ' + a.city : null,
      'Для кого: ' + label(WHO, a.who).toLowerCase(),
      'Сейчас: ' + label(STATUS, a.status),
      'Уровень: ' + lvl,
      'Возраст на подаче: ' + label(AGE, a.age),
      'Оценки: ' + label(GRADES, a.grades).toLowerCase(),
      'Направление: ' + label(FIELD, a.field),
      'Английский: ' + label(ENG, a.eng).toLowerCase(),
      'Подача: ' + ({ '2027': '2027', '2028': '2028', look: 'присматривается' }[a.year] || ''), '',
      'Итог проверки: ' + (r.ok ? 'базовые критерии ✓' : 'есть нюансы'),
      'Приоритет: ' + r.prio,
      'Код: ' + code() + ' · src: ' + source()
    ].filter(function (x) { return x !== null; }).join('\n');
  }

  // ---------- отрисовка ----------
  function head(n, label2) {
    stepEl.textContent = label2 || ('ШАГ ' + n + ' / ' + TOTAL);
    barEl.style.width = Math.min(100, (n / TOTAL) * 100) + '%';
    backBtn.hidden = st.step === 0 || st.step === 9;
  }
  function optButtons(list, key, cols, sugVal) {
    return '<div class="opts' + (cols ? ' cols' : '') + '" role="group">' + list.map(function (o) {
      var sel = st.a[key] === o[0];
      return '<button type="button" class="opt" data-k="' + key + '" data-v="' + esc(o[0]) + '" aria-pressed="' + sel + '"><span>' + esc(o[1]) +
        (o[2] && key === 'grades' ? '<small>' + esc(o[2]) + '</small>' : '') +
        (sugVal && sugVal === o[0] ? '<span class="sug">ПОДХОДИТ</span>' : '') + '</span></button>';
    }).join('') + '</div>';
  }

  function render() {
    var i = st.step, html = '';
    if (i < STEPS.length) {
      var s = STEPS[i];
      head(i + 1);
      html = '<h2 class="q-title" id="checkTitle">' + s.title() + '</h2>' + (s.hint ? '<p class="q-hint">' + s.hint + '</p>' : '<p class="q-hint"></p>') +
        optButtons(s.opts, s.key, s.cols, s.suggest ? st.a.sug : null);
      if (s.also) {
        html += '<p class="sub-q">' + s.also.q + '</p>' + optButtons(s.also.opts, s.also.key, s.also.cols);
        html += '<button type="button" class="pill next" id="nextBtn"' + (st.a[s.key] && st.a[s.also.key] ? '' : ' disabled') + '>Узнать результат</button>';
      }
    } else if (i === 7) {
      var r = evaluate();
      head(7, 'РЕЗУЛЬТАТ');
      html = '<p class="hud result-k">Базовые критерии</p><h2 class="q-title" id="checkTitle">' + r.title + '</h2><p class="q-hint">Дальше решают мотивационное письмо, выбор программ, тест и интервью. Здесь и нужна подготовка.</p>' +
        r.flags.map(function (f) { return '<div class="flag' + (f.ok ? '' : ' warn') + '">' + esc(f.text) + '</div>'; }).join('') +
        '<button type="button" class="pill next" id="nextBtn">Разобрать ' + t('мою', 'эту') + ' заявку</button>';
    } else if (i === 8) {
      head(8);
      var a = st.a;
      html = '<h2 class="q-title" id="checkTitle">Куда <em class="it">ответить?</em></h2><p class="q-hint">Напишу лично. Номер нужен только для связи.</p>' +
        '<form id="contactForm" novalidate>' +
        '<div class="field"><label for="fName">' + t('Как тебя зовут', 'Ваше имя') + '</label><input id="fName" name="name" autocomplete="given-name" required maxlength="60" value="' + esc(a.name || '') + '"></div>' +
        '<div class="field"><label for="fPhone">Номер WhatsApp или Telegram</label><div class="phone"><select id="fCode" aria-label="Код страны">' +
        CODES.map(function (c) { return '<option value="' + c[0] + '"' + ((a.cc || '+7') === c[0] ? ' selected' : '') + '>' + c[1] + '</option>'; }).join('') +
        '</select><input id="fPhone" name="phone" type="tel" inputmode="tel" autocomplete="tel-national" required maxlength="30" value="' + esc(a.num || '') + '"></div></div>' +
        '<div class="field"><label for="fCity">Город (необязательно)</label><input id="fCity" name="city" autocomplete="address-level2" maxlength="60" value="' + esc(a.city || '') + '"></div>' +
        '<div class="hp" aria-hidden="true"><label>Сайт<input id="fSite" tabindex="-1" autocomplete="off"></label></div>' +
        '<label class="consent"><input type="checkbox" id="fConsent"' + (a.consent ? ' checked' : '') + '><span>Согласен(на) на обработку персональных данных по <a href="privacy.html" target="_blank" rel="noopener">политике</a></span></label>' +
        '<p class="err" id="fErr" role="alert"></p>' +
        '<button type="submit" class="pill next" id="sendBtn">Отправить заявку</button></form>';
    } else {
      head(TOTAL, 'ГОТОВО');
      var r2 = evaluate(), msg = message(r2);
      var wa = 'https://wa.me/' + S.whatsapp + '?text=' + encodeURIComponent(msg);
      var tg = 'https://t.me/' + S.telegram;
      var saved = st.saved;
      html = '<p class="hud result-k">Код ' + esc(code()) + '</p>' +
        (saved
          ? '<h2 class="q-title" id="checkTitle">Заявка <em class="it">у меня</em></h2><p class="q-hint">Напишу в течение дня. Хочешь быстрее — продолжим в мессенджере, текст заявки уже набран.</p>'
          : '<h2 class="q-title" id="checkTitle">Остался <em class="it">один шаг</em></h2><p class="q-hint">Отправь заявку мне в мессенджер — текст уже набран, нажми «Отправить».</p>') +
        '<div class="msg">' + esc(msg) + '</div>' +
        '<div class="done-btns">' +
        '<a class="pill" id="waBtn" href="' + wa + '" target="_blank" rel="noopener">' + (saved ? 'Продолжить' : 'Отправить') + ' в WhatsApp</a>' +
        '<a class="pill pill-o" id="tgBtn" href="' + tg + '" target="_blank" rel="noopener">' + (saved ? 'Продолжить' : 'Отправить') + ' в Telegram</a>' +
        '<button type="button" class="pill pill-o" id="copyBtn">Скопировать текст</button>' +
        '</div><p class="toast" id="toast" aria-live="polite"></p>' +
        '<p class="q-hint">Для Telegram текст копируется автоматически — вставь его в чат.</p>';
    }
    body.innerHTML = '<div class="step-anim">' + html + '</div>';
    body.scrollTop = 0;
    bind();
    var f = body.querySelector('.opt[aria-pressed="true"], .opt, input, .pill');
    if (f && dlg.contains(document.activeElement) || f && !dlg.hidden) f.focus({ preventScroll: true });
  }

  function track(name) { if (window.goal) window.goal(name); }
  function go(n) { st.step = n; save(); render(); if (n === 8) track('lead_form'); }

  function bind() {
    body.querySelectorAll('.opt').forEach(function (b) {
      b.addEventListener('click', function () {
        var k = b.dataset.k, v = b.dataset.v, s = STEPS[st.step];
        st.a[k] = v;
        if (s && s.key === k && s.after) s.after(v);
        body.querySelectorAll('.opt[data-k="' + k + '"]').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
        save();
        if (s && s.also) {
          var nb = document.getElementById('nextBtn');
          if (nb) nb.disabled = !(st.a[s.key] && st.a[s.also.key]);
          return;
        }
        setTimeout(function () { go(st.step + 1); }, 220);
      });
    });
    var nb = document.getElementById('nextBtn');
    if (nb) nb.addEventListener('click', function () { go(st.step + 1); });

    var form = document.getElementById('contactForm');
    if (form) {
      form.addEventListener('submit', submit);
      // ошибка поля пропадает, как только человек начал его исправлять
      var fix = function (ev) {
        var box = ev.target.closest('.field') || ev.target.closest('.consent');
        if (!box || !box.classList.contains('bad')) return;
        box.classList.remove('bad');
        var m = box.querySelector('.ferr'); if (m) m.remove();
        Array.prototype.forEach.call(box.querySelectorAll('[aria-invalid]'), function (n) { n.removeAttribute('aria-invalid'); });
        if (ev.target.hasAttribute && ev.target.hasAttribute('aria-invalid')) ev.target.removeAttribute('aria-invalid');
        if (!form.querySelector('.bad')) { var e = document.getElementById('fErr'); e.textContent = ''; e.classList.remove('on'); }
      };
      form.addEventListener('input', fix);
      form.addEventListener('change', fix);
    }

    var copy = document.getElementById('copyBtn'), tgb = document.getElementById('tgBtn');
    function copyText(cb) {
      var txt = message(evaluate()), toast = document.getElementById('toast');
      var done = function () { toast.textContent = 'Текст скопирован'; if (cb) cb(); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(done, function () { fallbackCopy(txt); done(); });
      else { fallbackCopy(txt); done(); }
    }
    if (copy) copy.addEventListener('click', function () { copyText(); });
    if (tgb) tgb.addEventListener('click', function () { track('messenger'); copyText(); });
    var wab = document.getElementById('waBtn');
    if (wab) wab.addEventListener('click', function () { track('messenger'); });
  }

  function fallbackCopy(txt) {
    var ta = document.createElement('textarea');
    ta.value = txt; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;left:-9999px';
    document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); } catch (e) {}
    ta.remove();
  }

  function fail(input, text) {
    var box = input.closest('.field') || input.closest('.consent');
    box.classList.remove('bad'); void box.offsetWidth; box.classList.add('bad'); // перезапуск анимации
    input.setAttribute('aria-invalid', 'true');
    var p = document.createElement('p');
    p.className = 'ferr'; p.textContent = text; p.setAttribute('role', 'alert');
    box.appendChild(p);
    return input;
  }
  function clearErrors() {
    Array.prototype.forEach.call(document.querySelectorAll('#contactForm .ferr'), function (n) { n.remove(); });
    Array.prototype.forEach.call(document.querySelectorAll('#contactForm .bad'), function (n) { n.classList.remove('bad'); });
    Array.prototype.forEach.call(document.querySelectorAll('#contactForm [aria-invalid]'), function (n) { n.removeAttribute('aria-invalid'); });
  }

  function submit(e) {
    e.preventDefault();
    var name = document.getElementById('fName'), num = document.getElementById('fPhone'), cc = document.getElementById('fCode'),
        city = document.getElementById('fCity'), consent = document.getElementById('fConsent'), err = document.getElementById('fErr'),
        hp = document.getElementById('fSite'), btn = document.getElementById('sendBtn');
    var full = phone(cc.value, num.value);
    var bad = null;
    clearErrors();
    if (name.value.trim().length < 2) bad = fail(name, 'Напиши, как к тебе обращаться');
    if (!validPhone(full.text)) {
      var m = fail(num, full.text.indexOf('+7') === 0 ? 'Для номера +7 нужно 10 цифр, например 912 345 67 89' : 'Проверь номер: похоже, цифр не хватает или их слишком много');
      bad = bad || m;
    }
    if (!consent.checked) { var m2 = fail(consent, 'Поставь галочку: без согласия на обработку данных заявку не отправить'); bad = bad || m2; }
    if (bad) {
      err.textContent = 'Заявка не отправлена. Исправь отмеченное красным.';
      err.classList.add('on');
      bad.scrollIntoView({ block: 'center', behavior: 'smooth' });
      try { bad.focus({ preventScroll: true }); } catch (e3) { bad.focus(); }
      return;
    }
    err.textContent = ''; err.classList.remove('on');
    st.a.name = name.value.trim(); st.a.num = num.value.trim(); st.a.cc = cc.value; st.a.city = city.value.trim(); st.a.consent = true;
    st.a.phone = full.text;
    save();
    if (hp.value) { go(9); return; } // бот — молча «отправляем»

    btn.disabled = true; btn.textContent = 'Отправляю…';
    var r = evaluate();
    var payload = {
      code: code(), name: st.a.name, phone: st.a.phone, city: st.a.city,
      who: label(WHO, st.a.who), status: label(STATUS, st.a.status),
      level: st.a.level === 'u' ? 'не знает → ' + label(LEVEL, st.a.sug) : label(LEVEL, st.a.level),
      age: label(AGE, st.a.age), grades: label(GRADES, st.a.grades), field: label(FIELD, st.a.field),
      english: label(ENG, st.a.eng), year: label(YEAR, st.a.year), result: r.ok ? 'проходит' : 'есть нюансы',
      priority: r.prio, source: source(), page: location.href.split('#')[0], text: message(r)
    };
    send(payload, function (ok) {
      st.saved = ok; save();
      if (ok) track('lead_sent');
      go(9);
      try { localStorage.removeItem(KEY); } catch (e2) {}
    });
  }

  function send(payload, cb) {
    if (!S.endpoint) { cb(false); return; }
    var finished = false;
    var timer = setTimeout(function () { if (!finished) { finished = true; cb(false); } }, 8000);
    // text/plain + no-cors: без предварительного запроса, Apps Script принимает тело как есть
    fetch(S.endpoint, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(payload), keepalive: true })
      .then(function () { if (!finished) { finished = true; clearTimeout(timer); cb(true); } })
      .catch(function () { if (!finished) { finished = true; clearTimeout(timer); cb(false); } });
  }

  // Допустимая длина и первая цифра национальной части по странам
  var RULES = { '7': /^[79]\d{9}$/, '90': /^5\d{9}$/, '994': /^\d{9}$/, '998': /^\d{9}$/, '996': /^\d{9}$/,
    '992': /^\d{9}$/, '993': /^\d{8}$/, '995': /^5\d{8}$/, '374': /^\d{8}$/, '375': /^\d{9}$/,
    '380': /^\d{9}$/, '49': /^1\d{9,10}$/ };
  var PREFIXES = ['380', '375', '374', '998', '996', '995', '994', '993', '992', '90', '49', '7'];
  function validPhone(text) {
    var d = text.replace(/\D/g, '');
    if (/(\d)\1{7,}/.test(d)) return false; // 7777777 — выдуманный номер
    for (var i = 0; i < PREFIXES.length; i++) {
      var c = PREFIXES[i];
      if (d.indexOf(c) === 0) return RULES[c].test(d.slice(c.length));
    }
    return d.length >= 8 && d.length <= 15; // страна не из списка: общий предел международного номера
  }

  // Номер пишут по-разному: пробелы, скобки, дефисы, «8» вместо «+7», код страны второй раз
  function phone(cc, raw) {
    var d = raw.replace(/\D/g, ''), code = cc === 'other' ? '' : cc.slice(1);
    var intl = /^\s*(\+|00)/.test(raw);
    if (intl) {
      d = d.replace(/^00/, '');
      return { digits: d, text: '+' + d }; // человек сам написал код страны
    }
    if (code === '7' && d.length === 11 && /^[78]/.test(d)) d = d.slice(1);
    else if (code && code !== '7') {
      if (d.indexOf(code) === 0 && d.length >= code.length + 9) d = d.slice(code.length);
      d = d.replace(/^0/, '');
    }
    return { digits: d, text: (code ? '+' + code + ' ' : '+') + d };
  }

  // ---------- открыть / закрыть ----------
  function open(fromHash) {
    if (!dlg.hidden) return;
    if (st.step === 9) st = { step: 0, a: {} };
    lastFocus = document.activeElement;
    dlg.hidden = false;
    track('check_open');
    document.body.classList.add('locked');
    pushed = false;
    if (!fromHash) { try { history.pushState({ check: 1 }, '', '#check'); pushed = true; } catch (e) {} }
    render();
  }
  function close(fromHash) {
    if (dlg.hidden) return;
    dlg.hidden = true;
    document.body.classList.remove('locked');
    if (!fromHash && location.hash === '#check') {
      try { if (pushed) history.back(); else history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
    }
    pushed = false;
    if (lastFocus) lastFocus.focus({ preventScroll: true });
  }
  document.querySelectorAll('[data-open-check]').forEach(function (b) { b.addEventListener('click', function () { open(false); }); });
  document.querySelectorAll('[data-close-check]').forEach(function (b) { b.addEventListener('click', function () { close(false); }); });
  backBtn.addEventListener('click', function () { if (st.step > 0) go(st.step - 1); });
  window.addEventListener('popstate', function () { if (location.hash !== '#check') close(true); });
  document.addEventListener('keydown', function (e) {
    if (dlg.hidden) return;
    if (e.key === 'Escape') close(false);
    if (e.key === 'Tab') { // фокус внутри окна
      var f = dlg.querySelectorAll('button:not([disabled]):not([hidden]), a[href], input:not([tabindex="-1"]), select');
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });
  if (location.hash === '#check') open(true);
})();
