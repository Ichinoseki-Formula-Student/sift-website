// サイト生成: npm run build → dist/ に書き出します。内容は content/ のデータから読み込みます
const fs=require('fs'),path=require('path');const {load,copyPublic}=require('./load.js');
const root=path.join(__dirname,'..'),out=path.join(root,'dist'),pub=path.join(root,'public');
fs.rmSync(out,{recursive:true,force:true});fs.mkdirSync(out,{recursive:true});
const esc=s=>String(s??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const {settings,sponsors,news,machines,results,past,warn}=load(root);
const MAIL=settings.email,Y=settings.current_year;
const V='?v='+require('crypto').createHash('md5').update(fs.readFileSync(pub+'/css/sift.css')).update(fs.readFileSync(pub+'/js/sift.js')).digest('hex').slice(0,8);
const nav=[['about.html','SIFTとは'],['machine.html','マシン'],['result.html','大会結果'],['overview.html','学生フォーミュラ'],['news.html','ニュース'],['sponsor.html','スポンサー'],['contact.html','お問い合わせ']];
const i18n=require('./i18n.js'),EN=JSON.parse(fs.readFileSync(path.join(__dirname,'en.json'),'utf8')),miss=new Set();
const SITE=(process.env.SITE_URL||'http://sift-all-iwate.jp').replace(/\/$/,'')+'/',NOINDEX=process.env.NOINDEX==='1';
// 日本語と英語を並べて持つ文章。T=文字 / H=HTML。英語が空なら日本語を出す
const tk=[];const T=(ja,en)=>{tk.push([esc(ja),esc(en||ja)]);return '[[T'+(tk.length-1)+']]'},HT=(ja,en)=>{tk.push([ja,en||ja]);return '[[T'+(tk.length-1)+']]'};
const uh=s=>s.replace(/&quot;/g,'"').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&amp;/g,'&');
const fill=(h,k)=>h.replace(/<script type="application\/json"[\s\S]*?<\/script>/g,s=>s.replace(/\[\[T(\d+)\]\]/g,(m,i)=>JSON.stringify(uh(tk[i][k])).slice(1,-1).replace(/</g,'\\u003c'))).replace(/\[\[T(\d+)\]\]/g,(m,i)=>tk[i][k]);
const ps=s=>String(s||'').split(/\n\s*\n/).map(p=>p.trim()).filter(Boolean),par=s=>ps(s).map(p=>'<p>'+esc(p).replace(/\n/g,'<br>')+'</p>').join('');
for(const n of news){n.t=T(n.title,n.title_en);n.ex=T(n.exJa,n.exEn);n.body=HT(n.ja,n.en)}
const rows=l=>(l||[]).filter(r=>r&&r.label).map(r=>[String(r.label),String(r.value??'')]);
const cars=machines.map(c=>({code:c.code,y:c.year,con:c.concept||'',conEn:c.concept_en||c.concept||'',img:c.image,cad:c.cad,spec:[c.weight,c.power,c.wheelbase,c.battery].map(v=>v||'—'),lead:HT(par(c.description),par(c.description_en)),lead1:T(ps(c.description)[0]||'',ps(c.description_en)[0]),pl:c.leader,t:rows(c.specs),ft:T(c.feature_title||'特徴',c.feature_title_en||'Features'),ftx:c.feature_text?T(c.feature_text,c.feature_text_en):'',cover:c.crop_photos,pics:c.photos.map(p=>[p.image,T(p.caption||'',p.caption_en)]),yt:/^[\w-]{6,20}$/.test(c.youtube||'')?c.youtube:''}));
const res=results.map(r=>({y:r.year,p:r.position&&r.teams?[r.position,r.teams]:null,win:r.win,n:T(r.summary||r.headline,r.summary_en||r.headline_en),h:T(r.headline,r.headline_en),img:r.image,tx:r.text?T(r.text,r.text_en):'',t:rows(r.scores).map(x=>x.map(esc)),aw:(r.awards||[]).some(a=>a&&a.name)?r.awards.filter(a=>a&&a.name).map(a=>T(a.name,a.name_en)):null}));
// 英語版(標準)を dist/ に、日本語版を dist/ja/ に書き出す。dist/en/ は以前のURLからの転送用
for(const d of ['ja','en'])fs.mkdirSync(path.join(out,d),{recursive:true});
const page=(file,title,desc,body,cur=file)=>{const ja=html(file,title,desc,body,cur);
 fs.writeFileSync(path.join(out,file),fill(i18n(ja,EN,miss),1).replace('<html lang="ja">','<html lang="en">'));
 fs.writeFileSync(path.join(out,'ja',file),fill(ja,0).replace(/((?:src|href|srcset)=")(assets|css|js|media)\//g,'$1../$2/').replace(/("img":")(assets|media)\//g,'$1../$2/')
  .replace(/<a class="lang"[^>]*>[^<]*<\/a>/,'<a class="lang" href="../'+file+'" hreflang="en" lang="en">English</a>'));
 const to='../'+(file==='index.html'?'':file);
 fs.writeFileSync(path.join(out,'en',file),'<!doctype html><html lang="en"><meta charset="utf-8"><title>SIFT</title><link rel="canonical" href="'+SITE+(file==='index.html'?'':file)+'"><script>location.replace("'+to+'"+location.hash)</script><meta http-equiv="refresh" content="0;url='+to+'"><p><a href="'+to+'">This page has moved.</a></p></html>\n')};
const html=(file,title,desc,body,cur)=>`<!doctype html>
<html lang="ja">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title?esc(title)+'｜SIFT 岩手連合学生フォーミュラチーム':'SIFT｜岩手連合学生フォーミュラチーム'}</title>
<meta name="description" content="${esc(desc)}">
<meta property="og:title" content="${esc(title||'SIFT 岩手連合学生フォーミュラチーム')}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:image" content="${SITE}assets/ogp.jpg">${NOINDEX?'\n<meta name="robots" content="noindex">':''}
<meta property="og:type" content="website">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#030d24">
<link rel="alternate" hreflang="ja" href="${SITE}ja/${file==='index.html'?'':file}">
<link rel="alternate" hreflang="en" href="${SITE}${file==='index.html'?'':file}">
<link rel="alternate" hreflang="x-default" href="${SITE}${file==='index.html'?'':file}">
<link rel="icon" href="assets/icon.png">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Saira:ital,wdth,wght@1,75,600..800&family=Zen+Kaku+Gothic+New:wght@500;700;900&display=swap">
<link rel="stylesheet" href="css/sift.css${V}">
<script>document.documentElement.classList.add('js')</script>
</head>
<body>
<a class="skip" href="#main">本文へ移動</a>
<header class="hd${file==='index.html'?' sub':''}"><div class="wrap">
<a class="logo" href="index.html"><img src="assets/mark.png" width="440" height="${markH}" alt="SIFT トップページ"></a>
<a class="lang" href="ja/${file}" hreflang="ja" lang="ja">日本語</a>
<button class="mb" type="button" aria-label="メニューを開く" aria-expanded="false" aria-controls="nav"><i></i><i></i><i></i></button>
<nav class="nav" id="nav">${nav.map(([h,t])=>`<a href="${h}"${h===cur?' aria-current="page"':''}>${t}</a>`).join('')}</nav>
</div></header>
<main id="main">
${body}
</main>
${/^(index|sponsor)/.test(file)?'':strip26()}<footer class="ft"><div class="wrap">
<div><img src="assets/mark.png" width="440" height="${markH}" alt=""><p>岩手連合学生フォーミュラチーム<br>Students of Iwate Formula Team</p><p><a href="mailto:${MAIL}">${MAIL}</a></p></div>
<ul>${[...nav,['link.html','リンク'],['https://x.com/sift4210','X（旧Twitter）'],['https://www.youtube.com/channel/UCNjaiV8UIDB_y-Sf5Qo6Qdg','YouTube']].map(([h,t])=>`<li><a href="${h}">${t}</a></li>`).join('')}</ul>
</div></footer>
<script src="js/sift.js${V}"></script>
</body>
</html>
`;
const png=fs.readFileSync(path.join(pub,'assets/mark.png'));const markH=Math.round(440*png.readUInt32BE(20)/png.readUInt32BE(16));
const ph=(t,p,img,alt='')=>`<section class="ph">${img?`<img class="side" src="${img}" alt="${alt}">`:''}<div class="wrap"><h1>${t}</h1>${p?`<p>${p}</p>`:''}</div></section>`;
// ---------- スポンサーのロゴ ----------
const spUrl=s=>'sponsor_'+s.id+'.html',by=y=>sponsors.filter(s=>s.years.includes(y));
const nm=s=>T(s.name,s.name_en);
const tile=s=>'<li><a href="'+spUrl(s)+'">'+(s.logo?'<img loading="lazy" src="'+s.logo+'" alt="'+nm(s)+'">':'<b>'+nm(s)+'</b>')+'</a></li>';
const tiles=(l,c='')=>'<ul class="sp '+c+'">'+l.map(tile).join('')+'</ul>';
const spTitle=y=>T(y+'年度スポンサーの皆様','Our '+y+' sponsors');
const strip26=()=>`<section class="strip"><div class="wrap"><h2>${spTitle(Y)}</h2>${tiles(by(Y),'mini')}</div></section>\n`;
// ---------- マシン ----------
const cd=c=>c.replace(/\d+/,'<b>$&</b>'),url=c=>`machine_${c.y}.html`,SL=['重量','最大出力','ホイールベース','バッテリー'];
const dl=c=>`<dl class="spec">${SL.map((l,i)=>`<div><dt>${l}</dt><dd>${c.spec[i]}</dd></div>`).join('')}</dl>`;
cars.forEach((c,i)=>{const nx=cars[i-1],pv=cars[i+1];page(url(c),`${esc(c.code)}（${c.y}年度マシン）`,T(`${c.y}年度マシン ${c.code}。コンセプト「${c.con}」。諸元と特徴を紹介します。`,`${c.code}, SIFT’s ${c.y} car. Concept: “${c.conEn}”. Specifications and key features.`),`
<section class="ph${c.cad?' lite':''}"><img class="side" src="${c.img}" alt="${c.code}の写真"><div class="wrap"><h1 class="code">${cd(c.code)}</h1><p>${T(`${c.y}年度マシン「${c.con}」`,`${c.y}: “${c.conEn}”`)}</p></div></section>
<section class="sec"><div class="wrap">
<div class="two"><h2>マシンコンセプト</h2><div>${c.lead}${c.pl?`<p>プロジェクトリーダー：一関工業高等専門学校 ${c.pl}</p>`:''}</div></div>
<div class="two"><h2>マシンスペック</h2><table class="tb"><tbody>${c.t.map(([k,v])=>`<tr><th scope="row">${esc(k.replace(/ｘ/g,'×'))}</th><td>${esc(v).replace(/\n/g,'<br>')}</td></tr>`).join('')}</tbody></table></div>
</div></section>
<section class="sec tint"><div class="wrap"><h2>${c.ft}</h2>${c.ftx?`<p style="margin-top:14px">${c.ftx}</p>`:''}<div class="pics${c.cover?' c':''}">${c.pics.map(([s,a])=>`<figure><img loading="lazy" src="${s}" alt="${a}"><figcaption>${a}</figcaption></figure>`).join('')}</div>
${c.yt?`<iframe class="vid" loading="lazy" src="https://www.youtube.com/embed/${c.yt}" title="TVD機能概略とSIFT応援動画" allowfullscreen></iframe><p>TVD機能概略とSIFT応援動画（協力：北上コンピュータ・アカデミー）</p>`:''}
<div class="pn btns">${pv?`<a class="btn w" href="${url(pv)}">${pv.code}を見る</a>`:'<span></span>'}${nx?`<a class="btn w" href="${url(nx)}">${nx.code}を見る</a>`:''}</div></div></section>`,'machine.html')});
page('machine.html','マシン','IF-15からIF-25まで、SIFTが製作してきたEVフォーミュラカーを紹介します。',ph('マシン','2015年のIF-15から最新のIF-25まで、すべて電気自動車です。','assets/push.jpg','IF-25とチームメンバー')+`
<section class="sec"><div class="wrap"><ul class="cars">${cars.map(c=>`<li class="rv"><a class="slab" href="${url(c)}" tabindex="-1" aria-hidden="true"><img loading="lazy" src="${c.img}" alt=""></a><div><p class="en code">${cd(c.code)}</p><h2 style="font-size:clamp(22px,2.4vw,32px)">${T(`${c.y}年度「${c.con}」`,`${c.y}: “${c.conEn}”`)}</h2><p>${c.lead1}</p><div class="btns"><a class="btn w" href="${url(c)}">${c.code}の諸元</a></div></div></li>`).join('')}</ul></div></section>
<section class="sec mc" style="padding-bottom:clamp(110px,13vw,190px)"><div class="wrap"><h2>次は、IF-27。</h2><p style="max-width:36em;margin-top:18px">コンセプトは「車両の運動性能向上とNO TROUBLE！」。走る・曲がる・止まるの最低限を実現したIF-25を土台に、2027年度大会での全種目完走を目指して開発を進めています。</p></div></section>`);

// ---------- 大会結果（2027年度大会参戦企画書の実績表に準拠） ----------
const tower=res.map(r=>`<a class="${r.win?'win':''}" href="result.html#y${r.y}"><span class="num y">${r.y}</span><span class="num p">${r.p?`${r.p[0]}<small> / ${r.p[1]}</small>`:'<small>—</small>'}</span><span class="bar" aria-hidden="true"><i style="--w:${r.p?Math.round((r.p[1]-r.p[0]+1)/r.p[1]*100):0}%"></i></span><span class="n">${r.n}</span></a>`).join('');
page('result.html','大会結果','学生フォーミュラ日本大会におけるSIFTの年度別の成績と受賞歴。2016年度EVクラス優勝。',ph('大会結果','初参戦の2015年から、すべてEVクラスで戦ってきました。','assets/tilt.jpg','チルト試験を受けるIF-25')+`<section><div class="wrap">${res.map(r=>`<article class="yr${r.win?' win':''}" id="y${r.y}"><div><p class="num big">${r.y}</p><h2>${r.h}</h2>${r.tx?`<p>${r.tx}</p>`:''}${r.aw?`<div class="aw">受賞<ul>${r.aw.map(a=>`<li>${a}</li>`).join('')}</ul></div>`:''}</div><div>${r.img?`<img loading="lazy" src="${r.img}" alt="${r.y}年度のチーム">`:''}<table class="tb"><tbody>${r.t.map(([k,v])=>`<tr><th scope="row">${k}</th><td>${v}</td></tr>`).join('')}</tbody></table></div></article>`).join('')}</div></section>`);

// ---------- ニュース ----------
const logs=JSON.parse(fs.readFileSync(path.join(__dirname,'logs.json'),'utf8'));
const card=n=>`<article class="rv">${n.img?`<img loading="lazy" src="${n.img}.s.webp" alt="">`:'<div class="ni"><img src="assets/mark.png" alt=""></div>'}<time>${esc(n.d)}</time><h3><a href="${n.url}">${n.t}</a></h3><p>${n.ex}</p></article>`;
for(const n of news)page(n.url,n.t,n.ex,`<section class="ph nh${n.img?'':' plain'}">${n.img?`<img class="side" src="${n.img}" alt="">`:''}<div class="wrap"><time>${esc(n.d)}</time><h1>${n.t}</h1></div></section>
<section class="nbody"><div class="wrap"><div class="md">${n.body}</div><div class="btns"><a class="btn w" href="news.html">ニュース一覧へ</a></div></div></section>`,'news.html');
page('news.html','ニュース','SIFTの活動報告。大会、試走会、展示、報告会などの記録です。',ph('ニュース','大会、試走、展示、報告会。日々の活動の記録です。','assets/sky.jpg','大会会場でのチーム集合写真')+`<section class="sec"><div class="wrap"><div class="news" style="margin-top:0">${news.map(card).join('')}</div>${logs.length?`<h2 style="margin-top:100px;font-size:28px">これまでのお知らせ</h2><ul class="logs">${logs.map(l=>`<li>${esc(l)}</li>`).join('')}</ul>`:''}</div></section>`);

// ---------- スポンサー(データは sponsors.js) ----------
const pastHtml=past.map(g=>`<details class="past"><summary>${T(g.title,g.title_en)}</summary><div class="plist">${g.sponsors.map(c=>`<div>${c.logo?`<img loading="lazy" src="${c.logo}" alt="">`:''}<h3>${c.url?`<a href="${esc(c.url)}" target="_blank" rel="noopener">${nm(c)}</a>`:nm(c)}</h3><p>${T(c.text,c.text_en)}</p></div>`).join('')}</div></details>`).join('');
// ロゴ一覧に大きく出すのは今年度と前年度。それより前(2025年度以降)は「歴代」に入る
const names=y=>{const l=settings.name_only_sponsors.filter(n=>n.year===y);return l.length?'<ul class="names">'+l.map(n=>'<li>'+nm(n)+'</li>').join('')+'</ul>':''};
const older=[...new Set(sponsors.flatMap(s=>s.years))].filter(y=>y<Y-1).sort((a,b)=>b-a).map(y=>'<details class="past"><summary>'+T(y+'年度スポンサー様',y+' sponsors')+'</summary>'+tiles(by(y))+names(y)+'<br></details>').join('');
page('sponsor.html','スポンサー','SIFTの活動を支えてくださっている企業・団体の皆様をご紹介します。',ph('スポンサー','私たちのマシンは、地域と企業の皆様の技術とご支援でできています。ロゴを押すと、ご支援の内容をご覧いただけます。','assets/rain.jpg','スポンサーのロゴが入ったIF-25のノーズ')+`
<section class="sec"><div class="wrap"><h2>${spTitle(Y)}</h2>${tiles(by(Y))}${names(Y)}</div></section>
${by(Y-1).length?`<section class="sec tint"><div class="wrap"><h2>${spTitle(Y-1)}</h2>${tiles(by(Y-1))}${names(Y-1)}</div></section>`:''}
<section class="sec"><div class="wrap"><h2>ご支援の形</h2><div class="cards"><div><h3>技術支援</h3><p>学生だけでは難しい加工や、ソフトウェア環境などのご支援です。</p></div><div><h3>金銭支援</h3><p>プロジェクトの完遂に必要な活動資金のご支援です。</p></div><div><h3>部品支援</h3><p>車両の完成に必要な部品、材料、工具、装備などのご支援です。</p></div></div><p style="margin-top:32px;max-width:44em">ご支援の内容に応じて、マシンに企業ロゴのステッカーを掲載します。詳しい資料をお送りしますので、お気軽にご連絡ください。</p><div class="btns"><a class="btn" href="contact.html">支援について問い合わせる</a></div></div></section>
<section class="sec tint"><div class="wrap"><h2 style="margin-bottom:36px">歴代スポンサーの皆様</h2>${older}${pastHtml}</div></section>`);

// ---------- スポンサー各社のページ ----------
for(const s of sponsors){
 const ys=[...s.years].sort(),now=s.years.includes(Y),e=s.name_en||s.name;
 const lab=T(ys.map(y=>y+'年度').join('・')+'スポンサー',ys.join(', ').replace(/, (\d+)$/,' and $1')+' sponsor');
 const lead=T(ys.map(y=>y+'年度').join('、')+'のスポンサーとして、SIFTの活動をご支援いただ'+(now?'いています。':'きました。'),(now?'Supporting':'Supported')+' SIFT as a '+ys.join(', ').replace(/, (\d+)$/,' and $1')+' sponsor.');
 const desc=T(s.name+'様からSIFTへのご支援の内容をご紹介します。','How '+e+' supports SIFT.');
 // 支援の写真は見出しの背景に大きく出す
 const hero=s.photo,cap=s.photo_caption?T(s.photo_caption,s.photo_caption_en):'',yr=p=>T(p.year,p.year.replace(/年度/g,'').replace(/[・、]/g,', ').replace('〜','–'));
 page(spUrl(s),nm(s),desc,`
<section class="ph sd${hero?'':' plain'}">${hero?`<img class="side" src="${hero}" alt="${cap}">`:''}<div class="wrap"><p class="lab">${lab}</p><h1>${nm(s)}</h1></div>${hero&&cap?`<p class="cap">${cap}</p>`:''}</section>
<section class="sbody"><div class="wrap">${s.logo?`<div class="slogo"><img src="${s.logo}" alt="${nm(s)}"></div>`:'<div></div>'}
<div class="stext"><p class="lead">${lead}</p>
${s.support.length?`<h2>ご支援の内容</h2>${s.support.map(p=>`<article><h3>${yr(p)}</h3><p>${T(p.text,p.text_en)}</p></article>`).join('')}`:''}
<div class="btns">${s.url?`<a class="btn" href="${esc(s.url)}" target="_blank" rel="noopener">公式サイトを見る</a>`:''}<a class="btn w" href="sponsor.html">スポンサー一覧へ</a></div></div></div></section>
${strip26()}`,'sponsor.html')}

// ---------- トップ ----------
const c0=cars[0];
page('index.html','','一関高専を拠点に、EVのフォーミュラカーを設計・製作する学生チームSIFTの公式サイト。2016年度学生フォーミュラ日本大会EVクラス優勝。',`
<section class="top start"><div class="bento lead">
<div class="tile big"><div class="pic"><picture><source media="(max-width:760px)" srcset="assets/hero-m.jpg"><img src="assets/hero.jpg" width="2200" height="1471" fetchpriority="high" alt="パイロンの間を走行するIF-25"></picture></div><div class="lights" aria-hidden="true"><i style="--n:0"></i><i style="--n:1"></i><i style="--n:2"></i><i style="--n:3"></i><i style="--n:4"></i></div><div class="tx"><h1><span style="--n:0">岩手の技術力を、</span><span style="--n:1">全国へ。</span></h1><p>SIFTは、一関高専を拠点にEVのフォーミュラカーを設計・製作し、学生フォーミュラ日本大会に挑むチームです。</p><a class="btn" href="about.html">SIFTについて</a></div></div>
<a class="tile wide" href="${url(c0)}"><img src="assets/push.jpg" alt=""><div><h2>${T(`最新マシン、${c0.code}`,`Our latest car, ${c0.code}`)}</h2><p>2年かけて製作し、7年ぶりの全車検合格。</p></div></a>
<a class="tile" href="#next"><img src="assets/sunset.jpg" alt=""><div><h2>次の目標は、全種目完走</h2><p>2027年度大会へ</p></div></a>
<a class="tile" href="sponsor.html"><img src="assets/crimp.jpg" alt=""><div><h2>支援する</h2><p>技術、部品、資金でマシンを支える</p></div></a>
</div></section>
<section class="sec"><div class="wrap"><div class="feat rv"><img loading="lazy" src="assets/team25.jpg" alt="2025年大会でIF-25を囲むチームメンバー"><div><h2>残り20分。<br>7年ぶりの全車検合格。</h2><p>2025年9月、2年かけて製作したIF-25で学生フォーミュラ日本大会に参戦。車検では多くのトラブルに見舞われましたが、1年生から5年生まで誰一人諦めず、出走終了の20分前に全車検に合格しました。</p><p>コースで順番を待ちながら、残り2台で時間切れ。あと数分の悔しさを、次のマシンに込めています。</p><a class="btn" href="result.html">大会結果を見る</a></div></div></div></section>
<section class="mc" id="machine"><div class="wrap"><div class="top"><h2>走るEVを、<br>自分たちの手で。</h2><a class="btn w" href="machine.html">マシン一覧</a></div>
<div class="tabs" role="tablist" aria-label="マシンを選ぶ">${cars.slice(0,7).map((c,i)=>`<button type="button" role="tab" aria-selected="${!i}" aria-controls="stage" tabindex="${i?-1:0}"><span>${c.code}</span></button>`).join('')}</div>
<div class="stage" id="stage" role="tabpanel"><div class="car"><p class="en code">${cd(c0.code)}</p><div class="slab"><img src="${c0.img}" alt="${c0.code}の写真"></div></div><div><p class="con">${T(c0.con,c0.conEn)}</p>${dl(c0)}<div class="btns"><a class="btn" href="${url(c0)}">詳しい諸元</a></div></div></div></div>
<script type="application/json" id="cars">${JSON.stringify(cars.slice(0,7).map(c=>({code:c.code,con:T(c.con,c.conEn),img:c.img,url:url(c),spec:c.spec})))}</script></section>
<section class="sec"><div class="wrap"><h2>EVクラスの戦績</h2><p style="margin-top:14px">参戦2年目の2016年にクラス優勝。数字はEVクラスの順位／参加チーム数です。</p><div class="tower">${tower}</div></div></section>
<section class="sec build"><div class="wrap"><h2>設計から溶接、基板まで。</h2><div class="bgrid">
${[['frame.jpg','機械設計と溶接','3D CADでフレームや足回り、バッテリーコンテナを設計し、強度を解析。溶接はスポンサー様の工場をお借りして行います。'],['pcb.jpg','電気設計','回路基板も自分たちで設計します。EVに必要なノイズ耐性を、シミュレーションで確かめます。'],['dr.jpg','デザインレビュー','設計した部品を全員の前で発表し、修正点を洗い出します。ルールの再確認の場でもあります。'],['night.jpg','組み立てと試走','設計と実物の差に向き合い、動くまで直す。IF-25は大会の1か月前にモーターが回りました。']].map(([i,t,p])=>`<figure class="rv"><div class="im"><img loading="lazy" src="assets/${i}" alt=""></div><figcaption><h3>${t}</h3>${p}</figcaption></figure>`).join('')}</div></div></section>
<section class="sec"><div class="wrap"><h2>ニュース</h2><div class="news">${news.slice(0,3).map(card).join('')}</div><div class="btns"><a class="btn w" href="news.html">すべてのニュース</a></div></div></section>
<section class="sec tint"><div class="wrap"><h2>${spTitle(Y)}</h2>${tiles(by(Y))}<div class="btns"><a class="btn w" href="sponsor.html">スポンサーについて</a></div></div></section>
<section class="sec call" id="next"><img class="bg" loading="lazy" src="assets/sunset.jpg" alt=""><div class="wrap"><h2>2027年、全種目完走へ。</h2><p>新マシンIF-27の開発を進めています。技術、部品、資金のご支援、そして一緒にマシンをつくる仲間を募集しています。</p><div class="btns"><a class="btn" href="contact.html">チームに連絡する</a><a class="btn w" href="about.html">SIFTについて</a></div></div></section>`);

// ---------- SIFTとは ----------
page('about.html','SIFTとは','岩手連合学生フォーミュラチームSIFTの成り立ち、目標、活動拠点を紹介します。',ph('SIFTとは','Students of Iwate Formula Team。自動車が大好きな学生がつくる、EVフォーミュラチームです。','assets/sky.jpg','大会会場でのチーム集合写真')+`
<section class="sec"><div class="wrap">
<div class="two rv"><h2>SIFTの成り立ち</h2><div><p>一関工業高等専門学校、岩手大学、岩手県立大学の3校では、地域イノベーションプロジェクトとして自動車関連の研究を行ってきました。その3校の自動車が大好きな学生が集まり、2014年にSIFTが生まれました。</p><p>2017年大会後に岩手県立大学が、2025年に岩手大学のメンバーがチームを離れ、現在は一関高専のメンバーで活動しています。</p></div></div>
<div class="two rv"><h2>合言葉は「岩手の技術力を全国へ！」</h2><div><p>チームは岩手県の企業の協力の元、活動しています。岩手県には優れた技術を持った企業がたくさんあります。その技術を車両に積極的に盛り込んでいきたいと考えています。</p><p>学生と企業の力を結集し、岩手の技術力で全国を驚かせるのがチームの目標です。</p></div></div>
<div class="two rv"><h2>2027年度大会に向けた目標</h2><div><h3>全種目完走</h3><p>2026年度大会は日程が期末試験と重なったため参加を見送り、2027年度大会での全種目完走を目指しています。</p><h3 style="margin-top:22px">空白の期間を作らない</h3><p>長期休み明けや試験明けも製作を止めず、活動を続けます。</p><h3 style="margin-top:22px">根拠のある車づくり</h3><p>「なぜこの設計なのか」を説明できるマシンをつくります。</p></div></div>
</div></section>
<section class="sec build"><div class="wrap"><h2>活動の様子</h2><div class="bgrid">${[['ground.jpg','着地','フレームに足回りがつき、初めてタイヤで立ったIF-25。'],['crimp.jpg','技術を学ぶ','スポンサー様による端子圧着講座。'],['hv.jpg','つくる','自作の基板を載せたバッテリーコンテナ。'],['push.jpg','大会へ','2025年大会でのIF-25とメンバー。']].map(([i,t,p])=>`<figure class="rv"><div class="im"><img loading="lazy" src="assets/${i}" alt=""></div><figcaption><h3>${t}</h3>${p}</figcaption></figure>`).join('')}</div></div></section>
<section class="sec"><div class="wrap two"><h2>活動拠点</h2><div><h3>一関工業高等専門学校</h3><p>岩手県一関市。学内の車庫でマシンを製作しています。</p><div class="btns"><a class="btn w" href="https://www.ichinoseki.ac.jp/" target="_blank" rel="noopener">一関高専のサイト</a><a class="btn" href="contact.html">見学・入部の相談</a></div></div></div></section>`);

// ---------- 学生フォーミュラ ----------
const dot=(d,s,r=9)=>`<circle class="dot" r="${r}"><animateMotion dur="${s}s" repeatCount="indefinite" path="${d}"/></circle>`;
const EV=[['アクセラレーション','75mの直線をスタンディングスタートから発進し、加速性能を評価します。2名のドライバーが2回ずつ、計4回タイムを競います。マシンの軽量さやパワーが要求されます。','M50 160H590',1.9,'ease'],
['スキッドパッド','8の字のコースを旋回し、旋回性能を評価します。2名のドライバーが直径15.25mの円を左右それぞれ走り、速かったタイムの平均で競います。','M320 160C320 90 270 62 220 62A98 98 0 1 0 220 258C270 258 320 230 320 160C320 90 370 62 420 62A98 98 0 1 1 420 258C370 258 320 230 320 160Z',5],
['オートクロス','直線、コーナー、スラローム、シケインなどがある約800mのコースで、扱いやすさとハンドリング性能を評価します。1周の速さを競います。','M50 250H180C250 250 230 150 290 150S330 230 380 230S410 90 470 90S520 170 590 60',4],
['エンデュランス','2名のドライバーで約22kmを半分ずつ走り、総合性能と耐久信頼性を審査します。例年、参加車両の半分程度しか完走できない厳しい審査です。','M110 80H300C370 80 330 160 400 150S470 60 540 90S590 250 500 255H330C270 255 290 190 230 190S180 260 110 250S50 90 110 80Z',6]];
const acc=l=>l.map(([t,p])=>`<div><h3>${t}</h3><p>${p}</p></div>`).join('');
const score=[['コスト',100,'s'],['プレゼン',75,'s'],['デザイン',150,'s'],['アクセラ<br>レーション',100],['スキッド<br>パッド',75],['オート<br>クロス',125],['エンデュランス',275],['効率',100]];
const comp=`<section class="sec"><div class="wrap"><h2>1000点を、8つの審査で競う</h2><div class="score">${score.map(([t,v,s])=>`<div class="${s||''}" style="--v:${v}"><span>${t}</span><span class="num">${v}</span></div>`).join('')}</div><p class="key">白は静的審査、青は動的審査。車検に合格し、安全が確認された車両だけがコースを走れます。</p></div></section>
<section class="sec build"><div class="wrap"><h2>動的審査</h2><div class="ev">${EV.map(([t,p,d,s])=>`<article><svg viewBox="0 0 640 320" role="img" aria-label="${t}のコースイメージ"><path class="rd" d="${d}"/><path class="ln" d="${d}"/>${dot(d,s)}</svg><h3>${t}</h3><p>${p}</p></article>`).join('')}</div><p style="margin-top:48px;max-width:44em">エンデュランスでは電力消費量も計測します。どれだけ少ない電力でそのタイムを出したかを「効率」として競います。コース図はイメージです。</p></div></section>
<section class="sec"><div class="wrap"><h2>静的審査</h2><div class="plist" style="padding:36px 0 0">${acc([['コスト','事前に作成したコストレポートを参照し、大会会場で実際の車両と比較しながら審査を行います。部品の製造技術や製造過程も学び、考えることが必要です。'],['プレゼンテーション','チームをベンチャー企業に見立て、企業の重役に自分たちの車両を売り込む想定で行います。市場調査に基づく企画と、投資効果を説明します。'],['デザイン','計画・設計・実験の一連の開発力が問われます。デザインレポートと実車を使い、レース車両や自動車メーカーの開発者が質疑応答形式で審査します。']])}</div>
<h2 style="margin-top:100px">車検</h2><div class="plist" style="padding:36px 0 0">${acc([['安全・設計要件の評価','ルールに定められた車両の安全、設計要件への適合を確認します。'],['ドライバー脱出試験','ドライバーが車両に座った状態から5秒間で脱出できるか試験します。'],['ブレーキ試験','4輪すべての車輪がロックするか試験します。'],['チルトテーブル試験','車両を台に載せて傾け、液体の漏れや転覆がないか確認します。'],['レインテスト','車両の絶縁がなされているか試験します。EVクラスのみで行われます。'],['騒音テスト','所定の条件で排気音のレベルを確認します。エンジンクラスのみで行われます。']])}</div></div></section>`;
page('overview.html','学生フォーミュラとは','学生が自ら企画・設計・製作したフォーミュラカーで競う学生フォーミュラ日本大会の仕組みを紹介します。',ph('学生<br>フォーミュラ','学生がベンチャー企業として車両を企画・設計・製作し、その総合力を競う大会です。','assets/rain.jpg','雨粒がついたIF-25のノーズ')+`
<section class="sec" style="padding-bottom:0"><div class="wrap"><div class="two"><h2>開催の背景</h2><div><p>少子化などにより自動車産業の人材不足が心配される中、より実践的なものづくり教育が求められています。米国では「Formula SAE」が開催され、学生が能力や知識を発揮する場となってきました。日本でも人材を育成する環境を用意するため、2003年から大会が開催されています。主催は公益社団法人自動車技術会です。</p></div></div><div class="two"><h2>EVクラス</h2><div><p>2013年の第11回大会から、電気自動車で競うEVクラスが正式種目となりました。ガソリンクラスとは別にルールが設けられていますが、対等に戦わなければなりません。完走が非常に難しく、車検を通らず走れないチームもあります。SIFTは初参戦からEVクラスに挑んでいます。</p></div></div></div></section>${comp}
<section class="sec tint"><div class="wrap"><h2>大会の公式情報</h2><p style="margin-top:12px">最新の日程、ルール、後援・協賛団体は公式サイトをご覧ください。</p><div class="btns"><a class="btn w" href="https://www.jsae.or.jp/formula/" target="_blank" rel="noopener">学生フォーミュラ日本大会 公式サイト</a></div></div></section>`);
page('content.html','競技内容','学生フォーミュラの審査項目と得点配分、車検の内容を紹介します。',ph('競技内容','動的審査と静的審査の合計で順位が決まります。','assets/tilt.jpg','チルト試験を受けるIF-25')+comp,'overview.html');

// ---------- お問い合わせ・リンク ----------
page('contact.html','お問い合わせ','SIFTへのご支援、取材、見学、入部のお問い合わせはこちらから。',ph('お問い合わせ','ご支援、取材、展示のご依頼、見学や入部の相談をお待ちしています。','assets/push.jpg','IF-25とチームメンバー')+`<section class="sec"><div class="wrap"><h2 style="font-size:24px">メールでご連絡ください</h2><p style="margin-top:14px"><a class="mail" href="mailto:${MAIL}">${MAIL}</a></p><p style="margin-top:14px">お名前、ご所属、ご用件を添えてお送りください。</p><div class="btns"><a class="btn" href="mailto:${MAIL}?subject=${encodeURIComponent('SIFTへのお問い合わせ')}">メールを書く</a></div></div></section>`);
page('link.html','リンク','SIFTの公式SNSと関連サイトへのリンク集です。',ph('リンク','SIFTの公式SNSと、関連するサイトです。')+`<section class="sec"><div class="wrap"><div class="lk">${[['https://x.com/sift4210','X（旧Twitter）','活動の最新情報'],['https://www.youtube.com/channel/UCNjaiV8UIDB_y-Sf5Qo6Qdg','YouTube','走行動画など'],['https://www.facebook.com/sift4210','Facebook','SIFTのページ'],['https://qiita.com/Student_of_Iwate_Formula_Team','Qiita','技術記事'],['https://www.ichinoseki.ac.jp/','一関工業高等専門学校','活動拠点'],['https://www.iwate-u.ac.jp/','岩手大学','創設校'],['https://www.jsae.or.jp/formula/','学生フォーミュラ日本大会','大会公式サイト']].map(([u,t,s])=>`<a href="${u}" target="_blank" rel="noopener"><span>${t}<small>${s}</small></span></a>`).join('')}</div></div></section>`,'');

// 旧サイトにだけあったページは、近い内容のページへ転送する
for(const [f,to] of [['report.html','news.html'],['machine_2020_2021.html','machine.html']])fs.writeFileSync(path.join(out,f),'<!doctype html><html lang="en"><meta charset="utf-8"><title>SIFT</title><meta name="robots" content="noindex"><link rel="canonical" href="'+SITE+to+'"><meta http-equiv="refresh" content="0;url='+to+'"><p><a href="'+to+'">This page has moved.</a></p></html>\n');
copyPublic(pub,out).then(n=>{console.log('ページ '+fs.readdirSync(out).filter(f=>f.endsWith('.html')).length+' × 2言語 / ニュース '+news.length+' / スポンサー '+sponsors.length+' / 画像 '+n);
 for(const w of warn)console.log('::warning::'+w);
 if(miss.size)console.log('::warning::英語がなく日本語のまま表示している固定文: '+[...miss].join(' / '))}).catch(e=>{console.error(e);process.exit(1)});
