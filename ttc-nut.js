/* TTC2026 trên khung Nutcracker: chuyển thể từ nutcracker/assets/common.js.
   Sơ đồ ghế, chọn hạng vé, quyền lợi, đếm ngược, hiện dần, FAQ, lightbox, điều hướng, hồ sơ nghệ sĩ, Early Bird. */
(function () {
  'use strict';

  var TIERS = [
    { id: 'platinum', name: 'Platinum', price: 2900000 },
    { id: 'diamond',  name: 'Diamond',  price: 1900000 },
    { id: 'gold',     name: 'Gold',     price: 1200000 },
    { id: 'silver',   name: 'Silver',   price: 800000 },
    { id: 'student',  name: 'Student',  price: 200000 }
  ];
  var COLORS = { platinum: '#62B8AA', diamond: '#D2394F', gold: '#E4BC62', silver: '#9AB0DE', student: '#DC9C7C' };
  var fmt = function (n) { return n.toLocaleString('vi-VN').replace(/,/g, '.') + 'đ'; };

  /* The comparison table supplies the descriptions, discounts and voucher links
     for the disclosures under the mobile ticket buttons. */
  function buildTierPerks(table, tier) {
    var panel = document.createElement('div');
    panel.className = 'tier-perks';
    panel.id = 'perks-' + tier.id;
    panel.hidden = true;
    var column = '[data-col="' + tier.id + '"]';
    var tag = table.tHead.querySelector(column + ' .tag');
    if (tag) {
      var note = document.createElement('p');
      note.className = 'perk-note';
      note.textContent = tag.textContent;
      panel.appendChild(note);
    }

    var perks = document.createElement('ul');
    var notes = [];
    Array.from(table.tBodies[0].rows).forEach(function (row, index) {
      var cell = row.querySelector(column);
      if (cell.querySelector('.no')) return;
      var item = document.createElement('li');
      var label = document.createElement('strong');
      var heading = row.cells[0];
      // A text-only cell names a tier-specific gift.
      label.textContent = cell.firstElementChild ? heading.firstChild.textContent.trim() : cell.textContent.trim();
      item.appendChild(label);
      var discount = cell.querySelector('b');
      if (discount) item.appendChild(discount.cloneNode(true));
      var description = heading.querySelector('span');
      if (description) {
        var detail = description.cloneNode(true);
        detail.hidden = true;
        detail.id = panel.id + '-note-' + index;
        notes.push(detail);
        item.appendChild(detail);
      }
      perks.appendChild(item);
    });
    if (perks.childElementCount) {
      panel.appendChild(perks);
    } else {
      var empty = document.createElement('p');
      empty.textContent = tier.id === 'student'
        ? 'Vé đứng xem hòa nhạc. Hạng Student không kèm các quyền lợi bổ sung.'
        : 'Hạng vé này không kèm các quyền lợi bổ sung.';
      panel.appendChild(empty);
    }
    if (notes.length) {
      var toggle = document.createElement('button');
      toggle.type = 'button';
      toggle.className = 'perk-more';
      toggle.textContent = 'Xem mô tả quyền lợi';
      toggle.setAttribute('aria-expanded', 'false');
      toggle.setAttribute('aria-controls', notes.map(function (detail) { return detail.id; }).join(' '));
      toggle.addEventListener('click', function () {
        var expand = toggle.getAttribute('aria-expanded') === 'false';
        notes.forEach(function (detail) { detail.hidden = !expand; });
        toggle.setAttribute('aria-expanded', expand);
        toggle.textContent = expand ? 'Thu gọn mô tả' : 'Xem mô tả quyền lợi';
      });
      panel.appendChild(toggle);
    }
    return panel;
  }

  /* ---------- Seat map + tiers ---------- */
  function initTickets(root) {
    if (!root) return;
    var host = root.querySelector('[data-seatmap]');
    var list = root.querySelector('[data-tier-list]');
    var tpl = root.querySelector('template[data-tier-tpl]');
    var current = root.querySelector('[data-current]');
    var bookingLink = current.querySelector('a');
    var seatedLabel = bookingLink.textContent;
    var table = root.querySelector('.bt');
    var benefits = root.querySelector('.benefits');
    var benefitsHeading = benefits.querySelector('h3');
    var phone = matchMedia('(max-width: 760px)');
    var svg = null, selected = null;

    TIERS.forEach(function (t) {
      var n = tpl.content.firstElementChild.cloneNode(true);
      n.dataset.tier = t.id;
      n.style.setProperty('--tier', COLORS[t.id]);
      n.querySelector('[data-f=name]').textContent = t.name;
      n.querySelector('[data-f=price]').textContent = fmt(t.price);
      list.append(n, buildTierPerks(table, t));
    });
    root.classList.add('with-tier-perks');

    function select(id) {
      var t = TIERS.filter(function (x) { return x.id === id; })[0] || null;
      selected = t ? id : null;
      root.querySelectorAll('[data-tier-list] [data-tier]').forEach(function (b) {
        var on = b.dataset.tier === selected;
        var perks = b.nextElementSibling;
        b.classList.toggle('is-on', on);
        perks.hidden = !phone.matches || !on;
        if (phone.matches) {
          b.setAttribute('aria-controls', perks.id);
          b.setAttribute('aria-expanded', on);
          b.removeAttribute('aria-pressed');
        } else {
          b.setAttribute('aria-pressed', on);
          b.removeAttribute('aria-expanded');
          b.removeAttribute('aria-controls');
        }
      });
      root.querySelectorAll('.legend [data-tier]').forEach(function (b) { b.classList.toggle('is-on', b.dataset.tier === selected); });
      root.querySelectorAll('[data-col]').forEach(function (c) { c.classList.toggle('is-col-on', c.dataset.col === selected); });
      table.classList.toggle('has-col', !!selected);
      if (svg) {
        svg.classList.toggle('has-active', !!selected);
        svg.querySelectorAll('.sm-tier').forEach(function (g) { g.classList.toggle('is-active', g.dataset.tier === selected); });
      }
      current.style.setProperty('--tier', t ? COLORS[t.id] : 'var(--gold)');
      current.querySelector('[data-f=name]').textContent = t ? t.name : 'Toàn bộ hạng vé';
      current.querySelector('[data-f=price]').textContent = t ? fmt(t.price) : fmt(TIERS[TIERS.length - 1].price) + ' đến ' + fmt(TIERS[0].price);
      bookingLink.textContent = selected === 'student' ? 'Chọn suất diễn' : seatedLabel;
    }
    function activate(id) { select(selected === id ? null : id); }

    root.addEventListener('click', function (e) {
      var b = e.target.closest('[data-tier]');
      if (b && root.contains(b) && !b.classList.contains('sm-tier')) activate(b.dataset.tier);
    });

    function loadMap() {
      fetch(host.dataset.src).then(function (r) { return r.text(); }).then(function (text) {
        host.innerHTML = text;
        svg = host.querySelector('svg');
        svg.addEventListener('click', function (e) { var g = e.target.closest('.sm-tier'); if (g) activate(g.dataset.tier); });
        select(selected);
      }).catch(function () { host.textContent = 'Không tải được sơ đồ khán phòng.'; });
    }
    if ('IntersectionObserver' in window) {
      var mapObserver = new IntersectionObserver(function (entries) {
        if (entries[0].isIntersecting) {
          mapObserver.disconnect();
          loadMap();
        }
      }, { rootMargin: '800px' });
      mapObserver.observe(host);
    } else {
      loadMap();
    }

    function layoutBenefits() {
      if (phone.matches) list.before(benefitsHeading);
      else benefits.prepend(benefitsHeading);
      select(selected);
    }
    phone.addEventListener('change', layoutBenefits);
    layoutBenefits();
  }

  /* ---------- Countdown ---------- */
  function initCountdown() {
    var els = document.querySelectorAll('[data-countdown]'); if (!els.length) return;
    var target = new Date('2026-12-19T17:30:00+07:00').getTime();
    function tick() {
      var d = Math.max(0, target - Date.now());
      var parts = { d: Math.floor(d / 864e5), h: Math.floor(d / 36e5) % 24, m: Math.floor(d / 6e4) % 60, s: Math.floor(d / 1e3) % 60 };
      els.forEach(function (el) {
        Object.keys(parts).forEach(function (k) {
          var n = el.querySelector('[data-' + k + ']'); if (n) n.textContent = String(parts[k]).padStart(2, '0');
        });
      });
    }
    tick(); setInterval(tick, 1000);
  }

  /* ---------- Reveal on scroll ---------- */
  function initReveal() {
    var items = document.querySelectorAll('.reveal');
    if (!('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      items.forEach(function (i) { i.classList.add('in'); }); return;
    }
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    items.forEach(function (i) { io.observe(i); });
  }

  /* ---------- FAQ: one open at a time ---------- */
  function initFaq() {
    var voucher = document.getElementById('voucher-nanohome');
    var voucherHash = '#' + voucher.id;
    var phone = matchMedia('(max-width: 760px)');
    var readerChoseAnswer = false;
    function setDefaultAnswer() {
      if (!readerChoseAnswer) voucher.open = !phone.matches || location.hash === voucherHash;
    }
    phone.addEventListener('change', setDefaultAnswer);
    setDefaultAnswer();
    document.querySelector('[data-faq]').addEventListener('click', function (e) {
      if (e.target.closest('summary')) readerChoseAnswer = true;
    });
    document.querySelectorAll('[data-faq] details').forEach(function (d, _, all) {
      d.addEventListener('toggle', function () {
        if (d.open) all.forEach(function (o) { if (o !== d) o.open = false; });
      });
    });
    function openVoucher() { readerChoseAnswer = true; voucher.open = true; }
    document.querySelectorAll('a[href="' + voucherHash + '"]').forEach(function (a) {
      a.addEventListener('click', openVoucher);
    });
    window.addEventListener('hashchange', function () {
      if (location.hash === voucherHash) openVoucher();
    });
  }

  /* ---------- Lightbox ---------- */
  function initLightbox() {
    var items = Array.prototype.slice.call(document.querySelectorAll('[data-lightbox]'));
    if (!items.length) return;
    var box = document.createElement('div');
    box.className = 'lb'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.hidden = true;
    box.innerHTML = '<button class="lb-x" aria-label="Đóng">×</button><button class="lb-p" aria-label="Ảnh trước">‹</button><figure><img alt=""><figcaption></figcaption></figure><button class="lb-n" aria-label="Ảnh sau">›</button>';
    document.body.appendChild(box);
    var img = box.querySelector('img'), cap = box.querySelector('figcaption'), i = 0, last;
    function show(n) {
      i = (n + items.length) % items.length;
      var a = items[i]; img.src = a.getAttribute('href'); img.alt = a.dataset.caption || ''; cap.textContent = a.dataset.caption || '';
    }
    function close() { box.hidden = true; document.documentElement.classList.remove('lb-open'); if (last) last.focus(); }
    items.forEach(function (a, n) {
      a.addEventListener('click', function (e) { e.preventDefault(); last = a; show(n); box.hidden = false; document.documentElement.classList.add('lb-open'); box.querySelector('.lb-x').focus(); });
    });
    box.addEventListener('click', function (e) {
      if (e.target === box || e.target.classList.contains('lb-x')) close();
      if (e.target.classList.contains('lb-p')) show(i - 1);
      if (e.target.classList.contains('lb-n')) show(i + 1);
    });
    document.addEventListener('keydown', function (e) {
      if (box.hidden) return;
      if (e.key === 'Escape') close(); if (e.key === 'ArrowLeft') show(i - 1); if (e.key === 'ArrowRight') show(i + 1);
    });
  }

  /* ---------- Header: scrolled state + active nav ---------- */
  function initNav() {
    var hdr = document.querySelector('[data-hdr]');
    function onScroll() { if (hdr) hdr.classList.toggle('is-scrolled', window.scrollY > 24); }
    onScroll(); window.addEventListener('scroll', onScroll, { passive: true });
    var links = document.querySelectorAll('[data-nav] a[href^="#"]');
    if (!('IntersectionObserver' in window) || !links.length) return;
    var map = {}; links.forEach(function (l) {
      var id = l.getAttribute('href').slice(1);
      (map[id] || (map[id] = [])).push(l);
    });
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting && map[e.target.id]) {
          links.forEach(function (l) { l.classList.remove('is-on'); l.removeAttribute('aria-current'); });
          map[e.target.id].forEach(function (l) { l.classList.add('is-on'); l.setAttribute('aria-current', 'location'); });
        }
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    Object.keys(map).forEach(function (id) { var s = document.getElementById(id); if (s) io.observe(s); });
  }

  /* ---------- Artist profiles (dialog) ---------- */
  function initProfiles() {
    document.addEventListener('click', function (e) {
      var o = e.target.closest('[data-open]');
      if (o) { var d = document.getElementById(o.dataset.open); if (d && d.showModal) { d.showModal(); document.documentElement.classList.add('lb-open'); } return; }
      var c = e.target.closest('[data-close]');
      if (c) { c.closest('dialog').close(); return; }
      if (e.target.tagName === 'DIALOG' && e.target.classList.contains('bio')) e.target.close();
    });
    document.querySelectorAll('dialog.bio').forEach(function (d) {
      d.addEventListener('close', function () { document.documentElement.classList.remove('lb-open'); });
    });
  }

  /* ---------- Repertoire arrows ---------- */
  function initStrips() {
    document.querySelectorAll('[data-strip]').forEach(function (wrap) {
      var strip = wrap.querySelector('.strip');
      wrap.querySelectorAll('[data-dir]').forEach(function (b) {
        b.addEventListener('click', function () {
          var step = strip.firstElementChild.getBoundingClientRect().width + 18;
          strip.scrollBy({ left: step * Number(b.dataset.dir), behavior: 'smooth' });
        });
      });
    });
  }

  /* ---------- Early Bird (hết hạn sau 26/11/2026) ---------- */
  function initOffer() {
    var badges = document.querySelectorAll('[data-expires-at]');
    var panel = document.querySelector('.ttc-panel');
    if (!badges.length) return;
    var dismissed = false, timer;
    if (panel) panel.querySelector('button').addEventListener('click', function () { dismissed = true; panel.hidden = true; });
    var deadline = Date.parse(badges[0].dataset.expiresAt);
    function update() {
      clearTimeout(timer);
      var remaining = deadline - Date.now(), live = remaining > 0;
      badges.forEach(function (b) { b.hidden = !live; });
      if (panel) panel.hidden = dismissed || !live;
      if (live) timer = setTimeout(update, Math.min(remaining, 2147483647));
    }
    update();
    window.addEventListener('pageshow', update);
    document.addEventListener('visibilitychange', update);
  }

  initTickets(document.querySelector('[data-tickets]'));
  initCountdown(); initReveal(); initFaq(); initLightbox(); initNav(); initProfiles(); initStrips(); initOffer();
})();
