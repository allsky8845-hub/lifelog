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
 click($('#pjbtn'));await sleep(20);
 console.log('section',/매달 할 일/.test($('#pjlist').textContent));
 click($('[data-pj="monew"]'));await sleep(10);
 $('#mo-title').value='출석부 마감';$('#mo-day').value='20';$('#mo-warn').value='7';click($('[data-pj="mosave"]'));await sleep(80);
 click($('[data-pj="monew"]'));await sleep(10);
 $('#mo-title').value='지난날 테스트';$('#mo-day').value='1';click($('[data-pj="mosave"]'));await sleep(80);
 click($('[data-pj="monew"]'));await sleep(10);
 $('#mo-title').value='말일 정산';$('#mo-day').value='last';click($('[data-pj="mosave"]'));await sleep(80);
 console.log('saved',JSON.stringify(DB.prefs.data.monthly.map(m=>[m.title,m.day,m.warn,m.start])));
 console.log('list',$('#pjlist .pjbar.mo').textContent.replace(/\s+/g,' '));
 const today=new Date();const k=today.getFullYear()+'-'+String(today.getMonth()+1).padStart(2,'0')+'-'+String(today.getDate()).padStart(2,'0');
 click($('[data-day="'+k+'"]'));await sleep(30);
 console.log('today section',/매달 할 일/.test($('#v-day').textContent),$('#v-day').textContent.match(/출석부 마감[^말]*/)?.[0]);
 click($('[data-pj="mochk"]'));await sleep(80);
 console.log('after chk list',$('#pjlist .pjbar.mo').textContent.replace(/\s+/g,' '));
 click($('#toastB'));await sleep(80);
 console.log('after undo',$('#pjlist .pjbar.mo').textContent.replace(/\s+/g,' '));
 click($('[data-pj="moedit"]'));await sleep(10);click($('[data-pj="model"]'));click($('[data-pj="model"]'));await sleep(80);
 console.log('after del count',DB.prefs.data.monthly.length);
 console.log('errs',errs);process.exit(0);
})();
