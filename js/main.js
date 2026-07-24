/* ============================================================
   FULBOLITO — main.js · arranque y navegación
   ============================================================ */
(function () {
  'use strict';

  document.querySelectorAll('#tabs button').forEach(b => {
    b.addEventListener('click', () => {
      if (!Engine.G || Engine.G.fin) return;
      U.vibrate(6);
      UI.renderTab(b.dataset.tab);
    });
  });

  // evitar zoom con doble tap en iOS
  let ultimoTap = 0;
  document.addEventListener('touchend', e => {
    const ahora = Date.now();
    if (ahora - ultimoTap < 320) e.preventDefault();
    ultimoTap = ahora;
  }, { passive: false });

  // arranque: retomar partida guardada o pantalla de título
  const guardada = Engine.cargar();
  if (guardada) {
    UI.hud();
    UI.renderBeat();
  } else {
    UI.pantallaTitulo();
  }
})();
