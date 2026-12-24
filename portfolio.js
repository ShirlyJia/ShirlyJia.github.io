(() => {
  'use strict';
  const $=(s,node=document)=>node.querySelector(s),all=(s,node=document)=>[...node.querySelectorAll(s)];
  const section=document.body.dataset.section, heading=document.title;
  const language=()=>new URLSearchParams(location.search).get('lang')==='zh';
  let zh=language(), cutoff=.63;
  const tr=(e,c)=>zh?c:e;
  const selected=(key,value)=>all('[data-'+key+']').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset[key]===value)));
  const strings=all('[data-zh]').map(el=>[el,el.textContent]);
  const labels=all('[data-zh-label]').map(el=>[el,el.getAttribute('aria-label')]);
  const internal=all('a[href]').map(a=>[a,a.getAttribute('href')]).filter(([,href])=>/^[a-z]+\.html/.test(href));
  const nav=$('#nav'),menu=$('.menu');
  function toggle(open){
    nav.classList.toggle('expanded',open);
    menu.setAttribute('aria-expanded',String(open));
  }
  menu.addEventListener('click',e=>{
    const open=!nav.classList.contains('expanded');
    toggle(open);
    if(open&&e.detail===0)$('a',nav).focus();
  });
  document.addEventListener('click',e=>{if(!e.target.closest('.menu'))toggle(false)});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&nav.classList.contains('expanded')){toggle(false);menu.focus()}});
  document.addEventListener('focusin',e=>{if(!e.target.closest('.mast'))toggle(false)});
  matchMedia('(max-width:760px)').addEventListener('change',()=>toggle(false));
  const qs=()=>zh?'?lang=zh':'';
  function translate(){
    zh=language();
    document.documentElement.lang=tr('en','zh-CN');
    document.title=tr(heading,document.body.dataset.cnTitle);
    for(const [el,en] of strings)el.textContent=tr(en,el.dataset.zh);
    for(const [el,en] of labels)el.setAttribute('aria-label',tr(en,el.dataset.zhLabel));
    for(const [a,href] of internal)a.setAttribute('href',href.replace('.html','.html'+qs()));
    selected('lang',zh?'zh':'en');
    if($('.score-list'))renderCutoff();
    const phone=$('.contact-phone');
    if(phone)phone.href=tr(phone.dataset.enTel,phone.dataset.zhTel);
    if($('.copy-wechat.done'))$('.copy-result').textContent=tr('Copied','已复制');
  }
  function replace(addr){try{history.replaceState(null,'',addr)}catch{location.replace(addr)}}
  all('[data-lang]').forEach(btn=>btn.addEventListener('click',()=>{
    const u=new URL(location.href);
    if(btn.dataset.lang==='zh')u.searchParams.set('lang','zh');else u.searchParams.delete('lang');
    const focus=all('.entry,.step,#contact,#interests,.chapterhead,.directory article,.beyond').filter(el=>el.getBoundingClientRect().top<innerHeight*.55&&el.getBoundingClientRect().bottom>72).pop();
    const top=focus?.getBoundingClientRect().top;
    replace(u);translate();
    if(focus)requestAnimationFrame(()=>scrollBy({top:focus.getBoundingClientRect().top-top,behavior:'instant'}));
  }));
  const redirects={limix:'limix',platform:'limix',threshold:'limix#threshold',research:'workbench',workbench:'workbench',memory:'workbench#memory',evaluation:'evaluation',replay:'evaluation#replay',lens:'evaluation',regression:'evaluation#regression',order:'evaluation#order',semantics:'evaluation#semantics',ensemble:'evaluation#ensemble',library:'evaluation#library',profile:'about',interests:'about#interests',contact:'about#contact'};
  function navigate(){
    const id=location.hash.slice(1);
    if(section==='index'&&Object.hasOwn(redirects,id)){
      const [page,hash]=redirects[id].split('#');
      location.replace(page+'.html'+qs()+(hash?'#'+hash:''));return;
    }
    if(section==='about'){
      all('#nav a[href^="about.html"]').forEach(a=>{
        if((a.hash==='#contact')===(id==='contact'))a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')
      });
    }
    const el=document.getElementById(id);
    if(!el)return;
    for(let n=el;n;n=n.parentElement)if(n.matches('details'))n.open=true;
    if(el.closest('.entry')||el.matches('#library,#contact,#interests')){
      requestAnimationFrame(()=>el.scrollIntoView({block:'start',behavior:'instant'}));
    }
  }
  addEventListener('hashchange',navigate);
  for(const d of all('.entry')){
    const summary=$('summary',d);
    summary.addEventListener('click',()=>{
      const u=new URL(location.href);
      if(!d.open)u.hash=d.id;
      else if(d.contains(document.getElementById(u.hash.slice(1))))u.hash='';
      replace(u);
    });
    const share=$('.share',d);
    share.addEventListener('click',async()=>{
      const address=$('[rel=canonical]').href+qs()+'#'+d.id;
      try{await navigator.clipboard.writeText(address);share.nextElementSibling.textContent=tr('Copied','已复制');setTimeout(()=>share.nextElementSibling.textContent='',1900)}catch{prompt(tr('Copy this link','复制链接'),address)}
    });
  }
  all('a[href^="#"]').forEach(a=>a.addEventListener('click',()=>{if(location.hash===a.hash)navigate()}));
  function mast(){ $('.mast').classList.toggle('scrolled',scrollY>12) }
  addEventListener('scroll',mast,{passive:true});mast();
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

  all('[data-tabs]').forEach(group => {
    all('[data-pick]', group).forEach(button => button.addEventListener('click', () => {
      all('[data-pick]', group).forEach(b => b.setAttribute('aria-pressed',String(b === button)));
      all('[data-panel]', group).forEach(p => { p.hidden = p.dataset.panel !== button.dataset.pick; });
    }));
  });


  translate();navigate();
})();
