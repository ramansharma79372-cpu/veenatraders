const $=id=>document.getElementById(id), CLOUD=!!(window.VEENA_FIREBASE&&window.VEENA_FIREBASE.apiKey&&window.firebase), KEY=CLOUD?'veena_cache':'veena';
let db={products:[],bills:[],cart:[]}, canSave=true, scanner=null, editing=null, last='', lastAt=0, pic=null, newEmb=null, net=null, role=null;
try{const s=localStorage.getItem(KEY); if(s) db=JSON.parse(s)}catch(e){canSave=false;alert('Purana data nahi khul paaya. Naya data save nahi hoga.')}
function fix(){db.suppliers=db.suppliers||{};db.udhaar=db.udhaar||[];db.products=db.products||[];db.cart=db.cart||[];db.bills=db.bills||[];db.billNo=Math.max(db.billNo||0,...db.bills.map(b=>b.no||0));db.products.forEach((p,i)=>{p.id=p.id||Date.now()+i;p.embs=p.embs||[];if(p.stock===undefined)p.stock=null;if(p.stock<0)p.stock=0})}fix();
let sq=0;function store(){if(!canSave)return;clearTimeout(sq);sq=setTimeout(storeNow,300)}
function storeNow(){if(!canSave)return;clearTimeout(sq);try{localStorage.setItem(KEY,JSON.stringify(CLOUD?{cart:db.cart,billNo:db.billNo}:db))}catch(e){alert('Data save nahi hua! Jagah bhar gayi hai, backup lekar purani photos hatayein.')}}

// ---- speed helpers ----
const QRU='https://cdnjs.cloudflare.com/ajax/libs/html5-qrcode/2.3.8/html5-qrcode.min.js',TFU='https://cdn.jsdelivr.net/npm/@tensorflow/tfjs@4.22.0/dist/tf.min.js',MNU='https://cdn.jsdelivr.net/npm/@tensorflow-models/mobilenet@2.1.1/dist/mobilenet.min.js';
const _js={};
function loadJS(u,ok){if(ok&&ok())return Promise.resolve();return _js[u]||(_js[u]=new Promise((res,rej)=>{const s=document.createElement('script');s.src=u;s.onload=res;s.onerror=()=>{delete _js[u];rej(new Error('load nahi hua'))};document.head.append(s)}))}
let tab='',rq=0;
function renderSoon(){if(rq)return;rq=setTimeout(()=>{rq=0;render()},60)}
const fmt=n=>'Rs '+(+n).toFixed(2), sum=()=>db.cart.reduce((t,i)=>t+i.price*i.qty,0), disc=()=>Math.max(0,parseFloat($('disc').value)||0), total=()=>Math.max(0,sum()-disc());
const byId=i=>db.products.find(p=>p.id===i.pid)||db.products.find(p=>p.name===i.name);
function el(tag,text,fn){const e=document.createElement(tag);e.textContent=text;if(fn)e.onclick=fn;return e}
function img(src,cls){const m=new Image();m.src=src;m.className=cls;return m}
function add(p){const i=db.cart.find(c=>c.pid===p.id);i?i.qty++:db.cart.push({pid:p.id,name:p.name,price:p.price,qty:1});render()}
// ---- tabs ----
window.addEventListener('pagehide',()=>storeNow());document.addEventListener('visibilitychange',()=>{if(document.hidden)storeNow()});
function show(t){
  if(role!=='manager')t='bill';tab=t;stop();
  document.querySelectorAll('.tab').forEach(s=>s.hidden=s.id!=='t-'+t);
  $('ttl').textContent={home:'Home',bill:'Billing',stock:'Stock',add:'Product',hist:'Payments',udh:'Udhaar',ord:'Maal ki list',prof:'Munafa'}[t];
  document.querySelectorAll('#nav button').forEach(b=>b.classList.toggle('on',b.dataset.t===t||(t==='ord'&&b.dataset.t==='stock')||(t==='prof'&&b.dataset.t==='home')));
  if(t==='bill'&&db.products.some(p=>p.embs&&p.embs.length))preloadAI();if(t==='add')preloadAI();
  render();window.scrollTo(0,0)}
document.querySelectorAll('#nav button').forEach(b=>b.onclick=()=>show(b.dataset.t));
// ---- render ----
function render(){renderBill();if(role==='manager'){({home:renderHome,stock:renderStock,hist:renderHist,udh:renderUdh,ord:renderOrd,prof:renderProf}[tab]||(()=>{}))()}store()}
function renderBill(){
  const q=$('q').value.toLowerCase();
  if(role==='manager'&&tab==='bill')$('list').replaceChildren(...db.products.filter(p=>(p.name+' '+p.code).toLowerCase().includes(q)).slice(0,30).map(p=>{
    const b=el('button','',()=>add(p));if(p.img)b.append(img(p.img,'th'));
    b.append(p.name+' Rs'+p.price+(p.stock!==null?' ('+p.stock+')':''));return b}));
  $('cart').replaceChildren(...db.cart.map((i,n)=>{
    const r=el('div','');r.className='row';const p=byId(i);
    const info=el('div',i.name);const sm=el('small',i.qty+' x '+i.price+' = '+(i.qty*i.price).toFixed(2));
    if(p&&p.stock!==null&&p.stock<i.qty){sm.textContent+='  Stock sirf '+p.stock;sm.className='low'}info.append(sm);
    const minus=el('button','−',()=>{if(--i.qty<=0)db.cart.splice(n,1);render()});
    const plus=el('button','+',()=>{i.qty++;render()});
    const qty=el('button','Qty',()=>{const v=parseFloat(prompt('Quantity (jaise 0.5)',i.qty));if(v>0){i.qty=v;render()}});
    minus.className=plus.className=qty.className='n';r.append(info,minus,plus,qty);return r}));
  $('total').textContent=fmt(total())}
const lvl=p=>(p.rl===null||p.rl===undefined)?5:p.rl;
let slim=60;
function renderStock(){if(tab!=='stock')return;
  const q=$('sq').value.toLowerCase(), tr=db.products.filter(p=>p.stock!==null);
  $('ssum').textContent=db.products.length+' product | stock ki keemat '+fmt(tr.reduce((t,p)=>t+p.price*p.stock,0));
  const fl=db.products.filter(p=>(p.name+' '+p.code).toLowerCase().includes(q)).sort((a,b)=>(a.stock??1e9)-(b.stock??1e9));
  $('slist').replaceChildren(...fl.slice(0,slim).map(p=>{
    const r=el('div','');r.className='srow';
    const im=p.img?img(p.img,'simg'):el('div','');if(!p.img)im.className='simg';
    const info=el('div',p.name);info.className='info';
    const sm=el('small','Rate '+p.price+(p.code?' | '+p.code:'')+'  |  '+(p.stock===null?'Ginti nahi':p.stock===0?'KHATAM':'Stock: '+p.stock));
    if(p.stock!==null&&p.stock<=lvl(p))sm.className='low';info.append(document.createElement('br'),sm);
    const sb=el('button','Stock',()=>{const v=prompt(p.name+' ka naya stock (khaali = ginti nahi)',p.stock??'');if(v===null)return;
      if(v.trim()===''){p.stock=null}else if(parseFloat(v)>=0){p.stock=parseFloat(v)}else return alert('Sahi number likhein.');if(fs)fs.collection('products').doc(String(p.id)).update({stock:p.stock}).catch(e=>alert(e.message));render()});
    r.append(im,info,sb,el('button','Edit',()=>edit(p)));return r}),...(fl.length>slim?[el('button','Aur dikhayein ('+(fl.length-slim)+' baaki)',()=>{slim+=60;renderStock()})]:[]));}
function hasLegacy(){try{const L=JSON.parse(localStorage.getItem('veena')||'null');return !!(L&&((L.products||[]).length||(L.bills||[]).length))}catch(e){return false}}
function renderHome(){if(tab!=='home')return;$('migrate').hidden=!(fs&&!localStorage.getItem('veena_migrated')&&hasLegacy());
  const td=new Date().toDateString(), now=Date.now(), B=db.bills, tb=B.filter(b=>new Date(b.time).toDateString()===td);
  const qty=l=>l.reduce((t,b)=>t+b.items.reduce((s,i)=>s+i.qty,0),0), tot=l=>l.reduce((t,b)=>t+b.total,0);
  const days=[...Array(7)].map((_,k)=>{const d=new Date();d.setDate(d.getDate()-(6-k));const l=B.filter(b=>new Date(b.time).toDateString()===d.toDateString());
    return{n:d.toLocaleDateString('en-IN',{weekday:'short'}),v:tot(l)}});
  const tr=db.products.filter(p=>p.stock!==null), out=tr.filter(p=>p.stock===0), low=tr.filter(p=>p.stock>0&&p.stock<=lvl(p));
  const C=[['Aaj ki sale',fmt(tot(tb))],['Aaj ke bill',tb.length],['Aaj bika saaman',qty(tb)],['7 din ki sale',fmt(days.reduce((t,d)=>t+d.v,0))],
    ['Kul product',db.products.length],['Stock ki keemat',fmt(tr.reduce((t,p)=>t+p.price*p.stock,0))],['Kam stock',low.length],['Khatam stock',out.length],['Cash (aaj)',fmt(tot(tb.filter(b=>(b.mode||'Cash')==='Cash')))],['UPI/Card (aaj)',fmt(tot(tb.filter(b=>(b.mode||'Cash')!=='Cash')))]];
  $('cards').replaceChildren(...C.map(([a,b])=>{const c=el('div','');c.className='card';c.append(el('small',a),el('b',String(b)));return c}));
  const mx=Math.max(1,...days.map(d=>d.v));
  $('bars').replaceChildren(...days.map(d=>{const c=el('div','');c.className='col';const bar=el('div','');bar.className='bar';bar.style.height=(d.v/mx*85)+'%';
    c.append(el('span',d.v?String(Math.round(d.v)):''),bar,el('span',d.n));return c}));
  const m={};B.filter(b=>now-b.time<30*864e5).forEach(b=>b.items.forEach(i=>m[i.name]=(m[i.name]||0)+i.qty));
  const top=Object.entries(m).sort((a,b)=>b[1]-a[1]).slice(0,5);
  $('top').replaceChildren(...(top.length?top.map(([n,q],k)=>el('p',(k+1)+'. '+n+' - '+q+' bika')):[el('p','Abhi koi bikri nahi hui.')]));
  const al=[...out.map(p=>p.name+': KHATAM'),...low.map(p=>p.name+': sirf '+p.stock+' bacha')];
  $('alerts').replaceChildren(...(al.length?al.map(t=>el('p',t)):[el('p','Sab stock theek hai.')]));}
// ---- product form ----
function prev(src){$('prev').hidden=!src;if(src)$('prev').src=src}
function clearForm(){editing=null;pic=null;newEmb=null;['name','price','code','stock','cost','supp','rl'].forEach(k=>$(k).value='');prev(null);$('addh').textContent='Naya product jodein'}
function edit(p){clearForm();editing=p;$('name').value=p.name;$('price').value=p.price;$('code').value=p.code;$('stock').value=p.stock??'';$('cost').value=p.cost??'';$('supp').value=p.supplier||'';$('rl').value=p.rl??'';prev(p.img);$('addh').textContent='Product badlein: '+p.name;$('savemsg').textContent='';show('add')}
$('newform').onclick=()=>{clearForm();$('savemsg').textContent=''};
$('save').onclick=()=>{
  const name=$('name').value.trim(),price=parseFloat($('price').value),code=$('code').value.trim(),st=$('stock').value.trim();
  if(!name||!(price>0))return alert('Naam aur sahi rate bharein.');
  if(st!==''&&!(parseFloat(st)>=0))return alert('Stock sahi bharein.');
  if(code&&db.products.some(p=>p!==editing&&p.code===code))return alert('Yeh barcode pehle se hai.');
  const p=editing||{id:Date.now(),embs:[]};const cs=$('cost').value.trim(),rlv=$('rl').value.trim();if(cs!==''&&!(parseFloat(cs)>=0))return alert('Kharid ka rate sahi bharein.');if(rlv!==''&&!(parseFloat(rlv)>=0))return alert('Alert wali ginti sahi bharein.');
  Object.assign(p,{name,price,code,stock:st===''?null:parseFloat(st),cost:cs===''?null:parseFloat(cs),supplier:$('supp').value.trim(),rl:rlv===''?null:parseFloat(rlv)});
  if(pic)p.img=pic;if(newEmb)p.embs=[...p.embs,newEmb].slice(-2);
  if(!editing&&!fs)db.products.push(p);if(fs)fs.collection('products').doc(String(p.id)).set(cdoc(p)).catch(e=>alert('Cloud mein save nahi hua: '+e.message));
  clearForm();render();$('savemsg').textContent=name+' save ho gaya.'};
$('del').onclick=()=>{if(editing&&confirm(editing.name+' hatayein?')){if(fs)fs.collection('products').doc(String(editing.id)).delete().catch(e=>alert(e.message));db.products.splice(db.products.indexOf(editing),1);clearForm();render()}};
// ---- scanner ----
function found(code){
  if(code===last&&Date.now()-lastAt<2500)return;last=code;lastAt=Date.now();
  const p=db.products.find(p=>p.code===code);
  if(p){add(p);navigator.vibrate&&navigator.vibrate(100);return}
  stop();
  if(role==='manager'){show('add');clearForm();$('code').value=code;$('savemsg').textContent='Naya barcode mila. Details bharein.';$('name').focus()}
  else alert('Yeh saaman nahi mila. Manager se product jodne ko kahein.')}
function resetBtn(){$('scan').textContent='Barcode scan karein';$('scan2').textContent='Camera chalu karein (barcode / photo)'}
function stop(){if(!scanner)return;const s=scanner;scanner=null;s.stop().then(()=>s.clear()).catch(()=>{});resetBtn()}
let starting=false;
async function startScan(elId,cb){
  if(scanner)return stop();if(starting)return;starting=true;
  try{await loadJS(QRU,()=>window.Html5Qrcode)}catch(e){starting=false;return alert('Scanner load nahi hua. Internet check karein.')}
  const F=window.Html5QrcodeSupportedFormats,fm=F?[F.EAN_13,F.EAN_8,F.UPC_A,F.UPC_E,F.CODE_128,F.CODE_39,F.ITF]:undefined;
  scanner=new Html5Qrcode(elId,{formatsToSupport:fm,experimentalFeatures:{useBarCodeDetectorIfSupported:true},verbose:false});starting=false;
  $('scan').textContent=$('scan2').textContent='Scan band karein';
  scanner.start({facingMode:'environment'},{fps:15,qrbox:{width:280,height:140},disableFlip:true},cb).catch(()=>{scanner=null;resetBtn();alert('Camera ki permission dein.')})}
$('scan').onclick=()=>startScan('reader',found);
$('scan2').onclick=()=>startScan('reader2',c=>{$('code').value=c;navigator.vibrate&&navigator.vibrate(100)});
// ---- photo + AI ----
function square(src,w,h){const c=document.createElement('canvas');c.width=c.height=224;const s=Math.min(w,h);c.getContext('2d').drawImage(src,(w-s)/2,(h-s)/2,s,s,0,0,224,224);return c}
function frame(sel){const v=document.querySelector(sel+' video');return v&&v.videoWidth?square(v,v.videoWidth,v.videoHeight):null}
let aiP=null,aiTried=false;
const setAI=t=>{const e=$('ai');if(e)e.textContent=t};
function loadAI(){
  if(aiP)return aiP;
  aiP=(async()=>{
    if(!window.mobilenet){await loadJS(TFU,()=>window.tf);await loadJS(MNU,()=>window.mobilenet)}
    net=await mobilenet.load({version:1,alpha:1.0});
    const w=document.createElement('canvas');w.width=w.height=224;const t=net.infer(w,true);await t.data();t.dispose();   // pehli baar ka dheema kaam pehle hi nipta do
    return net})().catch(e=>{aiP=null;throw new Error('AI load nahi hua. Internet check karein.')});return aiP}
function preloadAI(){if(aiTried||net)return;aiTried=true;if(navigator.connection&&navigator.connection.saveData)return;
  setAI('AI taiyaar ho raha hai...');loadAI().then(()=>setAI('Photo se saaman pehchanein')).catch(()=>{aiTried=false;setAI('Photo se saaman pehchanein')})}
async function embed(c){
  const n=await loadAI(),t=n.infer(c,true),a=Array.from(await t.data());t.dispose();const m=Math.hypot(...a)||1;return a.map(x=>+(x/m).toFixed(2))}
async function setPic(c){
  const s=document.createElement('canvas');s.width=s.height=96;s.getContext('2d').drawImage(c,0,0,96,96);
  pic=s.toDataURL('image/jpeg',0.7);prev(pic);
  try{newEmb=await embed(c)}catch(e){newEmb=null;alert(e.message+' Photo save hogi, par pehchaan ke liye internet chahiye.')}}
$('snap').onclick=()=>{const c=frame('#reader2');c?setPic(c):alert('Pehle "Camera chalu karein" dabayein, saaman camera ke saamne rakhein, phir "Photo lein" dabayein.')};
$('file').onchange=async e=>{const f=e.target.files[0];if(!f)return;const b=await createImageBitmap(f);setPic(square(b,b.width,b.height))};
$('ai').onclick=async()=>{
  const c=frame('#reader');if(!c)return alert('Pehle "Barcode scan karein" dabayein aur saaman camera ke saamne rakhein.');
  if(!db.products.some(p=>p.embs.length))return alert('Abhi kisi saaman ki photo save nahi hai. Manager ko "Product" section mein photo jodne ko kahein.');
  $('aires').textContent='Pehchaan raha hoon...';
  try{const e=await embed(c);
    const r=db.products.map(p=>({p,s:Math.max(-1,...p.embs.map(x=>x.reduce((t,v,i)=>t+v*e[i],0)))})).sort((a,b)=>b.s-a.s).slice(0,3);
    $('aires').replaceChildren(el('small','Sahi saaman par tap karein:'),...r.map(x=>{
      const b=el('button','',()=>{add(x.p);$('aires').textContent=''});b.className='air';
      if(x.p.img)b.append(img(x.p.img,'aimg'));b.append(el('span',x.p.name+' ('+Math.min(100,Math.round(Math.max(0,x.s)*100))+'%)'));return b}));
  }catch(err){$('aires').textContent='';alert(err.message)}};
// ---- bill ----
$('q').oninput=renderBill;$('disc').oninput=render;$('sq').oninput=()=>{slim=60;renderStock()};
$('q').onkeydown=e=>{if(e.key==='Enter'&&$('q').value){last='';found($('q').value.trim());$('q').value='';render()}};
$('clear').onclick=()=>{if(confirm('Bill khaali karein?')){db.cart=[];$('disc').value='';$('mob').value='';custInfo();render()}};
let mode='Cash';
function paintModes(){document.querySelectorAll('#modes button').forEach(b=>b.classList.toggle('p',b.dataset.m===mode))}
document.querySelectorAll('#modes button').forEach(b=>b.onclick=()=>{mode=b.dataset.m;paintModes()});paintModes();
const waNo=n=>{n=String(n||'').replace(/\D/g,'');return n.length===10?'91'+n:n}, when=t=>new Date(t).toLocaleString('en-IN');
const ymd=t=>{const d=new Date(t);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
function receipt(b,dup){
  const line='-'.repeat(32), mid=s=>' '.repeat(Math.max(0,(32-s.length)>>1))+s, row=(a,c)=>a+c.padStart(Math.max(1,32-a.length));
  let t='\x1b@'+mid('VEENA TRADERS')+'\n'+(dup?mid('(DUPLICATE)')+'\n':'')+'Bill No: '+(b.no||'-')+'\n'+when(b.time)+'\n'+(b.mobile?'Mob: '+b.mobile+'\n':'')+line+'\n';
  b.items.forEach(i=>{t+=i.name.slice(0,32)+'\n'+row(i.qty+' x '+i.price,(i.qty*i.price).toFixed(2))+'\n'});
  t+=line+'\n';if(b.discount)t+=row('Discount','-'+(+b.discount).toFixed(2))+'\n';
  t+=row('TOTAL',fmt(b.total))+'\n'+row('Payment',b.mode||'Cash')+'\n'+line+'\n'+mid('Dhanyavaad!')+'\n\n\n';
  return t.replace(/[^\x00-\x7f]/g,'?')}
function billMsg(b){return 'Veena Traders - Bill #'+(b.no||'-')+'\nDate: '+when(b.time)+'\nMobile: '+(b.mobile||'-')+'\n'+b.items.map(i=>i.name+' '+i.qty+' x '+i.price+' = '+(i.qty*i.price).toFixed(2)).join('\n')+(b.discount?'\nDiscount: '+(+b.discount).toFixed(2):'')+'\nTotal: '+fmt(b.total)+'\nPayment: '+(b.mode||'Cash')}
function printText(t){if(window.printHook)return window.printHook(t);location.href='intent:base64,'+btoa(t)+'#Intent;scheme=rawbt;package=ru.a402d.rawbtprinter;end;'}
const wa=(n,b,nice)=>window.open('https://wa.me/'+waNo(n)+'?text='+encodeURIComponent(nice?niceMsg(b):billMsg(b)),'_blank');
function custInfo(){const n=$('mob').value,l=n.length===10?db.bills.filter(b=>b.mobile===n):[];$('cinfo').textContent=l.length?'Purana grahak: '+l.length+' baar aaye, kul '+fmt(l.reduce((t,b)=>t+b.total,0)):''}
$('mob').oninput=()=>{$('mob').value=$('mob').value.replace(/\D/g,'');custInfo()};
function showDone(b){
  const d=$('done');d.hidden=false;d.replaceChildren(el('b','Bill #'+b.no+' save ho gaya.'));const mg=localStorage.getItem('veena_mgr_wa');
  if(mg)d.append(el('button','Manager ko WhatsApp par bhejein',()=>wa(mg,b)));
  else{const i=document.createElement('input');i.type='tel';i.maxLength=10;i.placeholder='Manager ka WhatsApp number';
    d.append(i,el('button','Number save karein',()=>{if(/^[6-9]\d{9}$/.test(i.value)){localStorage.setItem('veena_mgr_wa',i.value);showDone(b)}else alert('10 ank ka sahi number likhein.')}))}
  d.append(el('button','Grahak ko WhatsApp par bill bhejein',()=>wa(b.mobile,b,true)),el('button','PDF raseed (logo ke saath)',()=>pdfBill(b)),el('button','Band karein',()=>{d.hidden=true}));d.scrollIntoView()}
$('print').onclick=()=>{
  if(!db.cart.length)return alert('Bill khaali hai.');
  const mobile=$('mob').value.trim();
  if(!/^[6-9]\d{9}$/.test(mobile))return alert('Grahak ka sahi 10 ank ka mobile number likhein.');
  const b={no:Math.max(db.billNo||0,...db.bills.map(x=>x.no||0))+1,time:Date.now(),total:total(),discount:disc(),mode,mobile,by:role,items:db.cart.map(i=>({...i}))};
  printText(receipt(b));
  setTimeout(()=>{if(confirm('Bill print ho gaya? OK dabane par bill save hoga aur stock kam hoga.')){
    db.cart.forEach(i=>{const p=byId(i);if(p&&p.stock!==null)p.stock=Math.max(0,+(p.stock-i.qty).toFixed(3))});
    db.billNo=b.no;if(fs){const bt=fs.batch();bt.set(fs.collection('bills').doc(b.time+'-'+Math.random().toString(36).slice(2,6)),JSON.parse(JSON.stringify(b)));b.items.forEach(i=>{const p=byId(i);if(p&&p.stock!==null)bt.update(fs.collection('products').doc(String(p.id)),{stock:firebase.firestore.FieldValue.increment(-i.qty)})});bt.commit().catch(e=>alert('Bill cloud mein save nahi hua: '+e.message))}else db.bills.push(b);db.cart=[];$('disc').value='';$('mob').value='';mode='Cash';paintModes();custInfo();render();showDone(b);lowAfterBill(b.items)}},1500)};
// ---- payment history (manager) ----
function histFiltered(){const d=$('hd').value,n=$('hn').value.replace(/\D/g,'');return db.bills.slice().reverse().filter(b=>(!d||ymd(b.time)===d)&&(!n||(b.mobile||'').includes(n)))}
function renderHist(){if(tab!=='hist')return;
  const n=$('hn').value.replace(/\D/g,'');
  const l=histFiltered();
  let s=l.length+' bill | total '+fmt(l.reduce((t,b)=>t+b.total,0));
  if(n.length===10){const c=db.bills.filter(b=>b.mobile===n);if(c.length)s+=' | Yeh grahak kul '+c.length+' baar aaya, '+fmt(c.reduce((t,b)=>t+b.total,0))+' ka'}
  $('hsum').textContent=s;
  $('hlist').replaceChildren(...(l.length?l.slice(0,50).map(histRow):[el('p','Koi bill nahi mila.')]),...(l.length>50?[el('small','Sirf pehle 50 dikh rahe hain. Date ya number se chhota karein.')]:[]));}
function histRow(b){
  const r=el('div','');r.className='hrow';
  const h=el('div',(b.no?'#'+b.no+'  ':'')+fmt(b.total));h.className='hd';h.style.fontWeight='700';
  h.append(document.createElement('br'),el('small',when(b.time)+' | '+(b.mobile||'number nahi')+' | '+(b.mode||'Cash')));
  const det=el('div','');det.hidden=true;
  b.items.forEach(i=>det.append(el('p',i.name+'  '+i.qty+' x '+i.price+' = '+(i.qty*i.price).toFixed(2))));
  if(b.discount)det.append(el('p','Discount: '+(+b.discount).toFixed(2)));
  det.append(el('small','Bill banaya: '+(b.by==='staff'?'Staff':b.by==='manager'?'Manager':'-')));
  const x=el('div','');x.className='row';x.append(el('button','Dobara print',()=>printText(receipt(b,true))),el('button','Grahak ko WhatsApp',()=>b.mobile?wa(b.mobile,b,true):alert('Is bill mein number nahi hai.')),el('button','PDF raseed',()=>pdfBill(b)));det.append(x);
  h.onclick=()=>{det.hidden=!det.hidden};r.append(h,det);return r}
$('hd').oninput=$('hd').onchange=$('hn').oninput=renderHist;

// ---- Excel (CSV) files ----
const qv=v=>'"'+String(v??'').replace(/"/g,'""')+'"';
function dl(name,rows){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+rows.map(r=>r.map(qv).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}));a.download=name;a.click()}
const dstr=t=>{const d=new Date(t);return String(d.getDate()).padStart(2,'0')+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+d.getFullYear()};
const tstr=t=>new Date(t).toLocaleTimeString('en-IN',{hour:'2-digit',minute:'2-digit'});
$('hexp').onclick=()=>{const l=histFiltered().reverse();if(!l.length)return alert('Download karne ke liye koi bill nahi hai.');
  dl('veena-bills-'+ymd(Date.now())+'.csv',[['Bill No','Tarikh','Samay','Mobile','Payment','Saaman','Discount (Rs)','Kul rakam (Rs)'],
   ...l.map(b=>[b.no||'',dstr(b.time),tstr(b.time),b.mobile||'',b.mode||'Cash',b.items.map(i=>i.name+' x'+i.qty+' @'+i.price).join('; '),b.discount||0,b.total]),
   ['','','','','','KUL ('+l.length+' bill)','',l.reduce((t,b)=>t+b.total,0)]])};
$('sexp').onclick=()=>{if(!db.products.length)return alert('Abhi koi product nahi hai.');
  dl('veena-stock-'+ymd(Date.now())+'.csv',[['Saaman','Rate (Rs)','Barcode','Stock','Stock ki keemat (Rs)'],
   ...db.products.map(p=>[p.name,p.price,p.code,p.stock===null?'':p.stock,p.stock===null?'':p.price*p.stock])])};

// ---- sale report ----
let lastRep=null;
const fd=s=>s.split('-').reverse().join('-');
const hr=h=>new Date(2000,0,1,h).toLocaleTimeString('en-IN',{hour:'numeric',hour12:true});
function calcReport(from,to){
  const l=db.bills.filter(b=>{const d=ymd(b.time);return d>=from&&d<=to}), it={}, md={}, hrs={}, cu=new Set();
  l.forEach(b=>{b.items.forEach(i=>{const o=it[i.name]||(it[i.name]={q:0,a:0});o.q+=i.qty;o.a+=i.qty*i.price});
    const m=b.mode||'Cash',o=md[m]||(md[m]={n:0,a:0});o.n++;o.a+=b.total;const h=new Date(b.time).getHours();hrs[h]=(hrs[h]||0)+b.total;if(b.mobile)cu.add(b.mobile)});
  const tot=l.reduce((t,b)=>t+b.total,0), disc=l.reduce((t,b)=>t+(+b.discount||0),0), qty=Object.values(it).reduce((t,o)=>t+o.q,0), gross=Object.values(it).reduce((t,o)=>t+o.a,0);
  const bh=Object.entries(hrs).sort((a,b)=>b[1]-a[1])[0];
  return{from,to,l,tot,
    sum:[['Kul bill',l.length],['Kul sale (Rs)',tot.toFixed(2)],['Discount diya (Rs)',disc.toFixed(2)],['Bika saaman (matra)',+qty.toFixed(3)],['Ek bill ka average (Rs)',l.length?(tot/l.length).toFixed(2):'0.00'],['Alag grahak',cu.size],['Sabse zyada bikri ka samay',bh?hr(+bh[0])+' - '+hr((+bh[0]+1)%24):'-']],
    pay:Object.entries(md).sort((a,b)=>b[1].a-a[1].a).map(([k,o])=>[k,o.n,o.a.toFixed(2)]),
    items:Object.entries(it).sort((a,b)=>b[1].a-a[1].a).map(([k,o])=>[k,+o.q.toFixed(3),o.a.toFixed(2),gross?(o.a/gross*100).toFixed(1)+'%':'0%']),
    bills:l.map(b=>[b.no||'',dstr(b.time)+' '+tstr(b.time),b.mobile||'',b.mode||'Cash',b.items.map(i=>i.name+' x'+i.qty).join('; '),(+b.discount||0).toFixed(2),(+b.total).toFixed(2)])}}
function tbl(head,rows,right){const t=document.createElement('table'),h=document.createElement('tr');
  head.forEach((x,i)=>{const c=el('th',x);if(right.includes(i))c.className='r';h.append(c)});t.append(h);
  rows.forEach(r=>{const tr=document.createElement('tr');r.forEach((v,i)=>{const c=el('td',String(v));if(right.includes(i))c.className='r';tr.append(c)});t.append(tr)});return t}
function showReport(from,to){
  const R=lastRep=calcReport(from,to), per=from===to?fd(from):fd(from)+' se '+fd(to);
  const parts=[el('h2','Veena Traders'),el('p','Sale report: '+per+'  |  Banayi gayi: '+when(Date.now()))];
  if(!R.l.length)parts.push(el('p','Is dauran koi bill nahi hua.'));
  else parts.push(el('h3','Saar'),tbl(['Vivaran','Matra'],R.sum,[1]),el('h3','Payment ke hisaab se'),tbl(['Tareeka','Bill','Rakam (Rs)'],R.pay,[1,2]),
    el('h3','Saaman ke hisaab se'),tbl(['Saaman','Matra','Rakam (Rs)','Hissa'],R.items,[1,2,3]),el('h3','Bill-wise'),tbl(['No','Samay','Mobile','Payment','Saaman','Disc','Kul'],R.bills,[5,6]));
  $('repbody').replaceChildren(...parts);$('repview').hidden=false;$('repview').scrollTop=0}
$('rgo').onclick=()=>{const f=$('rf').value,t=$('rt').value;if(!f||!t)return alert('Se aur Tak dono date chunein.');if(f>t)return alert('"Se" date "Tak" se pehle ki honi chahiye.');showReport(f,t)};
$('rtoday').onclick=()=>{$('rf').value=$('rt').value=ymd(Date.now())};
$('rweek').onclick=()=>{$('rt').value=ymd(Date.now());$('rf').value=ymd(Date.now()-6*864e5)};
$('rmonth').onclick=()=>{const n=new Date();$('rf').value=ymd(new Date(n.getFullYear(),n.getMonth(),1));$('rt').value=ymd(Date.now())};
$('rtoday').click();
$('repclose').onclick=()=>{$('repview').hidden=true};
$('reppdf').onclick=()=>window.print();
$('repcsv').onclick=()=>{const R=lastRep;if(!R||!R.l.length)return alert('Is dauran koi bill nahi hai.');
  dl('veena-report-'+R.from+(R.from===R.to?'':'_se_'+R.to)+'.csv',[['VEENA TRADERS - SALE REPORT'],['Period',R.from===R.to?fd(R.from):fd(R.from)+' se '+fd(R.to)],[],
   ['SAAR'],['Vivaran','Matra'],...R.sum,[],['PAYMENT KE HISAAB SE'],['Tareeka','Bill','Rakam (Rs)'],...R.pay,[],
   ['SAAMAN KE HISAAB SE'],['Saaman','Matra','Rakam (Rs)','Hissa'],...R.items,[],['BILL-WISE'],['Bill No','Samay','Mobile','Payment','Saaman','Discount (Rs)','Kul rakam (Rs)'],...R.bills,['','','','','KUL','',R.tot.toFixed(2)]])};

// ---- udhaar (pending payments) ----
let uEdit=null,uFil='all';
const today0=()=>ymd(Date.now());
const udLeft=u=>Math.max(0,(+u.amount||0)-(u.pays||[]).reduce((t,p)=>t+(+p.amt||0),0));
const udState=u=>{const l=udLeft(u);if(l<=0)return'done';if(u.promise&&u.promise<today0())return'late';if(u.promise&&u.promise<=ymd(Date.now()+864e5))return'today';return u.promise?'wait':'none'};
function udSave(u){if(fs){fs.collection('udhaar').doc(String(u.id)).set(JSON.parse(JSON.stringify(u))).catch(e=>alert('Cloud mein save nahi hua: '+e.message))}else{const i=db.udhaar.findIndex(x=>x.id===u.id);if(i<0)db.udhaar.push(u);else db.udhaar[i]=u}}
function udDel(u){if(fs)fs.collection('udhaar').doc(String(u.id)).delete().catch(e=>alert(e.message));else db.udhaar=db.udhaar.filter(x=>x.id!==u.id)}
function udMsg(u,kind){
  const left=udLeft(u).toFixed(2),d=u.date?fd(u.date):'';
  if(kind==='thanks')return 'Namaste '+u.name+' ji, Veena Traders mein aapka udhaar chuka diya gaya hai. Dhanyavaad!';
  return 'Namaste '+u.name+' ji,\nVeena Traders mein aapka Rs '+left+' baaki hai'+(d?' ('+d+' ka)':'')+'.\n'+(u.promise?'Aapne '+fd(u.promise)+' tak dene ko kaha tha. ':'')+'Kripya batayein kab tak jama karenge. Dhanyavaad.'}
function udSend(u,kind){if(!/^[6-9]\d{9}$/.test(u.mobile||''))return alert('Is grahak ka sahi mobile number nahi hai. Edit karke number daalein.');
  window.open('https://wa.me/'+waNo(u.mobile)+'?text='+encodeURIComponent(udMsg(u,kind)),'_blank');
  u.reminded=(u.reminded||[]).concat([Date.now()]).slice(-30);udSave(u);renderUdh()}
function udForm(u){uEdit=u;$('uformh').textContent=u?'Udhaar badlein: '+u.name:'Naya udhaar';
  $('un').value=u?u.name:'';$('um').value=u?u.mobile:'';$('ua').value=u?u.amount:'';$('ud').value=u?u.date||'':today0();$('up').value=u?u.promise||'':'';$('unote').value=u?u.note||'':'';
  $('uform').hidden=false;$('uform').scrollIntoView()}
$('uadd').onclick=()=>udForm(null);
$('ucancel').onclick=()=>{$('uform').hidden=true;uEdit=null};
$('usave').onclick=()=>{
  const name=$('un').value.trim(),mobile=$('um').value.trim(),amount=parseFloat($('ua').value);
  if(!name)return alert('Grahak ka naam likhein.');
  if(!/^[6-9]\d{9}$/.test(mobile))return alert('Sahi 10 ank ka mobile number likhein.');
  if(!(amount>0))return alert('Baaki rakam sahi likhein.');
  const u=uEdit||{id:Date.now(),pays:[],created:Date.now(),by:role};
  Object.assign(u,{name,mobile,amount,date:$('ud').value,promise:$('up').value,note:$('unote').value.trim()});
  udSave(u);$('uform').hidden=true;uEdit=null;renderUdh()};
$('um').oninput=()=>{$('um').value=$('um').value.replace(/\D/g,'')};
$('usq').oninput=()=>renderUdh();
document.querySelectorAll('#ufil button').forEach(b=>b.onclick=()=>{uFil=b.dataset.f;renderUdh()});
function udCard(u){
  const st=udState(u),left=udLeft(u),c=el('div','');c.className='ucard '+(st==='late'?'late':st==='done'?'ok':'');
  const top=el('div','');top.className='top';top.append(el('span',u.name),el('span',fmt(left)));top.lastChild.className='amt';
  const tg={late:['Der ho gayi','late'],today:['Aaj/kal dena hai',''],wait:['Vaada: '+(u.promise?fd(u.promise):''),''],none:['Tarikh nahi li',''],done:['Chuka diya','ok']}[st];
  const t=el('span',tg[0]);t.className='tag '+tg[1];const meta=el('small','');meta.append(t);
  c.append(top,el('small',u.mobile+(u.date?'  |  Udhaar: '+fd(u.date):'')+'  |  Kul: '+fmt(u.amount)),meta);
  if(u.note)c.append(el('small','Note: '+u.note));
  if((u.reminded||[]).length)c.append(el('small',u.reminded.length+' baar reminder bheja, aakhri: '+when(u.reminded[u.reminded.length-1])));
  const det=el('div','');det.id='uhist';det.hidden=true;
  (u.pays||[]).forEach(p=>det.append(el('p','Jama: '+fmt(p.amt)+'  ('+when(p.time)+')'+(p.note?' '+p.note:''))));
  if(!(u.pays||[]).length)det.append(el('p','Abhi tak kuch jama nahi hua.'));
  const r1=el('div','');r1.className='row';
  if(left>0){const w=el('button','WhatsApp reminder',()=>udSend(u,'remind'));w.className='p';r1.append(w)}
  r1.append(Object.assign(el('button','Call karein',()=>{if(!/^[6-9]\d{9}$/.test(u.mobile||''))return alert('Sahi mobile number nahi hai.');location.href='tel:+91'+u.mobile}),{}));
  r1.append(el('button','Paisa mila',()=>{
    const v=parseFloat(prompt('Kitna paisa mila? (baaki: '+left.toFixed(2)+')',left.toFixed(2)));
    if(!(v>0))return;if(v>left+0.001&&!confirm('Yeh baaki se zyada hai. Phir bhi jodein?'))return;
    u.pays=(u.pays||[]).concat([{time:Date.now(),amt:v}]);udSave(u);renderUdh();
    if(udLeft(u)<=0&&confirm('Poora chuk gaya. Grahak ko dhanyavaad ka WhatsApp bhejein?'))udSend(u,'thanks')}));
  const r2=el('div','');r2.className='row';
  r2.append(el('button','Vaada tarikh',()=>{const v=prompt('Grahak ne kab tak dene ko kaha? (saal-mahina-din, jaise '+ymd(Date.now()+2*864e5)+')\nHatane ke liye khaali chhodein',u.promise||'');
    if(v===null)return;const s=v.trim();if(s&&!/^\d{4}-\d{2}-\d{2}$/.test(s))return alert('Tarikh aise likhein: 2026-12-25');u.promise=s;udSave(u);renderUdh()}),
   el('button','Hisaab',()=>{det.hidden=!det.hidden}),el('button','Edit',()=>udForm(u)),
   el('button','Hatayein',()=>{if(confirm(u.name+' ka udhaar hatayein?')){udDel(u);renderUdh()}}));
  c.append(det,r1,r2);return c}
function renderUdh(){if(tab!=='udh')return;
  if(!$('ulist'))return;const all=db.udhaar,open=all.filter(u=>udLeft(u)>0),late=open.filter(u=>udState(u)==='late'),soon=open.filter(u=>udState(u)==='today');
  const C=[['Kul baaki',fmt(open.reduce((t,u)=>t+udLeft(u),0))],['Grahak jinka baaki',open.length],['Der ho gayi',late.length],['Aaj/kal dena hai',soon.length]];
  $('ucards').replaceChildren(...C.map(([a,b])=>{const c=el('div','');c.className='card';c.append(el('small',a),el('b',String(b)));return c}));
  document.querySelectorAll('#ufil button').forEach(b=>b.classList.toggle('p',b.dataset.f===uFil));
  const q=$('usq').value.toLowerCase(),ord={late:0,today:1,none:2,wait:3,done:4};
  const l=all.filter(u=>(u.name+' '+u.mobile).toLowerCase().includes(q)).filter(u=>{const s=udState(u);return uFil==='all'?true:uFil==='late'?s==='late':uFil==='today'?s==='today':uFil==='none'?s==='none':s==='done'})
    .sort((a,b)=>ord[udState(a)]-ord[udState(b)]||(a.promise||'9').localeCompare(b.promise||'9'));
  $('ulist').replaceChildren(...(l.length?l.map(udCard):[el('p','Koi udhaar nahi mila. Upar "Naya udhaar jodein" dabayein.')]))}
$('gohist').onclick=()=>show('hist');$('goudh').onclick=()=>show('udh');

// ================= MAAL KI LIST (low stock -> supplier-wise order list) =================
function ordItems(){return db.products.filter(p=>p.stock!==null&&p.stock<=lvl(p)).map(p=>({p,need:Math.max(1,Math.ceil(lvl(p)*2-p.stock))}))}
function ordGroups(){const g={};ordItems().forEach(o=>{const k=(o.p.supplier||'').trim()||'Supplier nahi bhara';(g[k]=g[k]||[]).push(o)});return g}
function ordText(name,list){return 'Namaste'+(name&&name!=='Supplier nahi bhara'?' '+name:'')+', Veena Traders ko ye maal chahiye:\n'+list.map(o=>'- '+o.p.name+': '+(+o.need.toFixed(3))).join('\n')+'\nKripya kab tak mil jayega bataiye. Dhanyavaad.'}
function renderOrd(){if(tab!=='ord')return;
  if(!$('ordlist'))return;const g=ordGroups(),n=ordItems().length;
  $('ordsum').textContent=n?n+' saaman ka stock kam hai. Jitna likha hai wo lagbhag 2 guna stock rakhne ke hisaab se hai, aap badal sakte hain.':'Abhi sab saaman ka stock theek hai.';
  $('ordlist').replaceChildren(...Object.entries(g).map(([name,list])=>{
    const c=el('div','');c.className='sup';c.append(el('b',name));
    list.forEach(o=>{const row=el('p','');const l=el('span',o.p.name+'  (bacha: '+o.p.stock+')');const i=document.createElement('input');i.type='number';i.value=+o.need.toFixed(3);i.setAttribute('inputmode','decimal');
      i.oninput=()=>{const v=parseFloat(i.value);o.need=v>0?v:0};row.append(l,i);c.append(row)});
    const x=el('div','');x.className='row';
    x.append(el('button','Is supplier ko WhatsApp',()=>{const l=list.filter(o=>o.need>0);if(!l.length)return alert('Koi matra nahi likhi.');
      const sp=db.suppliers&&db.suppliers[name];let no=prompt('Supplier ka WhatsApp number (10 ank)',sp||'');if(no===null)return;no=no.trim();
      if(!/^[6-9]\d{9}$/.test(no))return alert('10 ank ka sahi number likhein.');
      if(name!=='Supplier nahi bhara'){db.suppliers=db.suppliers||{};db.suppliers[name]=no;if(fs)fs.doc('meta/settings').set({suppliers:db.suppliers},{merge:true});else store()}
      window.open('https://wa.me/'+waNo(no)+'?text='+encodeURIComponent(ordText(name,l)),'_blank')}));
    c.append(x);return c}))}
$('goreorder').onclick=()=>show('ord');$('ordback').onclick=()=>show('stock');
$('ordall').onclick=()=>{const all=ordItems();if(!all.length)return alert('Abhi koi saaman kam nahi hai.');const t=Object.entries(ordGroups()).map(([n,l])=>n+':\n'+l.map(o=>'- '+o.p.name+': '+(+o.need.toFixed(3))).join('\n')).join('\n\n');
  const mg=localStorage.getItem('veena_mgr_wa');if(!mg)return alert('Pehle Home > Settings mein apna WhatsApp number save karein.');
  window.open('https://wa.me/'+waNo(mg)+'?text='+encodeURIComponent('Veena Traders - Maal ki list\n\n'+t),'_blank')};
// alert on bill: if stock crossed below level, tell the biller
function lowAfterBill(items){const hit=[];items.forEach(i=>{const p=byId(i);if(p&&p.stock!==null&&p.stock<=lvl(p))hit.push(p.name+' ('+p.stock+')')});
  if(hit.length)setTimeout(()=>alert('Dhyan dein, in saaman ka stock kam ho gaya:\n'+hit.join(', ')+'\nManager ko batayein.'),400)}

// ================= MUNAFA =================
function profit(from,to){
  const l=db.bills.filter(b=>{const d=ymd(b.time);return d>=from&&d<=to}),m={};let sale=0,prof=0,known=0,unk=0,disc=0;
  l.forEach(b=>{disc+=(+b.discount||0);b.items.forEach(i=>{const p=byId(i),c=p&&p.cost!=null?+p.cost:null,rev=i.qty*i.price,o=m[i.name]||(m[i.name]={q:0,rev:0,cost:0,ok:true});
    o.q+=i.qty;o.rev+=rev;sale+=rev;if(c===null){o.ok=false;unk+=rev}else{o.cost+=i.qty*c;known+=rev;prof+=rev-i.qty*c}})});
  return{l,sale,prof,known,unk,disc,net:prof-disc,rows:Object.entries(m).map(([k,o])=>({k,...o,gain:o.ok?o.rev-o.cost:null})).sort((a,b)=>(b.gain??-1e9)-(a.gain??-1e9))}}
function renderProf(){if(tab!=='prof')return;
  if(!$('pcards'))return;const f=$('pf').value||ymd(Date.now()-29*864e5),t=$('pt').value||ymd(Date.now()),R=profit(f,t);
  const mg=R.known?(R.prof/R.known*100).toFixed(1)+'%':'-';
  const C=[['Kul munafa (discount ke baad)',fmt(R.net)],['Kul bikri',fmt(R.sale)],['Munafa (margin)',mg],['Discount diya',fmt(R.disc)]];
  if(R.unk>0)C.push(['Kharid rate nahi bhara (bikri)',fmt(R.unk)]);
  $('pcards').replaceChildren(...C.map(([a,b])=>{const c=el('div','');c.className='card';c.append(el('small',a),el('b',String(b)));return c}));
  $('plist').replaceChildren(...(R.rows.length?R.rows.map(o=>{const c=el('div','');c.className='srow';const info=el('div',o.k);info.className='info';
    const tg=el('span',o.gain===null?'Rate nahi bhara':'Munafa '+fmt(o.gain));tg.className='pf '+(o.gain===null?'':o.gain>=0?'g':'r');
    info.append(document.createElement('br'),el('small','Bika: '+(+o.q.toFixed(3))+'  |  Bikri: '+fmt(o.rev)),document.createElement('br'),tg);c.append(info);return c}):[el('p','Is dauran koi bikri nahi hui.')]))}
$('goprof').onclick=()=>{if(!$('pf').value){$('pt').value=ymd(Date.now());$('pf').value=ymd(Date.now()-29*864e5)}show('prof')};
$('pf').oninput=$('pt').oninput=renderProf;
$('p7').onclick=()=>{$('pt').value=ymd(Date.now());$('pf').value=ymd(Date.now()-6*864e5);renderProf()};
$('p30').onclick=()=>{$('pt').value=ymd(Date.now());$('pf').value=ymd(Date.now()-29*864e5);renderProf()};
$('pm').onclick=()=>{const n=new Date();$('pf').value=ymd(new Date(n.getFullYear(),n.getMonth(),1));$('pt').value=ymd(Date.now());renderProf()};


function pdfBill(b){
  const d=$('pdfrec');d.replaceChildren();
  const im=new Image();im.src='logo.png';d.append(im,el('h2','Veena Traders'),el('p','Bill No: '+(b.no||'-')+'   |   '+when(b.time)),el('p',b.mobile?'Mobile: '+b.mobile:''));
  const t=document.createElement('table');
  b.items.forEach(i=>{const tr=document.createElement('tr'),a=el('td',i.name+'  ('+i.qty+' x '+i.price+')'),c=el('td',(i.qty*i.price).toFixed(2));c.className='r';tr.append(a,c);t.append(tr)});
  if(b.discount){const tr=document.createElement('tr'),a=el('td','Discount'),c=el('td','-'+(+b.discount).toFixed(2));c.className='r';tr.append(a,c);t.append(tr)}
  const tt=document.createElement('tr');tt.className='t';const a=el('td','Kul'),c=el('td','Rs '+(+b.total).toFixed(2));c.className='r';tt.append(a,c);t.append(tt);
  d.append(t,el('p','Payment: '+(b.mode||'Cash')),el('p','Aapka bahut dhanyavaad!'));
  d.hidden=false;document.body.classList.add('pdfmode');
  const done=()=>{document.body.classList.remove('pdfmode');d.hidden=true;window.removeEventListener('afterprint',done)};
  window.addEventListener('afterprint',done);
  const go=()=>setTimeout(()=>window.print(),150);im.complete?go():(im.onload=go,im.onerror=go)}
// ================= WHATSAPP RASEED (nice receipt) =================
function niceMsg(b){
  const L=['*VEENA TRADERS*','Bill No: '+(b.no||'-'),'Tarikh: '+when(b.time),'---------------------------'];
  b.items.forEach(i=>L.push(i.name+'\n   '+i.qty+' x '+i.price+' = Rs '+(i.qty*i.price).toFixed(2)));
  L.push('---------------------------');if(b.discount)L.push('Discount: -Rs '+(+b.discount).toFixed(2));
  L.push('*Kul: Rs '+(+b.total).toFixed(2)+'*','Payment: '+(b.mode||'Cash'),'','Aapka bahut dhanyavaad! Phir padhariye.');return L.join('\n')}
$('hclear').onclick=()=>{$('hd').value=$('hn').value='';renderHist()};
$('mgsave').onclick=()=>{const v=$('mgwa').value.trim();if(!/^[6-9]\d{9}$/.test(v))return alert('10 ank ka sahi number likhein.');localStorage.setItem('veena_mgr_wa',v);if(fs)fs.doc('meta/settings').set({mgrWa:v},{merge:true});alert('Manager ka number save ho gaya.')};
$('mgwa').value=localStorage.getItem('veena_mgr_wa')||'';
$('backup').onclick=()=>{if(window.Android)return Android.backup(JSON.stringify(db));const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(db)],{type:'application/json'}));a.download='veena-backup.json';a.click()};
$('restore').onchange=async e=>{try{const d=JSON.parse(await e.target.files[0].text());if(!Array.isArray(d.products)||!Array.isArray(d.bills))throw 0;if(confirm('Abhi ka data badal jayega. Theek hai?')){if(fs){uploadAll(d).then(()=>alert('Backup cloud par chadh gaya.')).catch(e=>alert(e.message))}else{db={cart:[],...d};fix();canSave=true;render()}}}catch(x){alert('Yeh backup file sahi nahi hai.')}};
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js');
// ---- login ----
const PK='veena_pin';let pinHash=localStorage.getItem('veena_pinh');
async function sha(s){try{const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('veena:'+s));return[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('')}catch(e){return 'plain:'+s}}
async function pinOk(v){if(pinHash)return(await sha(v))===pinHash;return v===(localStorage.getItem(PK)||'1234')}
function enter(r){role=r;localStorage.setItem('veena_role',r);document.body.classList.toggle('staff',r==='staff');
  $('login').hidden=true;$('hdr').hidden=false;$('app').hidden=false;$('nav').hidden=r!=='manager';$('pin').value='';show(r==='manager'?'home':'bill')}
function leave(){stop();localStorage.removeItem('veena_role');role=null;$('app').hidden=true;$('hdr').hidden=true;$('nav').hidden=true;$('login').hidden=false;$('pinbox').hidden=true;$('pinmsg').textContent=''}
$('asStaff').onclick=()=>enter('staff');
$('asMgr').onclick=()=>{$('pinbox').hidden=false;$('pin').focus()};
$('pinBack').onclick=()=>{$('pinbox').hidden=true;$('pin').value='';$('pinmsg').textContent=''};
$('pinGo').onclick=async()=>{if(await pinOk($('pin').value))enter('manager');else{$('pinmsg').textContent='PIN galat hai.';$('pin').value=''}};
$('pin').onkeydown=e=>{if(e.key==='Enter')$('pinGo').click()};
$('logout').onclick=()=>{if(db.cart.length&&!confirm('Bill adhoora hai. Phir bhi logout karein?'))return;leave()};
$('setpin').onclick=async()=>{if(role!=='manager')return;const p=$('newpin').value.trim();if(!/^\d{4,}$/.test(p))return alert('PIN kam se kam 4 ank ka hona chahiye.');pinHash=await sha(p);localStorage.setItem('veena_pinh',pinHash);localStorage.removeItem(PK);if(fs)fs.doc('meta/settings').set({pinHash},{merge:true});$('newpin').value='';alert('Naya PIN save ho gaya.')};

// ---- cloud (Firebase) ----
let fs=null;
const cdoc=p=>JSON.parse(JSON.stringify({cost:p.cost===undefined?null:p.cost,supplier:p.supplier||'',rl:p.rl===undefined?null:p.rl,name:p.name,price:p.price,code:p.code||'',stock:p.stock===undefined?null:p.stock,img:p.img||null,embs:(p.embs||[]).map(v=>({v}))}));
function setStat(t){const e=$('cstat');if(e)e.textContent=t}
async function uploadAll(d){
  const ops=[];(d.products||[]).forEach((p,i)=>ops.push(['products',String(p.id||Date.now()+i),cdoc(p)]));
  (d.bills||[]).forEach((b,i)=>ops.push(['bills',(b.time||Date.now())+'-m'+i,JSON.parse(JSON.stringify(b))]));(d.udhaar||[]).forEach(u=>ops.push(['udhaar',String(u.id),JSON.parse(JSON.stringify(u))]));
  for(let i=0;i<ops.length;i+=400){const bt=fs.batch();ops.slice(i,i+400).forEach(([c,id,x])=>bt.set(fs.collection(c).doc(id),x));await bt.commit()}
  return ops.length}
$('migBtn').onclick=async()=>{
  const L=JSON.parse(localStorage.getItem('veena')||'null');if(!L||!fs)return;const b=$('migBtn');b.disabled=true;b.textContent='Bhej raha hoon...';
  try{const n=await uploadAll(L),st={},op=localStorage.getItem(PK),w=localStorage.getItem('veena_mgr_wa');
    if(op)st.pinHash=await sha(op);if(w)st.mgrWa=w;if(Object.keys(st).length)await fs.doc('meta/settings').set(st,{merge:true});
    localStorage.setItem('veena_migrated','1');alert(n+' cheezein cloud par chali gayi. Ab sab phone par dikhengi.');render()}
  catch(e){alert('Nahi gaya: '+e.message+'. Internet check karke dobara dabayein.')}
  b.disabled=false;b.textContent='Cloud par bhejein'};
function cloudInit(){
  if(!CLOUD){setStat('(cloud band)');return}
  firebase.initializeApp(window.VEENA_FIREBASE);fs=firebase.firestore();
  fs.enablePersistence({synchronizeTabs:true}).catch(()=>{});
  fs.collection('products').onSnapshot(s=>{
    db.products=s.docs.map(d=>{const x=d.data();return{...x,id:Number(d.id),embs:(x.embs||[]).map(e=>e.v)}});fix();
    setStat(s.metadata.fromCache?'○ Offline':'● Online');if(tab==='bill'&&db.products.some(p=>p.embs.length))preloadAI();renderSoon()},()=>setStat('○ Offline'));
  fs.collection('bills').orderBy('time','desc').limit(500).onSnapshot(s=>{db.bills=s.docs.map(d=>({...d.data(),id:d.id})).reverse();fix();renderSoon()},()=>{});
  fs.collection('udhaar').onSnapshot(s=>{db.udhaar=s.docs.map(d=>({...d.data(),id:Number(d.id)}));renderSoon()},()=>{});
  fs.doc('meta/settings').onSnapshot(s=>{const x=s.data()||{};
    if(x.pinHash){pinHash=x.pinHash;localStorage.setItem('veena_pinh',pinHash)}
    if(x.suppliers){db.suppliers=x.suppliers}
    if(x.mgrWa){localStorage.setItem('veena_mgr_wa',x.mgrWa);$('mgwa').value=x.mgrWa}},()=>{})}
cloudInit();
const saved=localStorage.getItem('veena_role');if(saved)enter(saved);
window.__veena=1;
