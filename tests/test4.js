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
const dom=new JSDOM(html,{runScripts:'dangerously',pretendToBeVisual:true,url:'https://me.github.io/lifelog/?wall=1',beforeParse(w){
 w.supabase=mock;w.localStorage.setItem('lifelog.cfg',JSON.stringify({url:'https://x.supabase.co',key:'eyJhbGciOiJIUzI1NiJ9.eyJyb2xlIjoiYW5vbiJ9.x'}));
 Object.defineProperty(w.navigator,'geolocation',{value:{getCurrentPosition(ok){setTimeout(()=>ok({coords:{latitude:37.5665,longitude:126.978}}),10)}}});
 w.fetch=async(u)=>({json:async()=>({name:'서울시청',address:{}}),blob:async()=>new w.Blob(['x'])});
 w.addEventListener('error',e=>errs.push(e.message));
 w.HTMLCanvasElement.prototype.getContext=()=>null;
}});
const w=dom.window,d=w.document,$=s=>d.querySelector(s),click=el=>{if(!el)throw new Error('no el');el.dispatchEvent(new w.MouseEvent('click',{bubbles:true}))};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));

(async()=>{
 await sleep(80);
 const html=d.documentElement;console.log('wallmode',html.classList.contains('wallmode'));
 console.log('top:',$('.wtop').textContent.replace(/\s+/g,' '));
 console.log('cells',d.querySelectorAll('.wcell:not(.out)').length);
 click($('[data-act="wday"][data-d="2026-12-11"]'));await sleep(10);
 console.log('pop',!!$('.wpop'));
 click($('[data-act="wnew"]'));await sleep(10);
 $('#f-title').value='보충수업 준비';click($('#panel .pri'));await sleep(100);
 click($('[data-act="wcol"][data-c="#eb5757"]'));await sleep(60);
 const cell=$('[data-d="2026-12-11"]');console.log('cell',cell.textContent,cell.getAttribute('style'));
 click($('[data-act="wclose"]'));await sleep(5);
 click($('[data-act="wset"]'));await sleep(5);
 const fs=$('#w-fs');fs.value='18';fs.dispatchEvent(new w.Event('change',{bubbles:true}));await sleep(40);
 const bg=$('#w-bg');bg.value='#336699';bg.dispatchEvent(new w.Event('change',{bubbles:true}));await sleep(40);
 const sh=$('[data-wshow="fit"]');sh.checked=true;sh.dispatchEvent(new w.Event('change',{bubbles:true}));await sleep(40);
 console.log('wall style',$('#v-wall').getAttribute('style'));
 click($('[data-act="wapp"]'));await sleep(10);console.log('app mode',html.classList.contains('wallmode'),$('#towall').hidden);
 click($('#towall'));await sleep(10);console.log('back',html.classList.contains('wallmode'));
 click($('[data-act="nm"]'));await sleep(20);console.log('mon',$('.wmon').textContent);
 console.log('prefs',JSON.stringify(DB.prefs?.data?.wall),JSON.stringify(DB.prefs?.data?.dayc));
 console.log('errors',errs);process.exit(0);
})().catch(e=>{console.log('FAIL',e);process.exit(1)});
