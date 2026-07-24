/* ============================================================
   FULBOLITO — minigames.js
   Minijuegos en canvas: penal, atajada, tiro libre,
   mano a mano, cabezazo, tanda de penales.
   MG.play(tipo, {dif 0..1, gold bool}) -> Promise({score, label})
   ============================================================ */
(function () {
  'use strict';

  const INFO = {
    penal:     { n: 'PENAL',           i: 'Tocá para fijar la mira. Tocá de nuevo para la potencia. Los ángulos valen más… y perdonan menos.' },
    atajada:   { n: 'ATAJADA',         i: 'Leé el remate y tocá la zona del arco donde va la pelota. Rápido: no hay segunda chance.' },
    tiroLibre: { n: 'TIRO LIBRE',      i: 'Tocá para fijar la comba y de nuevo para la potencia. La barrera tapa el palo cercano.' },
    manoAMano: { n: 'MANO A MANO',     i: 'El arquero se va a jugar a un palo. Cuando se tire, tocá el OTRO lado. Ni antes, ni después.' },
    cabezazo:  { n: 'CABEZAZO',        i: 'Viene el centro. Tocá justo cuando la pelota entra al círculo de salto.' },
    penales:   { n: 'TANDA DE PENALES', i: 'Tres penales. Tocá para fijar la mira en cada uno. La historia se escribe desde los doce pasos.' }
  };

  let overlay = null, canvas = null, ctx = null, hintEl = null, nameEl = null, resultEl = null, subEl = null;
  let W = 0, H = 0, raf = 0, game = null, dpr = 1;

  function montar() {
    if (overlay) return;
    overlay = document.createElement('div');
    overlay.className = 'mg';
    overlay.innerHTML =
      '<div class="mg-top"><span class="mg-name" id="mg-name"></span><span class="mg-sub" id="mg-sub"></span></div>' +
      '<canvas id="mg-canvas"></canvas>' +
      '<div class="mg-hint" id="mg-hint"></div>' +
      '<div class="mg-result" id="mg-result"></div>';
    document.body.appendChild(overlay);
    canvas = overlay.querySelector('#mg-canvas');
    ctx = canvas.getContext('2d');
    hintEl = overlay.querySelector('#mg-hint');
    nameEl = overlay.querySelector('#mg-name');
    subEl = overlay.querySelector('#mg-sub');
    resultEl = overlay.querySelector('#mg-result');
    canvas.addEventListener('pointerdown', e => {
      e.preventDefault();
      if (game && game.onTap) {
        const r = canvas.getBoundingClientRect();
        game.onTap(e.clientX - r.left, e.clientY - r.top);
      }
    }, { passive: false });
  }

  function medir() {
    const r = overlay.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = r.width; H = r.height - 96; // espacio para top bar / hint
    canvas.width = W * dpr; canvas.height = H * dpr;
    canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  // ---------------- dibujo base ----------------

  function fondo(gold) {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    if (gold) { g.addColorStop(0, '#141007'); g.addColorStop(0.5, '#20180a'); g.addColorStop(1, '#2b210d'); }
    else { g.addColorStop(0, '#07130c'); g.addColorStop(0.5, '#0c2013'); g.addColorStop(1, '#123222'); }
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    // franjas de corte de pasto
    ctx.globalAlpha = 0.05;
    for (let i = 0; i < 7; i++) {
      if (i % 2) continue;
      const y0 = H * 0.28 + i * H * 0.105;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(W * (0.5 - 0.32 - i * 0.045), y0);
      ctx.lineTo(W * (0.5 + 0.32 + i * 0.045), y0);
      ctx.lineTo(W * (0.5 + 0.36 + (i + 1) * 0.045), y0 + H * 0.105);
      ctx.lineTo(W * (0.5 - 0.36 - (i + 1) * 0.045), y0 + H * 0.105);
      ctx.closePath(); ctx.fill();
    }
    ctx.globalAlpha = 1;
    // resplandor de reflectores
    const rg = ctx.createRadialGradient(W / 2, H * 0.16, 10, W / 2, H * 0.16, W * 0.85);
    rg.addColorStop(0, gold ? 'rgba(255,215,120,0.16)' : 'rgba(200,235,255,0.12)');
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, W, H);
  }

  function arco() {
    // devuelve geometría del arco
    const gw = W * 0.78, gh = H * 0.30;
    const gx = (W - gw) / 2, gy = H * 0.10;
    // red
    ctx.strokeStyle = 'rgba(235,240,235,0.16)';
    ctx.lineWidth = 1;
    const nx = 12, ny = 7;
    for (let i = 1; i < nx; i++) {
      ctx.beginPath(); ctx.moveTo(gx + gw * i / nx, gy); ctx.lineTo(gx + gw * (0.06 + 0.88 * i / nx), gy + gh); ctx.stroke();
    }
    for (let j = 1; j < ny; j++) {
      ctx.beginPath(); ctx.moveTo(gx, gy + gh * j / ny); ctx.lineTo(gx + gw, gy + gh * j / ny); ctx.stroke();
    }
    // palos
    ctx.strokeStyle = '#F2EFE4';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(gx, gy + gh); ctx.lineTo(gx, gy); ctx.lineTo(gx + gw, gy); ctx.lineTo(gx + gw, gy + gh);
    ctx.stroke();
    // línea de gol
    ctx.strokeStyle = 'rgba(242,239,228,0.5)';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(gx - W * 0.08, gy + gh + 2); ctx.lineTo(gx + gw + W * 0.08, gy + gh + 2); ctx.stroke();
    return { gx, gy, gw, gh };
  }

  function pelota(x, y, r, sombraY) {
    if (sombraY !== undefined) {
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.beginPath(); ctx.ellipse(x, sombraY, r * 1.1, r * 0.4, 0, 0, Math.PI * 2); ctx.fill();
    }
    const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.15, x, y, r);
    g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#c9cec9');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#20241f';
    ctx.beginPath(); ctx.arc(x, y, r * 0.22, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(32,36,31,0.5)';
    for (let i = 0; i < 5; i++) {
      const a = i * Math.PI * 2 / 5 - Math.PI / 2;
      ctx.beginPath(); ctx.arc(x + Math.cos(a) * r * 0.66, y + Math.sin(a) * r * 0.66, r * 0.13, 0, Math.PI * 2); ctx.fill();
    }
  }

  function arquero(cx, cy, alto, lean, dive) {
    // lean -1..1 inclina; dive: {dir, t} vuelo
    ctx.save();
    ctx.translate(cx, cy);
    if (dive) {
      ctx.translate(dive.dir * dive.t * alto * 1.5, -Math.sin(dive.t * Math.PI) * alto * 0.45);
      ctx.rotate(dive.dir * dive.t * 1.25);
    } else {
      ctx.rotate((lean || 0) * 0.16);
    }
    const w = alto * 0.26;
    // piernas
    ctx.strokeStyle = '#1c1c22';
    ctx.lineWidth = alto * 0.07; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-w * 0.25, -alto * 0.2); ctx.lineTo(-w * 0.5, 0); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(w * 0.25, -alto * 0.2); ctx.lineTo(w * 0.5, 0); ctx.stroke();
    // pantalón
    ctx.fillStyle = '#2a2a31';
    rRect(-w * 0.55, -alto * 0.36, w * 1.1, alto * 0.18, w * 0.18);
    // torso
    ctx.fillStyle = '#E8B93B';
    rRect(-w / 2, -alto * 0.64, w, alto * 0.32, w * 0.26);
    // cabeza
    ctx.fillStyle = '#D9A066';
    ctx.beginPath(); ctx.arc(0, -alto * 0.75, alto * 0.1, 0, Math.PI * 2); ctx.fill();
    // brazos + guantes
    ctx.strokeStyle = '#E8B93B';
    ctx.lineWidth = alto * 0.065;
    const brazoY = -alto * 0.56;
    const guante = (gx2, gy2) => { ctx.fillStyle = '#F2EFE4'; ctx.beginPath(); ctx.arc(gx2, gy2, alto * 0.05, 0, Math.PI * 2); ctx.fill(); };
    if (dive) {
      ctx.beginPath(); ctx.moveTo(0, brazoY); ctx.lineTo(dive.dir * alto * 0.5, brazoY - alto * 0.35); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, brazoY + alto * 0.06); ctx.lineTo(dive.dir * alto * 0.44, brazoY - alto * 0.18); ctx.stroke();
      guante(dive.dir * alto * 0.5, brazoY - alto * 0.35);
      guante(dive.dir * alto * 0.44, brazoY - alto * 0.18);
    } else {
      ctx.beginPath(); ctx.moveTo(0, brazoY); ctx.lineTo(-alto * 0.32, brazoY - alto * 0.06); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, brazoY); ctx.lineTo(alto * 0.32, brazoY - alto * 0.06); ctx.stroke();
      guante(-alto * 0.32, brazoY - alto * 0.06);
      guante(alto * 0.32, brazoY - alto * 0.06);
    }
    ctx.restore();
  }

  function rRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath(); ctx.fill();
  }

  function barrera(cx, cy, alto, n) {
    for (let i = 0; i < n; i++) {
      const x = cx + (i - (n - 1) / 2) * alto * 0.42;
      ctx.fillStyle = '#8f2f3b';
      rRect(x - alto * 0.14, cy - alto * 0.58, alto * 0.28, alto * 0.46, alto * 0.09);
      ctx.fillStyle = '#D9A066';
      ctx.beginPath(); ctx.arc(x, cy - alto * 0.68, alto * 0.1, 0, Math.PI * 2); ctx.fill();
    }
  }

  // ---------------- núcleo ----------------

  function play(tipo, opts) {
    opts = opts || {};
    montar();
    return new Promise(resolve => {
      overlay.classList.add('activa');
      if (opts.gold) overlay.classList.add('gold'); else overlay.classList.remove('gold');
      requestAnimationFrame(() => {
        medir();
        nameEl.textContent = INFO[tipo].n;
        subEl.textContent = opts.ctx || '';
        resultEl.className = 'mg-result';
        resultEl.textContent = '';
        hintEl.innerHTML = '<p>' + INFO[tipo].i + '</p><p class="mg-cta">TOCÁ PARA EMPEZAR</p>';
        hintEl.classList.add('vis');

        let arrancado = false;
        game = {
          onTap() {
            if (arrancado) return;
            arrancado = true;
            hintEl.classList.remove('vis');
            U.vibrate(10);
            iniciarJuego(tipo, opts, res => {
              // resultado final
              mostrarResultado(res, () => {
                cancelAnimationFrame(raf);
                overlay.classList.remove('activa');
                game = null;
                resolve(res);
              });
            });
          }
        };
        // dibujar fondo estático mientras espera
        fondo(opts.gold); arco();
      });
    });
  }

  function mostrarResultado(res, fin) {
    U.vibrate(res.score >= 0.6 ? [30, 40, 60] : 60);
    resultEl.textContent = res.label;
    resultEl.className = 'mg-result vis ' + (res.score >= 0.6 ? 'bien' : (res.score >= 0.4 ? 'medio' : 'mal'));
    setTimeout(fin, 1300);
  }

  function loop(fn) {
    let last = performance.now();
    function tick(now) {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      fn(dt);
      raf = requestAnimationFrame(tick);
    }
    raf = requestAnimationFrame(tick);
  }

  function iniciarJuego(tipo, opts, done) {
    cancelAnimationFrame(raf);
    const dif = U.clamp(opts.dif === undefined ? 0.5 : opts.dif, 0, 1);
    const J = JUEGOS[tipo];
    const st = J.init(dif, opts);
    let terminado = false;
    game = {
      onTap(x, y) { if (!terminado) J.tap(st, x, y); }
    };
    loop(dt => {
      const res = J.frame(st, dt, opts);
      if (res && !terminado) {
        terminado = true;
        setTimeout(() => { cancelAnimationFrame(raf); done(res); }, 500);
      }
    });
  }

  // ---------------- juegos ----------------

  const JUEGOS = {};

  // ---- PENAL ----
  JUEGOS.penal = {
    init(dif) {
      return {
        fase: 'mira', t: 0, dif,
        vel: 2.0 + dif * 1.6, velB: 2.9 + dif * 2.2,
        mira: null, power: null, anim: 0, resultado: null,
        keeper: { lean: 0, dive: null }
      };
    },
    tap(st) {
      if (st.fase === 'mira') {
        st.miraLock = { mx: st.mx, my: st.my };
        st.fase = 'power'; st.t = 0;
        U.vibrate(8);
      } else if (st.fase === 'power') {
        st.power = st.pv;
        st.fase = 'tiro'; st.anim = 0;
        resolverPenal(st);
        U.vibrate(15);
      }
    },
    frame(st, dt) {
      st.t += dt;
      fondo();
      const A = arco();
      const ballX = W / 2, ballY = H * 0.86, r = W * 0.045;

      if (st.fase === 'mira' || st.fase === 'power') {
        arquero(A.gx + A.gw / 2, A.gy + A.gh, A.gh * 0.72, Math.sin(st.t * 2.2) * 0.4);
        pelota(ballX, ballY, r, ballY + r * 0.9);
        // reticle
        if (st.fase === 'mira') {
          st.mx = 0.5 + 0.44 * Math.sin(st.t * st.vel);
          st.my = 0.5 + 0.4 * Math.sin(st.t * st.velB + 1.3);
        }
        const rx = A.gx + A.gw * (st.miraLock ? st.miraLock.mx : st.mx);
        const ry = A.gy + A.gh * (st.miraLock ? st.miraLock.my : st.my);
        ctx.strokeStyle = st.fase === 'mira' ? '#86C5E8' : '#F2EFE4';
        ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(rx, ry, W * 0.035, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(rx - W * 0.05, ry); ctx.lineTo(rx + W * 0.05, ry); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(rx, ry - W * 0.05); ctx.lineTo(rx, ry + W * 0.05); ctx.stroke();

        if (st.fase === 'power') {
          st.pv = 0.5 + 0.5 * Math.sin(st.t * st.velB * 1.35 - Math.PI / 2);
          dibujarBarraPower(st.pv);
        }
      } else if (st.fase === 'tiro') {
        st.anim = Math.min(1, st.anim + dt * 2.6);
        const k = st.anim;
        const tx = A.gx + A.gw * st.tiro.x, ty = A.gy + A.gh * st.tiro.y;
        const bx = U.lerp(ballX, tx, k);
        const by = U.lerp(ballY, ty, k) - Math.sin(k * Math.PI) * H * 0.05;
        if (st.keeper.dive) st.keeper.dive.t = Math.min(1, k * 1.15);
        arquero(A.gx + A.gw / 2, A.gy + A.gh, A.gh * 0.72, 0, st.keeper.dive);
        pelota(bx, by, r * (1 - k * 0.45));
        if (k >= 1) return st.resultado;
      }
      return null;
    }
  };

  function dibujarBarraPower(v) {
    const bw = W * 0.09, bh = H * 0.4, bx = W - bw - 14, by = H * 0.3;
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    rRect(bx, by, bw, bh, 8);
    // zona ideal
    ctx.fillStyle = 'rgba(134,197,232,0.3)';
    rRect(bx, by + bh * 0.12, bw, bh * 0.3, 6);
    // aguja
    const yv = by + bh * (1 - v);
    ctx.fillStyle = v > 0.58 && v < 0.9 ? '#86C5E8' : '#E4573D';
    rRect(bx - 4, yv - 3, bw + 8, 6, 3);
    ctx.font = '700 11px system-ui';
    ctx.fillStyle = '#F2EFE4';
    ctx.textAlign = 'center';
    ctx.fillText('POTENCIA', bx + bw / 2, by - 8);
  }

  function resolverPenal(st, rapido) {
    const mx = st.miraLock.mx, my = st.miraLock.my;
    const power = st.power;
    // qué tan al ángulo
    const esquina = Math.min(1, (Math.abs(mx - 0.5) * 2) * 0.7 + (my < 0.42 ? 0.4 : my > 0.75 ? 0.15 : 0));
    const powerOk = power > 0.55 && power < 0.92;
    const powerAlto = power >= 0.92;

    let missP = 0;
    if (powerAlto) missP += 0.3 + (esquina > 0.75 ? 0.25 : 0);
    if (esquina > 0.9) missP += 0.15;
    if (power < 0.35) missP += 0.05;

    const dir = mx < 0.45 ? -1 : mx > 0.55 ? 1 : 0;
    const adivina = U.chance(dir === 0 ? 0.72 : 0.42);
    const diveDir = adivina ? (dir === 0 ? (U.chance(0.5) ? -1 : 1) * 0.15 : dir) : (dir === 0 ? 1 : -dir);
    st.keeper.dive = { dir: typeof diveDir === 'number' ? diveDir : 0, t: 0 };

    let label, score, x = mx, y = my;
    if (U.chance(missP)) {
      const alPalo = U.chance(0.45);
      label = alPalo ? '¡AL PALO!' : 'AFUERA';
      score = alPalo ? 0.25 : 0.05;
      x = mx < 0.5 ? -0.06 : 1.06; y = Math.min(my, 0.3);
      if (alPalo) { x = mx < 0.5 ? 0.005 : 0.995; }
    } else {
      let saveP;
      if (adivina && dir !== 0) saveP = U.clamp(0.78 - esquina * 0.72 - (powerOk ? 0.1 : 0), 0.05, 0.85);
      else if (dir === 0) saveP = U.clamp(0.5 - (power > 0.75 ? 0.2 : 0), 0.1, 0.6);
      else saveP = 0.06;
      if (U.chance(saveP)) { label = 'ATAJADO'; score = 0.3; }
      else { label = esquina > 0.6 ? '¡GOLAZO AL ÁNGULO!' : '¡GOL!'; score = 0.62 + esquina * 0.33 + (powerOk ? 0.05 : 0); }
    }
    st.tiro = { x, y };
    st.resultado = { score: U.clamp(score, 0, 1), label };
  }

  // ---- ATAJADA (arquero) ----
  JUEGOS.atajada = {
    init(dif) {
      const zonas = [];
      for (let f = 0; f < 2; f++) for (let c = 0; c < 3; c++) zonas.push({ f, c });
      return {
        fase: 'espera', t: 0, dif,
        delay: 0.7 + U.r() * 0.9,
        target: U.pick(zonas),
        vuelo: 0.62 - dif * 0.22,
        tapZona: null, resultado: null, anim: 0, dive: null
      };
    },
    tap(st, x, y) {
      if (st.fase === 'resu') return;
      const A = st.A; if (!A) return;
      const c = U.clamp(Math.floor((x - A.gx) / (A.gw / 3)), 0, 2);
      const f = U.clamp(Math.floor((y - A.gy) / (A.gh / 2)), 0, 1);
      if (st.fase === 'espera') {
        // se tiró antes
        st.tapZona = { f, c, temprano: true };
        st.fase = 'vuelo'; st.t = 0;
      } else if (st.fase === 'vuelo' && !st.tapZona) {
        st.tapZona = { f, c, tiempo: st.t };
        U.vibrate(12);
      }
    },
    frame(st, dt) {
      st.t += dt;
      fondo();
      const A = arco(); st.A = A;
      // grilla de zonas
      ctx.strokeStyle = 'rgba(134,197,232,0.25)';
      ctx.lineWidth = 1.5;
      for (let i = 1; i < 3; i++) { ctx.beginPath(); ctx.moveTo(A.gx + A.gw * i / 3, A.gy); ctx.lineTo(A.gx + A.gw * i / 3, A.gy + A.gh); ctx.stroke(); }
      ctx.beginPath(); ctx.moveTo(A.gx, A.gy + A.gh / 2); ctx.lineTo(A.gx + A.gw, A.gy + A.gh / 2); ctx.stroke();

      const shooterX = W / 2, shooterY = H * 0.88;
      const tx = A.gx + A.gw * (st.target.c / 3 + 1 / 6);
      const ty = A.gy + A.gh * (st.target.f / 2 + 1 / 4);

      if (st.fase === 'espera') {
        // rival tomando carrera
        const runT = Math.min(1, st.t / st.delay);
        ctx.fillStyle = '#8f2f3b';
        rRect(shooterX - W * 0.035 + runT * 6, shooterY - H * 0.09, W * 0.07, H * 0.075, 8);
        ctx.fillStyle = '#D9A066';
        ctx.beginPath(); ctx.arc(shooterX + runT * 6, shooterY - H * 0.1, W * 0.022, 0, Math.PI * 2); ctx.fill();
        pelota(shooterX, shooterY, W * 0.04, shooterY + 10);
        if (st.t >= st.delay) { st.fase = 'vuelo'; st.t = 0; }
        if (st.tapZona) { st.fase = 'vuelo'; st.t = 0; } // se movió antes
      } else if (st.fase === 'vuelo') {
        const k = Math.min(1, st.t / st.vuelo);
        const bx = U.lerp(shooterX, tx, k);
        const by = U.lerp(shooterY, ty, k) - Math.sin(k * Math.PI) * H * 0.04;
        pelota(bx, by, W * 0.04 * (1 - k * 0.4));
        // marcar la zona tocada
        if (st.tapZona) {
          ctx.fillStyle = 'rgba(134,197,232,0.22)';
          ctx.fillRect(A.gx + A.gw * st.tapZona.c / 3, A.gy + A.gh * st.tapZona.f / 2, A.gw / 3, A.gh / 2);
        }
        if (k >= 1) {
          st.fase = 'resu'; st.anim = 0;
          st.resultado = resolverAtajada(st);
          st.dive = { dir: (st.tapZona ? (st.tapZona.c - 1) : 0) || 0.15, t: 0 };
        }
      } else if (st.fase === 'resu') {
        st.anim = Math.min(1, st.anim + dt * 2.4);
        if (st.dive) st.dive.t = st.anim;
        pelota(tx, ty, W * 0.028);
        arquero(A.gx + A.gw / 2, A.gy + A.gh, A.gh * 0.72, 0, st.dive);
        if (st.anim >= 1) return st.resultado;
        return null;
      }
      if (st.fase !== 'resu') arquero(A.gx + A.gw / 2, A.gy + A.gh, A.gh * 0.72, Math.sin(st.t * 3) * 0.3);
      return null;
    }
  };

  function resolverAtajada(st) {
    const tz = st.tapZona;
    if (!tz) return { score: 0.08, label: 'GOL RIVAL · te quedaste' };
    if (tz.temprano) return { score: 0.15, label: 'TE MOVISTE ANTES · GOL' };
    const exacto = tz.f === st.target.f && tz.c === st.target.c;
    const cerca = Math.abs(tz.c - st.target.c) + Math.abs(tz.f - st.target.f) === 1;
    if (exacto) return { score: 0.95, label: '¡ATAJADÓN!' };
    if (cerca) return { score: 0.5, label: 'LA ROZASTE · CÓRNER' };
    return { score: 0.1, label: 'GOL RIVAL · al otro palo' };
  }

  // ---- TIRO LIBRE ----
  JUEGOS.tiroLibre = {
    init(dif) {
      return {
        fase: 'comba', t: 0, dif,
        vel: 1.9 + dif * 1.5,
        comba: null, power: null, anim: 0
      };
    },
    tap(st) {
      if (st.fase === 'comba') { st.comba = st.cv; st.fase = 'power'; st.t = 0; U.vibrate(8); }
      else if (st.fase === 'power') {
        st.power = st.pv; st.fase = 'tiro'; st.anim = 0;
        resolverTiroLibre(st); U.vibrate(15);
      }
    },
    frame(st, dt) {
      st.t += dt;
      fondo();
      const A = arco();
      const ballX = W * 0.62, ballY = H * 0.84, r = W * 0.042;
      // barrera
      barrera(W * 0.52, H * 0.62, H * 0.13, 4);
      arquero(A.gx + A.gw * 0.32, A.gy + A.gh, A.gh * 0.7, 0, st.dive);

      if (st.fase === 'comba' || st.fase === 'power') {
        pelota(ballX, ballY, r, ballY + r);
        // indicador de comba
        if (st.fase === 'comba') st.cv = Math.sin(st.t * st.vel); // -1..1
        const cv = st.comba === null ? st.cv : st.comba;
        ctx.strokeStyle = st.fase === 'comba' ? '#86C5E8' : 'rgba(242,239,228,0.8)';
        ctx.lineWidth = 3;
        ctx.setLineDash([6, 7]);
        ctx.beginPath();
        ctx.moveTo(ballX, ballY - r * 2);
        ctx.quadraticCurveTo(ballX + cv * W * 0.34, H * 0.5, ballX - cv * W * 0.1 - (1 - Math.abs(cv)) * W * 0.06, A.gy + A.gh * 0.45);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.font = '700 11px system-ui';
        ctx.fillStyle = '#F2EFE4'; ctx.textAlign = 'center';
        ctx.fillText('COMBA', ballX, ballY + r * 2.6);
        if (st.fase === 'power') { st.pv = 0.5 + 0.5 * Math.sin(st.t * (st.vel * 1.7) - Math.PI / 2); dibujarBarraPower(st.pv); }
      } else if (st.fase === 'tiro') {
        st.anim = Math.min(1, st.anim + dt * 2.1);
        const k = st.anim;
        const tx = A.gx + A.gw * st.tiro.x, ty = A.gy + A.gh * st.tiro.y;
        const cpx = ballX + (st.comba || 0) * W * 0.36;
        const bx = (1 - k) * (1 - k) * ballX + 2 * (1 - k) * k * cpx + k * k * tx;
        const by = (1 - k) * (1 - k) * ballY + 2 * (1 - k) * k * H * 0.42 + k * k * ty;
        if (st.dive) st.dive.t = Math.min(1, Math.max(0, (k - 0.4) * 1.9));
        pelota(bx, by, r * (1 - k * 0.4));
        if (k >= 1) return st.resultado;
      }
      return null;
    }
  };

  function resolverTiroLibre(st) {
    const comba = st.comba, power = st.power;
    const combaAbs = Math.abs(comba);
    const powerOk = power > 0.5 && power < 0.88;
    // poca comba y poca potencia: la barrera la come
    let label, score, x, y;
    if (combaAbs < 0.3 && power < 0.7) {
      label = 'A LA BARRERA'; score = 0.1; x = 0.38; y = 0.85;
    } else if (power >= 0.93) {
      label = U.chance(0.4) ? '¡AL TRAVESAÑO!' : 'POR ARRIBA';
      score = label === '¡AL TRAVESAÑO!' ? 0.3 : 0.08;
      x = 0.7; y = label === '¡AL TRAVESAÑO!' ? 0.02 : -0.15;
    } else {
      const calidad = combaAbs * 0.6 + (powerOk ? 0.4 : 0.12);
      const dive = U.chance(0.5 - combaAbs * 0.25);
      st.dive = { dir: comba > 0 ? 1 : -1, t: 0 };
      if (dive && U.chance(0.5)) { label = 'ATAJADO CON LO JUSTO'; score = 0.35; x = comba > 0 ? 0.12 : 0.85; y = 0.4; }
      else if (U.chance(U.clamp(1 - calidad, 0.08, 0.6))) { label = 'CERCA DEL PALO'; score = 0.2; x = comba > 0 ? -0.05 : 1.05; y = 0.35; }
      else { label = combaAbs > 0.6 ? '¡GOLAZO DE COMBA!' : '¡GOL DE TIRO LIBRE!'; score = 0.7 + calidad * 0.28; x = comba > 0 ? 0.08 : 0.9; y = 0.22; }
    }
    st.tiro = { x, y };
    st.resultado = { score: U.clamp(score, 0, 1), label };
  }

  // ---- MANO A MANO ----
  JUEGOS.manoAMano = {
    init(dif) {
      return {
        fase: 'avance', t: 0, dif,
        commitT: 0.9 + U.r() * 1.1,
        ventana: 0.5 - dif * 0.2,
        keeperDir: U.chance(0.5) ? -1 : 1,
        tap: null, anim: 0
      };
    },
    tap(st, x) {
      if (st.fase === 'avance') { st.tap = { lado: x < W / 2 ? -1 : 1, antes: true }; }
      else if (st.fase === 'commit' && !st.tap) { st.tap = { lado: x < W / 2 ? -1 : 1, t: st.t }; U.vibrate(12); }
    },
    frame(st, dt) {
      st.t += dt;
      fondo();
      const A = arco();
      const prog = st.fase === 'avance' ? Math.min(1, st.t / st.commitT) : 1;
      const ballY = U.lerp(H * 0.88, H * 0.66, prog);
      const kY = A.gy + A.gh, kH = A.gh * 0.72;

      // guías izquierda/derecha
      ctx.globalAlpha = 0.25;
      ctx.fillStyle = '#86C5E8';
      ctx.font = '800 13px system-ui'; ctx.textAlign = 'center';
      ctx.fillText('◀ PALO IZQUIERDO', W * 0.25, H * 0.55);
      ctx.fillText('PALO DERECHO ▶', W * 0.75, H * 0.55);
      ctx.globalAlpha = 1;

      if (st.fase === 'avance') {
        arquero(A.gx + A.gw / 2, kY, kH, Math.sin(st.t * 5) * 0.5);
        pelota(W / 2, ballY, W * 0.04, ballY + 8);
        if (st.tap) { // tocó antes de tiempo
          st.fase = 'resu'; st.anim = 0;
          st.resultado = U.chance(0.3)
            ? { score: 0.65, label: 'GOL (el arquero dudó)' }
            : { score: 0.2, label: 'TE LA ADIVINÓ' };
          st.dive = { dir: st.tap.lado, t: 0 };
          return null;
        }
        if (st.t >= st.commitT) { st.fase = 'commit'; st.t = 0; U.vibrate([15, 30, 15]); }
      } else if (st.fase === 'commit') {
        // arquero YA se tiró
        st.dive = st.dive || { dir: st.keeperDir, t: 0 };
        st.dive.t = Math.min(1, st.t / 0.5);
        arquero(A.gx + A.gw / 2, kY, kH, 0, st.dive);
        pelota(W / 2, H * 0.66, W * 0.04, H * 0.66 + 8);
        // destello
        if (st.t < 0.18) {
          ctx.fillStyle = 'rgba(242,239,228,' + (0.25 * (1 - st.t / 0.18)) + ')';
          ctx.fillRect(0, 0, W, H);
        }
        if (st.tap || st.t > st.ventana + 0.15) {
          st.fase = 'resu'; st.anim = 0;
          if (!st.tap) st.resultado = { score: 0.15, label: 'DUDASTE Y TE LA SACÓ' };
          else if (st.tap.lado === -st.keeperDir && st.tap.t <= st.ventana) st.resultado = { score: 0.92, label: '¡GOLAZO! LO SENTASTE' };
          else if (st.tap.lado === -st.keeperDir) st.resultado = { score: 0.45, label: 'GOL... pero casi llega' };
          else st.resultado = { score: 0.12, label: 'SE LA TIRASTE AL CUERPO' };
        }
      } else if (st.fase === 'resu') {
        st.anim = Math.min(1, st.anim + dt * 2.2);
        if (st.dive) { st.dive.t = Math.min(1, st.dive.t + dt * 2); arquero(A.gx + A.gw / 2, kY, kH, 0, st.dive); }
        const lado = st.tap ? st.tap.lado : 0;
        const tx = A.gx + A.gw * (0.5 + lado * 0.38);
        pelota(U.lerp(W / 2, tx, st.anim), U.lerp(H * 0.66, A.gy + A.gh * 0.75, st.anim), W * 0.035);
        if (st.anim >= 1) return st.resultado;
      }
      return null;
    }
  };

  // ---- CABEZAZO ----
  JUEGOS.cabezazo = {
    init(dif) {
      return {
        fase: 'vuelo', t: 0, dif,
        dur: 1.5 - dif * 0.45,
        tapT: null, anim: 0
      };
    },
    tap(st) {
      if (st.fase === 'vuelo' && st.tapT === null) { st.tapT = st.t; U.vibrate(12); }
    },
    frame(st, dt) {
      st.t += dt;
      fondo();
      const A = arco();
      arquero(A.gx + A.gw * 0.6, A.gy + A.gh, A.gh * 0.7, Math.sin(st.t * 3) * 0.3);
      // zona de salto
      const zx = W * 0.42, zy = H * 0.62, zr = W * 0.085;
      ctx.strokeStyle = 'rgba(134,197,232,0.85)';
      ctx.lineWidth = 3;
      ctx.setLineDash([7, 6]);
      ctx.beginPath(); ctx.arc(zx, zy, zr, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);

      if (st.fase === 'vuelo') {
        const k = Math.min(1, st.t / st.dur);
        // centro desde la derecha
        const bx = U.lerp(W * 1.05, W * 0.2, k);
        const by = H * 0.62 - Math.sin(k * Math.PI) * H * 0.3;
        pelota(bx, by, W * 0.04);
        if (st.tapT !== null || k >= 1) {
          st.fase = 'resu'; st.anim = 0;
          st.resultado = resolverCabezazo(st, k);
          st.impact = { x: bx, y: by };
        }
      } else {
        st.anim = Math.min(1, st.anim + dt * 2.4);
        const tx = A.gx + A.gw * st.tiro.x, ty = A.gy + A.gh * st.tiro.y;
        pelota(U.lerp(st.impact.x, tx, st.anim), U.lerp(st.impact.y, ty, st.anim), W * 0.035);
        if (st.anim >= 1) return st.resultado;
      }
      return null;
    }
  };

  function resolverCabezazo(st, k) {
    if (st.tapT === null) { st.tiro = { x: 1.2, y: 0.9 }; return { score: 0.05, label: 'SE TE PASÓ POR ARRIBA' }; }
    // el punto ideal es cuando la pelota cruza la zona (~k 0.62..0.78)
    const kTap = Math.min(1, st.tapT / st.dur);
    const err = Math.abs(kTap - 0.7);
    if (err < 0.045) { st.tiro = { x: 0.12, y: 0.25 }; return { score: 0.95, label: '¡FRENTAZO AL ÁNGULO!' }; }
    if (err < 0.1) { st.tiro = { x: 0.2, y: 0.55 }; return { score: U.chance(0.6) ? 0.75 : 0.4, label: '¡CABEZAZO FIRME!' }; }
    if (err < 0.18) { st.tiro = { x: 0.55, y: 0.5 }; return { score: 0.3, label: 'AL CUERPO DEL ARQUERO' }; }
    st.tiro = { x: kTap < 0.7 ? -0.1 : 1.15, y: 0.4 };
    return { score: 0.1, label: 'MAL CONECTADO' };
  }

  // ---- TANDA DE PENALES (3 tiros rápidos) ----
  JUEGOS.penales = {
    init(dif) {
      return {
        fase: 'mira', t: 0, dif, tiroN: 0, goles: 0,
        vel: 2.6 + dif * 1.9,
        marcas: [], anim: 0
      };
    },
    tap(st) {
      if (st.fase === 'mira') {
        st.miraLock = { mx: st.mx, my: st.my };
        st.power = 0.72 + (U.r() - 0.5) * 0.1;
        st.fase = 'tiro'; st.anim = 0;
        resolverPenal(st, true);
        U.vibrate(15);
      }
    },
    frame(st, dt) {
      st.t += dt;
      fondo();
      const A = arco();
      const ballX = W / 2, ballY = H * 0.86, r = W * 0.045;

      // marcador de tanda
      ctx.font = '800 16px system-ui'; ctx.textAlign = 'center';
      for (let i = 0; i < 3; i++) {
        const m = st.marcas[i];
        ctx.fillStyle = m === undefined ? 'rgba(242,239,228,0.25)' : (m ? '#69D08C' : '#E4573D');
        ctx.beginPath(); ctx.arc(W / 2 + (i - 1) * 34, H * 0.965, 9, 0, Math.PI * 2); ctx.fill();
      }

      if (st.fase === 'mira') {
        arquero(A.gx + A.gw / 2, A.gy + A.gh, A.gh * 0.72, Math.sin(st.t * 2.5) * 0.45);
        pelota(ballX, ballY, r, ballY + r);
        st.mx = 0.5 + 0.45 * Math.sin(st.t * st.vel);
        st.my = 0.5 + 0.4 * Math.sin(st.t * st.vel * 1.37 + 0.8);
        const rx = A.gx + A.gw * st.mx, ry = A.gy + A.gh * st.my;
        ctx.strokeStyle = '#86C5E8'; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(rx, ry, W * 0.035, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(rx - W * 0.05, ry); ctx.lineTo(rx + W * 0.05, ry); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(rx, ry - W * 0.05); ctx.lineTo(rx, ry + W * 0.05); ctx.stroke();
      } else if (st.fase === 'tiro') {
        st.anim = Math.min(1, st.anim + dt * 2.8);
        const k = st.anim;
        const tx = A.gx + A.gw * st.tiro.x, ty = A.gy + A.gh * st.tiro.y;
        if (st.keeper && st.keeper.dive) st.keeper.dive.t = Math.min(1, k * 1.1);
        arquero(A.gx + A.gw / 2, A.gy + A.gh, A.gh * 0.72, 0, st.keeper && st.keeper.dive);
        pelota(U.lerp(ballX, tx, k), U.lerp(ballY, ty, k) - Math.sin(k * Math.PI) * H * 0.05, r * (1 - k * 0.4));
        if (k >= 1) {
          const golEste = st.resultado.score >= 0.6;
          st.marcas.push(golEste);
          if (golEste) st.goles++;
          st.tiroN++;
          if (st.tiroN >= 3) {
            const mapa = [0.08, 0.4, 0.72, 1];
            return { score: mapa[st.goles], label: st.goles >= 3 ? '¡TANDA PERFECTA!' : st.goles + ' DE 3 · ' + (st.goles >= 2 ? 'CUMPLISTE' : 'NOCHE DURA') };
          }
          st.fase = 'mira'; st.t = 0; st.miraLock = null; st.keeper = { };
        }
      }
      return null;
    }
  };

  // parche: resolverPenal usa st.keeper — asegurar que exista en penales
  const _initPenales = JUEGOS.penales.init;
  JUEGOS.penales.init = function (dif) {
    const st = _initPenales(dif);
    st.keeper = {};
    return st;
  };

  window.MG = { play, INFO };
})();
