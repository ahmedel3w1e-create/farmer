const lib=window.LIBRARY;
const $=id=>document.getElementById(id);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm=v=>String(v??'').normalize('NFKC').replace(/[\u064B-\u065F\u0670\u200e\u200f\u202a-\u202e]/g,'').replace(/[أإآ]/g,'ا').replace(/ى/g,'ي').toLowerCase();
const state={seen:{},cards:{},last:null,theme:'light'};
try{Object.assign(state,JSON.parse(localStorage.getItem('riwaq-study-v1')||'{}'));}catch{}
function save(){try{localStorage.setItem('riwaq-study-v1',JSON.stringify(state));}catch{}}
function theme(){document.documentElement.dataset.theme=state.theme;}
function toggleTheme(){state.theme=state.theme==='dark'?'light':'dark';theme();save();}
$('theme').onclick=toggleTheme;$('mobileTheme').onclick=toggleTheme;theme();
const app=$('app');
const art=`<svg class="hero-art" viewBox="0 0 220 160" aria-hidden="true"><ellipse cx="110" cy="144" rx="95" ry="10" fill="#679477" opacity=".25"/><g stroke="#426851" stroke-width="2.5" stroke-linejoin="round"><path d="M25 116L143 92 197 111 77 139Z" fill="#78a587"/><path d="M25 116v13l52 23v-13Z" fill="#f8eacb"/><path d="M77 139l120-28v13L77 152Z" fill="#527b62"/><path d="M40 92l111-22 45 19-115 25Z" fill="#e7bc76"/><path d="M40 92v12l41 21v-11Z" fill="#f8eacb"/><path d="M81 114l115-25v12L81 125Z" fill="#bc965b"/><path d="M89 35Q65 18 42 33v39q24-12 47 6 25-19 50-8V31q-25-13-50 4Z" fill="#fff3d5"/><path d="M89 35v43M51 42q16-8 29 2m-29 8q16-8 29 2m19-11q15-9 30-3m-30 13q15-9 30-3" fill="none"/></g></svg>`;
function pages(s){return s.files.reduce((n,f)=>n+f.pages.length,0);}
function progress(s){const total=pages(s);const n=s.files.reduce((a,f)=>a+f.pages.filter((_,i)=>state.seen[f.url+'#'+i]).length,0);return {n,total,pct:total?Math.round(n*100/total):0};}
function route(){return location.hash.slice(1).split('/');}
function href(s,f=0,p=0,tab='read'){return '#s/'+s+'/'+f+'/'+p+'/'+tab;}
function nav(active){$('nav').innerHTML=[{id:'home',name:'الرئيسية',icon:'⌂'},...lib].map(s=>`<a href="${s.id==='home'?'#home':href(s.id)}" class="${s.id===active?'active':''}"><span>${s.icon}</span>${esc(s.name)}</a>`).join('');}
function home(){
 const all=lib.reduce((n,s)=>n+s.files.length,0), total=lib.reduce((n,s)=>n+pages(s),0);
 $('crumb').textContent='المكتبة / الرئيسية';
 app.innerHTML=`<section class="hero"><div><span class="eyebrow">✦ مكتبتك الدراسية</span><h1>أهلًا بك في رِواق</h1><p>اقرأ محاضراتك، راجع البطاقات واختبر نفسك في مكان واحد.</p><div class="stats"><span class="stat">${lib.length} مواد</span><span class="stat">${all} ملف PDF</span><span class="stat">${total} صفحة</span></div></div>${art}</section>
 <div class="section-head"><h2>المواد الدراسية</h2><input class="search" id="search" placeholder="ابحث في العناوين والمحتوى" aria-label="البحث"></div><div id="results"></div>`;
 if(state.last){const [s,f,p]=state.last;if(lib.some(x=>x.id===s&&x.files[f]?.pages[p]))app.querySelector('.hero').insertAdjacentHTML('afterend',`<div class="toolbar"><a class="action primary" href="${href(s,f,p)}">متابعة المذاكرة ←</a></div>`);}
 const render=()=>{const q=norm($('search').value.trim());if(q){search(q);return;}
 $('results').innerHTML=`<div class="grid">${lib.map(s=>{const x=progress(s);return `<a class="card" href="${href(s.id)}"><div class="icon">${s.icon}</div><h3>${esc(s.name)}</h3><div class="muted">${s.files.length} ملف دراسي</div><div class="progress"><span style="width:${x.pct}%"></span></div><div class="card-foot"><span>تمت مراجعة ${x.n} من ${x.total} صفحة</span><b>←</b></div></a>`;}).join('')}</div>`;};
 $('search').oninput=render;render();
}
function search(q){
 let matches=[];
 for(const s of lib)for(let f=0;f<s.files.length;f++){const d=s.files[f];for(let p=0;p<d.pages.length;p++){const page=d.pages[p];if(norm(s.name+' '+d.name+' '+page.search).includes(q))matches.push({s,f,p,d,page});}}
 $('results').innerHTML=matches.length?`<p class="muted">${matches.length} نتيجة، نعرض أول 60 صفحة</p><div class="stack">${matches.slice(0,60).map(({s,f,p,d,page})=>`<a class="result" href="${href(s.id,f,p)}"><b>${esc(d.name)}</b><span class="muted">${esc(s.name)} · صفحة ${p+1}</span><p class="excerpt">${page.text?esc(excerpt(page.text,q)):'مطابقة في النص المستخرج آليًا · راجع الصفحة الأصلية'}</p></a>`).join('')}</div>`:'<div class="empty">لا توجد نتائج مطابقة.</div>';
}
function excerpt(t,q){const i=norm(t).indexOf(q);return (i>80?'…':'')+t.slice(Math.max(0,i-80),Math.max(0,i-80)+260)+(t.length>260?'…':'');}
function subject(s,f,p,tab){
 const d=s.files[f];if(!d){home();return;}p=Math.max(0,Math.min(p,d.pages.length-1));
 $('crumb').textContent='المكتبة / '+s.name;
 const x=progress(s);
 app.innerHTML=`<a href="#home" class="back">→ العودة للمكتبة</a><div class="subject-header"><div class="icon">${s.icon}</div><div><h1>${esc(s.name)}</h1><p class="muted">تمت مراجعة ${x.n} من ${x.total} صفحة · ${x.pct}%</p></div></div>
 <label class="muted" for="fileSelect">الملف الدراسي</label><br><select class="file-select" id="fileSelect">${s.files.map((v,i)=>`<option value="${i}" ${i===f?'selected':''}>${esc(v.name)}</option>`).join('')}</select>
 <div class="tabs">${[['read','القراءة'],['cards','بطاقات المراجعة'],['quiz','اختبار تدريبي']].map(([id,name])=>`<button data-tab="${id}" class="${tab===id?'active':''}">${name}</button>`).join('')}</div><div id="workspace"></div>`;
 $('fileSelect').onchange=e=>location.hash=href(s.id,Number(e.target.value),0,tab);
 app.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>location.hash=href(s.id,f,p,b.dataset.tab));
 if(tab==='cards')deck(s,f,p);else if(tab==='quiz')quiz(s,f,p);else read(s,f,p);
}
function read(s,f,p){
 const d=s.files[f],page=d.pages[p],key=d.url+'#'+p;
 $('workspace').innerHTML=`<div class="reader-layout"><aside class="panel toc" aria-label="فهرس الصفحات"><b>فهرس الصفحات</b>${d.pages.map((_,i)=>`<button data-page="${i}" class="${i===p?'active':''}">صفحة ${i+1} ${state.seen[d.url+'#'+i]?'✓':''}</button>`).join('')}</aside>
 <article class="panel reading"><span class="pill">صفحة ${p+1} / ${d.pages.length}</span><h2>${esc(d.name)}</h2>
 <div class="toolbar"><a class="action primary" href="${esc(d.url)}#page=${p+1}" target="_blank" rel="noopener">فتح الصفحة الأصلية ↗</a><a class="action" href="${esc(d.url)}" download>تحميل PDF</a></div>
 ${page.notes?.length?`<h3>نقاط المراجعة</h3><div class="notes">${page.notes.map(n=>`<div><b>${esc(n.prompt)}</b><p>${esc(n.context)}</p></div>`).join('')}</div>`:''}
 ${page.text?`<div class="reading-text" dir="auto">${esc(page.text)}</div>`:'<p class="muted">هذه الصفحة مصورة. اعرض الأصل لقراءة الخط والرسومات بوضوح.</p>'}
 <details class="original" ${page.text?'':'open'}><summary>عرض الصفحة الأصلية داخل الموقع</summary><div class="pdf-view" data-src="${esc(d.url)}#page=${p+1}"></div></details>
 <div class="toolbar"><button class="action" id="mark">${state.seen[key]?'✓ تمت المراجعة':'تحديد كمُراجعة'}</button><button class="action" id="prev" ${p===0?'disabled':''}>السابق</button><button class="action" id="next" ${p===d.pages.length-1?'disabled':''}>التالي</button></div>
 <p class="notice">النص مستخرج آليًا من الملف. ارجع إلى الصفحة الأصلية للتحقق من الرموز والمعادلات أو النص غير الواضح.</p></article></div>`;
 $('workspace').querySelectorAll('[data-page]').forEach(b=>b.onclick=()=>location.hash=href(s.id,f,Number(b.dataset.page)));
 const details=$('workspace').querySelector('.original');const showOriginal=()=>{if(details.open&&!details.querySelector('iframe')){const box=details.querySelector('.pdf-view'),frame=document.createElement('iframe');frame.title='الصفحة الأصلية';frame.src=box.dataset.src;box.append(frame);}};details.ontoggle=showOriginal;showOriginal();
 $('mark').onclick=()=>{state.seen[key]=!state.seen[key];state.last=[s.id,f,p];save();subject(s,f,p,'read');};
 $('prev').onclick=()=>location.hash=href(s.id,f,p-1);$('next').onclick=()=>location.hash=href(s.id,f,p+1);
 state.last=[s.id,f,p];save();
}
function items(s){return s.files.flatMap((d,file)=>(d.cards||[]).map(c=>({...c,file}))).filter(c=>c.choices?.length===3);}
let cardIndex=0,flipped=false,quizIndex=0,score=0,quizSet=[],answered=false;
function deck(s,f,p){
 const list=items(s);if(!list.length){$('workspace').innerHTML='<div class="empty">لا توجد بطاقات مراجعة لهذا المقرر.</div>';return;}
 cardIndex%=list.length;const c=list[cardIndex],key=s.id+'|'+cardIndex;
 $('workspace').innerHTML=`<div class="panel"><div class="toolbar"><span class="pill">بطاقة ${cardIndex+1} / ${list.length}</span><span class="muted">أُتقنت ${list.filter((_,i)=>state.cards[s.id+'|'+i]).length}</span></div>
 <button id="flip" class="panel flash" style="width:100%"><span class="muted">${flipped?'الإجابة':'فكّر في الإجابة ثم اقلب البطاقة'}</span><strong dir="auto">${esc(flipped?c.answer:c.prompt)}</strong><span class="muted">${flipped?esc(c.context):'اضغط للقلب'}</span></button>
 <div class="toolbar"><button class="action" id="known">${state.cards[key]?'✓ أتقنتها':'علّمها كمُتقنة'}</button><button class="action" id="nextCard">البطاقة التالية ←</button><a class="source-link" href="${href(s.id,c.file,c.page)}">المصدر · صفحة ${c.page+1}</a></div></div>`;
 $('flip').onclick=()=>{flipped=!flipped;deck(s,f,p);};$('known').onclick=()=>{state.cards[key]=!state.cards[key];save();deck(s,f,p);};
 $('nextCard').onclick=()=>{cardIndex=(cardIndex+1)%list.length;flipped=false;deck(s,f,p);};
}
function quiz(s,f,p){
 if(!quizSet.length){quizSet=items(s).slice().sort(()=>Math.random()-.5).slice(0,5).map(c=>({...c,choices:c.choices.slice().sort(()=>Math.random()-.5)}));quizIndex=0;score=0;answered=false;}
 const list=quizSet;if(!list.length){$('workspace').innerHTML='<div class="empty">لا توجد أسئلة واضحة لهذا الملف حتى الآن.</div>';return;}
 if(quizIndex>=list.length){$('workspace').innerHTML=`<div class="panel"><h2>انتهى الاختبار</h2><p>النتيجة ${score} من ${list.length}</p><button class="action primary" id="retry">إعادة الاختبار</button></div>`;$('retry').onclick=()=>{quizSet=[];quiz(s,f,p);};return;}
 const c=list[quizIndex];
 $('workspace').innerHTML=`<div class="panel"><span class="pill">سؤال ${quizIndex+1} / ${list.length}</span><h3>اختر الإجابة الصحيحة</h3><p dir="auto">${esc(c.prompt)}</p><div class="options">${c.choices.map((v,i)=>`<button class="option" data-option="${i}">${esc(v)}</button>`).join('')}</div><div id="feedback" role="status"></div></div>`;
 $('workspace').querySelectorAll('[data-option]').forEach(b=>b.onclick=()=>{if(answered)return;answered=true;const v=c.choices[Number(b.dataset.option)];if(v===c.answer)score++;
 $('workspace').querySelectorAll('[data-option]').forEach(x=>{x.disabled=true;if(c.choices[Number(x.dataset.option)]===c.answer)x.classList.add('correct');});if(v!==c.answer)b.classList.add('wrong');
 $('feedback').innerHTML=`<p class="toolbar"><b>${v===c.answer?'إجابة صحيحة':'الإجابة الصحيحة'} · ${esc(c.answer)}</b></p><p dir="auto">${esc(c.context)}</p><div class="toolbar"><a class="source-link" href="${href(s.id,c.file,c.page)}">المصدر · صفحة ${c.page+1}</a><button class="action primary" id="nextQ">التالي</button></div>`;
 $('nextQ').onclick=()=>{quizIndex++;answered=false;quiz(s,f,p);};});
}
let lastRoute='';
function render(){const r=route(),signature=r.slice(0,3).join('/');if(signature!==lastRoute){cardIndex=0;flipped=false;quizSet=[];quizIndex=0;score=0;answered=false;lastRoute=signature;}
 if(r[0]!=='s'){nav('home');home();return;}
 const s=lib.find(x=>x.id===r[1]);if(!s){location.hash='#home';return;}
 const f=Number(r[2])||0,p=Number(r[3])||0,tab=['read','cards','quiz'].includes(r[4])?r[4]:'read';
 nav(s.id);subject(s,f,p,tab);
}
window.addEventListener('hashchange',render);render();
