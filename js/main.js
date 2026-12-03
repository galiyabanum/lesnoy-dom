/* main.js — запуск игры */
(function () {
  const $ = G.$;
  // иконки навигации
  const NAV = { 'nav-home': 'home', 'nav-board': 'board', 'nav-back': 'back', 'nav-speak': 'bubble', 'nav-redo': 'redo', 'nav-next': 'next', 'nav-full': 'full' };
  for (const [id, ic] of Object.entries(NAV)) $('#' + id).innerHTML = ART.icon(ic);
  $('#p-close').onclick = () => G.togglePanel(false);

  G.buildPanel();
  G.bindNav();
  G.bindKeys();
  Voice.init();
  G.toggleSound(P.sound);
  G.fit();
  // ещё раз после загрузки шрифтов и при смене ориентации
  addEventListener('load', G.fit);
  addEventListener('orientationchange', () => setTimeout(G.fit, 200));
  // первое касание разблокирует звук (политика автозапуска браузеров)
  addEventListener('pointerdown', () => Snd.unlock(), { once: true, capture: true });
  // не выделять и не перетаскивать картинки при работе пальцем
  addEventListener('contextmenu', e => { if (e.target.closest('#stage')) e.preventDefault(); });
  LOC.start();
})();
