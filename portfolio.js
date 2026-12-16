(() => {
  'use strict';
  const $ = (selector, root = document) => root.querySelector(selector);
  const all = (selector, root = document) => [...root.querySelectorAll(selector)];
  const translatedText = all('[data-zh]').map(node => [node, node.textContent]);
  const accessibleNames = all('[data-zh-label]').map(node => [node, node.getAttribute('aria-label')]);
  const projects = all('.project');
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
  let order = 'forecast';
  let metric = 'loss';
  let approved = false;
  let revised = false;
  let notice = 'start';

  // Use the shared URL to choose Chinese. An unqualified visit always starts in English.
  function showLanguage(chinese) {
    zh = chinese;
    document.documentElement.lang = zh ? 'zh-CN' : 'en';
    for (const [el, en] of translatedText) el.textContent = tr(en, el.dataset.zh);
    for (const [el, en] of accessibleNames) el.setAttribute('aria-label', tr(en, el.dataset.zhLabel));
    selected('lang', zh ? 'zh' : 'en');
    if (typeof paperSnapshot === 'undefined') {
      $('.index-preview').hidden = true;
      $('#efficiency').hidden = true;
      $('[data-case="library"] p:last-of-type').textContent = tr(
        'The public index could not load. Reload this page to try again.',
        '公开索引暂时未加载，请刷新页面重试。');
    } else initPapers();
    renderOrder();
    renderMetric();
    renderDemo();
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

  // Two baselines plus one fixed forecast. Each dot represents one registration.
  const cups = Array.from({length:120}, () => $('.cup-grid').appendChild(document.createElement('i')));
  function renderOrder() {
    const choices = {
      signup: [120, tr('One cup per registration fills 20 trays. With 80 attendees, that leaves 40 cups.', '每个报名名额订一杯，共 20 托。模拟到场 80 人，剩下 40 杯。')],
      confirmed: [90, tr('I added two spare cups to 86 confirmations and rounded up to 15 trays. That leaves 10 cups.', '86 人确认，加两杯备用，向上取整到 15 托。模拟到场 80 人，剩下 10 杯。')],
      forecast: [84, tr('LimiX estimated 80.75 attendees. I added two spare cups and rounded up to 14 trays, one fewer than ordering by confirmations.', 'LimiX 预计到场 80.75 人。加两杯备用，向上取整到 14 托，比按确认人数少一托。')]
    };
    const [amount, explanation] = choices[order];
    selected('order', order);
    $('#quantity').textContent = amount;
    $('#trays').textContent = amount / 6;
    $('#extra').textContent = amount - 80;
    $('.unused').hidden = amount === 120;
    $('#formula').textContent = explanation;
    cups.forEach((cup, i) => { cup.className = i < 80 ? 'taken' : i < amount ? 'remaining' : ''; });
  }
  all('[data-order]').forEach(btn => btn.addEventListener('click', () => {
    order = btn.dataset.order;
    renderOrder();
  }));

  // Three illustrative rows in the order of the linked 120-row comparison.
  function renderMetric() {
    const choices = {
      loss: [['0.6857','0.6870','0.8678'], tr('Lower is better. Confident mistakes carry a larger penalty.', '越低越好。预测越自信，判断错时的惩罚越大。')],
      accuracy: [['65.8%','65.8%','40.0%'], tr('Higher is better. DeepSeek and mean reversion each got 79 of 120 directions right.', '越高越好。DeepSeek 和均值回归规则都在 120 条中判断正确了 79 条。')],
      auc: [['0.592','0.552','0.438'], tr('Higher is better. AUC measures how well the scores rank upward moves above the others.', '越高越好。AUC 衡量模型把上涨样本排在其他样本前面的能力。')]
    };
    const [scores, note] = choices[metric];
    selected('metric', metric);
    all('#scores dd').forEach((cell, i) => { cell.textContent = scores[i]; });
    $('#score-note').textContent = note;
  }
  all('[data-metric]').forEach(btn => btn.addEventListener('click', () => {
    metric = btn.dataset.metric;
    renderMetric();
  }));

  // No authentication, storage or network requests. All project data is fictional.
  function renderDemo() {
    const state = approved ? tr('Approved', '已通过') : tr('In review','评审中');
    all('.demo-phase').forEach(node => { node.textContent = state; });
    $('.demo-task').textContent = revised ? tr('Compare weekday errors.', '比较工作日误差。') : tr('Check peak-hour errors.', '检查高峰时段误差。');
    $('[data-demo=advance]').textContent = approved ? tr('Reopen review','重新评审') : tr('Approve project','通过评审');
    $('[data-demo=note]').textContent = revised ? tr('Restore research focus','还原研究组关注点') : tr('Edit research focus','更改研究组关注点');
    $('.demo-status').textContent = {
      start: tr('Try changing the project status or one team’s focus.', '试试修改项目状态，或一个组的关注点。'),
      advance: tr('Both groups now see “' + state + '”. Each kept its own next step.', '两组状态都已改为“' + state + '”，各组的行动项保持原样。'),
      note: tr('Only Research changed. Product still plans to review staffing.', '只有研究组的关注点发生变化，产品组仍然要核对排班。'),
      reset: tr('Both cards are back to the starting point.', '两张卡已还原。')
    }[notice];
  }
  all('[data-demo]').forEach(btn => btn.addEventListener('click', () => {
    notice = btn.dataset.demo;
    if (notice === 'advance') approved = !approved;
    if (notice === 'note') revised = !revised;
    if (notice === 'reset') approved = revised = false;
    renderDemo();
  }));

  // Public bibliography only. Filter locally and create text nodes for paper titles.
  const area = $('#area'), topic = $('#topic'), query = $('#query');
  let pageNumber = 0;
  const pageSize = 4;
  function renderPapers(reset = true) {
    if (reset) pageNumber = 0;
    const term = query.value.trim().toLowerCase();
    const matches = paperSnapshot.records.filter(([section,title]) =>
      (area.value === '' || Math.floor(section / 3) === Number(area.value)) &&
      (topic.value === '' || section === Number(topic.value)) &&
      title.toLowerCase().includes(term));
    const size = matches.length;
    const pages = Math.ceil(size / pageSize);
    $('#found').textContent = size + tr(size === 1 ? ' paper' : ' papers', ' 篇论文');
    const items = $('#papers');
    items.replaceChildren();
    for (const [section,title,url] of matches.slice(pageNumber * pageSize, (pageNumber + 1) * pageSize)) {
      const link = document.createElement('a');
      link.href = url;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      const label = document.createElement('span');
      label.textContent = title;
      label.lang = 'en';
      const subject = document.createElement('small');
      subject.textContent = tr(...paperSnapshot.subgroups[section]);
      subject.lang = document.documentElement.lang;
      label.append(subject);
      link.append(label, $('.github .i-arrow-up-right').cloneNode(true));
      items.appendChild(link);
    }
    if (!size) items.textContent = tr('Try a shorter title or clear the filters.', '换个关键词，或重置筛选。');
    $('.pagination').hidden = pages <= 1;
    $('#prev-page').disabled = pageNumber === 0;
    $('#next-page').disabled = pageNumber + 1 >= pages;
    $('#position').textContent = (pageNumber + 1) + ' / ' + pages;
  }
  function fillTopics(id = '') {
    topic.replaceChildren(new Option(tr('All topics','全部方向'), ''));
    paperSnapshot.subgroups.forEach((names, i) => {
      if (area.value === '' || Math.floor(i/3) === Number(area.value)) topic.add(new Option(tr(...names), String(i)));
    });
    topic.value = id;
    renderPapers();
  }
  function initPapers() {
    const currentArea = area.value, currentTopic = topic.value;
    query.placeholder = tr('Search titles','搜索论文题名');
    area.replaceChildren(new Option(tr('All areas','全部领域'), ''));
    paperSnapshot.groups.forEach((names,i) => {
      const count = paperSnapshot.records.filter(row => Math.floor(row[0]/3) === i).length;
      area.add(new Option(tr(...names) + ' (' + count + ')',String(i)));
    });
    area.value = currentArea;
    fillTopics(currentTopic);
  }
  area.addEventListener('change', () => fillTopics());
  topic.addEventListener('change', () => renderPapers());
  query.addEventListener('input', () => renderPapers());
  $('#clear-search').addEventListener('click', () => {
    query.value = area.value = '';
    fillTopics();
  });
  const showResults = () => {
    const top = $('.index-preview').getBoundingClientRect().top - dialog.getBoundingClientRect().top;
    dialog.scrollTop += top - $('.reader-top').offsetHeight - 14;
  };
  $('#efficiency').addEventListener('click', () => {
    query.value = '';
    area.value = '4';
    fillTopics('14');
    topic.focus({preventScroll:true});
    showResults();
  });
  for(const direction of [-1,1]) {
    $(direction < 0 ? '#prev-page' : '#next-page').addEventListener('click', () => {
      pageNumber += direction;
      renderPapers(false);
      showResults();
    });
  }

  function updateTitle() {
    const name = tr('Shirly Jia | Technical Product Manager','Shirly Jia | AI 技术产品经理');
    if (activeCase >= 0) {
      const title = $('h3', projects[activeCase]).textContent;
      $('#case-title').textContent = title;
      document.title = title + ' | Shirly Jia';
    } else document.title = name;
  }

  // A project is a fragment, so shared links work directly on static hosting.
  function syncRoute() {
    if (zh !== languageFromURL()) showLanguage(languageFromURL());
    const index = cases.findIndex(el => el.dataset.case === location.hash.slice(1));
    activeCase = index;
    updateTitle();
    if (index < 0) {
      if (dialog.open) dialog.close();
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
