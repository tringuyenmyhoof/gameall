'use strict';
/* File sinh ra bởi tools/build.py: bộ đọc đề, từ vựng và DeepSeek lấy từ lõi dùng chung của các game. */

window.TD={};
TD.$=id=>document.getElementById(id);
TD.el=(tag,cls,text)=>{const d=document.createElement(tag);if(cls)d.className=cls;if(text!=null)d.textContent=text;return d};
TD.store={
  get:k=>{try{return localStorage.getItem(k)}catch(e){return null}},
  set:(k,v)=>{try{localStorage.setItem(k,v);return true}catch(e){return false}},
  del:k=>{try{localStorage.removeItem(k)}catch(e){}},
  json:(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch(e){return d}}
};
TD.toast=(t,ms)=>{const x=TD.$('toast');x.textContent=t;clearTimeout(TD._tt);if(t)TD._tt=setTimeout(()=>x.textContent='',ms||5000)};
TD.clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
TD.lerp=(a,b,t)=>a+(b-a)*t;
/* số ngẫu nhiên có hạt giống: cùng hạt giống thì cùng ván, tiện kiểm thử */
TD.random=seed=>{let s=seed>>>0;return()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}};
TD.shuffle=(list,rnd=Math.random)=>{const a=list.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
TD.GAME={about:'ôn tập trên lớp'};

/* Vocabulary Parser + Question Manager.
   Một mục từ: {w, ipa, pos, vi, why, dv:[3 nghĩa nhiễu]|null, de:[3 từ nhiễu]|null} */
(()=>{
const viMark=/[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i;
const clean=s=>String(s??'').replace(/\s+/g,' ').trim();
const norm=s=>clean(s).toLowerCase().normalize('NFC').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
/* các cách nói của một nghĩa: "rừng, khu rừng" → rừng | khu rừng */
const senses=s=>String(s).split(/[,;\/]|\bhoặc\b/).map(x=>norm(x).replace(/^(con|cái|quả|trái|cây|ngọn|hòn|dòng|bãi|khu|chiếc|bông) /,'')).filter(Boolean);
const overlap=(a,b)=>{const x=senses(a),y=senses(b);return x.some(s=>y.includes(s))||norm(a)===norm(b)};
const POS={n:'noun',noun:'noun',v:'verb',verb:'verb',adj:'adjective',adjective:'adjective',adv:'adverb',adverb:'adverb',prep:'preposition',pron:'pronoun',phr:'phrase',phrase:'phrase'};
const entry=o=>({w:clean(o.w),ipa:clean(o.ipa),pos:clean(o.pos),vi:clean(o.vi),why:clean(o.why),dv:o.dv||null,de:o.de||null});
/* ---- danh sách "word - nghĩa" ---- */
function parseLine(line){
  let s=line.replace(/\*\*|`/g,'').replace(/^\s*(?:\d+\s*[.)]|[-*•+])\s*/,'').trim(),ipa='',pos='';
  s=s.replace(/(^|\s)(\/[^\/\n]+\/|\[[^\]\n]+\])(?=\s|$|[:=\-–—])/,(m,a,x)=>{ipa='/'+x.slice(1,-1).trim()+'/';return a+' '});
  s=s.replace(/\(\s*(noun|verb|adjective|adverb|phrase|prep|pron|adj|adv|phr|n|v)\s*\.?\s*\)/i,(m,p)=>{pos=POS[p.toLowerCase()];return' '});
  let parts=null;
  for(const re of[/\t+/,/\s+[-–—]\s+|\s+[-–—](?=\p{L})|(?<=\p{L})[-–—]\s+/u,/\s*[:=]\s*/,/\s*[–—]\s*/,/-(?=[^-]*$)/]){
    const m=s.match(re);if(!m)continue;
    const l=s.slice(0,m.index),r=s.slice(m.index+m[0].length);
    if(re.source==='-(?=[^-]*$)'&&!viMark.test(r))continue;   // ice-cream là một từ
    parts=[l,r];break;
  }
  const w=clean(parts?parts[0]:s),vi=clean(parts?parts[1]:'');
  return entry({w,vi,ipa,pos});
}
function parseList(text){
  const list=[],errors=[],seen=new Map();
  String(text).split(/\r?\n/).forEach((line,i)=>{
    if(!line.trim())return;
    const x=parseLine(line),at=`Dòng ${i+1}`;
    if(!x.w)return errors.push(`${at}: không tìm thấy từ tiếng Anh ("${clean(line).slice(0,40)}")`);
    if(viMark.test(x.w))return errors.push(`${at}: vế đầu phải là tiếng Anh ("${x.w.slice(0,40)}")`);
    if(x.w.length>60||x.vi.length>90)return errors.push(`${at}: từ hoặc nghĩa quá dài`);
    if(seen.has(norm(x.w)))return errors.push(`${at}: từ "${x.w}" đã có ở dòng ${seen.get(norm(x.w))}`);
    seen.set(norm(x.w),i+1);list.push(x);
  });
  return{list,errors};
}
/* ---- bộ đề ABCD soạn sẵn ---- */
const isQuiz=t=>/^\s*\*{0,2}\(?A\s*[.):]/m.test(t)&&/^\s*\*{0,2}\(?B\s*[.):]/m.test(t);
function parseQuiz(text,mode){
  const out=[];let q=null;
  for(let line of String(text).split(/\r?\n/)){
    line=line.replace(/\*\*|`|^#+\s*/g,'').trim();if(!line)continue;
    let m;
    if(m=line.match(/^(?:đáp án|answer|correct answer|key)(?:\s*đúng)?\s*[:\-]\s*\(?([A-D])(?![\p{L}])/iu)){if(q)q.a='ABCD'.indexOf(m[1].toUpperCase())}
    else if(m=line.match(/^(?:giải thích|explanation)\s*[:\-]\s*(.+)/i)){if(q)q.why=m[1]}
    else if(m=line.match(/^ipa\s*[:\-]\s*(.+)/i)){if(q)q.ipa=m[1]}
    else if(q&&(m=line.match(/^\(?([A-D])\s*[.):]\s*(.+)/i))){if('ABCD'.indexOf(m[1].toUpperCase())===q.o.length)q.o.push(clean(m[2]));else q.bad=true}
    else if(m=line.match(/^(?:(?:câu|question)\s*)?\d+\s*[.):]\s*(.+)/i)){q={q:m[1],o:[],a:-1,why:'',ipa:''};out.push(q)}
    else if(!q||q.o.length>=4){q={q:line,o:[],a:-1,why:'',ipa:''};out.push(q)}
    else q.bad=true;
  }
  const list=[],errors=[],seen=new Set();
  out.forEach((x,i)=>{
    const p=x.bad?'các dòng không đúng mẫu (câu hỏi, rồi A, B, C, D, Answer)':x.o.length!==4?'cần đúng 4 đáp án':new Set(x.o.map(norm)).size<4?'có hai đáp án giống nhau':x.a<0?'thiếu dòng Answer':'';
    if(p)return errors.push(`Câu ${i+1} (${x.q.slice(0,30)}): ${p}`);
    let ipa=x.ipa,head=x.q.replace(/\s(\/[^\/]+\/)\s*$/,(m,a)=>{ipa=a;return''});
    const dir=x.o.some(o=>viMark.test(o))?'ev':viMark.test(head)?'ve':mode,others=x.o.filter((_,k)=>k!==x.a);
    const e=entry(dir==='ev'?{w:head,vi:x.o[x.a],ipa,why:x.why,dv:others}:{w:x.o[x.a],vi:head,ipa,why:x.why,de:others});
    if(seen.has(norm(e.w)))return errors.push(`Câu ${i+1}: từ "${e.w}" bị trùng`);
    seen.add(norm(e.w));list.push(e);
  });
  return{list,errors};
}
/* ---- tạo 4 đáp án ---- */
const field=mode=>mode==='ev'?['vi','dv']:['w','de'];
/* từ khác trong danh sách dùng làm đáp án nhiễu: không trùng, không cùng nghĩa */
function pool(list,x,mode){
  const[f]=field(mode),out=[];
  for(const y of list){
    if(!y[f]||norm(y.w)===norm(x.w)||overlap(y.vi,x.vi)||out.some(v=>overlap(v.text,y[f])))continue;
    out.push({text:y[f],pos:y.pos});
  }
  return out;
}
/* '' nghĩa là mục từ dùng được trong chế độ này */
function problem(list,x,mode){
  if(!x.w)return'thiếu từ tiếng Anh';
  if(!x.vi)return'thiếu nghĩa tiếng Việt';
  const[f,d]=field(mode),own=x[d];
  if(own&&own.some(s=>clean(s))){
    const o=own.map(clean);
    if(o.length!==3||o.some(s=>!s))return'cần đủ 3 đáp án sai';
    if(new Set([x[f],...o].map(norm)).size<4)return'có đáp án trùng nhau';
    if(mode==='ev'&&o.some(s=>overlap(s,x.vi)))return'đáp án sai trùng nghĩa với đáp án đúng';
    return'';
  }
  return pool(list,x,mode).length>=3?'':'không đủ từ khác nghĩa để làm 3 đáp án sai';
}
/* dựng bộ câu hỏi: vị trí đúng rải đều A–D, không lặp quá 2 lần liền */
function build(list,mode,count,seed){
  const rnd=TD.random(seed),n=Math.min(count,list.length),slots=[];
  while(slots.length<n){
    const four=TD.shuffle([0,1,2,3],rnd);
    for(const k of four)if(slots.length<n){const L=slots.length;slots.push(L>1&&slots[L-1]===k&&slots[L-2]===k?(k+1)%4:k)}
  }
  return list.slice(0,n).map((x,i)=>{
    const[f,d]=field(mode);let wrong;
    if(x[d]&&x[d].every(s=>clean(s))&&x[d].length===3)wrong=x[d].map(clean);
    else{const p=TD.shuffle(pool(list,x,mode),rnd);p.sort((a,b)=>(b.pos===x.pos)-(a.pos===x.pos));wrong=p.slice(0,3).map(v=>v.text)}
    const o=wrong.slice();o.splice(slots[i],0,x[f]);
    return{w:x.w,ipa:x.ipa,pos:x.pos,vi:x.vi,why:x.why,o,a:slots[i]};
  });
}
const validQ=q=>!!q&&typeof q.w==='string'&&!!q.w.trim()&&typeof q.vi==='string'&&!!q.vi.trim()&&Array.isArray(q.o)&&q.o.length===4&&q.o.every(s=>typeof s==='string'&&s.trim())&&new Set(q.o.map(s=>s.toLowerCase())).size===4&&Number.isInteger(q.a)&&q.a>=0&&q.a<4;
const toText=list=>list.map(x=>[x.w,x.pos?`(${x.pos})`:'',x.ipa,'-',x.vi].filter(Boolean).join(' ')).join('\n');
TD.vocab={entry,parseList,parseQuiz,isQuiz,parseLine,pool,problem,build,validQ,overlap,norm,toText,viMark};
})();

/* Question Manager: bộ đề ABCD. Một câu: {q, o:[4 đáp án], a:0..3, why} */
(()=>{
const V=TD.vocab;
const clean=s=>String(s??'').replace(/\s+/g,' ').trim();
const key=s=>clean(s).toLowerCase().normalize('NFC');
const same=s=>key(s).replace(/[.!?;,:"'’“”]+/g,'').replace(/\s+/g,' ').trim();
const make=(q,o,a,why)=>({q:clean(q),o:o.map(clean),a,why:clean(why)});
/* '' nghĩa là câu dùng được */
function problem(x){
  if(!x||!clean(x.q))return'thiếu câu hỏi';
  if(!Array.isArray(x.o)||x.o.length!==4||x.o.some(s=>!clean(s)))return'cần đủ 4 đáp án';
  if(new Set(x.o.map(key)).size<4)return'có hai đáp án giống nhau';
  if(!(Number.isInteger(x.a)&&x.a>=0&&x.a<4))return'chưa chọn đáp án đúng';
  if(x.q.length>600||x.o.some(s=>s.length>200)||String(x.why||'').length>400)return'nội dung quá dài';
  return'';
}
/* hai câu trùng nhau khi giống cả câu hỏi lẫn 4 đáp án ("Choose the correct sentence." được dùng nhiều lần) */
const sig=x=>same(x.q)+'|'+x.o.map(key).sort().join('|');
function parse(text){
  const raw=[];let q=null,last='';
  const open=t=>{q={q:t,o:[],a:-1,why:'',bad:false};raw.push(q);last='q'};
  for(let line of String(text).split(/\r?\n/)){
    line=line.replace(/\*\*|`|^#+\s*/g,'').trim();if(!line)continue;let m;
    if(m=line.match(/^(?:đáp án|answer|correct answer|key)(?:\s*đúng)?\s*[:\-]\s*\(?([A-D])(?![\p{L}])/iu)){if(q){q.a='ABCD'.indexOf(m[1].toUpperCase());last='a'}}
    else if(m=line.match(/^(?:giải thích|explanation)\s*[:\-]\s*(.*)/i)){if(q){q.why=m[1];last='why'}}
    else if(q&&(m=line.match(/^\(?([A-D])\s*[.):]\s*(.+)/i))){if('ABCD'.indexOf(m[1].toUpperCase())===q.o.length){q.o.push(m[2]);last='o'}else q.bad=true}
    else if(m=line.match(/^(?:(?:câu|question)\s*)?\d+\s*[.):]\s*(.+)/i))open(m[1]);
    else if(!q||(q.o.length>=4&&last!=='why'))open(line);
    else if(q.o.length===0)q.q+=' '+line;              // đoạn đọc hiểu nhiều dòng
    else if(last==='why'){if(q.o.length>=4&&/[?_]/.test(line))open(line);else q.why+=' '+line}
    else q.bad=true;
  }
  const list=[],errors=[],seen=new Set();
  raw.forEach((x,i)=>{
    const item=make(x.q,x.o,x.a,x.why);
    const p=x.bad?'có dòng không đúng mẫu (câu hỏi, rồi A, B, C, D, Answer)':problem(item);
    if(p)return errors.push(`Câu ${i+1} (${item.q.slice(0,30)}): ${p}`);
    if(seen.has(sig(item)))return errors.push(`Câu ${i+1}: bị trùng với câu trước`);
    seen.add(sig(item));list.push(item);
  });
  return{list,errors};
}
/* danh sách từ Anh – Việt → câu hỏi nghĩa của từ. Đáp án sai lấy từ các từ khác nghĩa trong chính danh sách. */
function fromVocab(text,mode,seed){
  const r=V.parseList(text),errors=r.errors.slice(),ok=[];
  for(const x of r.list){const p=V.problem(r.list,x,mode);if(p)errors.push(`Từ "${x.w}": ${p}`);else ok.push(x)}
  /* giữ cả danh sách làm nguồn đáp án nhiễu, chỉ hỏi những từ dùng được */
  const rnd=TD.random(seed),slots=positions(ok.length,rnd);
  const list=ok.map((x,i)=>{
    const f=mode==='ev'?'vi':'w';
    const wrong=TD.shuffle(V.pool(r.list,x,mode),rnd).slice(0,3).map(v=>v.text),o=wrong.slice();o.splice(slots[i],0,x[f]);
    return make(mode==='ev'?`"${x.w}" nghĩa là gì?`:`Từ tiếng Anh nào có nghĩa là "${x.vi}"?`,o,slots[i],`${x.w} = ${x.vi}`);
  });
  return{list:list.filter(x=>!problem(x)),errors};
}
/* vị trí đáp án đúng rải đều A–D, không lặp quá 2 lần liền */
function positions(n,rnd){
  const s=[];
  while(s.length<n)for(const k of TD.shuffle([0,1,2,3],rnd))if(s.length<n){const L=s.length;s.push(L>1&&s[L-1]===k&&s[L-2]===k?(k+1)%4:k)}
  return s;
}
function rebalance(list,seed){
  const rnd=TD.random(seed),slot=positions(list.length,rnd);
  return list.map((x,i)=>{const o=x.o.filter((_,k)=>k!==x.a);o.splice(slot[i],0,x.o[x.a]);return{...x,o,a:slot[i]}});
}
const toText=list=>list.map((x,i)=>[`${i+1}. ${x.q}`,...x.o.map((o,k)=>'ABCD'[k]+'. '+o),'Answer: '+'ABCD'[x.a],x.why?'Explanation: '+x.why:''].filter(Boolean).join('\n')).join('\n\n');
TD.deck={make,problem,parse,fromVocab,rebalance,positions,sig,toText};

/* Đề mẫu: 20 câu (lớp 4–6). Đáp án đúng rải đều. */
const Q=(q,o,a,why)=>make(q,o.split('|'),a,why);
TD.SAMPLE=[
Q('She _____ the classroom every day.','clean|cleans|cleaning|cleaned',1,'Chủ ngữ She đi với động từ thêm s/es ở thì hiện tại đơn.'),
Q('What does "broom" mean?','cái giỏ|thùng rác|cây chổi|cái bảng',2,'broom = cây chổi.'),
Q('Look! The boys _____ the school yard.','are sweeping|sweep|swept|sweeps',0,'"Look!" cho biết việc đang diễn ra: thì hiện tại tiếp diễn.'),
Q('There _____ many leaves on the ground.','is|am|be|are',3,'"many leaves" là số nhiều nên dùng are.'),
Q('Which word means "chiếc lá"?','tree|leaf|flower|grass',1,'leaf = chiếc lá; số nhiều là leaves.'),
Q('Put the rubbish _____ the bin, please.','into|on|under|behind',0,'put ... into the bin = bỏ vào trong thùng rác.'),
Q('Yesterday, we _____ up all the leaves.','pick|picks|picked|picking',2,'Yesterday dùng quá khứ đơn: pick → picked.'),
Q('What is the opposite of "clean"?','new|tidy|small|dirty',3,'clean (sạch) trái nghĩa với dirty (bẩn).'),
Q('My broom is _____ than yours.','long|longer|longest|the long',1,'So sánh hơn: tính từ ngắn thêm -er, đi với than.'),
Q('The cat is sleeping _____ the bench. It is below the bench.','on|at|under|between',2,'under = ở phía dưới.'),
Q('_____ do you clean your room? — Twice a week.','How often|How old|How much|How long',0,'"Twice a week" trả lời cho câu hỏi tần suất: How often.'),
Q('Choose the correct sentence.','He don’t like dust.|He not like dust.|He no likes dust.|He doesn’t like dust.',3,'He/She/It dùng doesn’t + động từ nguyên mẫu.'),
Q('We can _____ our school beautiful.','makes|make|making|made',1,'Sau can dùng động từ nguyên mẫu.'),
Q('"Can you help me, please?" — Choose the best answer.','I am nine.|It is windy.|Sure! I can help.|At school.',2,'"Sure! I can help." là lời nhận lời giúp đỡ.'),
Q('How _____ baskets do we need?','many|much|long|far',0,'Danh từ đếm được số nhiều đi với How many.'),
Q('This is Mai. _____ scarf is red.','She|Hers|He|Her',3,'Tính từ sở hữu của Mai (con gái) là Her.'),
Q('Read: "It was windy last night. Now the yard is full of leaves." What was the weather like?','sunny|windy|snowy|hot',1,'Câu đầu cho biết đêm qua trời có gió: windy.'),
Q('Which one can you find in a classroom?','a boat|a cow|a blackboard|a river',2,'blackboard = bảng đen, có trong lớp học.'),
Q('We _____ have a school festival next Friday.','will|did|was|has',0,'"next Friday" là tương lai: will + động từ nguyên mẫu.'),
Q('Find the mistake: "The students is singing in the yard."','The|singing|in|is',3,'Đúng là "The students are singing in the yard."')
];
})();

/* DeepSeek Service: một lần gọi cho mỗi bộ đề. Key chỉ ở sessionStorage (mất khi đóng tab). */
(()=>{
const URL_='https://api.deepseek.com/chat/completions',MODEL='deepseek-flash';
const ses={get(){try{return sessionStorage.getItem('ds.key')||mem}catch(e){return mem}},set(v){mem=v;try{v?sessionStorage.setItem('ds.key',v):sessionStorage.removeItem('ds.key')}catch(e){}}};
let mem='';
const KINDS={vocabMeaning:'Chọn nghĩa từ vựng',chooseWord:'Chọn từ tiếng Anh',blank:'Điền từ còn thiếu',grammar:'Ngữ pháp',sentence:'Chọn câu đúng',mistake:'Tìm lỗi sai',response:'Giao tiếp',reading:'Đọc hiểu ngắn'};
const about=f=>[['grade','Khối lớp'],['level','Trình độ'],['topic','Chủ đề'],['vocab','Từ vựng'],['grammar','Ngữ pháp'],['lesson','Nội dung bài học'],['difficulty','Độ khó']].filter(([k])=>f[k]&&String(f[k]).trim()).map(([k,l])=>`${l}: ${String(f[k]).trim()}`).join('\n')+
  ((f.kinds||[]).length?`\nDạng câu hỏi: ${f.kinds.map(k=>KINDS[k]).join(', ')}`:'');
const RULE='Câu hỏi tiếng Anh cho trò chơi '+TD.GAME.about+', 1–4 học sinh trả lời miệng theo thứ tự cố định. Chỉ dùng kiến thức trong nội dung giáo viên cung cấp, không mở rộng ngoài bài. Độ khó đồng đều để các bạn công bằng, dạng bài xen kẽ. Mỗi câu đúng 4 đáp án khác nhau, CHỈ MỘT đáp án đúng, không mơ hồ, không dùng "all of the above" hay "cả A và B", không nhắc tới chữ cái đáp án trong câu hỏi hoặc giải thích. Không lặp câu hỏi. Vị trí đáp án đúng rải đều. explanation bằng tiếng Việt, tối đa 25 từ. difficulty là "easy", "medium" hoặc "hard".';
const SHAPE='{"questions":[{"question":"","options":["","","",""],"correctAnswer":"A","explanation":"","difficulty":"medium"}]}';
const manualPrompt=f=>`Soạn ${f.count} câu trắc nghiệm tiếng Anh cho học sinh Việt Nam.\n${about(f)}\n${RULE}\nTrình bày đúng mẫu, không viết thêm:\n1. She _____ to school every day.\nA. go\nB. goes\nC. going\nD. gone\nAnswer: B\nExplanation: ...`;
/* giá USD / 1 triệu token theo trang giá chính thức, xem ngày 26/12/2026; giờ cao điểm gấp đôi */
const PRICE={hit:.003,miss:.15,out:.6};
function cost(u,at=new Date()){
  if(!u||!Number.isFinite(u.prompt_tokens)||!Number.isFinite(u.completion_tokens))return null;
  const h=at.getUTCHours(),d=at.getUTCDay(),peak=d>0&&d<6&&((h>=1&&h<4)||(h>=6&&h<10));
  const hit=u.prompt_cache_hit_tokens||0;
  return{input:u.prompt_tokens,output:u.completion_tokens,usd:(hit*PRICE.hit+(u.prompt_tokens-hit)*PRICE.miss+u.completion_tokens*PRICE.out)/1e6*(peak?2:1)};
}
function read(text,f){
  let d;
  try{d=JSON.parse(text.replace(/^\s*```(?:json)?|```\s*$/g,''))}catch(e){throw new Error('AI trả về dữ liệu hỏng. Bấm soạn lại, hoặc giảm số câu.')}
  const raw=Array.isArray(d)?d:d&&d.questions;
  if(!Array.isArray(raw))throw new Error('AI trả về sai cấu trúc. Bấm soạn lại nhé.');
  const D=TD.deck,list=[],notes=[],seen=new Set();
  raw.forEach((x,i)=>{
    x=x||{};
    const o=Array.isArray(x.options)?x.options.map(s=>String(s).replace(/^\s*[A-D]\s*[.):]\s+/,'').trim()):[];
    const c=String(x.correctAnswer??'').trim();
    const a=/^[A-D]([.):]|$)/i.test(c)?'ABCD'.indexOf(c[0].toUpperCase()):o.findIndex(s=>s.toLowerCase()===c.toLowerCase());
    const item=D.make(String(x.question||''),o,a,String(x.explanation||''));
    const bad=D.problem(item)||(seen.has(D.sig(item))?'bị trùng':'')||(o.some(s=>/all of the above|none of the above|cả [A-D] và|tất cả đều/i.test(s))?'đáp án kiểu "tất cả các ý trên"':'');
    if(bad)return notes.push(`Bỏ câu ${i+1}: ${bad}`);
    seen.add(D.sig(item));item.d={easy:0,hard:2}[String(x.difficulty||'').toLowerCase()]??1;list.push(item);
  });
  if(!list.length)throw new Error('AI không trả về câu nào dùng được. Bấm soạn lại nhé.');
  if(list.length<f.count)notes.push(`Chỉ nhận được ${list.length}/${f.count} câu hợp lệ.`);
  /* xếp dễ → khó: mỗi vòng các bạn nhận câu có độ khó gần nhau */
  const sorted=list.slice(0,f.count).sort((a,b)=>a.d-b.d);
  return{list:D.rebalance(sorted,f.seed||1),notes};
}
async function generate(f){
  const key=ses.get();if(!key)throw new Error('Chưa có API key.');
  const ctl=new AbortController(),t=setTimeout(()=>ctl.abort(),90000);
  try{
    let r;
    try{r=await fetch(URL_,{method:'POST',signal:ctl.signal,headers:{'Content-Type':'application/json',Authorization:'Bearer '+key},
      body:JSON.stringify({model:MODEL,thinking:{type:'disabled'},response_format:{type:'json_object'},stream:false,max_tokens:Math.min(8000,700+f.count*200),
        messages:[{role:'system',content:`Bạn soạn trắc nghiệm tiếng Anh cho học sinh Việt Nam. ${RULE} Chỉ trả JSON: ${SHAPE}`},{role:'user',content:`${f.count} câu.\n${about(f)}`}]})})}
    catch(e){
      if(e.name==='AbortError')throw e;
      const x=new Error('Trình duyệt không gọi được DeepSeek.');x.blocked=true;throw x;
    }
    const d=await r.json().catch(()=>null);
    if(!r.ok)throw new Error({401:'API key không đúng.',402:'Tài khoản DeepSeek hết tiền, cần nạp thêm.',422:'DeepSeek không nhận yêu cầu này.',429:'Gọi quá nhanh, đợi một lát rồi thử lại.',500:'Máy chủ DeepSeek đang lỗi.',503:'DeepSeek đang quá tải, thử lại sau.'}[r.status]||'Lỗi DeepSeek '+r.status);
    const c=d&&d.choices&&d.choices[0];
    if(!c||!c.message||!c.message.content)throw new Error('AI không trả về nội dung.');
    if(c.finish_reason==='length')throw new Error('Đề quá dài nên bị cắt. Hãy giảm số câu.');
    return Object.assign(read(c.message.content,f),{usage:cost(d.usage),tokens:d.usage||null});
  }catch(e){
    if(e.name==='AbortError')throw new Error('AI trả lời quá lâu (90 giây).');
    throw e;
  }finally{clearTimeout(t)}
}
TD.ai={generate,manualPrompt,read,cost,key:ses,MODEL,KINDS};
})();
