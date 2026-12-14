const {JSDOM}=require('jsdom');const fs=require('fs');
let html=fs.readFileSync(require('path').join(__dirname,'..','index.html'),'utf8').replace(/<script src="https:[^"]+"><\/script>/,'').replace(/<link rel="stylesheet" href="https:[^"]+">/,'');
const DB={days:{},prefs:null},ST={};let authCb=null;const errs=[];
function q(table){const st={table,filters:{},op:'select',row:null,range:null};const api={
 select(){return api},eq(k,v){st.filters[k]=v;return api},order(){return api},range(a,b){st.range=[a,b];return api},
 upsert(row){st.op='upsert';st.row=row;return api},delete(){st.op='delete';return api},
 maybeSingle(){st.single=true;return api},
 then(res,rej){return Promise.resolve().then(()=>{
  if(table==='days'){
   if(st.op==='upsert'){DB.days[st.row.date]=JSON.parse(JSON.stringify(st.row));return {error:null}}
   if(st.op==='delete'){delete DB.days[st.filters.date];return {error:null}}
   let rows=Object.values(DB.days).filter(r=>Object.entries(st.filters).every(([k,v])=>r[k]===v));
   if(st.range)rows=rows.slice(st.range[0],st.range[1]+1);
   rows=JSON.parse(JSON.stringify(rows));
   return st.single?{data:rows[0]||null,error:null}:{data:rows,error:null};
  }
  if(table==='prefs'){if(st.op==='upsert'){DB.prefs=JSON.parse(JSON.stringify(st.row));return{error:null}}return {data:DB.prefs?{data:DB.prefs.data}:null,error:null}}
 }).then(res,rej)}};return api}
const mock={createClient(u,k,o){return{from:q,storage:{from(){return{upload:async(p,b)=>{ST[p]=b;return{error:null}},createSignedUrls:async(l)=>({data:l.map(p=>({path:p,signedUrl:'https://x/'+p}))})}}},
 auth:{onAuthStateChange(cb){authCb=cb;setTimeout(()=>cb('INITIAL_SESSION',{user:{id:'u1',email:'a@b.c'}}),5)},signOut:async()=>{authCb('SIGNED_OUT',null)},signInWithOtp:async()=>({error:null}),verifyOtp:async()=>({error:null})}}}};
const dom=new JSDOM(html,{runScripts:'dangerously',pretendToBeVisual:true,url:'https://me.github.io/lifelog/',beforeParse(w){
 w.supabase=mock;w.localStorage.setItem('lifelog.cfg',JSON.stringify({url:'https://x.supabase.co',key:'eyJhbGciOiJIUzI1NiJ9.eyJyb2xlIjoiYW5vbiJ9.x'}));
 Object.defineProperty(w.navigator,'geolocation',{value:{getCurrentPosition(ok){setTimeout(()=>ok({coords:{latitude:37.5665,longitude:126.978}}),10)}}});
 w.fetch=async(u)=>({json:async()=>({name:'서울시청',address:{}}),blob:async()=>new w.Blob(['x'])});
 w.addEventListener('error',e=>errs.push(e.message));
 w.HTMLCanvasElement.prototype.getContext=()=>null;
}});
const w=dom.window,d=w.document,$=s=>d.querySelector(s),click=el=>{if(!el)throw new Error('no el');el.dispatchEvent(new w.MouseEvent('click',{bubbles:true}))};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));

(async()=>{
 await sleep(60);
 click($('#ttbtn'));await sleep(20);
 console.log('tt tab open',$('#pjd').classList.contains('open'),$('.pjseg .on')?.textContent,/시간표 만들기/.test($('#pjlist').textContent),$('#pjnew').hidden);
 click($('#pjlist [data-act="tt"]'));await sleep(20);
 const ins=[...d.querySelectorAll('[data-tc]')];console.log('editor cells',ins.length);
 ins.forEach((el,i)=>{el.value=['국어','수학','영어','과학','사회'][i%5]});
 click($('[data-act="ttsave"]'));await sleep(100);
 console.log('grid',$('#pjlist .wtt')?.textContent.replace(/\s+/g,' ').slice(0,160));
 console.log('now box',$('#pjlist .ttnow')?.textContent||'(weekend/none)');
 click($('[data-pj="tab"][data-t="due"]'));await sleep(10);console.log('due tab',/매달 할 일/.test($('#pjlist').textContent),$('#pjnew').hidden);
 click($('#ttbtn'));await sleep(10);console.log('switch to tt',!!$('#pjlist .wtt'));
 click($('#ttbtn'));await sleep(10);console.log('toggle closed',!$('#pjd').classList.contains('open'));
 console.log('errs',errs);process.exit(0);
})();
