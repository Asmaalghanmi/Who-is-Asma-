(() => {
  const root = document.documentElement;
  const rtl = root.dir === 'rtl';
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Theme ---------- */
  const savedTheme = (() => { try { return localStorage.getItem('theme'); } catch (e) { return null; } })();
  if (savedTheme) root.dataset.theme = savedTheme;
  document.querySelectorAll('.theme-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const next = root.dataset.theme === 'light' ? 'dark' : 'light';
      root.dataset.theme = next;
      try { localStorage.setItem('theme', next); } catch (e) {}
    });
  });

  /* ---------- Menu: sliding indicator + scrollspy ---------- */
  const linksWrap = document.querySelector('.menu-links');
  const indicator = document.querySelector('.menu-indicator');
  const menuLinks = [...document.querySelectorAll('.menu-links a')];
  const overlayLinks = [...document.querySelectorAll('.overlay nav a')];
  const sections = menuLinks.map(a => document.querySelector(a.getAttribute('href'))).filter(Boolean);

  function moveIndicator(link) {
    if (!indicator || !linksWrap) return;
    if (!link) { indicator.style.opacity = '0'; return; }
    const wrapBox = linksWrap.getBoundingClientRect();
    const box = link.getBoundingClientRect();
    indicator.style.width = box.width + 'px';
    indicator.style.transform = `translateX(${box.left - wrapBox.left}px)`;
    indicator.style.left = '0px';
    indicator.style.opacity = '1';
  }

  function setActive(id) {
    let activeLink = null;
    menuLinks.forEach(a => {
      const on = a.getAttribute('href') === '#' + id;
      a.classList.toggle('active', on);
      if (on) { a.setAttribute('aria-current', 'true'); activeLink = a; } else a.removeAttribute('aria-current');
    });
    overlayLinks.forEach(a => a.classList.toggle('active', a.getAttribute('href') === '#' + id));
    moveIndicator(activeLink);
  }

  function onScrollSpy() {
    const y = window.scrollY + window.innerHeight * 0.35;
    let current = null;
    sections.forEach(s => { if (s.offsetTop <= y) current = s.id; });
    if (window.innerHeight + window.scrollY >= document.body.scrollHeight - 4 && sections.length) current = sections[sections.length - 1].id;
    setActive(current);
  }

  menuLinks.forEach(a => a.addEventListener('mouseenter', () => moveIndicator(a)));
  linksWrap && linksWrap.addEventListener('mouseleave', onScrollSpy);

  /* ---------- Mobile overlay ---------- */
  const toggle = document.querySelector('.menu-toggle');
  const overlay = document.querySelector('.overlay');
  function setMenu(open) {
    overlay.classList.toggle('open', open);
    toggle.setAttribute('aria-expanded', String(open));
    document.body.style.overflow = open ? 'hidden' : '';
    toggle.querySelector('.open-icon').style.display = open ? 'none' : '';
    toggle.querySelector('.close-icon').style.display = open ? '' : 'none';
  }
  if (toggle && overlay) {
    toggle.addEventListener('click', () => setMenu(!overlay.classList.contains('open')));
    overlay.querySelectorAll('a').forEach(a => a.addEventListener('click', () => setMenu(false)));
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && overlay.classList.contains('open')) setMenu(false); });
  }

  /* ---------- Progress bar + back to top ---------- */
  const progress = document.querySelector('.progress');
  const toTop = document.querySelector('.to-top');
  function onScroll() {
    const max = document.body.scrollHeight - window.innerHeight;
    const p = max > 0 ? window.scrollY / max : 0;
    if (progress) progress.style.transform = `scaleX(${p})`;
    if (toTop) toTop.classList.toggle('show', window.scrollY > window.innerHeight * 0.8);
    onScrollSpy();
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScrollSpy);
  toTop && toTop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }));
  onScroll();

  /* ---------- Typed roles ---------- */
  const typed = document.querySelector('.typed');
  if (typed) {
    const words = JSON.parse(typed.dataset.words || '[]');
    if (reduce || !words.length) { typed.textContent = words[0] || ''; }
    else {
      let w = 0, i = 0, deleting = false;
      const tick = () => {
        const word = words[w];
        i += deleting ? -1 : 1;
        typed.textContent = word.slice(0, i);
        let delay = deleting ? 40 : 85;
        if (!deleting && i === word.length) { delay = 1800; deleting = true; }
        else if (deleting && i === 0) { deleting = false; w = (w + 1) % words.length; delay = 350; }
        setTimeout(tick, delay);
      };
      tick();
    }
  }

  /* ---------- Counters ---------- */
  const counters = document.querySelectorAll('[data-count]');
  const countObs = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      const el = entry.target;
      const end = parseFloat(el.dataset.count);
      const decimals = (el.dataset.count.split('.')[1] || '').length;
      if (reduce) { el.textContent = end.toFixed(decimals); countObs.unobserve(el); return; }
      const start = performance.now(), dur = 1400;
      const step = now => {
        const t = Math.min(1, (now - start) / dur);
        const eased = 1 - Math.pow(1 - t, 3);
        el.textContent = (end * eased).toFixed(decimals);
        if (t < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
      countObs.unobserve(el);
    });
  }, { threshold: 0.6 });
  counters.forEach(c => countObs.observe(c));

  /* ---------- Reveal on scroll ---------- */
  const revealObs = new IntersectionObserver(entries => {
    entries.forEach(entry => { if (entry.isIntersecting) { entry.target.classList.add('in'); revealObs.unobserve(entry.target); } });
  }, { threshold: 0.12 });
  document.querySelectorAll('.reveal').forEach(el => revealObs.observe(el));

  /* ---------- Experience tabs ---------- */
  const tabs = [...document.querySelectorAll('.xp-tab')];
  function selectTab(tab) {
    tabs.forEach(t => {
      const on = t === tab;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
    });
  }
  tabs.forEach((tab, idx) => {
    tab.addEventListener('click', () => selectTab(tab));
    tab.addEventListener('keydown', e => {
      const keysNext = ['ArrowDown', rtl ? 'ArrowLeft' : 'ArrowRight'];
      const keysPrev = ['ArrowUp', rtl ? 'ArrowRight' : 'ArrowLeft'];
      let n = null;
      if (keysNext.includes(e.key)) n = tabs[(idx + 1) % tabs.length];
      if (keysPrev.includes(e.key)) n = tabs[(idx - 1 + tabs.length) % tabs.length];
      if (n) { e.preventDefault(); selectTab(n); n.focus(); }
    });
  });

  /* ---------- Project filters ---------- */
  const cards = [...document.querySelectorAll('.card')];
  const filters = [...document.querySelectorAll('.filter')];
  const skillBtns = [...document.querySelectorAll('.skill[data-skill]')];

  function clearSkill() {
    skillBtns.forEach(b => b.setAttribute('aria-pressed', 'false'));
    cards.forEach(c => c.classList.remove('dim', 'lit'));
  }

  filters.forEach(f => f.addEventListener('click', () => {
    clearSkill();
    filters.forEach(x => x.setAttribute('aria-pressed', String(x === f)));
    const cat = f.dataset.filter;
    cards.forEach(c => c.classList.toggle('hide', cat !== 'all' && !c.dataset.cat.split(' ').includes(cat)));
  }));

  /* ---------- Skill -> project highlight ---------- */
  skillBtns.forEach(b => b.addEventListener('click', () => {
    const wasOn = b.getAttribute('aria-pressed') === 'true';
    clearSkill();
    filters.forEach(x => x.setAttribute('aria-pressed', String(x.dataset.filter === 'all')));
    cards.forEach(c => c.classList.remove('hide'));
    if (wasOn) return;
    b.setAttribute('aria-pressed', 'true');
    const skill = b.dataset.skill;
    let first = null;
    cards.forEach(c => {
      const uses = (c.dataset.skills || '').split(',').includes(skill);
      c.classList.toggle('lit', uses);
      c.classList.toggle('dim', !uses);
      if (uses && !first) first = c;
    });
    const live = document.getElementById('skill-status');
    if (live) {
      const n = cards.filter(c => c.classList.contains('lit')).length;
      live.textContent = (live.dataset.template || '{n}').replace('{n}', n).replace('{s}', b.textContent.trim());
    }
    (first || document.getElementById('projects')).scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
  }));

  /* ---------- Card glow + tilt ---------- */
  const fine = window.matchMedia('(pointer: fine)').matches;
  if (fine && !reduce) {
    cards.forEach(card => {
      card.addEventListener('pointermove', e => {
        const r = card.getBoundingClientRect();
        const x = e.clientX - r.left, y = e.clientY - r.top;
        card.style.setProperty('--mx', x + 'px');
        card.style.setProperty('--my', y + 'px');
        const rx = ((y / r.height) - 0.5) * -6;
        const ry = ((x / r.width) - 0.5) * 6;
        card.style.transform = `perspective(900px) rotateX(${rx}deg) rotateY(${ry}deg) translateY(-4px)`;
      });
      card.addEventListener('pointerleave', () => { card.style.transform = ''; });
    });
  }

  /* ---------- Copy email ---------- */
  document.querySelectorAll('.copy-btn').forEach(btn => {
    btn.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(btn.dataset.copy); }
      catch (e) {
        const t = document.createElement('textarea'); t.value = btn.dataset.copy; document.body.appendChild(t); t.select();
        try { document.execCommand('copy'); } catch (err) {} t.remove();
      }
      btn.classList.add('copied');
      setTimeout(() => btn.classList.remove('copied'), 2000);
    });
  });

  /* ---------- Hero flow field (particles that drift like water and follow the mouse) ---------- */
  const canvas = document.getElementById('flow');
  if (canvas && canvas.getContext) {
    const ctx = canvas.getContext('2d');
    let w, h, dpr, particles = [], mouse = { x: -9999, y: -9999 };
    const colors = () => root.dataset.theme === 'light'
      ? ['rgba(13,148,136,', 'rgba(2,132,199,', 'rgba(99,102,241,']
      : ['rgba(45,212,191,', 'rgba(56,189,248,', 'rgba(129,140,248,'];

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = canvas.clientWidth; h = canvas.clientHeight;
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.round(Math.min(140, (w * h) / 9000));
      particles = Array.from({ length: count }, () => newParticle(true));
    }
    function newParticle(anywhere) {
      return {
        x: anywhere ? Math.random() * w : (rtl ? w + 10 : -10),
        y: Math.random() * h,
        v: 0.4 + Math.random() * 0.9,
        r: 0.8 + Math.random() * 1.8,
        c: Math.floor(Math.random() * 3),
        a: 0.35 + Math.random() * 0.55,
        trail: []
      };
    }
    function field(x, y, t) {
      return Math.sin(y * 0.006 + t * 0.0004) * 0.9 + Math.cos(x * 0.004 - t * 0.0003) * 0.6;
    }
    let t0 = performance.now();
    function frame(now) {
      const t = now - t0;
      ctx.clearRect(0, 0, w, h);
      const pal = colors();
      for (const p of particles) {
        const angle = field(p.x, p.y, t);
        let dx = Math.cos(angle * 0.5) * p.v * (rtl ? -1 : 1);
        let dy = Math.sin(angle) * p.v * 0.6;
        const mx = p.x - mouse.x, my = p.y - mouse.y, dist = Math.hypot(mx, my);
        if (dist < 160) { const f = (160 - dist) / 160; dx += (mx / dist) * f * 2.2; dy += (my / dist) * f * 2.2; }
        p.trail.push([p.x, p.y]); if (p.trail.length > 14) p.trail.shift();
        p.x += dx; p.y += dy;
        if (p.x < -20 || p.x > w + 20 || p.y < -20 || p.y > h + 20) { Object.assign(p, newParticle(false)); continue; }
        ctx.beginPath();
        for (let i = 0; i < p.trail.length; i++) { const [tx, ty] = p.trail[i]; i ? ctx.lineTo(tx, ty) : ctx.moveTo(tx, ty); }
        ctx.strokeStyle = pal[p.c] + (p.a * 0.35) + ')'; ctx.lineWidth = p.r; ctx.lineCap = 'round'; ctx.stroke();
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fillStyle = pal[p.c] + p.a + ')'; ctx.fill();
      }
      if (!reduce) requestAnimationFrame(frame);
    }
    resize();
    window.addEventListener('resize', resize);
    canvas.parentElement.addEventListener('pointermove', e => { const r = canvas.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; });
    canvas.parentElement.addEventListener('pointerleave', () => { mouse.x = mouse.y = -9999; });
    requestAnimationFrame(frame);
  }
})();
