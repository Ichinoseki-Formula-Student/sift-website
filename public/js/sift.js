{
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const en=document.documentElement.lang==='en';
// 言語を切り替えても同じ場所(#...)を開く
const lang=$('.lang');lang.addEventListener('click',()=>{lang.hash=location.hash});
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
const hd=$('.hd'),mb=$('.mb');
const solid=()=>hd.classList.toggle('on',scrollY>40);solid();addEventListener('scroll',solid,{passive:true});
const menu=o=>{hd.classList.toggle('open',o);mb.setAttribute('aria-expanded',o);mb.setAttribute('aria-label',o?(en?'Close menu':'メニューを閉じる'):(en?'Open menu':'メニューを開く'));document.body.style.overflow=o?'hidden':''};
mb.addEventListener('click',()=>menu(!hd.classList.contains('open')));
addEventListener('keydown',e=>{if(e.key==='Escape')menu(false)});
matchMedia('(min-width:961px)').addEventListener('change',()=>menu(false));

// スクロールで表示
const seen=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('go');e.target.classList.remove('wait');seen.unobserve(e.target)}}),{threshold:.12});
$$('.rv').forEach(e=>seen.observe(e));
$$('.tower a').forEach(e=>{e.classList.add('wait');seen.observe(e)});

// マシン切り替え
const data=$('#cars');
if(data){
  const cars=JSON.parse(data.textContent),tabs=$$('.tabs button'),slab=$('.stage .slab');let run=0;
  const count=(el,txt)=>{const m=txt.match(/^([\d.]+)(.*)$/);if(!m||calm){el.textContent=txt;return}
    const id=run,to=+m[1],dp=(m[1].split('.')[1]||'').length,t0=performance.now();
    const f=t=>{if(id!==run)return;const k=Math.min(1,(t-t0)/650),v=to*(1-(1-k)**3);el.textContent=v.toFixed(dp)+m[2];if(k<1)requestAnimationFrame(f);else el.textContent=txt};requestAnimationFrame(f)};
  const show=(i,focus)=>{run++;const c=cars[i];
    tabs.forEach((b,n)=>{b.setAttribute('aria-selected',n===i);b.tabIndex=n===i?0:-1});
    if(focus)tabs[i].focus();
    const im=new Image();im.src=c.img;im.alt=en?'Photo of '+c.code:c.code+'の写真';im.className='in';slab.append(im);
    while(slab.children.length>2)slab.firstElementChild.remove();
    $('.stage .code').innerHTML=c.code.replace(/\d+/,'<b>$&</b>');$('.stage .con').textContent=c.con;$('.stage .btn').href=c.url;
    $$('.stage dd').forEach((d,n)=>count(d,c.spec[n]))};
  tabs.forEach((b,i)=>{b.addEventListener('click',()=>show(i));b.addEventListener('keydown',e=>{const d={ArrowRight:1,ArrowLeft:-1}[e.key];if(d){e.preventDefault();show((i+d+cars.length)%cars.length,true)}})});
}
// コース図の動き
if(calm)$$('.ev svg').forEach(s=>s.pauseAnimations());
}
