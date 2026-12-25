// 日本語HTMLを辞書(en.json)で英語化して site/ に出力。未訳は一覧表示し、日本語のまま残す
const fs=require('fs'),path=require('path');const JP=/[\u3040-\u30ff\u3400-\u9fff\uff01-\uff5e]/;
const un=s=>s.replace(/&quot;/g,'"').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&amp;/g,'&'),esc=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const ord=n=>n+(n%100>10&&n%100<14?'th':['th','st','nd','rd'][n%10]||'th');
const CON={'いつでも、どこでも':'Anytime, anywhere','魁':'Sakigake (Pioneer)','Cornering・Evolution':'Cornering Evolution','意のままに操れるクルマ':'A car that goes where you want it to','No Trouble':'No Trouble'};
const x=s=>s.replace(/\s*[ｘＸ]\s*/g,' × ').replace(/：/g,':');
const RULE=[[/^(IF-\d+)（(\d+)年度マシン）$/,(m,a,b)=>`${a} (${b} car)`],[/^(.+)｜SIFT 岩手連合学生フォーミュラチーム$/,(m,a,t)=>null],
[/^(IF-\d+)の写真$/,(m,a)=>`Photo of ${a}`],[/^(IF-\d+)の諸元$/,(m,a)=>`${a} specs`],[/^(IF-\d+)を見る$/,(m,a)=>`See ${a}`],
[/^(\d+)年度(?:マシン)?「(.+)」$/,(m,y,c)=>CON[c]&&`${y}: “${CON[c]}”`],[/^(\d+)年度マシン (IF-\d+)。コンセプト「(.+)」。/,(m,y,a,c)=>CON[c]&&`${a}, SIFT’s ${y} car. Concept: “${CON[c]}”. Specifications and key features.`],
[/^プロジェクトリーダー：一関工業高等専門学校 (.+)$/,(m,n)=>`Project leader: ${n} (NIT, Ichinoseki College)`],
[/^(フロント|リア) ?:? ?(.+)$/,(m,a,v)=>{v=v==='ダブルウィッシュボーン'?'double wishbone':x(v);return JP.test(v)?null:`${a==='リア'?'Rear':'Front'}: ${v}`}],
[/^(最大出力|最大トルク|搭載バッテリー|電池容量) ?:? ?(.+)$/,(m,a,v)=>JP.test(v)?null:`${{最大出力:'Max power',最大トルク:'Max torque',搭載バッテリー:'Battery',電池容量:'Capacity'}[a]}: ${v}`],
[/^(総合)?(\d+)位／(?:EV )?(\d+)チーム(中)?$/,(m,o,a,b,c)=>`${ord(+a)} of ${b}${o?' overall':''}${c?' EV teams':''}`],[/^(\d+)位$/,(m,a)=>ord(+a)],
[/^(\d+)年度のチーム$/,(m,y)=>`The ${y} team`],[/^([\d、年度〜]+)スポンサー様$/,(m,y)=>y.replace(/年度/g,'').replace('、',' and ').replace('〜','–')+' sponsors'],
[/^ホームページ更新しました。[（(]([\d/]+)[）)]$/,(m,d)=>`Website updated. (${d})`],[/^[\d.\sA-Za-zｘＸ：\[\]]+$/,m=>x(m)]];
// en.json は「日本語の全文: 英語」。社名などは「様」の有無を区別しない
const lookup=(D,k)=>{for(const q of [k,k.replace(/様$/,''),k+'様'])if(D[q]!==undefined)return D[q];
 const t=k.match(/^(.+)｜SIFT 岩手連合学生フォーミュラチーム$/);if(t){const v=JP.test(t[1])?lookup(D,t[1]):t[1];return v&&v+' | SIFT Students of Iwate Formula Team'}
 for(const [r,f] of RULE){const m=k.match(r);if(m){const v=f(...m);if(v)return v}}};
module.exports=(html,dict,miss)=>{
 const tr=s=>{const k=un(s).replace(/\s+/g,' ').trim();if(!JP.test(k))return null;const r=lookup(dict,k);if(r)return r;miss.add(k);return null};
 const sub=s=>{const t=tr(s);return t===null?s:(/^\s/.test(s)?' ':'')+esc(t)+(/\s$/.test(s)?' ':'')};
 return html.split(/(<script type="application\/json"[\s\S]*?<\/script>|<script[\s\S]*?<\/script>|<!--[\s\S]*?-->|<[^>]+>)/).map(p=>{
  if(p.startsWith('<script type="application/json"'))return p.replace(/"((?:[^"\\]|\\.)*)"/g,(m,s)=>{const t=tr(s);return t===null?m:JSON.stringify(t)});
  if(p.startsWith('<script')||p.startsWith('<!--'))return p;
  if(p.startsWith('<'))return p.replace(/ (alt|content|aria-label|title)="([^"]*)"/g,(m,a,v)=>` ${a}="${sub(v)}"`);
  return sub(p)}).join('')};

