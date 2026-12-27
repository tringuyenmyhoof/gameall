'use strict';
/* Kho đề dùng chung + adapter sang định dạng của từng game. Đề giữ 12 giờ, sửa không gia hạn. */
window.HUB_BANK=(()=>{
const KEY='hub.decks',TTL=12*3600e3,{store,deck:D,vocab:V}=TD;
const newId=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const size=d=>d.type==='vocab'?d.words.length:d.questions.length;
function list(){
  const all=store.json(KEY,[]),a=Array.isArray(all)?all:[];
  const live=a.filter(d=>d&&d.expiresAt>Date.now()&&Array.isArray(d.type==='vocab'?d.words:d.questions));
  if(live.length!==a.length)store.set(KEY,JSON.stringify(live));
  return live;
}
const get=id=>list().find(d=>d.id===id)||null;
function put(deck){
  const all=list(),old=all.find(d=>d.id===deck.id),t=Date.now();
  const rec={schemaVersion:1,dir:'ev',...deck,id:old?old.id:deck.id||newId(),createdAt:old?old.createdAt:t,expiresAt:old?old.expiresAt:t+TTL};
  rec.saved=store.set(KEY,JSON.stringify([rec,...all.filter(d=>d.id!==rec.id)].slice(0,40)));
  return rec;
}
const remove=id=>store.set(KEY,JSON.stringify(list().filter(d=>d.id!==id)));
/* đọc "từ - nghĩa"; trả về danh sách sạch và lỗi */
function readWords(text){
  const r=V.parseList(text),errors=r.errors.slice(),words=[],seen=new Set();
  for(const x of r.list){
    const k=V.norm(x.w);
    if(!x.w||!x.vi)errors.push(`"${x.w||x.vi}": cần cả từ tiếng Anh và nghĩa`);
    else if(seen.has(k))errors.push(`"${x.w}" bị lặp`);
    else{seen.add(k);words.push({w:x.w,vi:x.vi,ipa:x.ipa||'',pos:x.pos||''})}
  }
  return{words,errors};
}
/* từ vựng → câu 4 đáp án. Cùng bộ đề luôn cho cùng kết quả */
function questions(d){
  if(d.type!=='vocab')return{list:d.questions,errors:[]};
  const text=d.words.map(x=>`${x.w} - ${x.vi}`).join('\n');
  let seed=7;for(const c of d.id||text)seed=(seed*31+c.charCodeAt(0))&0xffffff;
  return D.fromVocab(text,d.dir||'ev',seed||1);
}
/* '' nghĩa là game dùng được bộ đề này */
function why(game,d){
  if(game.status!=='ok')return'Game đang lỗi.';
  if(game.format==='words'){
    if(d.type!=='vocab')return'Chỉ nhận danh sách từ vựng.';
    return d.words.length>=4?'':'Cần ít nhất 4 từ.';
  }
  return questions(d).list.length?'':'Cần ít nhất 4 từ khác nghĩa để tạo câu hỏi.';
}
/* ghi vào đầu "đề gần đây" của game, đúng định dạng của game đó */
function send(game,d){
  if(why(game,d))return false;
  const title=d.title,base={id:'hub-'+d.id,title,createdAt:d.createdAt,expiresAt:d.expiresAt};
  const rec=game.format==='words'
    ?{...base,words:d.words.map(x=>({w:x.w,ipa:x.ipa||'',pos:x.pos||'',vi:x.vi,why:'',dv:null,de:null}))}
    :{...base,questions:questions(d).list.map(q=>({q:q.q,o:q.o.slice(),a:q.a,why:q.why||'',...(game.id==='treasure'?{tag:''}:{})}))};
  const old=store.json(game.key,[]);
  if(!store.set(game.key,JSON.stringify([rec,...(Array.isArray(old)?old:[]).filter(r=>r&&r.id!==rec.id)].slice(0,30))))return false;
  try{sessionStorage.setItem('hub.handoff',JSON.stringify({game:game.id,title,at:Date.now()}))}catch(e){return false}
  return true;
}
return{list,get,put,remove,readWords,questions,why,send,size,KEY,TTL};
})();
