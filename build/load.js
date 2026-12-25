// content/ のデータを読み込み、書き間違いをわかりやすく知らせる
const fs=require('fs'),path=require('path'),crypto=require('crypto');const YAML=require('yaml'),{marked}=require('marked'),sharp=require('sharp');
const esc=s=>String(s??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
exports.load=root=>{const warn=[],C=path.join(root,'content'),P=path.join(root,'public');
 const list=(d,re)=>fs.existsSync(path.join(C,d))?fs.readdirSync(path.join(C,d)).filter(f=>re.test(f)).sort():[];
 const yml=(s,where)=>{try{return YAML.parse(s)||{}}catch(e){throw Error(`${where} の書き方に誤りがあります: ${e.message}`)}};
 const read=(d,need)=>list(d,/\.ya?ml$/).flatMap(f=>{const where=`content/${d}/${f}`,o=yml(fs.readFileSync(path.join(C,d,f),'utf8'),where);const no=need.filter(k=>o[k]===undefined||o[k]===null||o[k]==='');
  if(no.length){warn.push(`${where}: ${no.join('、')} が空なので、この項目は表示していません`);return []}return [{...o,id:f.replace(/\.ya?ml$/,''),where}]});
 // 画像: 先頭の / を取り、ファイルがなければ画像なしとして扱う
 const img=(p,where)=>{if(!p)return '';const q=String(p).replace(/^\/+/,'');if(!fs.existsSync(path.join(P,q))){warn.push(`${where}: 画像 ${p} が見つかりません`);return ''}return encodeURI(q)};
 const slug=s=>{const a=s.normalize('NFKC').replace(/[^A-Za-z0-9_-]+/g,'-').replace(/^-+|-+$/g,'');return a===s?a:(a?a+'-':'')+crypto.createHash('md5').update(s).digest('hex').slice(0,6)};
 const web=(u,where)=>{if(!u)return '';if(/^https?:\/\//i.test(u))return u;warn.push(`${where}: URLは https:// から書いてください (${u})`);return ''};
 const num=l=>[l??[]].flat().map(Number).filter(Boolean);
 const settings=yml(fs.readFileSync(path.join(C,'settings.yml'),'utf8'),'content/settings.yml');settings.current_year=+settings.current_year;settings.name_only_sponsors=(settings.name_only_sponsors||[]).filter(n=>n.name).map(n=>({...n,year:+n.year}));
 const sponsors=read('sponsors',['name','years']).map(s=>({...s,id:slug(s.id),years:num(s.years),logo:img(s.logo,s.where),photo:img(s.photo,s.where),url:web(s.url,s.where),support:(s.support||[]).filter(p=>p&&p.text).map(p=>({...p,year:String(p.year||'')}))})).sort((a,b)=>(+a.order||9999)-(+b.order||9999));
 const past=read('past-sponsors',['title']).map(g=>({...g,sponsors:(g.sponsors||[]).filter(c=>c.name).map(c=>({...c,logo:img(c.logo,g.where),url:web(c.url,g.where)}))})).sort((a,b)=>b.order-a.order);
 const md=(s,where)=>marked.parse(String(s||''),{gfm:true,breaks:true}).replace(/(<img[^>]*src=")([^"]+)"/g,(m,a,u)=>/^https?:/.test(u)?m:`${a}${img(decodeURI(u),where)}"`).replace(/<img /g,'<img loading="lazy" ');
 const plain=h=>h.replace(/<(pre|table|h\d)[\s\S]*?<\/\1>/g,' ').replace(/<[^>]+>/g,' ').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/&amp;/g,'&').replace(/\s+/g,' ').trim();
 const short=(s,n)=>[...s].length>n?[...s].slice(0,n-1).join('')+'…':s;
 const news=list('news',/\.md$/).flatMap(f=>{const where=`content/news/${f}`,s=fs.readFileSync(path.join(C,'news',f),'utf8').replace(/\r\n/g,'\n'),m=s.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);if(!m){warn.push(`${where}: 先頭の設定欄が読めません`);return []}
  const o=yml(m[1],where);if(!o.title||!o.date){warn.push(`${where}: タイトルか日付が空なので表示していません`);return []}if(o.draft)return [];
  const date=String(o.date).slice(0,10),ja=md(m[2],where),en=o.body_en?md(o.body_en,where):'';
  return [{date,f,d:o.date_text||date.split('-').map(Number).join('/'),title:o.title,title_en:o.title_en,img:img(o.image,where),ja,en,exJa:short(plain(ja),160),exEn:short(plain(en),300),url:`news_${slug(f.replace(/\.md$/,''))}.html`}]}).sort((a,b)=>a.date<b.date?1:a.date>b.date?-1:a.f<b.f?1:-1);
 const machines=read('machines',['code','year','image']).map(c=>({...c,year:+c.year,image:img(c.image,c.where),photos:(c.photos||[]).map(p=>({...p,image:img(p.image,c.where)})).filter(p=>p.image)})).sort((a,b)=>b.year-a.year);
 const results=read('results',['year','headline']).map(r=>({...r,year:+r.year,image:img(r.image,r.where)})).sort((a,b)=>b.year-a.year);
 return {settings,sponsors,past,news,machines,results,warn}};
// 写真はWeb用に縮小し、位置情報などの撮影情報を取り除いてから公開する
exports.copyPublic=async(from,to)=>{let n=0;const walk=async(d)=>{for(const e of fs.readdirSync(path.join(from,d),{withFileTypes:true})){const p=path.join(d,e.name);if(e.isDirectory()){await walk(p);continue}
 fs.mkdirSync(path.join(to,d),{recursive:true});const a=path.join(from,p),b=path.join(to,p),x=path.extname(p).toLowerCase();
 if(!/^\.(jpe?g|png|webp)$/.test(x)){fs.copyFileSync(a,b);continue}n++;
 // ニュース一覧用の小さい画像
 if(d.split(path.sep).join('/').startsWith('media/news'))await sharp(a).rotate().resize({width:900,withoutEnlargement:true}).webp({quality:80}).toFile(b+'.s.webp').catch(()=>{});
 try{const m=await sharp(a).metadata();if(!m.exif&&!m.xmp&&m.width<=2200&&m.height<=2200){fs.copyFileSync(a,b);continue}
  const s=sharp(a).rotate().resize({width:2200,height:2200,fit:'inside',withoutEnlargement:true});await (x==='.png'?s.png():x==='.webp'?s.webp({quality:82}):s.jpeg({quality:82})).toFile(b)}catch(e){console.log(`::warning::画像 ${p} を処理できません: ${e.message}`)}}};await walk('');return n};
