/* =============================================================
   Md Badrul Hasan — site behaviour
   One file, loaded on every page. Each block exits quietly if the
   markup it needs is not on the current page.
   ============================================================= */
(function () {
  'use strict';

  /* --- Mobile navigation ------------------------------------- */
  var toggle = document.querySelector('.nav-toggle');
  var nav = document.getElementById('site-nav');

  if (toggle && nav) {
    var setNav = function (open) {
      nav.classList.toggle('is-open', open);
      toggle.setAttribute('aria-expanded', String(open));
    };

    toggle.addEventListener('click', function () {
      setNav(toggle.getAttribute('aria-expanded') !== 'true');
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && nav.classList.contains('is-open')) {
        setNav(false);
        toggle.focus();
      }
    });

    document.addEventListener('click', function (e) {
      if (!nav.classList.contains('is-open')) return;
      if (!nav.contains(e.target) && !toggle.contains(e.target)) setNav(false);
    });

    nav.addEventListener('click', function (e) {
      if (e.target.tagName === 'A') setNav(false);
    });
  }

  /* --- Mark the current page in the nav ----------------------- */
  var here = location.pathname.split('/').pop() || 'index.html';
  document.querySelectorAll('#site-nav a[href]').forEach(function (link) {
    var target = link.getAttribute('href').split('/').pop();
    if (target === here) link.setAttribute('aria-current', 'page');
  });

  /* --- On this page: build the rail and highlight while scrolling */
  var toc = document.querySelector('[data-toc]');
  var sections = Array.prototype.slice.call(
    document.querySelectorAll('main .section[id]')
  );

  if (toc && sections.length > 1) {
    var list = document.createElement('ol');

    sections.forEach(function (section) {
      var heading = section.querySelector('h2');
      if (!heading) return;

      var li = document.createElement('li');
      var a = document.createElement('a');
      a.href = '#' + section.id;
      a.textContent = section.dataset.navLabel || heading.textContent.trim();
      li.appendChild(a);
      list.appendChild(li);
    });

    toc.appendChild(list);

    var links = Array.prototype.slice.call(toc.querySelectorAll('a'));
    var setCurrent = function (id) {
      links.forEach(function (a) {
        a.classList.toggle('is-current', a.getAttribute('href') === '#' + id);
      });
    };

    // Track which section owns the top of the viewport.
    var visible = new Map();
    var spy = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          visible.set(entry.target.id, entry.isIntersecting);
        });
        for (var i = 0; i < sections.length; i++) {
          if (visible.get(sections[i].id)) {
            setCurrent(sections[i].id);
            break;
          }
        }
      },
      { rootMargin: '-25% 0px -60% 0px', threshold: 0 }
    );

    sections.forEach(function (s) { spy.observe(s); });
    setCurrent(sections[0].id);
  }

  /* --- Publication filter and search -------------------------- */
  var filters = document.querySelector('[data-filters]');

  if (filters) {
    var items = Array.prototype.slice.call(document.querySelectorAll('.pub[data-kind]'));
    var count = filters.querySelector('[data-count]');
    var groups = Array.prototype.slice.call(document.querySelectorAll('.section[data-kind]'));
    var tools = document.querySelector('[data-tools]');
    var searchBox = document.querySelector('[data-search]');
    var topicSel = document.querySelector('[data-topic]');
    var yearSel = document.querySelector('[data-year]');
    var reset = document.querySelector('[data-reset]');
    var empty = document.querySelector('[data-empty]');
    var state = { kind: 'all', topic: 'all', year: 'all', q: '' };

    var yearOf = function (item) {
      var m = (item.querySelector('.pub__year') || {}).textContent;
      m = m && m.match(/(19|20)\d\d/);
      return m ? m[0] : '';
    };

    items.forEach(function (item) {
      item._text = item.textContent.replace(/\s+/g, ' ').toLowerCase();
      item._year = yearOf(item);
    });

    var apply = function () {
      var shown = 0;
      var terms = state.q.toLowerCase().split(/\s+/).filter(Boolean);

      items.forEach(function (item) {
        var topics = (item.dataset.topics || '').split(' ');
        var match =
          (state.kind === 'all' || item.dataset.kind === state.kind) &&
          (state.topic === 'all' || topics.indexOf(state.topic) !== -1) &&
          (state.year === 'all' || item._year === state.year) &&
          terms.every(function (t) { return item._text.indexOf(t) !== -1; });
        item.hidden = !match;
        if (match) shown++;
      });

      // Hide a whole section, and its rail entry, when the filter empties it.
      groups.forEach(function (group) {
        var any = group.querySelectorAll('.pub:not([hidden])').length > 0;
        group.hidden = !any;

        var entry = document.querySelector('[data-toc] a[href="#' + group.id + '"]');
        if (entry && entry.parentElement) entry.parentElement.hidden = !any;
      });

      if (count) count.textContent = shown + (shown === 1 ? ' item' : ' items');
      if (empty) empty.hidden = shown !== 0;
      if (reset) {
        reset.hidden = state.kind === 'all' && state.topic === 'all' &&
                       state.year === 'all' && !state.q;
      }
    };

    filters.querySelectorAll('.chip').forEach(function (chip) {
      chip.addEventListener('click', function () {
        filters.querySelectorAll('.chip').forEach(function (c) {
          c.setAttribute('aria-pressed', String(c === chip));
        });
        state.kind = chip.dataset.kind;
        apply();
      });
    });

    // Topic, year and text search are added by script, so the kind chips
    // keep working on their own if this part ever fails to load.
    if (tools && searchBox && topicSel && yearSel) {
      var years = {};
      items.forEach(function (i) { if (i._year) years[i._year] = true; });
      Object.keys(years).sort().reverse().forEach(function (y) {
        var o = document.createElement('option');
        o.value = y; o.textContent = y;
        yearSel.appendChild(o);
      });
      tools.hidden = false;

      searchBox.addEventListener('input', function () { state.q = searchBox.value.trim(); apply(); });
      topicSel.addEventListener('change', function () { state.topic = topicSel.value; apply(); });
      yearSel.addEventListener('change', function () { state.year = yearSel.value; apply(); });

      if (reset) {
        reset.addEventListener('click', function () {
          state = { kind: 'all', topic: 'all', year: 'all', q: '' };
          searchBox.value = ''; topicSel.value = 'all'; yearSel.value = 'all';
          filters.querySelectorAll('.chip').forEach(function (c) {
            c.setAttribute('aria-pressed', String(c.dataset.kind === 'all'));
          });
          apply();
        });
      }
    }

    apply();
  }

  /* --- Lightbox for gallery images ---------------------------- */
  var thumbs = document.querySelectorAll('.gallery img, figure > img[data-zoom]');

  if (thumbs.length) {
    var box = document.createElement('div');
    box.className = 'lightbox';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.setAttribute('aria-label', 'Enlarged photo');
    box.innerHTML =
      '<button class="lightbox__close" type="button" aria-label="Close photo">&times;</button>' +
      '<figure style="margin:0"><img alt=""><figcaption></figcaption></figure>';
    document.body.appendChild(box);

    var boxImg = box.querySelector('img');
    var boxCap = box.querySelector('figcaption');
    var closeBtn = box.querySelector('.lightbox__close');
    var lastFocus = null;

    var open = function (img) {
      lastFocus = document.activeElement;
      boxImg.src = img.currentSrc || img.src;
      boxImg.alt = img.alt || '';
      var cap = img.closest('figure') && img.closest('figure').querySelector('figcaption');
      boxCap.textContent = cap ? cap.textContent.trim() : (img.alt || '');
      box.classList.add('is-open');
      document.body.style.overflow = 'hidden';
      closeBtn.focus();
    };

    var close = function () {
      box.classList.remove('is-open');
      document.body.style.overflow = '';
      if (lastFocus) lastFocus.focus();
    };

    thumbs.forEach(function (img) {
      img.setAttribute('tabindex', '0');
      img.setAttribute('role', 'button');
      img.addEventListener('click', function () { open(img); });
      img.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          open(img);
        }
      });
    });

    closeBtn.addEventListener('click', close);
    box.addEventListener('click', function (e) { if (e.target === box) close(); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && box.classList.contains('is-open')) close();
    });
  }

  /* --- Back to top -------------------------------------------- */
  var top = document.querySelector('.to-top');

  if (top) {
    var onScroll = function () {
      top.classList.toggle('is-visible', window.scrollY > 700);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    top.addEventListener('click', function () {
      var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
    });
  }

  /* --- Scroll reveals ----------------------------------------- */
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if ('IntersectionObserver' in window && !reduceMotion) {
    document.documentElement.classList.add('js');
    var targets = document.querySelectorAll('main .panel, main .entry, main .pub, .page-head, .site-foot');
    var seen = new IntersectionObserver(function (entries, obs) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('is-in'); obs.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.04 });

    targets.forEach(function (t) {
      // Anything already on screen, or reached by a link, shows at once.
      var r = t.getBoundingClientRect();
      if (r.top < window.innerHeight * 0.95) { t.classList.add('reveal', 'is-in'); return; }
      t.classList.add('reveal');
      seen.observe(t);
    });

    // A jump to #section must never land on hidden content.
    window.addEventListener('hashchange', function () {
      document.querySelectorAll('.reveal:not(.is-in)').forEach(function (t) { t.classList.add('is-in'); });
    });
  }

  /* --- Hero vortex: particles advected by a hurricane-like flow - */
  var flow = document.querySelector('.hero__flow');

  if (flow && !reduceMotion && window.innerWidth > 700) {
    var hero = flow.parentElement;
    var cv = document.createElement('canvas');
    cv.className = 'hero__canvas';
    cv.setAttribute('aria-hidden', 'true');
    hero.insertBefore(cv, flow.nextSibling);
    flow.classList.add('is-replaced');
    var ctx = cv.getContext('2d');

    var W = 0, H = 0, dpr = 1, cx = 0, cy = 0, core = 70;
    var parts = [], raf = 0, last = 0, onScreen = true;
    var mouse = { x: 0, y: 0, on: 0, target: 0 };

    var spawn = function (p, fresh) {
      var r = Math.pow(Math.random(), 0.75) * Math.min(W * 0.46, 520);
      var a = Math.random() * Math.PI * 2;
      p.x = cx + Math.cos(a) * r;
      p.y = cy + Math.sin(a) * r * 0.78;
      p.px = p.x; p.py = p.y;
      p.life = 0;
      p.max = 4 + Math.random() * 6;
      if (fresh) p.life = Math.random() * p.max;
      return p;
    };

    var resize = function () {
      var b = hero.getBoundingClientRect();
      W = b.width; H = b.height;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      cv.style.width = W + 'px'; cv.style.height = H + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cx = W * 0.78; cy = H * 0.46; core = Math.max(46, H * 0.19);
      var n = Math.min(900, Math.round(W * H / 700));
      while (parts.length < n) parts.push(spawn({}, true));
      parts.length = n;
      ctx.clearRect(0, 0, W, H);
    };

    // Lamb-Oseen-like vortex, spiralling slightly inward, plus a weak
    // counter-rotating vortex that follows the cursor.
    var VEL = 105;
    var velocity = function (x, y, out) {
      var dx = x - cx, dy = (y - cy) / 0.78, r2 = dx * dx + dy * dy + 1;
      var k = VEL * 2 * core / (r2 / core + core);          // ~ V r/(r^2+c^2) shape
      out.u = -dy * k / core * 0.5 - dx * k / core * 0.09;
      out.v = (dx * k / core * 0.5 - dy * k / core * 0.09) * 0.78;
      if (mouse.on > 0.01) {
        var mx = x - mouse.x, my = y - mouse.y, m2 = mx * mx + my * my + 1, c2 = 55 * 55;
        var g = 2600 * mouse.on / (m2 + c2);
        out.u += my * g; out.v -= mx * g;
      }
    };

    var vel = { u: 0, v: 0 };
    var frame = function (now) {
      var dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now;
      mouse.on += (mouse.target - mouse.on) * 0.06;

      ctx.globalCompositeOperation = 'destination-out';
      ctx.fillStyle = 'rgba(0,0,0,0.12)';
      ctx.fillRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'source-over';
      ctx.lineWidth = 1.5;

      for (var i = 0; i < parts.length; i++) {
        var p = parts[i];
        p.life += dt;
        velocity(p.x, p.y, vel);
        p.px = p.x; p.py = p.y;
        p.x += vel.u * dt; p.y += vel.v * dt;

        var sp = Math.sqrt(vel.u * vel.u + vel.v * vel.v);
        var env = Math.sin(Math.PI * Math.min(1, p.life / p.max));
        var alpha = env * Math.min(1, 0.45 + sp / 110);
        ctx.strokeStyle = 'rgba(' + (30 + Math.min(110, sp)) + ',' + (120 + Math.min(80, sp)) + ',255,' + alpha.toFixed(3) + ')';
        ctx.beginPath(); ctx.moveTo(p.px, p.py); ctx.lineTo(p.x, p.y); ctx.stroke();

        if (p.life > p.max || p.x < -20 || p.x > W + 20 || p.y < -20 || p.y > H + 20) spawn(p, false);
      }
      raf = requestAnimationFrame(frame);
    };

    var run = function () {
      var want = onScreen && !document.hidden;
      if (want && !raf) { last = performance.now(); raf = requestAnimationFrame(frame); }
      if (!want && raf) { cancelAnimationFrame(raf); raf = 0; }
    };

    resize();
    var rt = 0;
    window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(resize, 150); });
    document.addEventListener('visibilitychange', run);
    new IntersectionObserver(function (es) { onScreen = es[0].isIntersecting; run(); }).observe(hero);

    hero.addEventListener('pointermove', function (e) {
      var r = hero.getBoundingClientRect();
      mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; mouse.target = 1;
    });
    hero.addEventListener('pointerleave', function () { mouse.target = 0; });
    run();
  }

  /* --- Latest strip: read the newest entries from news.html ---- */
  var latest = document.querySelector('[data-latest]');

  if (latest && window.fetch) {
    var months = ['january','february','march','april','may','june','july','august',
                  'september','october','november','december'];
    var parseDate = function (s) {
      var m = s.toLowerCase().match(/(?:(\d{1,2})\s+)?([a-z]+)\s+(\d{4})/);
      if (!m || months.indexOf(m[2]) < 0) return 0;
      return new Date(+m[3], months.indexOf(m[2]), m[1] ? +m[1] : 1).getTime();
    };

    fetch('news.html', { cache: 'no-cache' })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.text(); })
      .then(function (html) {
        var doc = new DOMParser().parseFromString(html, 'text/html');
        var found = [];
        doc.querySelectorAll('main .section[id]').forEach(function (sec) {
          if (sec.id === 'press') return;
          sec.querySelectorAll('li.entry').forEach(function (li, idx) {
            var d = li.querySelector('.entry__date');
            var t = li.querySelector('.entry__title');
            if (!d || !t) return;
            found.push({
              when: parseDate(d.textContent), date: d.textContent.trim(),
              title: t.textContent.trim(), section: sec.id,
              label: (sec.querySelector('h2') || {}).textContent || '', order: found.length
            });
          });
        });
        found.sort(function (a, b) { return b.when - a.when || a.order - b.order; });
        var top = found.filter(function (f) { return f.when; }).slice(0, 3);
        if (!top.length) return;

        var ul = latest.querySelector('.latest__list');
        top.forEach(function (f) {
          var li = document.createElement('li');
          li.className = 'latest__item';
          var a = document.createElement('a');
          a.href = 'news.html#' + f.section;
          var d = document.createElement('span'); d.className = 'latest__date'; d.textContent = f.date;
          var t = document.createElement('span'); t.className = 'latest__title'; t.textContent = f.title;
          var tag = document.createElement('span'); tag.className = 'latest__tag'; tag.textContent = f.label.trim();
          t.appendChild(tag);
          a.appendChild(d); a.appendChild(t); li.appendChild(a); ul.appendChild(li);
        });
        latest.hidden = false;
      })
      .catch(function () { /* leave the strip hidden */ });
  }

  /* --- Home: jump bar highlight, and diagram toggle on phones -- */
  var jump = document.querySelector('.jump');

  if (jump) {
    var jlinks = Array.prototype.slice.call(jump.querySelectorAll('a'));
    var targets2 = jlinks.map(function (a) { return document.querySelector(a.getAttribute('href')); })
                         .filter(Boolean);
    var current = function () {
      var line = window.innerHeight * 0.3, id = null;
      targets2.forEach(function (t) { if (t.getBoundingClientRect().top <= line) id = t.id; });
      jlinks.forEach(function (a) {
        var on = a.getAttribute('href') === '#' + id;
        a.classList.toggle('is-current', on);
        if (on && jump.scrollWidth > jump.clientWidth) {
          var box = jump.querySelector('.jump__inner');
          box.scrollLeft = a.offsetLeft - 40;
        }
      });
    };
    window.addEventListener('scroll', current, { passive: true });
    current();
  }

  document.querySelectorAll('.rcard__toggle').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var card = btn.closest('.rcard');
      var open = card.classList.toggle('is-open');
      btn.setAttribute('aria-expanded', String(open));
      btn.textContent = open ? 'Hide diagram' : 'Show diagram';
    });
  });
})();
