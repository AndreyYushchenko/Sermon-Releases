// Sermon website (2026-11 design), every page: language, menu, theme, the
// home page's moving parts, download links and dialogs, the guide's pictures.
(() => {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const root = document.documentElement;
  const body = document.body;

  // ---- Language: remembered; on the first visit to an English page, the visitor's own. ----
  const LANGS = ['en', 'uk', 'ru', 'de', 'pl', 'ro', 'es', 'ko', 'pt', 'fr'];
  const lang = body.dataset.lang;
  const base = body.dataset.base || '';
  const page = body.dataset.page || '';
  const store = {
    get: () => { try { return localStorage.getItem('sermon-site-lang'); } catch (e) { return null; } },
    set: (v) => { try { localStorage.setItem('sermon-site-lang', v); localStorage.removeItem('sermon-lang'); } catch (e) { /* private mode */ } },
  };
  // The first visit's language is chosen in the page's <head> (build.py), before it is drawn.
  const langBox = document.querySelector('.lang');
  if (langBox) {
    const button = langBox.querySelector('.lang-btn');
    button.addEventListener('click', (e) => { e.stopPropagation(); button.setAttribute('aria-expanded', String(langBox.classList.toggle('open'))); });
    document.addEventListener('click', () => { langBox.classList.remove('open'); button.setAttribute('aria-expanded', 'false'); });
    langBox.querySelectorAll('.lang-menu a').forEach((a) => {
      a.addEventListener('click', () => store.set(a.dataset.lang));
      a.href = a.getAttribute('href') + location.hash;
    });
  }

  // ---- "Новинка" banners: one after another by themselves, each played
  // from its start; waits under the mouse; a swipe or a bar picks one. ----
  document.querySelectorAll('.nf-carousel').forEach((box) => {
    const track = box.querySelector('.nf-track');
    const slides = [...track.children];
    // Round and round, always forward: past the last banner comes a copy of
    // the first; once there, the strip jumps back to the real one unseen.
    const loop = slides[0].cloneNode(true);
    loop.setAttribute('aria-hidden', 'true');
    loop.classList.remove('is-active');
    track.appendChild(loop);
    const dots = [...box.querySelectorAll('.nf-dots button')];
    let current = 0;
    let timer = null;
    let left = 0;
    let started = 0;
    const typing = [];
    const at = () => Math.round(track.scrollLeft / Math.max(1, track.clientWidth));
    // The Bible banner: the place typed in, found, its verses picked, on screen.
    const playBible = (mock) => {
      typing.forEach(clearTimeout);
      typing.length = 0;
      mock.classList.remove('found', 'picked', 'onscreen');
      const q = mock.querySelector('.bm-q');
      const text = q.dataset.text;
      q.textContent = '';
      [...text].forEach((ch, i) => typing.push(setTimeout(() => { q.textContent += ch; }, 500 + i * 130)));
      const typed = 500 + text.length * 130;
      typing.push(setTimeout(() => mock.classList.add('found'), typed + 250));
      typing.push(setTimeout(() => mock.classList.add('picked'), typed + 900));
      typing.push(setTimeout(() => mock.classList.add('onscreen'), typed + 2000));
    };
    // The strip as tall as the banner shown, so a short one leaves no gap.
    const fit = () => { track.style.height = slides[current].offsetHeight + 'px'; };
    addEventListener('resize', fit, { passive: true });
    addEventListener('load', fit);
    requestAnimationFrame(fit);
    const show = (i, scroll) => {
      if (i === slides.length && scroll) {
        // Onto the copy of the first, then quietly back to the real one.
        loop.classList.add('is-active');
        track.style.height = loop.offsetHeight + 'px';
        slides[current].classList.remove('is-active');
        track.scrollTo({ left: slides.length * track.clientWidth, behavior: 'smooth' });
        setTimeout(() => {
          track.scrollTo({ left: 0, behavior: 'instant' });
          loop.classList.remove('is-active');
          show(0, false);
        }, 700);
        return;
      }
      current = (i + slides.length) % slides.length;
      slides.forEach((s, k) => s.classList.toggle('is-active', k === current));
      fit();
      const ms = Number(slides[current].dataset.ms) || 10000;
      box.style.setProperty('--nf-ms', ms + 'ms');
      dots.forEach((d, k) => { d.classList.remove('on'); void d.offsetWidth; d.classList.toggle('on', k === current); });
      const mock = slides[current].querySelector('.bible-mock');
      if (mock && !still) playBible(mock);
      if (scroll) track.scrollTo({ left: current * track.clientWidth, behavior: 'smooth' });
      clearTimeout(timer);
      left = ms;
      started = Date.now();
      if (!still && slides.length > 1 && !box.classList.contains('paused')) timer = setTimeout(() => show(current + 1, true), left);
    };
    box.addEventListener('mouseenter', () => {
      box.classList.add('paused');
      clearTimeout(timer);
      left -= Date.now() - started;
    });
    box.addEventListener('mouseleave', () => {
      box.classList.remove('paused');
      started = Date.now();
      if (!still && slides.length > 1) timer = setTimeout(() => show(current + 1, true), Math.max(400, left));
    });
    dots.forEach((d, i) => d.addEventListener('click', () => show(i, true)));
    // A swipe: the slide it lands on starts over.
    let settle = null;
    track.addEventListener('scroll', () => {
      clearTimeout(settle);
      settle = setTimeout(() => {
        const landed = at();
        if (landed >= slides.length) { track.scrollTo({ left: 0, behavior: 'instant' }); show(0, false); }
        else if (landed !== current) show(landed, false);
      }, 120);
    }, { passive: true });
    if (still) {
      const mock = box.querySelector('.bible-mock');
      if (mock) mock.classList.add('found', 'picked', 'onscreen');
    }
    // Played from the first slide once it comes into view; waits while out of it.
    let seen = false;
    new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && !seen) {
        seen = true;
        show(0, false);
      } else if (entry.isIntersecting) {
        box.dispatchEvent(new Event('mouseleave'));
      } else if (seen) {
        box.dispatchEvent(new Event('mouseenter'));
      }
    }, { threshold: 0.4 }).observe(box);
  });

  // ---- Nav: a border once the page scrolls; the menu on phones. ----
  const nav = document.querySelector('.nav');
  const onScroll = () => nav.classList.toggle('scrolled', scrollY > 8);
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  const menuBtn = document.querySelector('.menu-btn');
  const links = document.querySelector('.nav-links');
  if (menuBtn && links) {
    menuBtn.addEventListener('click', (e) => { e.stopPropagation(); menuBtn.setAttribute('aria-expanded', String(links.classList.toggle('open'))); });
    links.addEventListener('click', (e) => { if (e.target.closest('a')) { links.classList.remove('open'); menuBtn.setAttribute('aria-expanded', 'false'); } });
    document.addEventListener('click', () => links.classList.remove('open'));
  }

  // ---- Light / dark: the visitor's choice, else the system's. ----
  const themeBtn = document.querySelector('.theme-btn');
  const dark = () => (root.dataset.theme ? root.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches);
  const icon = () => themeBtn && themeBtn.querySelector('use').setAttribute('href', dark() ? '#i-sun' : '#i-moon');
  if (themeBtn) {
    themeBtn.addEventListener('click', () => {
      root.dataset.theme = dark() ? 'light' : 'dark';
      try { localStorage.setItem('sermon-theme', root.dataset.theme); } catch (e) { /* private mode */ }
      icon();
    });
    icon();
  }
  // The drifting background rests while the tab is hidden.
  document.addEventListener('visibilitychange', () => root.classList.toggle('paused', document.hidden));

  // ---- Dialogs. ----
  const showDialog = (dialog) => { if (dialog && !dialog.open) { dialog.showModal(); dialog.focus(); } };
  document.querySelectorAll('.modal').forEach((dialog) => dialog.addEventListener('click', (e) => {
    if (e.target === dialog || e.target.closest('[data-close]')) dialog.close();
  }));
  const copyText = (text, done) => {
    if (navigator.clipboard) navigator.clipboard.writeText(text).then(done, () => {});
  };
  const support = document.getElementById('support-dialog');
  document.querySelectorAll('[data-support]').forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); showDialog(support); }));
  if (support) {
    const copy = support.querySelector('.btn-copy');
    const email = support.querySelector('.email');
    if (copy && email) copy.addEventListener('click', () => copyText(email.textContent.trim(), () => {
      copy.querySelector('use').setAttribute('href', '#i-check');
      setTimeout(() => copy.querySelector('use').setAttribute('href', '#i-copy'), 1800);
    }));
  }

  // ---- "What's new": the version pill opens the short list. ----
  const news = document.getElementById('news-dialog');
  document.querySelectorAll('[data-news]').forEach((b) => b.addEventListener('click', () => showDialog(news)));

  // ---- The address in the "write to us" letter: one click copies it. ----
  document.querySelectorAll('[data-copy]').forEach((b) => b.addEventListener('click', () => {
    const text = b.dataset.copy;
    const label = b.querySelector('span');
    copyText(text, () => {
      b.classList.add('done');
      label.textContent = b.dataset.copied || text;
      b.querySelector('use').setAttribute('href', '#i-check');
      setTimeout(() => { b.classList.remove('done'); label.textContent = text; b.querySelector('use').setAttribute('href', '#i-copy'); }, 1800);
    });
  }));

  // ---- Download: this computer's version first; the newest release's files; a note once it starts. ----
  const phone = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  const mac = !phone && /Mac/i.test((navigator.userAgentData && navigator.userAgentData.platform) || navigator.platform || navigator.userAgent);
  const osOf = (a) => a.dataset.os || a.dataset.download;
  if (mac) {
    const main = document.querySelector('.dl-main');
    const other = document.querySelector('.dl-other');
    if (main && other) {
      main.dataset.os = 'mac';
      main.querySelector('use').setAttribute('href', '#i-apple');
      const label = main.querySelector('[data-mac]');
      if (label) label.textContent = label.dataset.mac;
      other.dataset.os = 'windows';
      other.querySelector('use').setAttribute('href', '#i-windows');
      other.querySelector('span').textContent = 'Windows';
    }
    // The inner pages' single button.
    document.querySelectorAll('.g-cta [data-download="windows"]').forEach((a) => {
      a.dataset.download = 'mac';
      const label = a.querySelector('.dl-label');
      if (label && label.dataset.mac) label.textContent = label.dataset.mac;
      const logo = a.querySelector('.win-logo');
      if (logo) logo.outerHTML = '<svg class="ic" style="width:18px;height:18px"><use href="#i-apple"/></svg>';
    });
  }
  // On a phone nothing is downloaded here, so no button stands out; the
  // phone's own family comes first (iPhone/iPad: Apple, Android: Windows).
  if (phone) {
    const apple = /iPhone|iPad|iPod/i.test(navigator.userAgent) || /Macintosh/.test(navigator.userAgent);
    root.classList.add('on-phone');
    document.querySelectorAll('.hero-actions .btn, .dl-card .btn').forEach((b) => b.classList.replace('btn-dark', 'btn-light'));
    const main = document.querySelector('.dl-main');
    const other = document.querySelector('.dl-other');
    if (apple && main && other) {
      main.dataset.os = 'mac';
      main.querySelector('use').setAttribute('href', '#i-apple');
      const label = main.querySelector('[data-mac]');
      if (label) label.textContent = label.dataset.mac;
      other.dataset.os = 'windows';
      other.querySelector('use').setAttribute('href', '#i-windows');
      other.querySelector('span').textContent = 'Windows';
    }
    // The closing card on the inner pages (library, privacy, the guide): plain, and Apple's on an iPhone/iPad.
    document.querySelectorAll('.g-cta [data-download]').forEach((a) => {
      a.classList.replace('btn-gold', 'btn-outline');
      if (!apple) return;
      a.dataset.download = 'mac';
      const label = a.querySelector('.dl-label');
      if (label && label.dataset.mac) label.textContent = label.dataset.mac;
      const logo = a.querySelector('.win-logo');
      if (logo) logo.outerHTML = '<svg class="ic" style="width:18px;height:18px"><use href="#i-apple"/></svg>';
    });
    const grid = document.querySelector('.dl');
    if (grid) {
      const order = apple ? ['ios', 'mac', 'windows', 'android'] : ['android', 'windows', 'mac', 'ios'];
      order.forEach((name) => { const card = grid.querySelector(`[data-card="${name}"]`); if (card) grid.appendChild(card); });
    }
    // Android: the remote itself downloads right here. The hero's button
    // becomes its APK (dark, the one thing to press), and so does its card's.
    const apk = document.querySelector('[data-card="android"] .btn');
    if (/Android/i.test(navigator.userAgent) && apk) {
      apk.classList.replace('btn-light', 'btn-dark');
      if (main) {
        main.classList.replace('btn-light', 'btn-dark');
        delete main.dataset.os; // not the "open it on your computer" note
        main.href = apk.getAttribute('href');
        main.setAttribute('download', '');
        const icon = document.querySelector('[data-card="android"] svg.os');
        const old = main.querySelector('svg');
        if (icon && old) {
          const copy = icon.cloneNode(true);
          copy.setAttribute('class', 'ic logo');
          old.replaceWith(copy);
        }
        const label = main.querySelector('span');
        if (label) label.textContent = apk.textContent;
      }
      // Only the Android button up there: the computer versions are no use on this phone.
      if (other) other.style.display = 'none';
    }
    // iPhone / iPad: the remote is in the App Store. The hero's button goes
    // there (dark, the one thing to press), as the APK on Android.
    const store = document.querySelector('[data-card="ios"] .btn');
    if (/iPhone|iPad|iPod/i.test(navigator.userAgent) && store) {
      store.classList.replace('btn-light', 'btn-dark');
      if (main) {
        main.classList.replace('btn-light', 'btn-dark');
        delete main.dataset.os;
        main.href = store.getAttribute('href');
        main.removeAttribute('download');
        main.querySelector('use')?.setAttribute('href', '#i-apple');
        const label = main.querySelector('span');
        if (label) label.textContent = store.textContent;
      }
      if (other) other.style.display = 'none';
    }
  }
  const downloadDialog = document.getElementById('download-dialog');
  const mobileDialog = document.getElementById('mobile-dialog');
  document.querySelectorAll('[data-os], [data-download]').forEach((a) => a.addEventListener('click', (e) => {
    if (a.tagName !== 'A') return;
    if (phone) { e.preventDefault(); showDialog(mobileDialog); return; }
    if (!a.href.includes('/releases/download/') || !downloadDialog) return;
    downloadDialog.dataset.os = osOf(a) === 'mac-old' ? 'mac' : osOf(a);
    const again = downloadDialog.querySelector('.dl-again');
    if (again) again.href = a.href;
    setTimeout(() => showDialog(downloadDialog), 150);
  }));
  const idle = window.requestIdleCallback || ((f) => setTimeout(f, 1200));
  idle(() => fetch('https://api.github.com/repos/AndreyYushchenko/Sermon-Releases/releases?per_page=10')
    .then((r) => (r.ok ? r.json() : []))
    .then((releases) => {
      const release = releases.find((r) => !r.draft && r.assets && r.assets.length);
      if (!release) return;
      const named = (re) => release.assets.find((a) => re.test(a.name));
      const file = { windows: named(/setup.*\.exe$/i), mac: named(/\.dmg$/i), 'mac-old': named(/macos-10.*\.zip$/i) };
      document.querySelectorAll('a[data-os], a[data-download]').forEach((a) => { const f = file[osOf(a)]; if (f) a.href = f.browser_download_url; });
      // The greeting shows today's version.
      const version = release.tag_name.replace(/^v/i, '').replace(/-/g, ' ');
      document.querySelectorAll('.ver').forEach((v) => { v.textContent = version; });
    })
    .catch(() => { /* the links keep pointing at the releases page */ }));

  // ---- Home: the app picture straightens up as the page scrolls. ----
  const tilt = document.querySelector('.stage');
  if (tilt && !still) {
    let queued = false;
    const update = () => {
      queued = false;
      const r = tilt.getBoundingClientRect();
      tilt.style.setProperty('--tilt', Math.min(1, Math.max(0, (r.top - innerHeight * 0.25) / (innerHeight * 0.55))).toFixed(3));
    };
    const ask = () => { if (!queued) { queued = true; requestAnimationFrame(update); } };
    addEventListener('scroll', ask, { passive: true });
    addEventListener('resize', ask);
    update();
    if ('IntersectionObserver' in window) new IntersectionObserver((e) => tilt.classList.toggle('away', !e[0].isIntersecting)).observe(tilt);
  }

  // ---- Home: the "on screen now" card steps through the song. ----
  const part = document.querySelector('.part');
  if (part && !still) {
    const parts = part.dataset.parts.split('|');
    const bar = document.querySelector('.part-bar b');
    let i = 0;
    const run = () => { bar.classList.remove('run'); void bar.offsetWidth; bar.classList.add('run'); };
    bar.addEventListener('animationend', () => {
      i = (i + 1) % parts.length;
      part.classList.add('out');
      setTimeout(() => { part.textContent = parts[i]; part.classList.remove('out'); run(); }, 260);
    });
    setTimeout(run, 1600);
  }

  // ---- Home: the OBS card switches scenes, as Sermon does during a stream. ----
  const scene = document.querySelector('.scene');
  if (scene && !still) {
    const scenes = scene.dataset.parts.split('|');
    let s = 0;
    setInterval(() => {
      s = (s + 1) % scenes.length;
      scene.classList.add('out');
      setTimeout(() => { scene.textContent = scenes[s]; scene.classList.remove('out'); }, 260);
    }, 3800);
  }

  // ---- Home: the timer card counts down for real. ----
  const count = document.querySelector('.chip-timer .count');
  if (count && !still) {
    let left = 4 * 60 + 58;
    setInterval(() => {
      left = left > 0 ? left - 1 : 5 * 60;
      count.textContent = `${String(Math.floor(left / 60)).padStart(2, '0')}:${String(left % 60).padStart(2, '0')}`;
    }, 1000);
  }

  // ---- Guide: pictures open large; the contents follow the reading. ----
  const lightbox = document.querySelector('.g-lightbox');
  if (lightbox) {
    const box = lightbox.querySelector('.g-lightbox-body');
    document.querySelectorAll('.g-zoom').forEach((b) => b.addEventListener('click', () => {
      box.replaceChildren(b.querySelector('.g-frame').cloneNode(true));
      const img = box.querySelector('img');
      if (img) img.loading = 'eager';
      showDialog(lightbox);
    }));
    lightbox.addEventListener('click', (e) => { if (e.target === lightbox || e.target === box || e.target.closest('[data-close]')) lightbox.close(); });
  }
  const tocLinks = [...document.querySelectorAll('.g-toc a')];
  if (tocLinks.length) {
    const targets = tocLinks.map((a) => document.querySelector(a.getAttribute('href')));
    const follow = () => {
      let at = 0;
      targets.forEach((t, n) => { if (t && t.getBoundingClientRect().top < innerHeight * 0.35) at = n; });
      tocLinks.forEach((a, n) => a.classList.toggle('active', n === at));
    };
    addEventListener('scroll', follow, { passive: true });
    follow();
  }

  // ---- "New version" card: once per version, until the visitor closes it or opens what's new. ----
  const nw = document.querySelector('.nw');
  if (nw) {
    let seen = null;
    try { seen = localStorage.getItem('sermon-news-seen'); } catch (e) { /* private mode */ }
    const done = () => { try { localStorage.setItem('sermon-news-seen', nw.dataset.ver); } catch (e) { /* private mode */ } };
    if (seen !== nw.dataset.ver) {
      setTimeout(() => { nw.hidden = false; void nw.offsetWidth; nw.classList.add('show'); }, 1800);
      nw.querySelector('.nw-x').addEventListener('click', () => { done(); nw.classList.remove('show'); setTimeout(() => { nw.hidden = true; }, 450); });
      nw.querySelector('.nw-go').addEventListener('click', done);
    }
  }

  // ---- Christmas: 25 November - 14 January (or ?xmas to look at it any day).
  // Snow over the page, a garland along its top; site.css does the rest. ----
  (() => {
    const now = new Date();
    const month = now.getMonth(), day = now.getDate();
    const season = (month === 10 && day >= 25) || month === 11 || (month === 0 && day <= 14);
    if (!season && !/[?&]xmas\b/.test(location.search)) return;
    root.classList.add('xmas');

    // The garland and pine branches along the top of the window, drawn the
    // way Sermon's own Christmas look draws them: a dark green wire in loops,
    // glass bulbs with a socket, a glint and a coloured glow, lit in turn;
    // pine branches with baubles on threads in the top corners.
    const top = document.createElement('canvas');
    top.className = 'xmas-top';
    top.setAttribute('aria-hidden', 'true');
    // On <html>, so it hangs from the very top of the page (body starts lower).
    root.appendChild(top);
    const g = top.getContext('2d');
    const TOP_H = 96;
    const seeded = (seed) => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const BULBS = ['#ef4444', '#facc15', '#22c55e', '#60a5fa', '#f472b6'];
    const rgba = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };
    const shade = (hex, f) => { const n = parseInt(hex.slice(1), 16); const c = (v) => Math.max(0, Math.min(255, Math.round(v * f)));
      return `rgb(${c(n >> 16)},${c((n >> 8) & 255)},${c(n & 255)})`; };
    let tw = 0, branches = null;
    const branch = (ctx, rx, ry, dir, length, seed, k = 1) => {
      const rnd = seeded(seed);
      const ax = Math.cos(dir), ay = Math.sin(dir), nx = -ay, ny = ax;
      const along = (t) => [rx + ax * length * t + nx * Math.sin(t * 3.14) * length * 0.06, ry + ay * length * t + ny * Math.sin(t * 3.14) * length * 0.06];
      ctx.lineCap = 'round';
      ctx.strokeStyle = '#4a3420'; ctx.lineWidth = 3.4;
      ctx.beginPath();
      for (let i = 0; i <= 20; i++) { const [x, y] = along(i / 20); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
      ctx.stroke();
      for (let i = 0; i < 80; i++) {
        const t = i / 80, [x, y] = along(t), size = (1 - t * 0.55) * 15 * k;
        for (const side of [-1, 1]) {
          const lean = 0.55 + rnd() * 0.35, s2 = Math.floor(rnd() * 40);
          const tx = x + (nx * side * Math.cos(lean) + ax * Math.sin(lean)) * size;
          const ty = y + (ny * side * Math.cos(lean) + ay * Math.sin(lean)) * size;
          ctx.strokeStyle = `rgb(${18 + s2 / 2},${82 + s2},${48 + s2 / 2})`; ctx.lineWidth = 1.7;
          ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(tx, ty); ctx.stroke();
          ctx.strokeStyle = 'rgba(120,190,140,.5)'; ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(x + (tx - x) * 0.7, y + (ty - y) * 0.7); ctx.lineTo(tx, ty); ctx.stroke();
        }
      }
      const balls = ['#c8102e', '#d69e2e', '#2878c8'];
      [0.34, 0.62, 0.88].forEach((spot, i) => {
        const [hx, hy] = along(spot), drop = (12 + rnd() * 12) * k, cx = hx, cy = hy + drop, r = (8 - i * 0.7) * k;
        ctx.strokeStyle = 'rgba(200,180,130,.9)'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(cx, cy - r - 2); ctx.stroke();
        const base = balls[(i + seed) % 3];
        const grad = ctx.createRadialGradient(cx - r * 0.35, cy - r * 0.4, 0, cx - r * 0.35, cy - r * 0.4, r * 1.45);
        grad.addColorStop(0, shade(base, 1.65)); grad.addColorStop(0.45, base); grad.addColorStop(1, shade(base, 0.55));
        ctx.fillStyle = grad; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 6.2832); ctx.fill();
        ctx.fillStyle = '#d4af37'; ctx.fillRect(cx - 2.2, cy - r - 3, 4.4, 3.4);
        ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.beginPath(); ctx.ellipse(cx - r * 0.35, cy - r * 0.38, r * 0.24, r * 0.18, 0, 0, 6.2832); ctx.fill();
      });
    };
    const drawTop = () => {
      const w = document.documentElement.clientWidth, ratio = Math.min(2, devicePixelRatio || 1);
      if (top.width !== Math.round(w * ratio)) {
        top.width = Math.round(w * ratio); top.height = TOP_H * ratio;
        top.style.width = w + 'px'; top.style.height = TOP_H + 'px';
        // The branches only change with the width: drawn once into their own canvas.
        branches = document.createElement('canvas');
        branches.width = top.width; branches.height = top.height;
        const b = branches.getContext('2d');
        b.setTransform(ratio, 0, 0, ratio, 0, 0);
        // Smaller on a phone, so the baubles hang above the menu, not behind it.
        const k = w < 640 ? 0.62 : 1;
        branch(b, -10, 12, Math.PI * 0.04, Math.min(190, w * 0.2), 3, k);
        branch(b, w + 10, 12, Math.PI * 0.96, Math.min(210, w * 0.22), 7, k);
      }
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, top.width, top.height);
      g.setTransform(ratio, 0, 0, ratio, 0, 0);
      // The wire.
      const loops = Math.max(3, Math.round(w / 120)), step = w / loops, y0 = 5, sag = 11;
      g.strokeStyle = '#10301f'; g.lineWidth = 1.9;
      g.beginPath(); g.moveTo(0, y0);
      for (let i = 0; i < loops; i++) g.quadraticCurveTo((i + 0.5) * step, y0 + sag * 2, (i + 1) * step, y0);
      g.stroke();
      // The bulbs, five to a loop, lit in turn.
      const per = 5;
      for (let i = 0; i < loops; i++) {
        for (let k = 0; k < per; k++) {
          const t = (k + 0.5) / per, n = i * per + k;
          const x = (i + t) * step, y = y0 + 2 * (sag * 2) * t * (1 - t) + 6;
          const colour = BULBS[n % 5], lit = still || ((n * 7 + tw) % 4) !== 0;
          if (lit) {
            const halo = g.createRadialGradient(x, y, 0, x, y, 16);
            halo.addColorStop(0, rgba(colour, 0.55)); halo.addColorStop(1, rgba(colour, 0));
            g.fillStyle = halo; g.beginPath(); g.arc(x, y, 16, 0, 6.2832); g.fill();
          }
          g.fillStyle = '#2c3a30'; g.fillRect(x - 1.9, y - 7.2, 3.8, 3.6);
          g.fillStyle = lit ? colour : rgba(colour, 0.45);
          g.beginPath(); g.ellipse(x, y, 4.3, 5.5, 0, 0, 6.2832); g.fill();
          if (lit) { g.fillStyle = 'rgba(255,255,255,.7)'; g.beginPath(); g.ellipse(x - 1.2, y - 1.8, 1.3, 1.7, 0, 0, 6.2832); g.fill(); }
        }
      }
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.drawImage(branches, 0, 0);
    };
    drawTop();
    addEventListener('resize', drawTop);
    if (!still) setInterval(() => { if (!document.hidden) { tw++; drawTop(); } }, 600);

    // Snow lying on the main buttons and the app picture, drawn like the
    // snow on Sermon's own buttons: a soft uneven layer following the
    // rounded corners, white on top and cool blue below, its shadow on the
    // button, two or three drips over the edge, a few glints.
    const snowCap = (el, seed, shape = el) => {
      const cap = document.createElement('canvas');
      cap.className = 'xmas-cap';
      cap.setAttribute('aria-hidden', 'true');
      el.appendChild(cap);
      const draw = () => {
        const bw = el.offsetWidth, radius = Math.min(el.offsetHeight / 2, parseFloat(getComputedStyle(shape).borderTopLeftRadius) || 12);
        if (!bw) return;
        const thick = Math.max(6, Math.min(12, bw / 18)), pad = 4, ch = thick + 18;
        const ratio = Math.min(2, devicePixelRatio || 1);
        cap.width = (bw + pad * 2) * ratio; cap.height = ch * ratio;
        cap.style.width = (bw + pad * 2) + 'px'; cap.style.height = ch + 'px';
        cap.style.left = -pad + 'px'; cap.style.top = -(thick + 5) + 'px';
        const c = cap.getContext('2d');
        c.setTransform(ratio, 0, 0, ratio, pad * ratio, (thick + 5) * ratio); // origin: the element's top-left corner
        const rnd = seeded(seed);
        // The element's top edge (it curves down into the rounded ends).
        const edge = (x) => { const d = Math.min(x, bw - x); return d < radius ? radius - Math.sqrt(Math.max(0, radius * radius - (radius - d) ** 2)) : 0; };
        const left = radius * 0.35, right = bw - radius * 0.35, width = right - left;
        // Snow as soft lumps side by side along the edge: bigger in the
        // middle, smaller towards the ends, so it tapers by itself.
        const lumps = new Path2D();
        const count = Math.max(4, Math.round(width / 22));
        for (let i = 0; i < count; i++) {
          const t = (i + 0.5) / count;
          const env = Math.pow(Math.sin(t * Math.PI), 0.6);
          const r = Math.max(2.5, thick * (0.4 + 0.6 * env) * (0.9 + rnd() * 0.2));
          const rx = Math.min(r * (1.9 + rnd() * 0.5), width / count * 1.25);
          // Inside the element's ends.
          const x = Math.max(left + rx * 0.6, Math.min(right - rx * 0.6, left + width * t + (rnd() - 0.5) * 5));
          const y = edge(x) + r * 0.5;
          lumps.moveTo(x + rx, y);
          lumps.ellipse(x, y, rx, r, 0, 0, Math.PI * 2);
        }
        // Only above the edge (plus a hair, so it sits on it).
        const above = new Path2D();
        above.moveTo(-10, -60);
        above.lineTo(bw + 10, -60);
        for (let x = bw + 10; x >= -10; x -= 2) above.lineTo(x, Math.max(-60, edge(Math.max(0, Math.min(bw, x))) + 1.6));
        above.closePath();
        c.save();
        c.clip(above);
        // Contact shadow on the element under the snow.
        c.save(); c.filter = 'blur(1.4px)'; c.translate(0, 1.8); c.fillStyle = 'rgba(10,25,55,.35)'; c.fill(lumps); c.restore();
        // The snow, lit from above, cooler on its front.
        const lit = c.createLinearGradient(0, -thick * 1.2, 0, 3);
        lit.addColorStop(0, '#ffffff'); lit.addColorStop(0.5, '#f6f9fe'); lit.addColorStop(1, '#d2dff0');
        // A soft cool rim around the whole heap (not around each lump).
        c.save(); c.shadowColor = 'rgba(95,125,175,.75)'; c.shadowBlur = 3; c.shadowOffsetY = 0.6; c.fillStyle = lit; c.fill(lumps); c.restore();
        c.fillStyle = lit; c.fill(lumps);
        c.restore();
        // A thin cool line where the snow meets the element.
        c.save(); c.clip(lumps);
        c.strokeStyle = 'rgba(150,175,210,.55)'; c.lineWidth = 1;
        c.beginPath();
        for (let x = left; x <= right; x += 2) x === left ? c.moveTo(x, edge(x) + 1.2) : c.lineTo(x, edge(x) + 1.2);
        c.stroke(); c.restore();
        // Two or three drops hanging over the edge.
        const drops = 2 + Math.floor(rnd() * 2);
        for (let i = 0; i < drops; i++) {
          const x = left + width * (0.2 + rnd() * 0.6), y = edge(x) + 1, len = 2.5 + rnd() * 2, half = 1.7 + rnd() * 0.6;
          const drop = c.createLinearGradient(0, y, 0, y + len);
          drop.addColorStop(0, '#f4f8fe'); drop.addColorStop(1, 'rgba(225,236,250,.85)');
          c.fillStyle = drop;
          c.beginPath(); c.moveTo(x - half, y);
          c.bezierCurveTo(x - half, y + len * 0.55, x - 0.4, y + len, x, y + len);
          c.bezierCurveTo(x + 0.4, y + len, x + half, y + len * 0.55, x + half, y);
          c.closePath(); c.fill();
        }
        // Glints.
        c.save(); c.clip(lumps); c.clip(above);
        c.fillStyle = 'rgba(255,255,255,1)';
        for (let i = 0; i < Math.round(width / 26); i++) {
          const x = left + width * (0.1 + rnd() * 0.8), y = edge(x) - 1.5 - rnd() * thick * 0.6;
          c.beginPath(); c.arc(x, y, 0.6, 0, 6.2832); c.fill();
        }
        c.restore();
      };
      draw();
      if ('ResizeObserver' in window) new ResizeObserver(draw).observe(el);
    };
    // The main buttons, the app picture, and the main card of each page
    // (not every card: a little snow, not a snowdrift). On a phone the cards
    // are as wide as the screen and the snow reads as a stripe: buttons only.
    const capped = innerWidth < 640 ? '.btn-dark, .stage-tilt'
      : '.btn-dark, .stage-tilt, .nf-carousel, .lib-toolbar, .lib-howto-card, .ch-rel, .g-before, .p-part:first-of-type, .g-cta-inner';
    document.querySelectorAll(capped)
      .forEach((el, i) => snowCap(el, 41 + i * 13, el.classList.contains('nf-carousel') ? (el.querySelector('.card') || el) : el));

    // Snow: small soft flakes falling and swaying; white with a cool rim so
    // they show on the light page too. None for "reduce motion".
    if (still) return;
    const canvas = document.createElement('canvas');
    canvas.className = 'xmas-snow';
    canvas.setAttribute('aria-hidden', 'true');
    body.appendChild(canvas);
    const ctx = canvas.getContext('2d');
    let w = 0, h = 0, ratio = 1;
    const resize = () => {
      ratio = Math.min(2, devicePixelRatio || 1);
      w = innerWidth; h = innerHeight;
      canvas.width = w * ratio; canvas.height = h * ratio;
      canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    };
    resize();
    addEventListener('resize', resize);
    const flakes = Array.from({ length: Math.round(Math.min(110, innerWidth / 14)) }, () => {
      const r = 1 + Math.pow(Math.random(), 2.2) * 2.8;
      return { x: Math.random(), y: Math.random(), r, speed: 0.25 + r * 0.22, sway: 0.4 + Math.random(), phase: Math.random() * 6.28 };
    });
    // One soft flake drawn once: white, a little cool shade around it so it
    // shows on the light page without an outline.
    const sprite = document.createElement('canvas');
    const SP = 32; sprite.width = sprite.height = SP;
    const sc = sprite.getContext('2d');
    const shadeG = sc.createRadialGradient(SP / 2, SP / 2, 0, SP / 2, SP / 2, SP / 2);
    shadeG.addColorStop(0, 'rgba(90,115,160,.22)'); shadeG.addColorStop(1, 'rgba(90,115,160,0)');
    sc.fillStyle = shadeG; sc.fillRect(0, 0, SP, SP);
    const coreG = sc.createRadialGradient(SP / 2, SP / 2, 0, SP / 2, SP / 2, SP * 0.34);
    coreG.addColorStop(0, 'rgba(255,255,255,1)'); coreG.addColorStop(0.7, 'rgba(255,255,255,.95)'); coreG.addColorStop(1, 'rgba(255,255,255,0)');
    sc.fillStyle = coreG; sc.beginPath(); sc.arc(SP / 2, SP / 2, SP * 0.34, 0, 6.2832); sc.fill();
    let last = performance.now();
    const frame = (time) => {
      const dt = Math.min(50, time - last) / 16.7;
      last = time;
      ctx.clearRect(0, 0, w, h);
      for (const f of flakes) {
        f.y += (f.speed * dt) / h;
        if (f.y > 1.02) { f.y = -0.02; f.x = Math.random(); }
        const x = f.x * w + Math.sin(time / 1200 + f.phase) * 8 * f.sway, size = f.r * 3.4;
        ctx.globalAlpha = 0.6 + f.r * 0.12;
        ctx.drawImage(sprite, x - size / 2, f.y * h - size / 2, size, size);
      }
      ctx.globalAlpha = 1;
      if (!document.hidden) requestAnimationFrame(frame);
    };
    document.addEventListener('visibilitychange', () => { if (!document.hidden) { last = performance.now(); requestAnimationFrame(frame); } });
    requestAnimationFrame(frame);
  })();

  // ---- Gentle appear on scroll. ----
  const items = document.querySelectorAll('.rise');
  if (still || !('IntersectionObserver' in window)) { items.forEach((el) => el.classList.add('in')); return; }
  const seen = new IntersectionObserver((entries) => entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); seen.unobserve(e.target); } }),
    { rootMargin: '0px 0px -8% 0px' });
  items.forEach((el, n) => { if (el.closest('.hero')) el.style.transitionDelay = `${n * 0.06}s`; seen.observe(el); });

})();
