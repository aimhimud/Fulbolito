/* ============================================================
   FULBOLITO — engine.js
   Motor de carrera: temporadas, partidos, química, mercado,
   selección, premios, Balón de Oro, legado.
   ============================================================ */
(function () {
  'use strict';

  let G = null; // estado global de la partida

  // ---------------- CREACIÓN ----------------

  const BASE_ATTR = {
    DEL: { rit: 56, tir: 58, pas: 48, reg: 52, def: 30, fis: 50 },
    EXT: { rit: 60, tir: 50, pas: 50, reg: 58, def: 32, fis: 46 },
    MED: { rit: 50, tir: 46, pas: 60, reg: 52, def: 42, fis: 48 },
    DEF: { rit: 50, tir: 32, pas: 46, reg: 36, def: 60, fis: 56 },
    ARQ: { rit: 40, tir: 20, pas: 42, reg: 25, def: 62, fis: 52 }
  };
  const PESOS_OVR = {
    DEL: { rit: .18, tir: .32, pas: .12, reg: .18, def: .02, fis: .18 },
    EXT: { rit: .24, tir: .18, pas: .16, reg: .26, def: .02, fis: .14 },
    MED: { rit: .12, tir: .12, pas: .32, reg: .20, def: .10, fis: .14 },
    DEF: { rit: .14, tir: .02, pas: .12, reg: .04, def: .40, fis: .28 },
    ARQ: { rit: .08, tir: .01, pas: .10, reg: .01, def: .55, fis: .25 }
  };

  function nuevaCarrera(cfg) {
    if (cfg.modo === 'dia') U.setSeed('dia-' + U.todayKey());
    else U.setSeed(null);

    const attr = Object.assign({}, BASE_ATTR[cfg.pos]);
    const arq = DATA.ARQUETIPOS[cfg.arquetipo];
    Object.keys(arq.fx).forEach(k => { attr[k] = U.clamp(attr[k] + arq.fx[k], 20, 99); });

    // potencial oculto: el techo de esta carrera (cada partida nace distinta)
    let potencial = 74 + U.ri(0, 16);
    if (U.chance(0.08)) potencial = 92 + U.ri(0, 5); // talento generacional

    const club = DATA.club(cfg.clubId);
    const p = {
      nombre: cfg.nombre, apodo: cfg.apodo, pos: cfg.pos, pie: cfg.pie,
      dorsal: cfg.dorsal, nacion: cfg.nacion, look: cfg.look, arquetipo: cfg.arquetipo,
      attr, forma: 60, moral: 65, fama: 5, dinero: 5000, quimica: 40,
      rel: { dt: 10, vestuario: 10, hinchada: 5, prensa: 0, familia: 40 },
      conexiones: [],
      clubId: club.id, ligaId: club.liga, clubOrigen: club.id,
      contrato: { anios: 2, sueldo: 25000 },
      potencial, rol: 'reserva', prestamo: null,
      titular: false, capitan: false, seleccionado: false, lesion: 0,
      edad: 16, temporadaN: 1, temporadaEnClub: 0,
      compras: [], flags: [], cartas: [], sponsors: [],
      stats: { pj: 0, goles: 0, asist: 0, atajadas: 0, vallas: 0, ratingSum: 0, ratingN: 0 },
      statsTemp: null,
      palmares: [], premios: [],
      leyendaExtra: 0
    };
    generarConexiones(p);

    p.ganado = 0;

    // archirrival de toda la carrera: mismo puesto, con vida y techo propios
    const clubRival = U.pick(DATA.LIGAS.argB.clubes.filter(c => c.id !== club.id));
    const rival = {
      nombre: DATA.nombreJugador(),
      clubId: clubRival.id, ligaId: 'argB',
      ovr: overallDe(attr, cfg.pos) + U.ri(-2, 4),
      potencial: 74 + U.ri(0, 20),
      total: 0, temp: 0
    };
    rival.apellido = rival.nombre.split(' ')[1];

    G = {
      modo: cfg.modo || 'libre', seedDia: cfg.modo === 'dia' ? U.todayKey() : null,
      anio: 2026, p, rival,
      beats: [], beatIdx: 0,
      historia: [], clasificacion: { copaInt: null },
      eventosVistos: [], doradasVistas: [], mejorasVistas: [], eleccionesVistas: [],
      tiendaDorada: [], dtNombre: DATA.nombreDT(),
      fin: false
    };
    armarTemporada();
    guardar();
    return G;
  }

  function generarConexiones(p) {
    const posiblesPos = p.pos === 'ARQ' ? ['DEF', 'MED'] : ['MED', 'DEL', 'EXT', 'DEF'];
    p.conexiones = [0, 1].map(() => ({
      nombre: DATA.nombreJugador(),
      pos: U.pick(posiblesPos),
      nivel: 1, prog: 0
    }));
  }

  function overallDe(attr, pos) {
    const w = PESOS_OVR[pos];
    let o = 0;
    Object.keys(w).forEach(k => { o += attr[k] * w[k]; });
    return Math.round(o);
  }
  function overall(p) {
    p = p || G.p;
    return overallDe(p.attr, p.pos);
  }

  // ---------------- ROL EN EL PLANTEL ----------------
  // nivel medio del plantel donde jugás: cuanto mejor el club, más cuesta el puesto
  function nivelEquipo(club, ligaId) {
    const liga = DATA.liga(ligaId || club.liga);
    return 47 + liga.nivel * 2.6 + club.prestigio * 2.1;
  }

  const ROLES = ['reserva', 'rotacion', 'titular', 'estrella'];
  const ROL_NOMBRE = { reserva: 'RESERVA', rotacion: 'ROTACIÓN', titular: 'TITULAR', estrella: 'ESTRELLA' };
  const ROL_APPS = { reserva: 0.18, rotacion: 0.5, titular: 0.87, estrella: 0.95 };

  function rolObjetivo(p) {
    const club = DATA.club(p.clubId);
    const nivelPlantel = nivelEquipo(club, p.ligaId);
    let dif = overall(p) - nivelPlantel + p.rel.dt / 12 + (p.forma - 55) / 18;
    if (p.edad <= 17) dif -= 4;            // a los pibes les cuesta ganarse el lugar
    if (p.edad >= 33) dif -= (p.edad - 32) * 1.2; // y a los veteranos, sostenerlo
    if (p.capitan) dif += 2;
    if (dif >= 6) return 'estrella';
    if (dif >= 0) return 'titular';
    if (dif >= -6) return 'rotacion';
    return 'reserva';
  }

  function actualizarRol(p, notas) {
    const objetivo = rolObjetivo(p);
    const iAct = ROLES.indexOf(p.rol), iObj = ROLES.indexOf(objetivo);
    if (iObj > iAct) {
      p.rol = ROLES[iAct + 1];
      if (notas) notas.push(p.rol === 'titular' ? '📌 El DT te confirmó en el once inicial. El puesto es tuyo... por ahora.'
        : p.rol === 'estrella' ? '⭐ Ya no sos un titular más: el equipo juega para vos.'
        : '📈 Empezaste a sumar minutos desde el banco.');
    } else if (iObj < iAct) {
      p.rol = ROLES[iAct - 1];
      if (notas) notas.push(p.rol === 'reserva' ? '📉 El DT te mandó a la reserva. A morder el freno y remarla.'
        : '⚠️ Perdiste terreno en la consideración del DT.');
    }
    p.titular = p.rol === 'titular' || p.rol === 'estrella';
  }

  function informeCantera(p) {
    p = p || G.p;
    if (p.edad > 23) return null;
    if (p.potencial >= 92) return 'Informe de cantera: «talento generacional, de los que salen cada 20 años».';
    if (p.potencial >= 86) return 'Informe de cantera: «futuro crack, techo altísimo».';
    if (p.potencial >= 79) return 'Informe de cantera: «buen proyecto, puede jugar en Primera tranquilo».';
    return 'Informe de cantera: «jugador honesto; el techo lo pone el laburo».';
  }

  // ---------------- FUERZAS ----------------

  function fuerzaClub(club, ligaId) {
    const liga = DATA.liga(ligaId || club.liga);
    return liga.nivel * 6 + club.prestigio * 8;
  }
  function fuerzaEquipoJugador() {
    const p = G.p;
    const club = DATA.club(p.clubId);
    const liga = DATA.liga(p.ligaId);
    let f = fuerzaClub(club, p.ligaId);
    // en ligas chicas, una figura arrastra al equipo mucho más
    const peso = 0.22 + (10 - liga.nivel) * 0.055;
    const factorRol = { reserva: 0.15, rotacion: 0.5, titular: 1, estrella: 1.15 }[p.rol] || 0.5;
    f += (overall(p) - 65) * peso * factorRol;
    f += (p.quimica - 50) * 0.08;
    return f;
  }

  // ---------------- TEMPORADA ----------------

  function torneoDelAnio(anio) {
    if ([2030, 2034, 2038, 2042].includes(anio)) return 'mundial';
    if ([2028, 2032, 2036, 2040].includes(anio)) return 'copaAmerica';
    return null;
  }

  function copaLigaPrincipal(ligaId) {
    // id de la competencia "liga" y de la copa nacional principal
    const mapa = {
      argB: { liga: 'primeraNacional', copa: 'copaArgentina' },
      argA: { liga: 'ligaArg', copa: 'copaArgentina' },
      bra: { liga: 'brasileirao', copa: 'copaBrasil' },
      sud: { liga: 'ligaUru', copa: null },
      esp: { liga: 'laliga', copa: 'copaRey' },
      ing: { liga: 'premier', copa: 'faCup' },
      ita: { liga: 'serieA', copa: 'coppaItalia' },
      ale: { liga: 'bundesliga', copa: 'dfbPokal' },
      fra: { liga: 'ligue1', copa: 'coupeFrance' },
      eu2: { liga: 'primeiraLiga', copa: 'tacaPortugal' },
      exo: { liga: 'mls', copa: 'usOpenCup' }
    };
    return mapa[ligaId] || { liga: 'ligaArg', copa: null };
  }
  function copaInternacional(ligaId) {
    if (['argA', 'bra', 'sud'].includes(ligaId)) return { alta: 'libertadores', baja: 'sudamericana' };
    if (['esp', 'ing', 'ita', 'ale', 'fra', 'eu2'].includes(ligaId)) return { alta: 'champions', baja: 'europaLeague' };
    return null;
  }

  function armarTemporada() {
    const p = G.p;
    const club = DATA.club(p.clubId);
    const comps = copaLigaPrincipal(p.ligaId);
    const inter = copaInternacional(p.ligaId);

    // proyectar la copa nacional: ¿hasta dónde llega el equipo?
    const fuerza = fuerzaEquipoJugador();
    const t = {
      anio: G.anio,
      stats: { pj: 0, goles: 0, asist: 0, atajadas: 0, vallas: 0, ratingSum: 0, ratingN: 0 },
      posicion: null, puntosFinales: null,
      copaRun: null, interRun: null,
      titulos: [], titulares: []
    };
    // corrida de copa nacional
    if (comps.copa) {
      const pFinal = U.clamp(0.08 + club.prestigio * 0.07 + (fuerza - 40) * 0.004, 0.05, 0.55);
      t.copaRun = U.chance(pFinal) ? 'final' : (U.chance(0.5) ? 'semis' : 'octavos');
    }
    // corrida internacional
    if (inter && G.clasificacion.copaInt) {
      const compInt = G.clasificacion.copaInt;
      const pFinal = U.clamp(0.05 + club.prestigio * 0.06 + (fuerza - 45) * 0.004, 0.04, 0.45);
      t.interComp = compInt;
      t.interRun = U.chance(pFinal) ? 'final' : (U.chance(0.45) ? 'semis' : 'grupos');
    }
    G.temporada = t;

    // --- beats ---
    t.subidas = {};

    const B = [];
    if (p.temporadaN === 1) B.push({ t: 'debut' });
    B.push({ t: 'pretemporada' });

    const nBloques = 3;
    const beatsMedios = [];
    for (let i = 0; i < nBloques; i++) beatsMedios.push({ t: 'bloque', idx: i, de: nBloques });

    // clásico
    if (club.rival && DATA.club(club.rival)) {
      beatsMedios.splice(U.ri(1, beatsMedios.length), 0, { t: 'partido', kind: 'clasico', rivalId: club.rival });
    }
    // elecciones con efecto visible (el corazón del juego: elegís y sumás)
    const nElecciones = U.ri(2, 3);
    for (let i = 0; i < nElecciones; i++) beatsMedios.splice(U.ri(0, beatsMedios.length), 0, { t: 'eleccion' });
    // eventos narrativos (con riesgo oculto)
    const nEventos = 2;
    for (let i = 0; i < nEventos; i++) beatsMedios.splice(U.ri(0, beatsMedios.length), 0, { t: 'evento' });
    if (p.temporadaN >= 2 && U.chance(0.22)) beatsMedios.splice(U.ri(0, beatsMedios.length), 0, { t: 'evento', dorada: true });
    // entrevista general
    if (U.chance(0.7)) beatsMedios.splice(U.ri(1, beatsMedios.length), 0, { t: 'entrevista', ctx: 'general' });

    B.push(...beatsMedios);

    // final de copa nacional
    if (t.copaRun === 'final') B.push({ t: 'partido', kind: 'final', comp: comps.copa });
    // final internacional
    if (t.interRun === 'final') B.push({ t: 'partido', kind: 'final', comp: t.interComp });

    // debut: tus primeros minutos son un momento aparte (justo tras la pretemporada)
    if (p.temporadaN === 1) B.splice(2, 0, { t: 'partido', kind: 'debut' });

    // selección: entrar cuesta, quedarse cuesta más
    const torneo = torneoDelAnio(G.anio);
    if (!p.seleccionado && elegibleSeleccion()) B.push({ t: 'convocatoria' });
    else if (p.seleccionado && (p.rol === 'reserva' || (p.rol === 'rotacion' && U.chance(0.5)))) {
      p.seleccionado = false;
      B.splice(1, 0, { t: 'evento', evForzado: 'ev-fuera-lista' });
    }
    if (p.seleccionado && torneo) B.push({ t: 'torneo', comp: torneo });

    // gala/premios + mercado + cierre
    B.push({ t: 'premios' });
    B.push({ t: 'mercado' });
    B.push({ t: 'finTemporada' });

    G.beats = B;
    G.beatIdx = 0;

    // tienda dorada: rotación
    if (U.chance(0.3)) {
      const doradas = CONTENT.TIENDA.filter(i => i.cat === 'dorada' && !p.compras.includes(i.id) && !G.tiendaDorada.includes(i.id));
      if (doradas.length) G.tiendaDorada.push(U.pick(doradas).id);
    }
  }

  function elegibleSeleccion() {
    const p = G.p;
    const nac = DATA.nacion(p.nacion);
    const bar = 42 + (nac ? nac.fuerza * 3.2 : 20);
    // para la selección hay que estar JUGANDO, y en un nivel serio
    return p.fama >= bar * 0.9
      && overall(p) >= 60 + (nac ? nac.fuerza * 1.6 : 10)
      && (p.rol === 'titular' || p.rol === 'estrella')
      && DATA.liga(p.ligaId).nivel >= 3;
  }

  // ---------------- FX ----------------

  function aplicarFx(fx, opts) {
    if (!fx) return [];
    const p = G.p;
    const cambios = [];
    const add = (label, delta, fmt) => { if (delta) cambios.push({ label, delta, fmt }); };

    if (fx.moral) { p.moral = U.clamp(p.moral + fx.moral, 0, 100); add('Moral', fx.moral); }
    if (fx.forma) { p.forma = U.clamp(p.forma + fx.forma, 0, 100); add('Forma', fx.forma); }
    if (fx.fama) { p.fama = U.clamp(p.fama + fx.fama, 0, 100); add('Fama', fx.fama); }
    if (fx.quimica) { p.quimica = U.clamp(p.quimica + fx.quimica, 0, 100); add('Química', fx.quimica); }
    if (fx.dinero) {
      p.dinero = Math.max(0, p.dinero + fx.dinero);
      if (fx.dinero > 0) p.ganado = (p.ganado || 0) + fx.dinero;
      add('Dinero', fx.dinero, 'money');
    }
    if (fx.rel) Object.keys(fx.rel).forEach(k => {
      p.rel[k] = U.clamp((p.rel[k] || 0) + fx.rel[k], -100, 100);
      add({ dt: 'DT', vestuario: 'Vestuario', hinchada: 'Hinchada', prensa: 'Prensa', familia: 'Familia' }[k] || k, fx.rel[k]);
    });
    if (fx.attr) Object.keys(fx.attr).forEach(k => {
      p.attr[k] = U.clamp(p.attr[k] + fx.attr[k], 20, 99);
      if (fx.attr[k] > 0 && G.temporada && G.temporada.subidas) G.temporada.subidas[k] = true;
      add(nombreAttr(k), fx.attr[k]);
    });
    if (fx.lesion) { p.lesion = Math.max(p.lesion, fx.lesion); cambios.push({ label: 'Lesión', delta: -fx.lesion, fmt: 'semanas' }); }
    if (fx.flag) aplicarFlag(fx.flag);

    // psicólogo: piso de moral
    if (p.compras.includes('psicologo') && p.moral < 35) p.moral = 35;
    return cambios;
  }

  function aplicarFlag(flag) {
    const p = G.p;
    if (!p.flags.includes(flag)) p.flags.push(flag);
    if (flag === 'titular') p.titular = true;
    if (flag === 'suplente') p.titular = false;
    if (flag === 'capitan') p.capitan = true;
    if (flag === 'dorsal10') p.dorsal = 10;
    if (flag === 'agenteTop') p.compras.push('agenteTop');
    if (flag === 'volverOrigen') transferir(p.clubOrigen, DATA.club(p.clubOrigen).liga, Math.round(p.contrato.sueldo * 0.4), 2);
    if (flag === 'ultimoBaile') {
      const destino = U.pick(DATA.LIGAS.argB.clubes.filter(c => c.id !== p.clubId));
      transferir(destino.id, 'argB', Math.round(p.contrato.sueldo * 0.25), 1);
    }
  }

  function aplicarEfecto(nombre) {
    const p = G.p;
    if (nombre === 'sponsorBotines') { p.sponsors.push({ n: 'Botines', monto: Math.round(50000 + p.fama * 4000) }); p.attr.reg = U.clamp(p.attr.reg - 1, 20, 99); }
    if (nombre === 'rebajaSueldo') p.contrato.sueldo = Math.round(p.contrato.sueldo * 0.8);
    if (nombre === 'rebajaSueldo10') p.contrato.sueldo = Math.round(p.contrato.sueldo * 0.9);
    if (nombre === 'legadoMentor') p.leyendaExtra += 25;
  }

  function nombreAttr(k) {
    const arq = G && G.p && G.p.pos === 'ARQ';
    return {
      rit: 'Velocidad',
      tir: arq ? 'Saque' : 'Definición',
      pas: 'Visión',
      reg: 'Gambeta',
      def: arq ? 'Reflejos' : 'Defensa',
      fis: 'Potencia'
    }[k] || k;
  }

  // ---------------- EVENTOS / ENTREVISTAS ----------------

  function elegirEvento(dorada) {
    const p = G.p;
    const pool = (dorada ? CONTENT.DORADAS : CONTENT.EVENTOS).filter(e => {
      if (G.eventosVistos.includes(e.id)) return false;
      try { return e.cond(p); } catch (err) { return false; }
    });
    if (!pool.length) return null;
    const ev = U.pickW(pool, e => e.peso || 1);
    G.eventosVistos.push(ev.id);
    if (dorada) G.doradasVistas.push(ev.id);
    return ev;
  }

  function resolverOpcion(ev, op) {
    let malo = false, res = typeof op.res === 'function' ? op.res(G.p) : op.res;
    let fx = op.fx;
    if (op.riesgo && U.chance(op.riesgo.p)) {
      malo = true; fx = op.riesgo.fxMal;
      res = typeof op.riesgo.resMal === 'function' ? op.riesgo.resMal(G.p) : op.riesgo.resMal;
    }
    const cambios = aplicarFx(fx);
    if (op.efecto && !malo) aplicarEfecto(op.efecto);
    guardar();
    return { res, malo, cambios, cartas: checkCartas() };
  }

  function elegirEntrevista(ctx) {
    const p = G.p;
    const pool = CONTENT.ENTREVISTAS.filter(e => {
      if (e.ctx !== ctx) return false;
      try { return !e.cond || e.cond(p); } catch (err) { return false; }
    });
    if (!pool.length) return null;
    return U.pick(pool);
  }

  // ---------------- EL DADO (mejoras de pretemporada) ----------------

  function tirarDado(beat) {
    if (beat.mejoras) return beat.mejoras;
    const p = G.p;
    const filtro = m => {
      if (G.mejorasVistas.includes(m.id)) return false;
      try { return !m.cond || m.cond(p); } catch (e) { return false; }
    };
    let pool = CONTENT.MEJORAS.filter(m => !m.dorada).filter(filtro);
    if (pool.length < 3) { G.mejorasVistas = []; pool = CONTENT.MEJORAS.filter(m => !m.dorada).filter(filtro); }
    const elegidas = U.shuffle(pool).slice(0, 3);
    // chance de que el dado traiga una dorada
    if (U.chance(0.14)) {
      const doradas = CONTENT.MEJORAS.filter(m => m.dorada).filter(filtro);
      if (doradas.length) elegidas[0] = U.pick(doradas);
    }
    beat.mejoras = elegidas.map(m => m.id);
    guardar();
    return beat.mejoras;
  }

  function elegirMejora(beat, id) {
    const m = CONTENT.MEJORAS.find(x => x.id === id);
    if (!m) return null;
    G.mejorasVistas.push(id);
    const cambios = aplicarFx(m.fx);
    beat.hecho = true;
    guardar();
    return { m, cambios, cartas: checkCartas() };
  }

  function elegirEleccion() {
    const p = G.p;
    const filtro = e => {
      if (G.eleccionesVistas.includes(e.id)) return false;
      try { return !e.cond || e.cond(p); } catch (err) { return false; }
    };
    let pool = CONTENT.ELECCIONES.filter(filtro);
    if (!pool.length) { G.eleccionesVistas = []; pool = CONTENT.ELECCIONES.filter(filtro); }
    if (!pool.length) return null;
    const e = U.pick(pool);
    G.eleccionesVistas.push(e.id);
    return e;
  }

  // ---------------- FASE DE CARRERA Y DUELO ----------------

  function fase() {
    const p = G.p;
    if (p.edad >= 33) return { icon: '🌅', n: 'EL ÚLTIMO BAILE', d: 'Cada partido puede ser el último. Que valga.' };
    const porLiga = {
      argB: { icon: '🌱', n: 'EL SEMILLERO', d: 'El Ascenso no consagra ídolos. Ganate el salto.' },
      argA: { icon: '⚡', n: 'EL SALTO', d: 'Primera te mira con lupa. Hacete un nombre.' },
      sud:  { icon: '🌎', n: 'LA VIDRIERA', d: 'Sudamérica te aplaude. Europa te espía.' },
      bra:  { icon: '🌎', n: 'LA VIDRIERA', d: 'Sudamérica te aplaude. Europa te espía.' },
      eu2:  { icon: '✈️', n: 'LA CONQUISTA', d: 'Europa no regala nada. Demostrá que no sos un pasaporte más.' },
      fra:  { icon: '✈️', n: 'LA CONQUISTA', d: 'Europa no regala nada. Demostrá que no sos un pasaporte más.' },
      ale:  { icon: '✈️', n: 'LA CONQUISTA', d: 'Europa no regala nada. Demostrá que no sos un pasaporte más.' },
      ita:  { icon: '✈️', n: 'LA CONQUISTA', d: 'Europa no regala nada. Demostrá que no sos un pasaporte más.' },
      esp:  { icon: '👑', n: 'LA ÉLITE', d: 'Jugás donde juegan los mejores del planeta.' },
      ing:  { icon: '👑', n: 'LA ÉLITE', d: 'Jugás donde juegan los mejores del planeta.' },
      exo:  { icon: '🌇', n: 'LA GIRA DORADA', d: 'Que el show no pare.' }
    };
    return porLiga[p.ligaId] || porLiga.argA;
  }

  function duelo() {
    const p = G.p;
    const esArq = p.pos === 'ARQ';
    const mio = esArq ? p.stats.vallas : p.stats.goles + p.stats.asist;
    return {
      mio, suyo: G.rival.total,
      apellido: G.rival.apellido,
      etiqueta: esArq ? 'VALLAS' : 'G+A',
      gano: mio >= G.rival.total
    };
  }

  function rivalEstado() {
    const d = G.rival.ovr - overall(G.p);
    if (d >= 5) return 'Hoy está un escalón arriba tuyo. Duele admitirlo.';
    if (d >= -4) return 'Están palo a palo. Cada temporada cuenta.';
    return 'Le sacaste ventaja clara. Que no se te suba a la cabeza.';
  }

  function simRival() {
    const p = G.p;
    const r = G.rival;
    const esArq = p.pos === 'ARQ';

    // el rival crece (o no) con su propia curva y su propio techo
    let crece;
    if (p.edad <= 20) crece = U.ri(2, 4); else if (p.edad <= 24) crece = U.ri(1, 3);
    else if (p.edad <= 28) crece = U.ri(0, 2); else if (p.edad <= 31) crece = U.ri(0, 1); else crece = -U.ri(1, 2);
    if (r.ovr >= r.potencial) crece = Math.min(crece, 0);
    if (U.chance(0.12)) crece -= 2; // lesión grave, año perdido
    r.ovr = U.clamp(r.ovr + crece, 45, 97);

    // su club sigue a su nivel
    const ligaR = r.ovr >= 84 ? U.pick(['esp', 'ing', 'ita']) : r.ovr >= 78 ? U.pick(['fra', 'ale', 'eu2', 'bra'])
      : r.ovr >= 72 ? U.pick(['argA', 'bra', 'sud']) : r.ovr >= 66 ? 'argA' : 'argB';
    if (ligaR !== r.ligaId && U.chance(0.6)) {
      r.ligaId = ligaR;
      r.clubId = U.pickW(DATA.LIGAS[ligaR].clubes, c => c.prestigio).id;
    }

    // su producción sale de su nivel real y de su puesto (juega en el tuyo)
    const nivelLigaR = DATA.liga(r.ligaId).nivel;
    const rend = U.clamp((r.ovr - 46 - nivelLigaR * 1.6) / 55, 0.05, 1);
    const factorPos = { DEL: 1, EXT: 0.8, MED: 0.6, DEF: 0.24, ARQ: 1 }[p.pos] || 1;
    r.temp = esArq
      ? Math.max(0, Math.round(5 + rend * 13 + U.ri(-3, 3)))
      : Math.max(0, Math.round((3 + rend * 26 + U.ri(-4, 5)) * factorPos));
    r.total += r.temp;
  }

  // ---------------- CRÓNICA DE TEMPORADA ----------------

  function cronica(resumen, rating) {
    const p = G.p;
    const esArq = p.pos === 'ARQ';
    const club = DATA.club(resumen.clubId);
    const f = fase();

    let titular;
    if (resumen.titulos.length) titular = U.pick(['AÑO DE VITRINA LLENA', 'GRITOS QUE HACEN HISTORIA', 'LA VUELTA OLÍMPICA TIENE DUEÑO']);
    else if (rating >= 7.3) titular = U.pick(['LA ROMPIÓ TODA', 'NIVEL DE OTRO PLANETA', 'EL APELLIDO YA PESA']);
    else if (rating >= 6.7) titular = U.pick(['PASO FIRME, CABEZA FRÍA', 'UN AÑO PARA CRECER', 'SE HACE DE ABAJO']);
    else if (resumen.pj <= 8) titular = U.pick(['EL BANCO TAMBIÉN ENSEÑA', 'PACIENCIA DE PENSIÓN']);
    else titular = U.pick(['BARRO, MICRO Y APRENDIZAJE', 'AÑO CUESTA ARRIBA', 'DE ESTO TAMBIÉN SE VUELVE']);

    const bullets = [];
    if (esArq) bullets.push('🧤 ' + resumen.atajadas + ' atajadas y ' + resumen.vallas + ' vallas invictas en ' + resumen.pj + ' partidos.');
    else bullets.push('⚽ ' + resumen.goles + ' gol' + (resumen.goles === 1 ? '' : 'es') + ' y 🤝 ' + resumen.asist + ' asistencia' + (resumen.asist === 1 ? '' : 's') + ' en ' + resumen.pj + ' partidos.');
    bullets.push('📊 ' + club.n + ' terminó ' + (resumen.posicion || '—') + '° en la liga.');
    const d = duelo();
    bullets.push('⚔️ Tu archirrival ' + G.rival.nombre + ' hizo ' + G.rival.temp + ' ' + (esArq ? 'vallas' : 'G+A') + ' esta temporada. En el duelo histórico vas ' + (d.gano ? 'arriba' : 'abajo') + ' ' + d.mio + '-' + d.suyo + '.');
    resumen.titulos.forEach(tt => bullets.push('🏆 Campeón de ' + DATA.comp(tt).n + '. Eso ya no te lo saca nadie.'));
    bullets.push(U.pick([
      '🚌 Catorce horas de micro durmiendo contra la ventanilla. Bajaste hecho un signo de pregunta, pero entero.',
      '🧉 El utilero te guardó la yerba buena toda la temporada. Esos aliados no se compran.',
      '📻 Un relator te inventó un apodo nuevo. Todavía no sabés si te gusta.',
      '🌧️ Jugaste un partido con tanta agua que los dos equipos terminaron del mismo color.',
      '🐕 El perro del predio te siguió hasta la puerta todos los días. Cábala es cábala.'
    ]));

    return { titular, bullets, fase: f };
  }

  // ---------------- SIMULACIÓN DE BLOQUE ----------------

  function simBloque(beat) {
    if (beat.datos) return beat.datos;
    const p = G.p;
    const t = G.temporada;
    const ovr = overall(p);
    const nPartidos = U.ri(8, 11);
    let pj = 0, goles = 0, asist = 0, atajadas = 0, vallas = 0, ratingSum = 0;
    let g = 0, e = 0, pd = 0; // ganados empatados perdidos del equipo
    const notas = [];

    // el rol se pelea tramo a tramo
    actualizarRol(p, notas);

    const fuerza = fuerzaEquipoJugador();
    const nivelLiga = DATA.liga(p.ligaId).nivel;
    const pApps = ROL_APPS[p.rol] || 0.4;

    for (let i = 0; i < nPartidos; i++) {
      // lesión consume semanas
      if (p.lesion > 0) { p.lesion -= 1; continue; }
      const juega = U.chance(pApps);
      // resultado del equipo
      const rivalF = nivelLiga * 6 + U.ri(1, 5) * 8;
      const dif = (fuerza - rivalF) / 30;
      const pW = U.clamp(0.38 + dif * 0.22, 0.12, 0.78);
      const roll = U.r();
      if (roll < pW) g++; else if (roll < pW + 0.26) e++; else pd++;

      if (!juega) continue;
      pj++;
      // rendimiento relativo al nivel de la liga: brillar en Primera cuesta más
      const exigencia = nivelLiga * 1.6;
      const rendBase = (ovr - 46 - exigencia) / 55 * 0.55 + p.forma / 420 + p.moral / 800 + p.quimica / 800;
      const rend = U.clamp(rendBase + (U.r() - 0.5) * 0.34, 0.02, 1);
      ratingSum += 5.1 + rend * 3.6;

      if (p.pos === 'ARQ') {
        const at = U.ri(1, 4) + (rend > 0.65 ? 2 : 0);
        atajadas += at;
        if (U.chance(0.2 + rend * 0.32)) vallas++;
      } else {
        const tasaGol = { DEL: 0.55, EXT: 0.34, MED: 0.2, DEF: 0.06 }[p.pos];
        const tasaAsi = { DEL: 0.17, EXT: 0.32, MED: 0.36, DEF: 0.09 }[p.pos];
        const bonusConex = p.conexiones.reduce((s, c) => s + c.nivel, 0) * 0.011;
        if (U.chance(U.clamp(tasaGol * (0.25 + rend), 0.02, 0.75))) goles += U.chance(0.1 + rend * 0.08) ? 2 : 1;
        if (U.chance(U.clamp(tasaAsi * (0.25 + rend) + bonusConex, 0.02, 0.65))) asist++;
      }
      // riesgo de lesión
      let pLesion = 0.012 + (p.edad > 30 ? 0.008 : 0) + (p.attr.fis < 50 ? 0.006 : 0);
      if (p.compras.includes('kinesiologo')) pLesion *= 0.5;
      if (U.chance(pLesion)) {
        if (p.compras.includes('amuletoPotrero')) {
          p.compras = p.compras.filter(x => x !== 'amuletoPotrero');
          notas.push('🧿 Sentiste el pinchazo... y no pasó nada. El Amuleto del Potrero se hizo polvo. Te salvó.');
        } else {
          p.lesion = U.ri(2, 6);
          notas.push('🩹 Lesión muscular: te perdés las próximas semanas.');
        }
      }
    }

    const rating = pj ? (ratingSum / pj) : 0;
    // acumular
    t.stats.pj += pj; t.stats.goles += goles; t.stats.asist += asist;
    t.stats.atajadas += atajadas; t.stats.vallas += vallas;
    t.stats.ratingSum += ratingSum; t.stats.ratingN += pj;
    p.stats.pj += pj; p.stats.goles += goles; p.stats.asist += asist;
    p.stats.atajadas += atajadas; p.stats.vallas += vallas;
    p.stats.ratingSum += ratingSum; p.stats.ratingN += pj;

    // forma y química evolucionan
    const deltaForma = Math.round((rating - 6.6) * 3);
    p.forma = U.clamp(p.forma + deltaForma + (p.compras.includes('nutricionista') ? 2 : 0), 5, 100);
    p.quimica = U.clamp(p.quimica + 1, 0, 100);

    // progreso de conexiones
    p.conexiones.forEach(c => {
      c.prog += pj * (1 + p.quimica / 100);
      if (c.prog >= 25 && c.nivel < 5) { c.nivel++; c.prog = 0; notas.push('🤝 Tu conexión con ' + c.nombre + ' subió a nivel ' + c.nivel + '.'); }
    });

    // posición estimada: percentil de fuerza dentro de la liga
    const nClubes = DATA.liga(p.ligaId).clubes.length;
    const fMin = nivelLiga * 6 + 8, fMax = nivelLiga * 6 + 40;
    const perc = U.clamp((fMax - fuerza) / (fMax - fMin), -0.1, 1);
    const rankBase = U.clamp(Math.round(perc * (nClubes - 1)) + 1 + U.ri(-2, 2), 1, nClubes);
    if (t.posicion === null) t.posicion = rankBase;
    else t.posicion = U.clamp(Math.round((t.posicion + rankBase) / 2 + U.ri(-1, 1)), 1, nClubes);

    const datos = {
      pj, goles, asist, atajadas, vallas, rating: rating ? rating.toFixed(2) : '—',
      g, e, p: pd, posicion: t.posicion, nClubes, notas,
      titulo: tituloBloque(beat, rating, goles, atajadas)
    };
    beat.datos = datos;
    guardar();
    return datos;
  }

  function tituloBloque(beat, rating, goles, atajadas) {
    const p = G.p;
    if (p.lesion > 3) return 'Semanas de rehabilitación y tribuna.';
    if (p.pos === 'ARQ') {
      if (rating >= 7.6) return '¡Figura bajo los tres palos! La prensa habla de tus voladas.';
      if (rating >= 6.8) return 'Seguridad en el arco y buenas actuaciones.';
      if (rating > 0) return 'Un tramo irregular: algunos goles evitables.';
      return 'Poca acción: esperando la oportunidad desde el banco.';
    }
    if (rating >= 7.8) return goles >= 5 ? '¡Racha demoledora! Sos noticia nacional.' : '¡Nivel superlativo! Te elogian hasta los rivales.';
    if (rating >= 6.9) return 'Buen tramo del torneo: rendimiento en alza.';
    if (rating > 0) return 'Semanas grises. El puesto se defiende entrenando.';
    return 'Casi sin minutos: a seguir remando desde el banco.';
  }

  // ---------------- PARTIDOS INTERACTIVOS ----------------

  function prepararPartido(beat) {
    if (beat.prep) return beat.prep;
    const p = G.p;
    let rival, compNombre, contexto;
    if (beat.kind === 'debut') {
      const liga = DATA.liga(p.ligaId);
      rival = U.pick(liga.clubes.filter(c => c.id !== p.clubId));
      compNombre = 'TU DEBUT';
      contexto = 'Minuto 74. El DT se da vuelta y te mira: "Entrá vos, pibe". Las piernas tiemblan. El barrio entero está escuchando la radio.';
    } else if (beat.kind === 'clasico') {
      rival = DATA.club(beat.rivalId);
      compNombre = 'El Clásico';
      contexto = 'La semana del clásico no se vive: se sobrevive. La ciudad está partida en dos.';
    } else if (beat.kind === 'final') {
      const comp = DATA.comp(beat.comp);
      compNombre = 'Final · ' + comp.n;
      const liga = DATA.liga(p.ligaId);
      const pool = liga.clubes.filter(c => c.id !== p.clubId);
      const poolInter = beat.comp === 'libertadores' ? DATA.LIGAS.bra.clubes.concat(DATA.LIGAS.sud.clubes)
        : beat.comp === 'champions' ? DATA.LIGAS.esp.clubes.concat(DATA.LIGAS.ing.clubes, DATA.LIGAS.ita.clubes).filter(c => c.id !== p.clubId)
        : pool;
      rival = U.pick((beat.comp === 'libertadores' || beat.comp === 'champions') ? poolInter : pool);
      contexto = 'Una final es una final: no se juega, se gana. Ochenta mil personas y una copa en juego.';
    } else { // eliminatoria u otro
      rival = U.pick(DATA.LIGAS.sud.clubes);
      compNombre = 'Partido clave';
      contexto = 'Partido de esos que marcan una temporada.';
    }

    const momentos = momentosPorPosicion(p.pos, beat.kind === 'debut' ? 1 : 2);
    beat.prep = { rivalId: rival.id, rivalNombre: rival.n, compNombre, contexto, momentos, resueltos: [], resultado: null };
    guardar();
    return beat.prep;
  }

  function momentosPorPosicion(pos, n) {
    const porPos = {
      DEL: ['penal', 'manoAMano', 'cabezazo'],
      EXT: ['tiroLibre', 'manoAMano', 'penal'],
      MED: ['tiroLibre', 'penal', 'manoAMano'],
      DEF: ['cabezazo', 'penal', 'cabezazo'],
      ARQ: ['atajada', 'atajada', 'atajada']
    };
    const base = U.shuffle(porPos[pos]);
    return base.slice(0, n).map((tipo, i) => ({
      tipo,
      desc: descMomento(tipo, i)
    }));
  }

  function descMomento(tipo, i) {
    const d = {
      penal: ['Penal para tu equipo. La pelota es tuya y el estadio contiene la respiración.', 'Penal en el momento más caliente. Todos te miran a vos.'],
      tiroLibre: ['Tiro libre al borde del área. Distancia de tus sueños.', 'Falta peligrosa. La barrera se acomoda, vos también.'],
      manoAMano: ['¡Quedaste mano a mano con el arquero!', 'Pelotazo filtrado y quedás solo frente al arco.'],
      cabezazo: ['Córner a favor. Ganás posición en el área...', 'Centro medido al segundo palo. Es tuya.'],
      atajada: ['Remate esquinado: hay que volar.', 'Mano a mano en contra: agrandate y achicá.']
    };
    return d[tipo][i % 2];
  }

  function registrarMomento(beat, score) {
    beat.prep.resueltos.push(score);
    guardar();
  }

  function terminarPartido(beat) {
    const p = G.p;
    const prep = beat.prep;
    if (prep.resultado) return prep.resultado;
    const rival = DATA.club(prep.rivalId);
    const scores = prep.resueltos;
    const media = scores.length ? scores.reduce((a, b) => a + b, 0) / scores.length : 0.4;

    const fMio = fuerzaEquipoJugador();
    const fRival = fuerzaClub(rival) + (beat.kind === 'final' ? 6 : 0);
    let pW = U.clamp(0.42 + (fMio - fRival) / 55 + (media - 0.5) * 0.5, 0.08, 0.92);
    const roll = U.r();
    const gano = roll < pW;
    const empato = !gano && roll < pW + 0.18 && beat.kind !== 'final';

    // goles propios según momentos (para jugadores de campo)
    let misGoles = 0, misAtajadas = 0;
    scores.forEach(s => {
      if (p.pos === 'ARQ') { if (s >= 0.6) misAtajadas++; }
      else if (s >= 0.6) misGoles++;
    });

    const golesMio = gano ? U.ri(1, 3) + (misGoles ? Math.max(0, misGoles - 1) : 0) : (empato ? U.ri(0, 2) : U.ri(0, 1));
    const golesRival = gano ? Math.max(0, golesMio - U.ri(1, 2)) : (empato ? golesMio : golesMio + U.ri(1, 2));

    const rating = 5.8 + media * 3.6 + (misGoles || misAtajadas ? 0.4 : 0);
    p.stats.pj++; G.temporada.stats.pj++;
    if (p.pos === 'ARQ') { p.stats.atajadas += misAtajadas + 2; G.temporada.stats.atajadas += misAtajadas + 2; if (golesRival === 0) { p.stats.vallas++; G.temporada.stats.vallas++; } }
    else { p.stats.goles += misGoles; G.temporada.stats.goles += misGoles; }
    p.stats.ratingSum += rating; p.stats.ratingN++;
    G.temporada.stats.ratingSum += rating; G.temporada.stats.ratingN++;

    const fx = { moral: 0, fama: 0, rel: {} };
    let titular2;
    if (beat.kind === 'clasico') {
      if (gano) {
        fx.moral = 10; fx.fama = 4; fx.rel.hinchada = 12; fx.quimica = 4;
        titular2 = misGoles ? '¡HÉROE DEL CLÁSICO! Tu gol vale una ciudad entera.' :
          (p.pos === 'ARQ' && misAtajadas ? '¡EL CLÁSICO TIENE DUEÑO Y ATAJA! Figura entre los tres palos.' : '¡EL CLÁSICO ES NUESTRO! Victoria épica.');
        if (misGoles || (p.pos === 'ARQ' && misAtajadas >= 2)) aplicarFlag('heroeClasico');
      } else if (empato) {
        fx.moral = 2; titular2 = 'Clásico picado y reparto de puntos. Sabor a poco.';
      } else {
        fx.moral = -8; fx.rel.hinchada = -8; titular2 = 'Dolor de clásico. La semana va a ser larguísima.';
      }
    } else if (beat.kind === 'final') {
      const comp = DATA.comp(beat.comp);
      if (gano) {
        fx.moral = 12; fx.fama = 8; fx.rel.hinchada = 12; fx.rel.vestuario = 6; fx.quimica = 6;
        titular2 = '¡CAMPEÓN DE ' + comp.n.toUpperCase() + '! Grito sagrado y vuelta olímpica.';
        agregarTitulo(beat.comp);
        fx.dinero = 80000 + comp.peso * 3000;
      } else {
        fx.moral = -10; fx.rel.hinchada = -4;
        titular2 = 'Subcampeón de ' + comp.n + '. La medalla plateada pesa una tonelada.';
      }
    } else if (beat.kind === 'debut') {
      const brillo = media >= 0.6;
      fx.moral = brillo ? 10 : 4; fx.fama = brillo ? 4 : 1; fx.rel.dt = brillo ? 8 : 3; fx.rel.familia = 6;
      titular2 = brillo
        ? (p.pos === 'ARQ' ? '¡DEBUT CON MANOS DE ACERO! El pibe del que todos van a hablar.' : '¡DEBUT SOÑADO! Tocaste tu primera pelota y el estadio entendió todo.')
        : 'Debutaste con más nervios que fútbol. Pero debutaste: nadie te borra más este día.';
    } else {
      fx.moral = gano ? 5 : -4;
      titular2 = gano ? 'Triunfo clave con tu sello.' : 'Derrota que duele en la tabla.';
    }
    if (misGoles >= 2) { fx.fama = (fx.fama || 0) + 4; }
    const cambios = aplicarFx(fx);

    prep.resultado = {
      gano, empato, marcador: golesMio + ' - ' + golesRival,
      misGoles, misAtajadas, rating: rating.toFixed(1),
      titular: titular2, cambios, cartas: checkCartas()
    };
    guardar();
    return prep.resultado;
  }

  function agregarTitulo(compId) {
    G.p.palmares.push({ comp: compId, anio: G.anio, club: G.p.clubId });
    G.temporada.titulos.push(compId);
  }

  // ---------------- SELECCIÓN Y TORNEOS ----------------

  function convocar() {
    G.p.seleccionado = true;
    aplicarFx({ fama: 8, moral: 10, rel: { familia: 6 } });
    guardar();
  }

  function torneoInit(beat) {
    if (beat.torneo) return beat.torneo;
    const p = G.p;
    const nac = DATA.nacion(p.nacion);
    const esMundial = beat.comp === 'mundial';
    const rivalesPool = esMundial
      ? DATA.POTENCIAS.concat(DATA.NACIONES.filter(n => n.id !== p.nacion).map(n => ({ n: n.n, bandera: n.bandera, fuerza: n.fuerza })))
      : DATA.NACIONES.filter(n => n.id !== p.nacion).map(n => ({ n: n.n, bandera: n.bandera, fuerza: n.fuerza }));
    const rondas = esMundial ? ['Octavos de final', 'Cuartos de final', 'Semifinal', 'LA FINAL'] : ['Cuartos de final', 'Semifinal', 'LA FINAL'];
    const rivales = U.shuffle(rivalesPool).slice(0, rondas.length).sort((a, b) => a.fuerza - b.fuerza);
    beat.torneo = {
      comp: beat.comp, nacion: nac, rondaIdx: 0,
      rondas: rondas.map((r, i) => ({ nombre: r, rival: rivales[i] })),
      eliminado: false, campeon: false,
      grupos: 'Fase de grupos: ' + (U.chance(0.7) ? 'primeros del grupo con autoridad.' : 'clasificación sufrida hasta la última fecha.')
    };
    guardar();
    return beat.torneo;
  }

  function torneoRonda(beat, score) {
    const t = beat.torneo;
    const p = G.p;
    const ronda = t.rondas[t.rondaIdx];
    const nac = DATA.nacion(p.nacion);
    const fMia = nac.fuerza * 8 + (overall(p) - 65) * 0.5 + p.forma / 10;
    const fRival = ronda.rival.fuerza * 8 + U.ri(-4, 4);
    const esFinal = t.rondaIdx === t.rondas.length - 1;
    let pW = U.clamp(0.5 + (fMia - fRival) / 45 + (score - 0.5) * 0.55, 0.12, 0.93);
    const gano = U.chance(pW);
    const porPenales = gano && U.chance(0.18);

    let marcador, texto;
    const aporte = score >= 0.6;
    if (gano) {
      marcador = porPenales ? U.pick(['1-1 (4-2 pen)', '0-0 (5-4 pen)', '2-2 (4-3 pen)']) : U.pick(['2-0', '2-1', '3-1', '1-0']);
      texto = aporte
        ? (p.pos === 'ARQ' ? '¡Figura! Tus manos sostuvieron a ' + nac.apodo + '.' : '¡Tu gol abrió el partido! Enorme actuación tuya.')
        : 'Triunfo del equipo con lo justo. Seguís en carrera.';
      p.stats.pj++; if (aporte && p.pos !== 'ARQ') { p.stats.goles++; }
      if (esFinal) {
        t.campeon = true;
        agregarTitulo(t.comp);
        aplicarFx({ fama: t.comp === 'mundial' ? 25 : 15, moral: 20, dinero: t.comp === 'mundial' ? 2000000 : 600000, rel: { hinchada: 15, familia: 10 } });
      } else {
        aplicarFx({ moral: 6, fama: 4 });
      }
    } else {
      marcador = U.pick(['0-1', '1-2', '0-2', '1-3']);
      texto = score >= 0.6 ? 'Hiciste todo, pero el fútbol fue injusto: eliminados.' : 'Noche amarga: eliminados y con deuda personal.';
      t.eliminado = true;
      aplicarFx({ moral: -10, fama: score >= 0.6 ? 2 : -3 });
      p.stats.pj++;
    }
    if (!t.eliminado) t.rondaIdx++;
    guardar();
    return { gano, marcador, texto, porPenales, campeon: t.campeon, terminado: t.eliminado || t.campeon, cartas: checkCartas() };
  }

  // ---------------- PREMIOS Y BALÓN DE ORO ----------------

  function calcularPremios() {
    if (G.temporada.premiosCalc) return G.temporada.premiosCalc;
    const p = G.p;
    const t = G.temporada;
    const rating = t.stats.ratingN ? t.stats.ratingSum / t.stats.ratingN : 0;
    const premios = [];

    // liga: título por posición
    const comps = copaLigaPrincipal(p.ligaId);
    if (t.posicion === 1) {
      agregarTitulo(comps.liga);
      premios.push({ tipo: 'titulo', comp: comps.liga, txt: '¡Tu equipo campeón de la ' + DATA.comp(comps.liga).n + '!' });
    }
    // ascenso: directo entre los 2 primeros, o ganando el reducido (3°-5°)
    if (p.ligaId === 'argB') {
      if (t.posicion <= 2) {
        aplicarFlag('ascenso');
        premios.push({ tipo: 'ascenso', txt: '¡ASCENSO DIRECTO! El club vuelve a Primera y vos sos parte de la historia.' });
      } else if (t.posicion <= 5 && U.chance(0.35)) {
        aplicarFlag('ascenso');
        t.posicion = 2;
        premios.push({ tipo: 'ascenso', txt: '¡ASCENSO POR EL REDUCIDO! Final agónica y el club vuelve a Primera.' });
      }
    }
    // goleador: hace falta una temporada enorme
    const esGoleador = p.pos !== 'ARQ' && t.stats.goles >= (p.ligaId === 'argB' ? 15 : 17) + U.ri(0, 5);
    if (esGoleador) {
      p.premios.push({ comp: 'goleadorLiga', anio: G.anio });
      premios.push({ tipo: 'premio', comp: 'goleadorLiga', txt: '🎖️ Goleador del torneo con ' + t.stats.goles + ' gritos.' });
    }
    // mvp
    if (rating >= 7.45 && t.stats.pj >= 24 && U.chance(0.75)) {
      p.premios.push({ comp: 'mvpLiga', anio: G.anio });
      premios.push({ tipo: 'premio', comp: 'mvpLiga', txt: '🏅 Elegido Jugador del Año de la liga.' });
    }
    // guante de oro
    if (p.pos === 'ARQ' && t.stats.vallas >= 15 + U.ri(0, 3)) {
      p.premios.push({ comp: 'guanteOro', anio: G.anio });
      premios.push({ tipo: 'premio', comp: 'guanteOro', txt: '🧤 Guante de Oro: el arquero menos vencido.' });
    }

    // Balón de Oro: puntaje (pesa la liga en la que jugás)
    const titulosPeso = t.titulos.reduce((s, c) => s + DATA.comp(c).peso, 0);
    const nivelLiga = DATA.liga(p.ligaId).nivel;
    const scoreBDO = ((p.pos === 'ARQ' ? t.stats.vallas * 6 + t.stats.atajadas * 0.7 : t.stats.goles * 3 + t.stats.asist * 1.5)
      + titulosPeso * 0.45 + rating * 8) * (0.45 + nivelLiga * 0.07) + p.fama * 0.5;
    const finalista = scoreBDO >= 250 && p.fama >= 78;
    const rivalesBDO = U.shuffle(DATA.ESTRELLAS.slice()).slice(0, 2);
    t.premiosCalc = { premios, rating, finalista, scoreBDO: Math.round(scoreBDO), rivalesBDO, ganadorBDO: rivalesBDO[0] };
    guardar();
    return t.premiosCalc;
  }

  function resolverGala(mediaGala) {
    const t = G.temporada;
    const pc = t.premiosCalc;
    const p = G.p;
    const misVotos = Math.round(pc.scoreBDO * (0.7 + mediaGala * 0.6));
    const votosRival = Math.round(pc.scoreBDO * (0.78 + U.r() * 0.34));
    const gano = misVotos > votosRival;
    if (gano) {
      p.premios.push({ comp: 'balonOro', anio: G.anio });
      aplicarFx({ fama: 15, moral: 15, dinero: 500000 });
    } else {
      aplicarFx({ fama: 5, moral: -4 });
    }
    guardar();
    return { gano, misVotos, votosRival, rival: pc.rivalesBDO[0], cartas: checkCartas() };
  }

  // ---------------- MERCADO ----------------

  function generarOfertas() {
    if (G.temporada.ofertas) return G.temporada.ofertas;
    const p = G.p;
    const t = G.temporada;
    const ovr = overall(p);
    const rating = t.stats.ratingN ? t.stats.ratingSum / t.stats.ratingN : 6;
    const ofertas = [];
    const idxActual = DATA.ESCALERA.indexOf(p.ligaId);

    // a préstamo no se negocia: el pase es del club dueño
    if (p.prestamo) {
      G.temporada.ofertas = { ofertas: [], renovacion: null, enPrestamo: true };
      guardar();
      return G.temporada.ofertas;
    }

    // qué tan deseado estás: nivel + fama + edad + rol + temporada que hiciste
    let atractivo = (ovr - 58) + p.fama * 0.45;
    atractivo += { reserva: -10, rotacion: -3, titular: 4, estrella: 10 }[p.rol] || 0;
    atractivo += (rating - 6.6) * 12;
    if (p.edad > 29) atractivo -= (p.edad - 29) * 5;
    if (p.edad <= 21 && p.potencial >= 84 && t.stats.pj >= 15) atractivo += 8; // las promesas cotizan

    let nOfertas = 0;
    if (atractivo > 12) nOfertas = 1;
    if (atractivo > 32) nOfertas = 2;
    if (atractivo > 55) nOfertas = 3;
    if (p.compras.includes('agenteTop') && nOfertas > 0 && U.chance(0.6)) nOfertas++;

    // saltos grandes solo con temporadas grandes
    const saltoMax = (rating >= 7.3 || t.titulos.length || p.premios.some(pr => pr.anio === G.anio - 0)) ? 2 : 1;

    // qué ligas te compran, según tu momento
    function ligasQueTeQuieren() {
      const cand = [];
      for (let d = 1; d <= saltoMax; d++) {
        const idx = idxActual + d;
        if (idx < DATA.ESCALERA.length) cand.push(DATA.ESCALERA[idx]);
      }
      if (idxActual < DATA.ESCALERA.length - 1) cand.push(DATA.ESCALERA[Math.min(idxActual + 1, DATA.ESCALERA.length - 1)]);
      // Portugal/Países Bajos cazan promesas sub-23
      if (p.edad <= 23 && p.potencial >= 82 && ovr >= 68 && !['eu2', 'fra', 'ale', 'ita', 'esp', 'ing'].includes(p.ligaId)) cand.push('eu2', 'eu2');
      // la élite solo compra hecho y en edad
      const filtradas = cand.filter(l => {
        const nivel = DATA.LIGAS[l].nivel;
        if (nivel >= 9 && (ovr < 76 || p.edad > 29)) return false;
        if (nivel >= 7 && nivel <= 8 && (ovr < 71 || p.edad > 31)) return false;
        if (l === 'eu2' && p.edad > 27) return false;
        return true;
      });
      // ligas destino: veteranos con nombre o figuras que quieren el último contrato
      if ((p.edad >= 30 && p.fama >= 45) || (p.edad >= 28 && p.fama >= 75)) filtradas.push('exo', 'exo');
      return filtradas.length ? filtradas : (idxActual < DATA.ESCALERA.length - 1 ? [DATA.ESCALERA[idxActual + 1]] : ['exo']);
    }

    const candidatas = ligasQueTeQuieren();
    for (let i = 0; i < nOfertas; i++) {
      const ligaId = U.pick(candidatas);
      const pool = DATA.LIGAS[ligaId].clubes.filter(c => c.id !== p.clubId && !ofertas.some(o => o.clubId === c.id));
      if (!pool.length) continue;
      const club = U.pickW(pool, c => c.prestigio);
      ofertas.push(armarOferta(club, ligaId));
    }

    // préstamo: pibe sin minutos en club grande → a jugar a otro lado
    let prestamo = null;
    if (p.edad <= 21 && (p.rol === 'reserva' || p.rol === 'rotacion') && DATA.club(p.clubId).prestigio >= 3 && p.ligaId !== 'argB') {
      const destino = U.pick(DATA.LIGAS.argB.clubes.concat(DATA.LIGAS.argA.clubes.filter(c => c.prestigio <= 2)));
      const ligaDest = destino.liga;
      prestamo = {
        clubId: destino.id, ligaId: ligaDest, prestamo: true,
        sueldo: p.contrato.sueldo, anios: 1,
        nota: '🔄 Préstamo por un año: minutos garantizados para explotar. Volvés con rodaje.'
      };
    }

    // renovación: si sos reserva y grande, capaz no te quieren
    let renovacion = null;
    if (p.contrato.anios <= 1) {
      const teQuieren = !(p.rol === 'reserva' && p.edad >= 24 && U.chance(0.5));
      if (teQuieren) {
        renovacion = {
          clubId: p.clubId, ligaId: p.ligaId, renovacion: true,
          sueldo: Math.round(p.contrato.sueldo * (1.05 + (ovr - 60) * 0.02 + (p.rel.dt > 30 ? 0.15 : 0) + { estrella: 0.3, titular: 0.12, rotacion: 0, reserva: -0.25 }[p.rol])),
          anios: U.ri(2, 3)
        };
        if (renovacion.sueldo < 15000) renovacion.sueldo = 15000;
      } else if (!ofertas.length) {
        // libre y sin ofertas: rescate desde abajo
        const idx = Math.max(0, idxActual - 1);
        const ligaR = DATA.ESCALERA[idx];
        const club = U.pick(DATA.LIGAS[ligaR].clubes.filter(c => c.id !== p.clubId));
        ofertas.push(Object.assign(armarOferta(club, ligaR), { nota: '🆘 El club no te renueva. Esto es lo que hay: tragar orgullo y volver a demostrar.' }));
        ofertas[ofertas.length - 1].sueldo = Math.round(ofertas[ofertas.length - 1].sueldo * 0.6);
      }
    }

    G.temporada.ofertas = { ofertas, renovacion, prestamo, noTeRenuevan: p.contrato.anios <= 1 && !renovacion };
    guardar();
    return G.temporada.ofertas;
  }

  function rolProyectado(clubId, ligaId) {
    const p = G.p;
    const club = DATA.club(clubId);
    const dif = overall(p) - nivelEquipo(club, ligaId);
    if (dif >= 6) return 'estrella';
    if (dif >= 0) return 'titular';
    if (dif >= -6) return 'rotacion';
    return 'reserva';
  }

  function armarOferta(club, ligaId) {
    const p = G.p;
    const nivel = DATA.LIGAS[ligaId].nivel;
    const base = { 2: 60000, 3: 250000, 4: 400000, 5: 900000, 6: 2000000, 7: 3500000, 8: 5000000, 9: 8000000, 10: 10000000 }[nivel] || 100000;
    const mult = 0.6 + (overall(p) - 60) * 0.05 + p.fama * 0.012;
    let sueldo = Math.round(base * Math.max(0.4, mult) / 10000) * 10000;
    if (ligaId === 'exo') sueldo = Math.round(sueldo * 3);
    return {
      clubId: club.id, ligaId, sueldo, anios: U.ri(2, 4),
      rolProy: rolProyectado(club.id, ligaId),
      nota: notaOferta(club, ligaId)
    };
  }

  function notaOferta(club, ligaId) {
    const nivel = DATA.LIGAS[ligaId].nivel;
    const p = G.p;
    const rp = rolProyectado(club.id, ligaId);
    if (club.rival === p.clubId || DATA.club(p.clubId).rival === club.id) return '⚠️ ¡Es el archirrival! La hinchada no perdona estas cosas.';
    if (rp === 'reserva') return 'Proyecto enorme… pero vas a arrancar desde atrás. Banco y paciencia.';
    if (nivel >= 9) return 'La élite mundial. Cada partido, una final. Cada error, una tapa.';
    if (ligaId === 'eu2') return 'La puerta de entrada a Europa: acá se forman los que después venden a la élite.';
    if (nivel >= 7) return 'Una liga top de Europa. Vidriera gigante y frío en serio.';
    if (ligaId === 'bra') return 'El gigante brasileño: estadios llenos y presión continental.';
    if (ligaId === 'exo') return 'Contrato millonario. Menos exigencia, más show.';
    if (nivel > DATA.liga(p.ligaId).nivel) return 'Un paso adelante en tu carrera. Más nivel, más presión.';
    return 'Un proyecto que te quiere como bandera.';
  }

  function aceptarOferta(o) {
    const p = G.p;
    const clubAnterior = DATA.club(p.clubId);
    const club = DATA.club(o.clubId);
    const esRival = clubAnterior.rival === club.id;
    if (o.renovacion) {
      p.contrato = { anios: o.anios, sueldo: o.sueldo };
      aplicarFx({ moral: 4, rel: { hinchada: 5, dt: 4 } });
    } else if (o.prestamo) {
      p.prestamo = { padreId: p.clubId, padreLigaId: p.ligaId };
      p.clubId = o.clubId; p.ligaId = o.ligaId;
      p.quimica = 40;
      p.rel.dt = 15; p.rel.vestuario = 10;
      generarConexiones(p);
      G.dtNombre = DATA.nombreDT();
      G.clasificacion.copaInt = null;
      aplicarFx({ moral: 4 });
    } else {
      transferir(o.clubId, o.ligaId, o.sueldo, o.anios);
      if (['esp', 'ing', 'ita', 'ale', 'fra', 'eu2'].includes(o.ligaId)) aplicarFlag('europa');
      if (esRival) aplicarFx({ rel: { hinchada: -60 }, fama: 5, moral: -5 });
      const prima = Math.round(o.sueldo * 0.3);
      aplicarFx({ dinero: prima });
    }
    guardar();
    return checkCartas();
  }

  function transferir(clubId, ligaId, sueldo, anios) {
    const p = G.p;
    p.clubId = clubId; p.ligaId = ligaId;
    p.contrato = { anios, sueldo };
    p.quimica = 35; p.temporadaEnClub = -1; // se incrementa al cierre
    p.prestamo = null;
    p.rol = rolObjetivo(p) === 'estrella' ? 'titular' : rolObjetivo(p); // nadie llega y es estrella el día uno
    p.titular = p.rol === 'titular' || p.rol === 'estrella';
    p.capitan = false;
    p.rel.dt = 10; p.rel.vestuario = 5; p.rel.hinchada = U.clamp(p.fama / 3, 5, 30);
    generarConexiones(p);
    G.dtNombre = DATA.nombreDT();
    G.clasificacion.copaInt = null;
  }

  // ---------------- TIENDA ----------------

  function tiendaDisponible() {
    const p = G.p;
    return CONTENT.TIENDA.filter(item => {
      if (item.cat === 'dorada' && !G.tiendaDorada.includes(item.id)) return false;
      if (item.unico && p.compras.includes(item.id)) return false;
      return true;
    });
  }

  function comprar(itemId) {
    const p = G.p;
    const item = CONTENT.TIENDA.find(i => i.id === itemId);
    if (!item || p.dinero < item.precio) return { ok: false, msg: 'No te alcanza la plata.' };
    p.dinero -= item.precio;
    p.compras.push(item.id);
    const cambios = aplicarFx(item.fx);
    guardar();
    return { ok: true, cambios, cartas: checkCartas() };
  }

  // ---------------- CARTAS ----------------

  function checkCartas() {
    const p = G.p;
    const nuevas = [];
    CONTENT.CARTAS.forEach(c => {
      if (p.cartas.includes(c.id)) return;
      let ok = false;
      try { ok = c.cond(p); } catch (e) { ok = false; }
      if (ok) {
        p.cartas.push(c.id);
        if (c.perk && c.perk.fx) aplicarFx(c.perk.fx);
        nuevas.push(c);
      }
    });
    if (nuevas.length) guardar();
    return nuevas;
  }

  // ---------------- FIN DE TEMPORADA ----------------

  function cerrarTemporada() {
    if (G.temporada.cierre) return G.temporada.cierre;
    const p = G.p;
    const t = G.temporada;
    const rating = t.stats.ratingN ? t.stats.ratingSum / t.stats.ratingN : 0;

    // --- economía ---
    const lineas = [];
    let ingreso = p.contrato.sueldo;
    lineas.push({ n: 'Sueldo anual', v: p.contrato.sueldo });
    p.sponsors.forEach(s => { ingreso += s.monto; lineas.push({ n: 'Sponsor ' + s.n, v: s.monto }); });
    if (p.compras.includes('contratoGlobal')) { ingreso += 800000; lineas.push({ n: 'Contrato global', v: 800000 }); }
    if (p.compras.includes('parrilla')) { const r = U.ri(30000, 80000); ingreso += r; lineas.push({ n: 'Parrilla "Lo del Crack"', v: r }); }
    if (p.compras.includes('escuelita')) { const r = U.ri(15000, 40000); ingreso += r; p.leyendaExtra += 15; lineas.push({ n: 'Escuelita de fútbol', v: r }); }
    if (p.compras.includes('marcaRopa')) {
      const r = p.fama >= 50 ? U.ri(80000, 250000) : -U.ri(20000, 60000);
      ingreso += r; lineas.push({ n: 'Marca de ropa', v: r });
    }
    // cripto se resuelve y se quita
    const nCripto = p.compras.filter(c => c === 'cripto').length;
    if (nCripto) {
      const r = U.chance(0.45) ? 150000 * nCripto * U.ri(2, 4) : -Math.round(150000 * nCripto * 0.9);
      ingreso += r; lineas.push({ n: 'Inversión de riesgo', v: r });
      p.compras = p.compras.filter(c => c !== 'cripto');
    }
    // costos por temporada
    CONTENT.TIENDA.forEach(item => {
      if (item.porTemporada && p.compras.includes(item.id)) {
        ingreso -= item.porTemporada; lineas.push({ n: item.n, v: -item.porTemporada });
      }
    });
    p.dinero = Math.max(0, p.dinero + ingreso);
    if (ingreso > 0) p.ganado = (p.ganado || 0) + ingreso;

    // --- boosters de rendimiento por temporada ---
    if (p.compras.includes('entrenadorPersonal')) {
      const principal = { DEL: 'tir', EXT: 'reg', MED: 'pas', DEF: 'def', ARQ: 'def' }[p.pos];
      p.attr[principal] = U.clamp(p.attr[principal] + 1, 20, 99);
    }
    if (p.compras.includes('analistaVideo')) p.attr.pas = U.clamp(p.attr.pas + 1, 20, 99);
    if (p.compras.includes('chefPersonal')) p.forma = U.clamp(p.forma + 2, 0, 100);

    // --- progresión: crecés si JUGÁS, hasta donde te da el techo ---
    const crecimiento = [];
    let puntos;
    if (p.edad <= 20) puntos = 4; else if (p.edad <= 24) puntos = 3;
    else if (p.edad <= 28) puntos = 2; else if (p.edad <= 31) puntos = 1; else puntos = 0;
    // los minutos son alimento: sin jugar no hay desarrollo
    const factorMinutos = U.clamp(t.stats.pj / 26, 0.25, 1.2);
    puntos = Math.round(puntos * factorMinutos);
    if (p.edad <= 20 && t.stats.pj >= 22) puntos += 1;    // pibe con rodaje: explota
    puntos += rating >= 7.4 ? 1 : 0;
    if (p.flags.includes('mentorLeyenda')) puntos += 1;
    // el techo frena el crecimiento natural (el dado y la tienda pueden romperlo)
    if (overall(p) >= p.potencial) puntos = Math.min(puntos, rating >= 7.5 ? 1 : 0);
    const claves = { DEL: ['tir', 'rit', 'reg'], EXT: ['reg', 'rit', 'pas'], MED: ['pas', 'reg', 'tir'], DEF: ['def', 'fis', 'pas'], ARQ: ['def', 'fis', 'pas'] }[p.pos];
    for (let i = 0; i < puntos; i++) {
      const k = U.chance(0.7) ? U.pick(claves) : U.pick(['rit', 'tir', 'pas', 'reg', 'def', 'fis']);
      if (p.attr[k] < 99) { p.attr[k]++; crecimiento.push({ k, delta: 1 }); }
    }
    // --- declive por posición: el arquero envejece distinto que el wing ---
    const edadDeclive = { DEL: 30, EXT: 30, MED: 31, DEF: 32, ARQ: 33 }[p.pos];
    if (p.edad >= edadDeclive) {
      const anios = p.edad - edadDeclive;
      const perdida = Math.min(3, 1 + Math.floor(anios / 2));
      for (let i = 0; i < perdida; i++) {
        const k = U.pick(p.pos === 'ARQ' ? ['fis', 'rit'] : ['rit', 'fis', 'rit']);
        if (p.attr[k] > 30) { p.attr[k]--; crecimiento.push({ k, delta: -1 }); }
      }
    }

    // --- vuelta del préstamo ---
    if (p.prestamo) {
      const padre = DATA.club(p.prestamo.padreId);
      p.clubId = p.prestamo.padreId;
      p.ligaId = p.prestamo.padreLigaId;
      p.prestamo = null;
      p.quimica = 45;
      generarConexiones(p);
      lineas.push({ n: 'Fin del préstamo: volvés a ' + padre.n, v: 0 });
    }

    // clasificación internacional para el año próximo
    const inter = copaInternacional(p.ligaId);
    G.clasificacion.copaInt = null;
    if (inter) {
      if (t.posicion <= 3) G.clasificacion.copaInt = inter.alta;
      else if (t.posicion <= 6) G.clasificacion.copaInt = inter.baja;
    }

    // resumen histórico + duelo con el archirrival + crónica
    const resumen = {
      anio: G.anio, clubId: p.clubId, ligaId: p.ligaId, edad: p.edad,
      pj: t.stats.pj, goles: t.stats.goles, asist: t.stats.asist,
      atajadas: t.stats.atajadas, vallas: t.stats.vallas,
      rating: rating ? +rating.toFixed(2) : 0,
      posicion: t.posicion, titulos: t.titulos.slice()
    };
    G.historia.push(resumen);
    simRival();
    const laCronica = cronica(resumen, rating);

    // avance de tiempo
    p.edad++; p.temporadaN++; p.temporadaEnClub++;
    p.contrato.anios--;
    G.anio++;
    p.forma = U.clamp(55 + Math.round((p.moral - 50) / 5), 30, 75);
    p.moral = U.clamp(Math.round(p.moral * 0.7 + 60 * 0.3), 0, 100);
    p.quimica = U.clamp(p.quimica + 2, 0, 100);
    // la fama se apaga sola si no la alimentás
    p.fama = U.clamp(Math.round(p.fama * 0.955), 0, 100);

    // ascenso: el club del jugador sube de categoría
    if (p.flags.includes('ascenso') && p.ligaId === 'argB' && resumen.posicion <= 2) {
      p.ligaId = 'argA';
    }

    const cierre = { resumen, lineas, ingreso, crecimiento, cronica: laCronica, cartas: checkCartas(), retiroDisponible: p.edad >= 33, retiroForzoso: p.edad >= 40 };
    G.temporada.cierre = cierre;
    guardar();
    return cierre;
  }

  function siguienteTemporada() {
    armarTemporada();
    guardar();
  }

  // ---------------- RETIRO Y LEYENDA ----------------

  function nivelesLeyenda(pts) {
    if (pts >= 3300) return { n: 'LEYENDA ETERNA', icon: '🗿', d: 'Tu nombre se cuenta en las sobremesas por generaciones. Estadios, calles y pibes llevan tu apellido.' };
    if (pts >= 2200) return { n: 'LEYENDA', icon: '👑', d: 'De los más grandes que dio este juego. Documental garantizado y estatua en camino.' };
    if (pts >= 1450) return { n: 'ÍDOLO', icon: '🔥', d: 'Ídolo de verdad: mural en el barrio, camiseta retirada y lágrimas en tu despedida.' };
    if (pts >= 900) return { n: 'REFERENTE', icon: '⭐', d: 'Carrerón. Respetado por colegas, querido por las hinchadas.' };
    if (pts >= 450) return { n: 'JUGADOR QUERIDO', icon: '💙', d: 'Una carrera digna, con noches brillantes que la gente todavía recuerda.' };
    return { n: 'JUGADOR DE CULTO', icon: '🎩', d: 'No llenaste vitrinas, pero algún hincha te recuerda con una sonrisa. Eso también es fútbol.' };
  }

  function retirarse() {
    const p = G.p;
    const titulosPts = p.palmares.reduce((s, t) => s + DATA.comp(t.comp).peso, 0);
    const premiosPts = p.premios.reduce((s, t) => s + DATA.comp(t.comp).peso, 0);
    const cartasPts = p.cartas.reduce((s, id) => {
      const c = CONTENT.CARTAS.find(x => x.id === id);
      return s + (c ? ({ comun: 10, rara: 25, dorada: 60 }[c.rareza] || 10) : 0);
    }, 0);
    const statsPts = p.pos === 'ARQ'
      ? p.stats.atajadas * 0.22 + p.stats.vallas * 3 + p.stats.pj * 0.3
      : p.stats.goles * 2 + p.stats.asist * 1 + p.stats.pj * 0.2;
    const pts = Math.round(statsPts + titulosPts + premiosPts + cartasPts + p.fama * 3 + p.leyendaExtra);
    const nivel = nivelesLeyenda(pts);

    const final = {
      pts, nivel, titulosPts, premiosPts, cartasPts, statsPts: Math.round(statsPts),
      temporadas: G.historia.length, modo: G.modo
    };
    G.fin = true; G.final = final;

    // ranking local
    const ranking = U.load('ranking', []);
    ranking.push({
      nombre: p.apodo || p.nombre, pts, nivel: nivel.n, pos: p.pos,
      goles: p.stats.goles, titulos: p.palmares.length, fecha: U.todayKey(), modo: G.modo
    });
    ranking.sort((a, b) => b.pts - a.pts);
    U.save('ranking', ranking.slice(0, 10));
    guardar();
    return final;
  }

  // ---------------- FLUJO ----------------

  function beatActual() { return G.beats[G.beatIdx]; }
  function avanzar() {
    if (G.beatIdx < G.beats.length - 1) { G.beatIdx++; guardar(); return beatActual(); }
    return null; // fin de temporada: UI llama a siguienteTemporada o retiro
  }

  // ---------------- PERSISTENCIA ----------------

  function guardar() { if (G) U.save('partida', G); }
  function cargar() {
    const g = U.load('partida', null);
    if (g && !g.fin) {
      G = g; U.setSeed(null);
      // parches para partidas guardadas con versiones anteriores
      if (!G.rival) {
        const clubRival = U.pick(DATA.LIGAS.argB.clubes.filter(c => c.id !== G.p.clubId));
        G.rival = { nombre: DATA.nombreJugador(), clubId: clubRival.id, total: G.p.stats.goles, temp: 0 };
        G.rival.apellido = G.rival.nombre.split(' ')[1];
      }
      if (!G.mejorasVistas) G.mejorasVistas = [];
      if (!G.eleccionesVistas) G.eleccionesVistas = [];
      if (G.p.ganado === undefined) G.p.ganado = G.p.dinero;
      if (G.temporada && !G.temporada.subidas) G.temporada.subidas = {};
      if (!G.p.potencial) G.p.potencial = Math.max(overall(G.p) + 6, 80);
      if (!G.p.rol) { G.p.rol = G.p.titular ? 'titular' : 'rotacion'; }
      if (G.p.prestamo === undefined) G.p.prestamo = null;
      if (!G.rival.ovr) {
        G.rival.ovr = overall(G.p) + U.ri(-2, 4);
        G.rival.potencial = 74 + U.ri(0, 20);
        G.rival.ligaId = DATA.club(G.rival.clubId).liga;
      }
      return G;
    }
    return null;
  }
  function borrar() { U.del('partida'); G = null; }

  window.Engine = {
    nuevaCarrera, cargar, borrar, guardar,
    get G() { return G; },
    overall, beatActual, avanzar,
    elegirEvento, resolverOpcion, elegirEntrevista,
    tirarDado, elegirMejora, elegirEleccion, fase, duelo, rivalEstado,
    rolProyectado, informeCantera,
    rolNombre(rol) { return ROL_NOMBRE[rol] || rol; },
    simBloque, prepararPartido, registrarMomento, terminarPartido,
    convocar, elegibleSeleccion, torneoInit, torneoRonda,
    calcularPremios, resolverGala,
    generarOfertas, aceptarOferta,
    tiendaDisponible, comprar, checkCartas,
    cerrarTemporada, siguienteTemporada, retirarse, nivelesLeyenda,
    aplicarFx, nombreAttr, fuerzaEquipoJugador
  };
})();
