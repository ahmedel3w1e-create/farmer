const $ = id => document.getElementById(id);
const normalize = s => String(s).normalize('NFC').replace(/[\u064B-\u065F\u0670]/g,'').replace(/[أإآ]/g,'ا').replace(/ى/g,'ي').toLowerCase();
const esc = s => String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let subjects = structuredClone(window.INITIAL_SUBJECTS), urls = [], current = 'home', query = '', adminPassword = '', readerVersion = 0;
const art = `<svg class="art" viewBox="0 0 260 190" aria-hidden="true">
<ellipse cx="130" cy="167" rx="102" ry="13" fill="#abc9aa"/>
<g stroke="#456b55" stroke-width="2.5" stroke-linejoin="round">
<path d="M42 129 L167 105 224 126 99 153Z" fill="#76a58a"/><path d="M42 129V143L99 165V153Z" fill="#f5e7c7"/><path d="M99 153L224 126V139L99 165Z" fill="#59836d"/>
<path d="M48 103L163 79 211 99 96 125Z" fill="#e5b974"/><path d="M48 103V116L96 137V125Z" fill="#fff0d1"/><path d="M96 125L211 99V112L96 137Z" fill="#c99651"/>
<path d="M60 77L168 55 205 74 95 98Z" fill="#8eb5aa"/><path d="M60 77V91L95 110V98Z" fill="#f6e9cc"/><path d="M95 98L205 74V87L95 110Z" fill="#65958a"/>
<path d="M115 32Q88 16 64 32L64 67Q90 54 115 73Q142 55 170 65V30Q143 18 115 32Z" fill="#fff6dc"/><path d="M115 32V73" fill="none"/>
<path d="M73 41Q89 34 105 43M73 49Q89 42 105 51M126 42Q144 32 160 39M126 50Q144 40 160 47" fill="none" stroke="#a9a47f"/>
</g><g fill="#709d79"><path d="M210 74Q204 42 225 31Q234 52 210 74Z"/><path d="M210 75Q189 59 193 45Q213 48 210 75Z"/></g><path d="M210 78L222 40" stroke="#456b55" stroke-width="2" fill="none"/>
</svg>`;
function notify(msg){$('toast').textContent=msg;$('toast').style.display='block';clearTimeout(notify.timer);notify.timer=setTimeout(()=>$('toast').style.display='none',2600);}
function nav(){
 $('nav').innerHTML=[{id:'home',name:'الرئيسية',icon:'⌂'},...subjects].map(s=>`<a href="#${esc(s.id)}" class="${current===s.id?'active':''}"><span>${s.icon}</span>${esc(s.name)}</a>`).join('');
}
function route(){
 const id=location.hash.slice(1)||'home';current=subjects.some(s=>s.id===id)?id:'home';query='';render();
}
function render(){
 nav();const s=subjects.find(x=>x.id===current);
 $('crumb').textContent=s?'المكتبة / '+s.name:'المكتبة / الرئيسية';
 if(!s){
  const count=subjects.reduce((n,x)=>n+x.files.length,0);
  $('content').innerHTML=`<section class="hero"><div class="hero-text"><span class="eyebrow">✦ مكتبتك الدراسية</span><h1>أهلًا بك في رِواق</h1><p>كل موادك ومحاضراتك وأسئلتك في مكان واحد. اختار المادة وابدأ مذاكرتك.</p><div class="stats"><span>▦ ${subjects.length} مواد</span><span>▤ ${count} ملف PDF</span></div></div>${art}</section>
  <div class="section-head"><h2>المواد الدراسية</h2><input class="search" id="search" placeholder="ابحث عن مادة أو ملف..." aria-label="البحث"></div><div id="results"></div>`;
 }else{
  $('content').innerHTML=`<a class="back" href="#home">→ العودة للمكتبة</a><div class="subject-title"><span class="card-icon ${s.color}" style="margin:0">${s.icon}</span><div><h1>${esc(s.name)}</h1><span class="muted">${s.files.length} ملف PDF</span></div></div>
  <div class="section-head"><h2>ملفات المادة</h2><input class="search" id="search" placeholder="ابحث في ملفات المادة..." aria-label="البحث"></div><div id="results"></div>`;
 }
 $('search').addEventListener('input',e=>{query=normalize(e.target.value.trim());results();});results();
}
function results(){
 const s=subjects.find(x=>x.id===current);
 if(!s){
  const list=subjects.filter(x=>normalize(x.name+' '+x.files.map(f=>f.name).join(' ')).includes(query));
  $('results').innerHTML=list.length?`<div class="grid">${list.map(x=>`<a class="card" href="#${esc(x.id)}"><div class="card-icon ${x.color}">${x.icon}</div><h3>${esc(x.name)}</h3><div class="card-foot"><span>${x.files.length} ملف PDF</span><span class="arrow">←</span></div></a>`).join('')}</div>`:'<div class="empty">لا توجد نتائج مطابقة.</div>';
 }else{
  const list=s.files.map((f,i)=>({...f,i})).filter(f=>normalize(f.name).includes(query));
  $('results').innerHTML=list.length?`<div class="file-list">${list.map(f=>`<button class="file-row" data-index="${f.i}"><span class="pdf-icon">PDF</span><span class="file-name">${esc(f.name)}</span><span class="arrow">←</span></button>`).join('')}</div>`:'<div class="empty">لا توجد ملفات مطابقة. يمكنك إضافة ملفات من زر إضافة جديد.</div>';
  $('results').querySelectorAll('[data-index]').forEach(b=>b.onclick=()=>openReader(s.files[Number(b.dataset.index)]));
 }
}

const api='/.netlify/functions/library';
async function request(url,options){
 const r=await fetch(url,options);
 if(!r.ok){let message='تعذر الاتصال بالخادم';try{message=(await r.json()).error||message;}catch{}throw Error(message);}
 return r;
}
async function post(op,body){
 return request(api+'?op='+op,{method:'POST',headers:{'x-riwaq-password':adminPassword,'Content-Type':'application/json'},body:JSON.stringify(body||{})});
}
async function refreshLibrary(){
 const records=await (await request(api)).json();
 subjects=structuredClone(window.INITIAL_SUBJECTS);
 for(const r of records.filter(r=>r.type==='subject')){
  subjects.push({id:'s-'+r.id,name:r.name,icon:'📚',color:'mint',files:[]});
 }
 for(const r of records.filter(r=>r.type==='file')){
  const s=subjects.find(s=>s.id===r.subject);
  if(s)s.files.push({name:r.name,remote:r.id,parts:r.parts});
 }
 render();
}
async function openReader(f){
 const version=++readerVersion;
 $('readerTitle').textContent=f.name;$('openFile').removeAttribute('href');
 $('frame').src='about:blank';$('reader').showModal();
 try{
  let url=f.url;
  if(f.remote){
   $('readerTitle').textContent=f.name+' — جارٍ التحميل';
   const parts=[];
   for(let i=0;i<f.parts;i++){
    if(version!==readerVersion)return;
    parts.push(await (await request(api+'?id='+f.remote+'&part='+i)).arrayBuffer());
   }
   if(version!==readerVersion)return;
   url=URL.createObjectURL(new Blob(parts,{type:'application/pdf'}));urls.push(url);
  }
  $('readerTitle').textContent=f.name;$('frame').src=url;$('openFile').href=url;
 }catch(err){if(version===readerVersion){$('readerTitle').textContent=err.message;}}
}
$('reader').addEventListener('close',()=>{readerVersion++;$('frame').src='about:blank';urls.forEach(URL.revokeObjectURL);urls=[];});
function fields(){
 const isFile=$('kind').value==='file';$('fileFields').hidden=!isFile;$('subjectFields').hidden=isFile;
}

$('add').onclick=()=>{
 $('unlockForm').reset();$('lockError').textContent='';$('lock').showModal();$('password').focus();
};
$('unlockForm').onsubmit=async e=>{
 e.preventDefault();$('lockError').textContent='';
 adminPassword=$('password').value;
 try{
  await post('verify');$('lock').close();$('password').value='';openEditor();
 }catch(err){adminPassword='';$('lockError').textContent=err.message;}
};
function openEditor(){
 $('form').reset();$('error').textContent='';
 $('subjectSelect').innerHTML=subjects.map(s=>`<option value="${esc(s.id)}">${esc(s.name)}</option>`).join('');
 if(current!=='home')$('subjectSelect').value=current;
 fields();$('editor').showModal();
}
$('editor').addEventListener('close',()=>{adminPassword='';});
$('kind').onchange=fields;
document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>$(b.dataset.close).close());
$('form').onsubmit=async e=>{
 e.preventDefault();$('error').textContent='';
 const submit=$('form').querySelector('[type=submit]');submit.disabled=true;
 try{
  if($('kind').value==='subject'){
   const name=$('subjectName').value.trim();if(!name)throw Error('اكتب اسم المادة.');
   if(subjects.some(s=>s.name===name))throw Error('هذه المادة موجودة بالفعل.');
   await post('subject',{id:crypto.randomUUID(),name});
  }else{
   const subject=$('subjectSelect').value, files=[...$('files').files];
   if(!files.length)throw Error('اختر ملفًا واحدًا على الأقل.');
   if(files.some(f=>!f.name.toLowerCase().endsWith('.pdf')||f.size>100*1024*1024||!f.size))throw Error('اختر ملفات PDF حتى 100 ميجابايت للملف.');
   for(const f of files){
    const id=crypto.randomUUID(),size=2*1024*1024,parts=Math.ceil(f.size/size);
    for(let part=0;part<parts;part++){
     $('error').textContent='جارٍ رفع '+f.name+' ('+(part+1)+' / '+parts+')';
     await request(api+'?op=chunk&id='+id+'&part='+part,{method:'POST',headers:{'x-riwaq-password':adminPassword},body:f.slice(part*size,(part+1)*size)});
    }
    await post('finish',{id,subject,parts,name:f.name.replace(/\.pdf$/i,'')});
   }
  }
  await refreshLibrary();$('editor').close();notify('تم الحفظ على الخادم');
 }catch(err){$('error').textContent=err.message;}finally{submit.disabled=false;}
};
window.addEventListener('hashchange',route);
route();
refreshLibrary().catch(()=>notify('تعذر تحميل الإضافات من الخادم'));
