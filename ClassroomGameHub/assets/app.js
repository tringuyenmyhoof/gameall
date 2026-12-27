'use strict';
(()=>{
const{$,el,store,toast,deck:D,ai:AI}=TD,B=HUB_BANK,GAMES=HUB_GAMES;
const fold=s=>String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d');
const obj=(k,d)=>{const v=store.json(k,d);return v&&typeof v==='object'?v:d};
let fav=new Set([].concat(obj('hub.fav',[]))),view='all',selected=store.get('hub.selected')||'';
const filt={mode:'',players:0,skill:''};
const sorter=$('sort');sorter.value=store.get('hub.sort')||'fav';

/* ---- thư viện ---- */
function chips(id,key,items){
  $(id).replaceChildren(...items.map(([v,label])=>{const b=el('button',null,label);b.type='button';b.setAttribute('aria-pressed',filt[key]===v);
    b.onclick=()=>{filt[key]=filt[key]===v?items[0][0]:v;drawChips();draw()};return b}));
}
function drawChips(){
  chips('fMode','mode',[['','Tất cả'],['solo','Cá nhân'],['team','Đồng đội']]);
  chips('fPlayers','players',[[0,'Mọi sĩ số'],[1,'1 học sinh'],[2,'2'],[3,'3'],[4,'4']]);
  chips('fSkill','skill',[['','Mọi nội dung'],['vocab','Ôn từ vựng'],['quiz','Ngữ pháp và trắc nghiệm']]);
}
function card(g,deck){
  const li=el('li','card'),shot=el('div','shot'),img=el('img'),star=el('button','star','★'),body=el('div','body'),open=el('a','open','Mở game');
  img.src=g.thumb;img.alt=`Cảnh chơi ${g.name}`;img.loading='lazy';img.width=480;img.height=270;
  star.type='button';star.setAttribute('aria-pressed',fav.has(g.id));star.setAttribute('aria-label',`Yêu thích ${g.name}`);
  star.onclick=()=>{fav.has(g.id)?fav.delete(g.id):fav.add(g.id);store.set('hub.fav',JSON.stringify([...fav]));draw();document.querySelector(`[data-id="${g.id}"] .star`)?.focus()};
  shot.append(img,star);
  const meta=el('p','meta'),n=g.players;
  meta.append(el('span',null,n.length>1?`${n[0]}–${n[n.length-1]} học sinh`:`${n[0]} học sinh`),el('span',null,g.modes.map(m=>m==='solo'?'Cá nhân':'Đồng đội').join(', ')));
  if(g.minutes)meta.append(el('span',null,g.minutes+' phút'));
  body.append(el('h3',null,g.name),el('p','vi',g.vi),el('p','desc',g.desc),meta);
  const no=deck?B.why(g,deck):'';
  if(no){li.classList.add('no');body.append(el('p','warn',no));open.textContent='Mở game không kèm đề'}
  else if(deck)open.textContent='Mở với đề này';
  open.href=g.path;
  open.onclick=()=>{if(deck&&!no&&!B.send(g,deck))toast('Trình duyệt không cho lưu đề, game sẽ mở không kèm đề.')};
  body.append(open);li.dataset.id=g.id;li.append(shot,body);return li;
}
function draw(){
  const played=obj('hub.played',{}),q=fold($('q').value.trim()),deck=selected?B.get(selected):null;
  let out=GAMES.filter(g=>(!q||q.split(/\s+/).every(w=>fold(`${g.name} ${g.vi} ${g.desc} ${g.keywords}`).includes(w)))
    &&(!filt.mode||g.modes.includes(filt.mode))&&(!filt.players||g.players.includes(filt.players))
    &&(!filt.skill||(filt.skill==='vocab'?g.vocab:g.format==='abcd'))
    &&(view!=='fav'||fav.has(g.id))&&(view!=='recent'||played[g.id]));
  const by={fav:(a,b)=>fav.has(b.id)-fav.has(a.id)||a.added-b.added,recent:(a,b)=>(played[b.id]||0)-(played[a.id]||0)||a.added-b.added,
    az:(a,b)=>a.name.localeCompare(b.name),new:(a,b)=>b.added-a.added};
  out.sort(view==='recent'?by.recent:by[sorter.value]||by.fav);
  $('grid').replaceChildren(...out.map(g=>card(g,deck)));
  $('empty').hidden=!!out.length;
  $('empty').textContent=view==='fav'&&!fav.size?'Chưa có game yêu thích. Bấm ngôi sao trên thẻ game để thêm.'
    :view==='recent'&&!Object.keys(played).length?'Chưa mở game nào. Game đã mở sẽ tự hiện ở đây.':'Không có game nào khớp. Hãy bỏ bớt bộ lọc hoặc đổi từ khóa.';
  $('tray').hidden=!deck;
  if(deck){$('trayName').textContent=deck.title;$('trayInfo').textContent=`${B.size(deck)} ${deck.type==='vocab'?'từ':'câu'}, còn ${left(deck)}. ${GAMES.filter(g=>!B.why(g,deck)).length}/${GAMES.length} game dùng được.`}
}
const left=d=>{const m=Math.max(0,Math.ceil((d.expiresAt-Date.now())/60000));return m>60?`${Math.floor(m/60)} giờ ${m%60} phút`:`${m} phút`};

/* ---- kho đề ---- */
let editing=null,draft=[],dirty=false,tab='vocab';
function drawDecks(){
  const all=B.list();
  $('decks').replaceChildren(...all.map(d=>{const li=el('li'),p=el('button','pick'+(editing&&editing.id===d.id?' on':''),d.title),x=el('button',null,'Xóa');
    p.type=x.type='button';p.append(el('small',null,`${B.size(d)} ${d.type==='vocab'?'từ':'câu'} · còn ${left(d)}`));p.onclick=()=>{if(leave())edit(d)};
    x.setAttribute('aria-label',`Xóa ${d.title}`);
    x.onclick=()=>{if(!confirm(`Xóa bộ đề "${d.title}"? Không lấy lại được.`))return;B.remove(d.id);if(selected===d.id)choose('');if(editing&&editing.id===d.id)create();else drawDecks()};
    li.append(p,x);return li}));
}
const leave=()=>!dirty||confirm('Bộ đề đang sửa chưa lưu. Bỏ thay đổi?');
function choose(id){selected=id;id?store.set('hub.selected',id):store.del('hub.selected')}
function create(){editing=null;dirty=false;$('maker').hidden=false;$('editor').hidden=true;$('report').replaceChildren();setTab(tab);drawDecks()}
function setTab(t){tab=t;document.querySelectorAll('[data-tab]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.tab===t));document.querySelectorAll('[data-pane]').forEach(p=>p.hidden=p.dataset.pane!==t)}
function made(deck,errors=[]){
  const d=B.put({...deck,title:$('mTitle').value.trim()||deck.title});
  if(!d.saved)toast('Trình duyệt không cho lưu. Đề chỉ còn đến khi tải lại trang.');
  $('mTitle').value='';$('mVocab').value='';$('mQuiz').value='';
  edit(d);if(errors.length)$('eError').textContent=`Đã lưu, nhưng bỏ ${errors.length} chỗ lỗi: ${errors.slice(0,4).join('; ')}`;
}
function report(head,errors){$('report').replaceChildren(el('b',null,head),...errors.slice(0,8).map(e=>el('p',null,e)))}
$('useVocab').onclick=()=>{const r=B.readWords($('mVocab').value);
  if(!r.words.length)return report('Chưa đọc được từ nào. Mỗi dòng cần dạng "từ - nghĩa".',r.errors);
  made({type:'vocab',words:r.words,title:r.words.slice(0,3).map(x=>x.w).join(', ')},r.errors)};
$('useQuiz').onclick=()=>{const r=D.parse($('mQuiz').value);
  if(!r.list.length)return report('Chưa đọc được câu nào. Mỗi câu cần 4 đáp án A, B, C, D và dòng "Answer: B".',r.errors);
  made({type:'abcd',questions:r.list.slice(0,60),title:r.list[0].q.slice(0,40)},r.errors)};
const fields=()=>({grade:$('fGrade').value,level:$('fLevel').value,topic:$('fTopic').value,vocab:$('fVocab').value,grammar:$('fGrammar').value,lesson:$('fLesson').value,
  difficulty:$('fDiff').value,count:TD.clamp(+$('fCount').value||12,4,40),kinds:[],seed:Date.now()&0xffffff});
const enough=f=>[f.topic,f.vocab,f.grammar,f.lesson].some(s=>s.trim());
$('gen').onclick=async()=>{
  const f=fields();if(!enough(f))return report('Nhập ít nhất một trong: chủ đề, từ vựng, ngữ pháp hoặc nội dung bài học.',[]);
  if($('fKey').value.trim()){AI.key.set($('fKey').value.trim());$('fKey').value='';$('fKey').placeholder='Đã lưu cho phiên này'}
  if(!AI.key.get()){$('fKey').focus();return report('Cần API key DeepSeek.',[])}
  $('gen').disabled=true;report('Đang soạn, chờ một chút…',[]);
  try{const r=await AI.generate(f);report(`Đã soạn ${r.list.length} câu.`,[]);made({type:'abcd',questions:r.list,title:f.topic.trim()||'Đề AI soạn'},r.notes)}
  catch(e){report(e.message+(e.blocked?' Hãy chép câu lệnh bên dưới sang chat.deepseek.com rồi dán kết quả vào "Dán câu ABCD".':''),[])}
  finally{$('gen').disabled=false}
};
$('copyPrompt').onclick=()=>{const f=fields();if(!enough(f))return report('Nhập nội dung bài học trước đã.',[]);
  const t=AI.manualPrompt(f),box=$('promptText');box.value=t;box.hidden=false;box.select();
  try{navigator.clipboard.writeText(t).then(()=>toast('Đã chép câu lệnh.'),()=>toast('Hãy chép tay trong ô bên dưới.'))}catch(e){toast('Hãy chép tay trong ô bên dưới.')}};
/* ---- sửa ---- */
function edit(d){
  editing=d;dirty=false;draft=JSON.parse(JSON.stringify(d.type==='vocab'?d.words:d.questions));
  $('maker').hidden=true;$('editor').hidden=false;$('eTitle').value=d.title;$('eError').textContent='';$('eDirBox').hidden=d.type!=='vocab';$('eDir').value=d.dir||'ev';
  preview(false);drawRows();drawDecks();info();
}
const info=()=>{$('eInfo').textContent=`${draft.length} ${editing.type==='vocab'?'từ':'câu'}, còn ${left(editing)}${dirty?', chưa lưu':''}`};
const touch=()=>{dirty=true;info()};
function input(value,label,set,tag='input'){const d=el(tag);d.value=value;d.placeholder=label;d.setAttribute('aria-label',label);d.oninput=()=>{set(d.value);touch()};return d}
function drawRows(){
  $('eList').replaceChildren(...draft.map((x,i)=>{
    const li=el('li'),line=el('div','line'),n=i+1;
    const btn=(t,label,fn,off)=>{const b=el('button',null,t);b.type='button';b.setAttribute('aria-label',`${label} ${n}`);b.disabled=!!off;b.onclick=()=>{fn();touch();drawRows()};return b};
    const tools=[btn('▲','Đưa lên mục',()=>[draft[i-1],draft[i]]=[draft[i],draft[i-1]],!i),btn('▼','Đưa xuống mục',()=>[draft[i+1],draft[i]]=[draft[i],draft[i+1]],i===draft.length-1),btn('✕','Xóa mục',()=>draft.splice(i,1))];
    if(editing.type==='vocab'){line.append(input(x.w,`Từ tiếng Anh ${n}`,v=>x.w=v),input(x.vi,`Nghĩa ${n}`,v=>x.vi=v),...tools);li.append(line);return li}
    line.append(input(x.q,`Câu hỏi ${n}`,v=>x.q=v,'textarea'),...tools);line.firstChild.rows=2;
    const opts=el('div','opts');
    x.o.forEach((o,k)=>{const c=el('div'),r=el('input');r.type='radio';r.name='a'+i;r.checked=x.a===k;r.setAttribute('aria-label',`Đáp án ${'ABCD'[k]} đúng, câu ${n}`);r.onchange=()=>{x.a=k;touch()};
      c.append(r,el('b',null,'ABCD'[k]),input(o,`Đáp án ${'ABCD'[k]}, câu ${n}`,v=>x.o[k]=v));opts.append(c)});
    li.append(line,opts,input(x.why||'',`Giải thích câu ${n} (không bắt buộc)`,v=>x.why=v));return li}));
}
function save(){
  if(!editing)return null;
  if(!B.get(editing.id)){$('eError').textContent='Bộ đề đã hết hạn 12 giờ.';return null}
  let part;
  if(editing.type==='vocab'){
    const r=B.readWords(draft.map(x=>`${x.w} - ${x.vi}`).join('\n'));
    if(!draft.length||r.errors.length||r.words.length!==draft.length||draft.some(x=>!x.w.trim()||!x.vi.trim())){$('eError').textContent=r.errors[0]||'Mỗi dòng cần cả từ và nghĩa.';return null}
    part={words:r.words,dir:$('eDir').value};
  }else{
    const q=draft.map(x=>D.make(x.q,x.o,x.a,x.why)),bad=q.findIndex(x=>D.problem(x));
    if(!q.length||bad>=0){$('eError').textContent=q.length?`Câu ${bad+1}: ${D.problem(q[bad])}.`:'Đề chưa có câu nào.';return null}
    part={questions:q};
  }
  const d=B.put({...editing,...part,title:$('eTitle').value.trim()||editing.title});
  edit(d);return d;
}
function preview(on){
  $('pList').hidden=!on;$('eList').hidden=on;$('eAdd').hidden=on;$('ePreview').textContent=on?'Quay lại sửa':'Xem trước';
  if(!on)return;
  const r=B.questions(editing);
  $('eError').textContent=r.errors.slice(0,3).join('; ');
  $('pList').replaceChildren(...r.list.map(q=>{const li=el('li');li.append(el('b',null,q.q));q.o.forEach((o,k)=>li.append(el('div',k===q.a?'right':'',`${'ABCD'[k]}. ${o}${k===q.a?'  ✓':''}`)));return li}));
}
$('ePreview').onclick=()=>{if($('pList').hidden){if(save())preview(true)}else preview(false)};
$('eSave').onclick=()=>{if(save())toast('Đã lưu đề.')};
$('eUse').onclick=()=>{const d=save();if(!d)return;choose(d.id);location.hash='#all'};
$('eAdd').onclick=()=>{draft.push(editing.type==='vocab'?{w:'',vi:''}:{q:'',o:['','','',''],a:0,why:''});touch();drawRows();$('eList').lastChild.scrollIntoView({block:'center'})};
$('eTitle').oninput=touch;$('eDir').onchange=()=>{touch();if(!$('pList').hidden&&save())preview(true)};
$('newDeck').onclick=()=>{if(leave())create()};
document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>setTab(b.dataset.tab));

/* ---- khung trang ---- */
function route(){
  const h=location.hash.slice(1);view=['all','fav','recent','bank'].includes(h)?h:'all';
  document.querySelectorAll('nav a').forEach(a=>a.classList.toggle('on',a.hash==='#'+view));
  $('library').hidden=view==='bank';$('bank').hidden=view!=='bank';
  if(view==='bank'){$('tray').hidden=true;const d=editing&&B.get(editing.id)||(selected&&B.get(selected));if(dirty)drawDecks();else d?edit(d):create()}
  else draw();
}
const dark=()=>document.documentElement.dataset.theme?document.documentElement.dataset.theme==='dark':matchMedia('(prefers-color-scheme:dark)').matches;
const themeLabel=()=>$('theme').textContent=dark()?'☀ Giao diện sáng':'☾ Giao diện tối';
$('theme').onclick=()=>{const t=dark()?'light':'dark';document.documentElement.dataset.theme=t;store.set('hub.theme',t);themeLabel()};
$('q').oninput=draw;sorter.onchange=()=>{store.set('hub.sort',sorter.value);draw()};
$('trayClear').onclick=()=>{choose('');draw()};
addEventListener('hashchange',route);
addEventListener('pageshow',e=>{if(e.persisted)route()});
addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=''}});
setInterval(()=>{if(selected&&!B.get(selected))choose('');if(view==='bank'){drawDecks();if(editing&&!B.get(editing.id))create()}else if(!$('tray').hidden)draw()},60000);
if(selected&&!B.get(selected))choose('');
themeLabel();drawChips();route();
})();
