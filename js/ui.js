/* ============================================================
   FULBOLITO — ui.js · v2
   Pantallas y componentes. El hero card del jugador vive
   arriba de casi todo, como en los juegos de carrera AAA.
   ============================================================ */
(function () {
  'use strict';

  const $ = s => document.querySelector(s);
  const screen = () => $('#screen');
  let tabActual = 'carrera';
  let entrevistaTimer = null;

  // ================= HELPERS =================

  function hexA(hex, a) {
    const h = hex.replace('#', '');
    const r = parseInt(h.substr(0, 2), 16), g = parseInt(h.substr(2, 2), 16), b = parseInt(h.substr(4, 2), 16);
    return 'rgba(' + r + ',' + g + ',' + b + ',' + a + ')';
  }

  // escudo real del club con la camiseta como respaldo si falta la imagen
  function escudoSrc(id) {
    return (window.ESCUDOS_B64 && window.ESCUDOS_B64[id]) || 'assets/escudos/' + id + '.png';
  }
  function escudoHTML(club, size) {
    size = size || 34;
    return '<span class="escudo-wrap" style="width:' + size + 'px;height:' + size + 'px">' +
      '<img src="' + escudoSrc(club.id) + '" alt="" loading="lazy" onerror="this.parentNode.classList.add(\'sin-img\')">' +
      camisetaSVG(club.c1, club.c2, Math.round(size * 0.94)) + '</span>';
  }

  function camisetaSVG(c1, c2, size) {
    size = size || 34;
    return '<svg class="camiseta" width="' + size + '" height="' + size + '" viewBox="0 0 48 48">' +
      '<path d="M15 6 L20 4 C20 7 28 7 28 4 L33 6 L42 12 L38 20 L34 17 L34 42 L14 42 L14 17 L10 20 L6 12 Z" fill="' + c1 + '" stroke="rgba(0,0,0,0.35)" stroke-width="1.4"/>' +
      '<path d="M15 6 L20 4 C20 7 28 7 28 4 L33 6 L42 12 L38 20 L34 17 L34 20 L14 20 L14 17 L10 20 L6 12 Z" fill="' + c2 + '" opacity="0.9"/>' +
      '<path d="M20 4 C20 7 28 7 28 4 L26.5 8 L21.5 8 Z" fill="rgba(0,0,0,0.3)"/>' +
      '</svg>';
  }

  function avatarSVG(look, size) {
    size = size || 84;
    const piel = look.piel, pc = look.peloColor;
    let pelo = '';
    if (look.pelo === 'rapado') pelo = '<path d="M14 22 A 10 10 0 0 1 34 22 L 32 22 A 8 8 0 0 0 16 22 Z" fill="' + pc + '" opacity="0.7"/>';
    if (look.pelo === 'corto') pelo = '<path d="M13 24 A 11 11 0 0 1 35 24 L 33 20 Q 24 14 15 20 Z" fill="' + pc + '"/>';
    if (look.pelo === 'rulos') pelo = '<circle cx="16" cy="20" r="4.5" fill="' + pc + '"/><circle cx="22" cy="17" r="5" fill="' + pc + '"/><circle cx="29" cy="18" r="4.7" fill="' + pc + '"/><circle cx="33" cy="22" r="4" fill="' + pc + '"/>';
    if (look.pelo === 'largo') pelo = '<path d="M12 22 A 12 12 0 0 1 36 22 L 36 34 L 31 30 L 31 21 A 8 8 0 0 0 17 21 L 17 30 L 12 34 Z" fill="' + pc + '"/>';
    if (look.pelo === 'colita') pelo = '<path d="M13 24 A 11 11 0 0 1 35 24 L 33 20 Q 24 14 15 20 Z" fill="' + pc + '"/><circle cx="24" cy="12" r="4" fill="' + pc + '"/>';
    return '<svg width="' + size + '" height="' + size + '" viewBox="0 0 48 48">' +
      '<circle cx="24" cy="26" r="11" fill="' + piel + '"/>' + pelo +
      '<circle cx="20" cy="26" r="1.3" fill="#101014"/><circle cx="28" cy="26" r="1.3" fill="#101014"/>' +
      '<path d="M21 31 Q 24 33 27 31" stroke="#101014" stroke-width="1.2" fill="none" stroke-linecap="round"/>' +
      '</svg>';
  }

  function nombreRareza(r) { return { comun: 'común', rara: 'rara', dorada: 'DORADA' }[r] || r; }

  function barra(nombre, val, max, cls) {
    const pct = U.clamp(val / (max || 100) * 100, 0, 100);
    return '<div class="stat"><div class="fila-sep">' +
      '<span class="stat-nombre">' + nombre + '</span><span class="stat-valor">' + Math.round(val) + '</span></div>' +
      '<div class="barra ' + (cls || '') + '"><i style="width:' + pct + '%"></i></div></div>';
  }

  function deltasHTML(cambios) {
    if (!cambios || !cambios.length) return '';
    return '<div class="cambios">' + cambios.map(c => {
      const sube = c.delta > 0;
      let v = c.fmt === 'money' ? U.money(c.delta) : (c.fmt === 'semanas' ? Math.abs(c.delta) + ' sem.' : U.signo(c.delta));
      return '<span class="delta ' + (sube ? 'sube' : 'baja') + '">' + v + ' ' + c.label + '</span>';
    }).join('') + '</div>';
  }

  // chips de efecto visibles (para elecciones y mejoras)
  function fxChips(fx) {
    if (!fx) return '';
    const chips = [];
    const add = (v, label, money) => {
      if (!v) return;
      const txt = money ? U.money(v) : U.signo(v);
      chips.push('<span class="fx-chip' + (v < 0 ? ' malo' : '') + '">' + txt + ' ' + label + '</span>');
    };
    if (fx.attr) Object.keys(fx.attr).forEach(k => add(fx.attr[k], Engine.nombreAttr(k)));
    add(fx.forma, 'Forma'); add(fx.moral, 'Moral'); add(fx.fama, 'Fama'); add(fx.quimica, 'Química');
    if (fx.dinero) add(fx.dinero, '', true);
    if (fx.rel) {
      const nombres = { dt: 'DT', vestuario: 'Vestuario', hinchada: 'Hinchada', prensa: 'Prensa', familia: 'Familia' };
      Object.keys(fx.rel).forEach(k => add(fx.rel[k], nombres[k] || k));
    }
    return chips.length ? '<span class="op-fx">' + chips.join('') + '</span>' : '';
  }

  function toast(txt, oro) {
    const t = document.createElement('div');
    t.className = 'toast' + (oro ? ' oro' : '');
    t.textContent = txt;
    $('#toasts').appendChild(t);
    setTimeout(() => { t.classList.add('chau'); setTimeout(() => t.remove(), 450); }, 3400);
  }

  const colaCartas = [];
  function mostrarCartas(cartas) {
    if (!cartas || !cartas.length) return;
    colaCartas.push(...cartas);
    if (colaCartas.length === cartas.length) sacarCarta();
  }
  function sacarCarta() {
    const c = colaCartas.shift();
    if (!c) return;
    const fondo = document.createElement('div');
    fondo.className = 'modal-fondo';
    fondo.innerHTML = '<div class="modal-carta ' + c.rareza + '">' +
      '<div class="eyebrow ' + (c.rareza === 'dorada' ? 'oro' : '') + '">¡Nueva carta ' + nombreRareza(c.rareza) + '!</div>' +
      '<div class="mc-icono">' + c.icon + '</div><h3>' + c.n + '</h3>' +
      '<p class="mc-d">' + c.d + '</p>' +
      (c.perk ? '<p class="mc-perk">▲ ' + c.perk.d + '</p>' : '') +
      '<p class="mini dim" style="margin-top:14px">Tocá para guardarla</p></div>';
    fondo.addEventListener('pointerdown', () => { fondo.remove(); sacarCarta(); });
    document.body.appendChild(fondo);
    U.vibrate([20, 30, 40]);
  }

  function confetti(oro) {
    const cv = $('#confetti');
    cv.style.display = 'block';
    const ctx = cv.getContext('2d');
    cv.width = innerWidth; cv.height = innerHeight;
    const colores = oro ? ['#F6DC7D', '#B8860B', '#fff3c4', '#F4F5F2'] : ['#3BE477', '#F4F5F2', '#FFD34D', '#1fa855'];
    const parts = [];
    for (let i = 0; i < 120; i++) parts.push({
      x: Math.random() * cv.width, y: -20 - Math.random() * cv.height * 0.5,
      vy: 140 + Math.random() * 220, vx: (Math.random() - 0.5) * 60,
      s: 4 + Math.random() * 6, c: colores[(Math.random() * colores.length) | 0], r: Math.random() * Math.PI
    });
    let t0 = performance.now();
    (function paso(now) {
      const dt = (now - t0) / 1000; t0 = now;
      ctx.clearRect(0, 0, cv.width, cv.height);
      let vivos = 0;
      parts.forEach(p => {
        p.y += p.vy * dt; p.x += p.vx * dt; p.r += dt * 4;
        if (p.y < cv.height + 20) vivos++;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r);
        ctx.fillStyle = p.c; ctx.fillRect(-p.s / 2, -p.s / 3, p.s, p.s * 0.66);
        ctx.restore();
      });
      if (vivos > 0) requestAnimationFrame(paso);
      else { cv.style.display = 'none'; }
    })(performance.now());
  }

  // ================= HERO CARD =================

  function formaLabel(f) {
    if (f >= 65) return '<span style="color:var(--acento)">🔥 EN ALZA</span>';
    if (f >= 45) return '<span class="dim">➡️ ESTABLE</span>';
    return '<span style="color:var(--rojo)">🔻 EN BAJA</span>';
  }
  function rolChip(rol) {
    const color = { estrella: 'var(--oro-1)', titular: 'var(--acento)', rotacion: 'var(--amarillo)', reserva: 'var(--rojo)' }[rol];
    return '<span style="color:' + color + ';font-weight:800">' + Engine.rolNombre(rol) + '</span>';
  }

  function heroHTML(modo) {
    const G = Engine.G;
    const p = G.p;
    const club = DATA.club(p.clubId);
    const esArq = p.pos === 'ARQ';
    const d = Engine.duelo();
    const f = Engine.fase();
    const subidas = (G.temporada && G.temporada.subidas) || {};
    const liga = DATA.liga(p.ligaId);

    const top =
      '<div class="hero-top">' +
      '<div class="media-ring" style="--forma:' + Math.round(p.forma) + '"><div><div class="hero-media">' + Engine.overall(p) + '</div><div class="hero-media-label">MEDIA</div></div></div>' +
      '<div class="hero-id">' +
      '<div class="hero-nombre">' + U.esc(p.apodo) + ' <span class="hero-dorsal">· LA ' + p.dorsal + '</span></div>' +
      '<div class="hero-sub">' + club.n + (p.prestamo ? ' <span style="color:var(--amarillo)">(PRÉSTAMO)</span>' : '') + ' · ' + G.anio + ' · ' + p.edad + ' AÑOS</div>' +
      '<div class="hero-forma">' + formaLabel(p.forma) + ' · <span style="color:var(--texto)">' + Engine.rolNombre(p.rol) + '</span></div>' +
      '</div>' +
      '<div class="hero-camiseta">' + escudoHTML(club, 46) + '</div>' +
      '</div>';

    let cuerpo = '';
    if (modo === 'full') {
      cuerpo =
        '<div class="chips chips-4">' +
        (esArq
          ? '<div class="chip destacado"><div class="ch-v">' + p.stats.vallas + '</div><div class="ch-l">Vallas</div></div>' +
            '<div class="chip"><div class="ch-v">' + p.stats.atajadas + '</div><div class="ch-l">Atajadas</div></div>'
          : '<div class="chip destacado"><div class="ch-v">' + p.stats.goles + '</div><div class="ch-l">Goles</div></div>' +
            '<div class="chip"><div class="ch-v">' + p.stats.asist + '</div><div class="ch-l">Asistencias</div></div>') +
        '<div class="chip"><div class="ch-v">' + p.stats.pj + '</div><div class="ch-l">Partidos</div></div>' +
        '<div class="chip"><div class="ch-v">' + p.palmares.length + '</div><div class="ch-l">Títulos</div></div>' +
        '</div>' +
        '<div class="chips chips-6">' +
        ['rit', 'tir', 'pas', 'reg', 'def', 'fis'].map(k => {
          const ab = { rit: 'VEL', tir: esArq ? 'SAQ' : 'DEF', pas: 'VIS', reg: 'GAM', def: esArq ? 'REF' : 'DFS', fis: 'POT' }[k];
          return '<div class="chip"><div class="ch-v amarillo">' + p.attr[k] + (subidas[k] ? '<span class="sube">▲</span>' : '') + '</div><div class="ch-l">' + ab + '</div></div>';
        }).join('') +
        '</div>' +
        '<div class="chips chips-3">' +
        '<div class="chip"><div class="ch-v">' + Math.round(p.fama) + '</div><div class="ch-l">Fama</div></div>' +
        '<div class="chip chip-plata"><div class="ch-v amarillo" style="font-size:15px;padding-top:2px">' + U.money(p.ganado || 0) + '</div><div class="ch-l">Ganado</div></div>' +
        '<div class="chip"><div class="ch-v ' + (d.gano ? 'verde' : 'rojo') + '">' + d.mio + '-' + d.suyo + '</div><div class="ch-l">⚔ vs ' + U.esc(d.apellido) + '</div></div>' +
        '</div>' +
        '<div class="fase">' +
        '<div class="fila-sep"><span class="fase-n">' + f.icon + ' ' + f.n + '</span><span class="fase-prog">' + liga.n + ' · T' + p.temporadaN + '</span></div>' +
        '<div class="fase-d">' + f.d + '</div></div>';
    }

    return '<div class="hero" style="--club-tinte:' + hexA(club.c1 === '#FFFFFF' ? club.c2 : club.c1, 0.2) + ';--club-c1:' + club.c1 + ';--club-c2:' + club.c2 + '">' +
      '<img class="hero-marca" src="' + escudoSrc(club.id) + '" alt="" onerror="this.remove()">' +
      '<div class="hero-franja"></div>' + top + cuerpo + '</div>';
  }

  function hud() {
    const G = Engine.G;
    if (!G || G.fin) { $('#hud').classList.add('oculto'); $('#tabs').classList.add('oculto'); return; }
    $('#hud').classList.remove('oculto');
    $('#tabs').classList.remove('oculto');
    const p = G.p;
    const club = DATA.club(p.clubId);
    const liga = DATA.liga(p.ligaId);
    $('#hud-club').innerHTML = escudoHTML(club, 30) +
      '<div><div class="club-nombre">' + club.n + '</div><div class="club-liga">' + liga.bandera + ' ' + liga.n + '</div></div>';
    $('#hud-fecha').textContent = G.anio + ' · ' + p.edad + ' años';
    $('#hud-dinero').textContent = U.money(p.dinero);
  }

  // poner(html, opts) — opts.anim=false: re-render sin animación ni salto de scroll
  function poner(html, opts) {
    if (typeof opts === 'boolean') opts = { sinTabs: opts };
    opts = opts || {};
    const sc = screen();
    sc.classList.toggle('sin-tabs', !!opts.sinTabs);
    const y = window.scrollY;
    sc.classList.remove('anima');
    sc.innerHTML = html;
    if (opts.anim === false) {
      window.scrollTo(0, y);
    } else {
      void sc.offsetHeight;
      sc.classList.add('anima');
      window.scrollTo(0, 0);
    }
  }

  // feedback táctil al elegir una carta: marca la elegida y demora el cambio
  function alElegir(botones, fn) {
    botones.forEach(b => b.addEventListener('click', () => {
      if (b.dataset.lock) return;
      botones.forEach(x => { x.dataset.lock = '1'; if (x !== b) x.classList.add('descartada'); });
      b.classList.add('elegida');
      U.vibrate(12);
      setTimeout(() => fn(b), 240);
    }));
  }

  function marcarTab(t) {
    tabActual = t;
    document.querySelectorAll('#tabs button').forEach(b => b.classList.toggle('activo', b.dataset.tab === t));
  }

  // ================= PANTALLA DE TÍTULO =================

  function pantallaTitulo() {
    hud();
    $('#hud').classList.add('oculto'); $('#tabs').classList.add('oculto');
    const hay = U.load('partida', null);
    const jugoHoy = U.load('diaJugado', null) === U.todayKey();
    const item = (id, t, sub, sec) =>
      '<button class="menu-item ' + (sec ? 'secundario' : '') + '" id="' + id + '">' +
      '<span class="mi-cuerpo"><span class="mi-t">' + t + '</span>' + (sub ? '<span class="mi-sub">' + sub + '</span>' : '') + '</span>' +
      '<span class="mi-chev">›</span></button>';
    poner(
      '<div class="hero-titulo">' +
      '<div class="sobre-marca">Modo carrera · Fútbol</div>' +
      '<div class="marca">FULBOLITO</div>' +
      '<p class="sub">De los 16 en el Ascenso a ídolo de tu club y campeón con la Selección. Si la rompés, <b>das el salto a Europa</b> — Champions, Balón de Oro y la vuelta a casa.</p>' +
      '</div>' +
      '<div class="apilado">' +
      (hay && !hay.fin ? item('b-continuar', 'Continuar carrera', U.esc(hay.p.apodo || hay.p.nombre) + ' · ' + hay.anio + ' · ' + DATA.club(hay.p.clubId).n) : '') +
      item('b-nueva', 'Nueva carrera', 'Tu historia, con suerte propia.', hay && !hay.fin) +
      item('b-dia', 'Carrera del día ☀️', jugoHoy ? 'Ya jugaste la de hoy.' : 'La misma suerte para todos. Gana el que decide mejor.', true) +
      item('b-ranking', 'Mis leyendas', 'El salón de la fama de tus carreras.', true) +
      '</div>',
      true
    );
    if (hay && !hay.fin) $('#b-continuar').onclick = () => { Engine.cargar(); hud(); marcarTab('carrera'); renderBeat(); };
    $('#b-nueva').onclick = () => crear(1, 'libre');
    $('#b-dia').onclick = () => crear(1, 'dia');
    $('#b-ranking').onclick = pantallaRanking;
  }

  function pantallaRanking() {
    const r = U.load('ranking', []);
    poner(
      '<div class="eyebrow" style="margin-bottom:6px">Salón de la fama local</div>' +
      '<h2 class="display">MIS LEYENDAS</h2>' +
      '<div class="tarjeta" style="margin-top:14px">' +
      (r.length ? '<div class="tabla-scroll"><table class="tabla"><thead><tr><th>#</th><th>Jugador</th><th>Nivel</th><th>Pts</th><th>Títulos</th></tr></thead><tbody>' +
        r.map((x, i) => '<tr><td>' + (i + 1) + '</td><td>' + U.esc(x.nombre) + (x.modo === 'dia' ? ' <span class="mini dim">☀️</span>' : '') + '</td><td>' + x.nivel + '</td><td>' + U.num(x.pts) + '</td><td>' + x.titulos + '</td></tr>').join('') +
        '</tbody></table></div>'
        : '<p class="dim">Todavía no retiraste a ningún jugador. Las leyendas se escriben carrera a carrera.</p>') +
      '</div>' +
      '<button class="btn btn-ghost" id="b-volver" style="margin-top:12px">VOLVER</button>',
      true
    );
    $('#b-volver').onclick = pantallaTitulo;
  }

  // ================= CREACIÓN =================

  let cfg = null;

  function crear(paso, modo) {
    if (paso === 1) cfg = {
      modo, nombre: '', apodo: '', dorsal: 9, pie: 'derecho',
      look: { piel: DATA.PIELES[1], pelo: 'corto', peloColor: DATA.PELO_COLORES[0] },
      pos: 'DEL', arquetipo: 'tecnico', nacion: 'ARG', clubId: null
    };
    if (modo === 'dia') U.setSeed('dia-' + U.todayKey());
    const pasos = { 1: crear1, 2: crear2, 3: crear3, 4: crear4 };
    pasos[paso]();
  }

  function crear1() {
    poner(
      '<div class="paso-num">PASO 1 DE 4 ' + (cfg.modo === 'dia' ? '· ☀️ CARRERA DEL DÍA' : '') + '</div>' +
      '<h2 class="display" style="margin:8px 0 16px">¿QUIÉN SOS?</h2>' +
      '<label class="campo"><span>Nombre y apellido</span><input class="input" id="i-nombre" maxlength="24" placeholder="Ej: Lionel Fernández" value="' + U.esc(cfg.nombre) + '"></label>' +
      '<label class="campo"><span>Apodo de cancha</span><input class="input" id="i-apodo" maxlength="16" placeholder="Ej: el Pibe" value="' + U.esc(cfg.apodo) + '"></label>' +
      '<div class="grilla-2">' +
      '<label class="campo"><span>Dorsal soñado</span><input class="input" id="i-dorsal" type="number" min="1" max="99" value="' + cfg.dorsal + '"></label>' +
      '<label class="campo"><span>Pierna hábil</span><select class="input" id="i-pie"><option value="derecho"' + (cfg.pie === 'derecho' ? ' selected' : '') + '>Derecha</option><option value="zurdo"' + (cfg.pie === 'zurdo' ? ' selected' : '') + '>Zurda</option><option value="ambidiestro"' + (cfg.pie === 'ambidiestro' ? ' selected' : '') + '>Las dos</option></select></label>' +
      '</div>' +
      '<button class="btn" id="b-sig">SEGUIR</button>' +
      '<button class="btn btn-ghost" id="b-atras">VOLVER</button>',
      true
    );
    $('#b-sig').onclick = () => {
      cfg.nombre = $('#i-nombre').value.trim() || 'Juan Potrero';
      cfg.apodo = $('#i-apodo').value.trim() || cfg.nombre.split(' ')[0];
      cfg.dorsal = U.clamp(parseInt($('#i-dorsal').value, 10) || 9, 1, 99);
      cfg.pie = $('#i-pie').value;
      crear(2);
    };
    $('#b-atras').onclick = pantallaTitulo;
  }

  function crear2() {
    let primera = true;
    function render() {
      poner(
        '<div class="paso-num">PASO 2 DE 4</div>' +
        '<h2 class="display" style="margin:8px 0 14px">TU CARA EN EL PÓSTER</h2>' +
        '<div class="tarjeta centrado"><div class="avatar-marco" style="margin:0 auto">' + avatarSVG(cfg.look, 84) + '</div></div>' +
        '<div class="tarjeta">' +
        '<span class="stat-nombre">Piel</span><div class="selector colores" id="s-piel" style="margin:8px 0 14px">' +
        DATA.PIELES.map(c => '<button style="background:' + c + '" data-v="' + c + '" class="' + (cfg.look.piel === c ? 'activo' : '') + '"></button>').join('') + '</div>' +
        '<span class="stat-nombre">Pelo</span><div class="selector" id="s-pelo" style="margin:8px 0 14px">' +
        DATA.PELOS.map(p => '<button data-v="' + p.id + '" class="' + (cfg.look.pelo === p.id ? 'activo' : '') + '">' + p.n + '</button>').join('') + '</div>' +
        '<span class="stat-nombre">Color de pelo</span><div class="selector colores" id="s-pc" style="margin-top:8px">' +
        DATA.PELO_COLORES.map(c => '<button style="background:' + c + '" data-v="' + c + '" class="' + (cfg.look.peloColor === c ? 'activo' : '') + '"></button>').join('') + '</div>' +
        '</div>' +
        '<button class="btn" id="b-sig">SEGUIR</button>' +
        '<button class="btn btn-ghost" id="b-atras">VOLVER</button>',
        { sinTabs: true, anim: primera }
      );
      primera = false;
      const bind = (sel, key) => {
        document.querySelectorAll(sel + ' button').forEach(b => b.onclick = () => { cfg.look[key] = b.dataset.v; render(); });
      };
      bind('#s-piel', 'piel'); bind('#s-pelo', 'pelo'); bind('#s-pc', 'peloColor');
      $('#b-sig').onclick = () => crear(3);
      $('#b-atras').onclick = () => crear1();
    }
    render();
  }

  function crear3() {
    const NUM = { DEL: 9, EXT: 11, MED: 10, DEF: 2, ARQ: 1 };
    let primera = true;
    function render() {
      poner(
        '<div class="paso-num">PASO 3 DE 4</div>' +
        '<h2 class="display" style="margin:8px 0 14px">TU JUEGO</h2>' +
        '<div class="pos-grilla" id="s-pos">' +
        Object.keys(DATA.POSICIONES).map(k =>
          '<button class="pos-carta ' + (cfg.pos === k ? 'activo' : '') + '" data-v="' + k + '">' +
          '<div class="pc-num">' + NUM[k] + '</div>' +
          '<div class="pc-n">' + DATA.POSICIONES[k].n + '</div>' +
          '<div class="pc-d">' + DATA.POSICIONES[k].desc + '</div>' +
          '</button>'
        ).join('') +
        '</div>' +
        '<div class="tarjeta" style="margin-top:12px">' +
        '<span class="stat-nombre">Estilo</span><div class="selector" id="s-arq" style="margin:8px 0 4px">' +
        Object.keys(DATA.ARQUETIPOS).map(k => '<button data-v="' + k + '" class="' + (cfg.arquetipo === k ? 'activo' : '') + '">' + DATA.ARQUETIPOS[k].n + '</button>').join('') + '</div>' +
        '<p class="mini dim" style="margin-bottom:14px">' + DATA.ARQUETIPOS[cfg.arquetipo].desc + '</p>' +
        '<span class="stat-nombre">Nacionalidad</span><div class="selector" id="s-nac" style="margin-top:8px">' +
        DATA.NACIONES.map(n => '<button data-v="' + n.id + '" class="' + (cfg.nacion === n.id ? 'activo' : '') + '">' + n.bandera + ' ' + n.n + '</button>').join('') + '</div>' +
        '</div>' +
        '<button class="btn" id="b-sig">SEGUIR</button>' +
        '<button class="btn btn-ghost" id="b-atras">VOLVER</button>',
        { sinTabs: true, anim: primera }
      );
      primera = false;
      document.querySelectorAll('#s-pos .pos-carta').forEach(b => b.onclick = () => { cfg.pos = b.dataset.v; render(); });
      const bind = (sel, key) => {
        document.querySelectorAll(sel + ' button').forEach(b => b.onclick = () => { cfg[key] = b.dataset.v; render(); });
      };
      bind('#s-arq', 'arquetipo'); bind('#s-nac', 'nacion');
      $('#b-sig').onclick = () => crear(4);
      $('#b-atras').onclick = () => crear2();
    }
    render();
  }

  function crear4() {
    const clubes = DATA.LIGAS.argB.clubes;
    if (!cfg.clubId) cfg.clubId = clubes[0].id;
    let primera = true;
    function render() {
      poner(
        '<div class="paso-num">PASO 4 DE 4</div>' +
        '<h2 class="display" style="margin:8px 0 4px">TU PRIMER CLUB</h2>' +
        '<p class="mini dim" style="margin-bottom:14px">Arrancás a los 16 en la Primera Nacional 🇦🇷. Este va a ser <b style="color:var(--texto)">el club de tu barrio</b> para siempre.</p>' +
        '<div class="lista-clubes" id="s-club">' +
        clubes.map(c => '<button class="club-opcion ' + (cfg.clubId === c.id ? 'activo' : '') + '" data-v="' + c.id + '">' + escudoHTML(c, 30) + '<span>' + c.n + '</span></button>').join('') +
        '</div>' +
        '<button class="btn foco" id="b-sig" style="margin-top:14px">▶ EMPEZAR MI CARRERA</button>' +
        '<button class="btn btn-ghost" id="b-atras">VOLVER</button>',
        { sinTabs: true, anim: primera }
      );
      primera = false;
      document.querySelectorAll('#s-club button').forEach(b => b.onclick = () => { cfg.clubId = b.dataset.v; render(); });
      $('#b-sig').onclick = () => {
        if (cfg.modo === 'dia') U.save('diaJugado', U.todayKey());
        Engine.nuevaCarrera(cfg);
        hud(); marcarTab('carrera');
        renderBeat();
      };
      $('#b-atras').onclick = () => crear3();
    }
    render();
  }

  // ================= FLUJO DE CARRERA =================

  function continuar() {
    Engine.avanzar();
    hud();
    renderBeat();
  }

  function renderBeat() {
    marcarTab('carrera');
    hud();
    const G = Engine.G;
    if (!G) return pantallaTitulo();
    if (G.fin) return pantallaRetiro(G.final);
    const beat = Engine.beatActual();
    const R = {
      debut: rDebut, pretemporada: rPretemporada, bloque: rBloque,
      partido: rPartido, evento: rEvento, eleccion: rEleccion, entrevista: rEntrevista,
      convocatoria: rConvocatoria, torneo: rTorneo, premios: rPremios,
      mercado: rMercado, finTemporada: rFinTemporada
    };
    (R[beat.t] || (() => { continuar(); }))(beat);
  }

  function botonContinuar(txt) {
    return '<button class="btn" id="b-cont" style="margin-top:14px">' + (txt || 'CONTINUAR') + '</button>';
  }
  function bindContinuar() {
    const b = $('#b-cont');
    if (b) b.onclick = continuar;
  }

  // ---- DEBUT ----
  function rDebut() {
    const p = Engine.G.p;
    const club = DATA.club(p.clubId);
    const rival = Engine.G.rival;
    poner(
      '<div class="eyebrow">Temporada ' + Engine.G.anio + ' · Primera Nacional</div>' +
      '<h1 class="display" style="margin:8px 0 14px">EL DÍA UNO</h1>' +
      '<div class="tarjeta">' +
      '<div class="fila" style="margin-bottom:10px">' + escudoHTML(club, 44) + '<div><b>' + club.n + '</b><div class="mini dim">Tu casa. Tu barrio. Tu gente.</div></div></div>' +
      '<p>Tenés <b>16 años</b>, un bolso con dos mudas y los botines que te regaló tu vieja. El DT, <b>' + Engine.G.dtNombre + '</b>, te mira de arriba a abajo en tu primer entrenamiento:</p>' +
      '<p style="margin-top:10px"><i>"Acá los pibes no se hacen: se hacen ver. Mostrame algo, ' + U.esc(p.apodo) + '."</i></p>' +
      '</div>' +
      '<div class="tarjeta" style="margin-top:12px">' +
      '<div class="eyebrow rojo" style="margin-bottom:8px">⚔ Tu archirrival de toda la carrera</div>' +
      '<p class="mini"><b>' + rival.nombre + '</b> (' + DATA.club(rival.clubId).n + ') es tu misma posición, tu misma edad, y desde inferiores dicen que es mejor que vos. Cada temporada se compara lo suyo con lo tuyo. <b style="color:var(--rojo)">Que no te pase por arriba.</b></p>' +
      '</div>' +
      '<div class="tarjeta" style="margin-top:12px">' +
      '<div class="eyebrow" style="margin-bottom:8px">Tus socios en la cancha</div>' +
      p.conexiones.map(c => '<div class="fila-sep" style="padding:5px 0"><span class="mini">🤝 <b>' + c.nombre + '</b> <span class="dim">· ' + DATA.POSICIONES[c.pos].n + '</span></span><span class="pill">Nv. 1</span></div>').join('') +
      '<p class="mini dim" style="margin-top:6px">Jugar juntos sube la conexión: más conexión, más goles compartidos.</p>' +
      '</div>' +
      botonContinuar('SALIR A ENTRENAR')
    );
    bindContinuar();
  }

  // ---- PRETEMPORADA: EL DADO ----
  function caraDado(n) {
    const mapa = {
      1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8]
    };
    let dots = '';
    for (let i = 0; i < 9; i++) dots += '<i class="' + (mapa[n].includes(i) ? 'on' : '') + '"></i>';
    return dots;
  }

  function rPretemporada(beat) {
    if (beat.hecho) { continuar(); return; }
    if (beat.mejoras) return rMejoras(beat, true);
    poner(
      heroHTML('full') +
      '<div class="tarjeta dado-zona">' +
      '<div class="dado-escena"><div class="dado3d" id="dado">' +
      '<div class="cara f1">' + caraDado(1) + '</div>' +
      '<div class="cara f2">' + caraDado(6) + '</div>' +
      '<div class="cara f3">' + caraDado(3) + '</div>' +
      '<div class="cara f4">' + caraDado(4) + '</div>' +
      '<div class="cara f5">' + caraDado(2) + '</div>' +
      '<div class="cara f6">' + caraDado(5) + '</div>' +
      '</div><div class="dado-sombra" id="dado-sombra"></div></div>' +
      '<h2 class="display">PRETEMPORADA ' + Engine.G.anio + '</h2>' +
      '<p class="mini dim" style="margin-top:6px">El dado decide qué te ofrece el verano.<br>Vos decidís qué hacer con eso.</p>' +
      '</div>' +
      '<button class="btn foco" id="b-dado" style="margin-top:14px">🎲 TIRAR EL DADO</button>'
    );
    $('#b-dado').onclick = () => {
      const btn = $('#b-dado');
      btn.disabled = true;
      const dado = $('#dado');
      dado.classList.add('rodando');
      $('#dado-sombra').classList.add('rodando');
      U.vibrate([15, 40, 15, 40, 30, 60]);
      Engine.tirarDado(beat);
      setTimeout(() => { dado.classList.remove('rodando'); dado.classList.add('clavado'); U.vibrate(30); }, 1250);
      setTimeout(() => rMejoras(beat), 1750);
    };
  }

  function rMejoras(beat, sinAnim) {
    const mejoras = beat.mejoras.map(id => CONTENT.MEJORAS.find(m => m.id === id)).filter(Boolean);
    poner(
      heroHTML('mini') +
      '<h2 class="display" style="margin:2px 0 4px">PRETEMPORADA ' + Engine.G.anio + '</h2>' +
      '<p class="mini dim" style="margin-bottom:12px">El dado trajo tres mejoras. <b style="color:var(--texto)">Elegí una.</b></p>' +
      mejoras.map((m, i) =>
        '<button class="opcion ' + (m.dorada ? 'op-oro' : '') + '" data-i="' + i + '">' +
        (m.dorada ? '<span class="tag-dorada">DORADA</span>' : '') +
        '<span class="op-titulo">' + m.t + '</span>' +
        '<span class="op-d">' + m.d + '</span>' +
        fxChips(m.fx) +
        '<span class="marca-agua">' + m.tag + '</span>' +
        '</button>'
      ).join('')
    );
    alElegir([...document.querySelectorAll('.opcion')], b => {
      const m = mejoras[+b.dataset.i];
      const r = Engine.elegirMejora(beat, m.id);
      hud();
      poner(
        heroHTML('full') +
        '<div class="tarjeta ' + (m.dorada ? 'tarjeta-oro' : '') + '">' +
        '<div class="sello verde" style="margin-bottom:10px">MEJORA APLICADA</div>' +
        '<h3 class="display">' + m.t + '</h3>' +
        '<p class="mini dim" style="margin-top:6px">Un verano entero de eso. Se nota apenas pisás la cancha.</p>' +
        deltasHTML(r.cambios) + '</div>' +
        botonContinuar('ARRANCA EL TORNEO')
      );
      mostrarCartas(r.cartas);
      bindContinuar();
    });
  }

  // ---- ELECCIÓN (draft con efectos visibles) ----
  function rEleccion(beat) {
    if (beat.resuelto) { continuar(); return; }
    if (!beat.elId) {
      const e = Engine.elegirEleccion();
      if (!e) { continuar(); return; }
      beat.elId = e.id; Engine.guardar();
    }
    const e = CONTENT.ELECCIONES.find(x => x.id === beat.elId);
    if (!e) { continuar(); return; }
    poner(
      heroHTML('mini') +
      '<div class="eyebrow" style="margin-bottom:6px">Vos decidís</div>' +
      '<h2 class="display" style="margin-bottom:4px">' + e.icon + ' ' + e.t + '</h2>' +
      '<p class="mini dim" style="margin-bottom:12px">' + e.d + '</p>' +
      e.ops.map((op, i) =>
        '<button class="opcion" data-i="' + i + '">' +
        '<span class="op-titulo" style="font-size:18px">' + op.t + '</span>' +
        fxChips(op.fx) +
        '</button>'
      ).join('')
    );
    alElegir([...document.querySelectorAll('.opcion')], b => {
      const op = e.ops[+b.dataset.i];
      const r = Engine.resolverOpcion(e, op);
      beat.resuelto = true; Engine.guardar(); hud();
      poner(
        heroHTML('mini') +
        '<div class="tarjeta"><div class="sello verde" style="margin-bottom:10px">HECHO</div>' +
        '<p>' + r.res + '</p>' + deltasHTML(r.cambios) + '</div>' +
        botonContinuar()
      );
      mostrarCartas(r.cartas);
      bindContinuar();
    });
  }

  // ---- BLOQUE DE FECHAS ----
  function rBloque(beat) {
    const d = Engine.simBloque(beat);
    const p = Engine.G.p;
    hud();
    const esArq = p.pos === 'ARQ';
    poner(
      heroHTML('full') +
      '<div class="eyebrow" style="margin-bottom:4px">Fechas del torneo · tramo ' + (beat.idx + 1) + ' de ' + beat.de + '</div>' +
      '<h2 class="display" style="margin-bottom:12px">' + U.esc(d.titulo) + '</h2>' +
      '<div class="tarjeta">' +
      '<div class="chips chips-3" style="margin-top:0">' +
      '<div class="chip"><div class="ch-v verde">' + d.g + '</div><div class="ch-l">Ganados</div></div>' +
      '<div class="chip"><div class="ch-v">' + d.e + '</div><div class="ch-l">Empates</div></div>' +
      '<div class="chip"><div class="ch-v rojo">' + d.p + '</div><div class="ch-l">Perdidos</div></div>' +
      '</div>' +
      '<div class="chips chips-3">' +
      '<div class="chip"><div class="ch-v">' + d.pj + '</div><div class="ch-l">Jugaste</div></div>' +
      (esArq
        ? '<div class="chip"><div class="ch-v amarillo">' + d.atajadas + '</div><div class="ch-l">Atajadas</div></div><div class="chip"><div class="ch-v amarillo">' + d.vallas + '</div><div class="ch-l">Vallas</div></div>'
        : '<div class="chip"><div class="ch-v amarillo">' + d.goles + '</div><div class="ch-l">Goles</div></div><div class="chip"><div class="ch-v amarillo">' + d.asist + '</div><div class="ch-l">Asist.</div></div>') +
      '</div>' +
      '<hr class="separador">' +
      '<div class="fila-sep"><span class="stat-nombre">Tu puntaje medio</span><b style="color:' + (parseFloat(d.rating) >= 7 ? 'var(--acento)' : parseFloat(d.rating) >= 6.3 ? 'var(--amarillo)' : 'var(--rojo)') + '">' + d.rating + '</b></div>' +
      '<div class="fila-sep" style="margin-top:6px"><span class="stat-nombre">Posición en la tabla</span><b>' + d.posicion + '° de ' + d.nClubes + '</b></div>' +
      '</div>' +
      (d.notas.length ? '<div class="tarjeta" style="margin-top:12px">' + d.notas.map(n => '<p class="mini" style="padding:3px 0">' + n + '</p>').join('') + '</div>' : '') +
      botonContinuar()
    );
    bindContinuar();
  }

  // ---- PARTIDO INTERACTIVO ----
  function rPartido(beat, sinAnim) {
    const prep = Engine.prepararPartido(beat);
    if (prep.resultado) return rPartidoResultado(beat);
    const p = Engine.G.p;
    const club = DATA.club(p.clubId);
    const rival = DATA.club(prep.rivalId);
    const hechos = prep.resueltos.length;
    const poner2 = html => poner(html, { anim: !sinAnim });
    const tagClase = beat.kind === 'final' ? 'oro' : (beat.kind === 'clasico' ? 'rojo' : (beat.kind === 'debut' ? 'amarillo' : ''));
    poner2(
      '<div class="matchup" style="--tinteL:' + hexA(club.c1 === '#FFFFFF' ? club.c2 : club.c1, 0.2) + ';--tinteR:' + hexA(rival.c1 === '#FFFFFF' ? rival.c2 : rival.c1, 0.2) + '">' +
      '<div class="mu-comp"><span class="tag ' + tagClase + '"><span>' + U.esc(prep.compNombre) + '</span></span></div>' +
      '<div class="mu-grid">' +
      '<div class="mu-lado">' + escudoHTML(club, 68) + '<span class="mu-nombre">' + club.n + '</span></div>' +
      '<div class="mu-vs">VS</div>' +
      '<div class="mu-lado">' + escudoHTML(rival, 68) + '<span class="mu-nombre">' + rival.n + '</span></div>' +
      '</div>' +
      '<p class="mu-ctx">' + prep.contexto + '</p>' +
      '</div>' +
      '<div class="tarjeta" style="margin-top:12px">' +
      '<div class="eyebrow" style="margin-bottom:10px">Tus momentos del partido</div>' +
      prep.momentos.map((m, i) =>
        '<div class="fila" style="padding:6px 0"><span class="momento-num ' + (i < hechos ? 'momento-hecho' : '') + '">' + (i < hechos ? '✓' : (i + 1)) + '</span><span class="mini">' + m.desc + '</span></div>'
      ).join('') +
      '</div>' +
      '<button class="btn foco" id="b-jugar" style="margin-top:14px">' + (hechos === 0 ? (beat.kind === 'debut' ? 'ENTRAR A LA CANCHA' : 'SALIR A LA CANCHA') : 'SIGUIENTE MOMENTO') + '</button>'
    );
    $('#b-jugar').onclick = async () => {
      $('#b-jugar').disabled = true;
      const i = prep.resueltos.length;
      const momento = prep.momentos[i];
      const dif = difMinijuego(beat.kind === 'final' ? 0.18 : (beat.kind === 'debut' ? -0.18 : 0.05));
      const res = await MG.play(momento.tipo, { dif, ctx: prep.compNombre, equipo: { c1: club.c1, c2: club.c2 } });
      Engine.registrarMomento(beat, res.score);
      if (prep.resueltos.length >= prep.momentos.length) {
        Engine.terminarPartido(beat);
        rPartidoResultado(beat);
      } else {
        rPartido(beat, true);
      }
    };
  }

  function difMinijuego(extra) {
    const p = Engine.G.p;
    let dif = 0.3 + DATA.liga(p.ligaId).nivel * 0.05 + (extra || 0);
    if (p.compras.includes('cabalaDorada')) dif -= 0.18;
    return U.clamp(dif, 0.1, 0.95);
  }

  function rPartidoResultado(beat) {
    const prep = beat.prep;
    const r = prep.resultado;
    const p = Engine.G.p;
    const club = DATA.club(p.clubId);
    const rival = DATA.club(prep.rivalId);
    hud();
    if (r.gano && beat.kind === 'final') confetti();
    const aporte = p.pos === 'ARQ'
      ? (r.misAtajadas ? r.misAtajadas + ' atajada' + (r.misAtajadas > 1 ? 's' : '') + ' clave' : null)
      : (r.misGoles ? r.misGoles + ' gol' + (r.misGoles > 1 ? 'es' : '') + ' tuyo' + (r.misGoles > 1 ? 's' : '') : null);
    poner(
      '<div class="scoreboard">' +
      escudoHTML(club, 34) + '<span class="sb-corto">' + club.corto + '</span>' +
      '<span class="sb-score">' + r.marcador.replace(/\s/g, '') + '</span>' +
      '<span class="sb-corto">' + rival.corto + '</span>' + escudoHTML(rival, 34) +
      '</div>' +
      '<div class="diario">' +
      '<div class="diario-cabecera"><span class="diario-nombre">La Voz del Potrero</span><span class="diario-fecha">' + Engine.G.anio + '</span></div>' +
      '<h2>' + U.esc(r.titular) + '</h2>' +
      '<div class="diario-baja">' + (aporte ? aporte + ' · ' : '') + 'Tu puntaje: ' + r.rating + '</div>' +
      '</div>' +
      '<div class="tarjeta" style="margin-top:12px">' + deltasHTML(r.cambios) + '</div>' +
      (beat.kind === 'clasico' ? '<button class="btn btn-ghost" id="b-prensa" style="margin-top:12px">🎤 ATENDER A LA PRENSA</button>' : '') +
      botonContinuar('IR AL VESTUARIO')
    );
    mostrarCartas(r.cartas);
    bindContinuar();
    const bp = $('#b-prensa');
    if (bp) bp.onclick = () => rEntrevistaInline(r.gano ? 'clasicoWin' : 'derrota', () => { rPartidoResultado(beat); });
  }

  // ---- EVENTO (narrativo, con riesgo oculto) ----
  function rEvento(beat) {
    if (!beat.evId) {
      if (beat.evForzado) {
        beat.evId = beat.evForzado;
      } else {
        const ev = Engine.elegirEvento(beat.dorada);
        if (!ev) { continuar(); return; }
        beat.evId = ev.id;
      }
      Engine.guardar();
    }
    const ev = (beat.dorada ? CONTENT.DORADAS : CONTENT.EVENTOS).find(e => e.id === beat.evId)
      || CONTENT.EVENTOS.find(e => e.id === beat.evId) || CONTENT.DORADAS.find(e => e.id === beat.evId);
    if (!ev || beat.resuelto) { continuar(); return; }
    const p = Engine.G.p;
    const d = typeof ev.d === 'function' ? ev.d(p) : ev.d;
    const oro = !!ev.dorada;
    poner(
      heroHTML(oro ? '' : 'mini') +
      (oro ? '<div class="sello oro" style="margin-bottom:8px">⭐ DECISIÓN DORADA · MUY RARA</div>' : '<div class="eyebrow" style="margin-bottom:6px">Algo pasa…</div>') +
      '<div class="tarjeta ' + (oro ? 'tarjeta-oro' : '') + '">' +
      '<div style="font-size:34px;line-height:1">' + ev.icon + '</div>' +
      '<h2 class="display" style="margin:8px 0 8px">' + U.esc(ev.t) + '</h2>' +
      '<p class="mini" style="color:' + (oro ? '#e8dcae' : 'var(--texto)') + '">' + d + '</p>' +
      '</div>' +
      '<div style="margin-top:12px" id="ops">' +
      ev.ops.map((op, i) => '<button class="opcion ' + (oro ? 'op-oro' : '') + '" data-i="' + i + '">' +
        '<span class="op-titulo" style="font-size:18px">' + op.t + '</span>' +
        (op.sub ? '<span class="op-sub">⚠ ' + op.sub + '</span>' : '') +
        '</button>').join('') +
      '</div>' +
      '<p class="mini dim centrado" style="margin-top:10px">Acá no hay chips: las consecuencias se descubren. 🎲</p>'
    );
    alElegir([...document.querySelectorAll('#ops .opcion')], b => {
      const op = ev.ops[+b.dataset.i];
      const r = Engine.resolverOpcion(ev, op);
      beat.resuelto = true; Engine.guardar(); hud();
      poner(
        heroHTML('mini') +
        '<div class="tarjeta ' + (oro ? 'tarjeta-oro' : '') + '">' +
        '<div class="sello ' + (r.malo ? 'rojo' : 'verde') + '" style="margin-bottom:10px">' + (r.malo ? 'SALIÓ MAL' : 'HECHO') + '</div>' +
        '<p>' + r.res + '</p>' + deltasHTML(r.cambios) + '</div>' +
        botonContinuar()
      );
      mostrarCartas(r.cartas);
      bindContinuar();
    });
  }

  // ---- ENTREVISTA ----
  function rEntrevista(beat) {
    if (beat.hecha) { continuar(); return; }
    rEntrevistaInline(beat.ctx || 'general', () => { beat.hecha = true; Engine.guardar(); continuar(); });
  }

  function rEntrevistaInline(ctx, despues) {
    const ent = Engine.elegirEntrevista(ctx) || Engine.elegirEntrevista('general');
    if (!ent) { despues(); return; }
    const p = Engine.G.p;
    const q = typeof ent.q === 'function' ? ent.q(p) : ent.q;
    let tiempo = 9;
    poner(
      '<div class="vivo">' +
      '<div class="vivo-barra"><span class="vivo-punto"></span> EN VIVO · ZONA MIXTA</div>' +
      '<div class="vivo-cuerpo">' +
      '<div class="timer-barra"><i id="timer-i"></i></div>' +
      '<p style="font-weight:700">' + q + '</p>' +
      '<p class="mini dim" style="margin-top:6px">Contestá antes de que se corte la nota…</p>' +
      '</div></div>' +
      '<div style="margin-top:12px" id="ops">' +
      ent.ops.map((op, i) => '<button class="opcion" data-i="' + i + '"><span class="op-titulo" style="font-size:17px">' + op.t + '</span></button>').join('') +
      '</div>'
    );
    const barraEl = $('#timer-i');
    clearInterval(entrevistaTimer);
    const t0 = performance.now();
    entrevistaTimer = setInterval(() => {
      const restante = 1 - (performance.now() - t0) / (tiempo * 1000);
      if (barraEl) barraEl.style.transform = 'scaleX(' + Math.max(0, restante) + ')';
      if (restante <= 0) {
        clearInterval(entrevistaTimer);
        const cambios = Engine.aplicarFx({ rel: { prensa: -6 } });
        Engine.guardar(); hud();
        poner('<div class="tarjeta"><div class="sello rojo" style="margin-bottom:10px">SIN DECLARACIONES</div><p>Te quedaste en blanco y seguiste de largo. El periodista quedó hablando solo. Mañana lo van a contar peor de lo que fue.</p>' + deltasHTML(cambios) + '</div>' + botonContinuar());
        $('#b-cont').onclick = despues;
      }
    }, 100);
    document.querySelectorAll('#ops .opcion').forEach(b => b.addEventListener('click', () => clearInterval(entrevistaTimer)));
    alElegir([...document.querySelectorAll('#ops .opcion')], b => {
      clearInterval(entrevistaTimer);
      const op = ent.ops[+b.dataset.i];
      const r = Engine.resolverOpcion(ent, op);
      hud();
      poner('<div class="tarjeta"><div class="eyebrow" style="margin-bottom:8px">Al día siguiente…</div><p>' + r.res + '</p>' + deltasHTML(r.cambios) + '</div>' + botonContinuar());
      mostrarCartas(r.cartas);
      $('#b-cont').onclick = despues;
    });
  }

  // ---- CONVOCATORIA ----
  function rConvocatoria(beat) {
    if (beat.hecha) { continuar(); return; }
    const p = Engine.G.p;
    const nac = DATA.nacion(p.nacion);
    poner(
      '<div class="eyebrow">📞 Llamada entrante…</div>' +
      '<h1 class="display" style="margin:10px 0 14px">' + nac.bandera + ' ¡A LA SELECCIÓN!</h1>' +
      '<div class="tarjeta">' +
      '<p>El teléfono vibra con un número desconocido. Atendés.</p>' +
      '<p style="margin-top:10px"><i>"Hola, ' + U.esc(p.apodo) + '. Te habla el cuerpo técnico de <b>' + nac.n + '</b>. Queremos que te sumes a ' + nac.apodo + '. ¿Estás?"</i></p>' +
      '<p style="margin-top:10px">Silencio. Se te pianta un lagrimón. Pensás en tu vieja, en el potrero, en todo.</p>' +
      '</div>' +
      '<button class="btn foco" id="b-si" style="margin-top:14px">"SÍ. OBVIO QUE SÍ."</button>'
    );
    $('#b-si').onclick = () => {
      Engine.convocar();
      beat.hecha = true; Engine.guardar(); hud();
      confetti();
      rEntrevistaInline('seleccion', continuar);
    };
  }

  // ---- TORNEO INTERNACIONAL ----
  function rTorneo(beat) {
    const t = Engine.torneoInit(beat);
    const p = Engine.G.p;
    const comp = DATA.comp(beat.comp);
    if (t.eliminado || t.campeon) return rTorneoFinal(beat);
    const ronda = t.rondas[t.rondaIdx];
    const esFinal = t.rondaIdx === t.rondas.length - 1;
    poner(
      '<div class="matchup" style="--tinteL:rgba(126,200,227,0.16);--tinteR:rgba(255,95,87,0.13)">' +
      '<div class="mu-comp"><span class="tag ' + (esFinal ? 'oro' : 'celeste') + '"><span>' + comp.n + ' ' + Engine.G.anio + ' · ' + ronda.nombre + '</span></span></div>' +
      '<div class="mu-grid">' +
      '<div class="mu-lado"><span class="mu-flag">' + t.nacion.bandera + '</span><span class="mu-nombre">' + t.nacion.n + '</span></div>' +
      '<div class="mu-vs">VS</div>' +
      '<div class="mu-lado"><span class="mu-flag">' + ronda.rival.bandera + '</span><span class="mu-nombre">' + ronda.rival.n + '</span></div>' +
      '</div>' +
      '<p class="mu-ctx">' + (esFinal ? 'Una final con tu selección. Lo que soñaste toda la vida.' : (t.rondaIdx === 0 ? t.grupos : 'Ganás o te volvés. Así de simple.')) + '</p>' +
      '</div>' +
      '<button class="btn foco" id="b-jugar" style="margin-top:14px">JUGAR ' + ronda.nombre.toUpperCase() + '</button>'
    );
    $('#b-jugar').onclick = async () => {
      $('#b-jugar').disabled = true;
      let tipo;
      if (p.pos === 'ARQ') tipo = 'atajada';
      else if (esFinal) tipo = 'penales';
      else tipo = U.pick({ DEL: ['penal', 'manoAMano', 'cabezazo'], EXT: ['tiroLibre', 'manoAMano'], MED: ['tiroLibre', 'penal'], DEF: ['cabezazo', 'penal'] }[p.pos]);
      const COLORES_NAC = { ARG: ['#9CCDEB', '#FFFFFF'], BRA: ['#FFD34D', '#009C3B'], URU: ['#7EC8E3', '#111'], COL: ['#FFD34D', '#003087'], CHI: ['#C8102E', '#00297b'], PAR: ['#C8102E', '#FFF'], ECU: ['#FFD34D', '#003087'], PER: ['#FFF', '#C8102E'], BOL: ['#0B6E4F', '#C8102E'], VEN: ['#7B0000', '#FFF'], MEX: ['#0B6E4F', '#FFF'], USA: ['#FFF', '#002868'] };
      const cn = COLORES_NAC[p.nacion] || ['#3BE477', '#0b3f23'];
      const res = await MG.play(tipo, { dif: difMinijuego(0.15 + t.rondaIdx * 0.05), ctx: ronda.nombre + ' · vs ' + ronda.rival.n, gold: esFinal, equipo: { c1: cn[0], c2: cn[1] } });
      const r = Engine.torneoRonda(beat, res.score);
      hud();
      if (r.campeon) confetti(true);
      poner(
        '<div class="tarjeta ' + (r.campeon ? 'tarjeta-oro' : '') + '">' +
        '<div class="sello ' + (r.gano ? 'verde' : 'rojo') + '" style="margin-bottom:10px">' + (r.gano ? 'VICTORIA ' + r.marcador : 'ELIMINADOS ' + r.marcador) + '</div>' +
        '<p>' + r.texto + '</p>' +
        '</div>' +
        botonContinuar(r.terminado ? 'VER EL BALANCE' : 'SIGUIENTE RONDA')
      );
      mostrarCartas(r.cartas);
      $('#b-cont').onclick = () => rTorneo(beat);
    };
  }

  function rTorneoFinal(beat) {
    const t = beat.torneo;
    const comp = DATA.comp(beat.comp);
    if (t.campeon) {
      poner(
        '<div class="diario">' +
        '<div class="diario-cabecera"><span class="diario-nombre">La Voz del Potrero</span><span class="diario-fecha">' + Engine.G.anio + '</span></div>' +
        '<h2>¡' + t.nacion.n.toUpperCase() + ' CAMPEÓN ' + (beat.comp === 'mundial' ? 'DEL MUNDO' : 'DE AMÉRICA') + '!</h2>' +
        '<div class="diario-baja">Y vos estuviste ahí, con la ' + Engine.G.p.dorsal + ' en la espalda. Para siempre.</div>' +
        '</div>' + botonContinuar('VOLVER AL CLUB')
      );
    } else {
      poner(
        '<div class="tarjeta"><div class="sello rojo" style="margin-bottom:10px">FIN DEL SUEÑO</div>' +
        '<p>El chárter de vuelta fue en silencio. Duele hoy, pero jugar ' + comp.n + ' con tu selección ya es parte de tu historia.</p></div>' +
        botonContinuar('VOLVER AL CLUB')
      );
    }
    bindContinuar();
  }

  // ---- PREMIOS / GALA ----
  function rPremios(beat) {
    const pc = Engine.calcularPremios();
    const p = Engine.G.p;
    hud();
    if (beat.galaJugada || !pc.finalista) {
      poner(
        heroHTML('mini') +
        '<div class="eyebrow" style="margin-bottom:4px">Fin de año futbolero</div>' +
        '<h2 class="display" style="margin-bottom:12px">PREMIOS DE LA TEMPORADA</h2>' +
        (pc.premios.length
          ? pc.premios.map(pr => '<div class="tarjeta" style="margin-top:10px"><p>' + pr.txt + '</p></div>').join('')
          : '<div class="tarjeta"><p class="dim">Temporada sin premios individuales. Los años grandes se construyen con años normales.</p></div>') +
        (!pc.finalista && p.fama >= 40 ? '<div class="tarjeta" style="margin-top:10px"><p class="mini dim">🥇 El Balón de Oro fue para <b>' + pc.ganadorBDO.n + '</b> ' + pc.ganadorBDO.pais + '. Tu nombre todavía no entró en esa conversación… todavía.</p></div>' : '') +
        botonContinuar('MERCADO DE PASES')
      );
      if (pc.premios.length) confetti();
      mostrarCartas(Engine.checkCartas());
      bindContinuar();
      return;
    }
    poner(
      '<div class="sello oro" style="margin-bottom:10px">🥇 NOMINACIÓN HISTÓRICA</div>' +
      '<h1 class="display" style="margin:0 0 12px">GALA DEL<br>BALÓN DE ORO</h1>' +
      '<div class="tarjeta tarjeta-oro">' +
      '<p>Estás entre los <b>3 finalistas</b> al mejor jugador del planeta, junto a <b>' + pc.rivalesBDO[0].n + '</b> ' + pc.rivalesBDO[0].pais + ' y <b>' + pc.rivalesBDO[1].n + '</b> ' + pc.rivalesBDO[1].pais + '.</p>' +
      '<p style="margin-top:10px" class="mini">Antes de la votación final, la gala repasa los mejores momentos del año. <b>Revivilos a la altura</b>: cada jurado indeciso te está mirando.</p>' +
      '</div>' +
      '<button class="btn btn-oro foco" id="b-gala" style="margin-top:14px">ENTRAR A LA GALA</button>'
    );
    $('#b-gala').onclick = async () => {
      $('#b-gala').disabled = true;
      const juegos = p.pos === 'ARQ' ? ['atajada', 'atajada', 'atajada'] : ['penal', 'tiroLibre', 'manoAMano'];
      let suma = 0;
      const clubGala = DATA.club(p.clubId);
      for (let i = 0; i < juegos.length; i++) {
        const res = await MG.play(juegos[i], { dif: 0.75, gold: true, ctx: 'Momento de gala ' + (i + 1) + ' de 3', equipo: { c1: clubGala.c1, c2: clubGala.c2 } });
        suma += res.score;
      }
      const media = suma / juegos.length;
      const r = Engine.resolverGala(media);
      beat.galaJugada = true; Engine.guardar(); hud();
      if (r.gano) confetti(true);
      poner(
        (r.gano
          ? '<div class="diario"><div class="diario-cabecera"><span class="diario-nombre">La Voz del Potrero</span><span class="diario-fecha">' + Engine.G.anio + '</span></div>' +
            '<h2>¡BALÓN DE ORO PARA ' + U.esc(p.apodo).toUpperCase() + '!</h2>' +
            '<div class="diario-baja">' + U.num(r.misVotos) + ' votos contra ' + U.num(r.votosRival) + ' de ' + r.rival.n + '. El mejor del mundo salió del potrero.</div></div>'
          : '<div class="tarjeta tarjeta-oro"><div class="sello" style="margin-bottom:10px">SEGUNDO LUGAR</div>' +
            '<p>El Balón de Oro fue para <b>' + r.rival.n + '</b> por ' + U.num(r.votosRival) + ' votos contra tus ' + U.num(r.misVotos) + '. Aplaudiste con bronca contenida. El año que viene es tuyo.</p></div>') +
        botonContinuar('MERCADO DE PASES')
      );
      mostrarCartas(r.cartas);
      bindContinuar();
    };
  }

  // ---- MERCADO ----
  function rMercado(beat) {
    if (beat.resuelto) { continuar(); return; }
    const p = Engine.G.p;
    const of = Engine.generarOfertas();
    const expira = p.contrato.anios <= 1;
    const hayAlgo = of.ofertas.length || (of.renovacion && expira) || of.prestamo;

    function cerrarMercado() { beat.resuelto = true; Engine.guardar(); continuar(); }

    if (of.enPrestamo) {
      poner(
        heroHTML('mini') +
        '<div class="eyebrow" style="margin-bottom:4px">Mercado de pases</div>' +
        '<h2 class="display" style="margin-bottom:12px">ESTÁS A PRÉSTAMO</h2>' +
        '<div class="tarjeta"><p class="dim">Tu pase pertenece a ' + DATA.club(p.prestamo.padreId).n + '. Este año no se negocia: se juega. Volvé con rodaje y hacete un lugar.</p></div>' +
        botonContinuar()
      );
      $('#b-cont').onclick = cerrarMercado;
      return;
    }

    if (!hayAlgo) {
      poner(
        heroHTML('mini') +
        '<div class="eyebrow" style="margin-bottom:4px">Mercado de pases</div>' +
        '<h2 class="display" style="margin-bottom:12px">TELÉFONO EN SILENCIO</h2>' +
        '<div class="tarjeta"><p class="dim">Ningún club preguntó por vos este año. Tu representante dice que "hay que hacer una gran temporada". Fácil decirlo desde la oficina.</p></div>' +
        botonContinuar()
      );
      $('#b-cont').onclick = cerrarMercado;
      return;
    }

    const chipRol = o => '<span class="fx-chip' + (o.rolProy === 'reserva' ? ' malo' : '') + '">Serías: ' + Engine.rolNombre(o.rolProy || 'titular') + '</span>';

    poner(
      heroHTML('mini') +
      '<div class="eyebrow" style="margin-bottom:4px">Mercado de pases · ' + Engine.G.anio + '</div>' +
      '<h2 class="display" style="margin-bottom:4px">SUENA EL TELÉFONO</h2>' +
      (of.noTeRenuevan ? '<p class="mini" style="color:var(--rojo);font-weight:800;margin-bottom:10px">🧊 EL CLUB NO TE OFRECE RENOVACIÓN. ASÍ DE FRÍO ES ESTE NEGOCIO.</p>'
        : expira ? '<p class="mini" style="color:var(--rojo);font-weight:800;margin-bottom:10px">⚠ TU CONTRATO VENCE: TENÉS QUE DECIDIR TU FUTURO.</p>'
        : '<p class="mini dim" style="margin-bottom:10px">Tenés contrato vigente. Podés escuchar ofertas o quedarte.</p>') +
      '<div id="ofertas">' +
      of.ofertas.map((o, i) => {
        const c = DATA.club(o.clubId);
        const l = DATA.liga(o.ligaId);
        return '<div class="tarjeta" style="margin-top:10px">' +
          '<div class="fila">' + escudoHTML(c, 44) +
          '<div style="flex:1;min-width:0"><b>' + c.n + '</b><div class="mini dim">' + l.bandera + ' ' + l.n + '</div></div>' +
          '<div style="text-align:right"><div style="font-weight:800;color:var(--amarillo)">' + U.money(o.sueldo) + '</div><div class="mini dim">por año · ' + o.anios + ' años</div></div></div>' +
          '<div style="margin-top:8px">' + chipRol(o) + '</div>' +
          '<p class="mini dim" style="margin-top:8px">' + o.nota + '</p>' +
          '<button class="btn btn-mini" data-of="' + i + '" style="margin-top:10px">FICHAR</button>' +
          '</div>';
      }).join('') +
      (of.prestamo ? (function () {
        const c = DATA.club(of.prestamo.clubId);
        const l = DATA.liga(of.prestamo.ligaId);
        return '<div class="tarjeta" style="margin-top:10px;border-color:rgba(255,211,77,0.35)">' +
          '<div class="fila">' + escudoHTML(c, 44) +
          '<div style="flex:1;min-width:0"><b>Préstamo a ' + c.n + '</b><div class="mini dim">' + l.bandera + ' ' + l.n + ' · 1 temporada</div></div></div>' +
          '<div style="margin-top:8px"><span class="fx-chip">Serías: TITULAR</span><span class="fx-chip" style="margin-left:6px">+Minutos = +Desarrollo</span></div>' +
          '<p class="mini dim" style="margin-top:8px">' + of.prestamo.nota + '</p>' +
          '<button class="btn btn-mini" id="b-prestamo" style="margin-top:10px;background:var(--amarillo);color:#241a05">IR A PRÉSTAMO</button>' +
          '</div>';
      })() : '') +
      (of.renovacion && expira ? '<div class="tarjeta" style="margin-top:10px">' +
        '<div class="fila">' + escudoHTML(DATA.club(p.clubId), 44) +
        '<div style="flex:1"><b>Renovar con ' + DATA.club(p.clubId).n + '</b><div class="mini dim">El club quiere que te quedes</div></div>' +
        '<div style="text-align:right"><div style="font-weight:800;color:var(--amarillo)">' + U.money(of.renovacion.sueldo) + '</div><div class="mini dim">por año · ' + of.renovacion.anios + ' años</div></div></div>' +
        '<button class="btn btn-mini btn-ghost" id="b-renovar" style="margin-top:10px">RENOVAR</button></div>' : '') +
      '</div>' +
      (!expira ? '<button class="btn btn-ghost" id="b-quedarse" style="margin-top:12px">QUEDARME COMO ESTOY</button>' : '')
    );

    const bpr = $('#b-prestamo');
    if (bpr) bpr.onclick = () => {
      Engine.aceptarOferta(of.prestamo);
      const c = DATA.club(of.prestamo.clubId);
      hud();
      toast('A préstamo en ' + c.n + ' por una temporada 🔄');
      cerrarMercado();
    };

    document.querySelectorAll('[data-of]').forEach(b => b.onclick = () => {
      const o = of.ofertas[+b.dataset.of];
      const esRival = DATA.club(p.clubId).rival === o.clubId;
      if (esRival && !b.dataset.conf) {
        b.dataset.conf = '1';
        b.textContent = '¿SEGURO? LA HINCHADA NO PERDONA';
        b.classList.add('btn-peligro');
        return;
      }
      const cartas = Engine.aceptarOferta(o);
      const c = DATA.club(o.clubId);
      hud();
      poner(
        '<div class="diario"><div class="diario-cabecera"><span class="diario-nombre">La Voz del Potrero</span><span class="diario-fecha">MERCADO</span></div>' +
        '<h2>' + U.esc(p.apodo).toUpperCase() + ' ES NUEVO JUGADOR DE ' + c.n.toUpperCase() + '</h2>' +
        '<div class="diario-baja">' + (esRival ? 'La traición del año: cruzó la vereda. Pasacalles y bronca en su ex club.' : 'Se despidió con una carta abierta: "Gracias por tanto".') + '</div></div>' +
        '<div class="tarjeta" style="margin-top:12px"><p class="mini dim">Club nuevo, vestuario nuevo: tu <b>química</b> arranca de abajo y tus <b>conexiones</b> se reinician. A ganarse el lugar de vuelta.</p></div>' +
        botonContinuar()
      );
      mostrarCartas(cartas);
      $('#b-cont').onclick = cerrarMercado;
    });
    const br = $('#b-renovar');
    if (br) br.onclick = () => {
      Engine.aceptarOferta(Object.assign({ renovacion: true }, of.renovacion));
      hud();
      toast('Renovaste con ' + DATA.club(p.clubId).n + ' 🖊️');
      cerrarMercado();
    };
    const bq = $('#b-quedarse');
    if (bq) bq.onclick = cerrarMercado;
  }

  // ---- FIN DE TEMPORADA: LA CRÓNICA ----
  function rFinTemporada() {
    const cierre = Engine.cerrarTemporada();
    const p = Engine.G.p;
    const r = cierre.resumen;
    const cr = cierre.cronica;
    hud();
    poner(
      '<div class="diario">' +
      '<div class="diario-cabecera"><span class="diario-nombre">La Voz del Potrero</span><span class="diario-fecha">DIC ' + r.anio + ' · TEMPORADA ' + (p.temporadaN - 1) + '</span></div>' +
      '<h2>' + cr.titular + '</h2>' +
      '<div class="diario-baja">«' + U.esc(p.apodo) + '» cerró su temporada con ' + DATA.club(r.clubId).n + '. Todo esto, algún día, va a ser una crónica.</div>' +
      '<div class="diario-bullets">' + cr.bullets.map(b => '<p>' + b + '</p>').join('') + '</div>' +
      '<p class="diario-mision">' + cr.fase.icon + ' ' + cr.fase.d + '</p>' +
      '</div>' +
      '<div class="tarjeta" style="margin-top:12px">' +
      '<div class="eyebrow" style="margin-bottom:8px">La plata del año</div>' +
      cierre.lineas.map(l => '<div class="fila-sep mini" style="padding:3px 0"><span class="dim">' + l.n + '</span><span style="font-weight:800;color:' + (l.v >= 0 ? 'var(--acento)' : 'var(--rojo)') + '">' + U.money(l.v) + '</span></div>').join('') +
      '<hr class="separador"><div class="fila-sep"><b>Balance</b><b style="color:' + (cierre.ingreso >= 0 ? 'var(--acento)' : 'var(--rojo)') + '">' + U.money(cierre.ingreso) + '</b></div>' +
      '</div>' +
      (cierre.crecimiento.length ? '<div class="tarjeta" style="margin-top:12px"><div class="eyebrow" style="margin-bottom:8px">Tu evolución natural</div><div class="cambios">' +
        (function () {
          const suma = {};
          cierre.crecimiento.forEach(c => { suma[c.k] = (suma[c.k] || 0) + c.delta; });
          return Object.keys(suma).filter(k => suma[k] !== 0).map(k =>
            '<span class="delta ' + (suma[k] > 0 ? 'sube' : 'baja') + '">' + U.signo(suma[k]) + ' ' + Engine.nombreAttr(k) + '</span>').join('');
        })() + '</div></div>' : '') +
      (cierre.retiroForzoso
        ? '<button class="btn" id="b-retiro" style="margin-top:14px">COLGAR LOS BOTINES</button>'
        : botonContinuar('▶ TEMPORADA ' + Engine.G.anio) + (cierre.retiroDisponible ? '<button class="btn btn-ghost" id="b-retiro">🌅 RETIRARME (' + p.edad + ' AÑOS)</button>' : ''))
    );
    mostrarCartas(cierre.cartas);
    const bc = $('#b-cont');
    if (bc) bc.onclick = () => { Engine.siguienteTemporada(); hud(); renderBeat(); };
    const brt = $('#b-retiro');
    if (brt) brt.onclick = () => {
      if (!brt.dataset.conf && !cierre.retiroForzoso) { brt.dataset.conf = '1'; brt.textContent = '¿SEGURO? NO HAY VUELTA ATRÁS'; return; }
      const final = Engine.retirarse();
      pantallaRetiro(final);
    };
  }

  // ---- RETIRO / LEYENDA ----
  function pantallaRetiro(final) {
    const p = Engine.G.p;
    hud();
    $('#hud').classList.add('oculto'); $('#tabs').classList.add('oculto');
    confetti(final.pts >= 1450);
    const esArq = p.pos === 'ARQ';
    const d = Engine.duelo();
    poner(
      '<div class="centrado" style="padding-top:20px">' +
      '<div style="font-size:52px">' + final.nivel.icon + '</div>' +
      '<div class="eyebrow oro" style="margin-top:8px">Tu lugar en la historia</div>' +
      '<h1 class="display" style="margin:6px 0">' + final.nivel.n + '</h1>' +
      '<p class="mini dim" style="max-width:34ch;margin:0 auto">' + final.nivel.d + '</p>' +
      '<div class="display-num" style="font-size:48px;margin-top:14px;color:var(--oro-1)">' + U.num(final.pts) + '</div>' +
      '<div class="mini dim">PUNTOS DE LEYENDA</div>' +
      '</div>' +
      '<div class="tarjeta" style="margin-top:16px">' +
      '<div class="eyebrow" style="margin-bottom:8px">' + U.esc(p.nombre) + ' «' + U.esc(p.apodo) + '»</div>' +
      '<div class="chips chips-3" style="margin-top:0">' +
      '<div class="chip"><div class="ch-v">' + p.stats.pj + '</div><div class="ch-l">Partidos</div></div>' +
      (esArq
        ? '<div class="chip"><div class="ch-v amarillo">' + p.stats.atajadas + '</div><div class="ch-l">Atajadas</div></div><div class="chip"><div class="ch-v amarillo">' + p.stats.vallas + '</div><div class="ch-l">Vallas</div></div>'
        : '<div class="chip"><div class="ch-v amarillo">' + p.stats.goles + '</div><div class="ch-l">Goles</div></div><div class="chip"><div class="ch-v amarillo">' + p.stats.asist + '</div><div class="ch-l">Asist.</div></div>') +
      '</div>' +
      '<hr class="separador">' +
      '<div class="fila-sep mini"><span class="dim">Títulos ganados</span><b>' + p.palmares.length + '</b></div>' +
      '<div class="fila-sep mini" style="margin-top:4px"><span class="dim">Premios individuales</span><b>' + p.premios.length + '</b></div>' +
      '<div class="fila-sep mini" style="margin-top:4px"><span class="dim">Cartas coleccionadas</span><b>' + p.cartas.length + ' / ' + CONTENT.CARTAS.length + '</b></div>' +
      '<div class="fila-sep mini" style="margin-top:4px"><span class="dim">Duelo vs ' + U.esc(Engine.G.rival.apellido) + '</span><b style="color:' + (d.gano ? 'var(--acento)' : 'var(--rojo)') + '">' + d.mio + '-' + d.suyo + (d.gano ? ' · GANASTE' : ' · TE GANÓ') + '</b></div>' +
      '<div class="fila-sep mini" style="margin-top:4px"><span class="dim">Ganado en la carrera</span><b>' + U.money(p.ganado || 0) + '</b></div>' +
      '</div>' +
      (p.palmares.length ? '<div class="tarjeta" style="margin-top:12px"><div class="eyebrow" style="margin-bottom:8px">Vitrina</div>' +
        agruparPalmares(p.palmares) + '</div>' : '') +
      '<button class="btn" id="b-nueva" style="margin-top:16px">NUEVA CARRERA</button>' +
      '<button class="btn btn-ghost" id="b-ranking">MIS LEYENDAS</button>',
      true
    );
    $('#b-nueva').onclick = () => { Engine.borrar(); pantallaTitulo(); };
    $('#b-ranking').onclick = () => { Engine.borrar(); pantallaRanking(); };
  }

  function agruparPalmares(palmares) {
    const cuenta = {};
    palmares.forEach(t => { cuenta[t.comp] = (cuenta[t.comp] || 0) + 1; });
    return Object.keys(cuenta).map(c =>
      '<div class="fila-sep mini" style="padding:3px 0"><span>🏆 ' + DATA.comp(c).n + '</span><b>×' + cuenta[c] + '</b></div>'
    ).join('');
  }

  // ================= TABS =================

  function renderTab(tab) {
    marcarTab(tab);
    if (tab === 'carrera') return renderBeat();
    if (tab === 'perfil') return tabPerfil();
    if (tab === 'palmares') return tabPalmares();
    if (tab === 'tienda') return tabTienda();
    if (tab === 'cartas') return tabCartas();
  }

  function futCardHTML(p) {
    const ovr = Engine.overall(p);
    const nac = DATA.nacion(p.nacion);
    const club = DATA.club(p.clubId);
    const tier = ovr >= 87 ? 'especial' : ovr >= 80 ? 'oro' : ovr >= 70 ? 'plata' : 'bronce';
    const glow = { especial: 'rgba(59,228,119,0.2)', oro: 'rgba(246,220,125,0.16)', plata: 'rgba(200,210,220,0.12)', bronce: 'rgba(160,110,60,0.14)' }[tier];
    const esArq = p.pos === 'ARQ';
    const AB = { rit: 'VEL', tir: esArq ? 'SAQ' : 'DEF', pas: 'VIS', reg: 'GAM', def: esArq ? 'REF' : 'DFS', fis: 'POT' };
    return '<div class="futcard-zona" style="--fut-glow:' + glow + '">' +
      '<div class="futcard ' + tier + '">' +
      '<div class="fc-top">' +
      '<div><div class="fc-ovr">' + ovr + '</div><div class="fc-pos">' + p.pos + '</div></div>' +
      '<div class="fc-insignias"><span class="fc-bandera">' + (nac ? nac.bandera : '🌍') + '</span>' + escudoHTML(club, 30) + '</div>' +
      '</div>' +
      '<div class="fc-avatar">' + avatarSVG(p.look, 108) + '</div>' +
      '<div class="fc-nombre">' + U.esc(p.apodo) + '</div>' +
      '<div class="fc-attrs">' +
      ['rit', 'tir', 'pas', 'reg', 'def', 'fis'].map(k => '<div><span>' + AB[k] + '</span>' + p.attr[k] + '</div>').join('') +
      '</div>' +
      '</div></div>';
  }

  function tabPerfil() {
    const p = Engine.G.p;
    const club = DATA.club(p.clubId);
    const nac = DATA.nacion(p.nacion);
    const rival = Engine.G.rival;
    const d = Engine.duelo();
    poner(
      futCardHTML(p) +
      heroHTML('full') +
      '<div class="tarjeta">' +
      '<div class="fila">' +
      '<div style="flex:1;min-width:0">' +
      '<b>' + U.esc(p.nombre) + '</b>' +
      '<div class="mini dim">' + DATA.POSICIONES[p.pos].n + ' · ' + (nac ? nac.bandera + ' ' + nac.n : '') + ' · ' + p.pie + '</div>' +
      '<div class="mini dim">' + (p.capitan ? 'Ⓒ Capitán · ' : '') + (p.seleccionado ? '🌍 Seleccionado · ' : '') + 'Contrato: ' + Math.max(0, p.contrato.anios) + ' año(s) · ' + U.money(p.contrato.sueldo) + '/año</div>' +
      '</div></div></div>' +

      (Engine.informeCantera(p) ? '<div class="tarjeta" style="margin-top:12px"><div class="eyebrow" style="margin-bottom:6px">🔭 Lo que dicen los que saben</div><p class="mini dim">' + Engine.informeCantera(p) + '</p></div>' : '') +

      '<div class="tarjeta" style="margin-top:12px"><div class="eyebrow rojo" style="margin-bottom:10px">⚔ El duelo de tu carrera</div>' +
      '<div class="vs">' +
      '<div class="vs-equipo"><span class="display-num" style="font-size:34px;color:' + (d.gano ? 'var(--acento)' : 'var(--texto)') + '">' + d.mio + '</span>' + U.esc(p.apodo) + '</div>' +
      '<div class="vs-x">' + d.etiqueta + '</div>' +
      '<div class="vs-equipo"><span class="display-num" style="font-size:34px;color:' + (!d.gano ? 'var(--rojo)' : 'var(--texto)') + '">' + d.suyo + '</span>' + U.esc(rival.nombre) + '</div>' +
      '</div>' +
      '<p class="mini dim centrado" style="margin-top:10px">' + U.esc(rival.nombre) + ' juega hoy en ' + DATA.club(rival.clubId).n + '. ' + Engine.rivalEstado() + '</p>' +
      '</div>' +

      '<div class="tarjeta" style="margin-top:12px"><div class="eyebrow" style="margin-bottom:10px">Estado</div>' +
      barra('Forma', p.forma, 100, p.forma >= 60 ? 'b-verde' : (p.forma < 40 ? 'b-rojo' : 'b-amarillo')) +
      barra('Moral', p.moral, 100, p.moral >= 60 ? 'b-verde' : (p.moral < 40 ? 'b-rojo' : 'b-amarillo')) +
      barra('Química de equipo', p.quimica, 100) +
      barra('Fama', p.fama, 100, 'b-oro') +
      (p.lesion > 0 ? '<p class="mini" style="color:var(--rojo);font-weight:700">🩹 Lesionado: ~' + p.lesion + ' semanas</p>' : '') +
      '</div>' +

      '<div class="tarjeta" style="margin-top:12px"><div class="eyebrow" style="margin-bottom:10px">Relaciones</div>' +
      [['dt', 'El DT'], ['vestuario', 'Vestuario'], ['hinchada', 'Hinchada'], ['prensa', 'Prensa'], ['familia', 'Familia']].map(x =>
        barra(x[1], (p.rel[x[0]] + 100) / 2, 100, p.rel[x[0]] >= 20 ? 'b-verde' : (p.rel[x[0]] <= -20 ? 'b-rojo' : 'b-amarillo'))
      ).join('') +
      '</div>' +

      '<div class="tarjeta" style="margin-top:12px"><div class="eyebrow" style="margin-bottom:10px">Conexiones</div>' +
      p.conexiones.map(c =>
        '<div class="fila-sep" style="padding:4px 0"><span class="mini">🤝 <b>' + c.nombre + '</b> <span class="dim">(' + DATA.POSICIONES[c.pos].n + ')</span></span>' +
        '<span class="mini" style="color:var(--acento);font-weight:800">' + '●'.repeat(c.nivel) + '○'.repeat(5 - c.nivel) + '</span></div>'
      ).join('') +
      '</div>'
    );
  }

  function tabPalmares() {
    const p = Engine.G.p;
    const G = Engine.G;
    poner(
      '<h2 class="display" style="margin-bottom:12px">PALMARÉS</h2>' +
      '<div class="tarjeta">' +
      '<div class="eyebrow" style="margin-bottom:8px">Vitrina de títulos</div>' +
      (p.palmares.length ? agruparPalmares(p.palmares) : '<p class="mini dim">Vitrina vacía… por ahora. Las copas se ganan en mayo y en noviembre.</p>') +
      '</div>' +
      '<div class="tarjeta" style="margin-top:12px">' +
      '<div class="eyebrow" style="margin-bottom:8px">Premios individuales</div>' +
      (p.premios.length ? p.premios.map(pr => '<div class="fila-sep mini" style="padding:3px 0"><span>🎖️ ' + DATA.comp(pr.comp).n + '</span><span class="dim">' + pr.anio + '</span></div>').join('') : '<p class="mini dim">Todavía nada. Seguí rompiendo redes.</p>') +
      '</div>' +
      '<div class="tarjeta" style="margin-top:12px">' +
      '<div class="eyebrow" style="margin-bottom:8px">Temporada por temporada</div>' +
      (G.historia.length ?
        '<div class="tabla-scroll"><table class="tabla"><thead><tr><th>Año</th><th>Club</th><th>PJ</th><th>' + (p.pos === 'ARQ' ? 'Vallas' : 'Goles') + '</th><th>Nota</th><th>Pos</th></tr></thead><tbody>' +
        G.historia.map(h => '<tr><td>' + h.anio + '</td><td>' + DATA.club(h.clubId).corto + '</td><td>' + h.pj + '</td><td>' + (p.pos === 'ARQ' ? h.vallas : h.goles) + '</td><td>' + (h.rating || '—') + '</td><td>' + (h.posicion || '—') + '°</td></tr>').join('') +
        '</tbody></table></div>'
        : '<p class="mini dim">Tu primera temporada está en marcha.</p>') +
      '</div>' +
      '<div class="tarjeta" style="margin-top:12px">' +
      '<div class="eyebrow" style="margin-bottom:8px">Copas de tu liga actual</div>' +
      DATA.liga(p.ligaId).copas.map(c => '<div class="fila-sep mini" style="padding:3px 0"><span>' + DATA.comp(c).n + '</span>' +
        (p.palmares.some(t => t.comp === c) ? '<span style="color:var(--oro-1)">🏆 GANADA</span>' : '<span class="dim">pendiente</span>') + '</div>').join('') +
      '</div>'
    );
  }

  let catTienda = 'rendimiento';
  function tabTienda(sinAnim) {
    const p = Engine.G.p;
    const items = Engine.tiendaDisponible();
    const hayDoradas = items.some(i => i.cat === 'dorada');
    const cats = [['rendimiento', 'Rendimiento'], ['estilo', 'Estilo de vida'], ['inversion', 'Inversiones']];
    if (hayDoradas || CONTENT.TIENDA.some(i => i.cat === 'dorada' && p.compras.includes(i.id))) cats.push(['dorada', '✨ Doradas']);
    poner(
      '<div class="fila-sep"><h2 class="display">TIENDA</h2><span class="pill pill-plata">' + U.money(p.dinero) + '</span></div>' +
      '<div class="seg" style="margin-top:10px">' +
      cats.map(c => '<button data-cat="' + c[0] + '" class="' + (catTienda === c[0] ? 'activo' : '') + (c[0] === 'dorada' ? ' seg-oro' : '') + '">' + c[1] + '</button>').join('') +
      '</div>' +
      '<div id="items">' +
      renderItemsTienda(items.filter(i => i.cat === catTienda), p) +
      '</div>',
      { anim: !sinAnim }
    );
    document.querySelectorAll('.seg button').forEach(b => b.onclick = () => { catTienda = b.dataset.cat; tabTienda(true); });
    bindTienda();
  }

  function renderItemsTienda(items, p) {
    const comprados = CONTENT.TIENDA.filter(i => i.cat === catTienda && p.compras.includes(i.id) && i.unico);
    let html = items.map(i =>
      '<div class="tienda-item ' + (i.cat === 'dorada' ? 'dorado' : '') + '">' +
      '<div class="ti-icono">' + i.icon + '</div>' +
      '<div class="ti-info"><div class="ti-nombre">' + i.n + '</div><div class="ti-d">' + i.d + '</div>' +
      '<div class="ti-precio">' + U.money(i.precio) + (i.porTemporada ? ' + ' + U.money(i.porTemporada) + '/temporada' : '') + '</div></div>' +
      '<button class="btn btn-mini ' + (i.cat === 'dorada' ? 'btn-oro' : '') + '" data-item="' + i.id + '" ' + (p.dinero < i.precio ? 'disabled' : '') + '>COMPRAR</button>' +
      '</div>'
    ).join('');
    if (comprados.length) html += '<div class="eyebrow" style="margin:14px 0 8px">Ya es tuyo</div>' + comprados.map(i =>
      '<div class="tienda-item comprado ' + (i.cat === 'dorada' ? 'dorado' : '') + '"><div class="ti-icono">' + i.icon + '</div>' +
      '<div class="ti-info"><div class="ti-nombre">' + i.n + '</div><div class="ti-d">' + i.d + '</div></div><span class="sello verde">ACTIVO</span></div>'
    ).join('');
    if (!items.length && !comprados.length) html = '<div class="tarjeta"><p class="mini dim">' + (catTienda === 'dorada' ? 'Los objetos dorados aparecen muy de vez en cuando. Cuando aparezca uno, no lo dudes.' : 'Nada disponible por acá.') + '</p></div>';
    return html;
  }

  function bindTienda() {
    document.querySelectorAll('[data-item]').forEach(b => b.onclick = () => {
      const r = Engine.comprar(b.dataset.item);
      if (!r.ok) { toast(r.msg); return; }
      const item = CONTENT.TIENDA.find(i => i.id === b.dataset.item);
      toast('Compraste: ' + item.n + ' ' + item.icon, item.cat === 'dorada');
      U.vibrate(20);
      hud();
      mostrarCartas(r.cartas);
      tabTienda(true);
    });
  }

  function tabCartas() {
    const p = Engine.G.p;
    const orden = { dorada: 0, rara: 1, comun: 2 };
    const cartas = CONTENT.CARTAS.slice().sort((a, b) => orden[a.rareza] - orden[b.rareza]);
    poner(
      '<div class="fila-sep"><h2 class="display">CARTAS</h2><span class="pill">' + p.cartas.length + ' / ' + CONTENT.CARTAS.length + '</span></div>' +
      '<p class="mini dim" style="margin:6px 0 12px">Cada carta es un hito de tu carrera y otorga una mejora permanente. Las doradas son las más difíciles de conseguir.</p>' +
      '<div class="cartas-grilla">' +
      cartas.map(c => {
        const tiene = p.cartas.includes(c.id);
        return '<div class="carta ' + c.rareza + (tiene ? '' : ' bloqueada') + '">' +
          '<div class="c-icono">' + (tiene ? c.icon : '❔') + '</div>' +
          '<div class="c-nombre">' + (tiene ? c.n : '¿?') + '</div>' +
          '<div class="c-rareza">' + nombreRareza(c.rareza) + '</div>' +
          (tiene && c.perk ? '<div class="mini" style="font-size:9.5px;color:var(--acento);font-weight:700">' + c.perk.d + '</div>' : '') +
          '</div>';
      }).join('') +
      '</div>'
    );
  }

  window.UI = { pantallaTitulo, renderBeat, renderTab, hud, toast };
})();
