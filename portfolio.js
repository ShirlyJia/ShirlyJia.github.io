(() => {
  'use strict';
  const $ = (selector, root = document) => root.querySelector(selector);
  const all = (selector, root = document) => [...root.querySelectorAll(selector)];
  const translatedText = all('[data-zh]').map(node => [node, node.textContent]);
  const accessibleNames = all('[data-zh-label]').map(node => [node, node.getAttribute('aria-label')]);
  const projects = all('.project[aria-haspopup]');
  const cases = all('[data-case]');
  const dialog = $('.reader');
  const nav = $('#nav');
  const media = matchMedia('(max-width: 760px)');
  const preferStill = matchMedia('(prefers-reduced-motion: reduce)');
  const selected = (key, value) => all('[data-' + key + ']').forEach(el =>
    el.setAttribute('aria-pressed', String(el.dataset[key] === value)));
  let zh = false;
  const tr = (en, cn) => zh ? cn : en;
  const languageFromURL = () => new URLSearchParams(location.search).get('lang') === 'zh';
  let activeCase = -1;
  const notes = all('[data-note]');
  const noteLinks = all('.note-menu a');
  let cutoff = 0.63;

  // Use the shared URL to choose Chinese. An unqualified visit always starts in English.
  function showLanguage(chinese) {
    zh = chinese;
    document.documentElement.lang = zh ? 'zh-CN' : 'en';
    for (const [el, en] of translatedText) el.textContent = tr(en, el.dataset.zh);
    for (const [el, en] of accessibleNames) el.setAttribute('aria-label', tr(en, el.dataset.zhLabel));
    selected('lang', zh ? 'zh' : 'en');
    renderCutoff();
    updateTitle();
  }
  all('[data-lang]').forEach(btn => btn.addEventListener('click', () => {
    const url = new URL(location.href);
    if (btn.dataset.lang === 'zh') url.searchParams.set('lang', 'zh');
    else url.searchParams.delete('lang');
    history.replaceState(history.state, '', url);
    showLanguage(languageFromURL());
  }));

  function toggleNav(open) {
    nav.classList.toggle('expanded', open);
    $('.menu').setAttribute('aria-expanded', String(open));
  }
  $('.menu').addEventListener('click', () => toggleNav(!nav.classList.contains('expanded')));
  document.addEventListener('click', e => { if (!e.target.closest('.menu')) toggleNav(false); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && nav.classList.contains('expanded')) {
      toggleNav(false);
      $('.menu').focus();
    }
  });
  document.addEventListener('focusin', e => { if (!e.target.closest('.mast')) toggleNav(false); });
  media.addEventListener('change', () => toggleNav(false));
  const links = all('a', nav);
  const sections = links.map(link => $(link.hash));
  function markSection() {
    const atEnd = document.documentElement.scrollHeight - scrollY - innerHeight < 8;
    const current = atEnd ? sections.length - 1 :
      sections.findLastIndex(section => section.getBoundingClientRect().top <= innerHeight * .38);
    links.forEach((link, index) => {
      if (index === current) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  }
  const observer = new IntersectionObserver(markSection, {rootMargin:'-15% 0px -42% 0px', threshold:[0, .01, .3, .7, 1]});
  sections.forEach(el => observer.observe(el));
  new IntersectionObserver(markSection).observe($('.foot'));

  all('[data-layout]').forEach(btn => btn.addEventListener('click', () => {
    $('.cases').dataset.view = btn.dataset.layout;
    selected('layout', btn.dataset.layout);
  }));

  // Synthetic out-of-fold scores, sorted only for display. Changing the policy
  // never modifies a score or evaluates against held-out test labels.
  const examples = [[.96,1],[.89,1],[.84,0],[.78,1],[.70,0],[.63,1],[.51,0],[.43,0],[.38,0],[.27,1],[.19,0],[.08,0]];
  function renderCutoff() {
    const list = $('.score-list');
    list.replaceChildren();
    selected('cut',String(cutoff));
    let reviews = 0, falsePositives = 0, misses = 0;
    for (const [score, truth] of examples) {
      const flagged = score >= cutoff;
      if (flagged) reviews++;
      if (flagged && !truth) falsePositives++;
      if (!flagged && truth) misses++;
      const cell = document.createElement('span');
      cell.className = flagged ? (truth ? 'hit' : 'wrong') : (truth ? 'miss' : 'clear');
      cell.textContent = score.toFixed(2).slice(1);
      list.append(cell);
    }
    $('#flagged').textContent = reviews;
    $('#falsepos').textContent = falsePositives;
    $('#missed').textContent = misses;
  }
  all('[data-cut]').forEach(el => el.addEventListener('click', () => {
    cutoff = Number(el.dataset.cut);
    renderCutoff();
  }));

  function selectNote(slug) {
    if (!notes.some(el => el.dataset.note === slug)) return;
    notes.forEach(el => { el.hidden = el.dataset.note !== slug; });
    noteLinks.forEach(link => {
      if (link.hash === '#' + slug) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    });
  }
  noteLinks.forEach(link => link.addEventListener('click', e => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return;
    e.preventDefault();
    selectNote(link.hash.slice(1));
    history.replaceState(null,'',link.hash);
    updateTitle();
    if (media.matches) $('.notes').scrollIntoView({block:'start'});
  }));
  all('.to-note').forEach(link => link.addEventListener('click', e => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return;
    e.preventDefault();
    history.replaceState(null, '', link.hash);
    syncRoute();
    $('.note-menu [aria-current]').focus({preventScroll:true});
    if (media.matches) $('.notes').scrollIntoView({behavior:'instant'});
  }));
  all('[data-tabs]').forEach(group => {
    all('[data-pick]', group).forEach(button => button.addEventListener('click', () => {
      all('[data-pick]', group).forEach(b => b.setAttribute('aria-pressed',String(b === button)));
      all('[data-panel]', group).forEach(p => { p.hidden = p.dataset.panel !== button.dataset.pick; });
    }));
  });

  function updateTitle() {
    const name = tr('Shirly Jia | Technical Product Manager','Shirly Jia | AI 技术产品经理');
    if (activeCase >= 0) {
      const title = $('h3', projects[activeCase]).textContent;
      $('#case-title').textContent = title;
      document.title = title + ' | Shirly Jia';
    } else {
      const note = notes.find(el => '#' + el.dataset.note === location.hash);
      document.title = note ? $('h3', note).textContent + ' | Shirly Jia' : name;
    }
  }

  // A project is a fragment, so shared links work directly on static hosting.
  function syncRoute() {
    if (zh !== languageFromURL()) showLanguage(languageFromURL());
    const index = cases.findIndex(el => el.dataset.case === location.hash.slice(1));
    activeCase = index;
    selectNote(location.hash.slice(1));
    updateTitle();
    if (index < 0) {
      if (dialog.open) dialog.close();
      if (notes.some(el => '#' + el.dataset.note === location.hash)) {
        $('#lens').scrollIntoView({behavior:'instant'});
      }
      return;
    }
    toggleNav(false);
    clearMessage();
    cases.forEach((el, i) => { el.hidden = i !== index; });
    $('#case-number').textContent = String(index + 1).padStart(2, '0');
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
    $('#close').focus({preventScroll:true});
  }
  function dismiss() {
    if (history.state?.fromPortfolio) history.back();
    else {
      history.replaceState(null, '', '#work');
      syncRoute();
      $('#work').scrollIntoView({behavior:'instant'});
    }
  }
  projects.forEach(project => project.addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button) return;
    event.preventDefault();
    history.pushState({fromPortfolio:true}, '', project.hash);
    syncRoute();
  }));
  $('#next').addEventListener('click', () => {
    history.replaceState(history.state, '', projects[(activeCase + 1) % projects.length].hash);
    syncRoute();
  });
  $('#close').addEventListener('click', dismiss);
  dialog.addEventListener('cancel', event => { event.preventDefault(); dismiss(); });
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) dismiss();
  });
  window.addEventListener('popstate', syncRoute);
  window.addEventListener('hashchange', syncRoute);
  let timer;
  function clearMessage() {
    clearTimeout(timer);
    $('.message').textContent = '';
    $('#share').classList.remove('copied');
  }
  $('#share').addEventListener('click', async () => {
    clearMessage();
    const url = 'https://shirlyjia.github.io/' + (zh ? '?lang=zh' : '') + location.hash;
    try {
      await navigator.clipboard.writeText(url);
      $('.message').textContent = tr('Link copied','链接已复制');
      $('#share').classList.add('copied');
      timer = setTimeout(clearMessage, 2200);
    } catch {
      window.prompt(tr('Copy this project link','复制这个项目链接'), url);
    }
  });

  const cover = $('.art');
  const moveArt = (x, y) => {
    cover.style.setProperty('--dx', x.toFixed(1) + 'px');
    cover.style.setProperty('--dy', y.toFixed(1) + 'px');
  };
  cover.addEventListener('pointermove', e => {
    if (preferStill.matches || e.pointerType !== 'mouse') return;
    const r = cover.getBoundingClientRect();
    moveArt(((e.clientX - r.left)/r.width - .5)*16, ((e.clientY - r.top)/r.height - .5)*12);
  });
  cover.addEventListener('pointerleave', () => moveArt(0,0));
  showLanguage(languageFromURL());
  syncRoute();
})();
