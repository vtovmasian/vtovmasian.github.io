/* Vahagn Tovmasian — site behaviour. No tracking, no dependencies. */
(function () {
  'use strict';
  var reduceMq = window.matchMedia('(prefers-reduced-motion: reduce)');
  var paused = false;
  function motionOff() { return paused || reduceMq.matches; }

  /* ---------- braid frame: a two-strand over-under ribbon that loops around the whole page ---------- */
  var GOLD = '#C9A75A', GREEN = '#1E3A2B', CREAM = '#F4EFE3';
  var hero = document.querySelector('.hero'), foot = document.querySelector('footer'), svg = document.querySelector('.braid'), nav = document.querySelector('.nav');
  function f(x) { return x.toFixed(1); }
  function drawBraid(W, H) {
    var small = W < 820, tiny = W < 480;
    var XL = tiny ? 14 : small ? 18 : 28, XR = W - XL, RC = tiny ? 30 : small ? 40 : 60;
    var gap = small ? 18 : 16;
    // crosses just under the nav at the top, and just above the footer text at the bottom
    var YT = nav.offsetTop + nav.offsetHeight + gap;
    var footTop = foot.offsetTop, YB = footTop + foot.firstElementChild.offsetTop - gap - 8;
    var PI = Math.PI;
    var segs = [
      { k: 'line', a: [XL, YB - RC], b: [XL, YT + RC] },
      { k: 'arc', c: [XL + RC, YT + RC], a0: PI, a1: 1.5 * PI },
      { k: 'line', a: [XL + RC, YT], b: [XR - RC, YT] },
      { k: 'arc', c: [XR - RC, YT + RC], a0: 1.5 * PI, a1: 2 * PI },
      { k: 'line', a: [XR, YT + RC], b: [XR, YB - RC] },
      { k: 'arc', c: [XR - RC, YB - RC], a0: 0, a1: 0.5 * PI },
      { k: 'line', a: [XR - RC, YB], b: [XL + RC, YB] },
      { k: 'arc', c: [XL + RC, YB - RC], a0: 0.5 * PI, a1: PI }
    ];
    var lens = segs.map(function (g) { return g.k === 'line' ? Math.hypot(g.b[0] - g.a[0], g.b[1] - g.a[1]) : RC * (g.a1 - g.a0); });
    var L = lens.reduce(function (a, b) { return a + b; }, 0);
    function at(u) {
      u = (u + L) % L;
      for (var i = 0; i < segs.length; i++) {
        var g = segs[i], l = lens[i];
        if (u <= l || i === segs.length - 1) {
          if (g.k === 'line') {
            var t = Math.min(1, u / l), tx = (g.b[0] - g.a[0]) / l, ty = (g.b[1] - g.a[1]) / l;
            return [g.a[0] + (g.b[0] - g.a[0]) * t, g.a[1] + (g.b[1] - g.a[1]) * t, -ty, tx];
          }
          var a = g.a0 + u / RC;
          return [g.c[0] + RC * Math.cos(a), g.c[1] + RC * Math.sin(a), -Math.cos(a), -Math.sin(a)];
        }
        u -= l;
      }
    }
    var EDGE = tiny ? 10 : small ? 11 : 14, AMP = tiny ? 4.6 : small ? 5.2 : 6.5;
    var RO = tiny ? 3.4 : small ? 3.8 : 4.4, RI = tiny ? 1.5 : small ? 1.7 : 2.0, PER = tiny ? 19 : small ? 21 : 26;
    var out = [];
    [-EDGE, EDGE].forEach(function (o) {
      var n = Math.round(L / 6), pts = [];
      for (var i = 0; i < n; i++) { var p = at(L * i / n); pts.push(f(p[0] + p[2] * o) + ' ' + f(p[1] + p[3] * o)); }
      out.push('<path d="M' + pts.join(' L') + ' Z" fill="none" stroke="' + GOLD + '" stroke-width="1.1"/>');
    });
    // a whole number of periods, so the weave meets itself cleanly
    var periods = Math.round(L / PER), Pd = L / periods, under = [], over = [];
    for (var k = 0; k < periods * 2; k++) {
      [1, -1].forEach(function (sgn) {
        var ps = [];
        for (var i = 0; i <= 6; i++) {
          var u = k * Pd / 2 - Pd / 4 + Pd / 2 * i / 6, p = at(u), o = sgn * AMP * Math.sin(2 * PI * u / Pd);
          ps.push(f(p[0] + p[2] * o) + ' ' + f(p[1] + p[3] * o));
        }
        ((sgn === 1) === (k % 2 === 0) ? over : under).push('M' + ps.join(' L'));
      });
    }
    function strands(list) {
      var d = list.join('');
      return '<path d="' + d + '" fill="none" stroke="' + GOLD + '" stroke-width="' + RO + '" stroke-linejoin="round"/>' +
             '<path d="' + d + '" fill="none" stroke="url(#braid-core)" stroke-width="' + RI + '" stroke-linejoin="round"/>';
    }
    // the core of each strand takes the colour of whatever it runs over: green, cream, green
    var y1 = hero.offsetHeight / H, y2 = footTop / H;
    var core = '<defs><linearGradient id="braid-core" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="' + H + '">' +
      [[0, GREEN], [y1, GREEN], [y1, CREAM], [y2, CREAM], [y2, GREEN], [1, GREEN]].map(function (s) {
        return '<stop offset="' + s[0].toFixed(5) + '" stop-color="' + s[1] + '"/>';
      }).join('') + '</linearGradient></defs>';
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    svg.innerHTML = core + out.join('') + strands(under) + strands(over);
  }
  if (hero && foot && svg && nav) {
    var lastKey = '';
    var maybeBraid = function () {
      var W = document.body.clientWidth, H = document.body.clientHeight;
      var key = [W, H, hero.offsetHeight, foot.offsetTop].join();
      if (key !== lastKey) { lastKey = key; drawBraid(W, H); }
    };
    if (window.ResizeObserver) {
      var ro = new ResizeObserver(maybeBraid);
      [document.body, hero, foot].forEach(function (el) { ro.observe(el); });
    }
    window.addEventListener('resize', maybeBraid);
    if (document.fonts) document.fonts.ready.then(function () { lastKey = ''; maybeBraid(); });
    maybeBraid();
  }

  /* ---------- typed headline ---------- */
  var typedEl = document.querySelector('.typed-text');
  var phrase = typedEl ? typedEl.getAttribute('data-text') : '';
  var ci = 0, typeTimer = null;
  function typeStep() {
    if (motionOff()) { typedEl.textContent = phrase; return; }
    ci++;
    typedEl.textContent = phrase.slice(0, ci);
    if (ci < phrase.length) typeTimer = setTimeout(typeStep, 130);
  }
  if (typedEl) {
    if (motionOff()) typedEl.textContent = phrase;
    else { typedEl.textContent = ''; typeTimer = setTimeout(typeStep, 600); }
  }

  /* ---------- pause button ---------- */
  var pauseBtn = document.querySelector('.pause');
  if (pauseBtn) pauseBtn.addEventListener('click', function () {
    paused = !paused;
    pauseBtn.setAttribute('aria-pressed', paused ? 'true' : 'false');
    pauseBtn.setAttribute('aria-label', paused ? 'Play animations' : 'Pause animations');
    document.documentElement.classList.toggle('paused', paused);
    if (paused) { clearTimeout(typeTimer); if (typedEl) typedEl.textContent = phrase; }
  });

  /* ---------- bio toggle and copy ---------- */
  var segBtns = document.querySelectorAll('.seg button'), bios = document.querySelectorAll('.bio-text > div'), copyBtn = document.querySelector('.copy');
  var bioMode = 0, copyTimer = null;
  Array.prototype.forEach.call(segBtns, function (btn, i) {
    btn.addEventListener('click', function () {
      bioMode = i;
      Array.prototype.forEach.call(segBtns, function (b, j) { b.setAttribute('aria-pressed', j === i ? 'true' : 'false'); });
      Array.prototype.forEach.call(bios, function (d, j) { if (j === i) d.removeAttribute('hidden'); else d.setAttribute('hidden', ''); });
    });
  });
  if (copyBtn) copyBtn.addEventListener('click', function () {
    var txt = Array.prototype.map.call(bios[bioMode].querySelectorAll('p'), function (p) { return p.textContent.trim(); }).join('\n\n');
    if (!navigator.clipboard) return;
    navigator.clipboard.writeText(txt).then(function () {
      copyBtn.textContent = 'Copied ✓';
      clearTimeout(copyTimer);
      copyTimer = setTimeout(function () { copyBtn.textContent = 'Copy this bio'; }, 1800);
    }, function () {});
  });

  /* ---------- bibtex toggle and copy ---------- */
  Array.prototype.forEach.call(document.querySelectorAll('.row-bib'), function (btn) {
    btn.addEventListener('click', function () {
      var id = btn.getAttribute('aria-controls');
      var panel = id ? document.getElementById(id) : null;
      if (!panel) return;
      var expanded = btn.getAttribute('aria-expanded') === 'true';
      btn.setAttribute('aria-expanded', expanded ? 'false' : 'true');
      if (expanded) panel.setAttribute('hidden', '');
      else panel.removeAttribute('hidden');
    });
  });
  Array.prototype.forEach.call(document.querySelectorAll('.bib-copy'), function (btn) {
    var timer = null;
    btn.addEventListener('click', function () {
      var panel = btn.closest('.bib-panel');
      var pre = panel ? panel.querySelector('pre') : null;
      if (!pre || !navigator.clipboard) return;
      navigator.clipboard.writeText(pre.textContent.trim()).then(function () {
        btn.textContent = 'Copied ✓';
        clearTimeout(timer);
        timer = setTimeout(function () { btn.textContent = 'Copy BibTeX'; }, 1800);
      }, function () {});
    });
  });

  /* ---------- the d20 ---------- */
  class Die {
    constructor(canvas) { this.dieEl = canvas; this.buildDie(); }
    buildDie() {
      var p = (1 + Math.sqrt(5)) / 2, V = [], F = [];
      [[0,1,p],[0,-1,p],[0,1,-p],[0,-1,-p],[1,p,0],[-1,p,0],[1,-p,0],[-1,-p,0],[p,0,1],[-p,0,1],[p,0,-1],[-p,0,-1]].forEach(function (v) {
        var l = Math.hypot(v[0], v[1], v[2]); V.push([v[0] / l, v[1] / l, v[2] / l]);
      });
      var d = function (a, b) { return Math.hypot(a[0]-b[0], a[1]-b[1], a[2]-b[2]); }, e = d(V[0], V[1]);
      for (var i = 0; i < 12; i++) for (var j = i + 1; j < 12; j++) for (var k = j + 1; k < 12; k++) {
        if (Math.abs(d(V[i],V[j]) - e) < 1e-6 && Math.abs(d(V[i],V[k]) - e) < 1e-6 && Math.abs(d(V[j],V[k]) - e) < 1e-6) {
          var c = [(V[i][0]+V[j][0]+V[k][0])/3, (V[i][1]+V[j][1]+V[k][1])/3, (V[i][2]+V[j][2]+V[k][2])/3];
          var cl = Math.hypot(c[0], c[1], c[2]), n = [c[0]/cl, c[1]/cl, c[2]/cl];
          var u = [V[i][0]-c[0], V[i][1]-c[1], V[i][2]-c[2]], ul = Math.hypot(u[0], u[1], u[2]);
          u = [u[0]/ul, u[1]/ul, u[2]/ul];
          var r = [u[1]*n[2]-u[2]*n[1], u[2]*n[0]-u[0]*n[2], u[0]*n[1]-u[1]*n[0]];
          F.push({ v: [i, j, k], n: n, u: u, r: r, num: 0 });
        }
      }
      // opposite faces sum to 21, like a real d20
      var next = 1;
      F.forEach(function (f) {
        if (f.num) return;
        f.num = next;
        F.forEach(function (g) { if (!g.num && Math.abs(g.n[0]+f.n[0]) + Math.abs(g.n[1]+f.n[1]) + Math.abs(g.n[2]+f.n[2]) < 1e-6) g.num = 21 - next; });
        next++;
      });
      this.V = V; this.F = F; this.edge = e;
    }
    mul(A, B) {
      var C = [[0,0,0],[0,0,0],[0,0,0]];
      for (var i = 0; i < 3; i++) for (var j = 0; j < 3; j++) C[i][j] = A[i][0]*B[0][j] + A[i][1]*B[1][j] + A[i][2]*B[2][j];
      return C;
    }
    axisAngle(a, t) {
      var c = Math.cos(t), s = Math.sin(t), C = 1 - c, x = a[0], y = a[1], z = a[2];
      return [[c + x*x*C, x*y*C - z*s, x*z*C + y*s], [y*x*C + z*s, c + y*y*C, y*z*C - x*s], [z*x*C - y*s, z*y*C + x*s, c + z*z*C]];
    }
    tilt() { return this.mul(this.axisAngle([1,0,0], -0.38), this.axisAngle([0,1,0], 0.3)); }
    targetFor(num) {
      var f = this.F.filter(function (g) { return g.num === num; })[0];
      return [f.r.slice(), f.u.slice(), f.n.slice()];
    }
    restFor(num) { return this.mul(this.tilt(), this.targetFor(num)); }
    drawDie(R, dx, lift) {
      var cv = this.dieEl; if (!cv) return;
      var dpr = window.devicePixelRatio || 1, W = 260, H = 240;
      if (cv.width !== W * dpr) { cv.width = W * dpr; cv.height = H * dpr; }
      var g = cv.getContext('2d'), rad = 58, cx = 130 + dx, cy = 150 - lift, up = Math.min(1, lift / 110);
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, W, H);
      // shadow on the table
      g.fillStyle = 'rgba(30,58,43,' + (0.2 - up * 0.12).toFixed(3) + ')';
      g.beginPath(); g.ellipse(130 + dx, 210, rad * (0.85 - up * 0.4), 8 * (1 - up * 0.4), 0, 0, Math.PI * 2); g.fill();
      var ap = function (v) { return [R[0][0]*v[0] + R[0][1]*v[1] + R[0][2]*v[2], R[1][0]*v[0] + R[1][1]*v[1] + R[1][2]*v[2], R[2][0]*v[0] + R[2][1]*v[1] + R[2][2]*v[2]]; };
      var P = this.V.map(ap), L = [-0.35, 0.62, 0.7];
      var fs = rad * this.edge * 0.3;
      g.lineJoin = 'round';
      for (var i = 0; i < this.F.length; i++) {
        var f = this.F[i], n = ap(f.n);
        if (n[2] <= 0.001) continue;
        var a = P[f.v[0]], b = P[f.v[1]], c = P[f.v[2]];
        var k = Math.max(0, n[0]*L[0] + n[1]*L[1] + n[2]*L[2]);
        var col = [24 + 44*k, 46 + 62*k, 34 + 48*k].map(Math.round);
        g.beginPath();
        g.moveTo(cx + a[0]*rad, cy - a[1]*rad); g.lineTo(cx + b[0]*rad, cy - b[1]*rad); g.lineTo(cx + c[0]*rad, cy - c[1]*rad); g.closePath();
        g.fillStyle = 'rgb(' + col.join(',') + ')'; g.fill();
        g.strokeStyle = '#C9A75A'; g.lineWidth = 1.5; g.stroke();
        var alpha = Math.min(1, Math.max(0, (n[2] - 0.12) / 0.45));
        if (alpha <= 0) continue;
        var u = ap(f.u), r = ap(f.r);
        var mx = cx + (a[0] + b[0] + c[0]) / 3 * rad, my = cy - (a[1] + b[1] + c[1]) / 3 * rad;
        g.setTransform(dpr * r[0], -dpr * r[1], -dpr * u[0], dpr * u[1], dpr * mx, dpr * my);
        g.globalAlpha = alpha;
        g.fillStyle = '#F4EFE3'; g.font = fs.toFixed(1) + 'px Newsreader, Georgia, serif';
        g.textAlign = 'center'; g.textBaseline = 'middle';
        var label = String(f.num) + ((f.num === 6 || f.num === 9) ? '.' : '');
        g.fillText(label, 0, fs * 0.08);
        g.globalAlpha = 1;
        g.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
    }
    scramble(text, upto) {
      var glyphs = 'աբգդեզէըթժիլխծկհձղճմյնշոչպջռսվտրցւփքօֆABCDEFGHJKLMNPQRSTUVWXYZ0123456789';
      var out = '';
      for (var i = 0; i < text.length; i++) {
        var ch = text[i];
        out += (i < upto || ch === ' ' || ch === '.' || ch === ',') ? ch : glyphs[Math.floor(Math.random() * glyphs.length)];
      }
      return out;
    }
    factFor(v) {
      if (v === 1) return 'Natural 1. Critical failure: this fact has been retracted. Roll again?';
      if (v === 20) return 'Natural 20! Critical success: Tell me you rolled it next time we talk.';
      if (v <= 4) return 'I learned to program by writing Minecraft plugins.';
      if (v <= 6) return 'I speak Armenian, English, French and Spanish, and I am slowly learning Mandarin.';
      if (v <= 8) return 'I play D&D most weeks. When I am not the DM, I like thinking of new character ideas and ending up picking a druid anyway.';
      if (v <= 10) return 'Nature is the reason I got into biology and I love marine life and plants!';
      if (v <= 12) return 'My first research experience was in the wet-lab working on an oligonucleotide aptamer-based molecular fingerprinting approach. It also doubles as DNA cryptography/computation!';
      if (v <= 14) return 'Something I believe firmly: a computational model alone is incomplete until experimentation has validated it.';
      if (v <= 16) return 'The origin of my name is Vahagn Vishapakagh, the old Armenian god of war and slayer of dragons. I mostly slay bugs.';
      return 'My favourite part of any project is the first conversation with the person who needs it.';
    }
  }
  var dieBtn = document.querySelector('.die'), canvas = document.querySelector('.die canvas');
  var labelEl = document.querySelector('.fact .label'), textEl = document.querySelector('.fact .text'), liveEl = document.querySelector('.fact .sr');
  if (dieBtn && canvas) {
    var die = new Die(canvas), rolling = false, lastFace = 20;
    var rest = function () { die.drawDie(die.restFor(lastFace), 0, 0); };
    rest();
    if (document.fonts) document.fonts.ready.then(function () { if (!rolling) rest(); });
    dieBtn.addEventListener('click', function () {
      if (rolling) return;
      var final = 1 + Math.floor(Math.random() * 20), fact = die.factFor(final);
      if (motionOff()) {
        lastFace = final; rest();
        labelEl.textContent = 'You rolled ' + final; textEl.textContent = fact;
        liveEl.textContent = 'You rolled ' + final + '. ' + fact;
        return;
      }
      rolling = true; liveEl.textContent = '';
      labelEl.textContent = 'Rolling…';
      var T = die.targetFor(final), tilt = die.tilt();
      var rnd = function (a, b) { return a + Math.random() * (b - a); };
      var norm = function (v) { var l = Math.hypot(v[0], v[1], v[2]); return [v[0] / l, v[1] / l, v[2] / l]; };
      var rollAxis = function (noise) { return norm([rnd(-noise, noise), rnd(-noise, noise) + 0.25, -1]); };
      var TIP = Math.PI - Math.acos(-Math.sqrt(5) / 3);
      var segs = [
        { k: 'fall', d: 0.34, a: norm([rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)]), th: rnd(3.2, 4.2), h: 105 },
        { k: 'hop', d: 0.42, a: norm([rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)]), th: rnd(2.6, 3.4), h: 52 },
        { k: 'hop', d: 0.29, a: rollAxis(0.7), th: rnd(1.6, 2.2), h: 20 },
        { k: 'hop', d: 0.17, a: rollAxis(0.4), th: rnd(0.7, 1.0), h: 6 },
        { k: 'tip', d: 0.17, a: rollAxis(0.25), th: TIP, h: 0 },
        { k: 'tip', d: 0.22, a: rollAxis(0.25), th: TIP, h: 0 },
        { k: 'tip', d: 0.32, a: rollAxis(0.2), th: TIP, h: 0 }
      ];
      if (Math.random() < 0.4) segs.splice(4, 1);
      var M = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
      for (var i = segs.length - 1; i >= 0; i--) { M = die.mul(die.axisAngle(segs[i].a, -segs[i].th), M); segs[i].M0 = M; }
      var total = segs.reduce(function (t, g) { return t + g.d; }, 0), SETTLE = 0.32, DECODE = 0.7;
      var wobAx = segs[segs.length - 1].a, t0 = performance.now(), fr = 0, landed = false;
      var smooth = function (x) { return x * x * (3 - 2 * x); };
      // hold the fact's final height while it scrambles, so the footer and braid stay still
      textEl.textContent = fact;
      textEl.style.height = textEl.offsetHeight + 'px';
      // on phones the die is centred, so start it just inside the canvas instead of cut off at the edge
      var travel = window.matchMedia('(max-width: 820px)').matches ? 70 : 120;
      textEl.textContent = die.scramble(fact, 0);
      var tick = function (now) {
        var t = (now - t0) / 1000, R, lift = 0, dx;
        if (t < total) {
          var acc = 0, g = segs[0], fl = 0;
          for (var i = 0; i < segs.length; i++) { if (t < acc + segs[i].d) { g = segs[i]; fl = (t - acc) / segs[i].d; break; } acc += segs[i].d; }
          R = die.mul(die.axisAngle(g.a, g.th * (g.k === 'tip' ? smooth(fl) : fl)), g.M0);
          if (g.k === 'fall') lift = g.h * (1 - fl * fl);
          else if (g.k === 'hop') lift = 4 * g.h * fl * (1 - fl);
          else lift = 5 * Math.sin(Math.PI * fl);
          dx = -travel * Math.pow(1 - t / total, 1.6);
        } else {
          var w = Math.min(1, (t - total) / SETTLE);
          R = die.axisAngle(wobAx, 0.09 * Math.sin(w * Math.PI * 2.5) * (1 - w));
          dx = 0;
        }
        die.drawDie(die.mul(tilt, die.mul(R, T)), dx, lift);
        fr++;
        if (t < total + SETTLE) {
          if (fr % 4 === 0) textEl.textContent = die.scramble(fact, 0);
          requestAnimationFrame(tick);
          return;
        }
        if (!landed) { landed = true; labelEl.textContent = 'You rolled ' + final; }
        var d = Math.min(1, (t - total - SETTLE) / DECODE);
        if (d < 1) {
          if (fr % 2 === 0) textEl.textContent = die.scramble(fact, Math.floor(d * fact.length));
          requestAnimationFrame(tick);
        } else {
          textEl.textContent = fact; textEl.style.height = ''; lastFace = final; rolling = false;
          liveEl.textContent = 'You rolled ' + final + '. ' + fact;
        }
      };
      requestAnimationFrame(tick);
    });
  }
})();
