/* Progressive enhancements. The profile, CV and research links work without JavaScript. */
(() => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const root = document.documentElement;
  const english = root.lang === 'en';
  const mobile = matchMedia(english ? '(max-width: 960px), (max-height: 479px)' : '(max-width: 960px)');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const osTheme = matchMedia('(prefers-color-scheme: dark)');
  const nav = $('#navigation');
  const trigger = $('#menu');
  const bar = $('.mobilebar');
  const language = $('#language');
  const alternate = language.getAttribute('href');
  const theme = $('#theme');
  const ids = [...nav.querySelectorAll('a')].map(link => ({
    target: document.getElementById(link.hash.slice(1)), link
  }));
  let current = '';
  let redraw = false;

  function paintTheme(dark) {
    root.dataset.theme = dark ? 'dark' : 'light';
    theme.setAttribute('aria-pressed', String(dark));
    theme.title = dark ? (english ? 'Light mode' : '浅色模式') : (english ? 'Dark mode' : '深色模式');
    $('meta[name=theme-color]').content = dark ? '#0c1320' : '#fcfbf9';
  }
  paintTheme(root.dataset.theme ? root.dataset.theme === 'dark' : osTheme.matches);
  theme.addEventListener('click', () => {
    paintTheme(root.dataset.theme !== 'dark');
    try { localStorage.setItem('xc-theme', root.dataset.theme); } catch {}
  });
  osTheme.addEventListener('change', () => {
    try { if (!localStorage.getItem('xc-theme')) paintTheme(osTheme.matches); } catch {}
  });

  function menu(open) {
    if (!mobile.matches) open = false;
    const was = nav.classList.contains('open');
    trigger.setAttribute('aria-expanded', String(open));
    nav.classList.toggle('open', open);
    if (open && !was) nav.querySelector('[aria-current]').focus({preventScroll:true});
  }
  trigger.addEventListener('click', () => menu(!nav.classList.contains('open')));
  document.addEventListener('click', event => {
    if (!trigger.contains(event.target) && nav.classList.contains('open')) menu(false);
  });
  document.addEventListener('keydown', event => {
    if (!nav.classList.contains('open')) return;
    if (event.key === 'Escape') { menu(false); trigger.focus({preventScroll: true}); }
    if (event.key === 'Tab' && nav.contains(event.target)) {
      if ((event.shiftKey && event.target === nav.firstElementChild) ||
          (!event.shiftKey && event.target === nav.lastElementChild)) {
        event.preventDefault();
        menu(false);
        trigger.focus({preventScroll: true});
      }
    }
  });
  nav.addEventListener('click', event => {
    const link = event.target.closest('a');
    if (!link) return;
    if (link.hash === '#about') {
      event.preventDefault();
      history.replaceState(null, '', location.pathname + location.search);
      window.scrollTo({top:0});
    }
  });
  $('.mobile-brand').addEventListener('click', event => {
    event.preventDefault();
    history.replaceState(null, '', location.pathname + location.search);
    window.scrollTo({top:0});
  });
  $('footer a').addEventListener('click', event => {
    event.preventDefault();
    history.replaceState(null, '', location.pathname + location.search);
    window.scrollTo({top:0});
    const homeControl = mobile.matches ? (bar.querySelector('.mobile-brand').offsetWidth ? $('.mobile-brand') : trigger) : nav.firstElementChild;
    homeControl.focus({preventScroll:true});
  });
  function track() {
    redraw = false;
    const limit = Math.min(204, innerHeight * .27);
    const bottom = Math.ceil(scrollY + innerHeight) >= root.scrollHeight - 3;
    let active = ids[0];
    for (const item of ids) {
      if (bottom || item.target.getBoundingClientRect().top <= limit) active = item;
      else break;
    }
    // A short final section can share the bottom of the viewport with Contact.
    if (bottom && location.hash) {
      const requested = ids.find(item => item.link.hash === location.hash);
      if (requested && requested.target.getBoundingClientRect().top >= -limit / 2) active = requested;
    }
    bar.classList.toggle('scrolled', scrollY > 138);
    if (active.target.id !== current) {
      current = active.target.id;
      for (const item of ids) {
        if (item === active) item.link.setAttribute('aria-current', 'location');
        else item.link.removeAttribute('aria-current');
      }
      // Only the Chinese desktop sidebar has its own scroll area.
      if (!english && !mobile.matches && !nav.matches(':hover, :focus-within')) {
        const side = nav.closest('aside');
        const link = active.link.getBoundingClientRect();
        if (current === 'about') side.scrollTop = 0;
        else if (link.bottom > side.clientHeight - 8) side.scrollTop += link.bottom - side.clientHeight + 8;
        else if (link.top < 8) side.scrollTop += link.top - 8;
      }
      language.setAttribute('href', alternate + (current === 'about' ? '' : '#' + current));
    }
  }
  function queueTrack() {
    if (!redraw) { redraw = true; requestAnimationFrame(track); }
  }
  window.addEventListener('scroll', queueTrack, {passive:true});
  window.addEventListener('resize', queueTrack);
  window.addEventListener('pageshow', queueTrack);
  window.addEventListener('hashchange', queueTrack);
  mobile.addEventListener('change', () => { menu(false); queueTrack(); });
  track();

  if (window.IntersectionObserver && !reduced.matches) {
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        observer.unobserve(entry.target);
        if (entry.boundingClientRect.top < 30) continue;
        entry.target.classList.add('entering');
        entry.target.addEventListener('animationend', () => entry.target.classList.remove('entering'), {once:true});
      }
    }, { rootMargin:'0px 0px 12px 0px', threshold:0 });
    document.querySelectorAll('.reveal').forEach(el => observer.observe(el));
  }

  // Preserve the direct QR image link when dialogs or scripts are unavailable.
  const wechat = $('#wechat-dialog');
  const wechatLink = $('[aria-controls="wechat-dialog"]');
  if (wechat && wechatLink && typeof wechat.showModal === 'function') {
    wechatLink.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      wechat.showModal();
    });
    wechat.querySelector('button').addEventListener('click', () => wechat.close());
    wechat.addEventListener('click', event => {
      if (event.target !== wechat) return;
      const box = wechat.getBoundingClientRect();
      if (event.clientX < box.left || event.clientX > box.right ||
          event.clientY < box.top || event.clientY > box.bottom) wechat.close();
    });
  }

  let timer;
  const dialog = $('#clipboard-dialog');
  dialog.querySelector('button').addEventListener('click', () => dialog.close());
  for (const el of document.querySelectorAll('[data-copy]')) el.addEventListener('click', async () => {
    const value = el.dataset.copy;
    try {
      await navigator.clipboard.writeText(value);
      const notice = $('#notice');
      notice.textContent = english ? 'Email address copied' : '邮箱地址已复制';
      notice.classList.add('on');
      clearTimeout(timer);
      timer = setTimeout(() => notice.classList.remove('on'), 2200);
    } catch {
      const field = dialog.querySelector('textarea');
      field.value = value;
      dialog.showModal();
      field.focus();
      field.select();
    }
  });

  // Open the relevant drawings when a visitor follows a direct figure link.
  function revealFigure() {
    const target = document.getElementById(location.hash.slice(1));
    if (target?.matches('details.plot')) target.open = true;
  }
  revealFigure();
  window.addEventListener('hashchange', revealFigure);
})();
