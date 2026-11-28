/* TTC2026 · V10 "Hai thế giới": hiệu ứng riêng của bản V10.
   Tàn lửa bay lên ở nửa Cổ điển, tuyết rơi ở nửa Đương đại; hạt đi qua đường giao thoa sẽ đổi thế giới.
   Đường giao thoa đi theo con trỏ; thanh hồi bên phải theo dõi vị trí đọc. */
(function () {
  'use strict';
  var reduce = matchMedia('(prefers-reduced-motion: reduce)');
  var finePointer = matchMedia('(hover: hover) and (pointer: fine)');
  var hero = document.querySelector('[data-worlds]');

  /* ---------- Seam follows the pointer ---------- */
  var split = 0.5;
  if (hero) {
    hero.addEventListener('pointermove', function (e) {
      if (reduce.matches || !finePointer.matches) return;
      var r = hero.getBoundingClientRect();
      split = Math.max(.36, Math.min(.64, .5 + ((e.clientX - r.left) / r.width - .5) * .55));
      hero.style.setProperty('--split', (split * 100).toFixed(2) + '%');
    });
    hero.addEventListener('pointerleave', function () { split = .5; hero.style.setProperty('--split', '50%'); });
  }

  /* ---------- Embers + snow canvas ---------- */
  var canvas = document.getElementById('worlds');
  if (canvas && canvas.getContext) {
    var ctx = canvas.getContext('2d');
    var W = 0, H = 0, parts = [], raf = 0, last = 0, visible = true, seam = .5;
    function sprite(inner, mid, flake) {
      var c = document.createElement('canvas'); c.width = c.height = 64;
      var p = c.getContext('2d'); p.translate(32, 32);
      var g = p.createRadialGradient(0, 0, 0, 0, 0, 30);
      g.addColorStop(0, inner); g.addColorStop(.28, mid); g.addColorStop(1, 'rgba(0,0,0,0)');
      p.fillStyle = g; p.fillRect(-32, -32, 64, 64);
      if (flake) {
        p.strokeStyle = 'rgba(244,250,255,.95)'; p.lineWidth = 2.2; p.lineCap = 'round';
        for (var a = 0; a < 6; a++) {
          p.save(); p.rotate(a * Math.PI / 3); p.beginPath();
          p.moveTo(0, 0); p.lineTo(0, -22); p.moveTo(0, -12); p.lineTo(-6, -18); p.moveTo(0, -12); p.lineTo(6, -18);
          p.stroke(); p.restore();
        }
      }
      return c;
    }
    var EMBER = sprite('rgba(255,236,190,1)', 'rgba(243,160,70,.55)', false);
    var SNOW = sprite('rgba(255,255,255,.95)', 'rgba(220,235,255,.5)', false);
    var FLAKE = sprite('rgba(255,255,255,.9)', 'rgba(220,235,255,.4)', true);
    function make(anywhere) {
      var d = Math.random();
      return { x: Math.random() * W, y: anywhere ? Math.random() * H : null, d: d,
        r: d > .88 ? 4 + Math.random() * 3.5 : 1 + Math.random() * 2.4, vx: (Math.random() - .5) * 14, vy: 0,
        ph: Math.random() * 6.28, flick: Math.random() * 6.28, big: d > .88, warm: 0 };
    }
    function size() {
      var dpr = Math.min(finePointer.matches ? 1.75 : 1, devicePixelRatio || 1), ow = W, oh = H;
      W = canvas.clientWidth; H = canvas.clientHeight;
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      parts.forEach(function (p) { p.x = ow ? p.x / ow * W : p.x; p.y = oh ? p.y / oh * H : p.y; });
      var n = Math.round(Math.max(finePointer.matches ? 90 : 48, Math.min(240, W * H / 6000)));
      while (parts.length < n) parts.push(make(true));
      parts.length = n;
      parts.forEach(function (p) { if (p.y === null) p.y = Math.random() * H; p.warm = p.x < W * seam ? 1 : 0; });
    }
    function frame(now) {
      var dt = Math.min((now - last) / 1000, .04); last = now;
      seam += (split - seam) * Math.min(1, dt * 3);
      var sx = W * seam;
      ctx.clearRect(0, 0, W, H);
      for (var i = 0; i < parts.length; i++) {
        var p = parts[i];
        var target = p.x < sx ? 1 : 0;
        p.warm += (target - p.warm) * Math.min(1, dt * 2.5);
        var speed = 16 + p.d * 30;
        var vyTarget = p.warm * -(speed * .9) + (1 - p.warm) * speed;
        p.vy += (vyTarget - p.vy) * Math.min(1, dt * 2);
        p.ph += dt * .6; p.flick += dt * (4 + p.d * 4);
        p.x += (p.vx * .4 + Math.sin(p.ph) * (6 + p.d * 10)) * dt;
        p.y += p.vy * dt;
        if (p.y < -10) { p.y = H + 10; p.x = Math.random() * W; }
        if (p.y > H + 10) { p.y = -10; p.x = Math.random() * W; }
        if (p.x < -10) p.x = W + 10; if (p.x > W + 10) p.x = -10;
        var flick = .75 + Math.sin(p.flick) * .25;
        var a = (p.big ? .55 : .35 + p.d * .4);
        if (p.warm > .02) {
          ctx.globalAlpha = a * p.warm * flick;
          ctx.drawImage(EMBER, p.x - p.r, p.y - p.r, p.r * 2, p.r * 2);
        }
        if (p.warm < .98) {
          ctx.globalAlpha = a * (1 - p.warm);
          ctx.drawImage(p.big ? FLAKE : SNOW, p.x - p.r, p.y - p.r, p.r * 2, p.r * 2);
        }
      }
      ctx.globalAlpha = 1;
      raf = requestAnimationFrame(frame);
    }
    function sync() {
      var run = visible && !document.hidden && !reduce.matches;
      if (run && !raf) { last = performance.now(); raf = requestAnimationFrame(frame); }
      if (!run && raf) { cancelAnimationFrame(raf); raf = 0; }
      if (reduce.matches) ctx.clearRect(0, 0, W, H);
    }
    size(); addEventListener('resize', size, { passive: true });
    document.addEventListener('visibilitychange', sync); reduce.addEventListener('change', sync);
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { visible = es[0].isIntersecting; sync(); }).observe(canvas);
    sync();
  }

  /* ---------- Act rail (desktop) ---------- */
  var sections = Array.prototype.slice.call(document.querySelectorAll('main .sec[id]')).filter(function (s) { return s.querySelector('.eyebrow b'); });
  if (sections.length && 'IntersectionObserver' in window) {
    var rail = document.createElement('nav');
    rail.className = 'w-rail'; rail.setAttribute('aria-label', 'Các hồi của trang');
    sections.forEach(function (s) {
      var label = s.querySelector('.eyebrow').textContent.replace(s.querySelector('.eyebrow b').textContent, '').trim();
      var a = document.createElement('a'); a.href = '#' + s.id;
      a.innerHTML = '<span></span><i aria-hidden="true"></i>'; a.querySelector('span').textContent = label;
      rail.appendChild(a);
    });
    document.body.appendChild(rail);
    var links = rail.querySelectorAll('a');
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        var idx = sections.indexOf(e.target);
        links.forEach(function (l, n) {
          l.classList.toggle('is-on', n === idx); l.classList.toggle('is-past', n < idx);
          if (n === idx) l.setAttribute('aria-current', 'location'); else l.removeAttribute('aria-current');
        });
        rail.classList.toggle('on-light', e.target.classList.contains('light') && e.target.id !== 'su-kien');
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    sections.forEach(function (s) { io.observe(s); });
    if (hero) new IntersectionObserver(function (es) { rail.classList.toggle('is-on', !es[0].isIntersecting); }, { threshold: .2 }).observe(hero);
  }
  var colors = ['#F1D594', '#FFF4D6', '#BFD8FF', '#E9C77D'];
  var lastSpark = 0;
  function spark(x, y, burst) {
    var n = burst ? 14 : 1;
    for (var i = 0; i < n; i++) {
      var s = document.createElement('i');
      s.className = 'g-spark';
      var a = Math.random() * Math.PI * 2, d = burst ? 30 + Math.random() * 50 : 10 + Math.random() * 18;
      s.style.left = x + 'px'; s.style.top = y + 'px';
      s.style.setProperty('--s', (burst ? 8 + Math.random() * 8 : 6 + Math.random() * 7).toFixed(1) + 'px');
      s.style.setProperty('--c', colors[(Math.random() * colors.length) | 0]);
      s.style.setProperty('--dx', (Math.cos(a) * d).toFixed(1) + 'px');
      s.style.setProperty('--dy', (burst ? Math.sin(a) * d : 14 + Math.random() * 22).toFixed(1) + 'px');
      document.body.appendChild(s);
      setTimeout(function (el) { el.remove(); }, 950, s);
    }
  }
  document.querySelectorAll('#loi-hen').forEach(function (zone) {
    zone.addEventListener('pointermove', function (e) {
      if (reduce.matches || !finePointer.matches) return;
      var now = performance.now(); if (now - lastSpark < 45) return; lastSpark = now;
      spark(e.clientX, e.clientY, false);
    });
  });
  document.addEventListener('click', function (e) {
    var b = e.target.closest('#loi-hen .btn-gold');
    if (b && !reduce.matches) spark(e.clientX, e.clientY, true);
  });

})();
