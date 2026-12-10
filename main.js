/* Портфоліо: поява блоків, віяло вікон і вбудований переглядач сайтів */
{
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];

  const SITES = {
    kryga: { name: 'KRYGA', url: 'https://dynkokirilo-byte.github.io/kryga-store/' },
    richart: { name: 'Rich Art', url: 'https://dynkokirilo-byte.github.io/rich-art/?lang=uk' },
    christmas: { name: 'The History of Christmas', url: 'https://dynkokirilo-byte.github.io/history-of-christmas/' },
  };
  const ORDER = Object.keys(SITES);

  /* ---------- шапка: тонка лінія, щойно сторінка поїхала ---------- */
  const top = $('.top');
  const onScroll = () => top.classList.toggle('is-stuck', scrollY > 8);
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- поява під час прокрутки ---------- */
  $$('.rv').forEach(el => {
    const group = [...el.parentElement.children].filter(c => c.classList.contains('rv'));
    el.style.setProperty('--d', group.indexOf(el) * 70 + 'ms');
  });
  const targets = $$('.rv, .proj__media');
  if (reduce || !('IntersectionObserver' in window)) {
    targets.forEach(el => el.classList.add('is-in'));
  } else {
    const revealIO = new IntersectionObserver(entries => {
      entries.forEach(e => {
        if (!e.isIntersecting) return;
        e.target.classList.add('is-in');
        revealIO.unobserve(e.target);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.1 });
    targets.forEach(el => revealIO.observe(el));
  }

  /* ---------- віяло з трьох вікон: розходиться, коли картинки готові ---------- */
  const stack = $('#stack');
  const fanOut = () => {
    if (stack.classList.contains('is-in')) return;
    stack.classList.add('is-in');
    setTimeout(() => stack.classList.add('is-done'), 1300);
  };
  if (reduce) {
    stack.classList.add('is-in', 'is-done');
  } else {
    const ready = $$('img', stack).map(img => (img.decode ? img.decode() : Promise.resolve()).catch(() => {}));
    Promise.race([Promise.all(ready), new Promise(r => setTimeout(r, 1400))])
      .then(() => requestAnimationFrame(() => requestAnimationFrame(fanOut)));
  }

  /* ---------- переглядач ---------- */
  const viewer = $('#viewer'), stage = $('#vStage'), frame = $('#vFrame'), iframe = $('#vIframe');
  const loader = $('#vLoad'), loaderTxt = $('#vLoadTxt'), openLink = $('#vOpen'), closeBtn = $('#vClose');
  const tabs = $$('.vtab', viewer), devBtns = $$('.vdev button', viewer);
  let current = null, device = 'desk', opener = null, hideT = 0;
  const small = () => innerWidth < 760;

  function fit() {
    if (device !== 'phone') return;
    const r = stage.getBoundingClientRect();
    const s = Math.min(1, (r.height - 48) / 868, (r.width - 48) / 414);
    frame.style.setProperty('--s', Math.max(0.3, s).toFixed(3));
  }

  /* у режимі телефона ховаємо смугу прокрутки всередині сайту, як на справжньому телефоні
     (працює, коли портфоліо й сайти на одному домені github.io) */
  function styleFrame() {
    try {
      const doc = iframe.contentDocument;
      if (!doc || !doc.head) return;
      let st = doc.getElementById('pf-phone');
      if (device === 'phone' && !st) {
        st = doc.createElement('style');
        st.id = 'pf-phone';
        st.textContent = 'html{scrollbar-width:none}::-webkit-scrollbar{display:none}';
        doc.head.appendChild(st);
      } else if (device !== 'phone' && st) st.remove();
    } catch (e) { /* сайт з іншого домену: лишаємо як є */ }
  }

  function setDevice(d) {
    device = small() ? 'desk' : d;
    stage.classList.toggle('is-phone', device === 'phone');
    devBtns.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.device === device)));
    fit();
    styleFrame();
  }

  function setSite(id) {
    if (!SITES[id]) id = ORDER[0];
    tabs.forEach(t => {
      const on = t.dataset.site === id;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
    });
    const site = SITES[id];
    openLink.href = site.url;
    if (current !== id) {
      current = id;
      iframe.title = site.name;
      loader.classList.remove('is-done');
      loaderTxt.textContent = `Відкриваю ${site.name}…`;
      iframe.src = site.url;
    }
    history.replaceState(null, '', '#view-' + id);
  }

  iframe.addEventListener('load', () => {
    if (current && iframe.getAttribute('src') !== 'about:blank') { loader.classList.add('is-done'); styleFrame(); }
  });

  function openViewer(id, d, from) {
    opener = from || document.activeElement;
    clearTimeout(hideT);
    viewer.hidden = false;
    root.classList.add('is-viewing');
    setDevice(d || 'desk');
    setSite(id);
    requestAnimationFrame(() => requestAnimationFrame(() => viewer.classList.add('is-open')));
    viewer.focus({ preventScroll: true });
  }

  function closeViewer() {
    if (viewer.hidden) return;
    viewer.classList.remove('is-open');
    root.classList.remove('is-viewing');
    history.replaceState(null, '', location.pathname + location.search);
    hideT = setTimeout(() => {
      viewer.hidden = true;
      current = null;
      iframe.setAttribute('src', 'about:blank'); /* важкі 3D-сцени не крутяться у фоні */
    }, reduce ? 0 : 360);
    if (opener && document.contains(opener)) opener.focus({ preventScroll: true });
  }

  document.addEventListener('click', e => {
    const v = e.target.closest('[data-view]');
    if (v) {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return; /* нова вкладка, як у звичайного посилання */
      e.preventDefault();
      openViewer(v.dataset.view, v.dataset.device, v);
      return;
    }
    const t = e.target.closest('.vtab');
    if (t) { setSite(t.dataset.site); return; }
    const d = e.target.closest('.vdev button');
    if (d) { setDevice(d.dataset.device); return; }
    if (e.target.closest('#vClose')) closeViewer();
  });

  document.addEventListener('keydown', e => {
    if (viewer.hidden) return;
    if (e.key === 'Escape') { e.preventDefault(); closeViewer(); return; }
    const onTab = e.target.closest && e.target.closest('.vtab');
    if (onTab && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) {
      e.preventDefault();
      const i = ORDER.indexOf(current) + (e.key === 'ArrowRight' ? 1 : -1);
      setSite(ORDER[(i + ORDER.length) % ORDER.length]);
      tabs.find(t => t.dataset.site === current).focus();
      return;
    }
    if (e.key === 'Tab') {
      const f = $$('.vtab[tabindex="0"], .vdev button, #vOpen, #vClose, #vIframe', viewer).filter(el => el.offsetParent !== null);
      if (!f.length) return;
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && (document.activeElement === first || document.activeElement === viewer)) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  addEventListener('resize', () => {
    if (viewer.hidden) return;
    if (device === 'phone' && small()) setDevice('desk');
    else fit();
  });

  /* посилання виду #view-richart одразу відкриває потрібний сайт */
  const m = location.hash.match(/^#view-([a-z]+)$/);
  if (m && SITES[m[1]]) openViewer(m[1], 'desk', $('.hero .btn--ink'));
}
