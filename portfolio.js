(() => {
  'use strict';
  const $ = (selector, root = document) => root.querySelector(selector);
  const all = (selector, root = document) => [...root.querySelectorAll(selector)];
  const translatedText = all('[data-zh]').map(node => [node, node.textContent]);
  const accessibleNames = all('[data-zh-label]').map(node => [node, node.getAttribute('aria-label')]);
  const nav = $('#nav');
  const media = matchMedia('(max-width: 760px)');
  const preferStill = matchMedia('(prefers-reduced-motion: reduce)');
  const selected = (key, value) => all('[data-' + key + ']').forEach(el =>
    el.setAttribute('aria-pressed', String(el.dataset[key] === value)));
  let zh = false;
  const tr = (en, cn) => zh ? cn : en;
  const languageFromURL = () => new URLSearchParams(location.search).get('lang') === 'zh';
  const essay = document.body.classList.contains('essay');
  const innerLinks = all('a[href*=".html"]').filter(link => !link.getAttribute('href').startsWith('http'));
  const pages = {limix:'limix.html', evaluation:'evaluation.html', workbench:'workbench.html'};
  const initialTitle = document.title;
  const notes = all('[data-note]');
  const noteLinks = all('.note-menu a');
  let cutoff = 0.63;

  // Use the shared URL to choose Chinese. An unqualified visit always starts in English.
  function showLanguage(chinese) {
    const atContact = !essay && $('#nav a[href="#contact"]').hasAttribute('aria-current');
    zh = chinese;
    document.documentElement.lang = zh ? 'zh-CN' : 'en';
    for (const [el, en] of translatedText) el.textContent = tr(en, el.dataset.zh);
    for (const [el, en] of accessibleNames) el.setAttribute('aria-label', tr(en, el.dataset.zhLabel));
    selected('lang', zh ? 'zh' : 'en');
    if (!essay) renderCutoff();
    if (atContact) requestAnimationFrame(() => {
      $('#contact').scrollIntoView({behavior:'instant'});
      showPosition();
    });
    if ($('.copy-wechat.done')) $('.copy-result').textContent = tr('Copied','已复制');
    const phone = $('.contact-phone');
    if (phone) phone.href = tr(phone.dataset.enTel,phone.dataset.zhTel);
    for (const link of innerLinks) {
      const [page, hash] = link.getAttribute('href').split('#');
      link.setAttribute('href', page.split('?')[0] + (zh ? '?lang=zh' : '') + (hash ? '#' + hash : ''));
    }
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
  function updateTitle() {
    const note = notes.find(el => '#' + el.dataset.note === location.hash);
    const title = essay ? $('h1').textContent : note && $('h3',note).textContent;
    document.title = title ? title + ' | Shirly Jia' : tr(initialTitle,'Shirly Jia | AI 技术产品经理');
  }
  function syncRoute() {
    const id = location.hash.slice(1);
    if (!essay && Object.hasOwn(pages,id)) {
      location.replace(pages[id] + (languageFromURL() ? '?lang=zh' : ''));
      return;
    }
    if (zh !== languageFromURL()) showLanguage(languageFromURL());
    if (notes.some(el => el.dataset.note === id)) {
      selectNote(id);
      (media.matches ? $('.notes') : $('#lens')).scrollIntoView({behavior:'instant'});
    }
    showPosition();
    updateTitle();
  }
  window.addEventListener('hashchange',syncRoute);
  const links = all(essay ? '.toc a' : '#nav a');
  const sections = links.map(link => $(link.hash));
  const progress = $('.progress');
  function showPosition() {
    const end = document.documentElement.scrollHeight - innerHeight;
    const pinnedProfile = !essay && location.hash === '#profile' && $('#profile').getBoundingClientRect().top >= 0;
    const active = scrollY > end - 4 ? sections.length - (pinnedProfile ? 2 : 1) :
      sections.findLastIndex(item => item.getBoundingClientRect().top <= innerHeight * 0.32);
    links.forEach((link,index)=>{
      if (index === active) link.setAttribute('aria-current','location');
      else link.removeAttribute('aria-current');
    });
    if(progress) progress.style.transform = 'scaleX(' + Math.min(1, scrollY / Math.max(end,1)) + ')';
  }
  window.addEventListener('scroll',showPosition,{passive:true});
  window.addEventListener('resize',showPosition);
  showPosition();
  if (essay) {
    $('.copy').addEventListener('click',async () => {
      const url = $('link[rel=canonical]').href + (zh ? '?lang=zh' : '');
      try {
        await navigator.clipboard.writeText(url);
        $('.message').textContent = tr('Copied','已复制');
        setTimeout(()=>$('.message').textContent = '',2000);
      } catch {
        window.prompt(tr('Copy this link','复制链接'),url);
      }
    });
  }

  const wechat = $('.copy-wechat');
  if (wechat) {
    let clearCopy;
    wechat.addEventListener('click', async () => {
      const id = $('#wechat-id').textContent;
      try {
        await navigator.clipboard.writeText(id);
        wechat.classList.add('done');
        $('.copy-result').textContent = tr('Copied','已复制');
        clearTimeout(clearCopy);
        clearCopy = setTimeout(() => {
          wechat.classList.remove('done');
          $('.copy-result').textContent = '';
        }, 1800);
      } catch {
        window.prompt(tr('Copy this WeChat ID','复制微信号'),id);
      }
    });
  }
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
  all('[data-tabs]').forEach(group => {
    all('[data-pick]', group).forEach(button => button.addEventListener('click', () => {
      all('[data-pick]', group).forEach(b => b.setAttribute('aria-pressed',String(b === button)));
      all('[data-panel]', group).forEach(p => { p.hidden = p.dataset.panel !== button.dataset.pick; });
    }));
  });

  if (!essay) {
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
  }
  showLanguage(languageFromURL());
  syncRoute();
})();
