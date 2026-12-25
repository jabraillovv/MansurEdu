/* Настройки сайта. Меняются здесь, без правки остального кода. */
window.SITE = {
  // WhatsApp Business: номер без +, пробелов и скобок
  whatsapp: '905056845470',
  // Telegram для клиентов
  telegram: 'mancuredu',
  // Адрес веб-приложения Google Apps Script (см. apps-script/НАСТРОЙКА.md).
  // Пока пусто — заявки не сохраняются, но мессенджеры работают.
  endpoint: 'https://script.google.com/macros/s/AKfycbylM37_O4e671FSsgx6xmsmAY6jDPeCzQcfCbhy0qLMoAgst3S9F0uGiRTUlGWkuqgqVQ/exec',
  // Ожидаемое окно подачи (месяцы с 0: 0 = январь). Обновить, когда YTB объявит даты.
  window: { open: [2027, 0, 10], close: [2027, 1, 20], nextYear: 2028 },
  // Ежемесячная стипендия, TL (на ноябрь 2026)
  stipend: { b: 6500, m: 9500, p: 13000 },
  // Цена сопровождения. promo.left — сколько мест по сниженной цене осталось:
  // уменьшай на 1 после каждой оплаты. При 0 сайт сам покажет полную цену.
  price: { full: 7500, promo: { sum: 5000, total: 10, left: 10 } },
  // Номер счётчика Яндекс Метрики. Пусто — статистика выключена.
  metrika: 115562231,
  // Видео истории: путь к mp4, например 'media/story.mp4'. Пусто — показываем объект.
  video: 'media/story-video.mp4?v=2',
  // Лёгкий беззвучный отрывок: крутится до нажатия. Полный ролик грузится только после «Смотреть со звуком».
  videoPreview: 'media/story-preview.mp4?v=1',
  videoPoster: 'media/story-poster.jpg'
};
