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
 const tab=$('#tab-sch');console.log('tab hidden?',tab.hidden);
 click(tab);await sleep(20);
 console.log('view',d.body.dataset.view);
 click($('[data-act="schnew"][data-k="att"]'));await sleep(10);
 $('#s-cls').value='2-3';$('#s-who').value='7번 홍길동';
 click($('[data-sst="지각"]'));await sleep(5);click($('[data-swhy="질병"]'));await sleep(5);
 click($('[data-act="schsave"]'));await sleep(80);
 click($('[data-act="schnew"][data-k="note"]'));await sleep(10);
 $('#s-cls').value='2-3';$('#s-text').value='상담 완료';click($('[data-act="schsave"]'));await sleep(80);
 click($('[data-act="schnew"][data-k="plan"]'));await sleep(10);
 $('#s-title').value='성적 입력 마감';click($('[data-act="schsave"]'));await sleep(80);
 console.log('sch view:',$('#v-sch').textContent.replace(/\s+/g,' ').slice(0,600));
 // edit
 click(d.querySelector('[data-sedit]'));await sleep(10);console.log('edit sheet open',!!$('.sheet.open'),$('#s-cls')&&$('#s-cls').value);
 click($('[data-act="schsave"]'));await sleep(60);
 // day view excludes
 click(d.querySelector('[data-tab="day"]'));await sleep(10);
 console.log('day has 지각?',/지각|성적 입력/.test($('#v-day').textContent));
 // search
 click(tab);await sleep(10);$('#sq')&&($('#sq').value='상담',$('#sq').dispatchEvent(new w.Event('input',{bubbles:true})));await sleep(10);
 console.log('sq exists',!!$('#sq'));
 click($('[data-act="schhide"]'));await sleep(30);console.log('hidden after hide',tab.hidden,d.body.dataset.view);
 click(d.querySelector('[data-tab="set"]'));await sleep(10);const cb=$('#set-sch');console.log('set cb',!!cb,cb&&cb.checked);
 if(cb){cb.checked=true;cb.dispatchEvent(new w.Event('change',{bubbles:true}));await sleep(30);console.log('tab visible again',!tab.hidden)}
 console.log('DB days',JSON.stringify(Object.values(DB.days).map(r=>r.entries)).slice(0,500));
 console.log('prefs',JSON.stringify(DB.prefs?.data).slice(0,300));
 console.log('errors',errs);process.exit(0);
})().catch(e=>{console.log('FAIL',e);process.exit(1)});
