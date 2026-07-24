/* ============================================================
   FULBOLITO — util.js
   RNG con semilla, helpers, storage.
   ============================================================ */
(function () {
  'use strict';

  let _rng = Math.random;

  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function seedFromString(s) {
    let h = 1779033703 ^ s.length;
    for (let i = 0; i < s.length; i++) {
      h = Math.imul(h ^ s.charCodeAt(i), 3432918353);
      h = (h << 13) | (h >>> 19);
    }
    return h >>> 0;
  }

  const U = {
    setSeed(seed) {
      _rng = (seed === null || seed === undefined) ? Math.random : mulberry32(typeof seed === 'string' ? seedFromString(seed) : seed);
    },
    r() { return _rng(); },
    ri(a, b) { return a + Math.floor(_rng() * (b - a + 1)); },
    pick(arr) { return arr[Math.floor(_rng() * arr.length)]; },
    pickW(arr, wfn) {
      const ws = arr.map(wfn);
      let total = ws.reduce((s, w) => s + w, 0);
      if (total <= 0) return U.pick(arr);
      let x = _rng() * total;
      for (let i = 0; i < arr.length; i++) { x -= ws[i]; if (x <= 0) return arr[i]; }
      return arr[arr.length - 1];
    },
    chance(p) { return _rng() < p; },
    shuffle(arr) {
      const a = arr.slice();
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(_rng() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
      }
      return a;
    },
    clamp(v, a, b) { return Math.max(a, Math.min(b, v)); },
    lerp(a, b, t) { return a + (b - a) * t; },

    money(n) {
      const neg = n < 0; n = Math.abs(n);
      let s;
      if (n >= 1e6) s = 'US$ ' + (n / 1e6).toFixed(n >= 1e7 ? 0 : 1).replace('.0', '') + 'M';
      else if (n >= 1e3) s = 'US$ ' + Math.round(n / 1e3) + 'K';
      else s = 'US$ ' + Math.round(n);
      return (neg ? '−' : '') + s;
    },
    num(n) { return (n | 0).toLocaleString('es-AR'); },
    signo(n) { return (n > 0 ? '+' : '') + n; },

    todayKey() {
      const d = new Date();
      return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    },

    save(k, v) { try { localStorage.setItem('fulbolito.' + k, JSON.stringify(v)); } catch (e) { /* lleno */ } },
    load(k, def) {
      try {
        const raw = localStorage.getItem('fulbolito.' + k);
        return raw === null ? def : JSON.parse(raw);
      } catch (e) { return def; }
    },
    del(k) { try { localStorage.removeItem('fulbolito.' + k); } catch (e) {} },

    esc(s) {
      return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    },

    vibrate(ms) { if (navigator.vibrate) { try { navigator.vibrate(ms); } catch (e) {} } }
  };

  U.seedFromString = seedFromString;
  window.U = U;
})();
