/* Яндекс Метрика: посещения и цели. Имя, телефон и ответы из формы сюда не передаются. */
(function () {
  var ID = window.SITE && window.SITE.metrika, KEY = 'tb_stat';
  var choice = null;
  try { choice = localStorage.getItem(KEY); } catch (e) {}
  // считаем только на живом сайте: локальные проверки в статистику не попадают
  var live = /(^|\.)mansuredu\.com$/.test(location.hostname);
  var on = !!ID && choice !== 'off', sent = {};
  window.goalLog = []; // для локальной проверки

  // window.goal('имя') — каждая цель один раз за загрузку страницы
  window.goal = function (name) {
    if (!on || sent[name]) return;
    sent[name] = 1;
    window.goalLog.push(name);
    if (live) window.ym(ID, 'reachGoal', name);
  };

  if (on && live) {
    window.ym = window.ym || function () { (window.ym.a = window.ym.a || []).push(arguments); };
    window.ym.l = +new Date();
    var s = document.createElement('script');
    s.async = true; s.src = 'https://mc.yandex.ru/metrika/tag.js?id=' + ID;
    document.head.appendChild(s);
    // В настройках счётчика должны быть ВЫКЛЮЧЕНЫ «Дополнительные настройки отслеживания» и «маскированные данные»:
    // иначе Метрика сама забирает из формы телефон (хеш и последние 4 цифры)
    // trackLinks и webvisor НЕ включать: в ссылке на WhatsApp лежит текст заявки с именем и телефоном
    window.ym(ID, 'init', { trackLinks: false, clickmap: false, webvisor: false, accurateTrackBounce: true });
    // метка из ссылки: ?src=ig&v=r01 → отчёт «Параметры визитов»
    var q = new URLSearchParams(location.search), src = q.get('src') || q.get('utm_source'), v = q.get('v') || q.get('utm_content') || q.get('utm_campaign');
    if (src) window.ym(ID, 'params', { src: (src + (v ? '/' + v : '')).slice(0, 60) });
  }

  // уведомление
  var bar = document.getElementById('statBar');
  if (!bar || !ID || choice) return;
  bar.hidden = false;
  function set(val) {
    try { localStorage.setItem(KEY, val); } catch (e) {}
    bar.hidden = true;
    if (val === 'off') {
      on = false;
      window['disableYaCounter' + ID] = true;
      if (live) window.ym(ID, 'destruct');
    }
  }
  document.getElementById('statOk').addEventListener('click', function () { set('ok'); });
  document.getElementById('statOff').addEventListener('click', function () { set('off'); });
})();
