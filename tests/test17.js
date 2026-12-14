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
 // 시간표를 만들고 저장
 click($('#ttbtn'));await sleep(20);
 click($('#pjlist [data-act="tt"]'));await sleep(20);
 d.querySelectorAll('[data-tc]').forEach(el=>{const [w,n]=el.dataset.tc.split('-');el.value=(w==='1'&&n==='2')?'기술2 3-2':(w==='5'&&n==='7')?'기술2 3-3':''});
 click($('[data-act="ttsave"]'));await sleep(100);
 click($('#ttbtn'));await sleep(10);
 const sec=[...d.querySelectorAll('#day .sec, .sec')].find(x=>/시간표/.test(x.querySelector('h2')?.textContent||''));
 const wd=new Date().getDay();
 if(wd>=1&&wd<=5){
  const tb=sec?.querySelector('table.wtt');
  console.log('day grid',!!tb,'heads',[...(tb?.querySelectorAll('thead th')||[])].map(x=>x.textContent).join(''),'rows',tb?.querySelectorAll('tbody tr').length);
  console.log('times',tb?.querySelector('tbody th')?.textContent,'has mon',/기술2 3-2/.test(tb?.textContent||''),'has fri',/기술2 3-3/.test(tb?.textContent||''));
  if(!tb||tb.querySelectorAll('tbody tr').length!==7||!/기술2 3-3/.test(tb.textContent))errs.push('day view grid missing');
 }else console.log('weekend: no day grid',!sec);
 console.log('side grid still',!!d.querySelector('#pjlist .wtt')||'(closed)');
 console.log('errs',errs);process.exit(0);
})();
