const {JSDOM}=require('jsdom');const fs=require('fs');
let html=fs.readFileSync(require('path').join(__dirname,'..','index.html'),'utf8').replace(/<script src="https:[^"]+"><\/script>/,'').replace(/<link rel="stylesheet" href="https:[^"]+">/,'');
const DB={days:{},prefs:null},ST={};let authCb=null;let AUTHREG=false;const errs=[];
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
const RPC=[];let WK=null;const mock={createClient(u,k,o){return{rpc:async(n,a)=>{RPC.push([n,a]);if(n==='wall_read')return a.k==='K'.repeat(32)?{data:{days:[{date:'2026-12-11',entries:[{id:'x1',t:'todo',date:'2026-12-11',title:'원서 마감',ts:1}]}],prefs:{dayc:{'2026-12-10':'#2f80ed'},wall:{bg:'#112233'}}},error:null}:{data:null,error:null};return{error:null}},from:(t)=>t==='wall_keys'?{select(){return this},maybeSingle:async()=>({data:WK?{key:WK}:null,error:null}),upsert:async(r)=>{WK=r.key;return{error:null}}}:q(t),storage:{from(){return{upload:async(p,b)=>{ST[p]=b;return{error:null}},createSignedUrls:async(l)=>({data:l.map(p=>({path:p,signedUrl:'https://x/'+p}))}),createSignedUrl:async(p)=>({data:{signedUrl:'https://x/s/'+p}})}}},
 auth:{onAuthStateChange(cb){AUTHREG=true;authCb=cb;setTimeout(()=>cb('INITIAL_SESSION',{user:{id:'u1',email:'a@b.c'}}),5)},signOut:async()=>{authCb('SIGNED_OUT',null)},signInWithOtp:async()=>({error:null}),verifyOtp:async()=>({error:null})}}}};
const dom=new JSDOM(html,{runScripts:'dangerously',pretendToBeVisual:true,url:'https://me.github.io/lifelog/?wall=1&k='+'K'.repeat(32),beforeParse(w){
 w.supabase=mock;w.localStorage.setItem('lifelog.cfg',JSON.stringify({url:'https://x.supabase.co',key:'eyJhbGciOiJIUzI1NiJ9.eyJyb2xlIjoiYW5vbiJ9.x'}));
 Object.defineProperty(w.navigator,'geolocation',{value:{getCurrentPosition(ok){setTimeout(()=>ok({coords:{latitude:37.5665,longitude:126.978}}),10)}}});
 w.fetch=async(u)=>({json:async()=>({name:'서울시청',address:{}}),blob:async()=>new w.Blob(['x'])});
 w.addEventListener('error',e=>errs.push(e.message));
 w.HTMLCanvasElement.prototype.getContext=()=>null;
}});
const w=dom.window,d=w.document,$=s=>d.querySelector(s),click=el=>{if(!el)throw new Error('no el');el.dispatchEvent(new w.MouseEvent('click',{bubbles:true}))};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));

(async()=>{
 await sleep(120);
 console.log('wallmode',d.documentElement.classList.contains('wallmode'),'authreg',AUTHREG);
 console.log('cell 11',$('[data-d="2026-12-11"]').textContent,'| cell10 style',$('[data-d="2026-12-10"]').getAttribute('style'));
 const fire=(el,x,y)=>el.dispatchEvent(new w.MouseEvent('click',{bubbles:true,cancelable:true,clientX:x,clientY:y}));
 fire($('[data-act="wday"][data-d="2026-12-11"]'),10,10);await sleep(20);
 console.log('pop buttons',[...d.querySelectorAll('.wpop .btns > *')].map(x=>x.textContent).join(','));
 fire($('[data-act="wcol"][data-c="#eb5757"]'),40,40);await sleep(20);
 console.log('rpc',JSON.stringify(RPC.map(r=>r[0])),JSON.stringify(RPC.at(-1)[1].dayc));
 w.eval("change({date:'2026-12-11',put:{id:'y',t:'todo',date:'2026-12-11',title:'x'}})");await sleep(10);console.log('toast',$('#toastT').textContent);
 console.log('errs',errs);process.exit(0);
})();