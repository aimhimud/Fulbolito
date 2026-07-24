/* ============================================================
   FULBOLITO — ui.js
   Pantallas, componentes y flujo de juego.
   ============================================================ */
(function () {
  'use strict';

  const $ = s => document.querySelector(s);
  const screen = () => $('#screen');
  let tabActual = 'carrera';
  let entrevistaTimer = null;

  // ================= COMPONENTES =================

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
      '<circle cx="24" cy="26" r="11" fill="' + piel + '"/>' +
      pelo +
      '<circle cx="20" cy="26" r="1.3" fill="#1c1c22"/><circle cx="28" cy="26" r="1.3" fill="#1c1c22"/>' +
      '<path d="M21 31 Q 24 33 27 31" stroke="#1c1c22" stroke-width="1.2" fill="none" stroke-linecap="round"/>' +
      '</svg>';
  }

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

  function toast(txt, oro) {
    const t = document.createElement('div');
    t.className = 'toast' + (oro ? ' oro' : '');
    t.textContent = txt;
    $('#toasts').appendChild(t);
    setTimeout(() => { t.classList.add('chau'); setTimeout(() => t.remove(), 450); }, 3400);
  }

  function nombreRareza(r) { return { comun: 'común', rara: 'rara', dorada: 'DORADA' }[r] || r; }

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
    const colores = oro ? ['#F5D96B', '#A8761B', '#fff3c4', '#F2EFE4'] : ['#86C5E8', '#F2EFE4', '#69D08C', '#4E9BC4'];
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

  function hud() {
    const G = Engine.G;
    if (!G || G.fin) { $('#hud').classList.add('oculto'); $('#tabs').classList.add('oculto'); return; }
    $('#hud').classList.remove('oculto');
    $('#tabs').classList.remove('oculto');
    const p = G.p;
    const club = DATA.club(p.clubId);
    const liga = DATA.liga(p.ligaId);
    $('#hud-club').innerHTML = camisetaSVG(club.c1, club.c2, 30) +
      '<div><div class="club-nombre">' + club.n + '</div><div class="club-liga">' + liga.bandera + ' ' + liga.n + '</div></div>';
    $('#hud-fecha').textContent = G.anio + ' · ' + p.edad + ' años';
    $('#hud-dinero').textContent = U.money(p.dinero);
  }

  function poner(html, sinTabs) {
    const sc = screen();
    sc.classList.toggle('sin-tabs', !!sinTabs);
    sc.innerHTML = html;
    sc.style.animation = 'none';
    void sc.offsetHeight;
    sc.style.animation = '';
    sc.scrollIntoView({ block: 'start' });
    window.scrollTo(0, 0);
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
    poner(
      '<div class="hero-titulo">' +
      '<span class="escudito">⚽</span>' +
      '<div class="marca">FULBOLITO</div>' +
      '<div class="sub">El Ídolo · del potrero a la gloria</div>' +
      '</div>' +
      '<div class="apilado">' +
      (hay && !hay.fin ? '<button class="btn" id="b-continuar">CONTINUAR CARRERA<span style="display:block;font-size:11px;font-weight:600;opacity:0.75">' + U.esc(hay.p.apodo || hay.p.nombre) + ' · ' + hay.anio + ' · ' + DATA.club(hay.p.clubId).n + '</span></button>' : '') +
      '<button class="btn ' + (hay && !hay.fin ? 'btn-ghost' : '') + '" id="b-nueva">NUEVA CARRERA</button>' +
      '<button class="btn btn-ghost" id="b-dia">CARRERA DEL DÍA' + (jugoHoy ? ' <span class="mini dim">(ya jugaste hoy)</span>' : '') + '<span style="display:block;font-size:11px;font-weight:600;opacity:0.6">La misma suerte para todos. Gana el que decide mejor.</span></button>' +
      '<button class="btn btn-ghost" id="b-ranking">MIS LEYENDAS</button>' +
      '</div>' +
      '<p class="mini dim centrado" style="margin-top:26px">Decisiones, clásicos, doradas y minijuegos.<br>Hecho para jugar con una mano. 📱</p>',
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
      '<h2 class="display" style="margin:6px 0 16px">¿QUIÉN SOS?</h2>' +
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
    function render() {
      poner(
        '<div class="paso-num">PASO 2 DE 4</div>' +
        '<h2 class="display" style="margin:6px 0 14px">TU CARA EN EL PÓSTER</h2>' +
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
        true
      );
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
    function render() {
      poner(
        '<div class="paso-num">PASO 3 DE 4</div>' +
        '<h2 class="display" style="margin:6px 0 14px">TU JUEGO</h2>' +
        '<div class="tarjeta">' +
        '<span class="stat-nombre">Posición</span><div class="selector" id="s-pos" style="margin:8px 0 4px">' +
        Object.keys(DATA.POSICIONES).map(k => '<button data-v="' + k + '" class="' + (cfg.pos === k ? 'activo' : '') + '">' + DATA.POSICIONES[k].icono + ' ' + DATA.POSICIONES[k].n + '</button>').join('') + '</div>' +
        '<p class="mini dim" style="margin-bottom:14px">' + DATA.POSICIONES[cfg.pos].desc + '</p>' +
        '<span class="stat-nombre">Estilo</span><div class="selector" id="s-arq" style="margin:8px 0 4px">' +
        Object.keys(DATA.ARQUETIPOS).map(k => '<button data-v="' + k + '" class="' + (cfg.arquetipo === k ? 'activo' : '') + '">' + DATA.ARQUETIPOS[k].n + '</button>').join('') + '</div>' +
        '<p class="mini dim" style="margin-bottom:14px">' + DATA.ARQUETIPOS[cfg.arquetipo].desc + '</p>' +
        '<span class="stat-nombre">Nacionalidad</span><div class="selector" id="s-nac" style="margin-top:8px">' +
        DATA.NACIONES.map(n => '<button data-v="' + n.id + '" class="' + (cfg.nacion === n.id ? 'activo' : '') + '">' + n.bandera + ' ' + n.n + '</button>').join('') + '</div>' +
        '</div>' +
        '<button class="btn" id="b-sig">SEGUIR</button>' +
        '<button class="btn btn-ghost" id="b-atras">VOLVER</button>',
        true
      );
      const bind = (sel, key) => {
        document.querySelectorAll(sel + ' button').forEach(b => b.onclick = () => { cfg[key] = b.dataset.v; render(); });
      };
      bind('#s-pos', 'pos'); bind('#s-arq', 'arquetipo'); bind('#s-nac', 'nacion');
      $('#b-sig').onclick = () => crear(4);
      $('#b-atras').onclick = () => crear2();
    }
    render();
  }

  function crear4() {
    const clubes = DATA.LIGAS.argB.clubes;
    if (!cfg.clubId) cfg.clubId = clubes[0].id;
    function render() {
      poner(
        '<div class="paso-num">PASO 4 DE 4</div>' +
        '<h2 class="display" style="margin:6px 0 4px">TU PRIMER CLUB</h2>' +
        '<p class="mini dim" style="margin-bottom:14px">Arrancás a los 16 en la Primera Nacional 🇦🇷. Este club va a ser <b>el club de tu barrio</b> para siempre.</p>' +
        '<div class="lista-clubes" id="s-club">' +
        clubes.map(c => '<button class="club-opcion ' + (cfg.clubId === c.id ? 'activo' : '') + '" data-v="' + c.id + '">' + camisetaSVG(c.c1, c.c2, 28) + '<span>' + c.n + '</span></button>').join('') +
        '</div>' +
        '<button class="btn" id="b-sig" style="margin-top:14px">EMPEZAR MI CARRERA</button>' +
        '<button class="btn btn-ghost" id="b-atras">VOLVER</button>',
        true
      );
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
    const sig = Engine.avanzar();
    hud();
    if (sig) renderBeat();
    else renderBeat(); // finTemporada maneja su propio avance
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
      partido: rPartido, evento: rEvento, entrevista: rEntrevista,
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
    poner(
      '<div class="eyebrow">Temporada ' + Engine.G.anio + ' · Primera Nacional</div>' +
      '<h1 class="display" style="margin:8px 0 14px">EL DÍA UNO</h1>' +
      '<div class="tarjeta">' +
      '<div class="fila" style="margin-bottom:10px">' + camisetaSVG(club.c1, club.c2, 44) + '<div><b>' + club.n + '</b><div class="mini dim">Tu casa. Tu barrio. Tu gente.</div></div></div>' +
      '<p>Tenés <b>16 años</b>, un bolso con dos mudas y los botines que te regaló tu vieja. El DT, <b>' + Engine.G.dtNombre + '</b>, te mira de arriba a abajo en tu primer entrenamiento con el plantel profesional:</p>' +
      '<p style="margin-top:10px"><i>"Acá los pibes no se hacen: se hacen ver. Mostrame algo, ' + U.esc(p.apodo) + '."</i></p>' +
      '</div>' +
      '<div class="tarjeta" style="margin-top:12px">' +
      '<div class="eyebrow" style="margin-bottom:8px">Tus socios en la cancha</div>' +
      p.conexiones.map(c => '<div class="fila-sep" style="padding:5px 0"><span class="mini">🤝 <b>' + c.nombre + '</b> <span class="dim">· ' + DATA.POSICIONES[c.pos].n + '</span></span><span class="pill">Nv. 1</span></div>').join('') +
      '<p class="mini dim" style="margin-top:6px">Jugar juntos sube la conexión: más conexión, más goles y asistencias compartidas.</p>' +
      '</div>' +
      botonContinuar('SALIR A ENTRENAR')
    );
    bindContinuar();
  }

  // ---- PRETEMPORADA ----
  function rPretemporada(beat) {
    const p = Engine.G.p;
    if (beat.hecho) { continuar(); return; }
    poner(
      '<div class="eyebrow">Pretemporada ' + Engine.G.anio + '</div>' +
      '<h2 class="display" style="margin:8px 0 12px">¿DÓNDE PONÉS EL FOCO?</h2>' +
      '<div class="tarjeta"><p class="mini dim">El DT ' + Engine.G.dtNombre + ' te deja elegir tu plan de enero. Elegí bien: el año se construye acá.</p></div>' +
      '<div style="margin-top:12px">' +
      '<button class="opcion" data-op="fisico">🏋️ <b>Doble turno físico</b><span class="mini dim" style="display:block">+Físico, +Ritmo. Llegás como un toro.</span></button>' +
      '<button class="opcion" data-op="tecnica">🎯 <b>Técnica y definición</b><span class="mini dim" style="display:block">+' + (p.pos === 'ARQ' ? 'Atajadas' : 'Tiro') + ', +Regate. Finura de potrero.</span></button>' +
      '<button class="opcion" data-op="tactica">🧠 <b>Video y táctica con el DT</b><span class="mini dim" style="display:block">+Pase, +relación con el DT. Cabeza fría.</span></button>' +
      '</div>'
    );
    document.querySelectorAll('.opcion').forEach(b => b.onclick = () => {
      const op = b.dataset.op;
      let fx;
      if (op === 'fisico') fx = { attr: { fis: 1, rit: 1 }, forma: 4 };
      else if (op === 'tecnica') fx = p.pos === 'ARQ' ? { attr: { def: 1, reg: 1 }, forma: 3 } : { attr: { tir: 1, reg: 1 }, forma: 3 };
      else fx = { attr: { pas: 1 }, rel: { dt: 6 }, forma: 2 };
      const cambios = Engine.aplicarFx(fx);
      beat.hecho = true; Engine.guardar();
      poner(
        '<h2 class="display" style="margin:8px 0 12px">PRETEMPORADA COMPLETA</h2>' +
        '<div class="tarjeta"><p>Un mes de laburo en silencio. Los resultados se van a ver adentro de la cancha.</p>' + deltasHTML(cambios) + '</div>' +
        botonContinuar('ARRANCA EL TORNEO')
      );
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
      '<div class="eyebrow">Fechas del torneo · tramo ' + (beat.idx + 1) + ' de ' + beat.de + '</div>' +
      '<h2 class="display" style="margin:8px 0 12px">' + U.esc(d.titulo) + '</h2>' +
      '<div class="tarjeta">' +
      '<div class="grilla-3 centrado">' +
      '<div><div class="display" style="font-size:26px;color:var(--verde)">' + d.g + '</div><div class="mini dim">Ganados</div></div>' +
      '<div><div class="display" style="font-size:26px;color:var(--tiza-dim)">' + d.e + '</div><div class="mini dim">Empates</div></div>' +
      '<div><div class="display" style="font-size:26px;color:var(--rojo)">' + d.p + '</div><div class="mini dim">Perdidos</div></div>' +
      '</div><hr class="separador">' +
      '<div class="grilla-3 centrado">' +
      '<div><div class="display" style="font-size:22px">' + d.pj + '</div><div class="mini dim">Jugados</div></div>' +
      (esArq
        ? '<div><div class="display" style="font-size:22px">' + d.atajadas + '</div><div class="mini dim">Atajadas</div></div><div><div class="display" style="font-size:22px">' + d.vallas + '</div><div class="mini dim">Vallas</div></div>'
        : '<div><div class="display" style="font-size:22px">' + d.goles + '</div><div class="mini dim">Goles</div></div><div><div class="display" style="font-size:22px">' + d.asist + '</div><div class="mini dim">Asist.</div></div>') +
      '</div><hr class="separador">' +
      '<div class="fila-sep"><span class="stat-nombre">Tu puntaje medio</span><b style="color:' + (parseFloat(d.rating) >= 7 ? 'var(--verde)' : parseFloat(d.rating) >= 6.3 ? 'var(--celeste)' : 'var(--rojo)') + '">' + d.rating + '</b></div>' +
      '<div class="fila-sep" style="margin-top:6px"><span class="stat-nombre">Posición en la tabla</span><b>' + d.posicion + '° de ' + d.nClubes + '</b></div>' +
      '</div>' +
      (d.notas.length ? '<div class="tarjeta" style="margin-top:12px">' + d.notas.map(n => '<p class="mini" style="padding:3px 0">' + n + '</p>').join('') + '</div>' : '') +
      botonContinuar()
    );
    bindContinuar();
  }

  // ---- PARTIDO INTERACTIVO ----
  function rPartido(beat) {
    const prep = Engine.prepararPartido(beat);
    if (prep.resultado) return rPartidoResultado(beat);
    const p = Engine.G.p;
    const club = DATA.club(p.clubId);
    const rival = DATA.club(prep.rivalId);
    const hechos = prep.resueltos.length;
    poner(
      '<div class="eyebrow">' + U.esc(prep.compNombre) + '</div>' +
      '<div class="tarjeta" style="margin-top:10px">' +
      '<div class="vs">' +
      '<div class="vs-equipo">' + camisetaSVG(club.c1, club.c2, 46) + club.n + '</div>' +
      '<div class="vs-x">VS</div>' +
      '<div class="vs-equipo">' + camisetaSVG(rival.c1, rival.c2, 46) + rival.n + '</div>' +
      '</div>' +
      '<p class="mini dim centrado" style="margin-top:12px">' + prep.contexto + '</p>' +
      '</div>' +
      '<div class="tarjeta" style="margin-top:12px">' +
      '<div class="eyebrow" style="margin-bottom:10px">Tus momentos del partido</div>' +
      prep.momentos.map((m, i) =>
        '<div class="fila" style="padding:6px 0"><span class="momento-num ' + (i < hechos ? 'momento-hecho' : '') + '">' + (i < hechos ? '✓' : (i + 1)) + '</span><span class="mini">' + m.desc + '</span></div>'
      ).join('') +
      '</div>' +
      '<button class="btn foco" id="b-jugar" style="margin-top:14px">' + (hechos === 0 ? 'SALIR A LA CANCHA' : 'SIGUIENTE MOMENTO') + '</button>'
    );
    $('#b-jugar').onclick = async () => {
      $('#b-jugar').disabled = true;
      const i = prep.resueltos.length;
      const momento = prep.momentos[i];
      const dif = difMinijuego(beat.kind === 'final' ? 0.18 : 0.05);
      const res = await MG.play(momento.tipo, { dif, ctx: prep.compNombre });
      Engine.registrarMomento(beat, res.score);
      if (prep.resueltos.length >= prep.momentos.length) {
        Engine.terminarPartido(beat);
        rPartidoResultado(beat);
      } else {
        rPartido(beat);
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
      '<div class="diario">' +
      '<div class="diario-cabecera"><span class="diario-nombre">LA VOZ DEL POTRERO</span><span class="diario-fecha">' + Engine.G.anio + '</span></div>' +
      '<h2>' + U.esc(r.titular) + '</h2>' +
      '<div class="diario-baja">' + club.corto + ' ' + r.marcador + ' ' + rival.corto + (aporte ? ' · ' + aporte : '') + ' · Tu puntaje: ' + r.rating + '</div>' +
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

  // ---- EVENTO ----
  function rEvento(beat) {
    if (!beat.evId) {
      const ev = Engine.elegirEvento(beat.dorada);
      if (!ev) { continuar(); return; }
      beat.evId = ev.id; Engine.guardar();
    }
    const ev = (beat.dorada ? CONTENT.DORADAS : CONTENT.EVENTOS).find(e => e.id === beat.evId)
      || CONTENT.EVENTOS.find(e => e.id === beat.evId) || CONTENT.DORADAS.find(e => e.id === beat.evId);
    if (!ev || beat.resuelto) { continuar(); return; }
    const p = Engine.G.p;
    const d = typeof ev.d === 'function' ? ev.d(p) : ev.d;
    const oro = !!ev.dorada;
    poner(
      (oro ? '<div class="sello oro" style="margin-bottom:8px">⭐ DECISIÓN DORADA · MUY RARA</div>' : '<div class="eyebrow" style="margin-bottom:8px">Algo pasa…</div>') +
      '<div class="tarjeta ' + (oro ? 'tarjeta-oro' : '') + '">' +
      '<div style="font-size:34px;line-height:1">' + ev.icon + '</div>' +
      '<h2 class="display" style="margin:8px 0 8px">' + U.esc(ev.t) + '</h2>' +
      '<p class="mini" style="color:' + (oro ? '#e8dcae' : 'var(--tiza)') + '">' + d + '</p>' +
      '</div>' +
      '<div style="margin-top:12px" id="ops">' +
      ev.ops.map((op, i) => '<button class="opcion ' + (oro ? 'op-oro' : '') + '" data-i="' + i + '">' + op.t + (op.sub ? '<span class="op-sub">⚠ ' + op.sub + '</span>' : '') + '</button>').join('') +
      '</div>'
    );
    document.querySelectorAll('#ops .opcion').forEach(b => b.onclick = () => {
      const op = ev.ops[+b.dataset.i];
      const r = Engine.resolverOpcion(ev, op);
      beat.resuelto = true; Engine.guardar(); hud();
      poner(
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
      '<div class="eyebrow">🎤 Zona mixta · en vivo</div>' +
      '<div class="timer-barra"><i id="timer-i"></i></div>' +
      '<div class="tarjeta"><p style="font-weight:700">' + q + '</p><p class="mini dim" style="margin-top:6px">Contestá antes de que se corte la nota…</p></div>' +
      '<div style="margin-top:12px" id="ops">' +
      ent.ops.map((op, i) => '<button class="opcion" data-i="' + i + '">' + op.t + '</button>').join('') +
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
    document.querySelectorAll('#ops .opcion').forEach(b => b.onclick = () => {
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
      '<div class="eyebrow">' + t.nacion.bandera + ' ' + comp.n + ' ' + Engine.G.anio + '</div>' +
      (t.rondaIdx === 0 ? '<div class="tarjeta" style="margin-top:10px"><p class="mini">' + t.grupos + '</p></div>' : '') +
      '<div class="tarjeta" style="margin-top:10px">' +
      '<div class="sello ' + (esFinal ? 'oro' : '') + '" style="margin-bottom:10px">' + ronda.nombre + '</div>' +
      '<div class="vs">' +
      '<div class="vs-equipo"><span style="font-size:34px">' + t.nacion.bandera + '</span>' + t.nacion.n + '</div>' +
      '<div class="vs-x">VS</div>' +
      '<div class="vs-equipo"><span style="font-size:34px">' + ronda.rival.bandera + '</span>' + ronda.rival.n + '</div>' +
      '</div>' +
      (esFinal ? '<p class="mini centrado" style="margin-top:12px;color:var(--oro-1)">Una final con tu selección. Lo que soñaste toda la vida.</p>' : '') +
      '</div>' +
      '<button class="btn foco" id="b-jugar" style="margin-top:14px">JUGAR ' + ronda.nombre.toUpperCase() + '</button>'
    );
    $('#b-jugar').onclick = async () => {
      $('#b-jugar').disabled = true;
      let tipo;
      if (p.pos === 'ARQ') tipo = 'atajada';
      else if (esFinal) tipo = 'penales';
      else tipo = U.pick({ DEL: ['penal', 'manoAMano', 'cabezazo'], EXT: ['tiroLibre', 'manoAMano'], MED: ['tiroLibre', 'penal'], DEF: ['cabezazo', 'penal'] }[p.pos]);
      const res = await MG.play(tipo, { dif: difMinijuego(0.15 + t.rondaIdx * 0.05), ctx: ronda.nombre + ' · vs ' + ronda.rival.n, gold: esFinal });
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
        '<div class="diario-cabecera"><span class="diario-nombre">LA VOZ DEL POTRERO</span><span class="diario-fecha">' + Engine.G.anio + '</span></div>' +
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
        '<div class="eyebrow">Fin de año futbolero</div>' +
        '<h2 class="display" style="margin:8px 0 12px">PREMIOS DE LA TEMPORADA</h2>' +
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
    // finalista del Balón de Oro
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
      for (let i = 0; i < juegos.length; i++) {
        const res = await MG.play(juegos[i], { dif: 0.75, gold: true, ctx: 'Momento de gala ' + (i + 1) + ' de 3' });
        suma += res.score;
      }
      const media = suma / juegos.length;
      const r = Engine.resolverGala(media);
      beat.galaJugada = true; Engine.guardar(); hud();
      if (r.gano) confetti(true);
      poner(
        r.gano
          ? '<div class="diario"><div class="diario-cabecera"><span class="diario-nombre">LA VOZ DEL POTRERO</span><span class="diario-fecha">' + Engine.G.anio + '</span></div>' +
            '<h2>¡BALÓN DE ORO PARA ' + U.esc(p.apodo).toUpperCase() + '!</h2>' +
            '<div class="diario-baja">' + U.num(r.misVotos) + ' votos contra ' + U.num(r.votosRival) + ' de ' + r.rival.n + '. El mejor del mundo salió del potrero.</div></div>'
          : '<div class="tarjeta tarjeta-oro"><div class="sello" style="margin-bottom:10px">SEGUNDO LUGAR</div>' +
            '<p>El Balón de Oro fue para <b>' + r.rival.n + '</b> por ' + U.num(r.votosRival) + ' votos contra tus ' + U.num(r.misVotos) + '. Aplaudiste con bronca contenida. El año que viene es tuyo.</p></div>',
        false
      );
      mostrarCartas(r.cartas);
      screen().insertAdjacentHTML('beforeend', botonContinuar('MERCADO DE PASES'));
      bindContinuar();
    };
  }

  // ---- MERCADO ----
  function rMercado(beat) {
    if (beat.resuelto) { continuar(); return; }
    const p = Engine.G.p;
    const of = Engine.generarOfertas();
    const expira = p.contrato.anios <= 1;
    const hayAlgo = of.ofertas.length || (of.renovacion && expira);

    function cerrarMercado() { beat.resuelto = true; Engine.guardar(); continuar(); }

    if (!hayAlgo) {
      poner(
        '<div class="eyebrow">Mercado de pases</div>' +
        '<h2 class="display" style="margin:8px 0 12px">TELÉFONO EN SILENCIO</h2>' +
        '<div class="tarjeta"><p class="dim">Ningún club preguntó por vos este año. Tu representante dice que "hay que hacer una gran temporada". Fácil decirlo desde la oficina.</p></div>' +
        botonContinuar()
      );
      $('#b-cont').onclick = cerrarMercado;
      return;
    }

    poner(
      '<div class="eyebrow">Mercado de pases · ' + Engine.G.anio + '</div>' +
      '<h2 class="display" style="margin:8px 0 4px">SUENA EL TELÉFONO</h2>' +
      (expira ? '<p class="mini" style="color:var(--rojo);font-weight:700;margin-bottom:10px">⚠ Tu contrato vence: tenés que decidir tu futuro.</p>' : '<p class="mini dim" style="margin-bottom:10px">Tenés contrato vigente. Podés escuchar ofertas o quedarte.</p>') +
      '<div id="ofertas">' +
      of.ofertas.map((o, i) => {
        const c = DATA.club(o.clubId);
        const l = DATA.liga(o.ligaId);
        return '<div class="tarjeta" style="margin-top:10px">' +
          '<div class="fila">' + camisetaSVG(c.c1, c.c2, 40) +
          '<div style="flex:1;min-width:0"><b>' + c.n + '</b><div class="mini dim">' + l.bandera + ' ' + l.n + '</div></div>' +
          '<div style="text-align:right"><div style="font-weight:800;color:var(--verde)">' + U.money(o.sueldo) + '</div><div class="mini dim">por año · ' + o.anios + ' años</div></div></div>' +
          '<p class="mini dim" style="margin-top:8px">' + o.nota + '</p>' +
          '<button class="btn btn-mini" data-of="' + i + '" style="margin-top:10px">FICHAR</button>' +
          '</div>';
      }).join('') +
      (of.renovacion && expira ? '<div class="tarjeta" style="margin-top:10px">' +
        '<div class="fila">' + camisetaSVG(DATA.club(p.clubId).c1, DATA.club(p.clubId).c2, 40) +
        '<div style="flex:1"><b>Renovar con ' + DATA.club(p.clubId).n + '</b><div class="mini dim">El club quiere que te quedes</div></div>' +
        '<div style="text-align:right"><div style="font-weight:800;color:var(--verde)">' + U.money(of.renovacion.sueldo) + '</div><div class="mini dim">por año · ' + of.renovacion.anios + ' años</div></div></div>' +
        '<button class="btn btn-mini btn-ghost" id="b-renovar" style="margin-top:10px">RENOVAR</button></div>' : '') +
      '</div>' +
      (!expira ? '<button class="btn btn-ghost" id="b-quedarse" style="margin-top:12px">QUEDARME COMO ESTOY</button>' : '')
    );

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
        '<div class="diario"><div class="diario-cabecera"><span class="diario-nombre">LA VOZ DEL POTRERO</span><span class="diario-fecha">MERCADO</span></div>' +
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

  // ---- FIN DE TEMPORADA ----
  function rFinTemporada() {
    const cierre = Engine.cerrarTemporada();
    const p = Engine.G.p;
    const r = cierre.resumen;
    const club = DATA.club(r.clubId);
    hud();
    const esArq = p.pos === 'ARQ';
    poner(
      '<div class="eyebrow">Cierre de temporada ' + r.anio + '</div>' +
      '<h2 class="display" style="margin:8px 0 12px">BALANCE DEL AÑO</h2>' +
      '<div class="tarjeta">' +
      '<div class="fila" style="margin-bottom:8px">' + camisetaSVG(club.c1, club.c2, 36) + '<b>' + club.n + '</b></div>' +
      '<div class="grilla-3 centrado">' +
      '<div><div class="display" style="font-size:24px">' + r.pj + '</div><div class="mini dim">Partidos</div></div>' +
      (esArq
        ? '<div><div class="display" style="font-size:24px">' + r.atajadas + '</div><div class="mini dim">Atajadas</div></div><div><div class="display" style="font-size:24px">' + r.vallas + '</div><div class="mini dim">Vallas</div></div>'
        : '<div><div class="display" style="font-size:24px">' + r.goles + '</div><div class="mini dim">Goles</div></div><div><div class="display" style="font-size:24px">' + r.asist + '</div><div class="mini dim">Asist.</div></div>') +
      '</div>' +
      '<hr class="separador">' +
      '<div class="fila-sep"><span class="stat-nombre">Posición final</span><b>' + (r.posicion || '—') + '°</b></div>' +
      '<div class="fila-sep" style="margin-top:5px"><span class="stat-nombre">Puntaje medio</span><b>' + (r.rating || '—') + '</b></div>' +
      (r.titulos.length ? '<div class="fila-sep" style="margin-top:5px"><span class="stat-nombre">Títulos</span><b>' + r.titulos.map(t => DATA.comp(t).n).join(' · ') + '</b></div>' : '') +
      '</div>' +
      '<div class="tarjeta" style="margin-top:12px">' +
      '<div class="eyebrow" style="margin-bottom:8px">La plata del año</div>' +
      cierre.lineas.map(l => '<div class="fila-sep mini" style="padding:3px 0"><span class="dim">' + l.n + '</span><span style="font-weight:800;color:' + (l.v >= 0 ? 'var(--verde)' : 'var(--rojo)') + '">' + U.money(l.v) + '</span></div>').join('') +
      '<hr class="separador"><div class="fila-sep"><b>Balance</b><b style="color:' + (cierre.ingreso >= 0 ? 'var(--verde)' : 'var(--rojo)') + '">' + U.money(cierre.ingreso) + '</b></div>' +
      '</div>' +
      (cierre.crecimiento.length ? '<div class="tarjeta" style="margin-top:12px"><div class="eyebrow" style="margin-bottom:8px">Tu evolución</div><div class="cambios">' +
        cierre.crecimiento.map(c => '<span class="delta ' + (c.delta > 0 ? 'sube' : 'baja') + '">' + U.signo(c.delta) + ' ' + Engine.nombreAttr(c.k) + '</span>').join('') + '</div></div>' : '') +
      (cierre.retiroForzoso
        ? '<button class="btn" id="b-retiro" style="margin-top:14px">COLGAR LOS BOTINES</button>'
        : botonContinuar('TEMPORADA ' + Engine.G.anio) + (cierre.retiroDisponible ? '<button class="btn btn-ghost" id="b-retiro">🌅 RETIRARME (' + p.edad + ' años)</button>' : ''))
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
    confetti(final.pts >= 1300);
    const esArq = p.pos === 'ARQ';
    poner(
      '<div class="centrado" style="padding-top:20px">' +
      '<div style="font-size:52px">' + final.nivel.icon + '</div>' +
      '<div class="eyebrow oro" style="margin-top:8px">Tu lugar en la historia</div>' +
      '<h1 class="display" style="margin:6px 0">' + final.nivel.n + '</h1>' +
      '<p class="mini dim" style="max-width:34ch;margin:0 auto">' + final.nivel.d + '</p>' +
      '<div class="display" style="font-size:46px;margin-top:14px;color:var(--oro-1)">' + U.num(final.pts) + '</div>' +
      '<div class="mini dim">PUNTOS DE LEYENDA</div>' +
      '</div>' +
      '<div class="tarjeta" style="margin-top:16px">' +
      '<div class="eyebrow" style="margin-bottom:8px">' + U.esc(p.nombre) + ' «' + U.esc(p.apodo) + '»</div>' +
      '<div class="grilla-3 centrado">' +
      '<div><div class="display" style="font-size:22px">' + p.stats.pj + '</div><div class="mini dim">Partidos</div></div>' +
      (esArq
        ? '<div><div class="display" style="font-size:22px">' + p.stats.atajadas + '</div><div class="mini dim">Atajadas</div></div><div><div class="display" style="font-size:22px">' + p.stats.vallas + '</div><div class="mini dim">Vallas</div></div>'
        : '<div><div class="display" style="font-size:22px">' + p.stats.goles + '</div><div class="mini dim">Goles</div></div><div><div class="display" style="font-size:22px">' + p.stats.asist + '</div><div class="mini dim">Asist.</div></div>') +
      '</div><hr class="separador">' +
      '<div class="fila-sep mini"><span class="dim">Títulos ganados</span><b>' + p.palmares.length + '</b></div>' +
      '<div class="fila-sep mini" style="margin-top:4px"><span class="dim">Premios individuales</span><b>' + p.premios.length + '</b></div>' +
      '<div class="fila-sep mini" style="margin-top:4px"><span class="dim">Cartas coleccionadas</span><b>' + p.cartas.length + ' / ' + CONTENT.CARTAS.length + '</b></div>' +
      '<div class="fila-sep mini" style="margin-top:4px"><span class="dim">Temporadas</span><b>' + final.temporadas + '</b></div>' +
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

  function tabPerfil() {
    const p = Engine.G.p;
    const club = DATA.club(p.clubId);
    const nac = DATA.nacion(p.nacion);
    const ovr = Engine.overall(p);
    poner(
      '<div class="tarjeta">' +
      '<div class="fila">' +
      '<div class="avatar-marco" style="width:76px;height:76px">' + avatarSVG(p.look, 66) + '</div>' +
      '<div style="flex:1;min-width:0">' +
      '<div class="eyebrow">' + DATA.POSICIONES[p.pos].n + ' · ' + (nac ? nac.bandera : '') + ' · ' + p.pie + '</div>' +
      '<h2 class="display" style="font-size:22px">' + U.esc(p.nombre) + '</h2>' +
      '<div class="mini dim">«' + U.esc(p.apodo) + '» · #' + p.dorsal + (p.capitan ? ' · Ⓒ Capitán' : '') + (p.seleccionado ? ' · 🌍 Seleccionado' : '') + '</div>' +
      '</div>' +
      '<div class="centrado"><div class="display" style="font-size:34px;color:var(--celeste)">' + ovr + '</div><div class="mini dim">MEDIA</div></div>' +
      '</div></div>' +

      '<div class="tarjeta" style="margin-top:12px"><div class="eyebrow" style="margin-bottom:10px">Atributos</div>' +
      ['rit', 'tir', 'pas', 'reg', 'def', 'fis'].map(k => barra(Engine.nombreAttr(k), p.attr[k], 99)).join('') +
      '</div>' +

      '<div class="tarjeta" style="margin-top:12px"><div class="eyebrow" style="margin-bottom:10px">Estado</div>' +
      barra('Forma', p.forma, 100, p.forma >= 60 ? 'b-verde' : (p.forma < 40 ? 'b-rojo' : '')) +
      barra('Moral', p.moral, 100, p.moral >= 60 ? 'b-verde' : (p.moral < 40 ? 'b-rojo' : '')) +
      barra('Química de equipo', p.quimica, 100) +
      barra('Fama', p.fama, 100, 'b-oro') +
      (p.lesion > 0 ? '<p class="mini" style="color:var(--rojo);font-weight:700">🩹 Lesionado: ~' + p.lesion + ' semanas</p>' : '') +
      '</div>' +

      '<div class="tarjeta" style="margin-top:12px"><div class="eyebrow" style="margin-bottom:10px">Relaciones</div>' +
      [['dt', 'El DT'], ['vestuario', 'Vestuario'], ['hinchada', 'Hinchada'], ['prensa', 'Prensa'], ['familia', 'Familia']].map(x =>
        barra(x[1], (p.rel[x[0]] + 100) / 2, 100, p.rel[x[0]] >= 20 ? 'b-verde' : (p.rel[x[0]] <= -20 ? 'b-rojo' : ''))
      ).join('') +
      '</div>' +

      '<div class="tarjeta" style="margin-top:12px"><div class="eyebrow" style="margin-bottom:10px">Conexiones</div>' +
      p.conexiones.map(c =>
        '<div class="fila-sep" style="padding:4px 0"><span class="mini">🤝 <b>' + c.nombre + '</b> <span class="dim">(' + DATA.POSICIONES[c.pos].n + ')</span></span>' +
        '<span class="mini" style="color:var(--celeste);font-weight:800">' + '●'.repeat(c.nivel) + '○'.repeat(5 - c.nivel) + '</span></div>'
      ).join('') +
      '<p class="mini dim" style="margin-top:6px">Contrato: ' + Math.max(0, p.contrato.anios) + ' año(s) · ' + U.money(p.contrato.sueldo) + '/año en ' + club.n + '</p>' +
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
  function tabTienda() {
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
      '</div>'
    );
    document.querySelectorAll('.seg button').forEach(b => b.onclick = () => { catTienda = b.dataset.cat; tabTienda(); });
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
      tabTienda();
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
          (tiene && c.perk ? '<div class="mini" style="font-size:9.5px;color:var(--verde);font-weight:700">' + c.perk.d + '</div>' : '') +
          '</div>';
      }).join('') +
      '</div>'
    );
  }

  window.UI = { pantallaTitulo, renderBeat, renderTab, hud, toast };
})();
