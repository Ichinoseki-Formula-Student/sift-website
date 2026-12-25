// dist/ を FC2ホームページへ送る。変わったファイルだけを送り、以前ここから送って不要になったファイルだけを消す
// 使い方: node build/fc2.js test(1ファイルで確認) / node build/fc2.js(全体)
const fs=require('fs'),path=require('path'),crypto=require('crypto'),{Readable,Writable}=require('stream');const {Client,enterPassiveModeIPv4}=require('basic-ftp');
const {FTP_USER:user,FTP_PASSWORD:password}=process.env,host=process.env.FTP_HOST||user+'.web.fc2.com',port=+process.env.FTP_PORT||21,SITE=process.env.SITE_URL,D=path.join(__dirname,'..','dist'),LIST='sift-files.json';
if(!user||!password){console.error('::error::FC2_FTP_USER と FC2_FTP_PASSWORD が登録されていません');process.exit(1)}
const wait=ms=>new Promise(r=>setTimeout(r,ms));let c;
const connect=async()=>{c?.close();c=new Client(30000);
 // FC2はデータの受け渡しに別のサーバー番号を案内する。同じ範囲(先頭3つの数字が同じ)のときだけ許可する
 const req=c.ftp.request.bind(c.ftp),net=a=>String(a).replace(/^::ffff:/,'').split('.').slice(0,3).join('.');
 c.ftp.request=async m=>{const r=await req(m);if(m==='PASV'){const h=(r.message.match(/(\d+),(\d+),(\d+),\d+,\d+,\d+/)||[]).slice(1,4).join('.');if(h!==net(c.ftp.socket.remoteAddress))throw Error('FC2と違う範囲のサーバーを案内されたため、送信をやめました')}return r};
 c.prepareTransfer=enterPassiveModeIPv4;
await c.access({host,port,user,password,secure:false})};
const retry=async f=>{for(let i=1;;i++)try{return await f()}catch(e){if(i===4||e.code===530)throw e;console.log(`  やり直し ${i}: ${e.message}`);await wait(3000*i);await connect().catch(()=>{})}};
const read=async f=>{const b=[];await c.downloadTo(new Writable({write(d,_,n){b.push(d);n()}}),f);return Buffer.concat(b)};
const test=async()=>{const f='sift-check.txt',v=crypto.randomUUID();await c.uploadFrom(Readable.from([Buffer.from(v)]),f);let ok=false;
 try{for(let i=0;i<10&&!ok;i++){await wait(3000);ok=(await fetch(`${SITE}/${f}?${i}`).then(r=>r.text()).catch(()=>''))===v}}finally{await retry(()=>c.remove(f,true))}
 if(!ok)throw Error('送ったファイルがサイトに出ません。送り先のフォルダが違う可能性があります');console.log('OK: 送信、サイトでの表示、削除を確認しました')};
const all=async()=>{const now={};const walk=d=>{for(const e of fs.readdirSync(path.join(D,d),{withFileTypes:true})){const p=d?d+'/'+e.name:e.name;if(e.isDirectory())walk(p);else now[p]=crypto.createHash('md5').update(fs.readFileSync(path.join(D,p))).digest('hex')}};walk('');
 const files=Object.keys(now);if(!now['index.html']||files.filter(f=>f.endsWith('.html')).length<100)throw Error('サイトの生成結果が少なすぎるため、送信をやめました');
 for(const f of files)if(fs.statSync(path.join(D,f)).size>5e6)throw Error(`${f} が5MBを超えています(FC2無料版の上限)`);
 // 前回送ったファイルの一覧。なければ初回として全部送る。読めないときは止める
 const names=(await retry(()=>c.list())).map(x=>x.name);const before=names.includes(LIST)?JSON.parse(await retry(()=>read(LIST))):{};
 // 画像などを先に、ページを後に送る(途中でも表示が崩れないように)
 const send=files.filter(f=>before[f]!==now[f]).sort((a,b)=>a.endsWith('.html')-b.endsWith('.html')||(a<b?-1:1));
 const made=new Set(['.']);const put=async f=>{const d=path.posix.dirname(f);await retry(async()=>{await c.cd('/');if(!made.has(d)){await c.ensureDir('/'+d);await c.cd('/');made.add(d)}await c.uploadFrom(path.join(D,f),'/'+f)})};
 let n=0;for(const f of send){await put(f);if(++n%50===0)console.log(`  ${n}/${send.length}`)}
 const gone=Object.keys(before).filter(f=>!now[f]&&!/(^|\/)\.|\.\./.test(f));for(const f of gone)await retry(()=>c.remove('/'+f,true));
 await retry(()=>c.uploadFrom(Readable.from([Buffer.from(JSON.stringify(now))]),'/'+LIST));
 console.log(`送信 ${send.length} / 変更なし ${files.length-send.length} / 削除 ${gone.length}`)};
(async()=>{try{await connect();await (process.argv[2]==='test'?test():all())}catch(e){console.error('::error::FC2への送信に失敗: '+(e.code===530?'ユーザー名かパスワードが違うか、FTP接続ロックがかかっています':e.message));process.exitCode=1}finally{c?.close()}})();
