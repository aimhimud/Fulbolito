/* ============================================================
   FULBOLITO — minigames.js · v3 "AAA"
   Escena de estadio con tribuna, reflectores y perspectiva.
   Cámara con shake + zoom, slow-motion, hit-stop, partículas,
   estela de pelota, red que ondula y sonido sintetizado.
   MG.play(tipo, {dif, gold, ctx, equipo:{c1,c2}}) -> Promise({score,label})
   ============================================================ */
(function () {
  'use strict';

  const INFO = {
    penal:     { n: 'PENAL',            i: 'Tocá para fijar la mira. Tocá de nuevo para la potencia. Los ángulos valen más… y perdonan menos.' },
    atajada:   { n: 'ATAJADA',          i: 'Leé el remate y tocá la zona del arco donde va la pelota. Tenés un instante, no más.' },
    tiroLibre: { n: 'TIRO LIBRE',       i: 'Fijá la comba con un toque y la potencia con otro. La barrera tapa el palo cercano.' },
    manoAMano: { n: 'MANO A MANO',      i: 'Encarás solo. Cuando el arquero se tire a un palo, tocá el OTRO lado. Ni antes, ni después.' },
    cabezazo:  { n: 'CABEZAZO',         i: 'Viene el centro. Tocá justo cuando la pelota entra al círculo de salto.' },
    penales:   { n: 'TANDA DE PENALES', i: 'Tres penales, una mira que no perdona. La historia se escribe desde los doce pasos.' }
  };

  // ================= AUDIO SINTETIZADO =================

  const SFX = {
    ctx: null, master: null,
    init() {
      if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
      try {
        this.ctx = new (window.AudioContext || window.webkitAudioContext)();
        this.master = this.ctx.createGain();
        this.master.gain.value = 0.5;
        this.master.connect(this.ctx.destination);
      } catch (e) { this.ctx = null; }
    },
    _noise(dur) {
      const c = this.ctx;
      const buf = c.createBuffer(1, c.sampleRate * dur, c.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const src = c.createBufferSource(); src.buffer = buf;
      return src;
    },
    _env(gain, t0, a, peak, dur) {
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(peak, t0 + a);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    },
    kick() {
      if (!this.ctx) return;
      try {
        const c = this.ctx, t = c.currentTime;
        const o = c.createOscillator(), g = c.createGain();
        o.type = 'sine'; o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(38, t + 0.12);
        this._env(g, t, 0.004, 0.9, 0.16);
        o.connect(g); g.connect(this.master); o.start(t); o.stop(t + 0.18);
        const n = this._noise(0.08), ng = c.createGain(), f = c.createBiquadFilter();
        f.type = 'lowpass'; f.frequency.value = 900;
        this._env(ng, t, 0.002, 0.35, 0.07);
        n.connect(f); f.connect(ng); ng.connect(this.master); n.start(t);
      } catch (e) {}
    },
    whistle() {
      if (!this.ctx) return;
      try {
        const c = this.ctx, t = c.currentTime;
        [[0, 0.09], [0.13, 0.16]].forEach(par => {
          const o = c.createOscillator(), g = c.createGain();
          o.type = 'square'; o.frequency.value = 2350;
          const v = c.createOscillator(), vg = c.createGain();
          v.type = 'sine'; v.frequency.value = 34; vg.gain.value = 90;
          v.connect(vg); vg.connect(o.frequency);
          this._env(g, t + par[0], 0.01, 0.06, par[1]);
          o.connect(g); g.connect(this.master);
          o.start(t + par[0]); o.stop(t + par[0] + par[1] + 0.03);
          v.start(t + par[0]); v.stop(t + par[0] + par[1] + 0.03);
        });
      } catch (e) {}
    },
    palo() {
      if (!this.ctx) return;
      try {
        const c = this.ctx, t = c.currentTime;
        [523, 1247, 1830].forEach((fr, i) => {
          const o = c.createOscillator(), g = c.createGain();
          o.type = 'triangle'; o.frequency.setValueAtTime(fr, t); o.frequency.exponentialRampToValueAtTime(fr * 0.98, t + 0.3);
          this._env(g, t, 0.002, 0.22 / (i + 1), 0.35);
          o.connect(g); g.connect(this.master); o.start(t); o.stop(t + 0.4);
        });
      } catch (e) {}
    },
    roar() {
      if (!this.ctx) return;
      try {
        const c = this.ctx, t = c.currentTime;
        const n = this._noise(1.8), g = c.createGain(), f = c.createBiquadFilter();
        f.type = 'bandpass'; f.frequency.setValueAtTime(500, t); f.frequency.linearRampToValueAtTime(900, t + 0.5); f.Q.value = 0.6;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.4, t + 0.12);
        g.gain.setValueAtTime(0.4, t + 0.8);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 1.8);
        n.connect(f); f.connect(g); g.connect(this.master); n.start(t);
      } catch (e) {}
    },
    murmullo() {
      if (!this.ctx) return;
      try {
        const c = this.ctx, t = c.currentTime;
        const n = this._noise(1), g = c.createGain(), f = c.createBiquadFilter();
        f.type = 'lowpass'; f.frequency.setValueAtTime(600, t); f.frequency.linearRampToValueAtTime(250, t + 0.9);
        this._env(g, t, 0.1, 0.22, 1);
        n.connect(f); f.connect(g); g.connect(this.master); n.start(t);
      } catch (e) {}
    },
    atajadaSfx() {
      if (!this.ctx) return;
      try {
        const c = this.ctx, t = c.currentTime;
        const n = this._noise(0.12), g = c.createGain(), f = c.createBiquadFilter();
        f.type = 'highpass'; f.frequency.value = 1200;
        this._env(g, t, 0.003, 0.3, 0.1);
        n.connect(f); f.connect(g); g.connect(this.master); n.start(t);
      } catch (e) {}
    }
  };

  // ================= MONTAJE =================

  let overlay = null, canvas = null, ctx = null, hintEl = null, nameEl = null, resultEl = null, subEl = null;
  let W = 0, H = 0, raf = 0, game = null, dpr = 1;
  let crowdCv = null, crowdFlashes = [];

  function montar() {
    if (overlay) return;
    overlay = document.createElement('div');
    overlay.className = 'mg';
    overlay.innerHTML =
      '<div class="mg-top"><span class="mg-name" id="mg-name"></span><span class="mg-sub" id="mg-sub"></span></div>' +
      '<canvas id="mg-canvas"></canvas>' +
      '<div class="mg-hint" id="mg-hint"></div>' +
      '<div class="mg-result" id="mg-result"></div>' +
      '<div class="mg-flash" id="mg-flash"></div>';
    document.body.appendChild(overlay);
    canvas = overlay.querySelector('#mg-canvas');
    ctx = canvas.getContext('2d');
    hintEl = overlay.querySelector('#mg-hint');
    nameEl = overlay.querySelector('#mg-name');
    subEl = overlay.querySelector('#mg-sub');
    resultEl = overlay.querySelector('#mg-result');
    canvas.addEventListener('pointerdown', e => {
      e.preventDefault();
      SFX.init();
      if (game && game.onTap) {
        const r = canvas.getBoundingClientRect();
        game.onTap(e.clientX - r.left, e.clientY - r.top);
      }
    }, { passive: false });
  }

  function medir() {
    const r = overlay.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = r.width; H = r.height - 96;
    canvas.width = W * dpr; canvas.height = H * dpr;
    canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    construirTribuna();
  }

  // ================= CÁMARA / TIEMPO / PARTÍCULAS =================

  const cam = { shake: 0, zoom: 1, zoomT: 1, zx: 0, zy: 0 };
  let stopT = 0, slowT = 0, slowF = 1;

  function shake(a) { cam.shake = Math.max(cam.shake, a); }
  function hitStop(ms) { stopT = ms / 1000; }
  function slowmo(factor, durReal) { slowF = factor; slowT = durReal; }
  function zoomHacia(z, x, y) { cam.zoomT = z; cam.zx = x; cam.zy = y; }

  let parts = [];
  function emit(n, x, y, opts) {
    opts = opts || {};
    for (let i = 0; i < n; i++) {
      if (parts.length > 140) parts.shift();
      const a = (opts.ang !== undefined ? opts.ang : Math.random() * Math.PI * 2) + (Math.random() - 0.5) * (opts.spread || 6.3);
      const v = (opts.v || 60) * (0.4 + Math.random() * 0.9);
      parts.push({
        x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (opts.up || 0),
        vida: opts.vida || 0.5, t: 0,
        r: (opts.r || 2.2) * (0.6 + Math.random() * 0.8),
        c: opts.c || '#9adfb2', grav: opts.grav !== undefined ? opts.grav : 240
      });
    }
  }
  function dibujarParts(dt) {
    parts = parts.filter(p => (p.t += dt) < p.vida);
    parts.forEach(p => {
      p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.grav * dt;
      ctx.globalAlpha = Math.max(0, 1 - p.t / p.vida);
      ctx.fillStyle = p.c;
      ctx.fillRect(p.x - p.r / 2, p.y - p.r / 2, p.r, p.r);
    });
    ctx.globalAlpha = 1;
  }

  // estela de pelota
  let trail = [];
  function trailPush(x, y, r) { trail.push({ x, y, r }); if (trail.length > 9) trail.shift(); }
  function trailDraw() {
    trail.forEach((t, i) => {
      ctx.globalAlpha = (i / trail.length) * 0.3;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(t.x, t.y, t.r * (0.5 + i / trail.length * 0.5), 0, Math.PI * 2); ctx.fill();
    });
    ctx.globalAlpha = 1;
  }
  function trailReset() { trail = []; }

  // red que ondula
  let netHit = null;
  function golpearRed(x, y) { netHit = { x, y, t: 0 }; }

  // ================= ESCENA =================

  function construirTribuna() {
    crowdCv = document.createElement('canvas');
    crowdCv.width = Math.ceil(W * dpr); crowdCv.height = Math.ceil(H * 0.26 * dpr);
    const c = crowdCv.getContext('2d');
    c.scale(dpr, dpr);
    const hh = H * 0.26;
    const grad = c.createLinearGradient(0, 0, 0, hh);
    grad.addColorStop(0, '#0a0c12'); grad.addColorStop(1, '#11141c');
    c.fillStyle = grad; c.fillRect(0, 0, W, hh);
    // gente: puntitos apagados en filas
    const paleta = ['#2a3040', '#343b4e', '#3d3040', '#2f3a35', '#403636', '#37414f'];
    for (let fila = 0; fila < 14; fila++) {
      const y = 6 + fila * (hh - 10) / 14;
      for (let x = 3; x < W; x += 5.5) {
        c.fillStyle = paleta[(Math.random() * paleta.length) | 0];
        c.globalAlpha = 0.5 + Math.random() * 0.5;
        c.fillRect(x + (fila % 2) * 2.4, y, 3, 3.6);
      }
    }
    c.globalAlpha = 1;
    // bandas de separación
    c.fillStyle = 'rgba(0,0,0,0.4)';
    c.fillRect(0, hh * 0.45, W, 2.5);
  }

  function escena(t, gold, intensidad) {
    // cielo nocturno
    const g = ctx.createLinearGradient(0, 0, 0, H);
    if (gold) { g.addColorStop(0, '#0c0a04'); g.addColorStop(0.3, '#151107'); g.addColorStop(1, '#0a0803'); }
    else { g.addColorStop(0, '#05070c'); g.addColorStop(0.3, '#080b12'); g.addColorStop(1, '#04070a'); }
    ctx.fillStyle = g;
    ctx.fillRect(-40, -40, W + 80, H + 80);

    // tribuna
    if (crowdCv) ctx.drawImage(crowdCv, 0, 0, crowdCv.width, crowdCv.height, -20, 0, W + 40, H * 0.26);
    // flashes de la tribuna
    if (Math.random() < 0.06 + (intensidad || 0) * 0.3) crowdFlashes.push({ x: Math.random() * W, y: Math.random() * H * 0.2, t: 0 });
    crowdFlashes = crowdFlashes.filter(f => (f.t += 0.06) < 1);
    crowdFlashes.forEach(f => {
      ctx.globalAlpha = 1 - f.t;
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(f.x, f.y, 1.6 + f.t * 2, 0, Math.PI * 2); ctx.fill();
    });
    ctx.globalAlpha = 1;

    // valla publicitaria
    const vy = H * 0.26;
    ctx.fillStyle = gold ? '#151105' : '#0a1210';
    ctx.fillRect(-20, vy, W + 40, H * 0.032);
    ctx.font = '800 ' + (H * 0.013) + 'px system-ui';
    ctx.fillStyle = gold ? 'rgba(246,220,125,0.2)' : 'rgba(59,228,119,0.17)';
    ctx.textAlign = 'center';
    for (let x = W * 0.14; x < W; x += W * 0.3) ctx.fillText('F U L B O L I T O', x, vy + H * 0.021);

    // césped en perspectiva
    const cy = vy + H * 0.035;
    const cg = ctx.createLinearGradient(0, cy, 0, H);
    if (gold) { cg.addColorStop(0, '#141a10'); cg.addColorStop(1, '#1d240f'); }
    else { cg.addColorStop(0, '#0c1e14'); cg.addColorStop(1, '#12301e'); }
    ctx.fillStyle = cg;
    ctx.fillRect(-40, cy, W + 80, H - cy + 40);
    // franjas de corte
    ctx.globalAlpha = 0.055;
    for (let i = 0; i < 6; i++) {
      if (i % 2) continue;
      const y0 = cy + i * (H - cy) / 6, y1 = cy + (i + 1) * (H - cy) / 6;
      const s0 = (y0 - cy) / (H - cy), s1 = (y1 - cy) / (H - cy);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(W / 2 - W * (0.42 + s0 * 0.5), y0);
      ctx.lineTo(W / 2 + W * (0.42 + s0 * 0.5), y0);
      ctx.lineTo(W / 2 + W * (0.42 + s1 * 0.5), y1);
      ctx.lineTo(W / 2 - W * (0.42 + s1 * 0.5), y1);
      ctx.closePath(); ctx.fill();
    }
    ctx.globalAlpha = 1;

    // área penal en perspectiva
    ctx.strokeStyle = 'rgba(244,245,242,0.28)';
    ctx.lineWidth = 2;
    const areaY = H * 0.56;
    ctx.beginPath();
    ctx.moveTo(W * 0.06, cy + 6);
    ctx.lineTo(-W * 0.05, areaY);
    ctx.moveTo(W * 0.94, cy + 6);
    ctx.lineTo(W * 1.05, areaY);
    ctx.moveTo(-W * 0.05, areaY); ctx.lineTo(W * 1.05, areaY);
    ctx.stroke();
    // semicírculo
    ctx.beginPath(); ctx.arc(W / 2, areaY, W * 0.16, 0.15, Math.PI - 0.15); ctx.stroke();

    // resplandor de reflectores
    const rg = ctx.createRadialGradient(W / 2, H * 0.1, 10, W / 2, H * 0.1, W);
    rg.addColorStop(0, gold ? 'rgba(255,220,130,0.14)' : 'rgba(190,230,255,0.1)');
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rg;
    ctx.fillRect(-40, -40, W + 80, H + 80);
    // haces de luz
    ctx.globalAlpha = 0.05;
    ctx.fillStyle = gold ? '#ffe9a8' : '#cfe9ff';
    [[W * 0.12, -20], [W * 0.88, -20]].forEach(pt => {
      ctx.beginPath();
      ctx.moveTo(pt[0], pt[1]);
      ctx.lineTo(pt[0] - W * 0.3, H * 0.7);
      ctx.lineTo(pt[0] + W * 0.3, H * 0.7);
      ctx.closePath(); ctx.fill();
    });
    ctx.globalAlpha = 1;
  }

  function arco(dtParaRed) {
    const gw = W * 0.78, gh = H * 0.30;
    const gx = (W - gw) / 2, gy = H * 0.065;
    const prof = W * 0.05;

    if (netHit) { netHit.t += (dtParaRed || 0.016); if (netHit.t > 0.8) netHit = null; }
    function offRed(x, y) {
      if (!netHit) return 0;
      const d = Math.hypot(x - netHit.x, y - netHit.y);
      const fase = netHit.t * 14 - d / 26;
      if (fase < 0) return 0;
      return Math.sin(fase) * 7 * Math.exp(-netHit.t * 4) * Math.exp(-d / 90);
    }

    // red del fondo
    ctx.strokeStyle = 'rgba(230,238,232,0.15)';
    ctx.lineWidth = 1;
    const nx = 13, ny = 8;
    for (let i = 0; i <= nx; i++) {
      ctx.beginPath();
      for (let j = 0; j <= ny; j++) {
        const bx = gx + prof * 0.6 + (gw - prof * 1.2) * i / nx;
        const by = gy + prof * 0.5 + (gh - prof * 0.5) * j / ny;
        const o = offRed(bx, by);
        if (j === 0) ctx.moveTo(bx + o, by); else ctx.lineTo(bx + o, by + o * 0.4);
      }
      ctx.stroke();
    }
    for (let j = 0; j <= ny; j++) {
      ctx.beginPath();
      for (let i = 0; i <= nx; i++) {
        const bx = gx + prof * 0.6 + (gw - prof * 1.2) * i / nx;
        const by = gy + prof * 0.5 + (gh - prof * 0.5) * j / ny;
        const o = offRed(bx, by);
        if (i === 0) ctx.moveTo(bx, by + o); else ctx.lineTo(bx + o * 0.4, by + o);
      }
      ctx.stroke();
    }
    // redes laterales
    ctx.strokeStyle = 'rgba(230,238,232,0.1)';
    [[gx, gx + prof * 0.6], [gx + gw, gx + gw - prof * 0.6]].forEach(par => {
      for (let j = 0; j <= ny; j++) {
        const y0 = gy + gh * j / ny, y1 = gy + prof * 0.5 + (gh - prof * 0.5) * j / ny;
        ctx.beginPath(); ctx.moveTo(par[0], y0); ctx.lineTo(par[1], y1); ctx.stroke();
      }
    });

    // palos con volumen
    const grad = ctx.createLinearGradient(gx, 0, gx + 6, 0);
    grad.addColorStop(0, '#ffffff'); grad.addColorStop(1, '#b9beb9');
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#e9ece7'; ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(gx, gy + gh); ctx.lineTo(gx, gy); ctx.lineTo(gx + gw, gy); ctx.lineTo(gx + gw, gy + gh);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(gx + 2.4, gy + gh); ctx.lineTo(gx + 2.4, gy + 2.4); ctx.lineTo(gx + gw - 2.4, gy + 2.4);
    ctx.stroke();

    // línea de gol
    ctx.strokeStyle = 'rgba(244,245,242,0.55)';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(gx - W * 0.1, gy + gh + 2); ctx.lineTo(gx + gw + W * 0.1, gy + gh + 2); ctx.stroke();

    return { gx, gy, gw, gh };
  }

  function pelota(x, y, r, sombraY, spin) {
    if (sombraY !== undefined) {
      ctx.fillStyle = 'rgba(0,0,0,0.4)';
      const dh = U.clamp(1 - (sombraY - y) / 200, 0.4, 1);
      ctx.beginPath(); ctx.ellipse(x, sombraY, r * 1.15 * dh, r * 0.38 * dh, 0, 0, Math.PI * 2); ctx.fill();
    }
    const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
    g.addColorStop(0, '#ffffff'); g.addColorStop(0.75, '#e8ebe6'); g.addColorStop(1, '#b9beba');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    // paneles que rotan
    const rot = spin || 0;
    ctx.save();
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.clip();
    ctx.fillStyle = 'rgba(30,34,30,0.75)';
    for (let i = 0; i < 5; i++) {
      const a = i * Math.PI * 2 / 5 + rot;
      ctx.beginPath(); ctx.arc(x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62, r * 0.2, 0, Math.PI * 2); ctx.fill();
    }
    ctx.beginPath(); ctx.arc(x, y, r * 0.2, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    // brillo
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.beginPath(); ctx.ellipse(x - r * 0.3, y - r * 0.42, r * 0.28, r * 0.16, -0.6, 0, Math.PI * 2); ctx.fill();
  }

  // figura humana articulada (vista de frente/atrás)
  // opts: { c1 (camiseta), c2 (detalle), piel, alto, pose:'idle'|'correr'|'patear'|'dive', fase 0..1, dir -1|1, lean }
  function figura(cx, cy, o) {
    const alto = o.alto, c1 = o.c1 || '#3BE477', c2 = o.c2 || '#0b3f23', piel = o.piel || '#D9A066';
    ctx.save();
    ctx.translate(cx, cy);
    if (o.pose === 'dive') {
      const t = o.fase || 0;
      ctx.translate(o.dir * t * alto * 1.45, -Math.sin(t * Math.PI) * alto * 0.5);
      ctx.rotate(o.dir * t * 1.3);
    } else if (o.lean) {
      ctx.rotate(o.lean * 0.14);
    }
    const w = alto * 0.27;
    const runA = o.pose === 'correr' ? Math.sin((o.fase || 0) * Math.PI * 2) : 0;

    // piernas (medias oscuras + botines)
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#171a20';
    ctx.lineWidth = alto * 0.075;
    const hipY = -alto * 0.34;
    if (o.pose === 'patear') {
      const k = o.fase || 0; // 0 atrás -> 1 extendida
      ctx.beginPath(); ctx.moveTo(-w * 0.2, hipY); ctx.lineTo(-w * 0.55, -alto * 0.02); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(w * 0.15, hipY);
      ctx.lineTo(w * (0.2 + k * 0.6), hipY + alto * (0.18 + k * 0.14)); ctx.stroke();
    } else {
      ctx.beginPath(); ctx.moveTo(-w * 0.22, hipY); ctx.lineTo(-w * 0.5 - runA * w * 0.3, -alto * 0.02 + Math.abs(runA) * alto * 0.03); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(w * 0.22, hipY); ctx.lineTo(w * 0.5 + runA * w * 0.3, -alto * 0.02 + Math.abs(runA) * alto * 0.03); ctx.stroke();
    }
    // pantalón corto
    ctx.fillStyle = c2;
    rRect(-w * 0.56, -alto * 0.42, w * 1.12, alto * 0.16, w * 0.16);
    // torso
    ctx.fillStyle = c1;
    rRect(-w / 2, -alto * 0.66, w, alto * 0.28, w * 0.22);
    // franja de la camiseta
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.fillRect(-w / 2, -alto * 0.56, w, alto * 0.045);
    // cabeza
    ctx.fillStyle = piel;
    ctx.beginPath(); ctx.arc(0, -alto * 0.76, alto * 0.095, 0, Math.PI * 2); ctx.fill();
    // pelo
    ctx.fillStyle = '#161311';
    ctx.beginPath(); ctx.arc(0, -alto * 0.785, alto * 0.093, Math.PI * 1.05, Math.PI * 1.95); ctx.fill();
    // brazos
    ctx.strokeStyle = c1;
    ctx.lineWidth = alto * 0.06;
    const shY = -alto * 0.6;
    if (o.pose === 'dive') {
      const guante = o.guantes;
      ctx.beginPath(); ctx.moveTo(0, shY); ctx.lineTo(o.dir * alto * 0.52, shY - alto * 0.36); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, shY + alto * 0.05); ctx.lineTo(o.dir * alto * 0.45, shY - alto * 0.2); ctx.stroke();
      if (guante) {
        ctx.fillStyle = '#F4F5F2';
        ctx.beginPath(); ctx.arc(o.dir * alto * 0.52, shY - alto * 0.36, alto * 0.05, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(o.dir * alto * 0.45, shY - alto * 0.2, alto * 0.05, 0, Math.PI * 2); ctx.fill();
      }
    } else if (o.pose === 'correr' || o.pose === 'patear') {
      ctx.beginPath(); ctx.moveTo(0, shY); ctx.lineTo(-alto * 0.26 - runA * alto * 0.1, shY + alto * 0.16); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, shY); ctx.lineTo(alto * 0.26 + runA * alto * 0.1, shY + alto * 0.14); ctx.stroke();
    } else {
      // idle: brazos listos (arquero) o al costado
      const abre = o.guantes ? 0.34 : 0.18;
      ctx.beginPath(); ctx.moveTo(0, shY); ctx.lineTo(-alto * abre, shY + (o.guantes ? -alto * 0.02 : alto * 0.18)); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, shY); ctx.lineTo(alto * abre, shY + (o.guantes ? -alto * 0.02 : alto * 0.18)); ctx.stroke();
      if (o.guantes) {
        ctx.fillStyle = '#F4F5F2';
        ctx.beginPath(); ctx.arc(-alto * abre, shY - alto * 0.02, alto * 0.05, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(alto * abre, shY - alto * 0.02, alto * 0.05, 0, Math.PI * 2); ctx.fill();
      }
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

  function barreraHumana(cx, cy, alto, n) {
    for (let i = 0; i < n; i++) {
      const x = cx + (i - (n - 1) / 2) * alto * 0.4;
      figura(x, cy, { alto: alto, c1: '#8f2f3b', c2: '#57121c', pose: 'idle' });
    }
  }

  // ================= NÚCLEO =================

  function play(tipo, opts) {
    opts = opts || {};
    montar();
    return new Promise(resolve => {
      overlay.classList.add('activa');
      if (opts.gold) overlay.classList.add('gold'); else overlay.classList.remove('gold');
      requestAnimationFrame(() => {
        medir();
        nameEl.textContent = INFO[tipo].n;
        nameEl.classList.remove('mg-name-in'); void nameEl.offsetWidth; nameEl.classList.add('mg-name-in');
        subEl.textContent = opts.ctx || '';
        resultEl.className = 'mg-result';
        resultEl.textContent = '';
        hintEl.innerHTML = '<p>' + INFO[tipo].i + '</p><p class="mg-cta">TOCÁ PARA EMPEZAR</p>';
        hintEl.classList.add('vis');
        parts = []; trail = []; netHit = null;
        cam.shake = 0; cam.zoom = 1; cam.zoomT = 1;
        stopT = 0; slowT = 0;

        let arrancado = false;
        game = {
          onTap() {
            if (arrancado) return;
            arrancado = true;
            hintEl.classList.remove('vis');
            U.vibrate(10);
            SFX.whistle();
            iniciarJuego(tipo, opts, res => {
              mostrarResultado(res, () => {
                cancelAnimationFrame(raf);
                overlay.classList.remove('activa');
                game = null;
                resolve(res);
              });
            });
          }
        };
        escena(0, opts.gold, 0); arco();
      });
    });
  }

  function mostrarResultado(res, fin) {
    U.vibrate(res.score >= 0.6 ? [30, 40, 60] : 60);
    if (res.score >= 0.6) SFX.roar(); else if (res.score >= 0.35) SFX.murmullo(); else SFX.murmullo();
    resultEl.textContent = res.label;
    resultEl.className = 'mg-result vis ' + (res.score >= 0.6 ? 'bien' : (res.score >= 0.4 ? 'medio' : 'mal'));
    const flash = overlay.querySelector('#mg-flash');
    flash.className = 'mg-flash ' + (res.score >= 0.6 ? 'verde' : 'roja');
    void flash.offsetWidth;
    flash.classList.add('anima');
    setTimeout(() => { flash.className = 'mg-flash'; fin(); }, 1400);
  }

  function loop(fn) {
    let last = performance.now();
    function tick(now) {
      let dtReal = Math.min((now - last) / 1000, 0.05);
      last = now;
      let dt;
      if (stopT > 0) { stopT -= dtReal; dt = 0; }
      else if (slowT > 0) { slowT -= dtReal; dt = dtReal * slowF; }
      else dt = dtReal;
      // cámara
      cam.shake = Math.max(0, cam.shake - dtReal * 26);
      cam.zoom += (cam.zoomT - cam.zoom) * Math.min(1, dtReal * 7);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const sx = (Math.random() * 2 - 1) * cam.shake, sy = (Math.random() * 2 - 1) * cam.shake;
      ctx.translate(sx, sy);
      if (cam.zoom > 1.001) {
        ctx.translate(cam.zx, cam.zy);
        ctx.scale(cam.zoom, cam.zoom);
        ctx.translate(-cam.zx, -cam.zy);
      }
      fn(dt, dtReal);
      // viñeta en slow-mo
      if (slowT > 0) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        const vg = ctx.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, H * 0.75);
        vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.45)');
        ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
      }
      raf = requestAnimationFrame(tick);
    }
    raf = requestAnimationFrame(tick);
  }

  function iniciarJuego(tipo, opts, done) {
    cancelAnimationFrame(raf);
    const dif = U.clamp(opts.dif === undefined ? 0.5 : opts.dif, 0, 1);
    const J = JUEGOS[tipo];
    const st = J.init(dif, opts);
    st.equipo = opts.equipo || { c1: '#3BE477', c2: '#0b3f23' };
    st.gold = opts.gold;
    let terminado = false;
    game = {
      onTap(x, y) { if (!terminado) J.tap(st, x, y); }
    };
    loop((dt, dtReal) => {
      st.tGlobal = (st.tGlobal || 0) + dt;
      const res = J.frame(st, dt, dtReal);
      if (res && !terminado) {
        terminado = true;
        setTimeout(() => { cancelAnimationFrame(raf); done(res); }, 420);
      }
    });
  }

  // helpers de secuencia de disparo (compartidos)
  function animarTiro(st, dt, A, desde, cfg) {
    // st.anim 0..1 ; slow-mo cerca del arco; devuelve true al terminar
    st.anim = Math.min(1, st.anim + dt * (cfg.vel || 2.2));
    const k = st.anim;
    if (!st.slowHecho && k > 0.5 && st.resultado.score >= 0.55) {
      st.slowHecho = true;
      slowmo(0.32, 0.22);
      zoomHacia(1.12, A.gx + A.gw * st.tiro.x, A.gy + A.gh * st.tiro.y);
    }
    const tx = A.gx + A.gw * st.tiro.x, ty = A.gy + A.gh * st.tiro.y;
    let bx, by;
    if (cfg.curva) {
      const cpx = desde.x + cfg.curva * W * 0.36;
      bx = (1 - k) * (1 - k) * desde.x + 2 * (1 - k) * k * cpx + k * k * tx;
      by = (1 - k) * (1 - k) * desde.y + 2 * (1 - k) * k * (H * 0.42) + k * k * ty;
    } else {
      bx = U.lerp(desde.x, tx, k);
      by = U.lerp(desde.y, ty, k) - Math.sin(k * Math.PI) * H * 0.055;
    }
    st.spin = (st.spin || 0) + dt * 22;
    trailPush(bx, by, W * 0.03);
    trailDraw();
    pelota(bx, by, W * 0.042 * (1 - k * 0.42), undefined, st.spin);
    if (k >= 1 && !st.impactoHecho) {
      st.impactoHecho = true;
      cam.zoomT = 1;
      const r = st.resultado;
      if (r.score >= 0.6) {
        golpearRed(tx, ty);
        emit(26, tx, ty, { c: st.gold ? '#F6DC7D' : '#3BE477', v: 130, vida: 0.7, grav: 160 });
        shake(5);
      } else if (r.label && r.label.indexOf('PALO') >= 0 || (r.label || '').indexOf('TRAVESAÑO') >= 0) {
        SFX.palo(); shake(9);
        emit(10, tx, ty, { c: '#ffffff', v: 90, vida: 0.4 });
      } else if (r.score >= 0.25) {
        emit(8, tx, ty, { c: '#9BA1A8', v: 60, vida: 0.4 });
      }
    }
    return k >= 1 && (st.postT = (st.postT || 0) + dt) > 0.35;
  }

  function patear(st, ballX, ballY) {
    SFX.kick();
    hitStop(0.07);
    shake(3);
    emit(9, ballX, ballY + 6, { c: '#2e5c3f', v: 70, vida: 0.45, up: 60 });
    U.vibrate(18);
  }

  // ================= JUEGOS =================

  const JUEGOS = {};

  // ---- PENAL ----
  JUEGOS.penal = {
    init(dif) {
      return {
        fase: 'mira', t: 0, dif,
        vel: 2.0 + dif * 1.6, velB: 2.9 + dif * 2.2,
        anim: 0, keeper: { dive: null }
      };
    },
    tap(st) {
      if (st.fase === 'mira') {
        st.miraLock = { mx: st.mx, my: st.my };
        st.fase = 'power'; st.t = 0;
        U.vibrate(8);
      } else if (st.fase === 'power') {
        st.power = st.pv;
        st.fase = 'carrera'; st.t = 0;
        resolverPenal(st);
      }
    },
    frame(st, dt) {
      st.t += dt;
      escena(st.tGlobal, st.gold, st.fase === 'tiro' ? 0.7 : 0.2);
      const A = arco(dt);
      const ballX = W / 2, ballY = H * 0.8, r = W * 0.045;

      if (st.fase === 'mira' || st.fase === 'power') {
        figura(A.gx + A.gw / 2, A.gy + A.gh, { alto: A.gh * 0.75, c1: '#E8B93B', c2: '#1c1c22', pose: 'idle', guantes: true, lean: Math.sin(st.t * 2.2) * 0.4 });
        figura(ballX - W * 0.13, ballY + 6, { alto: H * 0.13, c1: st.equipo.c1, c2: st.equipo.c2, pose: 'idle' });
        pelota(ballX, ballY, r, ballY + r * 0.9);
        if (st.fase === 'mira') {
          st.mx = 0.5 + 0.44 * Math.sin(st.t * st.vel);
          st.my = 0.5 + 0.4 * Math.sin(st.t * st.velB + 1.3);
        }
        const rx = A.gx + A.gw * (st.miraLock ? st.miraLock.mx : st.mx);
        const ry = A.gy + A.gh * (st.miraLock ? st.miraLock.my : st.my);
        dibujarMira(rx, ry, st.fase === 'mira', st.tGlobal);
        if (st.fase === 'power') {
          st.pv = 0.5 + 0.5 * Math.sin(st.t * st.velB * 1.35 - Math.PI / 2);
          dibujarBarraPower(st.pv);
        }
      } else if (st.fase === 'carrera') {
        // carrera hacia la pelota
        const k = Math.min(1, st.t / 0.34);
        figura(A.gx + A.gw / 2, A.gy + A.gh, { alto: A.gh * 0.75, c1: '#E8B93B', c2: '#1c1c22', pose: 'idle', guantes: true, lean: 0 });
        pelota(ballX, ballY, r, ballY + r * 0.9);
        figura(U.lerp(ballX - W * 0.13, ballX - W * 0.035, k), ballY + 6, { alto: H * 0.13, c1: st.equipo.c1, c2: st.equipo.c2, pose: k < 0.85 ? 'correr' : 'patear', fase: k < 0.85 ? k * 3 : (k - 0.85) / 0.15 });
        if (k >= 1) {
          patear(st, ballX, ballY);
          st.fase = 'tiro'; st.anim = 0; st.t = 0;
          trailReset();
          st.keeper.dive = st.keeperDive;
        }
      } else if (st.fase === 'tiro') {
        if (st.keeper.dive) st.keeper.dive.t = Math.min(1, st.anim * 1.15);
        figura(A.gx + A.gw / 2, A.gy + A.gh, st.keeper.dive
          ? { alto: A.gh * 0.75, c1: '#E8B93B', c2: '#1c1c22', pose: 'dive', guantes: true, dir: st.keeper.dive.dir, fase: st.keeper.dive.t }
          : { alto: A.gh * 0.75, c1: '#E8B93B', c2: '#1c1c22', pose: 'idle', guantes: true });
        if (st.keeper.dive && st.keeper.dive.t > 0.9 && !st.polvo) {
          st.polvo = true;
          emit(12, A.gx + A.gw / 2 + st.keeper.dive.dir * A.gh * 0.8, A.gy + A.gh - 4, { c: '#3a5c46', v: 50, vida: 0.5, up: 30 });
        }
        figura(W / 2 - W * 0.035, H * 0.8 + 6, { alto: H * 0.13, c1: st.equipo.c1, c2: st.equipo.c2, pose: 'patear', fase: 1 });
        if (animarTiro(st, dt, A, { x: W / 2, y: H * 0.8 }, { vel: 2.4 })) return st.resultado;
      }
      dibujarParts(dt);
      return null;
    }
  };

  function dibujarMira(rx, ry, activa, t) {
    ctx.strokeStyle = activa ? '#3BE477' : '#F4F5F2';
    ctx.lineWidth = 2.5;
    const rr = W * 0.035 + (activa ? Math.sin(t * 6) * 2 : 0);
    ctx.setLineDash([7, 5]);
    ctx.beginPath(); ctx.arc(rx, ry, rr, t * 1.5, t * 1.5 + Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath(); ctx.moveTo(rx - W * 0.05, ry); ctx.lineTo(rx + W * 0.05, ry); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(rx, ry - W * 0.05); ctx.lineTo(rx, ry + W * 0.05); ctx.stroke();
  }

  function dibujarBarraPower(v) {
    const bw = W * 0.085, bh = H * 0.4, bx = W - bw - 14, by = H * 0.3;
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    rRect(bx, by, bw, bh, 8);
    ctx.fillStyle = 'rgba(59,228,119,0.28)';
    rRect(bx, by + bh * 0.12, bw, bh * 0.3, 6);
    const yv = by + bh * (1 - v);
    ctx.fillStyle = v > 0.58 && v < 0.9 ? '#3BE477' : '#FF5F57';
    rRect(bx - 4, yv - 3, bw + 8, 6, 3);
    ctx.font = '800 10px system-ui';
    ctx.fillStyle = '#F4F5F2';
    ctx.textAlign = 'center';
    ctx.fillText('POTENCIA', bx + bw / 2, by - 8);
  }

  function resolverPenal(st, rapido) {
    const mx = st.miraLock.mx, my = st.miraLock.my;
    const power = st.power;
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
    st.keeperDive = { dir: typeof diveDir === 'number' ? diveDir : 0, t: 0 };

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

  // ---- ATAJADA ----
  JUEGOS.atajada = {
    init(dif) {
      const zonas = [];
      for (let f = 0; f < 2; f++) for (let c = 0; c < 3; c++) zonas.push({ f, c });
      return {
        fase: 'espera', t: 0, dif,
        delay: 0.75 + U.r() * 0.9,
        target: U.pick(zonas),
        vuelo: 0.8 - dif * 0.24,
        tapZona: null, anim: 0, dive: null
      };
    },
    tap(st, x, y) {
      if (st.fase === 'resu') return;
      const A = st.A; if (!A) return;
      const c = U.clamp(Math.floor((x - A.gx) / (A.gw / 3)), 0, 2);
      const f = U.clamp(Math.floor((y - A.gy) / (A.gh / 2)), 0, 1);
      if (st.fase === 'espera') {
        st.tapZona = { f, c, temprano: true };
        st.fase = 'vuelo'; st.t = 0;
      } else if (st.fase === 'vuelo' && !st.tapZona) {
        st.tapZona = { f, c, tiempo: st.t };
        U.vibrate(12);
      }
    },
    frame(st, dt) {
      st.t += dt;
      escena(st.tGlobal, st.gold, st.fase === 'vuelo' ? 0.6 : 0.2);
      const A = arco(dt); st.A = A;
      // grilla de zonas
      ctx.strokeStyle = 'rgba(59,228,119,0.3)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([5, 5]);
      for (let i = 1; i < 3; i++) { ctx.beginPath(); ctx.moveTo(A.gx + A.gw * i / 3, A.gy); ctx.lineTo(A.gx + A.gw * i / 3, A.gy + A.gh); ctx.stroke(); }
      ctx.beginPath(); ctx.moveTo(A.gx, A.gy + A.gh / 2); ctx.lineTo(A.gx + A.gw, A.gy + A.gh / 2); ctx.stroke();
      ctx.setLineDash([]);

      const shooterX = W / 2, shooterY = H * 0.8;
      const tx = A.gx + A.gw * (st.target.c / 3 + 1 / 6);
      const ty = A.gy + A.gh * (st.target.f / 2 + 1 / 4);

      if (st.fase === 'espera') {
        const runT = Math.min(1, st.t / st.delay);
        figura(shooterX - W * 0.11 * (1 - runT), shooterY + 6, { alto: H * 0.13, c1: '#8f2f3b', c2: '#57121c', pose: runT > 0.15 ? 'correr' : 'idle', fase: runT * 3.2 });
        pelota(shooterX, shooterY, W * 0.04, shooterY + 10);
        if (st.t >= st.delay || st.tapZona) {
          if (!st.tapZona) { patear(st, shooterX, shooterY); slowmo(0.55, 0.3); }
          st.fase = 'vuelo'; st.t = 0;
          trailReset();
        }
      } else if (st.fase === 'vuelo') {
        figura(shooterX - W * 0.03, shooterY + 6, { alto: H * 0.13, c1: '#8f2f3b', c2: '#57121c', pose: 'patear', fase: 1 });
        const k = Math.min(1, st.t / st.vuelo);
        const bx = U.lerp(shooterX, tx, k);
        const by = U.lerp(shooterY, ty, k) - Math.sin(k * Math.PI) * H * 0.05;
        st.spin = (st.spin || 0) + dt * 20;
        trailPush(bx, by, W * 0.028);
        trailDraw();
        pelota(bx, by, W * 0.04 * (1 - k * 0.4), undefined, st.spin);
        if (st.tapZona) {
          ctx.fillStyle = 'rgba(59,228,119,0.2)';
          ctx.fillRect(A.gx + A.gw * st.tapZona.c / 3, A.gy + A.gh * st.tapZona.f / 2, A.gw / 3, A.gh / 2);
        }
        if (k >= 1) {
          st.fase = 'resu'; st.anim = 0;
          st.resultado = resolverAtajada(st);
          st.dive = { dir: (st.tapZona ? (st.tapZona.c - 1) : 0) || 0.15, t: 0 };
          if (st.resultado.score >= 0.6) { SFX.atajadaSfx(); shake(4); emit(14, tx, ty, { c: '#F4F5F2', v: 100, vida: 0.5 }); }
          else { golpearRed(tx, ty); shake(4); }
        }
      } else if (st.fase === 'resu') {
        st.anim = Math.min(1, st.anim + dt * 2.4);
        if (st.dive) st.dive.t = st.anim;
        if (st.resultado.score < 0.6) pelota(tx, ty, W * 0.028);
        figura(A.gx + A.gw / 2, A.gy + A.gh, { alto: A.gh * 0.75, c1: st.equipo.c1, c2: st.equipo.c2, pose: 'dive', guantes: true, dir: st.dive.dir, fase: st.dive.t });
        if (st.resultado.score >= 0.6 && st.dive.t > 0.5) {
          const px = A.gx + A.gw / 2 + st.dive.dir * st.dive.t * A.gh * 0.75 * 1.45;
          pelota(px, ty, W * 0.032);
        }
        if (st.anim >= 1 && (st.postT = (st.postT || 0) + dt) > 0.3) return st.resultado;
        dibujarParts(dt);
        return null;
      }
      if (st.fase !== 'resu') figura(A.gx + A.gw / 2, A.gy + A.gh, { alto: A.gh * 0.75, c1: st.equipo.c1, c2: st.equipo.c2, pose: 'idle', guantes: true, lean: Math.sin(st.t * 3) * 0.3 });
      dibujarParts(dt);
      return null;
    }
  };

  function resolverAtajada(st) {
    const tz = st.tapZona;
    if (!tz) return { score: 0.08, label: 'GOL RIVAL · TE QUEDASTE' };
    if (tz.temprano) return { score: 0.15, label: 'TE MOVISTE ANTES · GOL' };
    const exacto = tz.f === st.target.f && tz.c === st.target.c;
    const cerca = Math.abs(tz.c - st.target.c) + Math.abs(tz.f - st.target.f) === 1;
    if (exacto) return { score: 0.95, label: '¡ATAJADÓN!' };
    if (cerca) return { score: 0.5, label: 'LA ROZASTE · CÓRNER' };
    return { score: 0.1, label: 'GOL RIVAL · AL OTRO PALO' };
  }

  // ---- TIRO LIBRE ----
  JUEGOS.tiroLibre = {
    init(dif) {
      return {
        fase: 'comba', t: 0, dif,
        vel: 1.9 + dif * 1.5,
        comba: null, anim: 0
      };
    },
    tap(st) {
      if (st.fase === 'comba') { st.comba = st.cv; st.fase = 'power'; st.t = 0; U.vibrate(8); }
      else if (st.fase === 'power') {
        st.power = st.pv;
        resolverTiroLibre(st);
        st.fase = 'tiro'; st.anim = 0; st.t = 0;
        patear(st, W * 0.62, H * 0.8);
        trailReset();
      }
    },
    frame(st, dt) {
      st.t += dt;
      escena(st.tGlobal, st.gold, st.fase === 'tiro' ? 0.7 : 0.2);
      const A = arco(dt);
      const ballX = W * 0.62, ballY = H * 0.8, r = W * 0.042;
      // barrera humana que salta
      const salto = st.fase === 'tiro' && st.anim > 0.15 && st.anim < 0.55 ? Math.sin((st.anim - 0.15) / 0.4 * Math.PI) * H * 0.03 : 0;
      barreraHumana(W * 0.5, H * 0.6 - salto, H * 0.115, 4);
      const dive = st.dive ? { pose: 'dive', dir: st.dive.dir, fase: Math.min(1, Math.max(0, (st.anim - 0.4) * 1.9)) } : null;
      figura(A.gx + A.gw * 0.32, A.gy + A.gh, Object.assign({ alto: A.gh * 0.72, c1: '#E8B93B', c2: '#1c1c22', guantes: true, pose: 'idle', lean: Math.sin(st.t * 2) * 0.3 }, dive || {}));

      if (st.fase === 'comba' || st.fase === 'power') {
        figura(ballX + W * 0.1, ballY + 6, { alto: H * 0.13, c1: st.equipo.c1, c2: st.equipo.c2, pose: 'idle' });
        pelota(ballX, ballY, r, ballY + r);
        if (st.fase === 'comba') st.cv = Math.sin(st.t * st.vel);
        const cv = st.comba === null ? st.cv : st.comba;
        ctx.strokeStyle = st.fase === 'comba' ? '#3BE477' : 'rgba(244,245,242,0.8)';
        ctx.lineWidth = 3;
        ctx.setLineDash([6, 7]);
        ctx.beginPath();
        ctx.moveTo(ballX, ballY - r * 2);
        ctx.quadraticCurveTo(ballX + cv * W * 0.34, H * 0.5, ballX - cv * W * 0.1 - (1 - Math.abs(cv)) * W * 0.06, A.gy + A.gh * 0.45);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.font = '800 11px system-ui';
        ctx.fillStyle = '#F4F5F2'; ctx.textAlign = 'center';
        ctx.fillText('COMBA', ballX, ballY + r * 2.6);
        if (st.fase === 'power') { st.pv = 0.5 + 0.5 * Math.sin(st.t * (st.vel * 1.7) - Math.PI / 2); dibujarBarraPower(st.pv); }
      } else if (st.fase === 'tiro') {
        figura(ballX + W * 0.045, ballY + 6, { alto: H * 0.13, c1: st.equipo.c1, c2: st.equipo.c2, pose: 'patear', fase: 1 });
        if (animarTiro(st, dt, A, { x: ballX, y: ballY }, { vel: 2.0, curva: st.comba || 0 })) return st.resultado;
      }
      dibujarParts(dt);
      return null;
    }
  };

  function resolverTiroLibre(st) {
    const comba = st.comba, power = st.power;
    const combaAbs = Math.abs(comba);
    const powerOk = power > 0.5 && power < 0.88;
    let label, score, x, y;
    if (combaAbs < 0.3 && power < 0.7) {
      label = 'A LA BARRERA'; score = 0.1; x = 0.38; y = 0.95;
    } else if (power >= 0.93) {
      label = U.chance(0.4) ? '¡AL TRAVESAÑO!' : 'POR ARRIBA';
      score = label === '¡AL TRAVESAÑO!' ? 0.3 : 0.08;
      x = 0.7; y = label === '¡AL TRAVESAÑO!' ? 0.02 : -0.15;
    } else {
      const calidad = combaAbs * 0.6 + (powerOk ? 0.4 : 0.12);
      const ataja = U.chance(0.5 - combaAbs * 0.25);
      st.dive = { dir: comba > 0 ? 1 : -1 };
      if (ataja && U.chance(0.5)) { label = 'ATAJADO CON LO JUSTO'; score = 0.35; x = comba > 0 ? 0.12 : 0.85; y = 0.4; }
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
        commitT: 1.0 + U.r() * 1.1,
        ventana: 0.55 - dif * 0.18,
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
      escena(st.tGlobal, st.gold, st.fase === 'commit' ? 0.8 : 0.35);
      const A = arco(dt);
      const prog = st.fase === 'avance' ? Math.min(1, st.t / st.commitT) : 1;
      const ballY = U.lerp(H * 0.86, H * 0.62, prog);
      const kY = A.gy + A.gh, kH = A.gh * 0.75;

      // guías
      ctx.globalAlpha = 0.3;
      ctx.fillStyle = '#3BE477';
      ctx.font = '800 12px system-ui'; ctx.textAlign = 'center';
      ctx.fillText('◀ PALO IZQUIERDO', W * 0.24, H * 0.52);
      ctx.fillText('PALO DERECHO ▶', W * 0.76, H * 0.52);
      ctx.globalAlpha = 1;

      if (st.fase === 'avance') {
        // arquero achicando
        const kAdel = prog * H * 0.06;
        figura(A.gx + A.gw / 2, kY + kAdel, { alto: kH, c1: '#E8B93B', c2: '#1c1c22', pose: 'idle', guantes: true, lean: Math.sin(st.t * 5) * 0.4 });
        // defensor persiguiendo
        figura(W * 0.34, ballY + H * 0.1, { alto: H * 0.125, c1: '#8f2f3b', c2: '#57121c', pose: 'correr', fase: st.t * 3 });
        // vos gambeteando: la pelota va y viene entre los pies
        const dribble = Math.sin(st.t * 9) * W * 0.028;
        figura(W / 2 - W * 0.045, ballY - H * 0.02, { alto: H * 0.135, c1: st.equipo.c1, c2: st.equipo.c2, pose: 'correr', fase: st.t * 3.4 });
        pelota(W / 2 + W * 0.035 + dribble, ballY + H * 0.008, W * 0.032, ballY + H * 0.015);
        if (st.tap) {
          st.fase = 'resu'; st.anim = 0;
          st.resultado = U.chance(0.3)
            ? { score: 0.65, label: 'GOL · EL ARQUERO DUDÓ' }
            : { score: 0.2, label: 'TE LA ADIVINÓ' };
          st.dive = { dir: st.tap.lado, t: 0 };
          patear(st, W / 2, ballY);
          trailReset();
          return null;
        }
        if (st.t >= st.commitT) {
          st.fase = 'commit'; st.t = 0;
          slowmo(0.42, st.ventana * 0.42 + 0.25);
          zoomHacia(1.1, A.gx + A.gw / 2, A.gy + A.gh * 0.7);
          U.vibrate([15, 30, 15]);
        }
      } else if (st.fase === 'commit') {
        st.dive = st.dive || { dir: st.keeperDir, t: 0 };
        st.dive.t = Math.min(1, st.t / 0.5);
        figura(A.gx + A.gw / 2, kY + H * 0.06, { alto: kH, c1: '#E8B93B', c2: '#1c1c22', pose: 'dive', guantes: true, dir: st.dive.dir, fase: st.dive.t });
        figura(W / 2 - W * 0.045, H * 0.6, { alto: H * 0.135, c1: st.equipo.c1, c2: st.equipo.c2, pose: 'idle' });
        pelota(W / 2 + W * 0.035, H * 0.625, W * 0.032, H * 0.632);
        if (st.t < 0.15) {
          ctx.fillStyle = 'rgba(244,245,242,' + (0.3 * (1 - st.t / 0.15)) + ')';
          ctx.fillRect(-40, -40, W + 80, H + 80);
        }
        if (st.tap || st.t > st.ventana + 0.18) {
          cam.zoomT = 1;
          st.fase = 'resu'; st.anim = 0;
          if (!st.tap) st.resultado = { score: 0.15, label: 'DUDASTE Y TE LA SACÓ' };
          else if (st.tap.lado === -st.keeperDir && st.tap.t <= st.ventana) st.resultado = { score: 0.92, label: '¡GOLAZO! LO SENTASTE' };
          else if (st.tap.lado === -st.keeperDir) st.resultado = { score: 0.45, label: 'GOL... PERO CASI LLEGA' };
          else st.resultado = { score: 0.12, label: 'SE LA TIRASTE AL CUERPO' };
          patear(st, W / 2, H * 0.62);
          trailReset();
        }
      } else if (st.fase === 'resu') {
        st.anim = Math.min(1, st.anim + dt * 2.2);
        if (st.dive) {
          st.dive.t = Math.min(1, st.dive.t + dt * 2);
          figura(A.gx + A.gw / 2, kY + H * 0.06, { alto: kH, c1: '#E8B93B', c2: '#1c1c22', pose: 'dive', guantes: true, dir: st.dive.dir, fase: st.dive.t });
        }
        figura(W / 2, H * 0.62 + 4, { alto: H * 0.135, c1: st.equipo.c1, c2: st.equipo.c2, pose: 'patear', fase: 1 });
        const lado = st.tap ? st.tap.lado : 0;
        const tx = A.gx + A.gw * (0.5 + lado * 0.38);
        const ty = A.gy + A.gh * 0.78;
        const bx = U.lerp(W / 2, tx, st.anim), by = U.lerp(H * 0.62, ty, st.anim);
        trailPush(bx, by, W * 0.026);
        trailDraw();
        pelota(bx, by, W * 0.034, undefined, st.anim * 14);
        if (st.anim >= 1 && !st.impactoHecho) {
          st.impactoHecho = true;
          if (st.resultado.score >= 0.6) { golpearRed(tx, ty); emit(22, tx, ty, { c: '#3BE477', v: 120, vida: 0.6 }); shake(5); }
        }
        if (st.anim >= 1 && (st.postT = (st.postT || 0) + dt) > 0.35) return st.resultado;
      }
      dibujarParts(dt);
      return null;
    }
  };

  // ---- CABEZAZO ----
  JUEGOS.cabezazo = {
    init(dif) {
      return {
        fase: 'vuelo', t: 0, dif,
        dur: 1.6 - dif * 0.45,
        tapT: null, anim: 0
      };
    },
    tap(st) {
      if (st.fase === 'vuelo' && st.tapT === null) { st.tapT = st.t; U.vibrate(12); }
    },
    frame(st, dt) {
      st.t += dt;
      escena(st.tGlobal, st.gold, 0.4);
      const A = arco(dt);
      const dive = st.diveK ? { pose: 'dive', dir: st.diveK.dir, fase: st.diveK.t } : { pose: 'idle', lean: Math.sin(st.t * 3) * 0.3 };
      figura(A.gx + A.gw * 0.6, A.gy + A.gh, Object.assign({ alto: A.gh * 0.72, c1: '#E8B93B', c2: '#1c1c22', guantes: true }, dive));
      // marcador rival
      figura(W * 0.55, H * 0.66, { alto: H * 0.12, c1: '#8f2f3b', c2: '#57121c', pose: 'idle', lean: Math.sin(st.t * 2.4) * 0.2 });
      // zona de salto
      const zx = W * 0.42, zy = H * 0.6, zr = W * 0.085 + Math.sin(st.tGlobal * 5) * 3;
      ctx.strokeStyle = 'rgba(59,228,119,0.9)';
      ctx.lineWidth = 3;
      ctx.setLineDash([7, 6]);
      ctx.beginPath(); ctx.arc(zx, zy, zr, st.tGlobal * 2, st.tGlobal * 2 + Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);

      if (st.fase === 'vuelo') {
        const k = Math.min(1, st.t / st.dur);
        if (!st.slowHecho && k > 0.5) { st.slowHecho = true; slowmo(0.55, 0.35); }
        const bx = U.lerp(W * 1.08, W * 0.2, k);
        const by = H * 0.6 - Math.sin(k * Math.PI) * H * 0.3;
        st.spin = (st.spin || 0) + dt * 16;
        trailPush(bx, by, W * 0.028);
        trailDraw();
        pelota(bx, by, W * 0.04, undefined, st.spin);
        // tu figura esperando en la zona
        figura(zx, zy + H * 0.075, { alto: H * 0.13, c1: st.equipo.c1, c2: st.equipo.c2, pose: 'idle' });
        if (st.tapT !== null || k >= 1) {
          st.fase = 'salto'; st.anim = 0;
          st.resultado = resolverCabezazo(st, k);
          st.impact = { x: bx, y: by };
          st.saltoOk = st.tapT !== null;
        }
      } else if (st.fase === 'salto') {
        st.anim = Math.min(1, st.anim + dt * 2.6);
        const saltoH = st.saltoOk ? Math.sin(Math.min(1, st.anim * 2) * Math.PI) * H * 0.06 : 0;
        figura(zx, zy + H * 0.075 - saltoH, { alto: H * 0.13, c1: st.equipo.c1, c2: st.equipo.c2, pose: st.saltoOk ? 'correr' : 'idle', fase: 0.25 });
        if (st.anim < 0.25 && st.saltoOk) {
          // pelota viajando al punto de impacto
          pelota(U.lerp(st.impact.x, zx, st.anim * 4), U.lerp(st.impact.y, zy - H * 0.04, st.anim * 4), W * 0.036, undefined, st.spin);
        } else {
          if (!st.contacto) {
            st.contacto = true;
            if (st.saltoOk) { SFX.kick(); hitStop(0.06); shake(3); }
            trailReset();
          }
          const tx = A.gx + A.gw * st.tiro.x, ty = A.gy + A.gh * st.tiro.y;
          const kk = (st.anim - 0.25) / 0.75;
          const bx = U.lerp(zx, tx, kk), by = U.lerp(zy - H * 0.04, ty, kk);
          trailPush(bx, by, W * 0.024);
          trailDraw();
          pelota(bx, by, W * 0.034, undefined, st.spin + kk * 10);
          if (kk >= 1 && !st.impactoHecho) {
            st.impactoHecho = true;
            if (st.resultado.score >= 0.6) { golpearRed(tx, ty); emit(20, tx, ty, { c: '#3BE477', v: 110, vida: 0.6 }); shake(4); st.diveK = { dir: st.tiro.x < 0.5 ? -1 : 1, t: 0 }; }
          }
          if (st.diveK) st.diveK.t = Math.min(1, (st.diveK.t || 0) + dt * 2.4);
          if (kk >= 1 && (st.postT = (st.postT || 0) + dt) > 0.35) return st.resultado;
        }
      }
      dibujarParts(dt);
      return null;
    }
  };

  function resolverCabezazo(st, k) {
    if (st.tapT === null) { st.tiro = { x: 1.2, y: 0.9 }; return { score: 0.05, label: 'SE TE PASÓ POR ARRIBA' }; }
    const kTap = Math.min(1, st.tapT / st.dur);
    const err = Math.abs(kTap - 0.7);
    if (err < 0.05) { st.tiro = { x: 0.12, y: 0.25 }; return { score: 0.95, label: '¡FRENTAZO AL ÁNGULO!' }; }
    if (err < 0.11) { st.tiro = { x: 0.2, y: 0.55 }; return { score: U.chance(0.6) ? 0.75 : 0.4, label: '¡CABEZAZO FIRME!' }; }
    if (err < 0.19) { st.tiro = { x: 0.55, y: 0.5 }; return { score: 0.3, label: 'AL CUERPO DEL ARQUERO' }; }
    st.tiro = { x: kTap < 0.7 ? -0.1 : 1.15, y: 0.4 };
    return { score: 0.1, label: 'MAL CONECTADO' };
  }

  // ---- TANDA DE PENALES ----
  JUEGOS.penales = {
    init(dif) {
      return {
        fase: 'mira', t: 0, dif, tiroN: 0, goles: 0,
        vel: 2.6 + dif * 1.9,
        marcas: [], anim: 0, keeper: {}
      };
    },
    tap(st) {
      if (st.fase === 'mira') {
        st.miraLock = { mx: st.mx, my: st.my };
        st.power = 0.72 + (U.r() - 0.5) * 0.1;
        resolverPenal(st, true);
        st.fase = 'tiro'; st.anim = 0;
        patear(st, W / 2, H * 0.8);
        trailReset();
        st.keeper.dive = st.keeperDive;
      }
    },
    frame(st, dt) {
      st.t += dt;
      escena(st.tGlobal, st.gold, 0.5 + st.tiroN * 0.15);
      const A = arco(dt);
      const ballX = W / 2, ballY = H * 0.8, r = W * 0.045;

      // marcador de tanda
      for (let i = 0; i < 3; i++) {
        const m = st.marcas[i];
        ctx.fillStyle = m === undefined ? 'rgba(244,245,242,0.2)' : (m ? '#3BE477' : '#FF5F57');
        ctx.beginPath(); ctx.arc(W / 2 + (i - 1) * 34, H * 0.955, 9, 0, Math.PI * 2); ctx.fill();
        if (m !== undefined) {
          ctx.fillStyle = '#04070a';
          ctx.font = '800 11px system-ui'; ctx.textAlign = 'center';
          ctx.fillText(m ? '✓' : '✕', W / 2 + (i - 1) * 34, H * 0.955 + 4);
        }
      }

      if (st.fase === 'mira') {
        figura(A.gx + A.gw / 2, A.gy + A.gh, { alto: A.gh * 0.75, c1: '#E8B93B', c2: '#1c1c22', pose: 'idle', guantes: true, lean: Math.sin(st.t * 2.5) * 0.45 });
        figura(ballX - W * 0.12, ballY + 6, { alto: H * 0.13, c1: st.equipo.c1, c2: st.equipo.c2, pose: 'idle' });
        pelota(ballX, ballY, r, ballY + r);
        st.mx = 0.5 + 0.45 * Math.sin(st.t * st.vel);
        st.my = 0.5 + 0.4 * Math.sin(st.t * st.vel * 1.37 + 0.8);
        dibujarMira(A.gx + A.gw * st.mx, A.gy + A.gh * st.my, true, st.tGlobal);
      } else if (st.fase === 'tiro') {
        if (st.keeper.dive) st.keeper.dive.t = Math.min(1, st.anim * 1.1);
        figura(A.gx + A.gw / 2, A.gy + A.gh, st.keeper.dive
          ? { alto: A.gh * 0.75, c1: '#E8B93B', c2: '#1c1c22', pose: 'dive', guantes: true, dir: st.keeper.dive.dir, fase: st.keeper.dive.t }
          : { alto: A.gh * 0.75, c1: '#E8B93B', c2: '#1c1c22', pose: 'idle', guantes: true });
        figura(ballX - W * 0.035, ballY + 6, { alto: H * 0.13, c1: st.equipo.c1, c2: st.equipo.c2, pose: 'patear', fase: 1 });
        if (animarTiro(st, dt, A, { x: ballX, y: ballY }, { vel: 2.6 })) {
          const golEste = st.resultado.score >= 0.6;
          st.marcas.push(golEste);
          if (golEste) { st.goles++; }
          st.tiroN++;
          if (st.tiroN >= 3) {
            const mapa = [0.08, 0.4, 0.72, 1];
            return { score: mapa[st.goles], label: st.goles >= 3 ? '¡TANDA PERFECTA!' : st.goles + ' DE 3 · ' + (st.goles >= 2 ? 'CUMPLISTE' : 'NOCHE DURA') };
          }
          // siguiente tiro
          st.fase = 'mira'; st.t = 0; st.miraLock = null; st.keeper = {};
          st.anim = 0; st.impactoHecho = false; st.slowHecho = false; st.postT = 0;
          netHit = null; trailReset();
        }
      }
      dibujarParts(dt);
      return null;
    }
  };

  window.MG = { play, INFO };
})();
